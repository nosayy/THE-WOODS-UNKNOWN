import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveSystem as production, SAVE_SCHEMA_VERSION as productionVersion } from './save-system.js';
import { createSaveSystem as review, SAVE_SCHEMA_VERSION as reviewVersion } from './save-system-predator-test.js';

// A minimal IndexedDB test fixture models asynchronous request and transaction
// completion. The upgrade/browser suite separately exercises native IndexedDB.
function fakeIndexedDB() {
  const stores = new Map(), opens=[],handles=[];
  let failWrite=false,blocked=false,finishBlocked;
  return {stores,opens,handles,
    failNextWrite(){failWrite=true;},
    blockNextOpen(){blocked=true;},
    releaseBlocked(){finishBlocked?.();},
    open(name,version) {
      opens.push([name,version]);const request={};
      const succeed=()=>{
        const existing=stores.has(name);const records=stores.get(name)??new Map();stores.set(name,records);
        let closed=false;
        const db={get closed(){return closed;},objectStoreNames:{contains:key=>existing&&key==='saveRecords'},
          createObjectStore:(key,options)=>{assert.equal(key,'saveRecords');assert.deepEqual(options,{keyPath:'key'});},
          close(){closed=true;},
          transaction(key,mode){
            assert.equal(key,'saveRecords');
            if(closed)throw new DOMException('Connection closed','InvalidStateError');
            let aborted=false;
            const staged=new Map(records);
            const tx={abort(){if(!aborted){aborted=true;tx.onabort?.();}}};
            tx.objectStore=()=>({
              getAll(){
                const req={};queueMicrotask(()=>{
                  req.result=structuredClone([...records.values()]);
                  req.onsuccess?.();
                  // A failed native request aborts the whole write transaction,
                  // including earlier backup/current puts.
                  if(mode==='readwrite'&&failWrite){
                    failWrite=false;tx.error=new DOMException('Disk full','QuotaExceededError');tx.abort();
                  }
                  if(!aborted){
                    if(mode==='readwrite'){records.clear();for(const [k,v] of staged)records.set(k,v);}
                    tx.oncomplete?.();
                  }
                });return req;
              },
              put(record){assert.equal(mode,'readwrite');staged.set(record.key,structuredClone(record));}
            });return tx;
          }};
        request.result=db;handles.push(db);
        if(!existing)request.onupgradeneeded?.();request.onsuccess?.();
      };
      if(blocked){blocked=false;finishBlocked=succeed;queueMicrotask(()=>request.onblocked?.());}
      else queueMicrotask(succeed);
      return request;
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


test('checkpoint captures the requested world and player before yielding to asynchronous storage',async()=>{
  const db=fakeIndexedDB();globalThis.indexedDB=db;
  try {
    const live=production(),world={phase:'before'},player={health:75};
    const saving=live.save({world,player});
    world.phase='after';player.health=10;
    await saving;
    const checkpoint=await live.load();
    assert.deepEqual(checkpoint.world,{phase:'before'});
    assert.deepEqual(checkpoint.player,{health:75});
  }finally{delete globalThis.indexedDB;}
});

test('unexpected connection close or version change recovers on the next operation',async()=>{
 const db=fakeIndexedDB();globalThis.indexedDB=db;
 try{
  const live=production();
  await live.save({world:{valid:true},player:{health:75}});
  const original=db.handles[0];
  original.onversionchange();
  assert.ok(original.closed);
  assert.equal((await live.load()).world.valid,true);
  const reopened=db.handles.at(-1);
  assert.notEqual(reopened,original);
  // A stale connection can fail synchronously before its close event.
  reopened.close();
  await live.save({world:{valid:true,next:true},player:{health:50}});
  assert.equal((await live.load()).player.health,50);
  assert.equal(db.opens.length,3);
 }finally{delete globalThis.indexedDB;}
});

test('late success after a blocked open is closed without poisoning a later retry',async()=>{
  const db=fakeIndexedDB();globalThis.indexedDB=db;
  try{
    db.blockNextOpen();
    const live=production();
    await assert.rejects(live.load(),/blokuje iná otvorená karta/);
    await live.save({world:{valid:true},player:{health:50}});
    db.releaseBlocked();
    assert.equal(db.handles.length,2);
    assert.equal(db.handles[0].closed,false);
    assert.equal(db.handles[1].closed,true);
    assert.equal((await live.load()).player.health,50);
  }finally{delete globalThis.indexedDB;}
});

test('a structurally corrupt cyclic current record cannot prevent recovery from backup',async()=>{
  const db=fakeIndexedDB();globalThis.indexedDB=db;
  try{
    const live=production();
    await live.save({world:{valid:true,phase:'old'},player:{health:50}});
    await live.save({world:{valid:true,phase:'new'},player:{health:40}});
    const records=db.stores.get('the-woods-unknown-saves');
    const invalid=records.get('player:current');
    invalid.data.self=invalid.data;
    const recovered=await live.load();
    assert.equal(recovered.recovered,true);assert.equal(recovered.world.phase,'old');
    await live.save({world:{valid:true,phase:'repair'},player:{health:30}});
    records.get('player:current').checksum='broken';
    assert.equal((await live.load()).world.phase,'old');
  }finally{delete globalThis.indexedDB;}
});

test('aborted IndexedDB write retains both previous generations and a retry succeeds',async()=>{
 const db=fakeIndexedDB();globalThis.indexedDB=db;
 try{
  const live=production();
  await live.save({world:{phase:1},player:{health:60}});
  await live.save({world:{phase:2},player:{health:50}});
  const records=db.stores.get('the-woods-unknown-saves');
  const before=structuredClone(records);
  db.failNextWrite();
  await assert.rejects(live.save({world:{phase:3},player:{health:40}}),/Disk full/);
  assert.deepEqual(records,before);
  assert.equal((await live.load()).world.phase,2);
  await live.save({world:{phase:3},player:{health:40}});
  assert.equal((await live.load()).world.phase,3);
  assert.equal(records.get('world:backup').data.phase,2);
 }finally{delete globalThis.indexedDB;}
});
