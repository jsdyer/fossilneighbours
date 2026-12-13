import {layers,readMap} from './rock-model.mjs';
import {timeSeries,collect,matching,atAge,region,other} from './ages-model.mjs';
import {plainName} from './model.mjs';
const $=id=>document.getElementById('age-'+id);
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function link(title,url){const n=node('a',title);n.href=url;n.rel='noreferrer';return n;}
const f=v=>v.toLocaleString('en-CA');
const menu=$('place'),units=$('unit'),slider=$('slider'),slice=$('slice'),province=$('province'),query=$('query');
const limit=12;
let maps,rows,labels,current,active,entries,filtered,series,offset=0,init;
function selectUnit(wanted){
 const available=current.units.filter(u=>u.age);
 $('result').hidden=!available.length;
 if(!available.length){
  units.replaceChildren();
  $('info').replaceChildren(node('p','No mapped unit with a published age at this point. Try another location.'),link('Macrostrat response',current.url));
  return;
 }
 units.replaceChildren(...available.map(u=>new Option(u.name+' · '+u.scale+' · '+u.age.older+'–'+u.age.younger+' Ma',u.id)));
 if(available.some(u=>String(u.id)===wanted))units.value=wanted;
 active=available.find(u=>String(u.id)===units.value);
 $('info').replaceChildren(node('strong',active.name+' · '+active.age.older+'–'+active.age.younger+' million years ago'),
  node('p',[active.period,active.rock,active.description].filter(Boolean).join(' · ')),
  node('small',current.latitude+'°, '+current.longitude+'° · Retrieved '+current.retrieved.slice(0,10)+' · '),link('Macrostrat map '+active.id,current.url),
  node('small',' · '+active.reference));
 entries=collect(rows,current,active.age,labels);
 $('older').textContent=active.age.older+' Ma';
 $('younger').textContent=active.age.younger+' Ma';
 refresh();
}
function refresh(){
 filtered=matching(entries,{province:province.value,query:query.value});
 series=timeSeries(filtered,active.age);
 const max=Math.max(1,...series.map(o=>o.count));
 $('bars').replaceChildren(...series.map(({date,count},i)=>{
  const b=node('button',''),bar=node('span','');
  b.type='button';b.title=date+' Ma · '+f(count)+' collections';
  b.setAttribute('aria-label',b.title);
  bar.style.height=100*count/max+'%';
  b.append(bar);
  b.onclick=()=>{slider.value=i;slice.checked=true;show(0);};
  return b;
 }));
 show(0);
}
function show(start){
 offset=start;
 const selected=series[+slider.value].date;
 const hits=slice.checked?filtered.filter(({r})=>atAge(r,selected)):filtered;
 $('moment').textContent=selected+' Ma';
 slider.setAttribute('aria-valuetext',selected+' million years ago');
 [...$('bars').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(slice.checked&&i===+slider.value)));
 const count=new Set(hits.map(o=>o.r.province).filter(p=>p!==other)).size;
 const nearest=hits[0];
 $('summary').textContent=hits.length?
  f(hits.length)+' Canadian collection'+(hits.length===1?'':'s')+
  (slice.checked?(' include'+(hits.length===1?'s':'')+' '+selected+' Ma.'):(' overlap'+(hits.length===1?'s':'')+' the mapped age range.'))+
  (count?' Individually identified provinces and territories · '+count+'.':'')+
  ' Nearest recorded match · '+nearest.r.name.split(';')[0]+' ('+f(Math.round(nearest.distance))+' km from the modern point).':
  'No matches. Try the whole age range, another layer or a broader search.';
 $('list').replaceChildren(...hits.slice(offset,offset+limit).map(({r,distance})=>{
  const card=node('article','');
  card.append(node('small',r.province+' · '+f(Math.round(distance))+' km · '+r.older+'–'+r.younger+' Ma'),
   node('h3',r.name),node('p',[r.interval,r.formation].filter(Boolean).join(' · ')));
  if(r.sourceRegion!==r.province)card.append(node('small','Region in source · '+(r.sourceRegion||'unreported')));
  if(r.fossils.length){
   const detail=node('details','');
   const names=r.fossils.map(([name])=>[name,plainName(name,labels)].filter(Boolean).join(' · '));
   detail.append(node('summary',names[0]+(names.length>1?' + '+(names.length-1)+' more':'')),node('p',names.join(' / ')));
   card.append(detail);
  }
  card.append(link('PBDB '+r.id,'https://paleobiodb.org/data1.2/colls/single.json?vocab=pbdb&id='+r.id),' · ',link('Compare rock maps','#rocks-'+r.id));
  return card;
 }));
 $('prev').disabled=!offset;$('next').disabled=offset+limit>=hits.length;
 $('range').textContent=hits.length?f(start+1)+'–'+f(Math.min(hits.length,start+limit))+' of '+f(hits.length):'0';
 $('link').hidden=!current.slug;
 if(current.slug){
  const u=new URL(location.href);
  u.hash='ages?'+new URLSearchParams({site:current.slug,unit:active.id,slice:slice.checked?slider.value:'all',province:province.value,q:query.value});
  $('link').href=u;history.replaceState(null,'',u);
 }else if(location.hash!=='#ages')history.replaceState(null,'','#ages');
}
function placeChanged(){
 const point=maps.find(p=>p.slug===menu.value);
 $('custom').hidden=!!point;
 if(point){
  current=point;
  $('status').textContent='';
  slider.value=15;slice.checked=false;province.value='';query.value='';
  selectUnit();
 }else{
  $('result').hidden=true;$('info').replaceChildren();units.replaceChildren();
  $('status').textContent='Enter a public location, then choose Look up map.';
 }
}
async function load(){
 const [samples,archive,names,status]=await Promise.all(['data/age-maps.json','data/nearby.json','plain-names.json','data/nearby-status.json'].map(async p=>{
  const r=await fetch('./'+p);if(!r.ok)throw Error('Index unavailable');return r.json();
 }));
 maps=samples.map(p=>({...p,units:layers(p.record)}));
 rows=archive.map(r=>({...r,sourceRegion:r.province,province:region(r.province)}));labels=names;
 $('stamp').textContent=f(rows.length)+' Canadian collections · downloaded '+status.retrieved;
 menu.replaceChildren(...maps.map(p=>new Option(p.name,p.slug)),new Option('Enter coordinates','other'));
 for(const name of [...new Set(rows.map(r=>r.province).filter(Boolean))].sort())province.add(new Option(name,name));
 menu.onchange=placeChanged;
 units.onchange=()=>{slice.checked=false;slider.value=15;selectUnit(units.value);};
 province.onchange=refresh;query.oninput=refresh;
 slice.onchange=()=>show(0);
 slider.oninput=()=>{slice.checked=true;show(0);};
 $('prev').onclick=()=>show(offset-limit);
 $('next').onclick=()=>show(offset+limit);
 $('custom').onsubmit=async e=>{
  e.preventDefault();
  $('go').disabled=menu.disabled=true;
  $('status').textContent='Looking up this point on Macrostrat…';
  try {
   const p=await readMap({name:'Other point',latitude:+$('lat').value,longitude:+$('lon').value});
   if(menu.value!=='other'||!location.hash.startsWith('#ages'))return;
   current=p;
   slider.value=15;slice.checked=false;province.value='';query.value='';
   $('status').textContent='The custom point stays out of shared links.';
   selectUnit();
  }catch(err){$('status').textContent='Could not update the map. '+err.message+' Choose a saved location or try again.';}
  finally{$('go').disabled=menu.disabled=false;}
 };
}
async function open(){
 if(!/^#ages(?:\?|$)/.test(location.hash))return;
 document.getElementById('ages').scrollIntoView();
 try{
  init??=load();await init;
  if(!location.hash.startsWith('#ages'))return;
  const params=new URLSearchParams(location.hash.split('?')[1]);
  current=maps.find(p=>p.slug===params.get('site'))||maps[0];
  menu.value=current.slug;$('custom').hidden=true;
  province.value=params.get('province')||'';if(province.selectedIndex<0)province.selectedIndex=0;
  query.value=params.get('q')||'';
  slice.checked=/^(?:[0-9]|[12]\d|30)$/.test(params.get('slice')||'');
  slider.value=slice.checked?params.get('slice'):15;
  $('panel').hidden=false;$('status').textContent='';
  selectUnit(params.get('unit'));
 }catch(err){init=null;$('status').textContent='The saved age maps could not load. Try reloading or choose Search by place.';}
}
window.addEventListener('hashchange',open);open();
