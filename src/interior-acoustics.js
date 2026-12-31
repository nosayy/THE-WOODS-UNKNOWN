import {rainSamples} from './rain-noise.js';
import {ROOM_SOUND} from './world-v2/interior-atmosphere-layout.js';

// A short parallel tapped-delay send runs alongside the dry world bus. It
// includes recorded foley, unlike the already-existing procedural foley
// reflections. No feedback loop and no long mobile convolution impulse.
export function createInteriorAcoustics(ctx,worldBus,mix,ambienceBus,noise){
 const send=ctx.createGain();send.gain.value=0;worldBus.connect(send);
 const taps=[1,1.79,2.54].map((spacing,i)=>{
  const delay=ctx.createDelay(.4),filter=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner();
  delay.delayTime.value=.04*spacing;filter.frequency.value=2200;filter.Q.value=.7;
  level.gain.value=[.52,.30,.18][i];pan.pan.value=[-.43,.55,-.26][i];
  send.connect(delay).connect(filter).connect(level).connect(pan).connect(mix);
  return {delay,filter,spacing};
 });
 // Original (procedurally filtered nonmusical noise) rain bed and roof impacts.
 // The existing game's safety limiter and ambience ducking govern both layers.
 const rainSource=ctx.createBufferSource(),low=ctx.createBiquadFilter(),rainGain=ctx.createGain();
 const sampleRate=Math.min(96000,Math.max(8000,ctx.sampleRate??48000));
 const samples=rainSamples(sampleRate),makeBuffer=data=>{
  const b=ctx.createBuffer(1,data.length,sampleRate);b.getChannelData(0).set(data);return b;
 };
 rainSource.buffer=makeBuffer(samples.air);rainSource.loop=true;rainSource.playbackRate.value=.82;low.type='lowpass';low.frequency.value=2700;low.Q.value=.5;
 rainGain.gain.value=0;rainSource.connect(low).connect(rainGain).connect(ambienceBus);rainSource.start();
 const roofSource=ctx.createBufferSource(),band=ctx.createBiquadFilter(),roofGain=ctx.createGain();
 roofSource.buffer=makeBuffer(samples.roof);roofSource.loop=true;roofSource.playbackRate.value=1.28;band.type='bandpass';band.frequency.value=1100;band.Q.value=1.8;
 roofGain.gain.value=0;roofSource.connect(band).connect(roofGain).connect(ambienceBus);roofSource.start(ctx.currentTime,.61);
 // A very slow irregular amplitude modulator to avoid a flat static loop.
 const lfo=ctx.createOscillator(),mod=ctx.createGain();lfo.frequency.value=.43;mod.gain.value=150;lfo.connect(mod).connect(band.frequency);lfo.start();
 let zone=null,want=-1,roofTarget=0,airTarget=0;
 function update(profile='outdoor',strength=0){
  if(!ROOM_SOUND[profile])profile='outdoor';
  const p=ROOM_SOUND[profile],rain=Number.isFinite(strength)?Math.max(0,Math.min(1,strength)):0,now=ctx.currentTime;
  const changed=zone!==profile;
  if(changed){
   zone=profile;
   for(const tap of taps){
    tap.delay.delayTime.setTargetAtTime(p.delay*tap.spacing,now,.16);
    tap.filter.frequency.setTargetAtTime(p.cutoff/tap.spacing**.38,now,.2);
   }
   send.gain.setTargetAtTime(p.echo,now,.22);
   low.frequency.setTargetAtTime(profile==='outdoor'?2800:profile==='camp'?1680:Math.min(1600,p.roofCutoff),now,.28);
   band.frequency.setTargetAtTime(p.roofCutoff,now,.25);
  }
  if(changed||Math.abs(rain-want)>.008||rain===0&&want!==0){
   want=rain;
   // Outdoor rain is airy; sheltered rain is lower-passed and the roof tap
   // gets more apparent as a metal roof resonates. Underground is silent.
   airTarget=profile==='outdoor'?rain*.055:p.roof>0?rain*.014:0;
   roofTarget=profile==='outdoor'?0:rain*p.roof*.09;
   rainGain.gain.setTargetAtTime(airTarget,now,.38);
   roofGain.gain.setTargetAtTime(roofTarget,now,.38);
  }
 }
 function debug(){return {profile:zone,echo:ROOM_SOUND[zone]?.echo??0,rain:want,roofTarget,airTarget};}
 return {update,debug};
}
