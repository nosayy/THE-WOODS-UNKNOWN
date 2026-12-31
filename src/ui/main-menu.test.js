import test from 'node:test';
import assert from 'node:assert/strict';
import {createMenuLaunchState,createMenuFrameClock,checkpointPreview} from './main-menu.js';

test('new game waits for storage and requires explicit confirmation with existing checkpoint',()=>{
  const flow=createMenuLaunchState();
  assert.equal(flow.request('new'),'wait');
  flow.resolveSave('available');
  assert.equal(flow.request('new'),'confirm');
  assert.equal(flow.request('continue'),'launch');
  flow.failed();
  assert.equal(flow.request('new'),'confirm');
  assert.equal(flow.confirmNew(),'launch');
  assert.equal(flow.request('new'),'busy');
});
test('new game can start without saved progress, but unknown storage requires confirmation',()=>{
  const flow=createMenuLaunchState();
  flow.resolveSave('empty');
  assert.equal(flow.request('continue'),'unavailable');
  assert.equal(flow.request('new'),'launch');
  flow.failed();
  flow.resolveSave('unknown');
  assert.equal(flow.request('new'),'confirm');
  assert.equal(flow.request('continue'),'unavailable');
});
test('solo cannot launch while a cooperative session exists; cooperative launch is separate',()=>{
  const flow=createMenuLaunchState();
  flow.resolveSave('available');
  assert.equal(flow.request('continue',true),'coop');
  assert.equal(flow.request('new',true),'coop');
  assert.equal(flow.confirmNew(true),'coop');
  assert.equal(flow.request('coop',false),'unavailable');
  assert.equal(flow.request('coop',true),'launch');
  assert.equal(flow.request('continue',false),'busy');
});
test('menu renderer runs at bounded frequency and freezes in reduced-motion or hidden tabs',()=>{
  const clock=createMenuFrameClock({fps:24});
  assert.equal(clock.frame(0).draw,true);
  assert.equal(clock.frame(16).draw,false);
  assert.equal(clock.frame(42).draw,true);
  assert.equal(clock.frame(60,{hidden:true}).draw,false);
  const resumed=clock.frame(30000);
  assert.equal(resumed.draw,true);assert.equal(resumed.delta,0);
  assert.equal(clock.frame(30050,{reducedMotion:true}).draw,true);
  assert.equal(clock.frame(31000,{reducedMotion:true}).draw,false);
  clock.invalidate();
  assert.equal(clock.frame(31500,{reducedMotion:true}).draw,true);
});
test('checkpoint preview uses saved physical location and not the next objective',()=>{
  const make=(position)=>({savedAt:123,world:{quests:{main:{stageId:'follow_tracks'}},story:{}},player:{transform:{position}}});
  assert.deepEqual(checkpointPreview(make([3,1,-29]),[]),{location:'Tábor 04',savedAt:123});
  assert.equal(checkpointPreview(make([-68,1,440]),[]).location,'LUMEN');
  assert.equal(checkpointPreview(make([-94,1,485.8]),[]).location,'Pivnica dielne');
  assert.equal(checkpointPreview(make([-105,1,485.8]),[]).location,'Povala strážcu');
  assert.equal(checkpointPreview(make([123,1,123]),[{id:'watchtower',x:123,z:123}]).location,'Strážna veža');
  assert.equal(checkpointPreview(null,[]),null);
});
