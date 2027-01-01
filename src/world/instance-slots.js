// Fixed world transforms are immutable record identities. A visibility pass
// can preserve the unchanged prefix/slots rather than rewrite the GPU buffer.
export function syncInstanceSlots(previous,items,count,write){
 let first=-1,last=-1,changed=0;
 const countChanged=previous.length!==count;
 for(let i=0;i<count;i++){
  const item=items[i];
  if(previous[i]===item)continue;
  previous[i]=item;write(i,item);
  if(first<0)first=i;
  last=i;changed++;
 }
 previous.length=count;
 return {first,last,changed,countChanged};
}

// Accumulate pending ranges when a mesh was off-screen and Three has not
// uploaded its previous edits yet. One union avoids a list growing indefinitely.
export function queueInstanceUpload(attribute,change){
 if(!attribute||!change.changed)return;
 let first=change.first*attribute.itemSize,end=(change.last+1)*attribute.itemSize;
 for(const pending of attribute.updateRanges){
  first=Math.min(first,pending.start);end=Math.max(end,pending.start+pending.count);
 }
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(first,end-first);
 attribute.needsUpdate=true;
}

// Opaque alpha-tested meshes: order within the selected set is immaterial.
// Input contains unique records. The scratch Set lives only for this pass.
export function retainPlantOrder(previous,items,count,remaining){
 if(!previous.length||!count)return;
 remaining.clear();
 for(let i=0;i<count;i++)remaining.add(items[i]);
 for(let i=0;i<count;i++){
  const prior=previous[i];
  items[i]=remaining.delete(prior)?prior:null;
 }
 if(remaining.size){
  const next=remaining.values();
  for(let i=0;i<count;i++)if(items[i]===null)items[i]=next.next().value;
 }
 remaining.clear();
}
