import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDoorPressure} from './door-pressure.js';
const input={enabled:true,closed:true,source:'door',body:{x:1,z:6},origin:{x:1,z:10},memory:{x:1,z:9}};
test('latch needs sustained evidence at exterior, second warning then one breach and cooldown',()=>{
 const door=createDoorPressure(),frames=Array.from({length:400},()=>door.update(.04,input));
 for(const k of ['start','knock','breakLatch'])assert.equal(frames.filter(f=>f[k]).length,1);
 assert.ok(frames.findIndex(f=>f.breakLatch)>=59);
});
test('latch cannot attack inside, enter on soft steps, through other solids or retain partial progress',()=>{
 for(const patch of [{enabled:false},{closed:false},{memory:null},{source:'quiet-step'},{body:{x:1,z:8}},{blocked:true},{memory:{x:1,z:14}}]){
  const door=createDoorPressure();
  for(let i=0;i<20;i++)door.update(.1,input);
  assert.ok(!door.update(.09,{...input,...patch}).warning);
  assert.ok(door.update(.1,input).start);
 }
});
