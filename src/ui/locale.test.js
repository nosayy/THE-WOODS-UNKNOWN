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
