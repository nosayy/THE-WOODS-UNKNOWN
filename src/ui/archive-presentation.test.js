import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {visibleArchiveEntries,showDeferredArchiveReward} from './archive-presentation.js';
const entries=[{id:'camp',title:'Camp'},{id:'witness',title:'Witness'},{id:'paired',title:'Paired test'}];
test('the archive shows only acquired physical evidence; undiscovered and partner-only entries cannot leak',()=>{
  assert.deepEqual(visibleArchiveEntries(entries,[]),[]);
  assert.deepEqual(visibleArchiveEntries(entries,['camp','unknown']),[entries[0]]);
  assert.deepEqual(visibleArchiveEntries(entries,['witness','camp']),entries.slice(0,2));
  assert.deepEqual(visibleArchiveEntries(entries,['paired']),[entries[2]]);
});
test('derived archive supplements appear once, unrelated facts do not change discovery',()=>{
  const post=[{id:'field-analysis',title:'Supplement'},{id:'camp',title:'Duplicate'}];
  assert.deepEqual(visibleArchiveEntries(entries,['camp'],post),[entries[0],post[0]]);
});
test('only an actually deferred reward needs a persistent archive message',()=>{
  assert.equal(showDeferredArchiveReward({status:'active',rewardClaimed:false}),false);
  assert.equal(showDeferredArchiveReward({status:'completed',rewardClaimed:true}),false);
  assert.equal(showDeferredArchiveReward({status:'completed',rewardClaimed:false}),true);
});
test('legacy checklist and incorrect prototype legend are absent from both entry points; useful details stay',()=>{
  for(const entry of ['index.html','predator-test.html']){
    const html=readFileSync(new URL('../../'+entry,import.meta.url),'utf8');
    assert.doesNotMatch(html,/id="side-objective-text"|class="hud"|class="control-hint"|class="mobile-look-hint"|SOLO PROTOTYP/);
    assert.match(html,/id="objective-details-toggle"/);
    assert.match(html,/id="training-note"/);
    assert.match(html,/id="exploration-map"/);
    assert.match(html,/class="pause-menu__hint"/);
  }
});
