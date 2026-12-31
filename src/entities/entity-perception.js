import { stanceProfile } from "../player/stealth.js";
// Lightweight, throttled enemy perception. It receives game-world facts, not scene or DOM objects.
const IMPACT_MEMORY=9;
const DEFAULTS = Object.freeze({
  updateInterval: 0.16,
  sightRange: 18,
  sightHalfAngle: 0.82,
  flashlightSightRange: 26,
  flashlightSightHalfAngle: 1.02,
  hearingBaseRange: 7,
  hearingLoudnessRange: 15,
  hearingOcclusionMultiplier: 0.55,
  soundLifetime: 1.8,
  soundMemory: 4.5,
  sightMemory: 7,
  forgetAfter: 7,
  maxQueuedNoises: 12,
});

export function createEntityPerception(options = {}) {
  const config = { ...DEFAULTS, ...options };
  if (!Object.values(config).every(Number.isFinite)
    || config.updateInterval <= 0
    || config.sightRange <= 0
    || config.sightHalfAngle <= 0 || config.sightHalfAngle >= Math.PI
    || config.flashlightSightRange < config.sightRange
    || config.flashlightSightHalfAngle < config.sightHalfAngle
    || config.hearingBaseRange <= 0
    || config.hearingLoudnessRange < 0
    || config.hearingOcclusionMultiplier <= 0 || config.hearingOcclusionMultiplier > 1
    || config.soundLifetime <= 0 || config.soundMemory <= 0
    || config.sightMemory <= 0 || config.forgetAfter <= 0
    || !Number.isInteger(config.maxQueuedNoises) || config.maxQueuedNoises < 1) {
    throw new TypeError("Neplatná konfigurácia vnímania entity.");
  }

  let elapsed = 0;
  let updateClock = 0;
  let memoryAge = Infinity;
  let lastKnownPosition = null;
  let lastKnownSource = null;
  let canSeePlayer = false;
  let heardNoise = false;
  let heardNoiseLoudness = 0;
  let heardNoiseKind = null;
  let flashlightDetected = false;
  const noises = [];

  function emitNoise({ x, z, loudness = 0.5, kind = "movement" } = {}) {
    if (![x, z, loudness].every(Number.isFinite) || loudness <= 0) return false;
    noises.push({
      x,
      z,
      loudness: Math.min(1.5, loudness),
      kind: String(kind).slice(0, 32),
      time: elapsed,
      heard: false,
    });
    if (noises.length > config.maxQueuedNoises) noises.splice(0, noises.length - config.maxQueuedNoises);
    return true;
  }

  function remember(x, z, source, duration) {
    if (![x, z, duration].every(Number.isFinite)) return;
    const currentMemoryDuration = lastKnownSource === "sight" ? config.sightMemory : lastKnownSource==="impact"?IMPACT_MEMORY:config.soundMemory;
    if (lastKnownPosition && memoryAge < currentMemoryDuration && source !== "sight" && lastKnownSource === "sight") return;
    lastKnownPosition = { x, z };
    lastKnownSource = source;
    memoryAge = 0;
  }

  function update(delta, {
    entity,
    player,
    lineOfSight = () => true,
    visualLineOfSight = lineOfSight,
    hearingSourceAllowed = () => true,
    flashlightOnTarget = false,
  } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    elapsed += safeDelta;
    memoryAge += safeDelta;
    updateClock += safeDelta;
    heardNoise = false;
    heardNoiseLoudness = 0;
    heardNoiseKind = null;
    flashlightDetected = Boolean(flashlightOnTarget);

    if (!entity || !player
      || ![entity.x, entity.z, entity.facingX, entity.facingZ, player.x, player.z].every(Number.isFinite)
      || typeof lineOfSight !== "function") {
      return getSnapshot();
    }

    if (updateClock < config.updateInterval) return getSnapshot();
    updateClock %= config.updateInterval;

    const dx = player.x - entity.x;
    const dz = player.z - entity.z;
    const distance = Math.hypot(dx, dz);
    const facingLength = Math.hypot(entity.facingX, entity.facingZ);
    const facingDot = facingLength > 0.001 && distance > 0.001
      ? (entity.facingX * dx + entity.facingZ * dz) / (facingLength * distance)
      : 1;
    const sightRange = (flashlightDetected ? config.flashlightSightRange : config.sightRange)*stanceProfile(player.crouching===true,player.flashlightOn===true||flashlightDetected).sightMultiplier;
    const sightHalfAngle = flashlightDetected ? config.flashlightSightHalfAngle : config.sightHalfAngle;
    const inSightCone = facingDot >= Math.cos(sightHalfAngle);
    const visibleThroughWorld = (entity.z>400)===(player.z>400)&&Boolean(visualLineOfSight(entity.x, entity.z, player.x, player.z));
    canSeePlayer = distance <= sightRange && visibleThroughWorld
      && (inSightCone || flashlightDetected || distance<=(player.crouching?1.6:2.8));

    if (canSeePlayer) remember(player.x, player.z, "sight", config.sightMemory);

    for (let index = noises.length - 1; index >= 0; index -= 1) {
      if (elapsed - noises[index].time > config.soundLifetime) noises.splice(index, 1);
    }

    let bestNoise = null;
    let bestScore = -Infinity;
    for (const noise of noises) {
      if (noise.heard || (noise.z>400)!==(entity.z>400) || !hearingSourceAllowed(noise.x,noise.z)) continue;
      const noiseDistance = Math.hypot(noise.x - entity.x, noise.z - entity.z);
      const unobstructed = Boolean(lineOfSight(entity.x, entity.z, noise.x, noise.z));
      const range = (config.hearingBaseRange + noise.loudness * config.hearingLoudnessRange)
        * (unobstructed ? 1 : config.hearingOcclusionMultiplier);
      if (noiseDistance > range) continue;
      const score = noise.loudness - noiseDistance / Math.max(1, range) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        bestNoise = noise;
      }
    }

    if (bestNoise && !canSeePlayer) {
      bestNoise.heard = true;
      heardNoise = true;
      heardNoiseLoudness = bestNoise.loudness;
      heardNoiseKind = bestNoise.kind;
      remember(bestNoise.x, bestNoise.z, bestNoise.kind, config.soundMemory);
    }

    const memoryDuration = lastKnownSource === "sight"
      ? Math.min(config.sightMemory, config.forgetAfter)
      : lastKnownSource==="impact"?IMPACT_MEMORY:Math.min(config.soundMemory, config.forgetAfter);
    if (memoryAge > memoryDuration) {
      lastKnownPosition = null;
      lastKnownSource = null;
      memoryAge = Infinity;
    }
    return getSnapshot();
  }

  function getSnapshot() {
    return Object.freeze({
      canSeePlayer,
      heardNoise,
      heardNoiseLoudness,
      heardNoiseKind,
      flashlightDetected,
      lastKnownPosition: lastKnownPosition ? Object.freeze({ ...lastKnownPosition }) : null,
      lastKnownSource,
      memoryAge: Number.isFinite(memoryAge) ? memoryAge : null,
      queuedNoises: noises.length,
    });
  }

  function reset() {
    elapsed = 0;
    updateClock = 0;
    memoryAge = Infinity;
    lastKnownPosition = null;
    lastKnownSource = null;
    canSeePlayer = false;
    heardNoise = false;
    heardNoiseLoudness = 0;
    heardNoiseKind = null;
    flashlightDetected = false;
    noises.length = 0;
  }

  return Object.freeze({ emitNoise, update, getSnapshot, reset });
}
