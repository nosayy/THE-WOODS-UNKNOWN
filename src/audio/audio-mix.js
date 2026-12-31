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

// The master remains after the limiter. Every category (including room
// reflections) must enter exactly one of these three paths before the limiter.
export const DEFAULT_MIX_LEVELS=Object.freeze({effects:1,ambience:1,voice:1});
export function normalizeMixLevels(value){
  return Object.fromEntries(Object.keys(DEFAULT_MIX_LEVELS).map(key=>[key,mixVolume(value?.[key])]));
}
export function createCategoryMixer(ctx,mix,initial){
  let levels=normalizeMixLevels(initial),threat=0,preview=false;
  const worldBus=ctx.createGain(),threatBus=ctx.createGain(),effectsBus=ctx.createGain(),ambienceBus=ctx.createGain(),ambienceLevelBus=ctx.createGain(),voiceBus=ctx.createGain();
  worldBus.gain.value=.88;threatBus.gain.value=1;
  worldBus.connect(effectsBus);threatBus.connect(effectsBus);effectsBus.connect(mix);
  ambienceBus.connect(ambienceLevelBus);ambienceLevelBus.connect(mix);voiceBus.connect(mix);
  function gain(node,value,instant){
    const param=node.gain,now=ctx.currentTime;
    if(instant||value===0){param.cancelScheduledValues(now);param.setValueAtTime(value,now);}
    else{param.cancelScheduledValues(now);param.setTargetAtTime(value,now,.08);}
  }
  function applyThreat(instant=false){
    // Dialogue steps aside for a physical warning or attack, never the reverse.
    gain(voiceBus,levels.voice*(preview?1:1-.60*threat),instant);
    gain(ambienceBus,.86*(1-.55*threat),instant);
  }
  function apply(instant=false){
    gain(effectsBus,preview?0:levels.effects,instant);
    gain(ambienceLevelBus,preview?0:levels.ambience,instant);
    applyThreat(instant);
  }
  apply(true);
  return Object.freeze({worldBus,threatBus,effectsBus,ambienceBus,ambienceLevelBus,voiceBus,
    getLevels:()=>({...levels}),
    setLevels(value){levels=normalizeMixLevels({...levels,...value});apply();return {...levels};},
    setThreat(value){const next=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));if(next!==threat){threat=next;applyThreat();}},
    setPreview(value){preview=Boolean(value);apply(true);},
  });
}
