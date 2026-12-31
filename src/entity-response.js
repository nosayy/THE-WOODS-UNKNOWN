const RESPONSES = Object.freeze({
  footstep: Object.freeze({ awareness: 0.38, approachMultiplier: 0.84, responseRate: 2.8 }),
  movement: Object.freeze({ awareness: 0.34, approachMultiplier: 0.88, responseRate: 2.8 }),
  sprint: Object.freeze({ awareness: 0.92, approachMultiplier: 1.2, responseRate: 3.8 }),
  jump: Object.freeze({ awareness: 0.78, approachMultiplier: 1.08, responseRate: 3.4 }),
  landing: Object.freeze({ awareness: 1, approachMultiplier: 1.16, responseRate: 4.2 }),
  impact: Object.freeze({ awareness: 1, approachMultiplier: 1.18, responseRate: 4.2 }),
  door: Object.freeze({awareness:.64,approachMultiplier:.97,responseRate:3.3}),
  gate: Object.freeze({awareness:.92,approachMultiplier:1.13,responseRate:4.1}),
  "lumen-power": Object.freeze({awareness:.96,approachMultiplier:1.08,responseRate:4.2}),
  "quiet-step": Object.freeze({awareness:.18,approachMultiplier:.76,responseRate:2.4}),
  interaction: Object.freeze({awareness:.44,approachMultiplier:.86,responseRate:2.9}),
  sight: Object.freeze({ awareness: 0.58, approachMultiplier: 1, responseRate: 2.6 }),
  light: Object.freeze({ awareness: 0.82, approachMultiplier: 0.88, responseRate: 4 }),
});

const NEUTRAL = Object.freeze({
  kind: "none",
  awareness: 0,
  approachMultiplier: 1,
  responseRate: 2.8,
});

export function getEntityStimulusResponse(perception = {}) {
  if (!perception || typeof perception !== "object") return NEUTRAL;

  let kind = "none";
  if (perception.flashlightDetected) {
    kind = "light";
  } else if (perception.canSeePlayer) {
    kind = "sight";
  } else if (typeof perception.lastKnownSource === "string") {
    kind = perception.lastKnownSource;
  }

  const response = RESPONSES[kind];
  if (!response) return NEUTRAL;

  const loudness = Number.isFinite(perception.heardNoiseLoudness)
    ? Math.max(0, Math.min(1.5, perception.heardNoiseLoudness))
    : 1;
  const noiseScale = perception.heardNoise && kind !== "light" && kind !== "sight"
    ? 0.65 + loudness * 0.35
    : 1;

  return Object.freeze({
    kind,
    awareness: Math.min(1, response.awareness * noiseScale),
    approachMultiplier: response.approachMultiplier,
    responseRate: response.responseRate,
  });
}
