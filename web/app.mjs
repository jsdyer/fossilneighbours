import {matching, summarize, years, containsAge, initialSelection, spans, plainName} from "./model.mjs?v=2";

const el = id => document.getElementById(id);
const element = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
function link(label, url) {
  const a = element("a", label);
  a.href = url;
  return a;
}
const recordURL = (kind, id) => {
  const route = {Collection:"colls", Taxon:"taxa", Reference:"refs"}[kind];
  return `https://paleobiodb.org/data1.2/${route}/single.json?vocab=pbdb&id=${id}`;
};
async function get(file) {
  const r = await fetch(file);
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
}

async function start() {
  const [data, index, labels] = await Promise.all([get("./data/records.json"), get("./data/index.json"), get("./plain-names.json")]);
  const short = c => c.name.split(";")[0];
  const habitat = c => ({"marine indet.":"Sea, exact setting unknown","terrestrial indet.":"Land, exact setting unknown","mire/swamp":"Wetland"})[c.env] || c.env || "Habitat unknown";
  function jump(id) {
    el(id).focus({preventScroll:true});
    el(id).scrollIntoView();
  }
  const collections = new Map(data.collections.map(c => [c.id, c]));
  let active;
  const formation = el("formation"), focus = el("collection"), env = el("environment");
  function reference(id) {
    const ref = data.references[id], holder = element("span", "");
    holder.append(link([ref.author, ref.year].filter(Boolean).join(" ") || "PBDB reference",
      recordURL("Reference", id)), " · " + ref.title);
    if (ref.doi && /^10\.\d{4,9}\//.test(ref.doi)) holder.append(" · ", link("DOI", "https://doi.org/" + ref.doi));
    return holder;
  }
  function renderRecords() {
    const c = collections.get(active);
    const all = el("scope").value === "formation";
    let ids = all ? data.presets[formation.value] : [c.id];
    if (all) {
      el("examining").textContent = formation.value + " Formation · all " + ids.length + " collections";
    } else {
      el("examining").replaceChildren(short(c) + " · " + (c.province || "Canada") + " · " + years(c) + " · " + habitat(c));
    }
    const profile = all ? "./records/formations/" + encodeURIComponent(formation.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")) + "/" : "./records/collections/" + c.id + "/";
    el("active-profile").replaceChildren(link(all ? "Read this formation’s fossil profile" : "Read the selected collection’s fossil profile", profile));
    ids = ids.filter(id => containsAge(collections.get(id), el("age").value));
    const rows = matching(data.occurrences, ids, el("search").value, labels).sort((a,b)=>Number(!!plainName(b.accepted,labels))-Number(!!plainName(a.accepted,labels)) || a.name.localeCompare(b.name));
    el("record-count").textContent = rows.length + (rows.length === 1 ? " published identification" : " published identifications") + ". A name can appear more than once.";
    const story=el("story");
    story.replaceChildren();
    const term=el("search").value.trim().toLowerCase();
    if(term.startsWith("traskasaura") && rows.some(r=>r.accepted==="Traskasaura sandrae")){
      story.append("This long-necked reptile swam in the sea. In 2025 researchers gave the Puntledge River fossil its own scientific name. ",
        link("Read the Courtenay museum’s story","https://www.courtenaymuseum.ca/traskasaura-a-brand-new-genus-and-species/"));
    } else if(term.startsWith("hylonomus") && rows.some(r=>r.accepted==="Hylonomus lyelli")){
      story.append("Hylonomus lyelli was an early reptile. Compare the names in the papers below. Different researchers sometimes gave fossils different names that the database now groups together. ",
        link("Read about the Joggins discovery","https://novascotia.ca/NATR/MEB/DATA/pubs/mu/muv19n3.pdf#page=3"));
    }
    const items = rows.map(row => {
      const item = element("article", ""), label=plainName(row.accepted,labels);
      const name = element("h3", label || row.accepted || row.name);
      const details=element("details","");
      const ref=data.references[row.ref];
      details.append(element("summary","Original name and source · "+([ref.author,ref.year].filter(Boolean).join(" ") || row.id)),element("p","Reported as "+row.name));
      const accepted = element("p", row.taxon ? "Accepted as " : "Accepted taxon ID unavailable");
      if (row.taxon) accepted.append(link(row.accepted, recordURL("Taxon", row.taxon)), " · " + row.rank);
      const source = element("p", ""); source.append(reference(row.ref));
      item.append(name);
      if(label) item.append(element("p",row.accepted));
      details.append(accepted);
      if (all) {
        const locality = collections.get(row.col), context = element("p", "");
        context.append(link(locality.name, recordURL("Collection", row.col)), " · " + years(locality));
        item.append(context);
      }
      details.append(source, link("Occurrence " + row.id, "https://paleobiodb.org/data1.2/occs/single.json?vocab=pbdb&id=" + row.id));
      item.append(details);
      return item;
    });
    el("records").replaceChildren(...(items.length ? items : [element("p", "No finds match. Clear the filters or try a scientific name.")]));
  }
  function choose(id) {
    active = id;
    el("scope").value = "collection";
    el("return").hidden = active === Number(focus.value);
    for (const button of el("peers").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(Number(button.value) === active));
    }
    renderRecords();
  }
  function renderFocus() {
    const c = collections.get(Number(focus.value));
    el("focus-name").textContent = short(c);
    const rows=matching(data.occurrences,[c.id]);
    const picks=[...new Set(rows.map(r=>r.accepted || r.name))].sort((a,b)=>Number(!!plainName(b,labels))-Number(!!plainName(a,labels)));
    el("finds").replaceChildren();
    function openFind(name) {
      el("search").value=name;
      el("age").value="";
      choose(c.id);
      jump("record-heading");
    }
    for(const name of picks.slice(0,5)){
      const b=element("button",plainName(name,labels) || name);
      b.onclick=()=>openFind(name);
      el("finds").append(b);
    }
    const all=element("button","See all "+rows.length+" records →");
    all.onclick=()=>openFind("");
    el("finds").append(all);
    el("focus-context").textContent = [years(c), habitat(c)].join(" · ");
    el("focus-ref").replaceChildren(c.name+" · "+c.interval+" · "+(c.env || "Environment unrecorded")+" · ",link("Collection " + c.id, recordURL("Collection", c.id)), " · ", reference(c.ref));
    el("focal-profile").replaceChildren(link("Read this collection’s fossil profile", "./records/collections/" + c.id + "/"), " · ", link("Compare the mapped rocks", "#rocks-"+c.id));
    const peers = c.peers[env.checked ? "environment" : "age"];
    el("peers").replaceChildren(...peers.map(id => {
      const p = collections.get(id), b = element("button", "");
      b.value = id;
      const other=matching(data.occurrences,[id]);
      const example=other.find(r=>plainName(r.accepted,labels)) || other[0];
      b.append(element("strong", short(p)+" →"),element("small",[p.province || "Canada",years(p),habitat(p)].join(" · ")));
      if(example) b.append(element("span",plainName(example.accepted,labels) || example.accepted || example.name));
      b.addEventListener("click", () => { clearFilters(); choose(id); jump("record-heading"); });
      return b;
    }));
    if (!peers.length) el("peers").append(element("p", env.checked ? "No matches here. Untick the habitat box to see other places from around this time." : "This edition has no comparisons for this collection."));
    choose(c.id);
  }
  function renderFormation(selected) {
    const ids = data.presets[formation.value], totals = summarize(data.occurrences, ids);
    for(const b of el("timeline").querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.value===formation.value));
    el("formation-title").textContent = formation.value + " Formation";
    el("province").textContent = collections.get(ids[0]).province;
    el("totals").textContent = `${totals.collections} collections · ${totals.occurrences} published identifications · ${totals.taxa} groups with a database ID`;
    focus.replaceChildren(...ids.map(id => new Option(collections.get(id).name + " · #" + id, id)));
    if (ids.includes(selected)) focus.value = selected;
    el("search").value = "";
    el("age").value = "";
    renderFocus();
  }
  function clearFilters(){
    el("search").value="";
    el("age").value="";
  }
  el("clear").onclick=()=>{clearFilters();renderRecords();};
  const ranges=spans(data), oldest=Math.ceil(Math.max(...ranges.map(r=>r.old))/10)*10 || 1;
  el("oldest").textContent=oldest+" million years ago";
  for(const r of ranges){
    const b=element("button",""), track=element("span",""), bar=element("span","");
    b.value=r.name;
    b.append(element("strong",r.name+" · "+r.province+" →"),element("span",years(r)),track);
    track.className="track";
    bar.style.left=(100*(oldest-r.old)/oldest)+"%";
    bar.style.width=(100*(r.old-r.young)/oldest)+"%";
    track.append(bar);
    b.onclick=()=>{formation.value=r.name;env.checked=false;renderFormation();jump("formation-title");};
    el("timeline").append(b);
  }
  const preset = initialSelection(data, new URLSearchParams(location.search));
  formation.replaceChildren(...Object.keys(data.presets).map(name => new Option(name, name)));
  formation.value = preset.formation;
  env.checked = preset.environment;
  formation.addEventListener("change", renderFormation);
  focus.addEventListener("change", () => { clearFilters(); renderFocus(); });
  env.addEventListener("change", renderFocus);
  el("search").addEventListener("input", renderRecords);
  el("scope").addEventListener("change", renderRecords);
  el("age").addEventListener("input", renderRecords);
  el("return").addEventListener("click", () => { clearFilters(); choose(Number(focus.value)); });
  el("stamp").textContent = `PBDB data retrieved ${index.retrieved} · ${index.collections} collections including age neighbours · ${index.count} occurrence records`;
  // A second click on the current example can be a fragment-only navigation.
  // Restore its selection even after the visitor has explored other collections.
  for(const link of document.querySelectorAll('.starters a, .welcome a[href^="?"]')){
    if(link.pathname!==location.pathname || link.search!==location.search) continue;
    link.addEventListener("click",event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      formation.value=preset.formation;
      env.checked=preset.environment;
      renderFormation(preset.collection);
      el("search").value=preset.identification;
      renderRecords();
      jump("record-heading");
    });
  }
  renderFormation(preset.collection);
  if (preset.peer) choose(preset.peer);
  el("scope").value = preset.scope;
  el("search").value = preset.identification;
  renderRecords();
  el("explorer").hidden = false;
  if (["#record-heading","#time","#compare","#selected"].includes(location.hash)) jump(location.hash.slice(1));
}
start().catch(() => el("load-status").textContent = "The interactive snapshot could not load. Use the fossil profiles above to read collections and source records.");
