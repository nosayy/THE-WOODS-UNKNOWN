import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEntityAnimationBridge } from './entity-animation-bridge.js';

test('one GLB contains the reviewed skinned entity and all five canonical clips', () => {
  const file=readFileSync(new URL('../../assets/entities/forest-entity.glb',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'glTF');
  assert.equal(file.readUInt32LE(8),file.length);
  const gltf=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(gltf.meshes.length,1);
  assert.equal(gltf.skins[0].joints.length,52);
  assert.deepEqual(gltf.animations.map(x=>x.name).sort(),['Attack','Death','Idle','Run','Walk']);
  for(const a of gltf.animations) assert.equal(a.channels.length,156);
  assert.ok(file.length<10_000_000);
});
test('attack and death are one-shot and walking loops',()=>{
  let activeName;const calls=[];
  const rig={clipNames:['Idle','Walk','Run','Attack','Death'],get activeName(){return activeName},play(name,opts){activeName=name;calls.push([name,opts]);return true},update(){}};
  const b=createEntityAnimationBridge({entity:{},controller:rig,fallback(){}});
  b.update({phase:'stalking',delta:.05});b.update({phase:'attacking',delta:.05});b.update({phase:'dead',delta:.05});
  assert.equal(calls[0][1].loop,true);assert.equal(calls[1][1].loop,false);assert.equal(calls[2][1].loop,false);assert.equal(calls[2][1].clampWhenFinished,true);
});
