import {createNarrationPlayer,NARRATION} from "./narration.js";
import {createInteriorAcoustics} from "./interior-acoustics.js";
import {FoleyBank} from "./foley-bank.js";
import {SAMPLE_CUES,FALLBACK_CUES,spatialCue,stressLevel} from "./sound-cues.js";
import { createValleyAudio, relativePan } from "./valley-audio.js";
import {DEFAULT_VOLUME,mixVolume,entityAudibility,entityVoiceInterval,createCategoryMixer,normalizeMixLevels} from "./audio-mix.js";
const CAPTION_KINDS=Object.freeze({door:"door","metal-gate":"gate","stone-gate":"gate","radio-tune":"radio"});
const STORY_CAPTION_KINDS=Object.freeze({"cabin-knock":"knock","cave-steps":"story-step","lumen-sag":"relay","mast-static":"radio"});
// Block 5 — lightweight procedural forest ambience (no external audio assets).
export class ForestAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.mix = null;
    this.volume = DEFAULT_VOLUME;
    this.mixLevels=normalizeMixLevels();
    this.categoryMixer=null;
    this.effectNoiseBuffer=null;
    this.entityVoiceClock=0;
    this.windGain = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.active = false;
    this.wantsGameplay=false;this.previewNarration=false;this.narrationRequest=0;this.suspendPending=null;
    this.narrationState=null;this.onNarrationState=null;
    this.narration=createNarrationPlayer({onEnd:()=>this.stopNarration()});
    this.branchTimer = null;
    this.windSource = null;
    this.windFilter = null;
    this.caveDrone = null;
    this.caveDroneGain = null;
    this.environment = "forest";
    this.facilityPowered = false;
    this.facilityHum=.034;this.facilityHz=52;
    this.footstepClock = 0;
    this.entityStepClock = 0;
    this.entitySnapClock = 0;
    this.entityThreat = 0;
    this.entityPan = 0;
    this.zone = "forest";
    this.remoteStepClock=0;this.breathClock=0;this.entityOccluded=false;this.windTarget=null;this.duckTarget=null;this.soundStats={cues:0,footsteps:0,remoteSteps:0,threat:0,kinds:{}};this.pendingLocalCue=null;
    this.captionRequested=null;this.onSoundCaption=null;this.onSoundCaptionReset=null;
  }

  async start() {
    try {
      this.wantsGameplay=true;
      if(this.previewNarration)this.stopNarration();
      if (!this.context) this.createGraph();
      this.categoryMixer?.setPreview(false);
      if (this.context.state !== "running"||this.suspendPending) await this.context.resume();
      if(!this.wantsGameplay){if(!this.previewNarration)await this.suspendIfIdle();return false;}
      this.active = true;
      if (!this.muted) this.scheduleBranch();
      const pending=this.pendingLocalCue;this.pendingLocalCue=null;if(pending)this.playCue(pending);
      return true;
    } catch (error) {
      console.info("Zvuk lesa nie je v tomto prehliadači dostupný.", error);
      return false;
    }
  }

  createGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio API nie je podporované.");
    this.context = new AudioContextClass();

    const length = this.context.sampleRate * 3;
    this.noiseBuffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.965 + white * 0.035;
      channel[i] = last * 2.8;
    }

    // A brighter transient buffer for impacts, footsteps and raspy breaths.
    // Keep the original dark noise separate for continuous wind.
    this.effectNoiseBuffer=this.context.createBuffer(1,length,this.context.sampleRate);
    const transient=this.effectNoiseBuffer.getChannelData(0);
    let colored=0;
    for(let i=0;i<length;i++){
      const white=Math.random()*2-1;
      colored=.72*colored+.28*white;
      transient[i]=.63*white+.66*colored;
    }
    const ctx=this.context;
    this.mix=ctx.createGain();
    const highpass=ctx.createBiquadFilter();highpass.type="highpass";highpass.frequency.value=70;highpass.Q.value=.7;
    const presence=ctx.createBiquadFilter();presence.type="peaking";presence.frequency.value=1250;presence.Q.value=.65;presence.gain.value=3.5;
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-12;compressor.knee.value=6;compressor.ratio.value=8;
    compressor.attack.value=.004;compressor.release.value=.15;
    // Soft safety ceiling after dynamics processing, including simultaneous events.
    const ceiling=ctx.createWaveShaper();const curve=new Float32Array(4097);
    for(let i=0;i<curve.length;i++)curve[i]=.88*Math.tanh((2*i/(curve.length-1)-1)/.88);
    ceiling.curve=curve;
    this.master=ctx.createGain();this.master.gain.value=this.muted?0:this.volume;
    this.mix.connect(highpass).connect(presence).connect(compressor).connect(ceiling).connect(this.master).connect(ctx.destination);
    this.categoryMixer=createCategoryMixer(ctx,this.mix,this.mixLevels);
    ({worldBus:this.worldBus,threatBus:this.threatBus,ambienceBus:this.ambienceBus,voiceBus:this.voiceBus,effectsBus:this.effectsBus}=this.categoryMixer);
    this.foley=createValleyAudio(ctx,this.worldBus,this.effectNoiseBuffer,{threatBus:this.threatBus,ambienceBus:this.ambienceBus});
    this.bank=new FoleyBank(ctx);
    this.interiorAcoustics=createInteriorAcoustics(ctx,this.worldBus,this.effectsBus,this.ambienceBus,this.effectNoiseBuffer);

    this.windSource = this.context.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = this.context.createBiquadFilter();
    this.windFilter.type = "lowpass";
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 0.45;
    this.windGain = this.context.createGain();
    this.windGain.gain.value = 0.30;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceBus);
    this.windSource.start();

    // Non-musical running-water noise, controlled independently of the
    // forest's threat cues and the existing audio safety ceiling.
    const waterSource=ctx.createBufferSource(),waterFilter=ctx.createBiquadFilter();
    waterSource.buffer=this.effectNoiseBuffer;waterSource.loop=true;waterSource.playbackRate.value=.83;
    waterFilter.type="bandpass";waterFilter.frequency.value=1040;waterFilter.Q.value=.72;
    this.waterGain=ctx.createGain();this.waterGain.gain.value=0;this.waterTarget=0;
    waterSource.connect(waterFilter).connect(this.waterGain).connect(this.ambienceBus);waterSource.start();
    const currentLfo=ctx.createOscillator(),currentMod=ctx.createGain();
    currentLfo.frequency.value=.24;currentMod.gain.value=220;currentLfo.connect(currentMod).connect(waterFilter.frequency);currentLfo.start();

    const slowLfo = this.context.createOscillator();
    const lfoGain = this.context.createGain();
    slowLfo.type = "sine";
    slowLfo.frequency.value = 0.075;
    lfoGain.gain.value = 115;
    slowLfo.connect(lfoGain);
    lfoGain.connect(this.windFilter.frequency);
    slowLfo.start();

    const nightTone = this.context.createOscillator();
    const nightGain = this.context.createGain();
    nightTone.type = "sine";
    nightTone.frequency.value = 176;
    nightGain.gain.value = 0.009;
    nightTone.connect(nightGain);
    nightGain.connect(this.ambienceBus);
    nightTone.start();

    this.caveDrone = this.context.createOscillator();
    this.caveDrone.type = "sine";
    this.caveDrone.frequency.value = this.environment==="facility"?(this.facilityPowered?this.facilityHz:46):58;
    this.caveDroneGain = this.context.createGain();
    this.caveDroneGain.gain.value = this.environment === "cave" ? 0.016
      : this.environment === "facility" ? (this.facilityPowered ? this.facilityHum : 0.022) : 0.0001;
    this.caveDrone.connect(this.caveDroneGain);
    this.caveDroneGain.connect(this.ambienceBus);
    this.caveDrone.start();
    this.recordedWindGain=ctx.createGain();this.recordedWindGain.gain.value=0;this.recordedWindGain.connect(this.ambienceBus);
    this.recordedWaterGain=ctx.createGain();this.recordedWaterGain.gain.value=0;this.recordedWaterGain.connect(this.ambienceBus);
    this.recordedAmbienceReady=this.bank.load().then(ok=>{if(!ok)return false;
      // Preserve the most recent water target when the asynchronous bank
      // replaces the procedural layer, including while the player stands still.
      const waterTarget=Number.isFinite(this.waterTarget)?this.waterTarget:0;
      this.recordedWind=this.bank.loop('wind-loop',this.recordedWindGain);this.recordedWater=this.bank.loop('water-loop',this.recordedWaterGain);
      this.windTarget=null;this.waterTarget=NaN;
      this.updateWaterAmbience(waterTarget);
      this.updateAmbientMix();
      return true;
    });
    if (this.environment === "cave" || this.environment === "facility") {
      this.windFilter.frequency.value = this.environment === "cave" ? 220 : 310;
      this.windGain.gain.value = this.environment === "cave" ? 0.12 : 0.075;
    }
  }

  canCaption(){return this.wantsGameplay&&this.captionRequested?.()===true;}
  emitCaption(kind,{gain=1,pan=0,distance=0,occluded=false,category="effects"}={}){
    if(!this.canCaption())return false;
    // Master mute/volume is independent of opted-in accessibility captions;
    // the category mix and actual spatial attenuation still control audibility.
    this.onSoundCaption?.({kind,gain,pan,distance,occluded,category,mixLevel:this.mixLevels[category]??0});return true;
  }
  queueCue(kind){if(this.muted)return this.canCaption()?this.playCue(kind):false;if(this.canPlay())return this.playCue(kind);if(!this.pendingLocalCue||!kind.startsWith("bag-"))this.pendingLocalCue=kind;return true;}
  canPlay(){return this.active&&!this.muted&&this.context?.state==='running';}
  playCue(kind,{gain=1,pan=0,cutoff=10000,category="effects",distance=0,occluded=cutoff<9000}={}){
    const recipe=SAMPLE_CUES[kind];if(!recipe||gain<=0)return false;
    const [sample,level]=recipe;
    const captionKind=CAPTION_KINDS[kind];
    const caption=()=>captionKind&&this.emitCaption(captionKind,{gain:level*gain,pan,distance,occluded,category});
    if(!this.canPlay()){caption();return false;}this.soundStats.cues++;this.soundStats.kinds[kind]=(this.soundStats.kinds[kind]??0)+1;
    const destination=category==="ambience"?this.ambienceBus:this.worldBus;
    const played=this.bank?.play(sample,destination,{gain:level*gain,pan,cutoff,rate:.94+Math.random()*.12});
    if(!played&&this.bank?.lastDrop)return false;
    if(!played)this.foley.effect(FALLBACK_CUES[kind],pan,level*gain,cutoff<9000,destination);
    // Electrical/large mechanical elements retain their procedural contact or
    // resonance layer, so a recorded switch is not just a generic click.
    if(played&&['power','terminal','radio-tune','stone-gate','metal-gate'].includes(kind))this.foley.effect(FALLBACK_CUES[kind],pan,.30*gain,cutoff<9000,destination);
    caption();return true;
  }
  playSpatialCue(kind,dx,dz,fx,fz,occluded=false,maxDistance=24){return this.playCue(kind,{...spatialCue(dx,dz,fx,fz,occluded,maxDistance),distance:Math.hypot(dx,dz),occluded});}
  updatePlayerStress(delta,stamina,health,sprinting){
    if(!this.canPlay()){this.breathClock=0;return;}
    const level=stressLevel(stamina,health,sprinting);if(level<.20){this.breathClock=0;return;}
    this.breathClock+=delta;if(this.breathClock>=4.2-2.0*level){this.breathClock=0;this.playCue('player-breath',{gain:level});}
  }
  updateRemoteFootsteps(moving,sprinting,grounded,delta,surface,quiet,dx,dz,fx,fz,occluded=false){
    const spatial=spatialCue(dx,dz,fx,fz,occluded,16);
    if((!this.canPlay()&&!this.canCaption())||!moving||!grounded||spatial.gain<.03){this.remoteStepClock=0;return;}
    this.remoteStepClock+=delta;const interval=quiet?.82:sprinting?.34:.52;
    if(this.remoteStepClock>=interval){this.remoteStepClock%=interval;if(this.canPlay())this.soundStats.remoteSteps++;this.playFootstep(surface,sprinting,quiet,spatial,{kind:"remote-step",distance:Math.hypot(dx,dz),occluded});}
  }

  playEffect(kind) {
    if (this.active && !this.muted && this.context?.state === "running") this.foley.effect(kind);
  }

  playStoneImpact(dx,dz,fx,fz){
    if(!this.active||this.muted||this.context?.state!=="running")return false;
    const distance=Math.hypot(dx,dz);
    if(distance>24)return false;
    this.foley.effect("stone-impact",relativePan(dx,dz,fx,fz),Math.max(.05,1-distance/24));
    return true;
  }

  playStoryCue(id, dx, dz, fx, fz, occluded=false) {
    const kind = {"cabin-knock":"story-knock","cave-steps":"story-steps","lumen-sag":"story-relay","mast-static":"story-static"}[id];
    if (!kind) return false;
    const distance=Math.hypot(dx,dz),pan=relativePan(dx,dz,fx,fz),gain=Math.max(.35,1-distance/24);
    this.emitCaption(STORY_CAPTION_KINDS[id],{gain:gain*(occluded?.56:1),pan,distance,occluded});
    if(!this.canPlay())return false;
    this.foley.effect(kind,pan,gain);
    return true;
  }

  updateWaterAmbience(gain){
    if(!this.waterGain||!this.context)return;
    const target=this.active&&!this.muted&&this.context.state==='running'?Math.max(0,Math.min(.19,gain)):0;
    if(Math.abs(target-this.waterTarget)<.003)return;
    this.waterTarget=target;const now=this.context.currentTime;
    this.waterGain.gain.setTargetAtTime(target*(this.recordedWater?.20:1),now,.25);
    this.recordedWaterGain?.gain.setTargetAtTime(this.recordedWater?target*1.6:0,now,.25);
  }

  updateInteriorAcoustics(profile,strength){
    if(!this.canPlay())return;
    this.interiorAcoustics?.update(profile,strength);
    const now=this.context.currentTime;
    const timber=['story-front','story-store','fishers','boat','forest-service','ranger','quarters','workshop','provisions'].includes(profile);
    if(this.lastInteriorProfile!==profile){
      this.lastInteriorProfile=profile;this.roofCreakAt=now+12+Math.random()*12;
    }
    if(timber&&strength>.36&&now>=this.roofCreakAt){
      // A rare real timber groan follows storm gusts, and never masks a hunt.
      if(this.entityThreat<.40)this.playCue('wood-creak',{gain:.59,pan:Math.random()>.5?.54:-.54,category:'ambience'});
      this.roofCreakAt=now+19+Math.random()*12;
    }
  }

  playInspectDevice(kind,pan=0){
    if(!['radio','crt'].includes(kind))return false;
    if(kind==='radio')this.emitCaption("radio",{gain:.50,pan});
    if(!this.canPlay())return false;
    this.foley.effect(kind==='radio'?'story-static':'crt-static',pan,.50);
    return true;
  }

  updateSoundscape(zone, dx, dz, fx, fz) {
    if(this.zone!==zone)this.windTarget=null;
    this.zone = zone;
    this.entityPan = relativePan(dx, dz, fx, fz);
    if (this.active && !this.muted && this.context?.state === "running") {
      this.updateAmbientMix();this.foley.update(zone, this.entityThreat, this.entityPan, this.facilityPowered);}
  }

  scheduleBranch() {
    if (this.branchTimer !== null) return;
    if (!this.active || this.muted || this.environment !== "forest" || !this.context || this.context.state !== "running") return;
    const delay = 16000 + Math.random() * 26000;
    this.branchTimer = window.setTimeout(() => {
      this.branchTimer = null;
      this.playBranchSnap();
      this.scheduleBranch();
    }, delay);
  }

  playBranchSnap() {
    if (this.zone !== "forest" && this.zone !== "darkwood") return;
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.effectNoiseBuffer;
    source.playbackRate.value = 1.8 + Math.random() * 1.1;
    filter.type = "bandpass";
    filter.frequency.value = 900 + Math.random() * 1100;
    filter.Q.value = 0.8;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.25, now + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.ambienceBus);
    source.start(now, Math.random() * 1.8, 0.24);
    source.stop(now + 0.25);
  }


  playDistantMisdirection(kind = "branch") {
    if (!this.context || this.context.state !== "running" || this.muted || !this.noiseBuffer || !this.master) return false;
    const now = this.context.currentTime;
    const panner = this.context.createStereoPanner();
    const envelope = this.context.createGain();
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const pan = (Math.random() * 1.5) - 0.75;
    panner.pan.setValueAtTime(pan, now);
    source.buffer = this.effectNoiseBuffer;

    if (kind === "creak") {
      const tone = this.context.createOscillator();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(96 + Math.random() * 34, now);
      tone.frequency.exponentialRampToValueAtTime(61 + Math.random() * 18, now + 0.72);
      filter.type = "lowpass";
      filter.frequency.value = 340;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(0.051, now + 0.12);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
      tone.connect(filter);
      filter.connect(envelope);
      envelope.connect(panner);
      tone.start(now);
      tone.stop(now + 0.84);
    } else {
      source.playbackRate.value = kind === "rustle" ? 0.58 + Math.random() * 0.22 : 1.45 + Math.random() * 0.5;
      filter.type = kind === "rustle" ? "lowpass" : "bandpass";
      filter.frequency.value = kind === "rustle" ? 920 : 1250 + Math.random() * 500;
      filter.Q.value = 0.65;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(kind === "rustle" ? 0.06 : 0.095, now + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "rustle" ? 0.48 : 0.24));
      source.connect(filter);
      filter.connect(envelope);
      envelope.connect(panner);
      source.start(now, Math.random() * 2.2, kind === "rustle" ? 0.5 : 0.26);
      source.stop(now + (kind === "rustle" ? 0.51 : 0.27));
    }

    panner.connect(this.ambienceBus);
    return true;
  }

  updateFootsteps(moving, sprinting, grounded, delta, surface, quiet=false) {
    if (!this.active || this.muted || !this.context || this.context.state !== "running" || !moving || !grounded) {
      this.footstepClock = 0;
      return;
    }
    this.footstepClock += delta;
    const interval = quiet ? .82 : sprinting ? 0.34 : 0.52;
    if (this.footstepClock >= interval) {
      this.footstepClock %= interval;
      this.playFootstep(surface, sprinting,quiet);
    }
  }

  playFootstep(surface = "forest", sprinting = false,quiet=false,spatial={gain:1,pan:0,cutoff:10000},captionCue=null) {
    const level=(quiet?.30:sprinting?1.18:.86)*spatial.gain;
    const caption=()=>captionCue&&this.emitCaption(captionCue.kind,{gain:level,pan:spatial.pan,distance:captionCue.distance,occluded:captionCue.occluded});
    if (!this.context || this.context.state !== "running" || this.muted){caption();return;}
    this.soundStats.footsteps++;
    if(this.bank?.play('step-'+surface,this.worldBus,{gain:level,pan:spatial.pan,cutoff:spatial.cutoff,rate:(sprinting?1.12:1)*(.93+Math.random()*.14)})){
      if(surface==='wood'&&!quiet&&Math.random()<.14)this.bank.play('wood-creak',this.worldBus,{gain:.26*spatial.gain,pan:spatial.pan,cutoff:spatial.cutoff});caption();return;
    }
    if(this.bank?.lastDrop)return;
    caption();const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    if (surface === "wood") return this.foley.effect("timber", spatial.pan, level,spatial.cutoff<9000);
    const onTrail = surface === "trail";
    const inCave = surface === "cave";
    const onMetal = surface === "metal";
    source.buffer = this.effectNoiseBuffer;
    source.playbackRate.value = (sprinting ? 1.65 : 1.25) + Math.random() * 0.22;
    filter.type = "bandpass";
    filter.frequency.value = inCave ? 340 + Math.random() * 130
      : onMetal ? 610 + Math.random() * 190
      : onTrail ? 460 + Math.random() * 160 : 740 + Math.random() * 340;
    filter.Q.value = inCave ? 1.05 : onMetal ? 1.2 : onTrail ? 0.7 : 0.48;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(spatial.gain*(quiet?.30:1)*(inCave ? (sprinting ? 0.39 : 0.27)
      : onMetal ? (sprinting ? 0.41 : 0.29) : sprinting ? 0.36 : 0.25), now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    source.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope,spatial.pan,this.worldBus,spatial.cutoff<9000);
    source.start(now, Math.random() * 2.5, 0.18);
    source.stop(now + 0.19);

    if (spatial.gain===1&&!quiet && !onTrail && !inCave && !onMetal && Math.random() < 0.72) this.playFoliageRustle();
  }

  playFoliageRustle() {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.effectNoiseBuffer;
    source.playbackRate.value = 0.72 + Math.random() * 0.38;
    filter.type = "lowpass";
    filter.frequency.value = 1250 + Math.random() * 650;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.115, now + 0.045);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.worldBus);
    source.start(now, Math.random() * 2.4, 0.36);
    source.stop(now + 0.37);
  }


  updateAmbientMix(){
    if(!this.context||!this.windGain)return;const now=this.context.currentTime;
    const environmentGain = this.environment === "cave" ? 0.12 : this.environment === "facility" ? 0.075 : this.zone === "cabin" ? 0.085 : this.zone === "tower" ? 0.34 : 0.24;
    const target=environmentGain+this.entityThreat*.015;
    if(this.windTarget===null||Math.abs(this.windTarget-target)>.003){this.windTarget=target;
      this.windGain.gain.setTargetAtTime(target*(this.recordedWind?.40:1),now,.18);
      this.recordedWindGain?.gain.setTargetAtTime(this.recordedWind&&this.environment==='forest'&&!['cabin'].includes(this.zone)?target*.68:0,now,.35);
    }
    const duck=Math.max(this.entityThreat,this.voiceDuckUntil > now ? .85 : 0);
    if(this.duckTarget===null||Math.abs(this.duckTarget-duck)>.004||(duck===0&&this.duckTarget!==0)){this.duckTarget=duck;this.categoryMixer?.setThreat(duck);}

  }

  updateEntityStalking(distance, active, delta, movementSpeed=1) {
    if ((!this.context || !this.master || !this.windGain)&&!this.canCaption()) return;
    const audibleRunning=active&&this.canPlay();
    const running=active&&(audibleRunning||this.canCaption());
    const targetThreat = running
      ? 1 - Math.min(Math.max(distance, 0), 22) / 22
      : 0;
    this.entityThreat += (targetThreat - this.entityThreat) * Math.min(1, delta * 2.4);
    this.updateAmbientMix();

    if(!running||distance>22){this.entityVoiceClock=0;}
    else if(this.entityThreat>.32){
      this.entityVoiceClock+=delta;
      if(this.entityVoiceClock>=entityVoiceInterval(this.entityThreat)){
        this.entityVoiceClock=0;this.playEntityGrowl(this.entityThreat,distance);
      }
    }
    if (!running || distance > 26 || movementSpeed<.12) {
      this.entityStepClock = 0;
      this.entitySnapClock = 0;
      return;
    }

    this.entityStepClock += delta;
    this.entitySnapClock += delta;
    const stepInterval = Math.max(.26,Math.min(1.2,.95/Math.max(.7,movementSpeed)));
    if (this.entityStepClock >= stepInterval) {
      this.entityStepClock %= stepInterval;
      this.playEntityStep(this.entityThreat,distance);
    }

    if(!audibleRunning){this.entitySnapClock=0;return;}
    const snapInterval = 5.5 + Math.random() * 5 - this.entityThreat * 2.2;
    if (this.entitySnapClock >= snapInterval) {
      this.entitySnapClock = 0;
      if (Math.random() < 0.72) this.playBranchSnap();
    }
  }

  playEntityStep(threat = 0,distance=0) {
    this.emitCaption("heavy-step",{gain:.72*entityAudibility(threat)*(this.entityOccluded?.62:1),pan:this.entityPan,distance,occluded:this.entityOccluded});
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    this.soundStats.threat++;
    this.bank?.play('step-forest',this.threatBus,{gain:.72*entityAudibility(threat)*(this.entityOccluded?.62:1),rate:.65+Math.random()*.13,pan:this.entityPan,cutoff:this.entityOccluded?1450:10000,priority:3});
    source.buffer = this.effectNoiseBuffer;
    source.playbackRate.value = 0.82 + Math.random() * 0.18;
    filter.type = "bandpass";
    filter.frequency.value = 570 + Math.random() * 310;
    filter.Q.value=.72;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.29 * entityAudibility(threat), now + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    source.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope,this.entityPan,this.threatBus,this.entityOccluded);
    source.start(now, Math.random() * 2.2, 0.26);
    source.stop(now + 0.27);
  }

  playEntityGrowl(threat=this.entityThreat,distance=0){
    const v=Math.max(.22,threat)*(this.entityOccluded?.62:1);
    this.emitCaption("growl",{gain:Math.min(1.15,.18+.92*v),pan:this.entityPan,distance,occluded:this.entityOccluded});
    if(!this.context||this.context.state!=="running"||this.muted)return;
    this.soundStats.threat++;
    const played=this.bank?.play('growl',this.threatBus,{gain:Math.min(1.15,.18+.92*v),pan:this.entityPan,rate:.83+Math.random()*.15,cutoff:this.entityOccluded?1450:10000,priority:3});
    this.foley.effect("entity-growl",this.entityPan,played?v*.34:v,this.entityOccluded);
  }
  playEntityAttackTell(distance=0) {
    const audibility=Math.max(0,1-Math.max(0,distance)/18)**.65;if(audibility<=0)return;
    this.emitCaption("warning",{gain:audibility*(this.entityOccluded?.66:1),pan:this.entityPan,distance,occluded:this.entityOccluded});
    if(!this.context||this.context.state!=="running"||this.muted)return;
    this.soundStats.threat++;
    this.voiceDuckUntil=this.context.currentTime+1.25;this.updateAmbientMix();
    const played=this.bank?.play('roar',this.threatBus,{gain:audibility*(this.entityOccluded?.66:1),pan:this.entityPan,rate:.94+Math.random()*.10,cutoff:this.entityOccluded?2300:10000,priority:4});
    this.foley.effect("entity-warning",this.entityPan,audibility*(played?.42:1),this.entityOccluded);
  }
  playEntityAttackImpact(distance=0) {
    if(!this.context||this.context.state!=="running"||this.muted)return;
    const v=Math.max(0,1-Math.max(0,distance)/18)**.65;if(v<=0)return;
    this.soundStats.threat++;this.foley.effect("entity-impact",this.entityPan,v);
  }

  playRadioPlayback() {
    this.emitCaption("radio",{gain:.18});
    if (!this.context || this.context.state !== "running" || this.muted || !this.noiseBuffer || !this.master) return false;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.effectNoiseBuffer;
    source.playbackRate.value = 0.74;
    filter.type = "bandpass";
    filter.frequency.value = 1180;
    filter.Q.value = 0.72;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
    envelope.gain.setValueAtTime(0.18, now + 1.45);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.25);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.worldBus);
    source.start(now, 0.35, 2.3);
    source.stop(now + 2.3);

    const carrier = this.context.createOscillator();
    const carrierGain = this.context.createGain();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(392, now + 0.42);
    carrier.frequency.setValueAtTime(330, now + 0.86);
    carrier.frequency.setValueAtTime(392, now + 1.32);
    carrierGain.gain.setValueAtTime(0.0001, now);
    carrierGain.gain.setValueAtTime(0.0001, now + 0.4);
    carrierGain.gain.linearRampToValueAtTime(0.012, now + 0.48);
    carrierGain.gain.setValueAtTime(0.012, now + 0.72);
    carrierGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
    carrierGain.gain.setValueAtTime(0.0001, now + 1.25);
    carrierGain.gain.linearRampToValueAtTime(0.009, now + 1.38);
    carrierGain.gain.linearRampToValueAtTime(0.0001, now + 1.62);
    carrier.connect(carrierGain);
    carrierGain.connect(this.worldBus);
    carrier.start(now);
    carrier.stop(now + 1.7);
    return true;
  }

  playBodyMotion(landing = false) {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(landing ? 175 : 220, now);
    oscillator.frequency.exponentialRampToValueAtTime(landing ? 92 : 125, now + (landing ? 0.16 : 0.11));
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(landing ? 0.19 : 0.085, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + (landing ? 0.18 : 0.13));
    oscillator.connect(envelope);
    envelope.connect(this.worldBus);
    oscillator.start(now);
    oscillator.stop(now + (landing ? 0.19 : 0.14));
  }

  playJump() {
    this.playBodyMotion(false);
  }

  playLanding(surface=null) {
    this.playBodyMotion(true);
    if(surface)this.playFootstep(surface,false,false,{gain:.72,pan:0,cutoff:10000});
  }

  setEnvironment(environment = "forest") {
    const next = environment === "cave" ? "cave" : environment === "facility" ? "facility" : "forest";
    if (next === this.environment) return;
    this.environment = next;this.windTarget=null;
    if (this.branchTimer !== null) {
      window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
    }
    if (next === "forest" && this.active && !this.muted) this.scheduleBranch();
    if (!this.context || !this.windFilter || !this.windGain) return;
    const now = this.context.currentTime;
    this.windFilter.frequency.setTargetAtTime(next === "cave" ? 220 : next === "facility" ? 310 : 420, now, 0.42);
    this.windGain.gain.setTargetAtTime(next === "cave" ? 0.12 : next === "facility" ? 0.075 : 0.24, now, 0.42);
    this.caveDrone?.frequency.setTargetAtTime(next === "facility" ? (this.facilityPowered ? this.facilityHz : 46) : 58, now, 0.55);
    this.caveDroneGain?.gain.setTargetAtTime(next === "cave" ? 0.016
      : next === "facility" ? (this.facilityPowered ? this.facilityHum : 0.022) : 0.0001, now, 0.55);
  }

  setFacilityPower(powered,profile=null) {
    this.facilityPowered = Boolean(powered);
    this.facilityHum=Math.max(.012,Math.min(.045,Number.isFinite(profile?.hum)?profile.hum:.034));
    this.facilityHz=Math.max(46,Math.min(125,Number.isFinite(profile?.hz)?profile.hz:52));
    if (this.environment !== "facility" || !this.context || !this.caveDroneGain || !this.caveDrone) return;
    const now = this.context.currentTime;
    this.caveDrone.frequency.setTargetAtTime(this.facilityPowered ? this.facilityHz : 46, now, 0.7);
    this.caveDroneGain.gain.setTargetAtTime(this.facilityPowered ? this.facilityHum : 0.022, now, 0.7);
  }

  setMixLevels(value){
    this.mixLevels=normalizeMixLevels({...this.mixLevels,...value});
    this.categoryMixer?.setLevels(this.mixLevels);
    return {...this.mixLevels};
  }
  setVolume(value){
    this.volume=mixVolume(value);
    this.updateMasterVolume();
    return this.volume;
  }
  updateMasterVolume(){
    if(!this.master||!this.context)return;
    const now=this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    if(this.muted||this.volume===0)this.master.gain.setValueAtTime(0,now);
    else this.master.gain.setTargetAtTime(this.volume,now,.08);
  }
  setMuted(muted) {
    this.muted = Boolean(muted);if(this.muted){this.pendingLocalCue=null;this.stopNarration();}
    this.updateMasterVolume();
    if (this.branchTimer !== null) {
      window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
    }
    if (!this.muted && this.active) this.scheduleBranch();
  }

  // Archive playback is an explicit user gesture. It reuses the voice bus
  // without activating the simulation or allowing ambient/effect audio out.
  setNarrationState(state){this.narrationState=state;this.onNarrationState?.(state);}
  async playNarration(id,{previewOnly=false}={}){
    if(!Object.hasOwn(NARRATION,id)||this.muted||this.volume===0||this.mixLevels.voice===0)return false;
    const preview=previewOnly&&!this.wantsGameplay;
    if(!preview&&!this.canPlay())return false;
    const ticket=++this.narrationRequest;
    this.narration.stop();this.previewNarration=preview;
    this.setNarrationState({id,playing:false,loading:true});
    try{
      if(preview){
        if(!this.context)this.createGraph();
        this.categoryMixer?.setPreview(true);
        if(this.context.state!=="running"||this.suspendPending)await this.context.resume();
        if(ticket!==this.narrationRequest){if(!this.previewNarration&&!this.wantsGameplay)await this.suspendIfIdle();return false;}
      }
      if(ticket!==this.narrationRequest)return false;
      const ok=await this.narration.play(id,this.context,this.voiceBus);
      if(ticket!==this.narrationRequest)return false;
      if(ok){this.setNarrationState({id,playing:true,loading:false});return true;}
    }catch(error){console.info("Nahrávku sa nepodarilo prehrať.",error);}
    if(ticket===this.narrationRequest)this.stopNarration();return false;
  }
  stopNarration(suspendPreview=true){
    this.narrationRequest++;this.narration.stop();
    const previous=this.previewNarration;this.previewNarration=false;
    this.setNarrationState(null);
    if(previous&&suspendPreview&&!this.wantsGameplay)void this.suspendIfIdle();
  }
  async suspendIfIdle(){
    if(this.wantsGameplay||this.previewNarration||!this.context||this.context.state!=="running")return;
    try{const task=this.context.suspend();this.suspendPending=task;await task;if(this.suspendPending===task)this.suspendPending=null;}
    catch{this.suspendPending=null;}
  }
  async setPaused(paused) {
    if (paused) {
      this.wantsGameplay=false;this.active=false;this.onSoundCaptionReset?.();
      this.stopNarration(false);this.categoryMixer?.setPreview(true);
      if (this.branchTimer !== null) window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
      await this.suspendIfIdle();
    } else await this.start();
  }
}
