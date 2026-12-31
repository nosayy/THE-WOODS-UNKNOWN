import test from 'node:test';
import assert from 'node:assert/strict';
import {createGamepadReader} from './gamepad-input.js';
const pad=(pressed=[],axes=[0,0,0,0],index=0)=>({index,connected:true,mapping:'standard',axes,buttons:Array.from({length:17},(_,i)=>({pressed:pressed.includes(i)}))});
test('standard gamepad uses radial deadzone and only fresh edges trigger single actions',()=>{
  const read=createGamepadReader();
  read([pad()]);
  const first=read([pad([0,5,9],[.03,.04,.8,-.4])],.16);
  assert.deepEqual(first.move,{x:0,y:0});
  assert.ok(first.look.x>.6);assert.ok(first.look.y<0);
  assert.equal(first.sprint,true);assert.equal(first.edge.jump,true);assert.equal(first.edge.pause,true);
  assert.equal(read([pad([0,5,9])]).edge.pause,false);
  read([pad()]);assert.equal(read([pad([0])]).edge.jump,true);
});
test('disconnect clears previously held state and a reconnected held button cannot re-trigger',()=>{
  const read=createGamepadReader();
  read([pad()]);read([pad([0,5])]);
  const disconnected=read([]);assert.equal(disconnected.connected,false);assert.equal(disconnected.sprint,false);
  const reconnected=read([pad([0,5])]);assert.equal(reconnected.edge.jump,false);
  read([pad()]);assert.equal(read([pad([0])]).edge.jump,true);
});
test('non-standard mappings and invalid axes are ignored safely',()=>{
  const read=createGamepadReader();
  assert.equal(read([{...pad(),mapping:''}]).connected,false);
  const result=read([pad([], [NaN,Infinity,0,0])]);
  assert.deepEqual(result.move,{x:0,y:0});
});
