import test from "node:test";
import assert from "node:assert/strict";
import { createInviteService, INVITE_LIMITS } from "./invite-service.js";

const HOST = "host-peer_123456";
const GUEST = "guest-peer_12345";
function setup() {
  let time = 1_800_000_000_000;
  return { service: createInviteService({ now: () => time }), advance: (ms) => { time += ms; } };
}

test("creates a formatted, expiring invite and a separate owner token", () => {
  const { service } = setup();
  const result = service.create({ hostPeerId: HOST });
  assert.equal(result.ok, true);
  assert.match(result.code, /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
  assert.equal(result.ttlSeconds, INVITE_LIMITS.defaultTtlSeconds);
  assert.equal(result.sessionId.length, 32);
  assert.equal(typeof result.ownerToken, "string");
  assert.equal(INVITE_LIMITS.codeEntropyBits, 60);
});

test("accepts exactly one guest", () => {
  const { service } = setup();
  const invite = service.create({ hostPeerId: HOST });
  const accepted = service.redeem({ code: invite.code.toLowerCase(), guestPeerId: GUEST });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.hostPeerId, HOST);
  assert.equal(accepted.sessionId, invite.sessionId);
  const status = service.getStatus({ sessionId: invite.sessionId, ownerToken: invite.ownerToken });
  assert.equal(status.state, "claimed");
  assert.equal(status.guestPeerId, GUEST);
  assert.equal(service.redeem({ code: invite.code, guestPeerId: "other-peer_123456" }).error, "session_full");
});

test("rejects expired, malformed and same-peer redemption", () => {
  const { service, advance } = setup();
  const expired = service.create({ hostPeerId: HOST, ttlSeconds: 60 });
  advance(60_000);
  assert.equal(service.redeem({ code: expired.code, guestPeerId: GUEST }).error, "invalid_or_expired_invite");
  const invite = service.create({ hostPeerId: HOST });
  assert.equal(service.redeem({ code: "BAD", guestPeerId: GUEST }).error, "invalid_or_expired_invite");
  assert.equal(service.redeem({ code: invite.code, guestPeerId: HOST }).error, "same_peer");
});

test("only the host owner token can revoke an invitation", () => {
  const { service } = setup();
  const invite = service.create({ hostPeerId: HOST });
  assert.equal(service.revoke({ sessionId: invite.sessionId, ownerToken: "wrong" }).ok, false);
  assert.equal(service.getStatus({ sessionId: invite.sessionId, ownerToken: "wrong-token" }).ok, false);
  assert.equal(service.getStatus({ sessionId: invite.sessionId, ownerToken: "wrong-token" }).ok, false);
  assert.equal(service.revoke({ sessionId: invite.sessionId, ownerToken: invite.ownerToken }).ok, true);
  assert.equal(service.redeem({ code: invite.code, guestPeerId: GUEST }).error, "invalid_or_expired_invite");
});

test("validates peer IDs, TTL and service capacity", () => {
  const { service } = setup();
  assert.equal(service.create({ hostPeerId: "bad" }).error, "invalid_peer_id");
  assert.equal(service.create({ hostPeerId: HOST, ttlSeconds: 59 }).error, "invalid_expiry");
  const limited = createInviteService({ maxActiveInvites: 1 });
  assert.equal(limited.create({ hostPeerId: HOST }).ok, true);
  assert.equal(limited.create({ hostPeerId: "second-peer_12345" }).error, "service_busy");
});
