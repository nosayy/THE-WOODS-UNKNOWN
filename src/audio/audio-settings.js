import {mixVolume,normalizeMixLevels} from './audio-mix.js';
const MASTER='woods-audio-volume-v1',LEVELS='woods-audio-levels-v1';
export function readAudioPreferences(storage){
 let master,levels;
 try{const source=storage?.getItem(MASTER);if(source!==null&&source!==undefined&&source!=='')master=Number(source);}catch{}
 try{levels=JSON.parse(storage?.getItem(LEVELS)??'null');}catch{}
 return {master:mixVolume(master),...normalizeMixLevels(levels)};
}
export function writeAudioPreferences(storage,preferences){
 try{storage?.setItem(MASTER,String(mixVolume(preferences.master)));storage?.setItem(LEVELS,JSON.stringify(normalizeMixLevels(preferences)));}catch{}
}
export function bindAudioSettings(audio,document,storage){
 const master=document.querySelector('#master-volume'),masterOutput=document.querySelector('#master-volume-value');
 const saved=readAudioPreferences(storage);
 const preferences={...saved};
 const details=document.createElement('details');details.className='control-options audio-mix-controls';
 const summary=document.createElement('summary');summary.textContent='MIX ZVUKU';details.append(summary);
 const grid=document.createElement('div');grid.className='control-options__grid';details.append(grid);
 const columns={ambience:'PROSTREDIE',effects:'EFEKTY A HROZBY',voice:'HLAS / NAHRÁVKY'};
 function set(key,value,persist=false){
   const level=mixVolume(value);preferences[key]=level;
   if(key==='master')audio.setVolume(level);else audio.setMixLevels({[key]:level});
   if(persist)writeAudioPreferences(storage,preferences);return level;
 }
 function display(input,output,level){input.value=String(Math.round(level*100));output.textContent=input.value+' %';}
 display(master,masterOutput,set('master',saved.master));master.addEventListener('input',()=>display(master,masterOutput,set('master',Number(master.value)/100,true)));
 for(const [key,title] of Object.entries(columns)){
   const label=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
   input.id='audio-'+key+'-volume';input.type='range';input.min='0';input.max='100';input.step='5';label.htmlFor=input.id;label.append(title+' ',output);output.id=input.id+'-value';
   display(input,output,set(key,saved[key]));input.addEventListener('input',()=>display(input,output,set(key,Number(input.value)/100,true)));grid.append(label,input);
 }
 // Put the optional subpanel after basic controls; the original landscape
 // settings remain immediately visible with the advanced sliders collapsed.
 master.closest('#control-settings').append(details);
 return Object.freeze({get:()=>({...preferences})});
}
