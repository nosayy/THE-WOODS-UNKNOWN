import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN_INTRO,campaignEnding} from './campaign-ending.js';
test('the opening states a concrete motivation and each ending resolves it differently',()=>{
 assert.match(CAMPAIGN_INTRO,/hliadka/);assert.match(CAMPAIGN_INTRO,/nájsť/);
 const endings=['answer','silence','discord'].map(campaignEnding);
 assert.equal(new Set(endings.map(e=>e.title)).size,3);
 for(const e of endings){assert.equal(e.paragraphs.length,2);assert.match(e.paragraphs.join(' '),/LUMEN/);assert.match(e.paragraphs.join(' '),/hliadk/i);}
 assert.equal(campaignEnding('bad'),null);
});

test('signal aftermath has three distinguishable persistent physical states and original decisions remain same',async()=>{
 const {campaignSignalAftermath}=await import('./campaign-ending.js');
 const outcomes=['answer','silence','discord'];
 const states=outcomes.map(campaignSignalAftermath);
 assert.equal(new Set(states.map(s=>s.beacon)).size,3);
 assert.equal(states[1].intensity,0);
 assert.ok(states[0].intensity>0&&states[2].intensity>0);
 assert.equal(new Set(states.map(s=>s.summary)).size,3);
 assert.equal(campaignSignalAftermath(null),null);
});
test('optional field combination informs each ending without adding a choice or changing legacy outcomes',async()=>{
 const {FIELD_EVIDENCE_IDS}=await import('./field-investigation.js');
 const answer=campaignEnding('answer'),silence=campaignEnding('silence');
 assert.equal(campaignEnding('answer',[],FIELD_EVIDENCE_IDS).title,answer.title);
 assert.equal(campaignEnding('silence',[],FIELD_EVIDENCE_IDS).title,silence.title);
 assert.notEqual(campaignEnding('answer',[],[FIELD_EVIDENCE_IDS[0]]).paragraphs[2],campaignEnding('answer',[],[FIELD_EVIDENCE_IDS[1]]).paragraphs[2]);
 assert.match(campaignEnding('discord',['investigation-filed'],FIELD_EVIDENCE_IDS).paragraphs[2],/Marta/);
 assert.match(campaignEnding('discord',['investigation-filed'],FIELD_EVIDENCE_IDS).paragraphs[2],/Páska/);
});
