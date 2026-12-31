// Data-driven evidence archive and optional-objective state.
// World placement, UI and authoritative CO-OP transport are composed by main.js.
const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const MAX_EVIDENCE = 128;
const MAX_OBJECTIVES = 32;

function validDefinitions(evidenceDefinitions, objectiveDefinitions) {
  if (!evidenceDefinitions || typeof evidenceDefinitions !== "object" || Array.isArray(evidenceDefinitions)
    || !objectiveDefinitions || typeof objectiveDefinitions !== "object" || Array.isArray(objectiveDefinitions)) return false;
  const evidenceIds = Object.keys(evidenceDefinitions);
  const objectiveIds = Object.keys(objectiveDefinitions);
  if (evidenceIds.length > MAX_EVIDENCE || objectiveIds.length > MAX_OBJECTIVES) return false;
  if (!evidenceIds.every((id) => SAFE_ID.test(id))) return false;
  return objectiveIds.every((id) => {
    const definition = objectiveDefinitions[id];
    return SAFE_ID.test(id) && definition && Number.isInteger(definition.target)
      && definition.target > 0 && definition.target <= 1000
      && typeof definition.rewardId === "string" && SAFE_ID.test(definition.rewardId);
  });
}

function cloneSnapshot(state) {
  return {
    discoveredEvidence: [...state.discoveredEvidence],
    objectives: Object.fromEntries(Object.entries(state.objectives).map(([id, value]) => [id, { ...value }])),
  };
}

export function createEvidenceArchive({
  evidenceDefinitions = {},
  objectiveDefinitions = {},
  onChange = () => {},
} = {}) {
  if (!validDefinitions(evidenceDefinitions, objectiveDefinitions) || typeof onChange !== "function") {
    throw new TypeError("Neplatná konfigurácia archívu dôkazov.");
  }

  let state = {
    discoveredEvidence: [],
    objectives: Object.fromEntries(Object.entries(objectiveDefinitions).map(([id, definition]) => [id, {
      progress: 0,
      status: "active",
      rewardId: definition.rewardId,
      rewardClaimed: false,
    }])),
  };

  function snapshot() {
    return cloneSnapshot(state);
  }

  function notify() {
    onChange(snapshot());
  }

  function recordEvidence(evidenceId) {
    if (!Object.prototype.hasOwnProperty.call(evidenceDefinitions, evidenceId)
      || state.discoveredEvidence.includes(evidenceId)
      || state.discoveredEvidence.length >= MAX_EVIDENCE) return false;
    state.discoveredEvidence.push(evidenceId);
    notify();
    return true;
  }

  function addObjectiveProgress(objectiveId, amount = 1) {
    const definition = objectiveDefinitions[objectiveId];
    const current = state.objectives[objectiveId];
    if (!definition || !current || current.status !== "active"
      || !Number.isInteger(amount) || amount <= 0) return false;
    current.progress = Math.min(definition.target, current.progress + amount);
    if (current.progress >= definition.target) current.status = "completed";
    notify();
    return true;
  }

  function claimReward(objectiveId) {
    const current = state.objectives[objectiveId];
    if (!current || current.status !== "completed" || current.rewardClaimed) return null;
    current.rewardClaimed = true;
    notify();
    return current.rewardId;
  }

  function validateSnapshot(savedSnapshot) {
    if (!savedSnapshot || typeof savedSnapshot !== "object" || Array.isArray(savedSnapshot)
      || !Array.isArray(savedSnapshot.discoveredEvidence)
      || savedSnapshot.discoveredEvidence.length > MAX_EVIDENCE
      || !savedSnapshot.discoveredEvidence.every((id) => Object.prototype.hasOwnProperty.call(evidenceDefinitions, id))
      || new Set(savedSnapshot.discoveredEvidence).size !== savedSnapshot.discoveredEvidence.length
      || !savedSnapshot.objectives || typeof savedSnapshot.objectives !== "object"
      || Array.isArray(savedSnapshot.objectives)
      || Object.keys(savedSnapshot.objectives).length !== Object.keys(objectiveDefinitions).length) return false;

    for (const [id, definition] of Object.entries(objectiveDefinitions)) {
      const saved = savedSnapshot.objectives[id];
      if (!saved || !Number.isInteger(saved.progress) || saved.progress < 0 || saved.progress > definition.target
        || !["active", "completed"].includes(saved.status)
        || saved.status !== (saved.progress >= definition.target ? "completed" : "active")
        || saved.rewardId !== definition.rewardId || typeof saved.rewardClaimed !== "boolean"
        || (saved.rewardClaimed && saved.status !== "completed")) return false;
    }
    return true;
  }

  function reset() {
    state = {
      discoveredEvidence: [],
      objectives: Object.fromEntries(Object.entries(objectiveDefinitions).map(([id, definition]) => [id, {
        progress: 0,
        status: "active",
        rewardId: definition.rewardId,
        rewardClaimed: false,
      }])),
    };
    notify();
    return snapshot();
  }

  function restore(savedSnapshot) {
    if (!validateSnapshot(savedSnapshot)) return false;
    state = {
      discoveredEvidence: [...savedSnapshot.discoveredEvidence],
      objectives: Object.fromEntries(Object.entries(objectiveDefinitions).map(([id, definition]) => {
        const saved = savedSnapshot.objectives[id];
        return [id, {
          progress: saved.progress,
          status: saved.status,
          rewardId: definition.rewardId,
          rewardClaimed: saved.rewardClaimed,
        }];
      })),
    };
    notify();
    return true;
  }

  return Object.freeze({
    recordEvidence,
    addObjectiveProgress,
    claimReward,
    getSnapshot: snapshot,
    validateSnapshot,
    reset,
    restore,
  });
}
