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
