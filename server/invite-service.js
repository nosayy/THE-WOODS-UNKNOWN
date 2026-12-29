import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 12;
const MIN_TTL = 60;
const MAX_TTL = 3600;
const DEFAULT_TTL = 600;
const PEER_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{6,126}[A-Za-z0-9]$/;
const digest = (value) => createHash("sha256").update(value, "utf8").digest();

function normalizeCode(value) {
  if (typeof value !== "string") return null;
  const code = value.toUpperCase().replace(/[\s-]/g, "");
  return /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{12}$/.test(code) ? code : null;
}
function makeCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}
const formatCode = (code) => `${code.slice(0, 6)}-${code.slice(6)}`;
const validPeerId = (id) => typeof id === "string" && PEER_ID.test(id);

export function createInviteService({ now = () => Date.now(), defaultTtlSeconds = DEFAULT_TTL, maxActiveInvites = 500 } = {}) {
  if (typeof now !== "function" || !Number.isInteger(defaultTtlSeconds) || defaultTtlSeconds < MIN_TTL
    || defaultTtlSeconds > MAX_TTL || !Number.isInteger(maxActiveInvites) || maxActiveInvites < 1) {
    throw new TypeError("Neplatná konfigurácia služby pozvánok.");
  }
  const byCode = new Map();
  const bySession = new Map();

  function pruneExpired() {
    const timestamp = now();
    for (const [hash, invite] of byCode) {
      if (invite.expiresAt <= timestamp) {
        byCode.delete(hash);
        bySession.delete(invite.sessionId);
      }
    }
  }

  function create({ hostPeerId, ttlSeconds = defaultTtlSeconds } = {}) {
    pruneExpired();
    if (!validPeerId(hostPeerId)) return { ok: false, error: "invalid_peer_id" };
    if (!Number.isInteger(ttlSeconds) || ttlSeconds < MIN_TTL || ttlSeconds > MAX_TTL) return { ok: false, error: "invalid_expiry" };
    if (byCode.size >= maxActiveInvites) return { ok: false, error: "service_busy" };
    let code;
    let codeHash;
    do {
      code = makeCode();
      codeHash = digest(code).toString("hex");
    } while (byCode.has(codeHash));

    const sessionId = randomBytes(16).toString("hex");
    const ownerToken = randomBytes(32).toString("base64url");
    const timestamp = now();
    const invite = {
      sessionId, hostPeerId, ownerTokenHash: digest(ownerToken),
      expiresAt: timestamp + ttlSeconds * 1000, consumedAt: null, guestPeerId: null,
    };
    byCode.set(codeHash, invite);
    bySession.set(sessionId, invite);
    return { ok: true, code: formatCode(code), sessionId, ownerToken, expiresAt: invite.expiresAt, ttlSeconds };
  }

  function redeem({ code: suppliedCode, guestPeerId } = {}) {
    pruneExpired();
    const code = normalizeCode(suppliedCode);
    if (!code || !validPeerId(guestPeerId)) return { ok: false, error: "invalid_or_expired_invite" };
    const invite = byCode.get(digest(code).toString("hex"));
    if (!invite) return { ok: false, error: "invalid_or_expired_invite" };
    if (invite.consumedAt !== null) return { ok: false, error: "session_full" };
    if (invite.hostPeerId === guestPeerId) return { ok: false, error: "same_peer" };
    // Synchronous mutation is atomic only inside this single Node process.
    invite.consumedAt = now();
    invite.guestPeerId = guestPeerId;
    return { ok: true, sessionId: invite.sessionId, hostPeerId: invite.hostPeerId, role: "guest", expiresAt: invite.expiresAt };
  }

  function getStatus({ sessionId, ownerToken } = {}) {
    pruneExpired();
    if (typeof sessionId !== "string" || typeof ownerToken !== "string") {
      return { ok: false, error: "invalid_owner_credentials" };
    }
    const invitation = invitationsBySession.get(sessionId);
    if (!invitation || !constantTimeDigestMatch(ownerToken, invitation.ownerTokenHash)) {
      return { ok: false, error: "invalid_owner_credentials" };
    }
    return {
      ok: true,
      sessionId: invitation.sessionId,
      hostPeerId: invitation.hostPeerId,
      state: invitation.consumedAt === null ? "waiting" : "claimed",
      guestPeerId: invitation.guestPeerId,
      expiresAt: invitation.expiresAt,
    };
  }

  function revoke({ sessionId, ownerToken } = {}) {
    pruneExpired();
    if (typeof sessionId !== "string" || typeof ownerToken !== "string") return { ok: false, error: "invalid_owner_credentials" };
    const invite = bySession.get(sessionId);
    if (!invite) return { ok: false, error: "invalid_owner_credentials" };
    const candidateHash = digest(ownerToken);
    if (!timingSafeEqual(candidateHash, invite.ownerTokenHash)) return { ok: false, error: "invalid_owner_credentials" };
    bySession.delete(sessionId);
    for (const [hash, candidate] of byCode) {
      if (candidate === invite) { byCode.delete(hash); break; }
    }
    return { ok: true };
  }

  return Object.freeze({ create, redeem, getStatus, revoke, pruneExpired });
}

export const INVITE_LIMITS = Object.freeze({
  codeLength: CODE_LENGTH, codeEntropyBits: CODE_LENGTH * 5,
  minTtlSeconds: MIN_TTL, maxTtlSeconds: MAX_TTL, defaultTtlSeconds: DEFAULT_TTL,
});
