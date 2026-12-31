window.soundDesignFacts=()=>({ready:!!audioEngine.bank?.buffer,plays:audioEngine.bank?.plays??0,...structuredClone(audioEngine.soundStats)});
window.soundPlaceAtBattery=()=>{
  const p=batteryPickups[0],x=p.x,z=p.z;
  for(const [a,b] of [[x+1.15,z],[x-1.15,z],[x,z+1.15],[x,z-1.15]]){
    if(isBlocked(a,b))continue;camera.position.set(a,floorAt(a,b)+PLAYER_EYE_HEIGHT,b);camera.lookAt(x,p.group.position.y,z);
    if(interactionSystem.update(camera.position,true)?.id==='battery-0')return 'battery-0';
  }return null;
};
window.checkSoundDesign=async()=>{
  if(!audioEngine.active||audioEngine.context.state!=='running')throw Error('Mobile gesture did not unlock Web Audio');
  if(!await audioEngine.bank.load())throw Error('Real CC0 audio bank failed to load/decode '+audioEngine.bank.error);
  const buffer=audioEngine.bank.buffer,{FOLEY_MANIFEST}=await import('./audio/foley-manifest.js');
  let clips=0;for(const variants of Object.values(FOLEY_MANIFEST))for(const p of variants){clips++;if(p.start<0||p.start+p.duration>buffer.duration+.025)throw Error('Broken audio sprite range');}
  const cases={
    'forest':a=>a.playFootstep('forest'), 'trail':a=>a.playFootstep('trail'), 'wood':a=>a.playFootstep('wood'), 'stone':a=>a.playFootstep('cave'), 'metal':a=>a.playFootstep('metal'),
    'quiet':a=>a.playFootstep('forest',false,true),'run':a=>a.playFootstep('forest',true),
    'left':a=>a.playFootstep('wood',false,false,{gain:.72,pan:-.9,cutoff:10000}), 'right':a=>a.playFootstep('wood',false,false,{gain:.72,pan:.9,cutoff:10000}),
    'behind-wall':a=>a.playFootstep('wood',false,false,{gain:.40,pan:.9,cutoff:1450}),
    'paper':a=>a.playCue('paper'),'keys':a=>a.playCue('keys'),'bag':a=>a.playCue('bag-open'),'switch':a=>a.playCue('switch'),'medical':a=>a.playCue('heal-start'),
    'door':a=>a.playCue('door'),'gate':a=>a.playCue('metal-gate'),'power':a=>a.playCue('power'), 'breath':a=>a.playCue('player-breath'),
    'growl':a=>a.playEntityGrowl(.85),'warning':a=>a.playEntityAttackTell(),'warning-distant':a=>a.playEntityAttackTell(12),'impact':a=>a.playEntityAttackImpact(),
    'monster-near':a=>a.playEntityStep(.85),'monster-far':a=>a.playEntityStep(.12),
    'combined':a=>{a.playEntityAttackTell();a.playEntityGrowl(.85);a.playEntityAttackImpact();a.playFootstep('forest',true);a.playCue('metal-gate');a.playCue('heal-start');},
    'muted':a=>{a.master.gain.value=0;a.playEntityAttackTell();a.playCue('door');},
  };
  const original=window.AudioContext,random=Math.random,results={};
  try{for(const[name,play]of Object.entries(cases)){
    let seed=87341;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const ctx=new OfflineAudioContext(2,48000*3,48000);
    window.AudioContext=function(){return new Proxy(ctx,{get(t,k){if(k==='state')return 'running';const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;}});};
    const a=new ForestAudio();a.createGraph();a.active=true;a.bank.buffer=buffer;
    for(const node of [a.windGain,a.waterGain,a.caveDroneGain,a.recordedWindGain,a.recordedWaterGain])node.disconnect();
    play(a);const out=await ctx.startRendering();let peak=0,sum=0,total=0;const energy=[];
    for(let c=0;c<2;c++){
      const d=out.getChannelData(c);let last=0,hp=0,lp=0,e=0;
      for(let i=0;i<d.length;i++){peak=Math.max(peak,Math.abs(d[i]));hp=(hp+d[i]-last)/(1+2*Math.PI*220/48000);last=d[i];lp+=(hp-lp)*(1-Math.exp(-2*Math.PI*6000/48000));if(i<48000*1.5){e+=lp*lp;total++;}}
      energy.push(e);sum+=e;
    }
    results[name]={peak:+peak.toFixed(4),phoneRms:+Math.sqrt(sum/total).toFixed(5),balance:+(energy[1]/Math.max(1e-12,energy[0])).toFixed(2),samples:a.bank.plays};
  }}finally{window.AudioContext=original;Math.random=random;}
  const g=results;if(!Object.entries(g).every(([name,x])=>x.peak<.88&&(name==='muted'?x.peak===0:x.peak>.015&&x.phoneRms>.001))||g.quiet.phoneRms>=g.forest.phoneRms*.60||g.right.balance<4||g.left.balance>.25||g['behind-wall'].phoneRms>=g.right.phoneRms*.75||g['monster-near'].peak<=g['monster-far'].peak*1.25||g.warning.phoneRms<=g.forest.phoneRms*1.5||g["warning-distant"].phoneRms>=g.warning.phoneRms*.75||g.growl.samples<1||g.warning.samples<1)
    throw Error('Recorded mobile mix regression '+JSON.stringify(g));
  return {clips,seconds:buffer.duration,results};
};
