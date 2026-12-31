// Original Slovak in-world readings of already-authored evidence. Synthetic
// local voice performances, not a cloned or sampled person. No story flags,
// network messages or save changes are involved in replaying a clip.
const rows=[
 ['field-recording-01','field','Kontrola, počuje ma niekto? Som v tábore pri severnom chodníku. Vysielačka zachytáva kroky, ale v okolí nikto nie je. Ak sa ozve moje meno z druhej strany stromov, neodpovedajte. Práve som počul vlastný hlas z miesta, kde stojím.', 'sk+m3',143,46],
 ['cabin-record','watchman','Signálna veža sa včera v noci sama rozsvietila. Z vysielačky sa ozýval môj hlas, hoci som vtedy spal.', 'sk+m2',137,38],
 ['lumen-transmission','lumen','Ak sa v lese ozve hlas člena vášho tímu, neodpovedajte. Vzorka dokáže napodobniť hlas aj spôsob reči. Neotváraj. Ja som ešte vonku.', 'sk+f3',140,49],
];
const original=Object.fromEntries(rows.map(([id,file,transcript,voice,speed,pitch])=>[id,Object.freeze({url:new URL('../../assets/audio/narration-'+file+'.ogg',import.meta.url),transcript,voice,speed,pitch})]));
const derived=Object.fromEntries([
 ['ending-radio-answer','radio-answer','[Hlas z prijímača] „Ja som ešte vonku.“'],
 ['ending-radio-discord','radio-discord','[Dva prekryté hlasy] „Ja som ešte vonku.“'],
].map(([id,file,transcript])=>[id,Object.freeze({url:new URL('../../assets/audio/narration-'+file+'.ogg',import.meta.url),transcript,derived:true})]));
export const NARRATION=Object.freeze({...original,...derived});

export function createNarrationPlayer({fetcher=globalThis.fetch,onEnd=()=>{}}={}){
 let generation=0,source=null,playing=null,activeContext=null;
 const cache=new Map();
 function stop(){
   generation++;
   if(source){const prior=source;source=null;prior.onended=null;try{prior.stop();}catch{}try{prior.disconnect();}catch{}}
   playing=null;
 }
 async function play(id,context,destination){
   if(!Object.hasOwn(NARRATION,id)||!context||!destination||typeof fetcher!=='function')return false;
   stop();const token=generation;
   if(context!==activeContext){activeContext=context;cache.clear();}
   let bufferPromise=cache.get(id);
   if(!bufferPromise){
     bufferPromise=(async()=>{try{const response=await fetcher(NARRATION[id].url);if(!response.ok)return null;const buffer=await context.decodeAudioData(await response.arrayBuffer());return buffer.duration>0.1&&buffer.duration<=45?buffer:null;}catch{return null;}})();
     cache.set(id,bufferPromise);
   }
   const buffer=await bufferPromise;
   if(!buffer&&cache.get(id)===bufferPromise)cache.delete(id);
   if(token!==generation||!buffer||context!==activeContext)return false;
   let next;
   try{
     next=context.createBufferSource();next.buffer=buffer;next.connect(destination);source=next;playing=id;
     next.onended=()=>{try{next.disconnect();}catch{}if(source===next){source=null;playing=null;onEnd(id);}};
     next.start();return true;
   }catch{if(next)try{next.disconnect();}catch{}if(source===next){source=null;playing=null;}return false;}
 }
 return Object.freeze({play,stop,current:()=>playing});
}
