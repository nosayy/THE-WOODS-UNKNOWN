import test from 'node:test';
import assert from 'node:assert/strict';
import {witnessedPassage,advancePassage} from './entity-passage.js';
const from={x:1,z:2},to={x:-20,z:485},entity={x:1,z:5};
const link={from,to,unlocked:()=>true};
const args={links:[link],from,to,entity,visible:true,state:'chasing',slot:'player-1'};
test('only a real sensed and unlocked crossing can be pursued',()=>{
 assert.ok(witnessedPassage(args));assert.equal(witnessedPassage({...args,visible:false}),null);
 assert.equal(witnessedPassage({...args,state:'roaming'}),null);
 assert.equal(witnessedPassage({...args,links:[{...link,unlocked:()=>false}]}),null);
 assert.equal(witnessedPassage({...args,entity:{x:1,z:40}}),null);
});
test('must reach entrance, wait and not materialize on player',()=>{
 const initial=witnessedPassage(args),cfg={entity:from,target:to,slot:'player-1',isBlocked:()=>false};
 assert.equal(advancePassage(initial,{...cfg,dt:1,entity}).cross,false);
 assert.equal(advancePassage(initial,{...cfg,dt:1,occupied:true}).cross,false);
 const first=advancePassage(initial,{...cfg,dt:.4});assert.equal(first.cross,false);
 assert.equal(advancePassage(first.trail,{...cfg,dt:.4}).cross,true);
 assert.equal(advancePassage(initial,{...cfg,dt:1,target:from}).trail,null);
});
