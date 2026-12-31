// Meaningful cues, never arbitrary UI beeps. Shared actions are heard on the
// accepted event only; opening a local document is an immediate physical cue.
const LOCAL=Object.freeze({'field-notebook':'paper','field-recording-01':'tape','cabin-record':'paper','cabin-route-map':'paper','cave-record':'paper','bunker-record':'paper','lab-report':'paper','lumen-terminal':'terminal','cabin-radio-choice':'radio-tune'});
const SHARED=Object.freeze({'cabin-tool':'pickup-tool','cabin-case-latch':'latch','cabin-case-lid':'case-lid','cabin-key':'keys','cabin-entry-door':'door','cabin-storeroom-door':'door','cave-wheel':'stone-gate','cave-crystal':'crystal','bunker-keycard':'card','bunker-lab-door':'metal-gate','bunker-power-console':'power','lumen-module':'pickup-tool','lumen-module-socket':'latch','lumen-route-quiet':'switch','lumen-route-bright':'switch','cabin-radio-return':'radio-tune','signal-mast-return':'terminal'});
const TRANSITION=/(?:shadow-cave|mine-cavern|lumen-facility)-(?:in|out)$/;
export function interactionCue(id,coop=false){
 if(LOCAL[id])return LOCAL[id];if(TRANSITION.test(id))return 'passage';
 if(coop)return null;if(SHARED[id])return SHARED[id];
 if(/^battery-\d+$/.test(id))return 'pickup-battery';if(/^first-aid-\d+$/.test(id))return 'pickup-medical';return null;
}
export function sharedCue(event,localSlot){
 if(!event)return null;const id=event.targetId;
 if(event.kind==='pickup_collected'){
  const localId=id==='lumen-transmission'?'lumen-terminal':id;
  if(LOCAL[localId])return event.actorSlot===localSlot?null:{cue:LOCAL[localId],positionId:localId};
  const cue=interactionCue(id,false);return cue?{cue,positionId:id}:null;
 }
 if(event.kind==='door_state_changed'){
  const positionId=id==='lumen-module-recovered'?'lumen-module':id==='lumen-module-mounted'?'lumen-module-socket':id==='lumen-route-bright'?(event.value?'lumen-route-bright':'lumen-route-quiet'):id==='cave-stone-gate'?'cave-wheel':id==='bunker-power'?'bunker-power-console':id;
  if(id==='forest-gate-01')return {cue:'metal-gate',positionId:null};
  const cue=SHARED[positionId];return cue?{cue,positionId}:null;
 }
 if(event.kind==='area_unlocked'){
  if(id==='story-mast-return')return {cue:'terminal',positionId:'signal-mast-return'};
  if(id==='story-cabin-response')return {cue:'radio-tune',positionId:'cabin-radio-return'};
  if(id.startsWith('story-radio-outcome-'))return {cue:id.endsWith('silence')?'switch':'radio-tune',positionId:'cabin-radio-choice'};
 }
 return null;
}
export function spatialCue(dx,dz,fx,fz,occluded=false,maxDistance=24){
 const d=Math.hypot(dx,dz),pan=d<.001?0:Math.max(-1,Math.min(1,(dz*fx-dx*fz)/d));
 const falloff=Math.max(0,1-d/maxDistance);return {pan,gain:falloff**1.5*(occluded?.56:1),cutoff:occluded?1450:10000};
}
export const ambienceDuck=threat=>1-.55*Math.max(0,Math.min(1,threat||0));
export const stressLevel=(stamina,health,sprinting)=>Math.max(0,Math.min(1,Math.max((1-stamina)*1.12,(1-health)*.85,sprinting?.22:0)));
export const SAMPLE_CUES=Object.freeze({paper:['paper',.74],keys:['keys',.87],door:['door',.85],tape:['switch',.65],terminal:['switch',.72], 'radio-tune':['switch',.70],switch:['switch',.65],latch:['latch',.82],'case-lid':['wood-creak',.78],'pickup-tool':['keys',.73],card:['latch',.47],crystal:['step-cave',.66],'pickup-battery':['bag-close',.68],'pickup-medical':['bag-open',.64],'bag-open':['bag-open',.72],'bag-close':['bag-close',.67],'battery-low':['switch',.42],'battery-use':['latch',.66],'battery-drop':['step-cave',.65], 'heal-start':['bandage',.84],'heal-end':['bag-close',.64],'heal-cancel':['bag-close',.40],'throw':['bag-open',.40],'stone-gate':['gate',.74],'metal-gate':['gate',.86],power:['latch',.70],passage:['gate',.47],'cloth':['bag-open',.22],'player-breath':['breath',.54],'wood-creak':['wood-creak',.45],'plate':['latch',.75],'revive-start':['bandage',.75],'revive-end':['bag-close',.84]});
export const FALLBACK_CUES=Object.freeze({paper:'paper',keys:'keys',door:'hinge',tape:'switch',terminal:'relay','radio-tune':'relay',switch:'switch',latch:'case-latch','case-lid':'hinge','pickup-tool':'keys',card:'switch',crystal:'stone-impact','pickup-battery':'rustle','pickup-medical':'rustle','bag-open':'rustle','bag-close':'rustle','battery-low':'switch','battery-use':'case-latch','battery-drop':'stone-impact','heal-start':'bandage','heal-end':'rustle','heal-cancel':'rustle',throw:'rustle','stone-gate':'gate','metal-gate':'gate',power:'relay',passage:'gate',cloth:'rustle','player-breath':'breath','wood-creak':'timber',plate:'case-latch','revive-start':'bandage','revive-end':'rustle'});
