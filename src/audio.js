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
  }

  scheduleBranch() {
    if (!this.active || this.muted || !this.context || this.context.state !== "running") return;
    const delay = 16000 + Math.random() * 26000;
    this.branchTimer = window.setTimeout(() => {
      this.playBranchSnap();
      this.scheduleBranch();
    }, delay);
  }

  playBranchSnap() {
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
