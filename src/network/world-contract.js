import {validRunProfile} from "../core/run-profile.js";
// Canonical v8 shared world data contract for the network, host world and
// checkpoint boundary. Strict wire checks remain stricter than local saves.
export const WORLD_LIMITS=Object.freeze({maxWorldItems:128,maxWorldDoors:64,maxUnlockedAreas:32});
export const QUEST_STAGE_IDS=Object.freeze(["find_notebook","follow_tracks","tracks_end","entity_encounter","stalking","caught"]);
export const ENTITY_STATES=Object.freeze(["dormant","roaming","listening","investigating","chasing","attacking","retreating","defeated"]);
const WORLD_ID=/^[a-z0-9][a-z0-9_-]{0,47}$/;
const KEYS=["revision","collectedPickups","doors","unlockedAreas","mainQuestStage","sideQuestProgress","entityState","profile"];
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const plain=v=>record(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const id=v=>typeof v==="string"&&WORLD_ID.test(v);
const ids=(v,max)=>Array.isArray(v)&&v.length<=max&&v.every(id)&&new Set(v).size===v.length;
export function validWorldChange(kind,targetId,value){
 if(!id(targetId))return false;
 switch(kind){
  case "pickup_collected":case "area_unlocked":return value===undefined;
  case "door_state_changed":return typeof value==="boolean";
  case "quest_stage_changed":return value===undefined&&QUEST_STAGE_IDS.includes(targetId);
  case "quest_progress_changed":return targetId==="side"&&Number.isInteger(value)&&value>=1&&value<=3;
  case "entity_state_changed":return targetId==="forest-entity"&&ENTITY_STATES.includes(value);
  default:return false;
 }
}
export function validSharedWorldSnapshot(s,{wire=false}={}){
 if(!record(s)||(wire&&(!plain(s)||!Object.keys(s).every(k=>KEYS.includes(k)))))return false;
 return (wire?validRunProfile(s.profile):(s.profile===undefined||validRunProfile(s.profile)))&&Number.isSafeInteger(s.revision)&&s.revision>=0
   &&ids(s.collectedPickups,WORLD_LIMITS.maxWorldItems)
   &&(wire?plain(s.doors):record(s.doors))
   &&Object.keys(s.doors).length<=WORLD_LIMITS.maxWorldDoors
   &&Object.entries(s.doors).every(([key,open])=>id(key)&&typeof open==="boolean")
   &&ids(s.unlockedAreas,WORLD_LIMITS.maxUnlockedAreas)
   &&QUEST_STAGE_IDS.includes(s.mainQuestStage)
   &&Number.isInteger(s.sideQuestProgress)&&s.sideQuestProgress>=0&&s.sideQuestProgress<=3
   &&ENTITY_STATES.includes(s.entityState);
}

export function createEmptySharedWorldSnapshot({unlockedAreas=[],mainQuestStage="find_notebook",sideQuestProgress=0,entityState="dormant",profile}={}){
 return {revision:0,collectedPickups:[],doors:{},unlockedAreas:[...unlockedAreas],mainQuestStage,sideQuestProgress,entityState,...(profile===undefined?{}:{profile:{...profile}})};
}
