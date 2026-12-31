import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocaleStore,translateInterface} from './locale.js';
test('Slovak is the default; stored English is restored safely and invalid values are ignored',()=>{
  let saved=null;
  const storage={getItem:()=>saved,setItem:(key,value)=>saved=value};
  const store=createLocaleStore(storage);
  assert.equal(store.language,'sk');assert.equal(store.translate('NASTAVENIA'),'NASTAVENIA');
  assert.equal(store.set('en'),true);assert.equal(store.translate('NASTAVENIA'),'SETTINGS');
  assert.equal(createLocaleStore(storage).language,'en');assert.equal(store.set('xx'),false);
});
test('menu and campaign guidance translate while unknown story text remains unchanged',()=>{
  assert.equal(translateInterface('en','NOVÁ HRA'),'NEW GAME');
  assert.equal(translateInterface('en','Preskúmať opustený tábor'),'Search the abandoned camp');
  assert.equal(translateInterface('en','Batérie · 2/3'),'Batteries · 2/3');
  assert.equal(translateInterface('en','KAMEŇ 2'),'STONE 2');
  assert.equal(translateInterface('en','Neznámy príbeh, neprepisovať.'),'Neznámy príbeh, neprepisovať.');
});
import {translateStory} from './story-locale.js';
test('authored core records translate exactly; updated or new story remains in original language',()=>{
  assert.equal(translateStory('en','NIEČO JE V LESE'),'SOMETHING IS IN THE WOODS');
  const radio='Odpoveď môže prezradiť ďalší hlas. Mlčanie znamená, že hliadku už cez tento kanál neoslovíte. Voliteľné pátranie: 2/4 nezávislých záznamov. Môžete rozhodnúť teraz alebo najprv dokončiť spis.';
  assert.match(translateStory('en',radio),/2\/4 independent records/);
  assert.equal(translateStory('en','Nová nepreložená stopa.'),'Nová nepreložená stopa.');
});
import {FIELD_STATIONS,FIELD_PAIRED_ARCHIVE_ENTRIES,fieldEvidenceArchive,fieldDiagnosis} from '../campaign/field-investigation.js';
import {campaignEnding,campaignSignalAftermath} from '../campaign/campaign-ending.js';
import {NARRATION} from '../audio/narration.js';
test('every field station instruction, lever, record and paired supplement has authored English',()=>{
  for(const s of FIELD_STATIONS){
    for(const text of [s.title,s.location,s.clue,s.summary,s.short,s.incorrect])assert.notEqual(translateStory('en',text),text,text);
    for(const text of [s.device,...s.plate,...s.options])assert.notEqual(translateInterface('en',text),text,text);
  }
  for(const entry of FIELD_PAIRED_ARCHIVE_ENTRIES)for(const text of [entry.title,entry.location,entry.summary])assert.notEqual(translateStory('en',text),text,text);
  for(let mask=1;mask<8;mask++){
    const found=FIELD_STATIONS.filter((s,i)=>mask&(1<<i)).map(s=>s.id);
    for(const text of [fieldDiagnosis(found).detail,...fieldEvidenceArchive(found).flatMap(e=>[e.title,e.location,e.summary])])assert.notEqual(translateStory('en',text),text,text);
    for(const outcome of ['answer','silence','discord']){
      const aftermath=campaignSignalAftermath(outcome);
      for(const text of [aftermath.title,aftermath.summary,...campaignEnding(outcome,[],found).paragraphs])assert.notEqual(translateStory('en',text),text,text);
    }
  }
});
test('all original Slovak narration has a translated transcript',()=>{
  for(const entry of Object.values(NARRATION))assert.notEqual(translateStory('en',entry.transcript),entry.transcript);
});
test('recovery and CO-OP messages retain their values while localizing placeholders',()=>{
  assert.equal(translateInterface('en','SPOJENIE HOTOVÉ · TY SI HRÁČ 1 · DRUHÝ HRÁČ JE HRÁČ 2.'),'CONNECTED · YOU ARE PLAYER 1 · PARTNER IS PLAYER 2.');
  assert.equal(translateInterface('en','SKOPÍRUJ KÓD RUČNE: TWU8-EXAMPLE'),'COPY THE CODE MANUALLY: TWU8-EXAMPLE');
  assert.equal(translateInterface('en','PRIPÁJAM SA K PEERJS SIGNALIZÁCII… · TURN RELAY NIE JE NASTAVENÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ.'),'CONNECTING TO PEERJS SIGNALING… · TURN RELAY NOT CONFIGURED; TRY THE SAME WI-FI. CONNECTION IS NOT GUARANTEED.');
  assert.equal(translateInterface('en','PRIPÁJAM SA K PEERJS SIGNALIZÁCII… · TURN RELAY NEDOSTUPNÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ.'),'CONNECTING TO PEERJS SIGNALING… · TURN RELAY UNAVAILABLE; TRY THE SAME WI-FI. CONNECTION IS NOT GUARANTEED.');
  assert.equal(translateInterface('en','PRIPÁJAM SA K PEERJS SIGNALIZÁCII… · TURN KONFIGURÁCIA NAČÍTANÁ; SPOJENIE SA EŠTE OVERUJE.'),'CONNECTING TO PEERJS SIGNALING… · TURN CONFIGURATION LOADED; CONNECTION IS NOT YET VERIFIED.');
  assert.equal(translateInterface('en','FYZICKÝ SIGNÁL OVERENÝ / 2/3'),'PHYSICAL SIGNAL VERIFIED / 2/3');
});
import {INVESTIGATION_ARCHIVE_ENTRIES,INVESTIGATION_FILED} from '../campaign/campaign-investigation.js';
import {cluePlacement} from '../world/interior-atmosphere-layout.js';
import {createInteriorLayout} from '../world/interior-actions.js';
import {RADIO_CODES} from '../network/coop-support.js';
test('all witness records, ambient notes, interior prompts and radio codes have authored English',()=>{
  for(const entry of INVESTIGATION_ARCHIVE_ENTRIES){
    for(const text of [entry.title,entry.eyebrow,entry.location,entry.summary,entry.signature,...entry.paragraphs])assert.notEqual(translateStory('en',text),text,text);
    assert.notEqual(translateInterface('en',entry.label),entry.label);
  }
  for(const id of ['village-0','village-1','village-2','fishers-camp','hut201','hut187','hut1200']){
    const clue=cluePlacement(id);
    for(const text of [clue.title,...clue.paragraphs])assert.notEqual(translateStory('en',text),text,text);
  }
  for(const item of Object.values(createInteriorLayout({x:0,z:0}))){
    for(const text of [item.description,item.on,item.off].filter(Boolean))assert.notEqual(translateInterface('en',text),text,text);
  }
  for(const text of Object.values(RADIO_CODES))assert.notEqual(translateInterface('en',text),text,text);
  for(const outcome of ['answer','silence','discord']){
    const text=campaignEnding(outcome,[INVESTIGATION_FILED],FIELD_STATIONS.map(s=>s.id)).paragraphs[2];
    const english=translateStory('en',text);
    assert.notEqual(english,text);assert.match(english,/independently confirm/);assert.match(english,/eastern route/);
    assert.equal(translateStory('sk',text),text);
  }
});

test('final decision gives a narrative clue rather than a collection quota',()=>{
  const text='Odpoveď môže prezradiť ďalší hlas. Mlčanie znamená, že hliadku už cez tento kanál neoslovíte. Nie všetky záznamy sa podarilo spojiť. Môžete rozhodnúť teraz alebo pokračovať v pátraní.';
  assert.match(translateStory('en',text),/Not all the records could be connected/);
  assert.equal(translateStory('en','ZÁVER PRÍPADU / ÚDOLIE SMRČINY'),'CASE CONCLUSION / SMRČINY VALLEY');
});
