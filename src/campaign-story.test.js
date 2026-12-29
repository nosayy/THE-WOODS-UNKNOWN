import test from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_MILESTONES, getCampaignChapter, getCampaignObjective, hasCampaignMilestone } from "./campaign-story.js";

test("campaign keeps the existing opening quest until the first story clue is found", () => {
  assert.equal(getCampaignObjective([]), null);
  assert.equal(getCampaignObjective(null), null);
  assert.equal(getCampaignChapter([]), null);
});

test("campaign objectives advance in order as shared story evidence is found", () => {
  const ids = CAMPAIGN_MILESTONES.map((entry) => entry.id);
  assert.equal(getCampaignObjective([ids[0]]), CAMPAIGN_MILESTONES[1].objective);
  assert.equal(getCampaignChapter([ids[0]]), CAMPAIGN_MILESTONES[0].chapter);
  assert.equal(getCampaignObjective([ids[0], ids[1]]), CAMPAIGN_MILESTONES[2].objective);
  assert.equal(getCampaignObjective(ids.slice(0, 5)), CAMPAIGN_MILESTONES[5].objective);
  assert.equal(getCampaignObjective(ids), "SIGNÁL SA ODMLČAL. JEHO ZDROJ VŠAK STÁLE LEŽÍ V HLBOKOM LESE.");
  assert.equal(hasCampaignMilestone(ids, ids[3]), true);
  assert.equal(hasCampaignMilestone(ids, "unknown-story-flag"), false);
});

test("out-of-order evidence does not skip the next chapter objective", () => {
  const unlocked = ["story-last-transmission", "story-lab-report", "story-cabin-record"];
  assert.equal(getCampaignObjective(unlocked), CAMPAIGN_MILESTONES[1].objective);
});

test("final transmission unlocks a return visit to the signal mast as the next campaign step", () => {
  const ids = CAMPAIGN_MILESTONES.map((entry) => entry.id);
  const completedTransmission = ids.slice(0, -3);
  assert.equal(completedTransmission.includes("story-last-transmission"), true);
  assert.equal(getCampaignObjective(completedTransmission), CAMPAIGN_MILESTONES.at(-2).objective);
  assert.equal(hasCampaignMilestone(completedTransmission, "story-mast-return"), false);
  assert.equal(getCampaignObjective(ids), "SIGNÁL SA ODMLČAL. JEHO ZDROJ VŠAK STÁLE LEŽÍ V HLBOKOM LESE.");
  assert.equal(hasCampaignMilestone(ids, "story-mast-return"), true);
});

test("signal mast return unlocks the cabin radio response in strict campaign order", () => {
  const ids = CAMPAIGN_MILESTONES.map((entry) => entry.id);
  const beforeMast = ids.slice(0, -3);
  assert.equal(getCampaignObjective(beforeMast), CAMPAIGN_MILESTONES.at(-3).objective);
  const mastReturned = [...beforeMast, "story-mast-return"];
  assert.equal(getCampaignObjective(mastReturned), CAMPAIGN_MILESTONES.at(-2).objective);
  assert.equal(hasCampaignMilestone(mastReturned, "story-cabin-response"), false);
  const cabinResponse = [...mastReturned, "story-cabin-response"];
  assert.equal(getCampaignObjective(cabinResponse), CAMPAIGN_MILESTONES.at(-1).objective);
  assert.equal(hasCampaignMilestone(cabinResponse, "story-radio-decision"), false);
  assert.equal(getCampaignObjective(ids), "SIGNÁL SA ODMLČAL. JEHO ZDROJ VŠAK STÁLE LEŽÍ V HLBOKOM LESE.");
  assert.equal(getCampaignChapter(ids), "CHATKA / ROZHODNUTIE");
});


test("campaign adds a shared radio decision after the cabin response", () => {
  const ids = CAMPAIGN_MILESTONES.map((entry) => entry.id);
  assert.equal(ids.at(-1), "story-radio-decision");
  assert.equal(getCampaignObjective(ids.slice(0, -1)), CAMPAIGN_MILESTONES.at(-1).objective);
  assert.equal(getCampaignObjective(ids), "SIGNÁL SA ODMLČAL. JEHO ZDROJ VŠAK STÁLE LEŽÍ V HLBOKOM LESE.");
  assert.equal(getCampaignChapter(ids), "CHATKA / ROZHODNUTIE");
});
