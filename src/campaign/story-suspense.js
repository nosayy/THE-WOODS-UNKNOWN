import {RETURN_CUE_IDS,returnSignalCue} from "./signal-return.js";
// Local, presentation-only story cues. No quest, damage or world mutations.
const CUES=Object.freeze({
  "cabin-knock":{duration:2.4},
  "cave-steps":{duration:2.5},
  "lumen-sag":{duration:2.4},
  "mast-static":{duration:2.4},
  ...Object.fromEntries(RETURN_CUE_IDS.map(id=>[id,{duration:2.4}])),
});
const valid=id=>Object.hasOwn(CUES,id);
const near=(p,a,r)=>p&&a&&Math.hypot(p.x-a.x,p.z-a.z)<=r;
export function selectStoryCue(position,anchors,state){
  if(!position||!anchors||!state)return null;
  if(state.cabinRead&&state.cabinClosed&&state.inCabin&&near(position,anchors.cabin,4))return "cabin-knock";
  if(state.caveRead&&near(position,anchors.cave,6))return "cave-steps";
  if(state.powerRestored&&near(position,anchors.lumen,5))return "lumen-sag";
  if(state.transmissionRead&&state.mastReturned&&!state.radioDecided&&near(position,anchors.mast,9))return "mast-static";
  return returnSignalCue(position,anchors.relays,state.returnPhase);
}
export function storyCueDim(id,elapsed){
  if(!["cabin-knock","lumen-sag","mast-static"].includes(id)||!Number.isFinite(elapsed)||elapsed<=0||elapsed>=2.2)return 1;
  // A single slow dip, never a strobe.
  return 1-.64*Math.sin(Math.PI*elapsed/2.2)**2;
}
export function createStorySuspense({dwell=1.6,cooldown=12}={}){
  if(!Number.isFinite(dwell)||dwell<=0||!Number.isFinite(cooldown)||cooldown<=0)throw new TypeError("Invalid story cue timing");
  const played=new Set();
  let current=null,elapsed=0,waiting=null,waitTime=0,remaining=0;
  const result=(started=null,show=true)=>({started,cue:show?current:null,elapsed:show?elapsed:0,cooldown:remaining});
  function resetWaiting(){waiting=null;waitTime=0;}
  function update(delta,{active=false,danger=false,candidate=null,cueDwell=dwell}={}){
    const dt=Number.isFinite(delta)?Math.min(.1,Math.max(0,delta)):0;
    if(!active)return result(null,false);
    if(danger){current=null;elapsed=0;remaining=cooldown;resetWaiting();return result();}
    remaining=Math.max(0,remaining-dt);
    if(current){
      elapsed+=dt;
      if(elapsed+1e-9>=CUES[current].duration){current=null;elapsed=0;}
      return result();
    }
    if(remaining>1e-9||!valid(candidate)||played.has(candidate)){resetWaiting();return result();}
    if(waiting!==candidate){waiting=candidate;waitTime=0;}
    waitTime+=dt;
    if(waitTime+1e-9<(Number.isFinite(cueDwell)?Math.min(4,Math.max(.5,cueDwell)):dwell))return result();
    played.add(candidate);current=candidate;elapsed=0;remaining=cooldown;resetWaiting();
    return result(current);
  }
  function snapshot(){return {played:[...played]};}
  function validate(s){return s===undefined||Boolean(s&&Array.isArray(s.played)&&s.played.every(valid)&&new Set(s.played).size===s.played.length);}
  function restore(s){
    if(!validate(s))return false;
    played.clear();for(const id of s?.played??[])played.add(id);
    current=null;elapsed=0;remaining=0;resetWaiting();return true;
  }
  return Object.freeze({update,snapshot,validate,restore,isBusy:()=>Boolean(current||waiting||remaining>0)});
}
