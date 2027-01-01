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
  let memoryOrigin = null;
  let observedPlayerId = null;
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

  function remember(x, z, source, entity) {
    if (![x, z, entity.x, entity.z].every(Number.isFinite)) return;
    // Briefly trust a confirmed sighting over an ambiguous sound; after the
    // initial last-known check, real new sounds may redirect the search.
    if (lastKnownPosition && memoryAge < Math.min(1.4,config.sightMemory) && source !== "sight" && lastKnownSource === "sight") return;
    lastKnownPosition = { x, z };
    memoryOrigin = { x: entity.x, z: entity.z };
    lastKnownSource = source;
    memoryAge = 0;
  }

  function update(delta, {
    entity,
    player,
    lineOfSight = () => true,
    visualLineOfSight = lineOfSight,
    hearingSourceAllowed = () => true,
    flashlightOnTarget = false, sensitivity = 1,
  } = {}) {
    const sense=Number.isFinite(sensitivity)?Math.max(.7,Math.min(1.25,sensitivity)):1;
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    elapsed += safeDelta;
    memoryAge += safeDelta;
    updateClock += safeDelta;
    heardNoise = false;
    heardNoiseLoudness = 0;
    heardNoiseKind = null;
    flashlightDetected = false;

    if (!entity || !player
      || ![entity.x, entity.z, entity.facingX, entity.facingZ, player.x, player.z].every(Number.isFinite)
      || typeof lineOfSight !== "function") {
      canSeePlayer = false;
      return getSnapshot();
    }

    const changedTarget=observedPlayerId!==(player.id??null);
    observedPlayerId=player.id??null;
    const fullSample=changedTarget||updateClock>=config.updateInterval;
    // Re-check confirmed sight whenever the player moves behind cover or the host
    // switches targets. Otherwise a cached true result leaks unsensed coordinates.
    // New acquisition and expensive hearing queries remain throttled.
    if(!fullSample&&!canSeePlayer)return getSnapshot();
    if(fullSample)updateClock %= config.updateInterval;

    const dx = player.x - entity.x;
    const dz = player.z - entity.z;
    const distance = Math.hypot(dx, dz);
    const facingLength = Math.hypot(entity.facingX, entity.facingZ);
    const facingDot = facingLength > 0.001 && distance > 0.001
      ? (entity.facingX * dx + entity.facingZ * dz) / (facingLength * distance)
      : 1;
    const visibleThroughWorld = (entity.z>400)===(player.z>400)&&Boolean(visualLineOfSight(entity.x, entity.z, player.x, player.z));
    flashlightDetected = Boolean(flashlightOnTarget)&&visibleThroughWorld&&distance<=config.flashlightSightRange*sense;
    const sightRange = (flashlightDetected ? config.flashlightSightRange : config.sightRange)*stanceProfile(player.crouching===true,player.flashlightOn===true||flashlightDetected).sightMultiplier*sense;
    const sightHalfAngle = flashlightDetected ? config.flashlightSightHalfAngle : config.sightHalfAngle;
    const inSightCone = facingDot >= Math.cos(sightHalfAngle);
    canSeePlayer = distance <= sightRange && visibleThroughWorld
      && (inSightCone || flashlightDetected || distance<=(player.crouching?1.6:2.8));

    if (canSeePlayer) remember(player.x, player.z, "sight", entity);
    if(!fullSample)return getSnapshot();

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
        * (unobstructed ? 1 : config.hearingOcclusionMultiplier)*sense;
      if (noiseDistance > range) continue;
      // Resolve this acoustic sample as a whole. A quieter simultaneous step
      // must not become a fresh stimulus on the next sample.
      noise.heard=true;
      if(lastKnownSource==="impact"&&memoryAge<1.25&&noise.loudness<.48)continue;
      const score = noise.loudness - noiseDistance / Math.max(1, range) * 0.35;
      if (score >= bestScore) {
        bestScore = score;
        bestNoise = noise;
      }
    }

    if (bestNoise && !canSeePlayer) {
      if(lastKnownSource==="sight"&&memoryAge<Math.min(1.4,config.sightMemory))bestNoise=null;
    }
    if(bestNoise&&!canSeePlayer){
      heardNoise = true;
      heardNoiseLoudness = bestNoise.loudness;
      heardNoiseKind = bestNoise.kind;
      remember(bestNoise.x, bestNoise.z, bestNoise.kind, entity);
    }

    const memoryDuration = lastKnownSource === "sight"
      ? Math.min(config.sightMemory, config.forgetAfter)
      : lastKnownSource==="impact"?IMPACT_MEMORY:Math.min(config.soundMemory, config.forgetAfter);
    if (memoryAge > memoryDuration) {
      lastKnownPosition = null;
      memoryOrigin = null;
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
      memoryOrigin: memoryOrigin ? Object.freeze({...memoryOrigin}) : null,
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
    memoryOrigin = null;
    observedPlayerId = null;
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
