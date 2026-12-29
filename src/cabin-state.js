const CABIN_DOORS = Object.freeze(["entry", "storeroom"]);

function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && typeof snapshot.entryDoorOpen === "boolean"
    && typeof snapshot.storeroomDoorOpen === "boolean"
    && typeof snapshot.recordRead === "boolean";
}

export function createCabinState(initialSnapshot = null) {
  let state = { entryDoorOpen: false, storeroomDoorOpen: false, recordRead: false };
  if (initialSnapshot && validSnapshot(initialSnapshot)) state = { ...initialSnapshot };
  function setDoor(doorId, open) {
    if (!CABIN_DOORS.includes(doorId) || typeof open !== "boolean") return false;
    const key = doorId === "entry" ? "entryDoorOpen" : "storeroomDoorOpen";
    if (state[key] === open) return false;
    state[key] = open;
    return true;
  }
  function markRecordRead() {
    if (state.recordRead) return false;
    state.recordRead = true;
    return true;
  }
  function restore(snapshot) {
    if (!validSnapshot(snapshot)) return false;
    state = { ...snapshot };
    return true;
  }
  return Object.freeze({ setDoor, markRecordRead, restore, getSnapshot: () => ({ ...state }) });
}
