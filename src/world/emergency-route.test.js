import test from 'node:test';
import assert from 'node:assert/strict';
import {emergencyRouteMarkers,drainCharge,emergencyExitFor,emergencyRouteVisible} from './emergency-route.js';
import {GAME_CONFIG} from '../core/game-config.js';
import {UNDERGROUND_Z,blocked} from './valley.js';
import {createStaminaSystem} from '../player/stamina-system.js';
import {createHealthSystem} from '../player/health-system.js';
const drain=GAME_CONFIG.FLASHLIGHT_DRAIN_PER_SECOND;

test('safe passive underground exit indicators use dry floor coordinates and respect the stone gate boundary',()=>{
 const markers=emergencyRouteMarkers(UNDERGROUND_Z);
 assert.ok(markers.length>=10&&markers.length<=20);
 for(const row of markers){
  assert.ok(!blocked(row.x,row.z),JSON.stringify(row));
  const goal=emergencyExitFor(row.x,UNDERGROUND_Z);
  assert.equal(row.direction,Math.sign(goal.x-row.x));
  assert.equal(goal.id,row.x> -34.8?'shadow-cave-out':'mine-cavern-out');
 }
 assert.equal(emergencyExitFor(-22,UNDERGROUND_Z).id,'shadow-cave-out');
 assert.equal(emergencyExitFor(-71,UNDERGROUND_Z).id,'mine-cavern-out');
});
test('three light-use strategies consume charge deterministically without any recharge or drain while paused/off',()=>{
 const normal={active:true,on:true,inPocket:false,rate:drain};
 const full=drainCharge(100,300,normal), conserve=drainCharge(100,120,normal), hazard=drainCharge(100,300,{...normal,inPocket:true});
 assert.ok(conserve>full&&full>hazard&&hazard>=0);
 assert.equal(drainCharge(1,90,{...normal,on:false}),1);
 assert.equal(drainCharge(1,90,{...normal,active:false}),1);
 assert.equal(drainCharge(1,90,normal),0);
 assert.equal(drainCharge(0,90,normal),0);
 assert.equal(drainCharge(20,-1,normal),20);
});
test('exhausted or injured players retain actual recovery by releasing sprint, not fabricated supplies',()=>{
 const stamina=createStaminaSystem({initialStamina:100});
 stamina.update(5,{draining:true,recovering:false});assert.equal(stamina.getSnapshot().exhausted,true);
 stamina.update(1.5,{draining:false,recovering:true});assert.ok(stamina.canSprint());
 const health=createHealthSystem({initialHealth:25});assert.equal(health.getSnapshot().condition,'critical');
 assert.equal(health.getSnapshot().current,25);assert.equal(health.getSnapshot().incapacitated,false);
});

test('photoluminescent egress marks render only on the unlit underground route',()=>{
 assert.ok(emergencyRouteVisible({underground:true,flashlightOn:false}));
 assert.equal(emergencyRouteVisible({underground:true,flashlightOn:true}),false);
 assert.equal(emergencyRouteVisible({underground:false,flashlightOn:false}),false);
});
