// Render detail only. No actor state, perception, physics, network or audio.
const NEAR=25,FAR=31;
export function createPredatorRenderDetail(){
 let far=false;
 return Object.freeze({select({distance,inFrustum=true}){
  if(!Number.isFinite(distance)||distance<0){far=false;return 'full';}
  if(distance<=NEAR)far=false;
  else if(distance>=FAR)far=true;
  // A 5 m conservative actor envelope is computed by the Three adapter;
  // never allow an invalid viewport/zero-distance edge to hide the actor.
  if(distance>5&&inFrustum===false)return 'culled';
  return far?'far':'full';
 }});
}

// Rendering readiness is independent of the save/lobby state. The menu may
// remain interactive, but a run cannot start until this settles. A late
// resolution after timeout is disposed and never replaces an active fallback.
export function createAssetReadiness({load,timeoutMs=60000,setTimer=setTimeout,clearTimer=clearTimeout,onLateAsset=()=>{}}){
 let state='loading',timer,finish;
 const result=new Promise(resolve=>{
  finish=(next,asset,error)=>{
   if(state!=='loading'){if(asset)onLateAsset(asset);return;}
   state=next;clearTimer(timer);resolve(next==='ready'?{state,asset}:{state,error});
  };
  timer=setTimer(()=>finish('fallback',undefined,Error('Predator asset readiness deadline exceeded')),timeoutMs);
  Promise.resolve().then(load).then(asset=>{
   if(!asset)finish('fallback',undefined,Error('Predator asset missing'));
   else finish('ready',asset);
  },error=>finish('fallback',undefined,error));
 });
 return Object.freeze({result,get state(){return state;}});
}

// A material-local exposure rolloff for the actual bright player beam only.
// Indirect ambient/night visibility and original map colors remain unchanged
// outside the cone or at longer ranges. Smoothly fades with beam attenuation.
const smoothstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function predatorBeamTint({distance,beamDot,intensity,visible=false}={}){
 if(!visible||![distance,beamDot,intensity].every(Number.isFinite)||distance<0||intensity<=0)return 1;
 const proximity=1-smoothstep(4,10,distance);
 const beam=smoothstep(Math.cos(Math.PI*.19),.97,beamDot);
 const power=Math.min(1,intensity/138);
 return 1-.48*proximity*beam*power;
}
