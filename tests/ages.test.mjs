import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,matching,timeSeries} from '../web/ages-model.mjs';
import {layers} from '../web/rock-model.mjs';
import fs from 'node:fs';
test('whole ranges include endpoint overlaps while slider checks one instant',()=>{
 const pt={latitude:49,longitude:-123},age={older:2,younger:1};
 const row={...pt,province:'BC',fossils:[['A',2]]};
 const results=collect([{...row,older:3,younger:2},{...row,older:1,younger:0},{...row,older:null,younger:null}],pt,age,{});
 assert.equal(results.length,2);assert.deepEqual(timeSeries(results,age,3).map(t=>t.count),[1,0,1]);
 assert.equal(matching(results,{province:'NS'}).length,0);
 assert.equal(matching(results,{query:'a'}).length,2);
});
test('all saved points have distinct names and usable source references',()=>{
 const maps=JSON.parse(fs.readFileSync(new URL('../web/data/age-maps.json',import.meta.url)));
 assert.equal(new Set(maps.map(p=>p.slug)).size,maps.length);
 for(const map of maps)assert.ok(layers(map.record).some(u=>u.age));
});
test('source spelling variants cannot invent additional provinces',async()=>{
 const {region,other}=await import('../web/ages-model.mjs');
 assert.equal(region('Brithish Columbia'),'British Columbia');
 assert.equal(region('Québec'),region('Quebec'));
 assert.equal(region('British Columbia-Alberta'),other);
});
