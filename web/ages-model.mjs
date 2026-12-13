import {kilometres} from './nearby-model.mjs';
import {plainName} from './model.mjs';

export function timeSlice(unit,t){
 const {older,younger}=unit;
 return +(older-(older-younger)*Math.min(1,Math.max(0,t))).toFixed(7);
}
export function atAge(r,age){
 return Number.isFinite(r.older)&&Number.isFinite(r.younger)&&r.younger<=age&&r.older>=age;
}
export function collect(rows,point,age,labels){
 return rows.filter(r=>r.older>=age.younger&&r.younger<=age.older&&Number.isFinite(r.older)&&Number.isFinite(r.younger))
 .map(r=>({r,distance:kilometres(point.latitude,point.longitude,r),
  words:[r.id,r.name,r.province,r.formation,...r.fossils.flatMap(([name])=>[name,plainName(name,labels)])].join(' ').toLowerCase()}))
 .sort((a,b)=>a.distance-b.distance||a.r.id-b.r.id);
}
export function matching(entries,{province='',query=''}={}){
 const terms=query.trim().toLowerCase().split(/\s+/);
 return entries.filter(({r,words})=>(!province||province===r.province)&&terms.every(q=>words.includes(q)));
}
export function timeSeries(entries,age,n=31){
 return Array.from({length:n},(_,i)=>{
  const date=timeSlice(age,i/(n-1));
  return {date,count:entries.reduce((s,o)=>s+Number(atAge(o.r,date)),0)};
 });
}

// Normalize unambiguous spelling variants only. Keep the unmodified record in the directory.
const regions=new Set(['British Columbia','Quebec','Nova Scotia','New Brunswick','Alberta','Manitoba','Saskatchewan','Ontario','Newfoundland and Labrador','Prince Edward Island','Yukon','Northwest Territories','Nunavut']);
const aliases={
 'Québec':'Quebec','Quebac':'Quebec','Newfoundland':'Newfoundland and Labrador','Labrador':'Newfoundland and Labrador',
 'Neufundland and Labrador':'Newfoundland and Labrador','British Colombia':'British Columbia','British columbia':'British Columbia','Brithish Columbia':'British Columbia',
 'Yukon Territory':'Yukon','Yukon Territories':'Yukon','Yugkon':'Yukon','Nunuvat':'Nunavut','Nunvait':'Nunavut','Nunavat':'Nunavut','Niunavut':'Nunavut',
 'Northwest Territory':'Northwest Territories','Northwest Terrorities':'Northwest Territories','Mantiboa':'Manitoba','Saskatachewan':'Saskatchewan'
};
export const other='Multiple or unclear';
export function region(name){
 return regions.has(name)?name:Object.hasOwn(aliases,name)?aliases[name]:other;
}
