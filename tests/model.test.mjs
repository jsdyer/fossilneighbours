import test from "node:test";
import assert from "node:assert/strict";
import {matching,summarize,age,containsAge,initialSelection} from "../web/model.mjs";
const samples = [{col:7,taxon:2,name:"Old name",accepted:"Hylonomus"},{col:7,taxon:2,name:"Hylonomus sp.",accepted:"Hylonomus"},{col:8,taxon:0,name:"Undetermined",accepted:""}];
test("separate occurrences, collections and identified taxon IDs", () => {
  assert.deepEqual(summarize(samples,[7,8]),{collections:2,occurrences:3,taxa:1});
});
test("search includes identified and accepted names in the selected collection", () => {
  assert.equal(matching(samples,[7]," HYLONO ").length,2);
  assert.equal(matching(samples,[8],"Hylonomus").length,0);
});
test("age bounds retain full source width", () => assert.equal(age({old:318.7,young:316.9}),"318.7–316.9 Ma"));

test("age searches include both endpoints and preserve an empty filter", () => {
  const collection = {old:10, young:9};
  for (const term of ["", "9", "9.5", "10"]) assert.ok(containsAge(collection,term));
  assert.equal(containsAge(collection,"11"),false);
});

test("validated record links restore additional formations and peers found only by the environment match", () => {
  const data = {presets:{Joggins:[3], Added:[8]}, collections:[
    {id:3, peers:{age:[2],environment:[]}}, {id:8,peers:{age:[1],environment:[7]}}]};
  const selection = initialSelection(data, new URLSearchParams("formation=Added&collection=8&peer=7"));
  assert.deepEqual(selection,{formation:"Added",collection:8,peer:7,environment:true,scope:"collection",identification:""});
  const unrelated = initialSelection(data,new URLSearchParams("formation=Added&collection=3&peer=2"));
  assert.equal(unrelated.collection,8);
  assert.equal(unrelated.peer,null);
});

import {findNearby} from '../web/nearby-model.mjs';
test('arbitrary nearby coordinates, geological endpoints and accent folding',()=>{
  const row={latitude:52,longitude:-110,id:42,name:'Custom',province:'Alberta',formation:'Québec sample',older:75,younger:65,fossils:[['Hadrosauridae',2]],count:2};
  const settings={lat:52,lon:-110,radius:.5,query:'quebec hadrosaur'};
  assert.equal(findNearby([row],{...settings,age:65}).length,1);
  assert.equal(findNearby([row],{...settings,age:64}).length,0);
  assert.equal(findNearby([row],{...settings,lat:53}).length,0);
  assert.equal(findNearby([row],settings)[0].distance,0);
});

import {plainName,spans,years} from "../web/model.mjs";
test("everyday descriptions supplement scientific searches and prefer exact names",()=>{
  const labels={Hylonomus:"An early reptile","Hylonomus lyelli":"Specific description"};
  assert.equal(plainName("Hylonomus lyelli",labels),"Specific description");
  assert.equal(plainName("Unknown",labels),"");
  assert.equal(matching(samples,[7],"reptile",labels).length,2);
  const row={latitude:52,longitude:-110,older:12,younger:10,fossils:[["Hylonomus",1]]};
  assert.equal(findNearby([row],{lat:52,lon:-110,radius:1,query:"early reptile",labels}).length,1);
});
test("formation strips span the outer bounds in oldest-first order",()=>{
  const ranges=spans({presets:{A:[1],B:[2,3]},collections:[
    {id:1,old:8,young:7},{id:2,old:40,young:30},{id:3,old:33,young:20}]});
  assert.deepEqual(ranges.map(r=>r.name),["B","A"]);
  assert.equal(years(ranges[0]),"40–20 million years ago");
});
