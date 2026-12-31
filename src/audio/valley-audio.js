import {effectBoost} from "./audio-mix.js";
// Short, non-musical foley. All times are on the AudioContext clock so pause
// suspends reflections and tails together with the original sound.
export function relativePan(dx, dz, forwardX, forwardZ) {
  const size = Math.hypot(dx, dz) * Math.hypot(forwardX, forwardZ);
  return size < 0.001 ? 0 : Math.max(-1, Math.min(1, (dz * forwardX - dx * forwardZ) / size));
}

export function createValleyAudio(ctx, master, noise, {threatBus=master,ambienceBus=master}={}) {
  // Reflections use the same category as the dry sound. A shared world send
  // used to leak ambience into the effects bus when ambience was muted.
  function reflection(destination){
    const wet=ctx.createGain(),send=ctx.createGain();wet.gain.value=.0001;wet.connect(destination);
    for(const [seconds,pan,hz,gain] of [[.084,-.58,2700,.34],[.163,.7,1550,.23],[.296,-.2,820,.14]]){
      const delay=ctx.createDelay(.4),filter=ctx.createBiquadFilter(),level=ctx.createGain(),ear=ctx.createStereoPanner();
      delay.delayTime.value=seconds;filter.frequency.value=hz;level.gain.value=gain;ear.pan.value=pan;
      send.connect(delay).connect(filter).connect(level).connect(ear).connect(wet);
    }
    return {wet,send};
  }
  const worldReflection=reflection(master),ambientReflection=ambienceBus===master?worldReflection:reflection(ambienceBus);
  const reflections=[...new Set([worldReflection,ambientReflection])];
  let zone = "",
    next = 0,
    pulse = 0;
  function route(node, pan = 0, destination=master, occluded=false) {
    const ear = ctx.createStereoPanner();
    ear.pan.value = pan;
    if(occluded){const low=ctx.createBiquadFilter();low.type="lowpass";low.frequency.value=1450;node.connect(low).connect(ear).connect(destination);}
    else node.connect(ear).connect(destination);
    ear.connect((destination===ambienceBus?ambientReflection:worldReflection).send);
  }
  function effect(kind, pan = 0, volume = 1, occluded=false, destinationOverride=null) {
    const destination=destinationOverride??(kind.startsWith("entity-")?threatBus:["drip","cable","breath","pulse","wood-creak"].includes(kind)?ambienceBus:master);
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;
    function layer(start, duration, attack, peak, from, to, q = 0) {
      const t = now + start,
        gain = ctx.createGain();
      const source = q ? ctx.createBufferSource() : ctx.createOscillator();
      const filter = q ? ctx.createBiquadFilter() : null;
      if (q) {
        source.buffer = noise;
        source.loop = true;
        source.playbackRate.value = jitter;
        filter.type = "bandpass";
        filter.Q.value = q;
        source.connect(filter).connect(gain);
      } else {
        source.type = "sine";
        source.connect(gain);
      }
      const freq = (filter ?? source).frequency;
      freq.setValueAtTime(from * jitter, t);
      freq.exponentialRampToValueAtTime(to * jitter, t + duration);
      gain.gain.setValueAtTime(0.00001, t);
      gain.gain.linearRampToValueAtTime(peak * volume * effectBoost(kind), t + attack);
      gain.gain.exponentialRampToValueAtTime(0.00001, t + duration);
      route(gain, pan,destination,occluded);
      if (q) source.start(t, Math.random() * 1.8);
      else source.start(t);
      // Keep the source alive at its inaudible envelope floor while the
      // longest 296ms reflection drains (some Chromium audio graphs otherwise
      // prune the DelayNode branch when the short source stops).
      source.stop(t + duration + .34);
    }
    switch (kind) {
      case "paper":
        layer(0,.27,.012,.16,2800,1100,.75);layer(.16,.18,.012,.10,1800,780,1.1);break;
      case "keys":
        for(const lag of [0,.055,.14])layer(lag,.16,.005,.12,2800-lag*1500,900,2.4);break;
      case "switch":
        layer(0,.065,.003,.20,1900,370,1.8);layer(.012,.08,.003,.045,230,110);break;
      case "rustle":
        layer(0,.36,.025,.13,1150,600,.8);layer(.13,.21,.012,.10,2400,780,1.2);break;
      case "bandage":
        layer(0,.42,.015,.14,2200,980,.85);layer(.45,.31,.025,.12,1450,650,.9);break;

      case "entity-growl":
        // Unpitched rasp and irregular throat resonance; no repeated musical motif.
        layer(0,1.08,.14,.17,530,210,1.4);
        layer(.1,.82,.16,.12,1150,480,2.1);
        layer(.16,.66,.08,.08,186,123);
        layer(.62,.44,.07,.07,870,410,3);
        break;
      case "entity-warning":
        layer(0,.66,.055,.23,590,260,1.1);
        layer(.025,.7,.07,.12,245,135);
        layer(.09,.47,.045,.18,1480,610,2.2);
        break;
      case "entity-impact":
        layer(0,.18,.006,.23,970,310,1.1);
        layer(.008,.20,.004,.16,220,72);
        layer(.023,.16,.008,.18,2350,710,2.6);
        break;
      case "story-knock":
        // Three irregular knocks on a closed wooden door.
        for (const lag of [0,.28,.91]) {
          layer(lag,.18,.005,.12,145,67);
          layer(lag+.008,.16,.005,.22,720,330,3);
        }
        break;
      case "story-steps":
        // Slow approaching footsteps; their reflections are handled by the cave send.
        for (const [lag,volume] of [[0,.55],[.62,.75],[1.33,1]]) {
          layer(lag,.19,.008,.085*volume,110,52);
          layer(lag+.02,.25,.016,.18*volume,610,270,1.3);
        }
        break;
      case "story-relay":
        layer(0,.15,.006,.15,1750,280,2);
        layer(.12,1.26,.11,.08,132,48,1);
        layer(1.43,.2,.008,.19,2200,320,2);
        break;
      case "story-static":
        // Short radio squelch, not an intelligible voice or a new message.
        layer(0,.23,.015,.15,2300,850,1.2);
        layer(.32,1.13,.09,.13,1150,1950,2);
        layer(1.55,.29,.02,.1,2200,430,2);
        break;
      case "crt-static":
        // Electrical relay snap followed by a short noisy interference bed.
        // No tonal tune, speech or new story transmission.
        layer(0,.14,.006,.15,860,280,2.5);
        layer(.12,.95,.15,.11,2700,1550,.8);
        layer(.84,1.03,.045,.08,1730,2400,1.35);
        layer(1.71,.19,.015,.08,1400,320,2.2);
        break;
      case "case-latch":
        layer(0,.12,.012,.085,750,390,3);
        layer(.10,.075,.003,.15,1650,420,2.1);
        break;
      case "stone-impact":
        layer(0,.085,.003,.19,210,85);
        layer(.005,.15,.003,.25,2200,520,2.4);
        layer(.08,.09,.005,.075,1300,360,1.8);
        break;
      case "drip":
        layer(0, 0.14, 0.003, 0.026, 920, 1840);
        layer(0.014, 0.22, 0.006, 0.12, 2400, 600, 1.3);
        layer(0.23, 0.21, 0.005, 0.009, 1240, 1850);
        break;
      case "hinge":
        layer(0, 0.22, 0.01, 0.17, 530, 155, 0.9);
        for (let i = 0; i < 7; i++) layer(0.07 + i * 0.077, 0.25, 0.02, 0.14, 720 - i * 52, 380 - i * 31, 9);
        layer(0.78, 0.32, 0.009, 0.054, 123, 42);
        break;
      case "timber":
        layer(0, 0.24, 0.006, 0.034, 133, 67);
        layer(0.024, 0.43, 0.018, 0.11, 630, 290, 5);
        break;
      case "gate":
        layer(0, 1.35, 0.17, 0.35, 96, 238, 0.64);
        layer(0.15, 1.1, 0.12, 0.19, 1730, 490, 7);
        layer(0.8, 0.57, 0.012, 0.075, 109, 33);
        layer(0.81, 0.43, 0.01, 0.21, 1300, 160, 0.8);
        break;
      case "relay":
        for (const lag of [0, 0.086, 0.36]) layer(lag, 0.13, 0.004, 0.22, 2100, 230, 1.5);
        layer(0.4, 0.91, 0.06, 0.035, 41, 92);
        break;
      case "cable":
        layer(0, 2.4, 0.51, 0.22, 360, 760, 4);
        layer(0.12, 1.44, 0.27, 0.013, 237, 204);
        layer(0.42, 1.73, 0.26, 0.008, 241, 199);
        break;
      case "breath":
        layer(0, 1.1, 0.34, 0.15, 300, 950, 1.25);
        layer(1.03, 1.55, 0.23, 0.16, 980, 240, 1.5);
        break;
      case "pulse":
        layer(0, 0.28, 0.018, 0.039, 156, 82);
        layer(0.17, 0.21, 0.014, 0.026, 139, 78);
        break;
      case "ladder":
        for (const lag of [0, 0.19, 0.41]) {
          layer(lag, 0.26, 0.012, 0.17, 770, 350, 2);
          layer(lag, 0.34, 0.006, 0.018, 366, 321);
        }
        break;
    }
  }
  function update(area, threat, pan, powered) {
    const now = ctx.currentTime;
    if (area !== zone) {
      zone = area;
      next = now + 1.6 + Math.random() * 2;
      for(const {wet} of reflections)wet.gain.setTargetAtTime(
        area === "cave" ? 0.95 : area === "facility" ? 0.57 : area === "cabin" ? 0.18 : 0.0001,
        now,.18);
    }
    if (threat > 0.41 && now >= pulse) {
      effect("pulse", 0, threat);
      pulse = now + 1.15 - 0.62 * threat;
    }
    if (now < next) return;
    const side = (Math.random() > 0.5 ? 1 : -1) * (0.33 + Math.random() * 0.5);
    next = now + 6 + Math.random() * 10;
    if (area === "cave") {
      effect("drip", side);
      next = now + 2.6 + Math.random() * 5;
    } else if (area === "facility") effect(powered ? "relay" : "gate", side, 0.29,false,ambienceBus);
    else if (area === "cabin" && threat<.2) effect("timber", side, 0.23,false,ambienceBus);
    else if (area === "tower") effect("cable", side);
    else if (threat > 0.28) effect("breath", pan, threat);
    else if (area === "darkwood") effect("timber", side, 0.64,false,ambienceBus);
  }
  return { route, effect, update };
}
