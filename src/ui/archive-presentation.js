// Display projection only. Save/network evidence IDs and reward mechanics stay
// canonical. Never manufacture cards for things the player hasn't recovered.
export function visibleArchiveEntries(entries, discovered, supplements=[]){
  const found=new Set(discovered);
  const visible=new Map();
  for(const entry of entries)if(found.has(entry.id))visible.set(entry.id,entry);
  for(const entry of supplements)if(!visible.has(entry.id))visible.set(entry.id,entry);
  return [...visible.values()];
}
export function showDeferredArchiveReward(objective){
  return objective?.status==='completed' && objective.rewardClaimed===false;
}
