function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && typeof snapshot.gateOpen === "boolean"
    && typeof snapshot.recordRead === "boolean"
    && typeof snapshot.crystalFound === "boolean";
}

export function createCaveState(initialSnapshot = null) {
  let state = { gateOpen: false, recordRead: false, crystalFound: false };
  if (initialSnapshot && validSnapshot(initialSnapshot)) state = { ...initialSnapshot };

  function markRecordRead() {
    if (state.recordRead) return false;
    state.recordRead = true;
    return true;
  }

  function setGateOpen(open) {
    if (typeof open !== "boolean" || (open && !state.recordRead) || state.gateOpen === open) return false;
    state.gateOpen = open;
    return true;
  }

  function markCrystalFound() {
    if (state.crystalFound) return false;
    state.crystalFound = true;
    return true;
  }

  function restore(snapshot) {
    if (!validSnapshot(snapshot) || (snapshot.gateOpen && !snapshot.recordRead)) return false;
    state = { ...snapshot };
    return true;
  }

  return Object.freeze({
    markRecordRead,
    setGateOpen,
    markCrystalFound,
    restore,
    getSnapshot: () => ({ ...state }),
  });
}
