import {ROCK_RELIEF_BASE64} from './rock-relief-data.js';
export function scanRockVariant(x,z,yaw=0){
  // Stable independently of the placement RNG (collider layout unchanged).
  let v=(Math.floor(x*19)^Math.imul(Math.floor(z*23),0x9e3779b1)^Math.imul(Math.floor(yaw*17),0x85ebca6b))>>>0;
  v^=v>>>16;return (v>>>0)%6;
}
// Distance to batch bounding envelope, not center alone. Hysteresis prevents
// flicker at cell boundaries while preserving actual scans in every level.
export function scanRockLevel(distance,detail=1,small=false,previous=2){
  if(!Number.isFinite(distance))return 2;
  const near=detail===2?24:16,mid=detail===0?20:detail===2?42:28;
  // Low never allocates a high scan. Small pieces preserve scanned shape
  // with medium detail only while nearby, and use low throughout Low.
  if(detail===0)return !small&&distance<mid-(previous===2?3:0)?1:2;
  if(small)return distance<(detail===2?18:12)-(previous===2?2:0)?1:2;
  if(previous===0&&distance<near+3)return 0;
  if(distance<near-(previous===0?0:2))return 0;
  if(previous===1&&distance<mid+5)return 1;
  return distance<mid-(previous===2?3:0)?1:2;
}
const height=Uint8Array.from(atob(ROCK_RELIEF_BASE64),c=>c.charCodeAt(0));
export function scanRockRelief(u,v){
 const unit=x=>x-Math.floor(x),x=unit(u)*64,y=unit(v)*64,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const get=(a,b)=>height[(b&63)*64+(a&63)]/255;
 return (get(ix,iy)*(1-fx)+get(ix+1,iy)*fx)*(1-fy)+(get(ix,iy+1)*(1-fx)+get(ix+1,iy+1)*fx)*fy;
}
