import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationJournal,compassDirection,mapKnowledge,knownMapSites} from './exploration-map.js';

test('map starts with no unexplored labels and reveals sites only within observation radius',()=>{
  const journal=createExplorationJournal();
  assert.equal(mapKnowledge(journal.snapshot(),[],[]).length,0);
  const camp=knownMapSites.find(s=>s.id==='camp');
  journal.observe({x:camp.x,z:camp.z});
  assert.deepEqual(journal.snapshot(),['camp']);
  const rows=mapKnowledge(journal.snapshot(),[],[]);
  assert.equal(rows[0].id,'camp');assert.equal(rows[0].visited,true);
});
test('a recovered notebook reveals a named lead, not every place or completed ending',()=>{
  const rows=mapKnowledge([],['field-notebook'],[]);
  assert.deepEqual(rows.map(r=>r.id),['camp','valley-outpost']);
  assert.equal(rows[1].visited,false);
  assert.ok(!rows.some(r=>r.id==='lumen-facility'||r.id==='watchtower'));
});
test('a physical route map reveals bridge and cave as leads, not other unrelated sites',()=>{
  const rows=mapKnowledge([],['cabin-route-map'],[]);
  assert.deepEqual(rows.map(r=>r.id).sort(),['river-bridge-west','shadow-cave','valley-outpost']);
  assert.ok(rows.every(r=>!r.visited));
});
test('legacy saves restore empty local visits and reject injected future/secret IDs without losing campaign',()=>{
  const journal=createExplorationJournal();
  journal.restore(['lumen-facility','unknown-ending','lumen-facility',null]);
  assert.deepEqual(journal.snapshot(),['lumen-facility']);
  journal.restore(undefined);
  assert.deepEqual(journal.snapshot(),[]);
});
test('underground exploration identifies physical zone, not coincidental same surface coordinates',()=>{
  const journal=createExplorationJournal();
  journal.observe({x:-66,z:485});
  assert.deepEqual(journal.snapshot(),['lumen-facility']);
});
test('discovery of human-only cellar or attic does not reveal the unrelated research facility',()=>{
  const journal=createExplorationJournal();
  journal.observe({x:-94,z:485.8});journal.observe({x:-105,z:485.8});
  assert.deepEqual(journal.snapshot(),[]);
});
test('compass supplies absolute north/east/west/south and straight-line rough distance',()=>{
  assert.equal(compassDirection({x:0,z:0},{x:0,z:-100}).direction,'sever');
  assert.equal(compassDirection({x:0,z:0},{x:100,z:0}).direction,'východ');
  assert.equal(compassDirection({x:0,z:0},{x:0,z:100}).direction,'juh');
  assert.equal(compassDirection({x:0,z:0},{x:-100,z:0}).direction,'západ');
  assert.equal(compassDirection({x:0,z:0},{x:30,z:-30}).distance,42);
});
