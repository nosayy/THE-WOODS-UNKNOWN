// Shared geometry coordinates match the existing 26m traversal envelope.
export const WATER_Y=-.25;
export const WATER_TILE=12;
export function bridgePoint(bridge,u,v){
  const s=Math.sin(bridge.angle),c=Math.cos(bridge.angle);
  return {x:bridge.x+u*s+v*c,z:bridge.z-u*c+v*s};
}
// Three.js local +X rotates toward -Z, so negative yaw aligns width with +v.
export const bridgeYaw=bridge=>-bridge.angle;
export function waterDepth(height){return Math.max(0,Math.min(1,(WATER_Y-height)/.75));}
export function bankBlend(distance){return Math.max(0,1-Math.max(0,distance)/4.2)*Math.max(0,1+Math.min(0,distance)/2.5);}
// A tile is selected if one of the original 2m terrain vertices is submerged.
// This includes every submerged part of the linear triangle mesh; the real
// ground occludes the unused portions. No oversized sheet in dry regions.
export function waterTilePatches(terrain){
  const result=[];
  for(let px=-576;px<576;px+=96)for(let pz=-384;pz<384;pz+=96){
    const tiles=[];
    for(let x=px;x<px+96;x+=WATER_TILE)for(let z=pz;z<pz+96;z+=WATER_TILE){
      let visible=false;
      for(let dx=0;dx<=WATER_TILE&&!visible;dx+=2)for(let dz=0;dz<=WATER_TILE;dz+=2){if(terrain(x+dx,z+dz)<WATER_Y){visible=true;break;}}
      if(visible)tiles.push({x,z});
    }
    if(tiles.length)result.push({x:px+48,z:pz+48,tiles});
  }
  return result;
}
// A real landing on the west bank of the eastern Twin Lake. Start and end
// lie on dry ground and the lake respectively, independent of terrain LOD.
export const FISHER_PIER=Object.freeze({minX:126,maxX:142,z:159.55,halfWidth:1.10,height:.48,pathStartX:101,pathStartZ:154.4});
export const onFishingPier=(x,z)=>x>=FISHER_PIER.minX&&x<=FISHER_PIER.maxX&&Math.abs(z-FISHER_PIER.z)<FISHER_PIER.halfWidth;
export function pierPathDistance(x,z){
  const p=FISHER_PIER,dx=p.minX-p.pathStartX,dz=p.z-p.pathStartZ;
  const t=Math.max(0,Math.min(1,((x-p.pathStartX)*dx+(z-p.pathStartZ)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-p.pathStartX-t*dx,z-p.pathStartZ-t*dz);
}
export function waterAmbienceGain(distance,inside=false){
  if(inside||!Number.isFinite(distance))return 0;
  const t=Math.max(0,1-Math.max(0,distance)/18);return .19*t*t;
}
