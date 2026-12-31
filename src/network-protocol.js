import { validStoneSnapshot, validStoneFlight } from "./distraction.js";
import { validSupportPayload } from "./coop-support.js";
import { COOP_PUZZLE_IDS } from "./coop-puzzle-system.js";
import { validEntityPresentation } from "./entity-snapshot-buffer.js";
// Versioned, size-limited message contract shared by both co-op clients.
export const NETWORK_PROTOCOL_VERSION = 7;
export const NETWORK_MESSAGE_TYPES = Object.freeze([
  "hello",
  "hello_ack",
  "heartbeat",
  "heartbeat_ack",
  "leave",
  "player_snapshot",
  "player_damage",
  "revive_request",
  "revive_state",
  "entity_snapshot",
  "world_command",
  "world_event",
  "world_snapshot",
  "puzzle_request",
  "puzzle_state",
  "distraction_request",
  "distraction_state",
  "supply_request",
  "supply_prepare",
  "supply_ready",
  "supply_result",
  "supply_ack",
  "radio_request",
  "radio_event",
]);
export const NETWORK_LIMITS = Object.freeze({
  maxSessionIdLength: 64,
  maxPeerIdLength: 128,
  maxReasonLength: 120,
  maxMessageChars: 4096,
  maxWorldCoordinate: 10_000,
  maxPlayerSpeed: 20,
  maxWorldItems: 128,
  maxWorldDoors: 64,
  maxUnlockedAreas: 32,
});

const IDENTIFIER = /^[A-Za-z0-9_-]{8,128}$/;
const WORLD_EVENT_KINDS = ["pickup_collected", "door_state_changed", "quest_stage_changed", "quest_progress_changed", "entity_state_changed", "area_unlocked"];
const QUEST_STAGE_IDS = ["find_notebook", "follow_tracks", "tracks_end", "entity_encounter", "stalking", "caught"];
const ENTITY_STATES = ["dormant", "roaming", "listening", "investigating", "chasing", "attacking", "retreating", "defeated"];
const WORLD_ID = /^[a-z0-9][a-z0-9_-]{0,47}$/;
function validWorldChange(value, kind, targetId) {
  if (!WORLD_EVENT_KINDS.includes(kind) || typeof targetId !== "string" || !WORLD_ID.test(targetId)) return false;
  switch (kind) {
    case "pickup_collected": return value === undefined;
    case "door_state_changed": return typeof value === "boolean";
    case "quest_stage_changed": return value === undefined && QUEST_STAGE_IDS.includes(targetId);
    case "quest_progress_changed": return targetId === "side" && Number.isInteger(value) && value >= 1 && value <= 3;
    case "entity_state_changed": return targetId === "forest-entity" && ENTITY_STATES.includes(value);
    case "area_unlocked": return value === undefined;
    default: return false;
  }
}
function validWorldSnapshot(snapshot) {
  if (!isRecord(snapshot) || !hasOnlyKeys(snapshot, ["revision", "collectedPickups", "doors", "unlockedAreas", "mainQuestStage", "sideQuestProgress", "entityState"])) return false;
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0
    || !Array.isArray(snapshot.collectedPickups) || snapshot.collectedPickups.length > NETWORK_LIMITS.maxWorldItems
    || !snapshot.collectedPickups.every((id) => typeof id === "string" && WORLD_ID.test(id))
    || new Set(snapshot.collectedPickups).size !== snapshot.collectedPickups.length
    || !isRecord(snapshot.doors) || Object.keys(snapshot.doors).length > NETWORK_LIMITS.maxWorldDoors
    || !Object.entries(snapshot.doors).every(([id, open]) => WORLD_ID.test(id) && typeof open === "boolean")
    || !Array.isArray(snapshot.unlockedAreas) || snapshot.unlockedAreas.length > NETWORK_LIMITS.maxUnlockedAreas
    || !snapshot.unlockedAreas.every((id) => typeof id === "string" && WORLD_ID.test(id))
    || new Set(snapshot.unlockedAreas).size !== snapshot.unlockedAreas.length
    || !QUEST_STAGE_IDS.includes(snapshot.mainQuestStage)
    || !Number.isInteger(snapshot.sideQuestProgress) || snapshot.sideQuestProgress < 0 || snapshot.sideQuestProgress > 3
    || !ENTITY_STATES.includes(snapshot.entityState)) return false;
  return true;
}

const isRecord = (value) => value !== null
  && typeof value === "object"
  && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

function hasOnlyKeys(value, allowed) {
  return isRecord(value) && Object.keys(value).every((key) => allowed.includes(key));
}

function validatePayload(type, payload) {
  if (!isRecord(payload)) return false;
  switch (type) {
    case "hello":
      return hasOnlyKeys(payload, ["role", "displayName", "playerSlot"])
        && (payload.role === "host" || payload.role === "guest")
        && (payload.displayName === undefined
          || (typeof payload.displayName === "string" && payload.displayName.length <= 24))
        && (payload.playerSlot === "player-1" || payload.playerSlot === "player-2");
    case "hello_ack":
      return hasOnlyKeys(payload, ["accepted", "reason"])
        && typeof payload.accepted === "boolean"
        && (payload.reason === undefined
          || (typeof payload.reason === "string" && payload.reason.length <= NETWORK_LIMITS.maxReasonLength));
    case "heartbeat":
    case "heartbeat_ack":
      return hasOnlyKeys(payload, ["nonce"])
        && Number.isSafeInteger(payload.nonce)
        && payload.nonce >= 0;
    case "leave":
      return hasOnlyKeys(payload, ["reason"])
        && (payload.reason === undefined
          || (typeof payload.reason === "string" && payload.reason.length <= NETWORK_LIMITS.maxReasonLength));
    case "player_damage":
      return hasOnlyKeys(payload, ["eventId", "targetSlot", "amount", "currentHealth"])
        && typeof payload.eventId === "string" && /^entity-hit-[0-9]{1,12}$/.test(payload.eventId)
        && payload.targetSlot === "player-2"
        && Number.isFinite(payload.amount) && payload.amount > 0 && payload.amount <= 100
        && Number.isFinite(payload.currentHealth) && payload.currentHealth >= 0 && payload.currentHealth <= 100
        && payload.currentHealth <= 100 - payload.amount;
    case "revive_request":
      return hasOnlyKeys(payload, ["action", "targetSlot"])
        && ["begin", "cancel"].includes(payload.action)
        && ["player-1", "player-2"].includes(payload.targetSlot);
    case "revive_state":
      return hasOnlyKeys(payload, ["players", "revive"])
        && Array.isArray(payload.players) && payload.players.length === 2
        && payload.players.every((player, index) => {
          const slot = index === 0 ? "player-1" : "player-2";
          return isRecord(player) && hasOnlyKeys(player, ["slot", "health", "status", "downedAt", "bleedoutAt"])
            && player.slot === slot && Number.isFinite(player.health) && player.health >= 0 && player.health <= 100
            && ["active", "downed", "dead"].includes(player.status)
            && (player.status === "active" ? player.health > 0 && player.downedAt === null && player.bleedoutAt === null
              : player.health === 0 && (player.status === "dead" ? player.downedAt === null && player.bleedoutAt === null
                : Number.isFinite(player.downedAt) && Number.isFinite(player.bleedoutAt) && player.bleedoutAt > player.downedAt));
        })
        && (payload.revive === null || (isRecord(payload.revive)
          && hasOnlyKeys(payload.revive, ["reviverSlot", "targetSlot", "startedAt", "completesAt"])
          && ["player-1", "player-2"].includes(payload.revive.reviverSlot)
          && ["player-1", "player-2"].includes(payload.revive.targetSlot)
          && payload.revive.reviverSlot !== payload.revive.targetSlot
          && Number.isFinite(payload.revive.startedAt) && Number.isFinite(payload.revive.completesAt)
          && payload.revive.completesAt > payload.revive.startedAt));
    case "world_command":
      return hasOnlyKeys(payload, ["commandId", "kind", "targetId", "value"])
        && typeof payload.commandId === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(payload.commandId)
        && validWorldChange(payload.value, payload.kind, payload.targetId);
    case "world_event":
      return hasOnlyKeys(payload, ["eventId", "revision", "kind", "targetId", "actorSlot", "value"])
        && typeof payload.eventId === "string" && /^[A-Za-z0-9_-]{1,96}$/.test(payload.eventId)
        && Number.isSafeInteger(payload.revision) && payload.revision > 0
        && (payload.actorSlot === "player-1" || payload.actorSlot === "player-2")
        && validWorldChange(payload.value, payload.kind, payload.targetId);
    case "world_snapshot":
      return validWorldSnapshot(payload);
    case "puzzle_request":
      return hasOnlyKeys(payload, ["action", "puzzleId", "commandId"])
        && ["activate", "deactivate"].includes(payload.action)
        && COOP_PUZZLE_IDS.includes(payload.puzzleId)
        && typeof payload.commandId === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(payload.commandId);
    case "puzzle_state":
      return hasOnlyKeys(payload, ["puzzleId", "revision", "activeSlots", "chargingSince", "solved", "solvedAt"])
        && COOP_PUZZLE_IDS.includes(payload.puzzleId)
        && Number.isSafeInteger(payload.revision) && payload.revision >= 0
        && Array.isArray(payload.activeSlots) && payload.activeSlots.length <= 2
        && payload.activeSlots.every((slot) => slot === "player-1" || slot === "player-2")
        && new Set(payload.activeSlots).size === payload.activeSlots.length
        && (payload.chargingSince === null || Number.isFinite(payload.chargingSince) && payload.chargingSince >= 0)
        && typeof payload.solved === "boolean"
        && (payload.solvedAt === null || Number.isFinite(payload.solvedAt) && payload.solvedAt >= 0)
        && (!payload.solved || payload.activeSlots.length === 2 && payload.solvedAt !== null);
    case "distraction_request":
      return hasOnlyKeys(payload,["requestId"])
        && typeof payload.requestId==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(payload.requestId);
    case "distraction_state":
      return hasOnlyKeys(payload,["state","flight","requestId","reason"])
        && hasOnlyKeys(payload.state,["revision","remaining"])&&validStoneSnapshot(payload.state)
        && (payload.requestId===null||typeof payload.requestId==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(payload.requestId))
        && (payload.reason===null||["blocked","empty","cooldown","duplicate","unavailable","invalid"].includes(payload.reason))
        && (payload.flight===null||(hasOnlyKeys(payload.flight,["slot","from","to","duration"])
          && ["player-1","player-2"].includes(payload.flight.slot)&&validStoneFlight(payload.flight)));
    case "supply_request":
    case "supply_prepare":
    case "supply_ready":
    case "supply_result":
    case "supply_ack":
    case "radio_request":
    case "radio_event": return validSupportPayload(type,payload);
    case "entity_snapshot":
      return hasOnlyKeys(payload, ["tick", "position", "rotation", "visible", "state", "alertLevel", "phase", "visualPhase", "attackClip", "attackTime", "voiceCue", "voiceCueSeq"])
        && Number.isSafeInteger(payload.tick) && payload.tick >= 0
        && Array.isArray(payload.position) && payload.position.length === 3
        && payload.position.every((value) => Number.isFinite(value) && Math.abs(value) <= NETWORK_LIMITS.maxWorldCoordinate)
        && Array.isArray(payload.rotation) && payload.rotation.length === 1
        && Number.isFinite(payload.rotation[0]) && Math.abs(payload.rotation[0]) <= Math.PI
        && typeof payload.visible === "boolean"
        && ENTITY_STATES.includes(payload.state)
        && Number.isFinite(payload.alertLevel) && payload.alertLevel >= 0 && payload.alertLevel <= 1
        && ["hidden", "watching", "stalking", "attacking"].includes(payload.phase)
        && validEntityPresentation(payload);
    case "player_snapshot":
      return hasOnlyKeys(payload, ["tick", "position", "rotation", "velocity", "grounded", "moving", "sprinting", "crouching", "flashlightOn"])
        && Number.isSafeInteger(payload.tick) && payload.tick >= 0
        && Array.isArray(payload.position) && payload.position.length === 3
        && payload.position.every((value) => Number.isFinite(value)
          && Math.abs(value) <= NETWORK_LIMITS.maxWorldCoordinate)
        && Array.isArray(payload.rotation) && payload.rotation.length === 2
        && Number.isFinite(payload.rotation[0]) && Math.abs(payload.rotation[0]) <= Math.PI
        && Number.isFinite(payload.rotation[1]) && Math.abs(payload.rotation[1]) <= 1.6
        && Array.isArray(payload.velocity) && payload.velocity.length === 3
        && payload.velocity.every((value) => Number.isFinite(value)
          && Math.abs(value) <= NETWORK_LIMITS.maxPlayerSpeed)
        && typeof payload.grounded === "boolean"
        && typeof payload.moving === "boolean"
        && typeof payload.sprinting === "boolean"
        && (payload.crouching === undefined || typeof payload.crouching === "boolean")
        && (payload.flashlightOn === undefined || typeof payload.flashlightOn === "boolean")
        && !(payload.crouching === true && payload.sprinting);
    default:
      return false;
  }
}

export function createNetworkMessage({
  type,
  sessionId,
  senderId,
  sequence,
  sentAt = Date.now(),
  payload = {},
} = {}) {
  const message = {
    protocolVersion: NETWORK_PROTOCOL_VERSION,
    type,
    sessionId,
    senderId,
    sequence,
    sentAt,
    payload,
  };
  const validation = validateNetworkMessage(message);
  if (!validation.ok) throw new TypeError(`Neplatná sieťová správa: ${validation.error}`);
  return message;
}

export function validateNetworkMessage(value) {
  if (!isRecord(value)) return { ok: false, error: "invalid_shape" };
  const keys = ["protocolVersion", "type", "sessionId", "senderId", "sequence", "sentAt", "payload"];
  if (!hasOnlyKeys(value, keys) || keys.some((key) => !Object.prototype.hasOwnProperty.call(value, key))) {
    return { ok: false, error: "invalid_fields" };
  }
  if (value.protocolVersion !== NETWORK_PROTOCOL_VERSION) {
    return { ok: false, error: "protocol_mismatch" };
  }
  if (!NETWORK_MESSAGE_TYPES.includes(value.type)) {
    return { ok: false, error: "unknown_type" };
  }
  if (typeof value.sessionId !== "string"
    || value.sessionId.length > NETWORK_LIMITS.maxSessionIdLength
    || !IDENTIFIER.test(value.sessionId)) {
    return { ok: false, error: "invalid_session_id" };
  }
  if (typeof value.senderId !== "string"
    || value.senderId.length > NETWORK_LIMITS.maxPeerIdLength
    || !IDENTIFIER.test(value.senderId)) {
    return { ok: false, error: "invalid_sender_id" };
  }
  if (!Number.isSafeInteger(value.sequence) || value.sequence < 0
    || !Number.isFinite(value.sentAt) || value.sentAt < 0) {
    return { ok: false, error: "invalid_metadata" };
  }
  if (!validatePayload(value.type, value.payload)) {
    return { ok: false, error: "invalid_payload" };
  }
  let encoded;
  try {
    encoded = JSON.stringify(value);
  } catch {
    return { ok: false, error: "unserializable" };
  }
  if (typeof encoded !== "string" || encoded.length > NETWORK_LIMITS.maxMessageChars) {
    return { ok: false, error: "message_too_large" };
  }
  return { ok: true, message: value };
}
