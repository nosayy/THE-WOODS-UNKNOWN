import test from 'node:test';
import assert from 'node:assert/strict';
import { LUMEN_ACTIONS, circuitFrom, canOperateCircuit, circuitEffects, lumenRoomLayout } from './lumen-circuit.js';
const lab={labDoorOpen:true,reportRead:true,powerRestored:false};
const state=doors=>circuitFrom(lab,doors);
const at=(id)=>({x:LUMEN_ACTIONS[id].x,z:520+LUMEN_ACTIONS[id].z});
const permit=(id,doors={},opts={})=>canOperateCircuit(id,state(doors),at(id),520,()=>true,opts);
test('restore only with a physical recovered and socketed module and a selected route',()=>{
 assert.equal(permit('bunker-power-console'),false);
 assert.equal(permit('lumen-module-socket'),false);
 const recovered={'lumen-module-recovered':true};
 assert.equal(permit('lumen-module-socket',recovered),true);
 assert.equal(permit('bunker-power-console',{...recovered,'lumen-module-mounted':true}),false);
 for(const bright of [false,true])assert.equal(permit('bunker-power-console',{...recovered,'lumen-module-mounted':true,'lumen-route-bright':bright}),true);
});
test('route quiet is an explicit choice, and a mounted module cannot be recollected',()=>{
 const doors={'lumen-module-recovered':true,'lumen-module-mounted':true,'lumen-route-bright':false};
 assert.equal(state(doors).route,'quiet');
 assert.equal(permit('lumen-module',doors),false);
 assert.equal(permit('lumen-route-bright',doors),true);
 assert.equal(permit('lumen-route-quiet',doors),false);
});
test('locked access, remote forged action and through-wall interaction are rejected',()=>{
 assert.equal(canOperateCircuit('lumen-module',circuitFrom({...lab,labDoorOpen:false},{}),at('lumen-module'),520,()=>true),false);
 assert.equal(canOperateCircuit('lumen-module',state({}),{x:0,z:0},520,()=>true),false);
 assert.equal(canOperateCircuit('lumen-module',state({}),at('lumen-module'),520,()=>false),false);
 const complete=circuitFrom({...lab,powerRestored:true},{});
 assert.equal(complete.moduleMounted,true);assert.equal(complete.route,'legacy');
 assert.equal(canOperateCircuit('lumen-route-bright',complete,at('lumen-route-bright'),520,()=>true),false);
});
test('both routes restore the archive but light and noise have distinct costs',()=>{
 const q=circuitEffects('quiet'),b=circuitEffects('bright');
 assert.ok(q.noise<b.noise);assert.ok(q.lighting<b.lighting);assert.ok(q.lighting>0);assert.ok(q.hum<b.hum);assert.ok(b.hz>q.hz);
});
test('room partitions leave a real central route, controls remain inside the bunker',()=>{
 for(const box of lumenRoomLayout){
  assert.ok(Math.abs(box.z+34.2)-box.d/2>1.3,JSON.stringify(box));
 }
 for(const a of Object.values(LUMEN_ACTIONS)){assert.ok(a.x>-77.54&&a.x<-64);assert.ok(Math.abs(a.z+34.2)<4);}
});
