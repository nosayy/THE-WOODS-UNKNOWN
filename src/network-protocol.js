// Versioned, size-limited message contract shared by both co-op clients.
export const NETWORK_PROTOCOL_VERSION = 3;
export const NETWORK_MESSAGE_TYPES = Object.freeze([
  "hello",
  "hello_ack",
  "heartbeat",
  "heartbeat_ack",
  "leave",
  "player_snapshot",
]);
export const NETWORK_LIMITS = Object.freeze({
  maxSessionIdLength: 64,
  maxPeerIdLength: 128,
  maxReasonLength: 120,
  maxMessageChars: 4096,
  maxWorldCoordinate: 10_000,
  maxPlayerSpeed: 20,
});

const IDENTIFIER = /^[A-Za-z0-9_-]{8,128}$/;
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
    case "player_snapshot":
      return hasOnlyKeys(payload, ["tick", "position", "rotation", "velocity", "grounded", "moving", "sprinting"])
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
        && typeof payload.sprinting === "boolean";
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
