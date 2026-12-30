// Device-oriented default mix. Values are amplitude multipliers, not dB.
export const DEFAULT_VOLUME=1;
export function mixVolume(value){
  return Number.isFinite(value)?Math.min(1,Math.max(0,value)):DEFAULT_VOLUME;
}
export function entityAudibility(threat){
  return .34+1.24*Math.max(0,Math.min(1,threat||0));
}
export function entityVoiceInterval(threat){
  return 12-6.5*Math.max(0,Math.min(1,threat||0));
}
export function effectBoost(kind){
  if(kind.startsWith("entity-"))return 3.4;
  if(kind==="pulse"||kind==="breath")return 2.5;
  if(kind==="drip"||kind==="cable")return 2.1;
  if(kind==="stone-impact")return 1.65;
  return 2.6;
}
