import { createServer } from "node:http";
import { createInviteService } from "./invite-service.js";

const PORT = Number.parseInt(process.env.PORT ?? "8787", 10);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? "";
const MAX_BODY_BYTES = 2048;
const invites = createInviteService();

function createRateLimiter({ limit, windowMs }) {
  const buckets = new Map();
  return (key) => {
    const timestamp = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || timestamp - bucket.startedAt >= windowMs) {
      bucket = { startedAt: timestamp, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (buckets.size > 5000) {
      for (const [candidate, entry] of buckets) {
        if (timestamp - entry.startedAt >= windowMs) buckets.delete(candidate);
      }
    }
    return { allowed: bucket.count <= limit, retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (timestamp - bucket.startedAt)) / 1000)) };
  };
}
const createLimit = createRateLimiter({ limit: 5, windowMs: 600000 });
const redeemLimit = createRateLimiter({ limit: 8, windowMs: 300000 });
const revokeLimit = createRateLimiter({ limit: 10, windowMs: 300000 });
const statusLimit = createRateLimiter({ limit: 60, windowMs: 60000 });

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    ...headers,
  });
  res.end(body);
}
async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("body_too_large"), { status: 413 });
    chunks.push(chunk);
  }
  if (!size) return {};
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_shape");
    return value;
  } catch {
    throw Object.assign(new Error("invalid_json"), { status: 400 });
  }
}
function statusFor(error) {
  switch (error) {
    case "invalid_peer_id":
    case "invalid_expiry":
    case "same_peer": return 400;
    case "invalid_or_expired_invite": return 404;
    case "session_full": return 409;
    case "invalid_owner_credentials": return 403;
    case "service_busy": return 503;
    default: return 400;
  }
}
function enforceLimit(res, result) {
  if (result.allowed) return false;
  sendJson(res, 429, { ok: false, error: "rate_limited" }, { "retry-after": String(result.retryAfterSeconds) });
  return true;
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGIN && origin !== ALLOWED_ORIGIN) {
    sendJson(res, 403, { ok: false, error: "origin_not_allowed" });
    return;
  }
  if (origin && ALLOWED_ORIGIN && origin === ALLOWED_ORIGIN) {
    res.setHeader("access-control-allow-origin", ALLOWED_ORIGIN);
    res.setHeader("vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
      "access-control-allow-headers": "content-type, authorization",
      "access-control-max-age": "600",
    });
    res.end();
    return;
  }

  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const ip = req.socket.remoteAddress ?? "unknown";
  try {
    if (req.method === "POST" && path === "/api/lobby/invitations") {
      if (enforceLimit(res, createLimit(ip))) return;
      const body = await readJson(req);
      const result = invites.create({ hostPeerId: body.hostPeerId, ttlSeconds: body.ttlSeconds });
      sendJson(res, result.ok ? 201 : statusFor(result.error), result);
      return;
    }
    if (req.method === "POST" && path === "/api/lobby/invitations/redeem") {
      if (enforceLimit(res, redeemLimit(ip))) return;
      const body = await readJson(req);
      const result = invites.redeem({ code: body.code, guestPeerId: body.guestPeerId });
      sendJson(res, result.ok ? 200 : statusFor(result.error), result);
      return;
    }
    const statusMatch = path.match(/^\/api\/lobby\/invitations\/([a-f0-9]{32})$/);
    if (req.method === "GET" && statusMatch) {
      if (enforceLimit(res, statusLimit(ip))) return;
      const ownerToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7)
        : "";
      const result = invites.getStatus({ sessionId: statusMatch[1], ownerToken });
      sendJson(res, result.ok ? 200 : statusFor(result.error), result);
      return;
    }
    if (req.method === "DELETE" && path === "/api/lobby/invitations") {
      if (enforceLimit(res, revokeLimit(ip))) return;
      const body = await readJson(req);
      const result = invites.revoke({ sessionId: body.sessionId, ownerToken: body.ownerToken });
      sendJson(res, result.ok ? 200 : statusFor(result.error), result);
      return;
    }
    sendJson(res, 404, { ok: false, error: "not_found" });
  } catch (error) {
    sendJson(res, error.status ?? 500, { ok: false, error: error.status ? error.message : "internal_error" });
  }
});

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error("PORT must be a valid TCP port.");
server.listen(PORT, "0.0.0.0", () => console.log(`THE WOODS lobby API listening on port ${PORT}`));
function shutdown() { server.close(() => process.exit(0)); }
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
