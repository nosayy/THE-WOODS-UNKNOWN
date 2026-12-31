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
    // The original wheel was a permanent one-way unlock. A false remote
    // command must not lower a slab onto a player or trap the other side.
    if (open !== true || !state.recordRead || state.gateOpen) return false;
    state.gateOpen = true;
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

// Distinct accessible sides, with the original front wheel unchanged and a
// rear emergency release for legacy snapshots that contain a closed gate.
export const CAVE_GATE_CONTROLS=Object.freeze({
 front:Object.freeze({x:-32.2,z:-31.85,radius:2.3}),
 rear:Object.freeze({x:-36.1,z:-34.2,radius:1.35}),
});
export function canOpenCaveGate(state,actor,undergroundZ,clear){
 if(!state?.recordRead||state.gateOpen||!actor||![actor.x,actor.y,actor.z,undergroundZ].every(Number.isFinite)
   ||actor.y<.5||actor.y>2.7||typeof clear!=="function")return false;
 const side=actor.x>=-34.17?"front":actor.x<=-35.55?"rear":null;
 if(!side)return false;
 const p=CAVE_GATE_CONTROLS[side],z=p.z+undergroundZ;
 return Math.hypot(actor.x-p.x,actor.z-z)<=p.radius+.02&&clear(actor.x,actor.z,p.x,z);
}
