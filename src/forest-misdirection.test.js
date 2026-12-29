import test from "node:test";
import assert from "node:assert/strict";
import { createForestMisdirection } from "./forest-misdirection.js";

test("ambient misdirection waits for a long quiet interval before playing", () => {
  const director = createForestMisdirection({
    minimumDelay: 1, maximumDelay: 1, random: () => 0,
  });
  for (let i = 0; i < 10; i += 1) assert.equal(director.update(0.1, { active: true }).event, null);
  assert.equal(director.update(0.1, { active: true }).event, "branch");
  if (director.getSnapshot().eventCount !== 1) assert.equal(director.update(0.1, { active: true }).event, "branch");
});

test("cues are limited to active forest exploration", () => {
  const director = createForestMisdirection({
    minimumDelay: 0.1, maximumDelay: 0.1, random: () => 0,
  });
  assert.equal(director.update(0.1, { active: false }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "cave" }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "facility" }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "forest" }).event, "branch");
});

test("long frame pauses do not cause repeated cues", () => {
  const director = createForestMisdirection({
    minimumDelay: 1, maximumDelay: 1, random: () => 0,
  });
  let result = null;
  for (let i = 0; i < 11; i += 1) result = director.update(0.1, { active: true });
  assert.equal(result.event, "branch");
  assert.equal(result.eventCount, 1);
  assert.equal(director.update(0.1, { active: true }).event, null);
});

test("randomized cue selection remains within the supported event set", () => {
  const values = [0, 0.5, 0.999];
  for (const value of values) {
    const director = createForestMisdirection({
      minimumDelay: 0.1, maximumDelay: 0.1, random: () => value,
    });
    const result = director.update(0.1, { active: true });
    assert.ok(["branch", "rustle", "creak"].includes(result.event));
  }
});

test("invalid configuration is rejected", () => {
  assert.throws(() => createForestMisdirection({ minimumDelay: 0, maximumDelay: 1 }));
});
