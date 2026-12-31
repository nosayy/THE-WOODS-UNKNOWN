export const COOP_PUZZLE_CONFIG = Object.freeze({
  puzzleId: "forest-gate-01",
  holdDurationMs: 1_500,
  maxInteractionDistance: 2.2,
});
// Separate paired breaker; independent state and timings from the forest gate.
export const COOP_RELAY_CONFIG=Object.freeze({
  puzzleId:"lumen-relay-02",
  holdDurationMs:2_400,
  maxInteractionDistance:1.75,
});
export const COOP_PUZZLE_IDS=Object.freeze([COOP_PUZZLE_CONFIG.puzzleId,COOP_RELAY_CONFIG.puzzleId]);
const SLOTS = Object.freeze(["player-1", "player-2"]);
const validSlot = (slot) => SLOTS.includes(slot);

function validSnapshot(value,config) {
  return value && typeof value === "object" && !Array.isArray(value)
    && value.puzzleId === config.puzzleId
    && Number.isSafeInteger(value.revision) && value.revision >= 0
    && Array.isArray(value.activeSlots) && value.activeSlots.length <= 2
    && value.activeSlots.every(validSlot) && new Set(value.activeSlots).size === value.activeSlots.length
    && (value.chargingSince === null || Number.isFinite(value.chargingSince) && value.chargingSince >= 0)
    && typeof value.solved === "boolean"
    && (value.solvedAt === null || Number.isFinite(value.solvedAt) && value.solvedAt >= 0)
    && (!value.solved || value.activeSlots.length === 2 && value.solvedAt !== null);
}

// Host-authoritative paired pressure plates. The caller supplies proximity
// from the latest validated player snapshots; guests only submit intent.
export function createCoopPuzzleSystem({ role = "host",config=COOP_PUZZLE_CONFIG, now = () => Date.now(), onChange = () => {} } = {}) {
  if(![COOP_PUZZLE_CONFIG,COOP_RELAY_CONFIG].includes(config))throw TypeError("Invalid cooperative mechanism");
  let state = {
    puzzleId: config.puzzleId,
    revision: 0,
    activeSlots: [],
    chargingSince: null,
    solved: false,
    solvedAt: null,
  };
  const processedCommands = new Set();

  function snapshot() {
    return Object.freeze({ ...state, activeSlots: [...state.activeSlots] });
  }
  function publish() {
    state = { ...state, revision: state.revision + 1 };
    onChange(snapshot());
  }
  function activate(slot, { inRange = false, nowMs = now(), commandId } = {}) {
    if (role !== "host") return { ok: false, reason: "host_authority_required" };
    if (!validSlot(slot) || typeof commandId !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(commandId)
      || !Number.isFinite(nowMs) || nowMs < 0) return { ok: false, reason: "invalid_request" };
    if (processedCommands.has(commandId)) return { ok: false, reason: "duplicate_command" };
    if (state.solved) return { ok: false, reason: "already_solved" };
    if (!inRange) return { ok: false, reason: "out_of_range" };
    processedCommands.add(commandId);
    while (processedCommands.size > 128) processedCommands.delete(processedCommands.values().next().value);
    if (state.activeSlots.includes(slot)) return { ok: false, reason: "already_active" };
    state = { ...state, activeSlots: [...state.activeSlots, slot].sort() };
    if (state.activeSlots.length === 2) state.chargingSince = nowMs;
    publish();
    return { ok: true, snapshot: snapshot() };
  }
  function deactivate(slot, { nowMs = now() } = {}) {
    if (role !== "host") return { ok: false, reason: "host_authority_required" };
    if (!validSlot(slot) || !Number.isFinite(nowMs) || nowMs < 0) return { ok: false, reason: "invalid_request" };
    if (state.solved || !state.activeSlots.includes(slot)) return { ok: false, reason: "not_active" };
    state = { ...state, activeSlots: state.activeSlots.filter((item) => item !== slot), chargingSince: null };
    publish();
    return { ok: true, snapshot: snapshot() };
  }
  function update(nowMs = now()) {
    if (role !== "host") return { ok: false, reason: "host_authority_required", ...snapshot() };
    if (!Number.isFinite(nowMs) || nowMs < 0) return { ok: false, reason: "invalid_time", ...snapshot() };
    if (!state.solved && state.activeSlots.length === 2 && state.chargingSince !== null
      && nowMs - state.chargingSince >= config.holdDurationMs) {
      state = { ...state, solved: true, solvedAt: nowMs };
      publish();
      return { ok: true, solved: true, ...snapshot() };
    }
    return { ok: true, solved: state.solved, ...snapshot() };
  }
  function disconnect(slot) {
    if (role !== "host" || !validSlot(slot) || state.solved || !state.activeSlots.includes(slot)) return false;
    state = { ...state, activeSlots: state.activeSlots.filter((item) => item !== slot), chargingSince: null };
    publish();
    return true;
  }
  function restore(value) {
    if (role !== "host" || !validSnapshot(value,config) || value.revision < state.revision) return false;
    state = { ...value, activeSlots: [...value.activeSlots] };
    onChange(snapshot());
    return true;
  }
  function applySnapshot(value) {
    if (role !== "guest" || !validSnapshot(value,config) || value.revision < state.revision) return false;
    state = { ...value, activeSlots: [...value.activeSlots] };
    onChange(snapshot());
    return true;
  }
  return Object.freeze({ snapshot, activate, deactivate, update, disconnect, restore, applySnapshot });
}
