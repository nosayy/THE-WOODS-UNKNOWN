// Shared gameplay tuning values. Keep authoritative defaults in one place.
export const GAME_CONFIG = Object.freeze({
  PLAYER_EYE_HEIGHT: 1.68,
  PLAYER_RADIUS: 0.38,
  WORLD_LIMIT: 78,
  FLASHLIGHT_MAX_CHARGE: 100,
  FLASHLIGHT_DRAIN_PER_SECOND: 100 / 900,
  FLASHLIGHT_LOW_THRESHOLD: 20,
  FLASHLIGHT_CRITICAL_THRESHOLD: 5,
  FLASHLIGHT_BATTERY_RESTORE: 35,
  FLASHLIGHT_BATTERY_STACK_MAX: 3,
  MAX_STAMINA: 100,
  SPRINT_STAMINA_DRAIN_PER_SECOND: 24,
  STAMINA_REGEN_PER_SECOND: 18,
  STAMINA_REGEN_DELAY: 1,
  ENTITY_NAV_CELL_SIZE: 2,
  ENTITY_NAV_MAX_EXPANDED_NODES: 2400,
  ENTITY_NAV_TARGET_REPATH_DISTANCE: 2.5,
  ENTITY_NAV_RETRY_DELAY: 1.25,
});

export const CONTROL_SETTINGS_CONFIG = Object.freeze({
  storageKey: "the-woods-unknown-controls-v1",
  defaultValues: Object.freeze({
    lookSensitivity: 1,
    joystickDeadzone: 0.08,
    invertLookY: false,
  }),
  lookSensitivityMin: 0.5,
  lookSensitivityMax: 2,
  joystickDeadzoneMin: 0,
  joystickDeadzoneMax: 0.25,
  desktopPointerSpeed: 0.72,
});
