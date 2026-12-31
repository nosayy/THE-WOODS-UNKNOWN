import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_BATTERY_PICKUPS,findBatteryDropSlot,normalizeOversizedBatteryCheckpoint} from './battery-pool.js';
const row=(collected=false,countsForQuest=false,x=0)=>({x,z:1,collected,countsForQuest});
test('reuse only collected dynamic batteries and never a fixed or quest row',()=>{
 const rows=[row(true,true),row(true),row(true,true),row(false),row(true)];
 assert.equal(findBatteryDropSlot(rows,2),4);
 assert.equal(findBatteryDropSlot(rows.slice(0,4),2),4);
 assert.equal(findBatteryDropSlot(Array.from({length:MAX_BATTERY_PICKUPS},()=>row(false)),2),null);
});
test('one battery can cycle forever without accumulating slots',()=>{
 const rows=Array.from({length:10},()=>row(false,true));
 for(let n=0;n<100;n++){
  const i=findBatteryDropSlot(rows,10);
  if(i===rows.length)rows.push(row(false,false,n));else rows[i]=row(false,false,n);
  rows[i].collected=true;
 }
 assert.equal(rows.length,11);
 assert.equal(rows.slice(0,10).every(p=>!p.collected&&p.countsForQuest),true);
});
test('recover old oversized checkpoint by dropping only spent dynamic rows, preserving fixed IDs and active positions',()=>{
 const fixed=Array.from({length:10},(_,i)=>row(i===0,true,i));
 const dynamic=Array.from({length:55},(_,i)=>row(i!==4&&i!==47,i===13,100+i));
 const original={world:{layoutVersion:2,pickups:[...fixed,...dynamic],medkits:[],story:{coopWorldSnapshot:{collectedPickups:['field-notebook','battery-0','battery-10','battery-14','battery-23','battery-57']}}},player:{health:{current:67}}};
 const recovered=normalizeOversizedBatteryCheckpoint(original,10);
 assert.notEqual(recovered,original);
 assert.equal(original.world.pickups.length,65);
 assert.deepEqual(recovered.world.pickups.slice(0,10),fixed);
 assert.deepEqual(recovered.world.pickups.slice(10).map(p=>p.x),[104,113,147]);
 assert.deepEqual(recovered.world.story.coopWorldSnapshot.collectedPickups,['field-notebook','battery-0','battery-11']);
 assert.equal(recovered.player.health.current,67);
});
test('never silently discard active or malformed pickups; leave valid snapshots unchanged',()=>{
 const snap={world:{layoutVersion:2,pickups:Array.from({length:51},()=>row(false)),story:{}},player:{}};
 assert.equal(normalizeOversizedBatteryCheckpoint(snap,10),snap);
 const small={world:{layoutVersion:2,pickups:[row()],story:{}},player:{}};
 assert.equal(normalizeOversizedBatteryCheckpoint(small,10),small);
 const malformed={world:{layoutVersion:2,pickups:[...Array.from({length:50},()=>row(true)),{collected:true}]},player:{}};
 assert.equal(normalizeOversizedBatteryCheckpoint(malformed,10),malformed);
});
test('final restored rows rebuild only battery IDs, including newly inserted legacy fixed slots',async()=>{
 const {rebuildBatteryPickupIds}=await import('./battery-pool.js');
 const rows=[row(true),row(false),row(true),row(false)];
 const shared={collectedPickups:['field-notebook','battery-3','first-aid-0','battery-84','battery-0'],revision:7};
 const result=rebuildBatteryPickupIds(shared,rows);
 assert.deepEqual(result.collectedPickups,['field-notebook','first-aid-0','battery-0','battery-2']);
 assert.equal(result.revision,7);
 assert.deepEqual(shared.collectedPickups,['field-notebook','battery-3','first-aid-0','battery-84','battery-0']);
});
