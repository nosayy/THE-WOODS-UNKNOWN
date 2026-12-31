import test from "node:test";
import assert from "node:assert/strict";
import {QUEST_DEFINITIONS,createQuestManager,getOpeningGuidance} from "../campaign/quest-system.js";
import {CAMPAIGN_MILESTONES,getCampaignGuidance,getCampaignObjective} from "../campaign/campaign-story.js";
import {createCabinState,cabinPuzzleGuidance,cabinPuzzleObjective} from "../campaign/cabin-state.js";

function concise(g){
  assert.ok(g&&g.location&&g.objective&&g.hint);
  assert.ok(g.objective.length<=45,g.objective);
  assert.ok(g.objective!==g.objective.toUpperCase(),g.objective);
  assert.ok(g.hint.length<=110,g.hint);
}
test("every opening and campaign objective is a concise goal paired with optional guidance",()=>{
  for(const s of QUEST_DEFINITIONS.main.stages){
    const g=getOpeningGuidance(s.id);concise(g);assert.equal(g.objective,s.objective);
  }
  assert.equal(getOpeningGuidance("find_notebook").location,"Tábor 04");
  const ids=CAMPAIGN_MILESTONES.map(m=>m.id);
  for(let n=1;n<=ids.length;n++){
    const g=getCampaignGuidance(ids.slice(0,n));concise(g);assert.equal(g.objective,getCampaignObjective(ids.slice(0,n)));
  }
  assert.equal(getCampaignGuidance([]),null);
  assert.equal(getCampaignGuidance([ids[0],ids[4]]).objective,CAMPAIGN_MILESTONES[1].objective);
});
test("cabin offers a coherent objective instead of revealing each mechanical step by default",()=>{
  const c=createCabinState(),areas=["story-cabin-record"];
  const first=cabinPuzzleGuidance(c.getSnapshot(),areas);concise(first);
  assert.equal(first.objective,"Dostať sa do skladu");
  assert.doesNotMatch(first.objective,/nástroj|západk|kufrík/i);
  c.markToolFound();const second=cabinPuzzleGuidance(c.getSnapshot(),areas);
  assert.equal(second.objective,first.objective);assert.notEqual(second.hint,first.hint);
  c.unlatchCase();c.openCase();c.markKeyFound();
  assert.equal(cabinPuzzleObjective(c.getSnapshot(),areas),first.objective);
  c.setDoor("storeroom",true);
  assert.equal(cabinPuzzleObjective(c.getSnapshot(),areas),"Preskúmať sklad");
  c.markRouteRead();assert.equal(cabinPuzzleGuidance(c.getSnapshot(),areas),null);
  assert.equal(cabinPuzzleGuidance(createCabinState().getSnapshot(),[...areas,"story-cave-record"]),null);
});
test("legacy saved copy is regenerated from the current objective state and original IDs",()=>{
  const manager=createQuestManager();
  manager.setStage("main","follow_tracks");manager.addProgress("side",1);
  const old=manager.getSnapshot();
  old.main.objective="PREHRAJ ZÁZNAM PRI STOLE SPOJENIA. SLEDUJ STOPY Z TÁBORA.";
  old.side.objective="NÁJDI NÁHRADNÉ BATÉRIE 1/3";
  assert.ok(manager.restore(old));
  assert.equal(manager.getSnapshot().main.objective,getOpeningGuidance("follow_tracks").objective);
  assert.equal(manager.getSnapshot().side.progress,1);
  assert.equal(manager.getSnapshot().main.stageId,"follow_tracks");
  assert.match(manager.getSnapshot().side.objective,/1\/3/);
  assert.notEqual(manager.getSnapshot().side.objective,old.side.objective);
});

test("spotting a predator does not replace the player's current destination",()=>{
  const q=createQuestManager();
  q.setStage("main","follow_tracks");
  q.setStage("main","tracks_end");
  const initial=getOpeningGuidance("tracks_end");
  for(const id of ["entity_encounter","stalking"]){
    assert.ok(q.setStage("main",id));
    const g=getOpeningGuidance(id);
    assert.deepEqual({location:g.location,objective:g.objective,hint:g.hint},{location:initial.location,objective:initial.objective,hint:initial.hint});
  }
  assert.equal(q.getSnapshot().main.stageId,"stalking");
  assert.ok(q.restore(q.getSnapshot()));
});
