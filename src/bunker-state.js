function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && typeof snapshot.keycardFound === "boolean"
    && typeof snapshot.labDoorOpen === "boolean"
    && typeof snapshot.reportRead === "boolean"
    && typeof snapshot.powerRestored === "boolean"
    && (!snapshot.labDoorOpen || snapshot.keycardFound)
    && (!snapshot.powerRestored || (snapshot.labDoorOpen && snapshot.reportRead));
}

export function createBunkerState(initialSnapshot = null) {
  let state = { keycardFound: false, labDoorOpen: false, reportRead: false, powerRestored: false };
  if (initialSnapshot && validSnapshot(initialSnapshot)) state = { ...initialSnapshot };

  function markKeycardFound() {
    if (state.keycardFound) return false;
    state.keycardFound = true;
    return true;
  }
  function setLabDoorOpen(open) {
    if (typeof open !== "boolean" || (open && !state.keycardFound) || state.labDoorOpen === open
      || (!open && state.powerRestored)) return false;
    state.labDoorOpen = open;
    return true;
  }
  function markReportRead() {
    if (!state.labDoorOpen || state.reportRead) return false;
    state.reportRead = true;
    return true;
  }
  function setPowerRestored(restored) {
    if (typeof restored !== "boolean" || (restored && (!state.labDoorOpen || !state.reportRead))
      || state.powerRestored === restored) return false;
    state.powerRestored = restored;
    return true;
  }
  function restore(snapshot) {
    if (!validSnapshot(snapshot)) return false;
    state = { ...snapshot };
    return true;
  }
  return Object.freeze({
    markKeycardFound, setLabDoorOpen, markReportRead, setPowerRestored, restore,
    getSnapshot: () => ({ ...state }),
  });
}
