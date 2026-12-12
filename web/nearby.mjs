import {plainName} from "./model.mjs?v=2";
import { findNearby } from "./nearby-model.mjs?v=2";
const el = (id) => document.getElementById("n-" + id);
const make = (tag, value = "") => {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
};
async function start() {
  const [rows, places, labels] = await Promise.all(
    ["data/nearby.json", "nearby-places.json","plain-names.json"].map(async (path) => {
      const res = await fetch("../" + path);
      if (!res.ok) throw Error("Failed source load");
      return res.json();
    }),
  );
  let matches = [],
    page = 0;
  const pageSize = 25;
  function setPlace(p) {
    el("place").value = p.slug;
    el("lat").value = p.latitude;
    el("lon").value = p.longitude;
    el("radius").value = p.radius;
  }
  const incoming = new URLSearchParams(location.search).get("place");
  setPlace(places.find((p) => p.slug === incoming) || places[0]);
  el("query").value=new URLSearchParams(location.search).get("fossil") || "";
  function render() {
    const shown = matches.slice(page * pageSize, (page + 1) * pageSize);
    const table = make("table"),
      head = make("thead"),
      headers = make("tr");
    for (const title of [
      "Collection",
      "Distance (km)",
      "Millions of years ago",
      "Records",
      "Fossil names",
    ])
      headers.append(make("th", title));
    head.append(headers);
    table.append(head);
    const body = make("tbody");
    for (const { r, distance } of shown) {
      const tr = make("tr"),
        td = make("td"),
        a = make("a", "Source data · PBDB "+r.id);
      a.href =
        "https://paleobiodb.org/data1.2/colls/single.json?vocab=pbdb&id=" +
        encodeURIComponent(r.id);
      td.append(
        make("strong",r.name),
        make("small", [r.formation, r.province].filter(Boolean).join(" · ")), a,
      );
      const rocks=make("a","Compare rock maps");
      rocks.href="../#rocks-"+r.id;
      td.append(make("br"),rocks);
      const names = make("td");
      if (r.fossils.length) {
        const details = make("details");
        const query=el("query").value.trim().toLowerCase();
        const first=r.fossils.find(([name])=>query && (name+" "+plainName(name,labels)).toLowerCase().includes(query)) || r.fossils[0];
        const label=plainName(first[0],labels);
        if(label) names.append(make("strong",label));
        details.append(
          make(
            "summary",
            first[0] +
              (r.fossils.length > 1 ? " + " + (r.fossils.length - 1) : ""),
          ),
        );
        const list = make("ul");
        for (const [name, count] of r.fossils)
          list.append(make("li", [name,plainName(name,labels),count].filter(Boolean).join(" · ")));
        details.append(list);
        names.append(details);
      } else {
        names.textContent = "No listed occurrences";
      }
      tr.append(
        td,
        make("td", distance.toFixed(1)),
        make("td", r.older + "–" + r.younger),
        make("td", r.count),
        names,
      );
      [...tr.cells].forEach((cell,i)=>cell.dataset.label=headers.cells[i].textContent);
      body.append(tr);
    }
    table.append(body);
    const scroll = make("div");
    scroll.className = "nearby-scroll";
    scroll.append(table);
    el("results").replaceChildren(scroll);
    el("prev").disabled = page === 0;
    el("next").disabled = (page + 1) * pageSize >= matches.length;
    const total = matches.reduce((n, x) => n + x.r.count, 0);
    el("status").textContent = matches.length
      ? `${matches.length.toLocaleString()} matching collections · ${total.toLocaleString()} published identifications across those collections. Showing ${page * pageSize + 1}–${page * pageSize + shown.length}.`
      : "No collections match these filters. Increase the radius or clear the name and age.";
  }
  function search() {
    if (!document.getElementById("near-search").reportValidity()) return;
    matches = findNearby(rows, {
      lat: el("lat").valueAsNumber,
      lon: el("lon").valueAsNumber,
      radius: el("radius").valueAsNumber,
      age: el("age").value === "" ? null : el("age").valueAsNumber,
      query: el("query").value,
      sort: el("sort").value, labels,
    });
    page = 0;
    render();
    const counts=new Map();
    for(const {r} of matches) for(const [name] of r.fossils) counts.set(name,(counts.get(name)||0)+1);
    const picks=[...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,5);
    const term=el("query").value.trim();
    const place=places.find(p=>p.slug===el("place").value);
    const area=el("radius").value+" km of "+(place?.name || "your chosen point");
    el("story").textContent=term ? "Searching for “"+term+"” within "+area+"." : "Collections within "+area+".";
    if(term.toLowerCase()==="albertosaurus" && matches.length){
      const oldest=Math.max(...matches.map(({r})=>r.older)), youngest=Math.min(...matches.map(({r})=>r.younger));
      el("story").textContent="Albertosaurus was a meat-eating dinosaur. The matching collections within "+area+" span "+oldest+"–"+youngest+" million years ago. ";
      const more=make("a","Read about its teeth at the Royal Tyrrell Museum");
      more.href="https://www.tyrrellmuseum.com/sites/default/files/media/RTMP_LearningLounge_FactSheet2019.pdf#page=2";
      el("story").append(more);
    }
    el("picks").replaceChildren();
    if(picks.length && !term) el("picks").append(make("strong","Try a name"));
    for(const [name] of term ? [] : picks){
      const b=make("button",name);
      b.type="button";
      const label=plainName(name,labels);
      if(label) b.textContent=label+" · "+name;
      b.onclick=()=>{el("query").value=name;search();};
      el("picks").append(b);
    }
    if(el("query").value || el("age").value){
      const b=make("button","Clear name and age");
      b.type="button";
      b.onclick=()=>{el("query").value="";el("age").value="";search();};
      el("picks").append(b);
    }
  }
  el("coordinates").addEventListener("invalid",()=>{el("coordinates").open=true;},true);
  document.getElementById("near-search").addEventListener("submit", (e) => {
    e.preventDefault();
    search();
  });
  el("place").addEventListener("change", () => {
    const p = places.find((p) => p.slug === el("place").value);
    el("coordinates").open=!p;
    if (p) {
      el("query").value="";
      el("age").value="";
      setPlace(p);
      search();
    }
  });
  for (const id of ["lat", "lon"])
    el(id).addEventListener("input", () => {
      el("place").value = "";
    });
  el("prev").addEventListener("click", () => {
    page--;
    render();
  });
  el("next").addEventListener("click", () => {
    page++;
    render();
  });
  search();
  if(location.hash==="#matches") document.getElementById("matches").scrollIntoView();
}
start().catch(() => {
  el("status").textContent =
    "The full search data could not load. The linked locality profiles remain available.";
});
