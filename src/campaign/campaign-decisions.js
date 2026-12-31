const PLAYER_SLOTS = Object.freeze(["player-1", "player-2"]);
const CHOICES = Object.freeze(["answer", "silence"]);
const OUTCOMES = Object.freeze(["answer", "silence", "discord"]);

export function getRadioChoiceVoteId(playerSlot, choice) {
  if (!PLAYER_SLOTS.includes(playerSlot) || !CHOICES.includes(choice)) return null;
  return `story-radio-vote-${playerSlot}-${choice}`;
}

export function canSubmitRadioChoice(unlockedAreas, playerSlot) {
  if (!Array.isArray(unlockedAreas) || !PLAYER_SLOTS.includes(playerSlot)) return false;
  if (!unlockedAreas.includes("story-cabin-response") || unlockedAreas.includes("story-radio-decision")) return false;
  return !CHOICES.some((choice) => unlockedAreas.includes(getRadioChoiceVoteId(playerSlot, choice)));
}

export function getRadioChoiceOutcome(unlockedAreas) {
  if (!Array.isArray(unlockedAreas)) return null;
  const votes = PLAYER_SLOTS.map((slot) => CHOICES.find((choice) => unlockedAreas.includes(getRadioChoiceVoteId(slot, choice))) ?? null);
  if (votes.some((vote) => vote === null)) return null;
  return votes[0] === votes[1] ? votes[0] : "discord";
}

export function getRadioChoiceOutcomeId(outcome) {
  return OUTCOMES.includes(outcome) ? `story-radio-outcome-${outcome}` : null;
}

export function isRadioChoiceVoteId(id) {
  return typeof id === "string" && /^story-radio-vote-player-[12]-(?:answer|silence)$/.test(id);
}

export function canAcceptRadioChoiceVote(unlockedAreas, actorSlot, targetId) {
  if (!isRadioChoiceVoteId(targetId)) return false;
  const expectedSlot = targetId.includes("-player-1-") ? "player-1" : "player-2";
  const choice = targetId.endsWith("-answer") ? "answer" : "silence";
  return actorSlot === expectedSlot
    && canSubmitRadioChoice(unlockedAreas, expectedSlot)
    && targetId === getRadioChoiceVoteId(expectedSlot, choice);
}


export function getRadioChoiceEntityPressure(outcome) {
  if (outcome === "answer") return 1.2;
  if (outcome === "silence") return 0.82;
  if (outcome === "discord") return 1.08;
  return 1;
}
