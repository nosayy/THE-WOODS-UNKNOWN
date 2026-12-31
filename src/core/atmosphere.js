// Lightweight atmospheric profiles with continuous distance fog.
export const ATMOSPHERE_PROFILES = Object.freeze({
  mobile: Object.freeze({
    fogDensity: 0.034,
    ambientIntensity: 0.52,
    moonIntensity: 1.05,
    shadows: false,
  }),
  desktop: Object.freeze({
    fogDensity: 0.027,
    ambientIntensity: 0.48,
    moonIntensity: 1.15,
    shadows: true,
  }),
});

export function getAtmosphereProfile(profile = "mobile") {
  return ATMOSPHERE_PROFILES[profile] ?? ATMOSPHERE_PROFILES.mobile;
}
