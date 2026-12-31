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
