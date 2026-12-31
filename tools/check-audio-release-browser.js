// Real graph, recorded sample bank and packaged speech through Web Audio. No
// generated fixture waveforms substitute for actual in-game samples.
window.checkReleaseMix=async()=>{
 const results={},Original=window.AudioContext,originalRandom=Math.random;
 const cases=[];
 for(const area of ['forest','darkwood','cabin','cave','facility'])for(const kind of ['near','far','wall'])cases.push({name:area+'-'+kind,levels:{ambience:0,voice:0},area,action:a=>{
   a.entityPan=.55;a.entityOccluded=kind==='wall';a.playEntityStep(kind==='far'?.12:.85);
 }});
 cases.push(
  {name:'effects-off',levels:{effects:0,ambience:0},area:'cave',action:a=>{a.playEntityAttackTell();a.playEffect('gate');a.playFootstep('cave');a.playRadioPlayback();a.playLanding();}},
  {name:'atmosphere-off',levels:{ambience:0},area:'cave',action:a=>a.playEffect('drip')},
  {name:'atmosphere-on',levels:{effects:0},area:'cave',action:a=>a.playEffect('drip')},
  {name:'voice-off',levels:{effects:0,ambience:0,voice:0},action:a=>a.narration.play('field-recording-01',a.context,a.voiceBus)},
  {name:'voice-on',levels:{effects:0,ambience:0},action:a=>a.playNarration('field-recording-01')},
  {name:'voice-watchman',levels:{effects:0,ambience:0},action:a=>a.playNarration('cabin-record')},
  {name:'voice-lumen',levels:{effects:0,ambience:0},action:a=>a.playNarration('lumen-transmission')},
  {name:'voice-ducked',levels:{effects:0,ambience:0},action:a=>{a.categoryMixer.setThreat(1);return a.playNarration('field-recording-01');}},
  {name:'master-muted',levels:{effects:1,ambience:1,voice:1},action:async a=>{await a.playNarration('field-recording-01');a.playEntityAttackTell();a.setMuted(true);}},
 );
 try{
  for(const {name,levels,area='forest',action} of cases){
   let seed=87341;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const context=new OfflineAudioContext(2,48000*3,48000);
   window.AudioContext=function(){return new Proxy(context,{get(t,k){if(k==='state')return 'running';const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;}});};
   const a=new ForestAudio();a.setMixLevels(levels);a.createGraph();a.active=true;a.wantsGameplay=true;
   if(!await a.bank.load())throw Error('Missing audio bank');
   a.setEnvironment(area==='cave'?'cave':area==='facility'?'facility':'forest');a.updateSoundscape(area,2,0,0,-1);
   const played=await action(a);if(name.startsWith('voice-')&&played!==true)throw Error('Voice decode failed '+name);
   const output=await context.startRendering();let peak=0,sum=0,total=0;const energy=[];
   for(let c=0;c<2;c++){
    const d=output.getChannelData(c);let last=0,hp=0,lp=0,e=0;
    for(let i=0;i<d.length;i++){peak=Math.max(peak,Math.abs(d[i]));hp=(hp+d[i]-last)/(1+2*Math.PI*220/48000);last=d[i];lp+=(hp-lp)*(1-Math.exp(-2*Math.PI*6000/48000));e+=lp*lp;total++;}energy.push(e);sum+=e;
   }
   results[name]={peak:+peak.toFixed(5),phoneRms:+Math.sqrt(sum/total).toFixed(6),balance:+(energy[1]/Math.max(1e-12,energy[0])).toFixed(3)};
  }
 }finally{window.AudioContext=Original;Math.random=originalRandom;}
 const r=results;
 for(const area of ['forest','darkwood','cabin','cave','facility']){
  const near=r[area+'-near'],far=r[area+'-far'],wall=r[area+'-wall'];
  if(!(near.phoneRms>far.phoneRms*1.25&&wall.phoneRms<near.phoneRms*.8&&near.balance>1.3))throw Error(area+' spatial mix '+JSON.stringify({near,far,wall}));
 }
 for(const key of ['effects-off','atmosphere-off','voice-off','master-muted'])if(r[key].peak!==0)throw Error('Silent category leaked '+key+': '+JSON.stringify(r[key]));
 if(!(r['atmosphere-on'].peak>.02&&r['voice-on'].phoneRms>.01&&r['voice-watchman'].phoneRms>.01&&r['voice-lumen'].phoneRms>.01&&r['voice-ducked'].phoneRms<r['voice-on'].phoneRms*.75&&Object.values(r).every(v=>v.peak<.88)))throw Error('Mix release gates: '+JSON.stringify(r));
 return r;
};
window.audioReleaseFacts=()=>({levels:audioEngine.mixLevels,volume:audioEngine.volume,active:audioEngine.active,state:audioEngine.context?.state??'not-created',preview:audioEngine.previewNarration,narration:audioEngine.narrationState});
window.audioPlaceAtRecording=()=>{
 const {x,y,z}=fieldRecording.getWorldPosition(new THREE.Vector3());
 for(const [a,b] of [[x+1.15,z],[x-1.15,z],[x,z+1.15],[x,z-1.15],[x,z+1.6],[x,z-1.6]]){
  if(isBlocked(a,b))continue;camera.position.set(a,floorAt(a,b)+PLAYER_EYE_HEIGHT,b);camera.lookAt(x,y,z);
  if(interactionSystem.update(camera.position,true)?.id==='field-recording-01')return 'field-recording-01';
 }return null;
};
