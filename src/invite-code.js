const INVITE_VERSION = 1;
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const MAX_TTL_MS = 30 * 60 * 1000;
const PEER_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function encodeBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value) {
  if (typeof value !== "string" || value.length > 1024 || !/^[A-Za-z0-9_-]+$/.test(value)) throw new TypeError("invalid_invite_format");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
}

function randomToken(cryptoImpl) {
  const bytes = new Uint8Array(32);
  cryptoImpl.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function createInvitation({ hostPeerId, cryptoImpl = globalThis.crypto, now = Date.now, ttlMs = DEFAULT_TTL_MS } = {}) {
  if (!PEER_ID_PATTERN.test(hostPeerId ?? "") || !cryptoImpl || typeof cryptoImpl.getRandomValues !== "function"
    || typeof now !== "function" || !Number.isFinite(ttlMs) || ttlMs < 60_000 || ttlMs > MAX_TTL_MS) {
    throw new TypeError("invalid_invite_configuration");
  }
  const sessionBytes = new Uint8Array(16);
  cryptoImpl.getRandomValues(sessionBytes);
  const sessionId = Array.from(sessionBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const payload = { v: INVITE_VERSION, hostPeerId, sessionId, token: randomToken(cryptoImpl), expiresAt: now() + ttlMs };
  return Object.freeze({ code: encodeBase64Url(JSON.stringify(payload)), sessionId, expiresAt: payload.expiresAt, token: payload.token });
}

export function parseInvitation(code, { now = Date.now } = {}) {
  let payload;
  try { payload = JSON.parse(decodeBase64Url(code)); } catch { throw new TypeError("invalid_invite_format"); }
  if (!payload || payload.v !== INVITE_VERSION || !PEER_ID_PATTERN.test(payload.hostPeerId ?? "")
    || !SESSION_ID_PATTERN.test(payload.sessionId ?? "") || !TOKEN_PATTERN.test(payload.token ?? "")
    || !Number.isSafeInteger(payload.expiresAt) || typeof now !== "function") throw new TypeError("invalid_invite_format");
  if (payload.expiresAt <= now()) throw new TypeError("invite_expired");
  if (payload.expiresAt > now() + MAX_TTL_MS + 5_000) throw new TypeError("invalid_invite_expiry");
  return Object.freeze({ hostPeerId: payload.hostPeerId, sessionId: payload.sessionId, token: payload.token, expiresAt: payload.expiresAt });
}
