const CABIN_DOORS = Object.freeze(["entry", "storeroom"]);

function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && typeof snapshot.entryDoorOpen === "boolean"
    && typeof snapshot.storeroomDoorOpen === "boolean"
    && typeof snapshot.recordRead === "boolean"
    && (snapshot.storeroomKeyFound === undefined || typeof snapshot.storeroomKeyFound === "boolean");
}

export function createCabinState(initialSnapshot = null) {
  let state = { entryDoorOpen: false, storeroomDoorOpen: false, recordRead: false, storeroomKeyFound: false };
  if (initialSnapshot && validSnapshot(initialSnapshot)) state = { ...state, ...initialSnapshot };
  function setDoor(doorId, open) {
    if (!CABIN_DOORS.includes(doorId) || typeof open !== "boolean") return false;
    if (doorId === "storeroom" && open && !state.storeroomKeyFound) return false;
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
  function markKeyFound() {
    if (state.storeroomKeyFound) return false;
    state.storeroomKeyFound = true;
    return true;
  }
  function restore(snapshot) {
    if (!validSnapshot(snapshot)) return false;
    state = { ...state, ...snapshot, storeroomKeyFound: snapshot.storeroomKeyFound === true };
    return true;
  }
  return Object.freeze({ setDoor, markRecordRead, markKeyFound, restore, getSnapshot: () => ({ ...state }) });
}
