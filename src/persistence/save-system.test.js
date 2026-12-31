import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveSystem as production, SAVE_SCHEMA_VERSION as productionVersion } from './save-system.js';
import { createSaveSystem as review, SAVE_SCHEMA_VERSION as reviewVersion } from './save-system-predator-test.js';

// A minimal IndexedDB test fixture models asynchronous request and transaction
// completion. The upgrade/browser suite separately exercises native IndexedDB.
function fakeIndexedDB() {
  const stores = new Map(), opens=[];
  return {stores, opens, open(name,version) {
    opens.push([name,version]);const request={};
    queueMicrotask(()=>{
      const existing=stores.has(name);const records=stores.get(name)??new Map();stores.set(name,records);
      request.result={objectStoreNames:{contains:key=>existing&&key==='saveRecords'},
        createObjectStore:(key,options)=>{assert.equal(key,'saveRecords');assert.deepEqual(options,{keyPath:'key'});},close(){},
        transaction(key,mode){assert.equal(key,'saveRecords');const tx={abort(){tx.onabort?.()}};
          tx.objectStore=()=>({getAll(){const req={};queueMicrotask(()=>{req.result=structuredClone([...records.values()]);req.onsuccess?.();tx.oncomplete?.()});return req;},
            put(record){assert.equal(mode,'readwrite');records.set(record.key,structuredClone(record));}});return tx;}};
      if(!existing)request.onupgradeneeded?.();request.onsuccess?.();
    });return request;
  }};
}
const world={worldId:'forest-prototype',story:{notebookCollected:true}};
const player={playerId:'local-player',health:{current:75,max:100}};
const legacy=(kind,key,data,checksum)=>({key,kind,schemaVersion:1,generationId:'old-123',updatedAt:123,checksum,data});

test('shared repository factory is explicit and preserves version 1',async()=>{
  let core;await assert.doesNotReject(async()=>{core=await import('./save-core.js');});
  assert.equal(typeof core.createSaveRepository,'function');assert.equal(core.SAVE_SCHEMA_VERSION,1);
  assert.equal(productionVersion,1);assert.equal(reviewVersion,1);
});

test('old production checkpoint loads, new checkpoint retains backup, and review database remains isolated',async()=>{
  const db=fakeIndexedDB();globalThis.indexedDB=db;
  db.stores.set('the-woods-unknown-saves',new Map([
    ['world:current',legacy('world','world:current',world,'b41e3d22')],
    ['player:current',legacy('player','player:current',player,'1e0624b6')],
  ]));
  try {
    const live=production(),sandbox=review();
    const old=await live.load();assert.deepEqual(old,{world,player,savedAt:123,recovered:false});
    assert.equal(await sandbox.load(),null);
    await sandbox.save({world:{test:'predator'},player:{test:'predator'}});
    assert.equal((await live.load()).world.story.notebookCollected,true);
    await live.save({world:{...world,next:true},player});
    assert.equal((await live.load()).world.next,true);
    const records=db.stores.get('the-woods-unknown-saves');records.get('player:current').checksum='corrupt';
    assert.deepEqual(await live.load(),{world,player,savedAt:123,recovered:true});
    assert.equal((await sandbox.load()).world.test,'predator');
    assert.deepEqual(db.opens,[['the-woods-unknown-saves',1],['the-woods-unknown-predator-v4-test-saves',1]]);
  } finally {delete globalThis.indexedDB;}
});

test('gameplay validation can recover backup without mutating either saved pair',async()=>{
  const db=fakeIndexedDB();globalThis.indexedDB=db;
  try {
    const live=production();
    await live.save({world:{valid:true},player:{health:75}});
    await live.save({world:{valid:false},player:{health:75}});
    assert.equal((await live.load()).world.valid,false); // existing caller contract
    const validate=candidate=>{const allowed=candidate.world.valid;candidate.world.valid='mutated';return allowed;};
    const recovered=await live.load({validate});
    assert.equal(recovered.recovered,true);assert.equal(recovered.world.valid,true);
    assert.equal((await live.load()).world.valid,false); // validator never alters storage
    // An exception rejects only that candidate, then tries the backup.
    const backup=await live.load({validate:candidate=>{if(!candidate.world.valid)throw Error('invalid layout');return true;}});
    assert.equal(backup.recovered,true);assert.equal(await live.load({validate:()=>false}),null);
    assert.equal(await live.hasSave(),true);
    // Saving a repaired world after semantic fallback must not replace the
    // previous good backup with the checksum-valid but unusable current pair.
    await live.save({world:{valid:true,repaired:true},player:{health:80}});
    const records=db.stores.get('the-woods-unknown-saves');records.get('player:current').checksum='corrupt';
    const preserved=await live.load({validate:candidate=>candidate.world.valid===true});
    assert.ok(preserved);assert.equal(preserved.recovered,true);assert.deepEqual(preserved.world,{valid:true});
  } finally {delete globalThis.indexedDB;}
});
