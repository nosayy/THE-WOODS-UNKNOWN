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

test('30 replay seeds swap only the two optional cellar supports, preserving IDs and legal retrieval',async()=>{
 const {applyCellarSupplyLayout}=await import('./interior-actions.js');
 const {CELLAR,cellarSupplyPoints}=await import('./cellar-layout.js');
 const initial=createInteriorLayout(origin),variants=new Set();
 const left=CELLAR.battery,right=CELLAR.medkit;
 assert.deepEqual(cellarSupplyPoints(0),{battery:left,medkit:right});
 for(let seed=1;seed<=30;seed++){
  const a=createInteriorLayout(origin),b=createInteriorLayout(origin),points=applyCellarSupplyLayout(a,seed);
  applyCellarSupplyLayout(b,JSON.parse(JSON.stringify(seed)));
  assert.deepEqual(a,b);assert.deepEqual(Object.keys(a),Object.keys(initial));
  for(const id of Object.keys(a))if(![flag.cellarBattery,flag.cellarMedkit].includes(id))assert.deepEqual(a[id],initial[id]);
  variants.add(points.battery.x);assert.deepEqual([points.battery.x,points.medkit.x].sort(),[left.x,right.x].sort());
  for(const [id,p] of [[flag.cellarBattery,points.battery],[flag.cellarMedkit,points.medkit]]){
   assert.deepEqual(a[id].point,p);
   const actor={x:p.x,z:p.z-.94};const command={kind:'door_state_changed',targetId:id,value:true};
   assert.ok(canInteriorCommand(a,{},command,actor,true,[]));
   assert.equal(canInteriorCommand(a,{[id]:true},command,actor,true,[]),false);
  }
  applyCellarSupplyLayout(a,0);assert.deepEqual(a,initial);
 }
 assert.equal(variants.size,2);
});
