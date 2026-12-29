import test from "node:test";
import assert from "node:assert/strict";
import { createLobbyApi } from "./lobby-api.js";

const response = (status, payload) => ({ ok: status >= 200 && status < 300, status, json: async () => payload });

test("create uses no-store, omits credentials and sends host peer ID", async () => {
  let call;
  const api = createLobbyApi({
    baseUrl: "https://lobby.example.test/",
    fetchImpl: async (url, options) => { call = { url, options }; return response(201, { ok: true, code: "ABCDEF-GHJKLM" }); },
  });
  assert.equal((await api.createInvitation({ hostPeerId: "host-peer_123456" })).ok, true);
  assert.equal(call.url, "https://lobby.example.test/api/lobby/invitations");
  assert.equal(call.options.cache, "no-store");
  assert.equal(call.options.credentials, "omit");
  assert.deepEqual(JSON.parse(call.options.body), { hostPeerId: "host-peer_123456" });
});

test("redeem and revoke use their expected API routes", async () => {
  const calls = [];
  const api = createLobbyApi({ fetchImpl: async (url, options) => { calls.push({ url, options }); return response(200, { ok: true }); } });
  await api.redeemInvitation({ code: "ABCDEF-GHJKLM", guestPeerId: "guest-peer_12345" });
  await api.getInvitationStatus({ sessionId: "0123456789abcdef0123456789abcdef", ownerToken: "owner-token" });
  await api.revokeInvitation({ sessionId: "session-id", ownerToken: "owner-token" });
  assert.equal(calls[0].url, "/api/lobby/invitations/redeem");
  assert.equal(calls[1].options.method, "GET");
  assert.equal(calls[1].options.headers.authorization, "Bearer owner-token");
  assert.equal(Object.prototype.hasOwnProperty.call(calls[1].options, "body"), false);
  assert.equal(calls[2].options.method, "DELETE");
});

test("propagates full-session errors", async () => {
  const api = createLobbyApi({ fetchImpl: async () => response(409, { ok: false, error: "session_full" }) });
  assert.deepEqual(await api.redeemInvitation({ code: "ABCDEF-GHJKLM", guestPeerId: "guest-peer_12345" }), {
    ok: false, error: "session_full", status: 409,
  });
});

test("reports network and malformed response failures", async () => {
  const offline = createLobbyApi({ fetchImpl: async () => { throw new Error("offline"); } });
  assert.equal((await offline.createInvitation({})).error, "network_unavailable");
  const malformed = createLobbyApi({ fetchImpl: async () => ({ ok: true, json: async () => { throw new Error("bad json"); } }) });
  assert.equal((await malformed.createInvitation({})).error, "invalid_server_response");
});
