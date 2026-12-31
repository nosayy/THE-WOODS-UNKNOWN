// Fixed authored layout around the original evidence anchors; no changes
// to random world generation, story IDs, or the route beyond the clearing.
const freeze=Object.freeze;
export const INTRO_CAMP=freeze({
  shelter:freeze({x:3.45,z:-28.9,width:5.7,depth:7.7,eave:2.24,ridge:3.10}),
  tent:freeze({x:8.25,z:-27.65,width:2.85,depth:2.95,height:1.75}),
  hearth:freeze({x:8.20,z:-31.25,radius:.72}),
  stool:freeze({x:3.60,z:-26.43,width:.46,depth:.46}),
  cargo:freeze({x:8.15,z:-33.45,width:1.55,depth:.85}),
});
export function campPosts(){
  const s=INTRO_CAMP.shelter;
  return [-1,1].flatMap(a=>[-1,1].map(b=>[s.x+a*(s.width/2-.16),s.z+b*(s.depth/2-.18)]));
}
export function campColliders(radius){
  const {tent,hearth,cargo,stool}=INTRO_CAMP;
  const box=(x,z,w,d)=>({type:"box",minX:x-w/2-radius,maxX:x+w/2+radius,minZ:z-d/2-radius,maxZ:z+d/2+radius});
  return [
    ...campPosts().map(([x,z])=>box(x,z,.13,.13)),
    box(tent.x,tent.z,tent.width,tent.depth),
    box(hearth.x,hearth.z,hearth.radius*2,hearth.radius*2),
    box(cargo.x,cargo.z,cargo.width,cargo.depth),
    box(stool.x,stool.z,stool.width,stool.depth),
  ];
}
// Deterministic closest exit for a legacy save inside a new solid.
export function campRecoveryCandidates(c,x,z){
  const margin=.15;
  return [
    [c.minX-margin,z],[c.maxX+margin,z],[x,c.minZ-margin],[x,c.maxZ+margin],
    [c.minX-margin,c.minZ-margin],[c.maxX+margin,c.maxZ+margin]
  ].sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z));
}
