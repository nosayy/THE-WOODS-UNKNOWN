const WALK=Object.freeze({eyeHeight:1.68,speed:3.65,noise:.42,interval:.52,sightMultiplier:1});
const CROUCH=Object.freeze({eyeHeight:1.02,speed:1.65,noise:.13,interval:.82,sightMultiplier:.64});
const LIT_CROUCH=Object.freeze({...CROUCH,sightMultiplier:1});
// Local movement and replicated gait consume the same input intent.
export function sprintIntent(crouching,keyboard,touch,gamepad){
  return !crouching&&Boolean(keyboard||touch||gamepad);
}
export function stanceProfile(crouching,flashlightOn=false){
  return crouching?(flashlightOn?LIT_CROUCH:CROUCH):WALK;
}
export function stepStanceHeight(current,target,delta){
  if(![current,target,delta].every(Number.isFinite)||delta<=0)return current;
  const step=Math.min(delta,.1)*7;
  return current+Math.sign(target-current)*Math.min(Math.abs(target-current),step);
}
// Compute horizontal ray interval through the physical (not radius-expanded)
// box. A standing eye can see above it; a crouched eye may be occluded.
export function lowCoverBlocksSight(cover,source,target){
  if(![cover.minX,cover.maxX,cover.minZ,cover.maxZ,cover.top,source.x,source.y,source.z,target.x,target.y,target.z].every(Number.isFinite))return false;
  let enter=0,exit=1;
  for(const [a,b,min,max] of [[source.x,target.x,cover.minX,cover.maxX],[source.z,target.z,cover.minZ,cover.maxZ]]){
    const d=b-a;
    if(Math.abs(d)<1e-8){if(a<min||a>max)return false;continue;}
    const t1=(min-a)/d,t2=(max-a)/d;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
    if(enter>exit)return false;
  }
  const elevation=t=>source.y+(target.y-source.y)*t;
  return Math.min(elevation(enter),elevation(exit))<=cover.top;
}
