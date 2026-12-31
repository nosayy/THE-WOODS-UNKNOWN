// Phosphor markings of the mine rescue route, not a waypoint for the story.
// Nearest exit in the current stone-gate section; the mine exit exists only
// beyond the gate (the game still validates every physical passage lock).
export function emergencyExitFor(x,undergroundZ){
 return x> -34.8?{id:'shadow-cave-out',x:-16,z:undergroundZ-35.7}:{id:'mine-cavern-out',x:-42,z:undergroundZ-36};
}
export function emergencyRouteMarkers(undergroundZ){
 if(!Number.isFinite(undergroundZ))throw new TypeError('Invalid underground level');
 return [-18,-21,-24,-27,-30,-33,-37,-39,-44.5,-48,-52,-57,-61,-66,-70,-74].map(x=>{
  const goal=emergencyExitFor(x,undergroundZ);
  return Object.freeze({x,z:undergroundZ-34.2,direction:Math.sign(goal.x-x)});
 });
}
// Pure original charge rule: never fabricate energy, only use it when the
// game is active and the light is on. The mineral pocket costs 2.15 times more.
export function drainCharge(charge,delta,{active,on,inPocket=false,rate}={}){
 if(!Number.isFinite(charge)||charge<=0)return 0;
 if(!active||!on||!Number.isFinite(delta)||delta<=0||!Number.isFinite(rate)||rate<=0)return charge;
 return Math.max(0,charge-rate*delta*(inPocket?2.15:1));
}
// A faded phosphor coating blends into the stone under direct torch light;
// only its faint stored glow matters in darkness. Keep the extra draw out of
// the normal flashlight-on mobile budget.
export const emergencyRouteVisible=({underground,flashlightOn})=>underground===true&&flashlightOn===false;
