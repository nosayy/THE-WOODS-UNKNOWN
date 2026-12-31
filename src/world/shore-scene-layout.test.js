import test from 'node:test';
import assert from 'node:assert/strict';
import { shoreSceneLayout, shoreIdentity, bridgeFasteners } from './shore-scene-layout.js';
import {shoreDistance,terrain,trailDistance,siteDistance,bridges,wet} from './valley.js';
import {pierPathDistance,onFishingPier,bridgePoint} from './water-layout.js';
const environment={shoreDistance,terrain,trailDistance,siteDistance,bridges,pierPathDistance,onFishingPier};
test('authored shoreline clusters remain in the physical bank band, clear routes and pier',()=>{
 const rows=shoreSceneLayout(environment);
 assert.ok(rows.length>150 && rows.length<2600);
 assert.deepEqual(rows,shoreSceneLayout(environment));
 for(const p of rows){
   const d=shoreDistance(p.x,p.z);
   assert.ok(d>=-.48&&d<=3.35);
   assert.ok(trailDistance(p.x,p.z)>=3.1&&pierPathDistance(p.x,p.z)>2.8&&!onFishingPier(p.x,p.z));
   if(wet(p.x,p.z))assert.ok(p.kind==='reed'||p.kind==='sedge');
   assert.ok(p.y<=terrain(p.x,p.z)+.04);
 }
 for(const id of ['silent','west','east','river'])assert.ok(rows.filter(p=>p.identity===id).length>20,id);
});
test('shoreline creates distinct local compositions rather than one repeated shoreline',()=>{
 const rows=shoreSceneLayout(environment);
 for(const id of ['silent','west','east','river']){
   const count=k=>rows.filter(p=>p.identity===id&&p.kind===k).length;
   assert.ok(count('reed')+count('sedge')>0&&count('stone')>0&&count('timber')>0,id);
 }
 assert.equal(shoreIdentity(-358,-96),'silent');
 assert.equal(shoreIdentity(-133,190),'west');
 assert.equal(shoreIdentity(199,185),'east');
});
test('bridge hardware occupies rails, not the walking envelope',()=>{
 for(const a of bridgeFasteners()){
   assert.ok(Math.abs(a.v)>=2.30&&Math.abs(a.u)<=12.3);
   assert.ok(a.y>=.48&&a.y<=1.24);
 }
});
