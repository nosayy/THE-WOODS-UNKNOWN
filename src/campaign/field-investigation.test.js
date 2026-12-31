import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELD_STATIONS, FIELD_EVIDENCE_IDS, fieldInvestigationSites, canInspectFieldStation, fieldStationAttempt, canCommitFieldEvidence, fieldDiagnosis, fieldEvidenceArchive } from './field-investigation.js';
import { sites, blocked, floorAt } from '../world/valley.js';
import { createEvidenceArchive } from './evidence-system.js';
import { createCoopWorldState } from '../network/coop-world-state.js';
import { createEmptySharedWorldSnapshot } from '../network/world-contract.js';
const rows=()=>fieldInvestigationSites(sites, floorAt);
const clear=()=>true;

test('three optional physical stations have distinct clues and walkable rear-wall approaches',()=>{
 assert.equal(rows().length,3); assert.equal(new Set(FIELD_EVIDENCE_IDS).size,3);
 for(const row of rows()){
  assert.ok(row.station.clue.length>50);assert.notEqual(row.station.options[0],row.station.options[1]);
  const physical=[row.inspect,...row.actions];
  for(const t of physical){assert.equal(blocked(t.position.x,t.position.z),false,t.id);assert.equal(canInspectFieldStation(row,t.position,clear),true,t.id);}
  assert.ok(Math.hypot(row.actions[0].position.x-row.actions[1].position.x,row.actions[0].position.z-row.actions[1].position.z)>2.0);
 }
});
test('incorrect controls give feedback without awarding evidence; correct controls work in any station order',()=>{
 const found=[];
 for(const row of [...rows()].reverse()){
  const correct=row.actions[row.station.correct],wrong=row.actions[1-row.station.correct];
  assert.equal(fieldStationAttempt(row,wrong.id,wrong.position,found,clear).status,'incorrect');
  assert.equal(fieldStationAttempt(row,correct.id,correct.position,found,clear).status,'solved');
  assert.equal(fieldStationAttempt(row,correct.id,wrong.position,found,clear).status,'unavailable');
  found.push(row.station.id);
  assert.equal(fieldStationAttempt(row,correct.id,correct.position,found,clear).status,'unavailable');
 }
 assert.equal(found.length,3);assert.equal(fieldDiagnosis(found).count,3);
});
test('host accepts only the matching living actor solved choice, line of sight and exterior floor',()=>{
 for(const row of rows()){
  const t=row.actions[row.station.correct],wrong=row.actions[1-row.station.correct], cmd={kind:'pickup_collected',targetId:row.station.id};
  assert.ok(canCommitFieldEvidence(row,cmd,t.position,[],true,clear));
  assert.ok(!canCommitFieldEvidence(row,cmd,wrong.position,[],true,clear));
  assert.ok(!canCommitFieldEvidence(row,cmd,{...t.position,z:row.origin.z-2.95},[],true,clear));
  assert.ok(!canCommitFieldEvidence(row,cmd,{...t.position,y:t.position.y+10},[],true,clear));
  assert.ok(!canCommitFieldEvidence(row,cmd,t.position,[],false,clear));
  assert.ok(!canCommitFieldEvidence(row,cmd,t.position,[],true,()=>false));
  assert.ok(!canCommitFieldEvidence(row,cmd,t.position,[row.station.id],true,clear));
  assert.ok(!canCommitFieldEvidence(row,{...cmd,kind:'area_unlocked'},t.position,[],true,clear));
 }
});
test('partial field evidence gives different interpretations; three records are independent of original four',()=>{
 const first=fieldDiagnosis([FIELD_EVIDENCE_IDS[0]]), second=fieldDiagnosis([FIELD_EVIDENCE_IDS[1]]);
 assert.equal(fieldDiagnosis([]).count,0); assert.notEqual(first.detail,second.detail);
 assert.notEqual(fieldDiagnosis(FIELD_EVIDENCE_IDS.slice(0,2)).detail,fieldDiagnosis(FIELD_EVIDENCE_IDS.slice(1,3)).detail);
 assert.equal(fieldEvidenceArchive([]).length,0);assert.equal(fieldEvidenceArchive(FIELD_EVIDENCE_IDS).length,1);
 assert.doesNotMatch(fieldEvidenceArchive([FIELD_EVIDENCE_IDS[0]])[0].summary,/\d+\/\d+/);
});
test('legacy archive snapshots restore unchanged and optional world pickup ids remain idempotent',()=>{
 const objectives={'field-archivist':{target:6,rewardId:'flashlight-battery'}};
 const old=createEvidenceArchive({evidenceDefinitions:{'old-record':{}},objectiveDefinitions:objectives});
 old.recordEvidence('old-record');old.addObjectiveProgress('field-archivist',1);
 const archive=createEvidenceArchive({evidenceDefinitions:{'old-record':{},...Object.fromEntries(FIELD_EVIDENCE_IDS.map(id=>[id,{}]))},objectiveDefinitions:objectives});
 assert.ok(archive.restore(old.getSnapshot()));assert.deepEqual(archive.getSnapshot(),old.getSnapshot());
 for(const id of FIELD_EVIDENCE_IDS){assert.ok(archive.recordEvidence(id));assert.equal(archive.recordEvidence(id),false);}
 assert.equal(archive.getSnapshot().objectives['field-archivist'].progress,1);
 const world=createCoopWorldState({role:'host',localPlayerSlot:'player-1',initialSnapshot:createEmptySharedWorldSnapshot()});
 const guest=createCoopWorldState({role:'guest',localPlayerSlot:'player-2'});
 for(const row of rows()){
  const cmd=guest.createCommand('pickup_collected',row.station.id), target=row.actions[row.station.correct];
  assert.ok(canCommitFieldEvidence(row,cmd,target.position,world.getSnapshot().collectedPickups,true,clear));
  const accepted=world.commit(cmd,'player-2');assert.ok(accepted.ok);assert.ok(guest.applyEvent(accepted.event).ok);
  assert.ok(!world.commit(cmd,'player-2').ok);assert.ok(!guest.applyEvent(accepted.event).ok);
 }
 const reconnect=createCoopWorldState({role:'guest',localPlayerSlot:'player-2'});
 assert.ok(reconnect.restoreSnapshot(world.getSnapshot()));assert.deepEqual(reconnect.getSnapshot(),guest.getSnapshot());
});

test('two field stations allow a real cooperative illumination check after the solo result, never on a stale or absent partner',async()=>{
 const {FIELD_PAIRED_IDS,fieldPairReady,canCommitFieldPair}=await import('./field-investigation.js');
 assert.equal(FIELD_PAIRED_IDS.length,2);
 for(const row of rows().filter(r=>FIELD_PAIRED_IDS.includes(r.station.id+'-paired'))){
  const pairedId=row.station.id+'-paired',cmd={kind:'pickup_collected',targetId:pairedId};
  const actor=row.actions[row.station.correct].position;
  const lamp={position:row.inspect.position,alive:true,grounded:true,flashlightOn:true,yaw:Math.PI,pitch:0};
  const found=[row.station.id];
  assert.ok(fieldPairReady(row,actor,lamp,found,clear));
  assert.ok(canCommitFieldPair(row,cmd,actor,lamp,found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,null,found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,{...lamp,flashlightOn:false},found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,{...lamp,yaw:0},found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,{...lamp,pitch:1.35},found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,{...lamp,position:{...lamp.position,x:lamp.position.x+3}},found,true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,lamp,[],true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,lamp,[...found,pairedId],true,clear));
  assert.ok(!canCommitFieldPair(row,cmd,actor,lamp,found,false,clear));
 }
});
test('seeded field plates and legal control targets permute together without changing evidence IDs',async()=>{
 const {applyFieldStationSeed,fieldStationDisplay}=await import('./field-investigation.js');
 const legacy=rows(),spec=rows();
 const choices=new Set();
 for(let seed=0;seed<30;seed++){
  const a=applyFieldStationSeed(spec,seed,floorAt);
  const peer=rows();applyFieldStationSeed(peer,seed,floorAt);
  for(let i=0;i<spec.length;i++){
    const row=spec[i],display=fieldStationDisplay(row),canonical=row.actions[row.station.correct],wrong=row.actions[1-row.station.correct];
    assert.deepEqual(row.actions,peer[i].actions);
    assert.deepEqual(row.actions.map(x=>x.id),legacy[i].actions.map(x=>x.id));
    assert.equal(display.options[display.correct],row.station.options[row.station.correct]);
    assert.equal(canonical.position.x,row.origin.x+(display.correct===0?1.16:-1.16));
    assert.equal(blocked(canonical.position.x,canonical.position.z),false);
    assert.equal(blocked(wrong.position.x,wrong.position.z),false);
    assert.equal(fieldStationAttempt(row,canonical.id,canonical.position,[],clear).status,'solved');
    assert.equal(fieldStationAttempt(row,canonical.id,wrong.position,[],clear).status,'unavailable');
    if(seed===0)assert.deepEqual(row.actions,legacy[i].actions);
  }
  choices.add(a.map(x=>Number(x.swapped)).join(''));
 }
 assert.ok(choices.size>2,choices);
});
