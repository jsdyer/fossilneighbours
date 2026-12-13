const API='https://macrostrat.org/api/geologic_units/map';
export function mapURL(latitude,longitude) {
  const [lat,lng]=[latitude,longitude].map(v=>String(v??'').trim()?Number(v):NaN);
  if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)
    throw Error('Enter decimal latitude from −90 to 90 and longitude from −180 to 180.');
  return API+'?'+new URLSearchParams({lat,lng,response:'long'});
}
export function ageRange(older,younger) {
  if(!Number.isFinite(older)||!Number.isFinite(younger)||younger<0||older<younger)return null;
  return {older,younger};
}
export function overlap(a,b) {
  if(!a||!b)return 'Age comparison unavailable';
  const older=Math.min(a.older,b.older),younger=Math.max(a.younger,b.younger);
  if(older<younger)return 'No overlap in age';
  if(older===younger)return 'The ranges meet at '+older+' Ma';
  return `Shared age range · ${older}–${younger} Ma`;
}
export function layers(response) {
  const body=response?.success;
  if(!Array.isArray(body?.data)||body.v!==2||body.license!=='CC-BY 4.0')
    throw Error('Unexpected map data or licence.');
  const cited=body.data.filter(r=>typeof body.refs?.[r?.source_id]==='string'&&body.refs[r.source_id].trim());
  if(body.data.length&&!cited.length)throw Error('Map source reference unavailable.');
  return cited.map(r=>{
    const reference=body.refs?.[r?.source_id];
    if(!Number.isInteger(r?.map_id)||typeof reference!=='string'||!reference.trim())
      throw Error('Map source reference unavailable.');
    return {id:r.map_id,sourceId:r.source_id,reference,
      name:r.name||r.strat_name||'Unnamed unit',scale:r.scale||'unreported',
      description:r.descrip||r.comments||'',rock:r.lith||'',period:r.best_int_name||'',
      age:ageRange(r.b_age,r.t_age)};
  });
}
export async function readMap(point,fetcher=fetch){
  const url=mapURL(point.latitude,point.longitude);
  const response=await fetcher(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw Error('Macrostrat returned HTTP '+response.status+'.');
  return {...point,url,units:layers(await response.json()),retrieved:new Date().toISOString()};
}
