window.checkNavigation=async()=>{
 const {villageOffsets}=await import('./world-v2/valley.js');
 const rows=[],cases=[{id:'story',x:village.x,z:village.z},...sites.filter(s=>['hut','settlement'].includes(s.kind)&&s.id!=='valley-outpost'),...villageOffsets.map(([dx,dz],i)=>({id:'village-'+i,x:village.x+dx,z:village.z+dz}))];
 setCabinDoorVisual('entry',true);setCabinDoorVisual('storeroom',true);
 for(const {id,x,z} of cases){
  for(const s of [-1,1]){
    const a={x:x+s*2.7,z:z+4.4},b={x,z:z+.7};
    if(isBlocked(a.x,a.z)||isBlocked(b.x,b.z)){rows.push({id,s,blocked:true});continue;}
    const points=entityNavigator.hasClearPath(a.x,a.z,b.x,b.z)?[b]:entityNavigator.findPath(a.x,a.z,b.x,b.z);
    const valid=points.length>0&&[...points,b].every((q,i)=>{const prev=i?points[i-1]:a;return entityNavigator.hasClearPath(prev.x,prev.z,q.x,q.z)});
    rows.push({id,s,valid,points:points.length});
  }
 }
 return rows;
};
