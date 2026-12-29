import test from "node:test";
import assert from "node:assert/strict";
import { RIGGED_ASSET_CLIP_CONTRACT, validateRiggedAssetClips } from "./rigged-asset-contract.js";

test("player asset contract requires idle and walk but allows optional actions", () => {
  assert.deepEqual(RIGGED_ASSET_CLIP_CONTRACT.player.required, ["Idle", "Walk"]);
  assert.equal(validateRiggedAssetClips(["Idle", "Walk", "Run"], RIGGED_ASSET_CLIP_CONTRACT.player).valid, true);
});

test("entity contract detects missing required clips", () => {
  const result = validateRiggedAssetClips(["Idle", "Walk"], RIGGED_ASSET_CLIP_CONTRACT.entity);
  assert.equal(result.valid, false);
  assert.deepEqual(result.missing, ["Attack"]);
});

test("clip validation is case-sensitive and reports duplicate names", () => {
  const result = validateRiggedAssetClips(["idle", "Walk", "Walk"], RIGGED_ASSET_CLIP_CONTRACT.player);
  assert.equal(result.valid, false);
  assert.deepEqual(result.missing, ["Idle"]);
  assert.deepEqual(result.duplicates, ["Walk"]);
});

test("invalid clip list returns a structured validation error", () => {
  assert.equal(validateRiggedAssetClips(null).error, "clipNames must be an array");
});
