import test from "node:test";
import assert from "node:assert/strict";
import { createInvitation, parseInvitation } from "./invite-code.js";

function deterministicCrypto() {
  let next = 0;
  return { getRandomValues(bytes) { for (let i = 0; i < bytes.length; i += 1) bytes[i] = (next++ * 17 + 3) % 256; return bytes; } };
}

test("creates and parses a secure client-side invitation", () => {
  const invite = createInvitation({ hostPeerId: "peer-host-123456", cryptoImpl: deterministicCrypto(), now: () => 1_000_000 });
  const parsed = parseInvitation(invite.code, { now: () => 1_000_001 });
  assert.equal(parsed.hostPeerId, "peer-host-123456");
  assert.equal(parsed.sessionId, invite.sessionId);
  assert.equal(parsed.expiresAt, invite.expiresAt);
  assert.equal(parsed.token.length, 43);
});

test("rejects malformed, modified and expired invitations", () => {
  const invite = createInvitation({ hostPeerId: "peer-host-123456", cryptoImpl: deterministicCrypto(), now: () => 1_000_000 });
  assert.throws(() => parseInvitation("not-an-invite"), /invalid_invite_format/);
  assert.throws(() => parseInvitation(invite.code, { now: () => invite.expiresAt }), /invite_expired/);
  assert.throws(() => parseInvitation(invite.code.slice(0, -1) + "x", { now: () => 1_000_001 }));
});

test("rejects invalid peer IDs and insecure random configurations", () => {
  assert.throws(() => createInvitation({ hostPeerId: "bad", cryptoImpl: deterministicCrypto() }));
  assert.throws(() => createInvitation({ hostPeerId: "peer-host-123456", cryptoImpl: null }));
});
