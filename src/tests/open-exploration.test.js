import test from "node:test";
import assert from "node:assert/strict";
import {createQuestManager} from "../campaign/quest-system.js";

test("meeting the roaming predator cannot manufacture intro evidence or skip quest stages",async()=>{
 const {nextPredatorGuidance}=await import("../campaign/quest-system.js");
 const q=createQuestManager();
 assert.equal(nextPredatorGuidance(q.getSnapshot().main.stageId,true),null);
 assert.equal(q.setStage("main","entity_encounter"),false);
 assert.equal(nextPredatorGuidance("follow_tracks",true),null);
 q.setStage("main","follow_tracks");q.setStage("main","tracks_end");
 assert.equal(nextPredatorGuidance("tracks_end",false),null);
 assert.equal(nextPredatorGuidance("tracks_end",true),"entity_encounter");
 q.setStage("main","entity_encounter");
 assert.equal(nextPredatorGuidance("entity_encounter",true),"stalking");
 assert.equal(nextPredatorGuidance("stalking",true),null);
});

test("death before collecting the first evidence ends the game without faking quest completion",()=>{
 const q=createQuestManager();
 assert.equal(q.setStage("main","caught"),true);
 assert.equal(q.getSnapshot().main.status,"failed");
 assert.equal(q.getSnapshot().main.stageId,"caught");
 assert.equal(q.setStage("main","follow_tracks"),false);
});
