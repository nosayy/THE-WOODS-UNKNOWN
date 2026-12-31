import test from 'node:test';
import assert from 'node:assert/strict';
import {bindRendererRecovery, bootRuntime} from './runtime-recovery.js';

test('loss stops frames and prevents browser default; restoration stays locked until explicit acknowledgement',()=>{
  const canvas=new EventTarget(), events=[];
  const gate=bindRendererRecovery(canvas,{onChange:s=>events.push(s)});
  assert.equal(gate.canAdvance(),true);
  const lost=new Event('webglcontextlost',{cancelable:true});
  canvas.dispatchEvent(lost);
  assert.equal(lost.defaultPrevented,true);
  assert.equal(gate.canAdvance(),false);
  assert.equal(gate.state,'lost');
  assert.equal(gate.acknowledge(),false);
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(gate.state,'restored');
  assert.equal(gate.canAdvance(),false);
  assert.equal(gate.acknowledge(),true);
  assert.equal(gate.canAdvance(),true);
  assert.deepEqual(events,['lost','restored','ready']);
});
test('repeated loss and unexpected restore do not trigger duplicate lifecycle callbacks',()=>{
  const canvas=new EventTarget(), events=[];
  const gate=bindRendererRecovery(canvas,{onChange:s=>events.push(s)});
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(gate.state,'ready');
  canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  assert.deepEqual(events,['lost','restored','lost']);
  gate.dispose();
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(gate.state,'lost');
});
test('boot failure from a missing module is reported without unhandled rejection or extra initialization',async()=>{
  const failures=[], sequence=[];
  const result=await bootRuntime({loadGame:async()=>{sequence.push('game');throw new Error('module unavailable');},loadHud:async()=>sequence.push('hud'),onError:e=>failures.push(e.message)});
  assert.equal(result,false);
  assert.deepEqual(sequence,['game']);
  assert.deepEqual(failures,['module unavailable']);
});
test('successful boot starts the HUD once after the game module',async()=>{
  const sequence=[];
  assert.equal(await bootRuntime({loadGame:async()=>sequence.push('game'),loadHud:async()=>sequence.push('hud'),onError:()=>assert.fail()}),true);
  assert.deepEqual(sequence,['game','hud']);
});
test('native loss preceding event prevents rendering and preserves explicit acknowledgement',()=>{
  const canvas=new EventTarget(),events=[];
  let nativeLost=false,draws=0;
  const gate=bindRendererRecovery(canvas,{isContextLost:()=>nativeLost,onChange:s=>events.push(s)});
  assert.equal(gate.render(()=>draws++),true);
  nativeLost=true;
  assert.equal(gate.canAdvance(),false);
  assert.equal(gate.render(()=>draws++),false);
  assert.equal(draws,1);
  canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  nativeLost=false;
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(gate.render(()=>draws++),false);
  nativeLost=true;
  assert.equal(gate.acknowledge(),false);
  nativeLost=false;
  assert.equal(gate.acknowledge(),true);
  assert.equal(gate.render(()=>draws++),true);
  assert.deepEqual(events,['lost','restored','ready']);
});
test('a render throw is handled only while the real GL context is lost',()=>{
  const canvas=new EventTarget();
  let nativeLost=false;
  const gate=bindRendererRecovery(canvas,{isContextLost:()=>nativeLost});
  const unexpected=new TypeError('shaderSource');
  assert.throws(()=>gate.render(()=>{throw unexpected;}),e=>e===unexpected);
  assert.equal(gate.render(()=>{nativeLost=true;throw unexpected;}),false);
  assert.equal(gate.canAdvance(),false);
});
