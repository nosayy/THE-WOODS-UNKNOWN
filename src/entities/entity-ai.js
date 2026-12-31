// Finite-state decision model for the forest entity.
// Perception, navigation, animation and audio are supplied by the composition root.
export const ENTITY_AI_STATES = Object.freeze([
  "dormant",
  "roaming",
  "listening",
  "investigating",
  "chasing",
  "attacking",
  "retreating",
  "defeated",
]);

const VALID_STATES = new Set(ENTITY_AI_STATES);
const LOST_TARGET_DELAY = 2.5;
const INVESTIGATION_TIMEOUT = 4;

const ALERT_LEVELS = Object.freeze({
  dormant: 0,
  roaming: 0.12,
  listening: 0.28,
  investigating: 0.48,
  chasing: 0.82,
  attacking: 1,
  retreating: 0.34,
  defeated: 0,
});

export function createEntityAI({ onTransition = () => {} } = {}) {
  let state = "dormant";
  let stateTime = 0;
  let lostTargetTime = 0;

  function getSnapshot() {
    return Object.freeze({
      state,
      stateTime,
      lostTargetTime,
      alertLevel: ALERT_LEVELS[state],
    });
  }

  function transition(nextState, reason) {
    if (!VALID_STATES.has(nextState) || nextState === state) return false;
    const previousState = state;
    state = nextState;
    stateTime = 0;
    lostTargetTime = 0;
    onTransition(Object.freeze({ previousState, state, reason }));
    return true;
  }

  function update(delta, {
    enabled = false,
    playerSeen = false,
    heardNoise = false,
    hasInvestigationTarget = false,
    playerVisible = false,
    attackRange = false,
    attackResolved = false,
    playerDown = false,
    retreatComplete = false,
    withdraw = false,
    provoked = false,
  } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.25) : 0;
    stateTime += safeDelta;

    if (state === "defeated") return getSnapshot();
    if (playerDown) {
      transition("defeated", "player-down");
      return getSnapshot();
    }

    if (withdraw && state!=="attacking" && state!=="retreating") {
      transition("retreating","pacing-release");
      return getSnapshot();
    }
    if (state === "dormant") {
      if (enabled) transition("roaming", "encounter-enabled");
      return getSnapshot();
    }

    if (state === "roaming") {
      if(playerVisible)transition("chasing","target-visible");
      else if(heardNoise)transition("investigating","noise-heard");
      else if(playerSeen)transition("listening","player-spotted-entity");
      return getSnapshot();
    }

    if (state === "listening") {
      if (playerVisible) transition("chasing", "target-visible");
      else if (heardNoise) transition("investigating", "noise-heard");
      else if(stateTime>=3)transition("roaming","resume-patrol");
      return getSnapshot();
    }

    if (state === "investigating") {
      if (playerVisible) {
        transition("chasing", "target-acquired");
      } else if (heardNoise) {
        stateTime = 0;
      } else if (stateTime >= INVESTIGATION_TIMEOUT && !hasInvestigationTarget) {
        transition("listening", "investigation-expired");
      }
      return getSnapshot();
    }

    if (state === "chasing") {
      if (attackRange) {
        transition("attacking", "attack-range-reached");
      } else if (!playerVisible && !heardNoise) {
        lostTargetTime += safeDelta;
        if (lostTargetTime >= LOST_TARGET_DELAY) {
          transition("investigating", "target-lost");
        }
      } else {
        lostTargetTime = 0;
      }
      return getSnapshot();
    }

    if (state === "attacking") {
      if (attackResolved) transition("retreating", "attack-survived");
      return getSnapshot();
    }

    if(state==="retreating"&&retreatComplete){
      if(playerVisible&&(provoked||playerSeen))transition("chasing","provoked-at-close-range");
      else if(playerVisible)transition("chasing","target-reacquired");
      else if(heardNoise)transition("investigating","noise-heard");
      else transition("roaming","retreat-complete");
    }

    return getSnapshot();
  }

  function validateSnapshot(snapshot) {
    return Boolean(snapshot && VALID_STATES.has(snapshot.state)
      && Number.isFinite(snapshot.stateTime) && snapshot.stateTime >= 0
      && Number.isFinite(snapshot.lostTargetTime) && snapshot.lostTargetTime >= 0);
  }

  function restore(snapshot) {
    if (!validateSnapshot(snapshot)) return false;
    state = snapshot.state;
    stateTime = snapshot.stateTime;
    lostTargetTime = snapshot.lostTargetTime;
    return true;
  }

  return Object.freeze({
    update,
    getSnapshot,
    validateSnapshot,
    restore,
  });
}

// The save format has no authoritative windup/contact or locked target.
// Recover an interrupted attack into the regular quiet window instead of
// inventing a new attack from a stale state. Other valid states are unchanged.
export function safeEntityCheckpointState(snapshot){
  return snapshot?.state==='attacking'?{state:'retreating',stateTime:0,lostTargetTime:0}:snapshot;
}
