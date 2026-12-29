const QUEST_STAGES = ["find_notebook", "follow_tracks", "tracks_end", "entity_encounter", "stalking", "caught"];
const ENTITY_STATES = new Set(["dormant", "roaming", "listening", "investigating", "chasing", "attacking", "retreating", "defeated"]);
const WORLD_ID = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const MAX_PICKUPS = 128;
const MAX_DOORS = 64;
const MAX_UNLOCKED_AREAS = 32;
function cloneState(state) {
  return {
    revision: state.revision,
    collectedPickups: [...state.collectedPickups],
    doors: { ...state.doors },
    unlockedAreas: [...state.unlockedAreas],
    mainQuestStage: state.mainQuestStage,
    sideQuestProgress: state.sideQuestProgress,
    entityState: state.entityState,
  };
}
function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && Number.isSafeInteger(snapshot.revision) && snapshot.revision >= 0
    && Array.isArray(snapshot.collectedPickups) && snapshot.collectedPickups.length <= MAX_PICKUPS
    && snapshot.collectedPickups.every((id) => typeof id === "string" && WORLD_ID.test(id))
    && new Set(snapshot.collectedPickups).size === snapshot.collectedPickups.length
    && snapshot.doors && typeof snapshot.doors === "object" && !Array.isArray(snapshot.doors)
    && Object.keys(snapshot.doors).length <= MAX_DOORS
    && Object.entries(snapshot.doors).every(([id, open]) => WORLD_ID.test(id) && typeof open === "boolean")
    && Array.isArray(snapshot.unlockedAreas) && snapshot.unlockedAreas.length <= MAX_UNLOCKED_AREAS
    && snapshot.unlockedAreas.every((id) => typeof id === "string" && WORLD_ID.test(id))
    && new Set(snapshot.unlockedAreas).size === snapshot.unlockedAreas.length
    && QUEST_STAGES.includes(snapshot.mainQuestStage)
    && Number.isInteger(snapshot.sideQuestProgress) && snapshot.sideQuestProgress >= 0 && snapshot.sideQuestProgress <= 3
    && ENTITY_STATES.has(snapshot.entityState);
}
function validChange(kind, targetId, value) {
  if (typeof targetId !== "string" || !WORLD_ID.test(targetId)) return false;
  switch (kind) {
    case "pickup_collected": return value === undefined;
    case "door_state_changed": return typeof value === "boolean";
    case "quest_stage_changed": return value === undefined && QUEST_STAGES.includes(targetId);
    case "quest_progress_changed": return targetId === "side" && Number.isInteger(value) && value >= 1 && value <= 3;
    case "entity_state_changed": return targetId === "forest-entity" && ENTITY_STATES.has(value);
    case "area_unlocked": return value === undefined;
    default: return false;
  }
}
export function createCoopWorldState({ role, localPlayerSlot, initialSnapshot, onChange = () => {} } = {}) {
  if (!["host", "guest"].includes(role) || !["player-1", "player-2"].includes(localPlayerSlot)
    || (role === "host" && localPlayerSlot !== "player-1")
    || (role === "guest" && localPlayerSlot !== "player-2")
    || typeof onChange !== "function") throw new TypeError("Neplatná konfigurácia zdieľaného sveta.");
  let state = initialSnapshot ? cloneState(initialSnapshot) : {
    revision: 0, collectedPickups: [], doors: {}, unlockedAreas: [],
    mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant",
  };
  if (!validSnapshot(state)) throw new TypeError("Neplatný počiatočný stav sveta.");
  let commandCounter = 0;
  const processedCommands = new Set();
  const processedEvents = new Set();
  function remember(set, value) {
    set.add(value);
    while (set.size > 256) set.delete(set.values().next().value);
  }
  function createCommand(kind, targetId, value) {
    if (!validChange(kind, targetId, value)) return null;
    commandCounter += 1;
    return Object.freeze({
      commandId: `${localPlayerSlot}-${commandCounter}`,
      kind, targetId,
      ...(value === undefined ? {} : { value }),
    });
  }
  function applyChange(target, kind, targetId, value) {
    switch (kind) {
      case "pickup_collected":
        if (target.collectedPickups.includes(targetId) || target.collectedPickups.length >= MAX_PICKUPS) return false;
        target.collectedPickups.push(targetId);
        return true;
      case "door_state_changed":
        if (!Object.prototype.hasOwnProperty.call(target.doors, targetId) && Object.keys(target.doors).length >= MAX_DOORS) return false;
        if (target.doors[targetId] === value) return false;
        target.doors[targetId] = value;
        return true;
      case "quest_stage_changed": {
        const current = QUEST_STAGES.indexOf(target.mainQuestStage);
        if (QUEST_STAGES.indexOf(targetId) !== current + 1) return false;
        target.mainQuestStage = targetId;
        return true;
      }
      case "quest_progress_changed":
        if (value !== target.sideQuestProgress + 1) return false;
        target.sideQuestProgress = value;
        return true;
      case "entity_state_changed":
        if (target.entityState === value) return false;
        target.entityState = value;
        return true;
      case "area_unlocked":
        if (target.unlockedAreas.includes(targetId) || target.unlockedAreas.length >= MAX_UNLOCKED_AREAS) return false;
        target.unlockedAreas.push(targetId);
        return true;
      default: return false;
    }
  }
  function commit(command, actorSlot = localPlayerSlot) {
    if (role !== "host") return { ok: false, reason: "host_authority_required" };
    if (!command || typeof command.commandId !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(command.commandId)
      || (actorSlot !== "player-1" && actorSlot !== "player-2")
      || !validChange(command.kind, command.targetId, command.value)) return { ok: false, reason: "invalid_command" };
    if (processedCommands.has(command.commandId)) return { ok: false, reason: "duplicate_command" };
    remember(processedCommands, command.commandId);
    const next = cloneState(state);
    if (!applyChange(next, command.kind, command.targetId, command.value)) return { ok: false, reason: "invalid_transition" };
    next.revision += 1;
    const event = Object.freeze({
      eventId: `${next.revision}-${command.commandId}`,
      revision: next.revision,
      kind: command.kind,
      targetId: command.targetId,
      actorSlot,
      ...(command.value === undefined ? {} : { value: command.value }),
    });
    state = next;
    remember(processedEvents, event.eventId);
    onChange(cloneState(state), event);
    return { ok: true, event, snapshot: cloneState(state) };
  }
  function applyEvent(event) {
    if (!event || typeof event.eventId !== "string" || !Number.isSafeInteger(event.revision)
      || (event.actorSlot !== "player-1" && event.actorSlot !== "player-2")
      || !validChange(event.kind, event.targetId, event.value)) return { ok: false, reason: "invalid_event" };
    if (processedEvents.has(event.eventId) || event.revision <= state.revision) return { ok: false, reason: "duplicate_event" };
    if (event.revision !== state.revision + 1) return { ok: false, reason: "revision_gap", expectedRevision: state.revision + 1 };
    const next = cloneState(state);
    if (!applyChange(next, event.kind, event.targetId, event.value)) return { ok: false, reason: "invalid_transition" };
    next.revision = event.revision;
    state = next;
    remember(processedEvents, event.eventId);
    onChange(cloneState(state), event);
    return { ok: true, snapshot: cloneState(state) };
  }
  function restoreSnapshot(snapshot) {
    if (!validSnapshot(snapshot) || snapshot.revision < state.revision) return false;
    state = cloneState(snapshot);
    processedEvents.clear();
    return true;
  }
  return Object.freeze({
    createCommand,
    commit,
    applyEvent,
    restoreSnapshot,
    getSnapshot: () => cloneState(state),
  });
}
