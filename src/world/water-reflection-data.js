import {WATER_Y} from "./water-layout.js";
import {PUDDLE_TILE_METRES,puddleSurfaceSample} from "./rain-surface-data.js";

export const REFLECTION_LIMITS=Object.freeze({
 width:256,height:144,refreshSeconds:.20,teleportDistance:3,treeCount:80,treeRange:45,
 archTriangles:8000,archDraws:20,archRange:32
});
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export const waterFresnel=cosine=>.0204+.9796*(1-clamp(cosine))**5;
export function reflectionRefreshDue(previous,position,elapsed){
 return !previous||elapsed<previous.elapsed||elapsed-previous.elapsed>=REFLECTION_LIMITS.refreshSeconds||
   Math.hypot(position.x-previous.x,position.z-previous.z)>REFLECTION_LIMITS.teleportDistance;
}
// Keep the low update cadence visually stable: old projected radiance is
// smoothly replaced by ordinary PBR during quick motion or a camera turn.
export function reflectionConfidence(previous,position,forward){
 if(!previous)return 0;
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 const distance=Math.hypot(position.x-previous.x,position.z-previous.z);
 const dot=forward.x*previous.dx+forward.y*previous.dy+forward.z*previous.dz;
 return (1-smooth((distance-.24)/2.1))*smooth((dot-.65)/.30);
}
const defaultPuddle=(x,z)=>puddleSurfaceSample(x/PUDDLE_TILE_METRES,z/PUDDLE_TILE_METRES)[0];
// One local horizontal reflection plane per update. A projected reflection is
// used only on fragments coplanar to this selected surface; hills retain IBL.
export function chooseReflectionPlane({position,forward,terrain,shore,wet=0,detail=1,puddle=defaultPuddle}){
 if(detail!==2||!position||!forward||![position.x,position.y,position.z,forward.x,forward.y,forward.z].every(Number.isFinite)
   ||position.z>=400||forward.y>.28)return null;
 const x=position.x,z=position.z,ground=terrain(x,z);
 if(position.y-ground>5.5)return null;
 const horizontal=Math.hypot(forward.x,forward.z);
 const fx=horizontal>.05?forward.x/horizontal:0,fz=horizontal>.05?forward.z/horizontal:-1;
 let water=null,basin=null;
 const flat=(x,z,h)=>Math.max(Math.abs(terrain(x+.65,z)-h),Math.abs(terrain(x-.65,z)-h),
   Math.abs(terrain(x,z+.65)-h),Math.abs(terrain(x,z-.65)-h))<.075;
 for(const d of [1.1,2.4,4,6,9,13,18])for(const offset of [0,-1.15,1.15,-2.8,2.8]){
  const cx=x+fx*d-fz*offset,cz=z+fz*d+fx*offset;
  const shoreDist=shore(cx,cz),score=d+Math.abs(offset)*1.1;
  if(shoreDist<-.5&&(!water||score<water.score))water={kind:"water",y:WATER_Y,score};
  if(wet>.12&&d<=9&&shoreDist>.35&&(!basin||score<basin.score)&&puddle(cx,cz)>.52){
   const h=terrain(cx,cz);
   if(position.y-h>.12&&flat(cx,cz,h))basin={kind:"puddle",y:h,score};
  }
 }
 if(water&&(!basin||water.score<basin.score+1.6))return water;
 return basin;
}
