const CABIN_DOORS=Object.freeze(["entry","storeroom"]);
export const CABIN_PUZZLE_TARGETS=Object.freeze({
  "cabin-tool":Object.freeze({x:-2.28,y:1.28,z:.75,radius:1.65}),
  "cabin-case-latch":Object.freeze({x:1.79,y:1.04,z:1.76,radius:1.55}),
  "cabin-case-lid":Object.freeze({x:1.94,y:1.10,z:1.76,radius:1.55}),
  "cabin-key":Object.freeze({x:1.94,y:.99,z:1.76,radius:1.65}),
  "cabin-route-map":Object.freeze({x:-1.65,y:1.12,z:-1.55,radius:1.8}),
});
const initial=()=>({entryDoorOpen:false,storeroomDoorOpen:false,recordRead:false,storeroomKeyFound:false,
  toolFound:false,caseUnlatched:false,caseOpen:false,routeRead:false});
function normalize(snapshot){
  if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot)
    ||!["entryDoorOpen","storeroomDoorOpen","recordRead"].every(k=>typeof snapshot[k]==="boolean")
    ||snapshot.storeroomKeyFound!==undefined&&typeof snapshot.storeroomKeyFound!=="boolean")return null;
  const puzzle=["toolFound","caseUnlatched","caseOpen","routeRead"];
  const modern=puzzle.some(k=>snapshot[k]!==undefined);
  if(modern&&!puzzle.every(k=>typeof snapshot[k]==="boolean"))return null;
  const key=snapshot.storeroomKeyFound===true||(!modern&&snapshot.storeroomDoorOpen);
  const state={entryDoorOpen:snapshot.entryDoorOpen,storeroomDoorOpen:snapshot.storeroomDoorOpen,recordRead:snapshot.recordRead,
    storeroomKeyFound:key,toolFound:modern?snapshot.toolFound:key,caseUnlatched:modern?snapshot.caseUnlatched:key,
    caseOpen:modern?snapshot.caseOpen:key,routeRead:modern?snapshot.routeRead:false};
  if(state.caseUnlatched&&!state.toolFound||state.caseOpen&&!state.caseUnlatched
    ||state.storeroomKeyFound&&!state.caseOpen||state.storeroomDoorOpen&&!state.storeroomKeyFound
    ||state.routeRead&&!state.storeroomKeyFound)return null;
  return state;
}
export function validCabinSnapshot(snapshot){return Boolean(normalize(snapshot));}
export function cabinStateFromWorld(snapshot){
  const pickups=snapshot?.collectedPickups??[],doors=snapshot?.doors??{};
  const key=pickups.includes("cabin-key")||doors["cabin-storeroom-door"]===true;
  return {entryDoorOpen:doors["cabin-entry-door"]===true,storeroomDoorOpen:doors["cabin-storeroom-door"]===true,
    recordRead:pickups.includes("cabin-record"),storeroomKeyFound:key,
    toolFound:key||pickups.includes("cabin-tool"),caseUnlatched:key||doors["cabin-case-latch"]===true,
    caseOpen:key||doors["cabin-case-lid"]===true,routeRead:key&&pickups.includes("cabin-route-map")};
}
export function canCabinPuzzleAction(state,id,actor,village){
  const target=CABIN_PUZZLE_TARGETS[id];
  if(!target||!actor||!village||![actor.x,actor.z,village.x,village.z].every(Number.isFinite))return false;
  const x=actor.x-village.x,z=actor.z-village.z;
  if(Math.abs(x)>=2.48||Math.hypot(x-target.x,z-target.z)>target.radius)return false;
  const rear=id==="cabin-route-map";
  if(rear?!(z<-.19&&z>-2.45):!(z>-.12&&z<2.45))return false;
  switch(id){
    case "cabin-tool":return !state.toolFound;
    case "cabin-case-latch":return state.toolFound&&!state.caseUnlatched;
    case "cabin-case-lid":return state.caseUnlatched&&!state.caseOpen;
    case "cabin-key":return state.caseOpen&&!state.storeroomKeyFound;
    case "cabin-route-map":return state.storeroomDoorOpen&&state.storeroomKeyFound&&!state.routeRead;
    default:return false;
  }
}
export function cabinPuzzleObjective(state,areas){
  if(!Array.isArray(areas)||!areas.includes("story-cabin-record")||areas.includes("story-cave-record")||state.routeRead)return null;
  if(!state.toolFound)return "NÁJDI SERVISNÝ NÁSTROJ NA STENE OPROTI RÁDIU.";
  if(!state.caseUnlatched)return "UVOĽNI ZASEKNUTÚ ZÁPADKU KUFRÍKA PRI RÁDIU.";
  if(!state.caseOpen)return "ODKLOP VEKO SERVISNÉHO KUFRÍKA.";
  if(!state.storeroomKeyFound)return "VYBER KĽÚČ OD SKLADU Z KUFRÍKA.";
  if(!state.storeroomDoorOpen)return "OTVOR DVERE DO SKLADU.";
  return "V SKLADE NÁJDI MAPU LESNEJ TRASY.";
}
export function createCabinState(initialSnapshot=null){
  let state=normalize(initialSnapshot)??initial();
  function setDoor(doorId,open){
    if(!CABIN_DOORS.includes(doorId)||typeof open!=="boolean"||doorId==="storeroom"&&open&&!state.storeroomKeyFound)return false;
    const key=doorId==="entry"?"entryDoorOpen":"storeroomDoorOpen";
    if(state[key]===open)return false;state[key]=open;return true;
  }
  function mark(key,prerequisite=true){if(!prerequisite||state[key])return false;state[key]=true;return true;}
  function restore(snapshot){const next=normalize(snapshot);if(!next)return false;state=next;return true;}
  return Object.freeze({setDoor,markRecordRead:()=>mark("recordRead"),markToolFound:()=>mark("toolFound"),
    unlatchCase:()=>mark("caseUnlatched",state.toolFound),openCase:()=>mark("caseOpen",state.caseUnlatched),
    markKeyFound:()=>mark("storeroomKeyFound",state.caseOpen),markRouteRead:()=>mark("routeRead",state.storeroomDoorOpen),
    restore,getSnapshot:()=>({...state})});
}
