import { createValleyAudio, relativePan } from "./valley-audio.js";
// Block 5 — lightweight procedural forest ambience (no external audio assets).
export class ForestAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.windGain = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.active = false;
    this.branchTimer = null;
    this.windSource = null;
    this.windFilter = null;
    this.caveDrone = null;
    this.caveDroneGain = null;
    this.environment = "forest";
    this.facilityPowered = false;
    this.footstepClock = 0;
    this.entityStepClock = 0;
    this.entitySnapClock = 0;
    this.entityThreat = 0;
    this.entityPan = 0;
    this.zone = "forest";
  }

  async start() {
    try {
      if (!this.context) this.createGraph();
      if (this.context.state !== "running") await this.context.resume();
      this.active = true;
      if (!this.muted) this.scheduleBranch();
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

    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.context.destination);
    this.foley = createValleyAudio(this.context, this.master, this.noiseBuffer);

    this.windSource = this.context.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = this.context.createBiquadFilter();
    this.windFilter.type = "lowpass";
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 0.45;
    this.windGain = this.context.createGain();
    this.windGain.gain.value = 0.24;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSource.start();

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
    nightGain.gain.value = 0.012;
    nightTone.connect(nightGain);
    nightGain.connect(this.master);
    nightTone.start();

    this.caveDrone = this.context.createOscillator();
    this.caveDrone.type = "sine";
    this.caveDrone.frequency.value = 58;
    this.caveDroneGain = this.context.createGain();
    this.caveDroneGain.gain.value = this.environment === "cave" ? 0.016
      : this.environment === "facility" ? (this.facilityPowered ? 0.034 : 0.022) : 0.0001;
    this.caveDrone.connect(this.caveDroneGain);
    this.caveDroneGain.connect(this.master);
    this.caveDrone.start();
    if (this.environment === "cave" || this.environment === "facility") {
      this.windFilter.frequency.value = this.environment === "cave" ? 220 : 310;
      this.windGain.gain.value = this.environment === "cave" ? 0.12 : 0.075;
    }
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

  playStoryCue(id, dx, dz, fx, fz) {
    if (!this.active || this.muted || this.context?.state !== "running") return false;
    const kind = {"cabin-knock":"story-knock","cave-steps":"story-steps","lumen-sag":"story-relay","mast-static":"story-static"}[id];
    if (!kind) return false;
    const distance=Math.hypot(dx,dz);
    this.foley.effect(kind,relativePan(dx,dz,fx,fz),Math.max(.35,1-distance/24));
    return true;
  }

  updateSoundscape(zone, dx, dz, fx, fz) {
    this.zone = zone;
    this.entityPan = relativePan(dx, dz, fx, fz);
    if (this.active && !this.muted && this.context?.state === "running")
      this.foley.update(zone, this.entityThreat, this.entityPan, this.facilityPowered);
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
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = 1.8 + Math.random() * 1.1;
    filter.type = "bandpass";
    filter.frequency.value = 900 + Math.random() * 1100;
    filter.Q.value = 0.8;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.12, now + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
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
    source.buffer = this.noiseBuffer;

    if (kind === "creak") {
      const tone = this.context.createOscillator();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(96 + Math.random() * 34, now);
      tone.frequency.exponentialRampToValueAtTime(61 + Math.random() * 18, now + 0.72);
      filter.type = "lowpass";
      filter.frequency.value = 340;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(0.018, now + 0.12);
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
      envelope.gain.exponentialRampToValueAtTime(kind === "rustle" ? 0.012 : 0.022, now + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "rustle" ? 0.48 : 0.24));
      source.connect(filter);
      filter.connect(envelope);
      envelope.connect(panner);
      source.start(now, Math.random() * 2.2, kind === "rustle" ? 0.5 : 0.26);
      source.stop(now + (kind === "rustle" ? 0.51 : 0.27));
    }

    panner.connect(this.master);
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

  playFootstep(surface = "forest", sprinting = false,quiet=false) {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    if (surface === "wood") return this.foley.effect("timber", 0, quiet?.33:sprinting ? 1.3 : 1);
    const onTrail = surface === "trail";
    const inCave = surface === "cave";
    const onMetal = surface === "metal";
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = (sprinting ? 1.65 : 1.25) + Math.random() * 0.22;
    filter.type = "bandpass";
    filter.frequency.value = inCave ? 155 + Math.random() * 70
      : onMetal ? 285 + Math.random() * 90
      : onTrail ? 190 + Math.random() * 90 : 420 + Math.random() * 240;
    filter.Q.value = inCave ? 1.05 : onMetal ? 1.2 : onTrail ? 0.7 : 0.48;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime((quiet?.32:1)*(inCave ? (sprinting ? 0.11 : 0.082)
      : onMetal ? (sprinting ? 0.12 : 0.09) : sprinting ? 0.105 : 0.072), now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    source.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope);
    source.start(now, Math.random() * 2.5, 0.18);
    source.stop(now + 0.19);

    if (!quiet && !onTrail && !inCave && !onMetal && Math.random() < 0.72) this.playFoliageRustle();
  }

  playFoliageRustle() {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = 0.72 + Math.random() * 0.38;
    filter.type = "lowpass";
    filter.frequency.value = 1250 + Math.random() * 650;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.025, now + 0.045);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start(now, Math.random() * 2.4, 0.36);
    source.stop(now + 0.37);
  }


  updateEntityStalking(distance, active, delta, movementSpeed=1) {
    if (!this.context || !this.master || !this.windGain) return;
    const running = active && this.active && !this.muted && this.context.state === "running";
    const targetThreat = running
      ? 1 - Math.min(Math.max(distance, 0), 22) / 22
      : 0;
    this.entityThreat += (targetThreat - this.entityThreat) * Math.min(1, delta * 2.4);
    const now = this.context.currentTime;
    const environmentGain = this.environment === "cave" ? 0.12 : this.environment === "facility" ? 0.075 : this.zone === "cabin" ? 0.085 : this.zone === "tower" ? 0.34 : 0.24;
    this.windGain.gain.setTargetAtTime(environmentGain + this.entityThreat * 0.18, now, 0.18);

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
      this.playEntityStep(this.entityThreat);
    }

    const snapInterval = 5.5 + Math.random() * 5 - this.entityThreat * 2.2;
    if (this.entitySnapClock >= snapInterval) {
      this.entitySnapClock = 0;
      if (Math.random() < 0.72) this.playBranchSnap();
    }
  }

  playEntityStep(threat = 0) {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = 0.82 + Math.random() * 0.18;
    filter.type = "lowpass";
    filter.frequency.value = 240 + Math.random() * 160;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.018 + threat * 0.045, now + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    source.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope, this.entityPan);
    source.start(now, Math.random() * 2.2, 0.26);
    source.stop(now + 0.27);
  }

  playEntityAttackTell() {
    if (!this.context || this.context.state !== "running" || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(118, now);
    oscillator.frequency.exponentialRampToValueAtTime(72, now + 0.62);
    filter.type = "lowpass";
    filter.frequency.value = 380;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.065, now + 0.055);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    oscillator.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope, this.entityPan);
    oscillator.start(now);
    oscillator.stop(now + 0.74);
  }

  playEntityAttackImpact() {
    if (!this.context || this.context.state !== "running" || this.muted || !this.noiseBuffer) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = 1.55;
    filter.type = "lowpass";
    filter.frequency.value = 520;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    source.connect(filter);
    filter.connect(envelope);
    this.foley.route(envelope, this.entityPan);
    source.start(now, Math.random() * 1.5, 0.2);
    source.stop(now + 0.21);
  }

  playRadioPlayback() {
    if (!this.context || this.context.state !== "running" || this.muted || !this.noiseBuffer || !this.master) return false;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.playbackRate.value = 0.74;
    filter.type = "bandpass";
    filter.frequency.value = 1180;
    filter.Q.value = 0.72;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.055, now + 0.08);
    envelope.gain.setValueAtTime(0.055, now + 1.45);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.25);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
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
    carrierGain.connect(this.master);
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
    oscillator.frequency.setValueAtTime(landing ? 92 : 145, now);
    oscillator.frequency.exponentialRampToValueAtTime(landing ? 48 : 82, now + (landing ? 0.16 : 0.11));
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(landing ? 0.075 : 0.035, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + (landing ? 0.18 : 0.13));
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + (landing ? 0.19 : 0.14));
  }

  playJump() {
    this.playBodyMotion(false);
  }

  playLanding() {
    this.playBodyMotion(true);
  }

  setEnvironment(environment = "forest") {
    const next = environment === "cave" ? "cave" : environment === "facility" ? "facility" : "forest";
    if (next === this.environment) return;
    this.environment = next;
    if (this.branchTimer !== null) {
      window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
    }
    if (next === "forest" && this.active && !this.muted) this.scheduleBranch();
    if (!this.context || !this.windFilter || !this.windGain) return;
    const now = this.context.currentTime;
    this.windFilter.frequency.setTargetAtTime(next === "cave" ? 220 : next === "facility" ? 310 : 420, now, 0.42);
    this.windGain.gain.setTargetAtTime(next === "cave" ? 0.12 : next === "facility" ? 0.075 : 0.24, now, 0.42);
    this.caveDrone?.frequency.setTargetAtTime(next === "facility" ? (this.facilityPowered ? 52 : 46) : 58, now, 0.55);
    this.caveDroneGain?.gain.setTargetAtTime(next === "cave" ? 0.016
      : next === "facility" ? (this.facilityPowered ? 0.034 : 0.022) : 0.0001, now, 0.55);
  }

  setFacilityPower(powered) {
    this.facilityPowered = Boolean(powered);
    if (this.environment !== "facility" || !this.context || !this.caveDroneGain || !this.caveDrone) return;
    const now = this.context.currentTime;
    this.caveDrone.frequency.setTargetAtTime(this.facilityPowered ? 52 : 46, now, 0.7);
    this.caveDroneGain.gain.setTargetAtTime(this.facilityPowered ? 0.034 : 0.022, now, 0.7);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.context) {
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.08);
    }
    if (this.branchTimer !== null) {
      window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
    }
    if (!this.muted && this.active) this.scheduleBranch();
  }

  async setPaused(paused) {
    if (!this.context) return;
    if (paused) {
      this.active = false;
      if (this.branchTimer !== null) window.clearTimeout(this.branchTimer);
      this.branchTimer = null;
      if (this.context.state === "running") await this.context.suspend();
    } else {
      await this.start();
    }
  }
}
