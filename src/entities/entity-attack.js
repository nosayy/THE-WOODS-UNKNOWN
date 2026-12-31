// Deterministic close-range attack timing. Damage is resolved by the caller only on a valid contact.
const DEFAULTS = Object.freeze({
  windupSeconds: 0.9,
  activeSeconds: 0.18,
  recoverySeconds: 1.05,
  hitRange: 1.85,
  hitHalfAngle: 0.72,
  damage: 35,
});

// Ground-based predator cannot strike between disconnected vertical levels.
export function attackHeightReachable(entityFootY,playerFootY){
  return (entityFootY===undefined&&playerFootY===undefined) ||
    [entityFootY,playerFootY].every(Number.isFinite)&&Math.abs(entityFootY-playerFootY)<=1.25;
}

export function createEntityAttack(options = {}) {
  const config = { ...DEFAULTS, ...options };
  if (!Object.values(config).every(Number.isFinite)
    || config.windupSeconds <= 0
    || config.activeSeconds <= 0
    || config.recoverySeconds <= 0
    || config.hitRange <= 0
    || config.hitHalfAngle <= 0 || config.hitHalfAngle >= Math.PI / 2
    || config.damage <= 0) {
    throw new TypeError("Neplatná konfigurácia útoku entity.");
  }

  let phase = "idle";
  let phaseTime = 0;
  let facingX = 0;
  let facingZ = 1;
  let contactResolved = false;
  let hit = false;

  function start({ entityX, entityZ, targetX, targetZ, facingX: fallbackX = 0, facingZ: fallbackZ = 1 } = {}) {
    if (phase !== "idle"
      || ![entityX, entityZ, targetX, targetZ].every(Number.isFinite)) return false;
    const dx = targetX - entityX;
    const dz = targetZ - entityZ;
    const length = Math.hypot(dx, dz);
    if (length >= 0.001) {
      facingX = dx / length;
      facingZ = dz / length;
    } else {
      // A player can step into the entity or a legacy checkpoint can overlap.
      // Keep the existing facing instead of leaving the AI stuck in attacking/idle.
      const fallbackLength = Math.hypot(fallbackX, fallbackZ);
      if (Number.isFinite(fallbackLength) && fallbackLength >= .001) {
        facingX = fallbackX / fallbackLength;
        facingZ = fallbackZ / fallbackLength;
      } else {
        facingX = 0;
        facingZ = 1;
      }
    }
    phase = "windup";
    phaseTime = 0;
    contactResolved = false;
    hit = false;
    return true;
  }

  function update(delta, {
    entityX,
    entityZ,
    playerX,
    playerZ,
    entityFootY,
    playerFootY,
    lineOfSight = () => true,
  } = {}) {
    if(phase==="idle")return getSnapshot({strikeStarted:false,resolved:false,damage:0});
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    phaseTime += safeDelta;
    let strikeStarted = false;
    let resolved = false;
    let damage = 0;

    if (phase === "windup" && phaseTime + 1e-9 >= config.windupSeconds) {
      phase = "strike";
      phaseTime = Math.max(0,phaseTime-config.windupSeconds);
      strikeStarted = true;
    }

    if (phase === "strike") {
      if (!contactResolved) {
        // Contact happens once at the authored frame. A missing target or
        // blocked pose is a miss, never a delayed hit after the player returns.
        contactResolved = true;
        if ([entityX, entityZ, playerX, playerZ].every(Number.isFinite)
          && typeof lineOfSight === "function") {
          const dx = playerX - entityX;
          const dz = playerZ - entityZ;
          const distance = Math.hypot(dx, dz);
          const facingDot = distance > 0.001
            ? (facingX * dx + facingZ * dz) / distance
            : 1;
          const inArc = facingDot >= Math.cos(config.hitHalfAngle);
          if (distance <= config.hitRange && inArc
            && attackHeightReachable(entityFootY,playerFootY)
            && Boolean(lineOfSight(entityX, entityZ, playerX, playerZ))) {
            hit = true;
            damage = config.damage;
          }
        }
      }

      if (phaseTime + 1e-9 >= config.activeSeconds) {
        phase = "recovery";
        phaseTime = Math.max(0,phaseTime-config.activeSeconds);
      }
    }
    if (phase === "recovery" && phaseTime + 1e-9 >= config.recoverySeconds) {
      phase = "idle";
      phaseTime = 0;
      resolved = true;
    }

    return getSnapshot({ strikeStarted, resolved, damage });
  }

  function getSnapshot(events = {}) {
    return Object.freeze({
      phase,
      phaseTime,
      facingX,
      facingZ,
      hit,
      damage: hit ? config.damage : 0,
      ...events,
    });
  }

  function cancel() {
    phase = "idle";
    phaseTime = 0;
    contactResolved = false;
    hit = false;
  }

  return Object.freeze({ start, update, getSnapshot, cancel });
}
