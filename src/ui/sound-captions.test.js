import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundCaptionQueue,readSoundCaptionPreference,writeSoundCaptionPreference,classifySoundCaption,captionText} from './sound-captions.js';
const near={gain:.85,pan:-.8,distance:5,category:'effects'};
const cue=(kind,extra={})=>({kind,...near,...extra});
test('captions require genuine sufficiently audible local cue; no distant, occluded or invalid threat reveal',()=>{
  assert.equal(classifySoundCaption(cue('heavy-step',{distance:20})),null);
  assert.equal(classifySoundCaption(cue('growl',{distance:12,occluded:true})),null);
  assert.equal(classifySoundCaption(cue('warning',{distance:18})),null);
  assert.equal(classifySoundCaption(cue('door',{gain:.02})),null);
  assert.equal(classifySoundCaption(cue('heavy-step',{gain:.18,occluded:true})),null);
  assert.equal(classifySoundCaption(cue('unknown')),null);
  assert.equal(classifySoundCaption(cue('growl',{distance:NaN})),null);
  assert.equal(classifySoundCaption(cue('warning',{mixLevel:0})),null);
  assert.equal(classifySoundCaption(cue('radio',{distance:-1})),null);
});
test('direction is a coarse audible side only, occlusion hides direction and uses neutral sound wording',()=>{
  const left=classifySoundCaption(cue('heavy-step'));
  assert.equal(captionText(left,'sk'),'Ťažké kroky · vľavo');
  assert.equal(captionText(classifySoundCaption(cue('heavy-step',{pan:.85})),'en'),'Heavy footsteps · right');
  assert.equal(captionText(classifySoundCaption(cue('growl',{occluded:true})),'en'),'Muffled growl');
  assert.equal(captionText(classifySoundCaption(cue('door',{pan:.1})),'sk'),'Dvere');
  assert.equal(captionText(classifySoundCaption(cue('warning')),'en'),'Roar · left');
  assert.equal(captionText(classifySoundCaption(cue('radio')),'sk'),'Rádio · vľavo');
});
test('opt in, expiry, bounded priority and deduplication keep warning visible without tracking a moving source',()=>{
  let now=0;const queue=createSoundCaptionQueue({now:()=>now});
  assert.equal(queue.push(cue('heavy-step')),false);assert.equal(queue.snapshot().length,0);
  queue.setEnabled(true);queue.push(cue('heavy-step'));queue.push(cue('door'));
  assert.equal(queue.snapshot().length,2);
  now=100;queue.push(cue('heavy-step',{pan:.8}));
  assert.equal(queue.snapshot().find(x=>x.kind==='heavy-step').direction,'left');
  queue.push(cue('warning'));assert.deepEqual(queue.snapshot().map(x=>x.kind),['warning','heavy-step']);
  now=150;queue.push(cue('radio'));assert.deepEqual(queue.snapshot().map(x=>x.kind),['warning','heavy-step']);
  now=1200;assert.deepEqual(queue.snapshot().map(x=>x.kind),['warning']);
  now=3000;assert.deepEqual(queue.snapshot(),[]);
  queue.push(cue('door'));queue.setEnabled(false);assert.deepEqual(queue.snapshot(),[]);
});
test('preference is explicitly opt-in, persisted locally and storage failure does not crash',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  assert.equal(readSoundCaptionPreference(storage),false);writeSoundCaptionPreference(storage,true);assert.equal(readSoundCaptionPreference(storage),true);
  writeSoundCaptionPreference(storage,false);assert.equal(readSoundCaptionPreference(storage),false);
  const broken={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  assert.equal(readSoundCaptionPreference(broken),false);assert.doesNotThrow(()=>writeSoundCaptionPreference(broken,true));
});
