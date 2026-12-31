// Accessibility output consumes emitted audio cues, never creature/world state.
// Side is coarse stereo pan, not a compass, exact position or visible AI state.
const KEY='woods-sound-captions-v1';
const RULES=Object.freeze({
  'heavy-step':{priority:2,life:1100,range:14,blocked:7.5,sk:'Ťažké kroky',en:'Heavy footsteps',skBlocked:'Tlmené kroky',enBlocked:'Muffled footsteps'},
  'remote-step':{priority:1,life:1100,range:12,blocked:6,sk:'Kroky',en:'Footsteps',skBlocked:'Tlmené kroky',enBlocked:'Muffled footsteps'},
  growl:{priority:3,life:1850,range:15,blocked:8,sk:'Vrčanie',en:'Growl',skBlocked:'Tlmené vrčanie',enBlocked:'Muffled growl'},
  warning:{priority:4,life:2400,range:17,blocked:9,sk:'Rev',en:'Roar',skBlocked:'Tlmený rev',enBlocked:'Muffled roar'},
  mimic:{priority:3,life:2250,range:15,blocked:8,sk:'Nejasný hlas',en:'Indistinct voice',skBlocked:'Tlmený hlas',enBlocked:'Muffled voice'},
  door:{priority:1,life:1500,range:18,blocked:8,sk:'Dvere',en:'Door',skBlocked:'Tlmený zvuk dverí',enBlocked:'Muffled door'},
  gate:{priority:1,life:1700,range:18,blocked:8,sk:'Kovový pohyb',en:'Metal movement',skBlocked:'Tlmený kovový zvuk',enBlocked:'Muffled metal sound'},
  radio:{priority:1,life:1650,range:18,blocked:9,sk:'Rádio',en:'Radio',skBlocked:'Tlmené rádio',enBlocked:'Muffled radio'},
  knock:{priority:1,life:1550,range:18,blocked:8,sk:'Zaklopanie',en:'Knocking',skBlocked:'Tlmené zaklopanie',enBlocked:'Muffled knocking'},
  'story-step':{priority:1,life:1350,range:14,blocked:7,sk:'Kroky',en:'Footsteps',skBlocked:'Tlmené kroky',enBlocked:'Muffled footsteps'},
  relay:{priority:1,life:1500,range:16,blocked:8,sk:'Prasknutie relé',en:'Relay crackle',skBlocked:'Tlmené prasknutie',enBlocked:'Muffled crackle'},
});
export function classifySoundCaption({kind,gain,pan=0,distance=0,occluded=false,mixLevel=1}={}){
  const rule=Object.hasOwn(RULES,kind)?RULES[kind]:null;
  if(!rule||![gain,pan,distance,mixLevel].every(Number.isFinite)||distance<0||gain<0||mixLevel<0)return null;
  // Conservative audible gate matches the emitted range/attenuation and is
  // intentionally stricter for blocked/distant cues. Never report hidden AI.
  const g=gain*Math.min(1,mixLevel);
  if(distance>(occluded?rule.blocked:rule.range)||g<(occluded?.25:.10))return null;
  const direction=occluded?'muffled':pan<=-.35?'left':pan>=.35?'right':'none';
  return {kind,direction,priority:rule.priority,life:rule.life};
}
export function captionText(entry,language='sk'){
  const rule=RULES[entry?.kind];if(!rule)return '';
  const en=language==='en';
  if(entry.direction==='muffled')return en?rule.enBlocked:rule.skBlocked;
  const direction=entry.direction==='left'?(en?'left':'vľavo'):entry.direction==='right'?(en?'right':'vpravo'):'';
  return (en?rule.en:rule.sk)+(direction?' · '+direction:'');
}
export function readSoundCaptionPreference(storage){try{return storage?.getItem(KEY)==='true';}catch{return false;}}
export function writeSoundCaptionPreference(storage,enabled){try{storage?.setItem(KEY,String(enabled===true));}catch{}}
export function createSoundCaptionQueue({now=()=>performance.now(),max=2}={}){
  let enabled=false,entries=[];max=Math.max(1,Math.min(3,Number.isFinite(max)?Math.floor(max):2));
  function prune(t){entries=entries.filter(entry=>entry.expires>t);}
  function snapshot(){prune(now());return entries.map(entry=>({...entry}));}
  function push(event){
    if(!enabled)return false;const cue=classifySoundCaption(event);if(!cue)return false;
    const t=now();prune(t);const existing=entries.find(e=>e.kind===cue.kind);
    if(existing){existing.expires=t+cue.life;if(t-existing.shownAt>=700){existing.direction=cue.direction;existing.shownAt=t;}else if(cue.direction==='muffled'){existing.direction='muffled';}return true;}
    if(entries.length>=max){const weakest=entries.at(-1);if(weakest.priority>cue.priority)return false;entries.pop();}
    entries.push({...cue,shownAt:t,expires:t+cue.life});
    entries.sort((a,b)=>b.priority-a.priority||b.shownAt-a.shownAt);return true;
  }
  return Object.freeze({get enabled(){return enabled;},setEnabled(value){enabled=value===true;if(!enabled)entries=[];},push,snapshot,clear(){entries=[];}});
}
export function attachSoundCaptionHud({document,storage,getLanguage=()=>document.documentElement.lang,isActive=()=>true}){
  const queue=createSoundCaptionQueue();queue.setEnabled(readSoundCaptionPreference(storage));
  const hud=document.createElement('div');hud.id='sound-captions';hud.className='sound-captions';hud.hidden=true;hud.setAttribute('role','status');hud.setAttribute('aria-live','polite');hud.setAttribute('aria-atomic','true');
  document.querySelector('.context-hud').prepend(hud);
  const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.id='accessibility-sound-captions';label.htmlFor=input.id;label.className='control-settings__toggle';const labelText=document.createTextNode(' TITULKY ZVUKOV');label.append(input,labelText);input.checked=queue.enabled;
  document.querySelector('#accessibility-high-contrast').closest('label').after(label);
  let expiry=null,last=[];
  function canCaption(){return queue.enabled&&!document.hidden&&isActive();}
  function clear(){queue.clear();render();}
  function render(){
    const title=getLanguage()==='en'?' SOUND CAPTIONS':' TITULKY ZVUKOV';if(labelText.nodeValue!==title)labelText.nodeValue=title;
    clearTimeout(expiry);expiry=null;const active=canCaption();if(!active)queue.clear();const items=active?queue.snapshot():[];const texts=items.map(e=>captionText(e,getLanguage()));
    if(texts.length!==last.length||texts.some((v,i)=>v!==last[i])){hud.replaceChildren(...texts.map(v=>{const el=document.createElement('span');el.textContent=v;return el;}));last=texts;}
    hud.hidden=texts.length===0;if(items.length)expiry=setTimeout(render,Math.max(1,Math.min(...items.map(e=>e.expires))-performance.now()+1));
  }
  function setEnabled(value){queue.setEnabled(value);input.checked=queue.enabled;writeSoundCaptionPreference(storage,queue.enabled);render();}
  input.addEventListener('change',()=>setEnabled(input.checked));
  document.querySelector('#reset-control-preferences')?.addEventListener('click',()=>setEnabled(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  const observer=new MutationObserver(()=>{if(!canCaption()&&!hud.hidden)clear();});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  for(const id of ['pause-menu','journal-overlay','inventory-overlay','evidence-archive-overlay']){const el=document.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden']});}
  return Object.freeze({canCaption,push(event){if(!canCaption())return false;const accepted=queue.push(event);if(accepted)render();return accepted;},clear,refresh:render});
}
