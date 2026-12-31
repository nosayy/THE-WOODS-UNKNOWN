import test from 'node:test';
import assert from 'node:assert/strict';
import { INVESTIGATION_IDS, INVESTIGATION_FILED, investigationProgress, investigationSites,
  mayReadInvestigation, mayFileInvestigation, investigationEndingDetail, postEndingArchive } from './campaign-investigation.js';
import { createEvidenceArchive } from './evidence-system.js';
import { campaignEnding } from './campaign-ending.js';
const context={village:{x:-58,z:-66},tower:{x:289,z:-141},villageOffsets:[[-11,6]],undergroundZ:520,deckY:12.225};
const flags=['story-cabin-response','story-radio-vote-player-1-answer','story-radio-vote-player-2-answer'];
test('four independent records describe an optional chain; duplicates cannot complete it',()=>{
 assert.equal(INVESTIGATION_IDS.length,4);assert.equal(new Set(INVESTIGATION_IDS).size,4);
 assert.equal(investigationProgress([INVESTIGATION_IDS[0],INVESTIGATION_IDS[0],'field-notebook']).count,1);
 assert.equal(investigationProgress(INVESTIGATION_IDS).complete,true);
 assert.equal(investigationProgress([]).next.location,'Podhorie / ubytovňa');
});
test('records require physical proximity and correct floor, not another side of a wall or tower base',()=>{
 const placements=investigationSites(context);
 for(const p of placements){
  assert.equal(mayReadInvestigation(p,p.approach,[],['story-lab-access']),true,p.id);
  assert.equal(mayReadInvestigation(p,{...p.approach,x:p.approach.x+4},[]),false,p.id);
  assert.equal(mayReadInvestigation(p,p.approach,[p.id]),false,p.id);
  assert.equal(mayReadInvestigation(p,null,[]),false,p.id);
 }
 assert.equal(mayReadInvestigation(placements[2],placements[2].approach,[]),false,'locked laboratory');
 const desk=placements.at(-1);
 assert.equal(mayReadInvestigation(desk,{...desk.approach,y:1.68},[]),false);
 const first=placements[0];assert.equal(mayReadInvestigation(first,{...first.approach,z:first.room.z-3.1},[]),false);
});
test('investigation filing must occur with complete evidence and both valid votes before ending',()=>{
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS,flags),true);
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS.slice(0,3),flags),false);
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS,flags.slice(0,2)),false);
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS,[...flags,'story-radio-decision']),false);
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS,[...flags,'story-radio-outcome-answer']),false);
 assert.equal(mayFileInvestigation(INVESTIGATION_IDS,[...flags,INVESTIGATION_FILED]),false);
});
test('dossier consequences differ by actual radio choice and remain frozen after the ending',()=>{
 for(const outcome of ['answer','silence','discord']){
  assert.equal(investigationEndingDetail(outcome,[]),null);
  const a=campaignEnding(outcome,[INVESTIGATION_FILED]);assert.equal(a.paragraphs.length,3);
  assert.ok(a.paragraphs[2].includes('Marta'));
  assert.equal(campaignEnding(outcome).paragraphs.length,2);
 }
 const variants=['answer','silence','discord'].map(o=>investigationEndingDetail(o,[INVESTIGATION_FILED]));
 assert.equal(new Set(variants).size,3);
 assert.deepEqual(postEndingArchive([],INVESTIGATION_IDS),[]);
 const completed=[...flags,'story-radio-outcome-answer','story-radio-decision',INVESTIGATION_FILED];
 assert.equal(postEndingArchive(completed,INVESTIGATION_IDS).length,2);
 assert.equal(postEndingArchive(completed,INVESTIGATION_IDS).at(-1).title,'Overený záchranný protokol');
 assert.notEqual(postEndingArchive(completed.filter(id=>id!==INVESTIGATION_FILED),INVESTIGATION_IDS).at(-1).title,'Overený záchranný protokol');
});
test('old evidence snapshots retain reward and progress unchanged after adding optional records',()=>{
 const definitions={'old-record':{},...Object.fromEntries(INVESTIGATION_IDS.map(id=>[id,{}]))};
 const cfg={objectiveDefinitions:{'field-archivist':{target:6,rewardId:'flashlight-battery'}}};
 const old=createEvidenceArchive({evidenceDefinitions:{'old-record':{}},...cfg});
 old.recordEvidence('old-record');old.addObjectiveProgress('field-archivist',1);
 const next=createEvidenceArchive({evidenceDefinitions:definitions,...cfg});
 assert.equal(next.restore(old.getSnapshot()),true);assert.deepEqual(next.getSnapshot(),old.getSnapshot());
 next.recordEvidence(INVESTIGATION_IDS[0]);assert.equal(next.getSnapshot().objectives['field-archivist'].progress,1);
});
