import {readMap, ageRange, overlap} from './rock-model.mjs';
const $=id=>document.getElementById('rock-'+id);
const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const link=(title,href)=>{const a=node('a',title);a.href=href;a.rel='noopener noreferrer';a.target='_blank';return a;};
const summary=r=>r.age?`${r.age.older}–${r.age.younger} Ma`:'Age unavailable';
const collectionURL=id=>'https://paleobiodb.org/data1.2/colls/single.json?vocab=pbdb&id='+id;
const controls=$('form');
const site=$('site');
const place=$('place');
const pageSize=50;
let all,settings,subset,offset=0,pending=false,cache;

function renderMap(collection,maps){
  const fossil={name:collection.name.split(';')[0],age:ageRange(collection.older,collection.younger)};
  const heading=$('heading');
  heading.replaceChildren(link(fossil.name+' · PBDB '+collection.id,collectionURL(collection.id)),' · '+summary(fossil));
  const controls=maps.map((point,i)=>{
    const card=node('div'),menu=node('select'),detail=node('div');
    const label=node('label','Map unit and scale');
    menu.id='unit-'+i;
    point.units.forEach((unit,j)=>menu.add(new Option(unit.name+' · '+unit.scale,j)));
    label.append(menu);
    card.append(node('h3',point.name),node('small',point.latitude+'°, '+point.longitude+'°'));
    if(point.units.length)card.append(label,detail);
    else card.append(node('p','No mapped units returned at this point.'));
    card.append(link('Macrostrat response ↗',point.url),node('small','Retrieved '+new Date(point.retrieved).toUTCString()));
    return {menu,detail,card};
  });
  $('data').replaceChildren(...controls.map(c=>c.card));
  function draw(){
    const selected=controls.map(({menu,detail},i)=>{
      const u=maps[i].units[menu.selectedIndex];
      if(!u)return;
      detail.replaceChildren(node('h3',u.name),node('strong',[summary(u),u.period].filter(Boolean).join(' · ')),
        node('p',[u.rock,u.description].filter(Boolean).join(' · ')||'Rock description unavailable.'),
        node('p','Compared with the fossil collection · '+overlap(fossil.age,u.age)),
        node('small','Map '+u.id+' · Source '+u.sourceId+' · '+u.reference));
      return u;
    });
    $('insight').textContent='Between the two selected map units · '+overlap(selected[0]?.age,selected[1]?.age);
    const rows=[fossil,...selected];
    const oldest=Math.max(...rows.map(r=>r?.age?.older||0),0.00001);
    const chart=$('strips');
    chart.replaceChildren();
    rows.forEach((r,index)=>{
      if(!r)return;
      const row=node('div',[index?maps[index-1].name:'Fossil collection',r.name,summary(r)].join(' · '));
      if(r.age){
        const strip=node('i');
        strip.style.marginLeft=(100*(1-r.age.older/oldest))+'%';
        strip.style.width=(100*(r.age.older-r.age.younger)/oldest)+'%';
        row.append(strip);
      }
      chart.append(row);
    });
  }
  controls.forEach(c=>c.menu.onchange=draw);
  draw();
  $('result').hidden=false;
}
function stale(){
  if(!$('result').hidden)$('status').textContent='The last result remains below. Compare maps to update it.';
}
function preview(){
  const r=all.byId.get(Number(site.value));
  $('go').disabled=!r || pending;
  $('fossils').replaceChildren();
  if(r){
    $('fossils').append(link('Collection '+r.id,collectionURL(r.id)),` · ${r.older}–${r.younger} Ma · ${r.latitude}°, ${r.longitude}°`,
      node('small',' · '+(r.fossils.slice(0,4).map(([name])=>name).join(', ')||'No names listed')+(r.fossils.length>4?' and '+(r.fossils.length-4)+' more':'')));
  }
  stale();
}
function list(){
  const shown=subset.slice(offset,offset+pageSize);
  site.replaceChildren(...shown.map(r=>new Option(`${r.name} · ${r.province} · ${r.id}`,r.id)));
  $('count').textContent=shown.length?`${offset+1}–${offset+shown.length} of ${subset.length.toLocaleString('en-CA')} matches · PBDB retrieved ${all.date}`:'No matches. Clear the search or try another name.';
  $('prev').disabled=!offset;
  $('next').disabled=offset+pageSize>=subset.length;
  preview();
}
function init([rows,places,info]){
  all={rows,date:info.retrieved,byId:new Map(rows.map(r=>[r.id,r])),
    text:rows.map(r=>[r.id,r.name,r.formation,r.province,...r.fossils.map(([name])=>name)].join(' ').toLowerCase())};
  settings=places;
  places.forEach(({name},i)=>place.add(new Option(name,i)));
  place.add(new Option('Other location · enter coordinates','custom'));
  place.onchange=()=>{
    const target=settings[place.value];
    $('custom').hidden=!!target;
    for(const input of [$('lat'),$('lon')]){
      input.disabled=!!target;
      input.required=!target;
    }
    $('point').textContent=target?`${target.latitude}°, ${target.longitude}°`:'Use decimal degrees. West and south are negative.';
    stale();
  };
  place.onchange();
  site.onchange=preview;
  $('query').oninput=()=>{
    const terms=$('query').value.toLowerCase().trim().split(/\s+/);
    subset=rows.filter((r,i)=>terms.every(word=>all.text[i].includes(word)));
    offset=0;
    list();
  };
  $('prev').onclick=()=>{offset=Math.max(0,offset-pageSize);list();};
  $('next').onclick=()=>{offset+=pageSize;list();};
  controls.oninput=stale;
  controls.onsubmit=async event=>{
    event.preventDefault();
    if(pending)return;
    const r=all.byId.get(Number(site.value));
    if(!r)return;
    const other=settings[place.value]||{name:'Custom point',latitude:$('lat').value,longitude:$('lon').value};
    const fields=[...controls.elements].filter(el=>!el.disabled);
    fields.forEach(el=>el.disabled=true);
    pending=true;
    $('status').textContent='Looking up both map points and their source references…';
    try {
      const points=[{name:r.name.split(';')[0],latitude:r.latitude,longitude:r.longitude},other];
      const data=await Promise.all(points.map(point=>readMap(point)));
      renderMap(r,data);
      $('status').textContent='Comparison updated. Choose a different map unit below to see how the dates change.';
    }catch(error){
      $('status').textContent='Map comparison unavailable. '+error.message+($('result').hidden?'':' The last result remains below.');
    }finally{
      fields.forEach(el=>el.disabled=false);
      pending=false;
    }
  };
  controls.hidden=false;
}
async function openPanel(){
  const match=/^#rocks(?:-(\d+))?$/.exec(location.hash);
  const journey=/^#ages(?:\?|$)/.test(location.hash);
  document.getElementById('ages').hidden=!journey;
  document.getElementById('collection-view').hidden=!!match||journey;
  for(const [key,chosen] of [['age-tab',journey],['rock-tab',!!match]]) {
    const tab=document.getElementById(key);
    if(chosen)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
  }
  document.getElementById('rocks').hidden=!match;
  if(!match)return;
  document.getElementById('rocks').scrollIntoView();
  if(!all){
    $('status').textContent='Opening the saved Canadian collection index…';
    try {
      cache??=Promise.all(['data/nearby.json','rock-places.json','data/nearby-status.json'].map(async path=>{
        const response=await fetch('./'+path);
        if(!response.ok)throw Error();
        return response.json();
      })).then(init);
      await cache;
    }catch{
      cache=null;
      $('status').textContent='Canadian index unavailable. Return to the fossil collections and try again.';
      return;
    }
    $('status').textContent='';
  }
  if(!subset||match[1]){
    const start=Number(match[1]||28069);
    subset=all.rows;
    $('query').value='';
    const index=subset.findIndex(r=>r.id===start);
    offset=Math.floor(Math.max(index,0)/pageSize)*pageSize;
    list();
    if(index>=0){site.value=String(start);preview();}
    else $('status').textContent='That collection is unavailable. Choose a collection from this edition.';
  }
}
$('tab').hidden=false;
window.addEventListener('hashchange',openPanel);
openPanel();
