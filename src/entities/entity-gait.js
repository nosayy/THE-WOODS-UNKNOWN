// Authored low-paw stance velocity (m/s at unscaled GLB; sampled at 30 Hz).
// Walk/run/crawl stance moves backward, Retreat moves forward. Scaling the
// cadence by fitted dimensions cancels the real ground velocity of a planted
// paw. It does not alter movement, attack timing or collision.
const STANCE_SPEED=Object.freeze({Walk:.789,Run:2.331,Crawl:.221,Retreat:.506});
export function predatorGaitSpeed(name,scale){
 return Number.isFinite(scale)&&scale>0&&Object.hasOwn(STANCE_SPEED,name)?STANCE_SPEED[name]*scale:null;
}

// Presentation-only locally sampled slope for the fitted quadruped. Do not
// tilt authoritative geometry, hits, or the camera; avoid extreme terrain
// seams by clamping to a natural lean.
export function predatorGroundPose({x,z,yaw,floorAt}={}){
 if(![x,z,yaw].every(Number.isFinite)||typeof floorAt!=='function')return {pitch:0,roll:0};
 const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
 const front=floorAt(x+fx*.9,z+fz*.9),rear=floorAt(x-fx*.9,z-fz*.9);
 const right=floorAt(x+rx*.42,z+rz*.42),left=floorAt(x-rx*.42,z-rz*.42);
 if(![front,rear,right,left].every(Number.isFinite))return {pitch:0,roll:0};
 const bounded=v=>Math.max(-.23,Math.min(.23,v));
 return {pitch:bounded(-Math.atan2(front-rear,1.8))||0,roll:bounded(Math.atan2(right-left,.84))||0};
}
