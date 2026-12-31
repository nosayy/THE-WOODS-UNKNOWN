// Existing first-game decision outcomes only. These are brief diegetic
// readbacks of already-authored LUMEN audio, not new dialogue or evidence.
const RESPONSES=Object.freeze({
 answer:Object.freeze({clip:'ending-radio-answer',transcript:'[Hlas z prijímača] „Ja som ešte vonku.“'}),
 silence:Object.freeze({clip:null,cue:'mast-static',transcript:'[Krátke cvaknutie, šum. Kanál stíchol.]'}),
 discord:Object.freeze({clip:'ending-radio-discord',transcript:'[Dva prekryté hlasy] „Ja som ešte vonku.“'}),
});
export const endingRadioResponse=outcome=>RESPONSES[outcome]??null;

// A fresh local outcome event can produce one brief playback. A state
// snapshot/restore never offers one; disconnect discards it and keeps the
// consumed guard. Expire deferred overlays rather than playing stale audio.
export function createEndingAudioLatch({now=()=>performance.now(),ttl=4500}={}){
 let offered=false,pending=null;
 function offer(outcome){
  if(offered||!endingRadioResponse(outcome))return false;
  offered=true;pending={outcome,at:now()};return true;
 }
 function take(outcome){
  const ticket=pending;pending=null;
  const age=ticket?now()-ticket.at:Infinity;
  return ticket?.outcome===outcome&&age>=0&&age<=ttl?endingRadioResponse(outcome):null;
 }
 function clear(){pending=null;}
 function reset(){offered=false;clear();}
 return Object.freeze({offer,take,clear,reset});
}
