import test from "node:test";
import assert from "node:assert/strict";
import { createEvidenceArchive } from "./evidence-system.js";

const evidenceDefinitions = {
  "cabin-record": { title: "Záznam z chaty" },
  "cave-trace": { title: "Stopa v jaskyni" },
};
const objectiveDefinitions = {
  "field-archivist": { target: 2, rewardId: "archivist-mark" },
};

test("evidence can be recorded once and unknown ids are rejected", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  assert.equal(archive.recordEvidence("cabin-record"), true);
  assert.equal(archive.recordEvidence("cabin-record"), false);
  assert.equal(archive.recordEvidence("unknown-record"), false);
  assert.deepEqual(archive.getSnapshot().discoveredEvidence, ["cabin-record"]);
});

test("optional objective completes at its target and reward is claimable once", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  assert.equal(archive.addObjectiveProgress("field-archivist", 1), true);
  assert.equal(archive.addObjectiveProgress("field-archivist", 5), true);
  assert.equal(archive.getSnapshot().objectives["field-archivist"].progress, 2);
  assert.equal(archive.getSnapshot().objectives["field-archivist"].status, "completed");
  assert.equal(archive.claimReward("field-archivist"), "archivist-mark");
  assert.equal(archive.claimReward("field-archivist"), null);
});

test("rewards cannot be claimed before completion and invalid progress is rejected", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  assert.equal(archive.claimReward("field-archivist"), null);
  assert.equal(archive.addObjectiveProgress("field-archivist", 0), false);
  assert.equal(archive.addObjectiveProgress("field-archivist", -1), false);
  assert.equal(archive.addObjectiveProgress("missing", 1), false);
});

test("snapshot restores discoveries, objective progress and reward claim", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  archive.recordEvidence("cave-trace");
  archive.addObjectiveProgress("field-archivist", 2);
  archive.claimReward("field-archivist");
  const restored = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  assert.equal(restored.restore(archive.getSnapshot()), true);
  assert.deepEqual(restored.getSnapshot(), archive.getSnapshot());
});

test("restore rejects unknown evidence, impossible objective states and forged rewards", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  const base = archive.getSnapshot();
  assert.equal(archive.restore({ ...base, discoveredEvidence: ["not-in-catalog"] }), false);
  assert.equal(archive.restore({
    ...base,
    objectives: { "field-archivist": { progress: 2, status: "active", rewardId: "archivist-mark", rewardClaimed: false } },
  }), false);
  assert.equal(archive.restore({
    ...base,
    objectives: { "field-archivist": { progress: 0, status: "active", rewardId: "archivist-mark", rewardClaimed: true } },
  }), false);
});

test("snapshot validation is read-only and rejects malformed archive state", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  const valid = archive.getSnapshot();
  assert.equal(archive.validateSnapshot(valid), true);
  assert.equal(archive.validateSnapshot({ ...valid, discoveredEvidence: ["unknown"] }), false);
  assert.equal(archive.validateSnapshot({
    ...valid,
    objectives: { "field-archivist": { progress: 2, status: "active", rewardId: "archivist-mark", rewardClaimed: false } },
  }), false);
  assert.deepEqual(archive.getSnapshot(), valid);
});

test("reset clears old discoveries and restores all optional objectives", () => {
  const archive = createEvidenceArchive({ evidenceDefinitions, objectiveDefinitions });
  archive.recordEvidence("cabin-record");
  archive.addObjectiveProgress("field-archivist", 1);
  archive.reset();
  assert.deepEqual(archive.getSnapshot(), {
    discoveredEvidence: [],
    objectives: {
      "field-archivist": { progress: 0, status: "active", rewardId: "archivist-mark", rewardClaimed: false },
    },
  });
});
