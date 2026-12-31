import test from 'node:test';
import assert from 'node:assert/strict';
import {INTERIOR_FLAGS,createInteriorLayout,interiorIntent,canInteriorCommand,interiorCollider,interiorFlagSnapshot} from './interior-actions.js';
const origin={x:100,z:200}, layout=createInteriorLayout(origin);
const flag=INTERIOR_FLAGS;
const position=id=>layout[id].point;
test('drawer reveals fuse, power is gated and fail-safe',()=>{
 const s={};
 assert.equal(interiorIntent(layout,flag.fuse,s),null);
 assert.equal(interiorIntent(layout,flag.power,s),null);
 assert.equal(interiorIntent(layout,flag.drawer,s),true);
 assert.equal(interiorIntent(layout,flag.cupboard,s),true);
 s[flag.drawer]=true;
 assert.equal(interiorIntent(layout,flag.fuse,s),true);
 s[flag.fuse]=true;
 assert.equal(interiorIntent(layout,flag.power,s),true);
 s[flag.power]=true;
 assert.equal(interiorIntent(layout,flag.power,s),false);
});
test('floorboard exposes note only after opened; read remains available',()=>{
 const s={};
 assert.equal(interiorIntent(layout,flag.note,s),null);
 s[flag.floorboard]=true;
 assert.equal(interiorIntent(layout,flag.note,s),true);
 s[flag.note]=true;
 assert.equal(interiorIntent(layout,flag.note,s),null);
});
test('host rejects forged or remote out-of-range commands, stale toggles, dead players and occupied doorway',()=>{
 const s={[flag.exit]:true},cmd={kind:'door_state_changed',targetId:flag.barricade,value:true};
 assert.ok(canInteriorCommand(layout,s,cmd,position(flag.barricade),true,[]));
 assert.equal(canInteriorCommand(layout,s,cmd,{x:0,z:0},true,[]),false);
 assert.equal(canInteriorCommand(layout,s,cmd,{x:NaN,z:0},true,[]),false);
 assert.equal(canInteriorCommand(layout,s,cmd,position(flag.barricade),false,[]),false);
 assert.equal(canInteriorCommand(layout,s,{...cmd,kind:'pickup_collected'},position(flag.barricade),true,[]),false);
 assert.equal(canInteriorCommand(layout,{[flag.barricade]:true},cmd,position(flag.barricade),true,[]),false);
 const occupied={x:origin.x,z:origin.z+2.35};
 assert.equal(canInteriorCommand(layout,s,cmd,position(flag.barricade),true,[occupied]),false);
 // A barricade cannot be deployed without an already opened rear exit.
 assert.equal(canInteriorCommand(layout,{},cmd,position(flag.barricade),true,[]),false);
});
test('open rear exit precedes front barricade; cannot close it while barricaded',()=>{
 const s={[flag.exit]:true};
 const cmd={kind:'door_state_changed',targetId:flag.barricade,value:true};
 assert.ok(canInteriorCommand(layout,s,cmd,position(flag.barricade),true,[]));
 s[flag.barricade]=true;
 assert.equal(interiorIntent(layout,flag.exit,s),null);
 assert.equal(interiorIntent(layout,flag.barricade,s),false);
 const c=interiorCollider(origin,'barricade',true,.38);
 assert.ok(origin.x>c.minX&&origin.x<c.maxX);
});
test('snapshot rejects unknown values and old state defaults safely',()=>{
 assert.deepEqual(interiorFlagSnapshot({unknown:true,[flag.fuse]:'yes'}),{});
 assert.deepEqual(interiorFlagSnapshot({[flag.drawer]:true}),{[flag.drawer]:true});
 assert.deepEqual(interiorFlagSnapshot(undefined),{});
});

test('safe cellar supplies and attic note are one-time host flags',()=>{
 for(const id of [flag.cellarBattery,flag.cellarMedkit,flag.atticNote]){
  const cmd={kind:'door_state_changed',targetId:id,value:true},p=position(id);
  assert.ok(canInteriorCommand(layout,{},cmd,p,true,[]));
  assert.equal(canInteriorCommand(layout,{[id]:true},cmd,p,true,[]),false);
  assert.equal(canInteriorCommand(layout,{},cmd,origin,true,[]),false);
 }
});

test('workshop mechanisms emit recognized door and interaction noise, loudest at barricade',async()=>{
 const {interiorNoise}=await import('./interior-actions.js');
 const {getEntityStimulusResponse}=await import('../entities/entity-response.js');
 const {getEntitySearchTarget}=await import('../entities/entity-search.js');
 const loud=interiorNoise(flag.barricade),door=interiorNoise(flag.exit),quiet=interiorNoise(flag.drawer);
 assert.ok(loud.loudness>door.loudness&&door.loudness>quiet.loudness);
 for(const cue of [loud,door,quiet]){
  assert.ok(getEntityStimulusResponse({lastKnownSource:cue.kind,heardNoise:true,heardNoiseLoudness:cue.loudness}).awareness>0);
  assert.ok(getEntitySearchTarget({entityX:0,entityZ:0,memoryX:1,memoryZ:1,memoryAge:2,source:cue.kind}));
 }
});

test('one-time shelter supplies must wait for pending inventory/world transactions',async()=>{
 const {canTakeInteriorSupply}=await import('./interior-actions.js');
 assert.equal(canTakeInteriorSupply({pending:0,locked:false,roomInInventory:true}),true);
 assert.equal(canTakeInteriorSupply({pending:1,locked:false,roomInInventory:true}),false);
 assert.equal(canTakeInteriorSupply({pending:0,locked:true,roomInInventory:true}),false);
 assert.equal(canTakeInteriorSupply({pending:0,locked:false,roomInInventory:false}),false);
});
