// The ecological field is independent of the obstacle RNG and save coordinates.
const sat=n=>Math.max(0,Math.min(1,n));
export function seedAt(x,z,k=0){
 let n=Math.imul(Math.round(x*101)+k*1973,0x45d9f3b)^Math.imul(Math.round(z*83)-k*317,0x27d4eb2d);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
export function woodlandPatch(x,z,h,bank,shade){
 const slope=sat(h/31),light=1-sat(shade);
 const vein=Math.sin(x*.217+z*.37+1.3*Math.sin(x*.17))*.25+Math.cos(z*.173-x*.241)*.25;
 const wet=sat(.30+vein+.53*sat(1-bank/13)+.29*shade-.44*slope);
 const seed=seedAt(x,z);
 const pioneer=light>.62&&wet>.35;
 return {wet,light,variant:pioneer?2:wet>.59||slope>.5?0:1,
  width:.86+.28*seed+.17*wet,height:.77+.34*seedAt(x,z,3)+.19*shade,
  lean:(seedAt(x,z,1)-.5)*(.08+.058*light),cohort:seed<.52+.22*wet};
}
export function floorScatter(i,j,env){
 const x=(i+.13+.74*seedAt(i,j,6))*1.65,z=(j+.16+.68*seedAt(i,j,7))*1.65;
 const trail=env.trail(x,z),bank=env.shore(x,z);
 if(trail<.75||bank<.16||!env.allowed(x,z))return null;
 const h=env.height(x,z);
 const field=woodlandPatch(x,z,h,bank,env.shade(x,z));
 const pick=seedAt(i,j,5),path=trail<2.6;
 const kind=bank<1.6?'gravel':path?'litter':pick<.16?'fall':pick<.30?'litter':field.cohort?'sedge':'gravel';
 const scale=(.65+seedAt(i,j,23)*.59)*(path?.77:1);
 return {x,z,y:h,kind,scale,yaw:seedAt(i,j,43)*Math.PI*2,wet:field.wet};
}
// The CPU bound includes the next player movement between pool refreshes.
export function patchRadius(detail){return [10,14,18][detail]??14;}
