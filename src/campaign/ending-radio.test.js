import test from 'node:test';
import assert from 'node:assert/strict';
import {endingRadioResponse,createEndingAudioLatch} from './ending-radio.js';
import {NARRATION} from '../audio/narration.js';
import {translateStory} from '../ui/story-locale.js';
import {campaignEnding} from './campaign-ending.js';
import {existsSync} from 'node:fs';

test('all three original outcomes have distinct, truthful radio transcripts and response types',()=>{
 const answer=endingRadioResponse('answer'),silence=endingRadioResponse('silence'),discord=endingRadioResponse('discord');
 assert.equal(answer.clip,'ending-radio-answer');
 assert.equal(discord.clip,'ending-radio-discord');
 assert.equal(silence.clip,null);assert.equal(silence.cue,'mast-static');
 assert.match(answer.transcript,/Ja som ešte vonku/);assert.match(discord.transcript,/dva prekryté hlasy/i);assert.match(silence.transcript,/stíchol/);
 for(const row of [answer,discord]){assert.equal(NARRATION[row.clip].transcript,row.transcript);assert.ok(NARRATION[row.clip].derived);assert.ok(existsSync(NARRATION[row.clip].url));}
 for(const row of [answer,silence,discord])assert.notEqual(translateStory('en',row.transcript),row.transcript);
 for(const outcome of ['answer','silence','discord']){const source=campaignEnding(outcome).paragraphs[0]+' '+endingRadioResponse(outcome).transcript;assert.notEqual(translateStory('en',source),source);}
 assert.equal(endingRadioResponse('unknown'),null);
});
test('fresh committed responses play once only; snapshots, stale modal and reconnect never re-trigger',()=>{
 let now=100;const latch=createEndingAudioLatch({now:()=>now,ttl:3000});
 assert.equal(latch.take('answer'),null); // no fresh event (snapshot / restore)
 assert.equal(latch.offer('answer'),true);
 assert.equal(latch.offer('answer'),false);
 assert.equal(latch.take('answer'),endingRadioResponse('answer'));
 assert.equal(latch.take('answer'),null);
 assert.equal(latch.offer('answer'),false); // duplicate/reconnect
 latch.reset();assert.equal(latch.offer('silence'),true);now+=3500;
 assert.equal(latch.take('silence'),null); // delayed ending modal
 latch.reset();assert.equal(latch.offer('discord'),true);latch.clear();
 assert.equal(latch.take('discord'),null);assert.equal(latch.offer('discord'),false);
 latch.reset();assert.equal(latch.offer('discord'),true);assert.equal(latch.take('discord'),endingRadioResponse('discord'));
});
