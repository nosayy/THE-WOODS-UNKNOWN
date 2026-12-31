// Render-only LOD; never affects snapshots, actor health/visibility, spotting,
// torch attachment, pose selection or mixer cadence. Invalid inputs retain
// full data. Rain/fog and Low use a shorter distance budget.
export function createResearcherRenderDetail(){
 let far=false;
 return Object.freeze({select({distance,low=false,limitedVisibility=false}={}){
  if(!Number.isFinite(distance)||distance<0){far=false;return 'full';}
  const shorter=low===true||limitedVisibility===true;
  const near=shorter?16:18,threshold=shorter?20:24;
  if(distance<=near)far=false;
  else if(distance>=threshold)far=true;
  return far?'far':'full';
 }});
}
