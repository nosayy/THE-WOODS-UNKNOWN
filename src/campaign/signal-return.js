import {getRadioChoiceOutcome} from './campaign-decisions.js';

// Positions are near the measured, existing mast–Podhorie return corridor.
// The mounted equipment uses real nearby trunks, never a new obstacle or waypoint.
export const RETURN_RELAY_TARGETS=Object.freeze([
 Object.freeze({id:'return-relay-east',x:228,z:-94}),
 Object.freeze({id:'return-relay-west',x:112,z:-78}),
]);
export const RETURN_CUE_IDS=Object.freeze(RETURN_RELAY_TARGETS.map(t=>t.id));
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function chooseRelayMounts(trees){
 if(!Array.isArray(trees))return [];
 const mounts=[];
 for(const target of RETURN_RELAY_TARGETS){
  const tree=trees.filter(t=>!t.dead&&[t.x,t.y,t.z,t.h].every(Number.isFinite)&&t.h>=5&&near(t,target)<=18)
   .sort((a,b)=>near(a,target)-near(b,target)||a.x-b.x||a.z-b.z)[0];
  if(!tree||mounts.some(m=>m.x===tree.x&&m.z===tree.z))continue;
  const yaw=Math.atan2(target.x-tree.x,target.z-tree.z);
  // Match the near-tree trunk profile at the box mounting height. The plate
  // and enclosure remain within the original .61 m tree obstacle envelope.
  const reach=Math.min(.39,Math.max(.15,.033*tree.h-.045));
  mounts.push({id:target.id,x:tree.x,y:tree.y,z:tree.z,yaw,reach});
 }
 return mounts;
}
export function signalPhase(areas){
 if(!Array.isArray(areas))return 'idle';
 for(const outcome of ['answer','silence','discord'])if(areas.includes(`story-radio-outcome-${outcome}`))return outcome;
 if(areas.includes('story-radio-decision'))return getRadioChoiceOutcome(areas)??'tuned';
 if(areas.includes('story-cabin-response'))return 'tuned';
 if(areas.includes('story-mast-return'))return 'return';
 return 'idle';
}
export function returnSignalCue(position,mounts,phase){
 if(phase!=='return'||!position||position.z>400||!Array.isArray(mounts))return null;
 const row=mounts.filter(m=>near(position,m)<=14).sort((a,b)=>near(position,a)-near(position,b))[0];
 return row?.id??null;
}
// Analog needles are normalized [-1,1]. Slow movements, no fast flashes.
// Reduced motion/flash preference fixes both readings to their phase's midpoint.
export function radioMeterState(phase,elapsed=0,reduced=false){
 const wave=reduced||!Number.isFinite(elapsed)?0:Math.sin(elapsed*1.25);
 switch(phase){
  case 'return':return {rx:-.15+.22*wave,tx:-1,lit:true,color:0x9bae77};
  case 'tuned':return {rx:.46+.18*wave,tx:-1,lit:true,color:0x9cd6aa};
  case 'answer':return {rx:.68+.22*wave,tx:.44-.22*wave,lit:true,color:0xffbc66};
  case 'discord':return {rx:.42+.38*wave,tx:.54-.38*wave,lit:true,color:0xd9a0bb};
  case 'silence':return {rx:-1,tx:-1,lit:false,color:0x51564e};
  default:return {rx:-1,tx:-.88,lit:false,color:0x6a6b60};
 }
}
export function returnLampState(phase,elapsed=null,reduced=false){
 if(phase==='silence'||phase==='idle')return {color:0x403a2d,gain:0};
 if(phase==='answer')return {color:0xe9a957,gain:.62};
 if(phase==='discord')return {color:0xc07e91,gain:.62};
 const pulse=Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=2.4?Math.sin(Math.PI*elapsed/2.4)**2:0;
 return {color:0x9bc69b,gain:.36+pulse*(reduced?.18:.52)};
}
