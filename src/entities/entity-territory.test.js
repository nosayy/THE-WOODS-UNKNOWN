import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerritoryCircuit} from './entity-territory.js';
import {createAttackAdvance} from './entity-attack-advance.js';
const a={x:2,z:1},b={x:-10,z:485},c={x:-30,z:485},d={x:8,z:3};
let unlocked=true;
const links=[{id:'cave',inbound:true,from:a,to:b,unlocked:()=>unlocked},{id:'exit',inbound:false,from:c,to:d,unlocked:()=>unlocked}];
const nodes=[{id:'enter',point:a,portal:'cave',inbound:true},{id:'cave',point:{x:-20,z:485},dwell:.3},{id:'leave',point:c,portal:'exit',inbound:false},{id:'outside',point:{x:12,z:3},dwell:.2}];
const ctx=(entity,extra={})=>({entity,eligible:true,links,isBlocked:()=>false,occupied:()=>false,...extra});
test('patrol has independent destination and can only cross reached, unlocked, vacant authored portal after dwell',()=>{
 const p=createTerritoryCircuit(nodes,{initialDelay:0});let r=p.update(.1,ctx({x:0,z:0}));assert.deepEqual(r.target,a);assert.equal(r.cross,null);
 unlocked=false;assert.equal(p.update(.1,ctx(a)).cross,null);unlocked=true;
 for(let i=0;i<20;i++)assert.equal(p.update(.1,ctx(a,{occupied:()=>true})).cross,null);
 for(let i=0;i<7;i++)assert.equal(p.update(.1,ctx(a)).cross,null);
 r=p.update(.1,ctx(a));assert.equal(r.cross,links[0]);assert.deepEqual(p.update(.1,ctx(b)).target,nodes[1].point);
});
test('territory interruption and old/modern checkpoint restoration never teleport or fall back to player location',()=>{
 const p=createTerritoryCircuit(nodes,{initialDelay:0});p.update(.1,ctx(a));const s=p.snapshot();
 p.update(.1,ctx(a,{eligible:false}));assert.equal(p.snapshot().wait,0);assert.ok(p.restore(s,a));assert.ok(p.restore(undefined,c));assert.equal(p.snapshot().index,2);
 assert.equal(p.restore({index:999,delay:0,wait:0},a),false);
});
test('pounce physically advances fixed facing before contact but stops on wall/body and never follows turning target',()=>{
 const p=createAttackAdvance();let entity={x:0,z:0};p.start({clip:'Pounce',facingX:0,facingZ:1});
 for(let i=0;i<18;i++)entity=p.advance({entity,phase:'windup',phaseTime:i*.05,delta:.05,windup:.9,isBlocked:()=>false});
 assert.ok(entity.z>=1.35&&entity.z<=1.5);assert.equal(entity.x,0);
 const end=entity;p.advance({entity,phase:'strike',phaseTime:0,delta:.05,windup:.9,isBlocked:()=>false});assert.deepEqual(entity,end);
 p.start({clip:'Pounce',facingX:0,facingZ:1});entity={x:0,z:0};
 for(let i=0;i<18;i++)entity=p.advance({entity,phase:'windup',phaseTime:i*.05,delta:.05,windup:.9,isBlocked:(x,z)=>z>=.6&&z<=.7});
 assert.ok(entity.z<.6);const stopped=entity.z;entity=p.advance({entity,phase:'windup',phaseTime:.89,delta:.05,windup:.9,isBlocked:()=>false});assert.equal(entity.z,stopped);
});
