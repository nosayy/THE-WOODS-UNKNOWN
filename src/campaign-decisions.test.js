import test from "node:test";
import assert from "node:assert/strict";
import {
  canAcceptRadioChoiceVote, canSubmitRadioChoice, getRadioChoiceEntityPressure, getRadioChoiceOutcome, getRadioChoiceOutcomeId,
  getRadioChoiceVoteId, isRadioChoiceVoteId,
} from "./campaign-decisions.js";

const ready = ["story-cabin-response"];

test("radio choices require the campaign milestone and allow one vote per player", () => {
  assert.equal(canSubmitRadioChoice([], "player-1"), false);
  assert.equal(canSubmitRadioChoice(ready, "player-1"), true);
  assert.equal(canSubmitRadioChoice([...ready, getRadioChoiceVoteId("player-1", "answer")], "player-1"), false);
  assert.equal(canSubmitRadioChoice(ready, "player-3"), false);
  assert.equal(getRadioChoiceVoteId("player-2", "silence"), "story-radio-vote-player-2-silence");
  assert.equal(getRadioChoiceVoteId("player-2", "invalid"), null);
});

test("shared outcome waits for both players and resolves agreement or disagreement", () => {
  const firstVote = [...ready, getRadioChoiceVoteId("player-1", "answer")];
  assert.equal(getRadioChoiceOutcome(firstVote), null);
  assert.equal(getRadioChoiceOutcome([...firstVote, getRadioChoiceVoteId("player-2", "answer")]), "answer");
  assert.equal(getRadioChoiceOutcome([...firstVote, getRadioChoiceVoteId("player-2", "silence")]), "discord");
  assert.equal(getRadioChoiceOutcome([...ready, getRadioChoiceVoteId("player-1", "silence"), getRadioChoiceVoteId("player-2", "silence")]), "silence");
  assert.equal(getRadioChoiceOutcomeId("discord"), "story-radio-outcome-discord");
  assert.equal(getRadioChoiceOutcomeId("unknown"), null);
  assert.equal(isRadioChoiceVoteId(getRadioChoiceVoteId("player-1", "answer")), true);
  assert.equal(isRadioChoiceVoteId("story-radio-vote-player-3-answer"), false);
});

test("resolved choice cannot be changed", () => {
  const resolved = [...ready, getRadioChoiceVoteId("player-1", "answer"), getRadioChoiceVoteId("player-2", "answer"), "story-radio-decision"];
  assert.equal(canSubmitRadioChoice(resolved, "player-1"), false);
  assert.equal(canSubmitRadioChoice(resolved, "player-2"), false);
});

test("host accepts only the owning player's first radio vote", () => {
  assert.equal(canAcceptRadioChoiceVote(ready, "player-1", getRadioChoiceVoteId("player-1", "answer")), true);
  assert.equal(canAcceptRadioChoiceVote(ready, "player-1", getRadioChoiceVoteId("player-2", "answer")), false);
  assert.equal(canAcceptRadioChoiceVote(ready, "player-2", getRadioChoiceVoteId("player-1", "silence")), false);
  assert.equal(canAcceptRadioChoiceVote([...ready, getRadioChoiceVoteId("player-1", "answer")],
    "player-1", getRadioChoiceVoteId("player-1", "silence")), false);
});


test("radio response changes later entity stalking pressure without branching the whole campaign", () => {
  assert.equal(getRadioChoiceEntityPressure("answer"), 1.2);
  assert.equal(getRadioChoiceEntityPressure("silence"), 0.82);
  assert.equal(getRadioChoiceEntityPressure("discord"), 1.08);
  assert.equal(getRadioChoiceEntityPressure(null), 1);
  assert.equal(getRadioChoiceEntityPressure("invalid"), 1);
});
