import test from "node:test";
import assert from "node:assert/strict";
import { fetchTurnIceServers } from "./turn-config.js";

test("fetches and validates the complete Metered ICE server array", async () => {
  const expected = [
    { urls: "stun:relay.example:80" },
    { urls: "turn:relay.example:443", username: "u", credential: "p" },
  ];
  let requestedUrl = "";
  const result = await fetchTurnIceServers({
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      assert.equal(options.method, "GET");
      return { ok: true, json: async () => expected };
    },
  });
  assert.deepEqual(result, expected);
  const parsed = new URL(requestedUrl);
  assert.equal(parsed.origin, "https://the-woods-unknown.metered.live");
  assert.equal(parsed.pathname, "/api/v1/turn/credentials");
  assert.ok(parsed.searchParams.get("apiKey"));
});

test("rejects unsuccessful Metered responses", async () => {
  await assert.rejects(fetchTurnIceServers({ fetchImpl: async () => ({ ok: false, status: 401 }) }), /HTTP 401/);
});

test("rejects an ICE response without TURN relay entries", async () => {
  await assert.rejects(
    fetchTurnIceServers({ fetchImpl: async () => ({ ok: true, json: async () => [{ urls: "stun:example:80" }] }) }),
    /invalid ICE server/,
  );
});
