import test from 'node:test';
import assert from 'node:assert/strict';
import {mapURL,ageRange,overlap,layers,readMap} from '../web/rock-model.mjs';

test('modern coordinates map to the anonymous point endpoint, including zero',()=>{
  const url=new URL(mapURL(0,-64.4));
  assert.equal(url.hostname,'macrostrat.org');
  assert.equal(url.searchParams.get('lng'),'-64.4');
  assert.equal(url.searchParams.get('lat'),'0');
  for(const [a,b] of [[95,2],[32,181],[null,0],[0,''],['x',1]])assert.throws(()=>mapURL(a,b));
});
test('intersections include a shared bound and never invent missing ages',()=>{
  assert.match(overlap(ageRange(10,1),ageRange(5,0)),/5–1/);
  assert.match(overlap(ageRange(10,4),ageRange(4,0)),/meet/);
  assert.match(overlap(ageRange(10,6),ageRange(5,1)),/No overlap/);
  assert.equal(ageRange(null,0),null);
  assert.equal(ageRange(1,2),null);
  assert.match(overlap(null,null),/unavailable/);
});
test('preserve original references and require attribution',async()=>{
  const success={v:2,license:'CC-BY 4.0',data:[{source_id:1,map_id:2,b_age:2,t_age:0}],refs:{1:'Original author'}};
  const result=await readMap({latitude:45,longitude:-64},async(url,options)=>{
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    return Response.json({success});
  });
  assert.equal(result.units[0].reference,'Original author');
  assert.equal(result.units[0].age.younger,0);
  assert.deepEqual(layers({success:{...success,data:[]}}),[]);
  assert.throws(()=>layers({success:{...success,refs:{}}}));
  assert.throws(()=>layers({success:{...success,license:'unknown'}}));
  await assert.rejects(()=>readMap({latitude:0,longitude:0},async()=>new Response('',{status:503})),/503/);
});
