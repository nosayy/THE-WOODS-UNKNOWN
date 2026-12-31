import test from 'node:test';
import assert from 'node:assert/strict';

test('debug checkpoint is page-local RAM, detached from world and production persistence',async()=>{
 const {createLabSaveSystem}=await import('./entity-debug-lab.js');
 const a=createLabSaveSystem(),b=createLabSaveSystem();
 const input={world:{evidence:['note']},player:{health:100}};
 assert.equal(await a.load(),null);
 await a.save(input);input.world.evidence.push('fake');
 const copy=await a.load();copy.world.evidence.push('other');
 assert.deepEqual((await a.load()).world.evidence,['note']);
 assert.equal(await b.load(),null);
 assert.equal(await a.load({validate:()=>false}),null);
 assert.ok(await a.load({validate:v=>v.player.health===100}));
});
test('fault lab scenarios provide unique IDs, phone-size instructions and expected outcomes',async()=>{
 const {LAB_SCENARIOS}=await import('./entity-debug-lab.js');
 assert.ok(LAB_SCENARIOS.length>=8);
 assert.equal(new Set(LAB_SCENARIOS.map(s=>s.id)).size,LAB_SCENARIOS.length);
 for(const row of LAB_SCENARIOS)assert.ok(row.label&&row.steps&&row.expected);
});
