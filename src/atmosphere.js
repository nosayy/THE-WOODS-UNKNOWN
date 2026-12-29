// Lightweight atmospheric profiles and deterministic mist motion.
export const ATMOSPHERE_PROFILES = Object.freeze({
  mobile: Object.freeze({
    fogDensity: 0.034,
    ambientIntensity: 0.52,
    moonIntensity: 1.05,
    mistCount: 24,
    mistOpacity: 0.12,
    shadows: false,
  }),
  desktop: Object.freeze({
    fogDensity: 0.027,
    ambientIntensity: 0.48,
    moonIntensity: 1.15,
    mistCount: 72,
    mistOpacity: 0.16,
    shadows: true,
  }),
});

export function getAtmosphereProfile(profile = "mobile") {
  return ATMOSPHERE_PROFILES[profile] ?? ATMOSPHERE_PROFILES.mobile;
}

export function updateMistPositions(positions, delta, drift = 0.12) {
  if (!(positions instanceof Float32Array) || positions.length % 3 !== 0
    || !Number.isFinite(delta) || delta <= 0 || !Number.isFinite(drift)) return false;
  const step = Math.min(delta, 0.1);
  const horizontal = drift * step;
  const vertical = 0.035 * step;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] += horizontal;
    positions[i + 1] += vertical;
    if (positions[i] > 12) positions[i] -= 24;
    if (positions[i + 1] > 5.5) positions[i + 1] -= 5.3;
  }
  return true;
}

export function seedMistPositions(count, seed = 91357) {
  if (!Number.isInteger(count) || count < 0 || count > 512) {
    throw new RangeError("Mist count must be an integer between 0 and 512.");
  }
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = next() * 24 - 12;
    positions[i + 1] = next() * 5.3 + 0.2;
    positions[i + 2] = next() * 24 - 12;
  }
  return positions;
}
