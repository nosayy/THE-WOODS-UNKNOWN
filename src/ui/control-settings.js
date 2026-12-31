import { CONTROL_SETTINGS_CONFIG } from "../core/game-config.js";

// Owns persistence, validation and UI binding for camera/joystick preferences.
export function createControlSettings({ THREE, controls, elements }) {
  const {
    sensitivityInput,
    sensitivityValue,
    deadzoneInput,
    deadzoneValue,
    invertLookInput,
  } = elements;
  const settings = { ...CONTROL_SETTINGS_CONFIG.defaultValues };

  try {
    const saved = JSON.parse(window.localStorage.getItem(CONTROL_SETTINGS_CONFIG.storageKey) || "null");
    if (saved && typeof saved === "object") {
      const sensitivity = Number(saved.lookSensitivity);
      const deadzone = Number(saved.joystickDeadzone);
      settings.lookSensitivity = THREE.MathUtils.clamp(
        Number.isFinite(sensitivity) ? sensitivity : settings.lookSensitivity,
        CONTROL_SETTINGS_CONFIG.lookSensitivityMin,
        CONTROL_SETTINGS_CONFIG.lookSensitivityMax,
      );
      settings.joystickDeadzone = THREE.MathUtils.clamp(
        Number.isFinite(deadzone) ? deadzone : settings.joystickDeadzone,
        CONTROL_SETTINGS_CONFIG.joystickDeadzoneMin,
        CONTROL_SETTINGS_CONFIG.joystickDeadzoneMax,
      );
      settings.invertLookY = saved.invertLookY === true;
    }
  } catch (error) {
    console.info("Nastavenia ovládania sa nepodarilo načítať; používam predvolené hodnoty.", error);
  }

  function save() {
    try {
      window.localStorage.setItem(CONTROL_SETTINGS_CONFIG.storageKey, JSON.stringify(settings));
    } catch (error) {
      console.info("Nastavenia ovládania sa nepodarilo uložiť.", error);
    }
  }

  function syncUi() {
    sensitivityInput.value = String(settings.lookSensitivity);
    sensitivityValue.textContent = `${settings.lookSensitivity.toFixed(1)}×`;
    deadzoneInput.value = String(settings.joystickDeadzone);
    deadzoneValue.textContent = `${Math.round(settings.joystickDeadzone * 100)} %`;
    invertLookInput.checked = settings.invertLookY;
    controls.pointerSpeed = CONTROL_SETTINGS_CONFIG.desktopPointerSpeed * settings.lookSensitivity;
  }

  function bind() {
    sensitivityInput.addEventListener("input", () => {
      settings.lookSensitivity = THREE.MathUtils.clamp(
        Number(sensitivityInput.value),
        CONTROL_SETTINGS_CONFIG.lookSensitivityMin,
        CONTROL_SETTINGS_CONFIG.lookSensitivityMax,
      );
      syncUi();
      save();
    });
    deadzoneInput.addEventListener("input", () => {
      settings.joystickDeadzone = THREE.MathUtils.clamp(
        Number(deadzoneInput.value),
        CONTROL_SETTINGS_CONFIG.joystickDeadzoneMin,
        CONTROL_SETTINGS_CONFIG.joystickDeadzoneMax,
      );
      syncUi();
      save();
    });
    invertLookInput.addEventListener("change", () => {
      settings.invertLookY = invertLookInput.checked;
      save();
    });
  }

  syncUi();
  return { settings, bind, save, syncUi };
}
