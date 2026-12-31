// Fixed world supplies keep their original checkpoint and network indices.
// Only spent, non-quest dynamic batteries may be reused or compacted.
export const MAX_BATTERY_PICKUPS=50;
export function findBatteryDropSlot(pickups,fixedCount,max=MAX_BATTERY_PICKUPS){
 if(!Array.isArray(pickups)||!Number.isInteger(fixedCount)||fixedCount<0||fixedCount>pickups.length)return null;
 for(let i=fixedCount;i<pickups.length&&i<max;i++){
  if(pickups[i]?.collected===true&&pickups[i].countsForQuest===false)return i;
 }
 return pickups.length<max?pickups.length:null;
}
const isBatteryRow=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&typeof p.collected==='boolean'&&typeof p.countsForQuest==='boolean';
// The older game serialized every discarded-and-recollected copy. Recover
// oversized saves without deleting an active item, a quest supply, or a
// fixed ID. Remap the optional stale shared ID list only for known rows.
export function normalizeOversizedBatteryCheckpoint(snapshot,fixedCount,legacyFixedCount=4,max=MAX_BATTERY_PICKUPS){
 const world=snapshot?.world,rows=world?.pickups;
 if(!Array.isArray(rows)||!Number.isInteger(fixedCount)||fixedCount<1)return snapshot;
 const legacy=world.layoutVersion!==2&&(world.medkits?.length??0)<=3;
 const prefix=legacy?Math.min(fixedCount,legacyFixedCount):fixedCount;
 const extraLegacySlots=legacy&&rows.length>prefix?fixedCount-prefix:0;
 if(rows.length+extraLegacySlots<=max)return snapshot;
 if(rows.length<prefix||!rows.every(isBatteryRow))return snapshot;
 const keep=[],remap=new Map();
 for(let i=0;i<rows.length;i++){
  const p=rows[i];
  if(i>=prefix&&p.collected&&!p.countsForQuest)continue;
  remap.set(i,keep.length);keep.push({...p});
 }
 if(keep.length+extraLegacySlots>max)return snapshot;
 const story=world.story;
 let newStory=story;
 if(Array.isArray(story?.coopWorldSnapshot?.collectedPickups)){
  const shared=story.coopWorldSnapshot;
  const ids=shared.collectedPickups.flatMap(id=>{
   const match=typeof id==='string'?/^battery-(\d+)$/.exec(id):null;
   if(!match)return [id];
   const i=Number(match[1]);
   if(i>=rows.length)return [id]; // unrelated unknown IDs are not silently removed.
   if(!remap.has(i)||!rows[i].collected)return [];
   return [`battery-${remap.get(i)}`];
  });
  newStory={...story,coopWorldSnapshot:{...shared,collectedPickups:[...new Set(ids)]}};
 }
 return {...snapshot,world:{...world,pickups:keep,story:newStory}};
}

// Once old layouts have inserted their newly fixed supplies, the real
// restored array is authoritative. Rebuild only battery IDs, not evidence,
// other items, door flags or revision counters.
export function rebuildBatteryPickupIds(shared,rows){
 if(!shared||!Array.isArray(shared.collectedPickups)||!Array.isArray(rows))return shared;
 return {...shared,collectedPickups:[...shared.collectedPickups.filter(id=>!/^battery-\d+$/.test(id)),...rows.flatMap((p,i)=>p.collected?[`battery-${i}`]:[])]};
}
