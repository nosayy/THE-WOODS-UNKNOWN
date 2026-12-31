// Enclosed areas leave fewer escape lanes and contain story interactions.
// This changes pressure/quiet time only, never hit range or damage.
const ZONE_PACING=Object.freeze({
  forest:Object.freeze({maxPressure:16,releaseSeconds:30}),
  cabin:Object.freeze({maxPressure:12,releaseSeconds:36}),
  cave:Object.freeze({maxPressure:14,releaseSeconds:34}),
  facility:Object.freeze({maxPressure:13,releaseSeconds:36}),
});
export function encounterLocationProfile({cabin=false,inCave=false,inFacility=false}={},tuning=null){
  const base=inFacility?ZONE_PACING.facility:inCave?ZONE_PACING.cave:cabin?ZONE_PACING.cabin:ZONE_PACING.forest;
  return tuning?{maxPressure:base.maxPressure*tuning.pressure,releaseSeconds:base.releaseSeconds*tuning.quiet}:base;
}

// Macro pacing is independent of the entity's perception and movement.
// It never moves the entity or supplies an attack target.
export function createEncounterPacing({maxPressure=16,releaseSeconds=30}={}){
  if(!Number.isFinite(maxPressure)||maxPressure<=0||!Number.isFinite(releaseSeconds)||releaseSeconds<=0)throw new TypeError("Invalid encounter pacing");
  let remaining=0,pressure=0,protectedFor=0;
  function snapshot(){return {remaining,pressure,protectedFor,releasing:remaining>1e-8};}
  function release(seconds=releaseSeconds){remaining=Math.max(remaining,seconds);protectedFor=Math.min(remaining,2.5);pressure=0;return snapshot();}
  function update(delta,{active=false,engaged=false,attackBusy=false,provoked=false,profile=null}={}){
    const dt=Number.isFinite(delta)?Math.min(.1,Math.max(0,delta)):0;
    if(!active)return snapshot();
    if(remaining>1e-8){
      remaining=Math.max(0,remaining-dt);protectedFor=Math.max(0,protectedFor-dt);
      if(remaining<1e-8 || (provoked&&protectedFor<1e-8&&!attackBusy)){remaining=0;protectedFor=0;}
      return snapshot();
    }
    const limit=Number.isFinite(profile?.maxPressure)&&profile.maxPressure>0?Math.min(profile.maxPressure,maxPressure*1.25):maxPressure;
    const quiet=Number.isFinite(profile?.releaseSeconds)&&profile.releaseSeconds>0?Math.min(profile.releaseSeconds,120):releaseSeconds;
    pressure=Math.min(limit,Math.max(0,pressure+(engaged?dt:-dt*.5)));
    if(pressure>=limit-1e-8&&!attackBusy)return release(quiet);
    return snapshot();
  }
  function validate(s){return s===undefined||Boolean(s&&Number.isFinite(s.remaining)&&s.remaining>=0&&s.remaining<=120&&Number.isFinite(s.pressure)&&s.pressure>=0&&s.pressure<=maxPressure*1.25&&(s.protectedFor===undefined||Number.isFinite(s.protectedFor)&&s.protectedFor>=0&&s.protectedFor<=Math.min(s.remaining,2.5)+1e-8));}
  function restore(s){if(!validate(s))return false;remaining=s?.remaining??0;pressure=s?.pressure??0;protectedFor=s?.protectedFor??Math.min(remaining,2.5);return true;}
  return Object.freeze({update,release,snapshot,validate,restore,reset:()=>restore(undefined)});
}

// Select a connected local waypoint. No teleport, no target/damage authority.
// Retreat prefers directions which gain distance from the last nearby threat.
export function chooseRoamWaypoint({x,z,heading,awayFrom=null,isBlocked,hasClearPath}={}){
  if(![x,z,heading].every(Number.isFinite)||typeof isBlocked!=="function"||typeof hasClearPath!=="function")return null;
  const retreat=awayFrom&&[awayFrom.x,awayFrom.z].every(Number.isFinite);
  const base=retreat?Math.atan2(x-awayFrom.x,z-awayFrom.z):heading;
  const initialDistance=retreat?Math.hypot(x-awayFrom.x,z-awayFrom.z):0;
  for(const distance of retreat?[9,5,2.5]:[7,4,2]){
    for(const angle of [0,.45,-.45,.9,-.9,1.45,-1.45,Math.PI/2,-Math.PI/2,2.2,-2.2,Math.PI]){
      const tx=x+Math.sin(base+angle)*distance,tz=z+Math.cos(base+angle)*distance;
      if(retreat&&Math.hypot(tx-awayFrom.x,tz-awayFrom.z)<initialDistance+.7)continue;
      if(!isBlocked(tx,tz)&&hasClearPath(x,z,tx,tz))return {x:tx,z:tz};
    }
  }
  // Narrow ravines/doors can forbid a straight-away direction. A sideways
  // connected step is preferable to a motionless retreat.
  if(retreat){
    for(const distance of [2.5,1.4,.8])for(const offset of [Math.PI/2,-Math.PI/2,1.85,-1.85]){
      const tx=x+Math.sin(base+offset)*distance,tz=z+Math.cos(base+offset)*distance;
      if(Math.hypot(tx-awayFrom.x,tz-awayFrom.z)<initialDistance-.25)continue;
      if(!isBlocked(tx,tz)&&hasClearPath(x,z,tx,tz))return {x:tx,z:tz};
    }
  }
  return null;
}
export function provokedAtCloseRange({distance,visible,approachSpeed=0,crouching=false,cornered=false}={}){
  return visible===true&&Number.isFinite(distance)&&distance<=(crouching?1.65:2.8)
    &&(approachSpeed>.45||cornered&&distance<=1.85);
}
// A pursuit is dangerous to walking, not faster than a fresh sprint. The
// flashlight remains a detection cue, not a way to stun-lock the monster.
export function entityApproachSpeed({state,awareness=0,director=1,flashlight=false,choicePressure=1,stimulusMultiplier=1}={}){
  const alert=Math.max(0,Math.min(1,awareness));
  if(state==="chasing")return Math.max(4.05,Math.min(5.65,(4.65+.65*alert)*choicePressure*director*(flashlight?.92:1)));
  return Math.max(.85,Math.min(2.65,(1.4+.85*alert)*choicePressure*stimulusMultiplier));
}
export function locomotionPhase(speed){
  return !Number.isFinite(speed)||speed<.12?"watching":speed<2.1?"stalking":"chasing";
}

export function turnTowardYaw(current,target,delta){
  if(![current,target,delta].every(Number.isFinite)||delta<=0)return current;
  const difference=Math.atan2(Math.sin(target-current),Math.cos(target-current));
  const maxTurn=5*Math.min(.1,delta);
  const next=current+Math.max(-maxTurn,Math.min(maxTurn,difference));
  return Math.atan2(Math.sin(next),Math.cos(next));
}
