// Macro pacing is independent of the entity's perception and movement.
// It never moves the entity or supplies an attack target.
export function createEncounterPacing({maxPressure=16,releaseSeconds=30}={}){
  if(!Number.isFinite(maxPressure)||maxPressure<=0||!Number.isFinite(releaseSeconds)||releaseSeconds<=0)throw new TypeError("Invalid encounter pacing");
  let remaining=0,pressure=0;
  function snapshot(){return {remaining,pressure,releasing:remaining>1e-8};}
  function release(seconds=releaseSeconds){remaining=Math.max(remaining,seconds);pressure=0;return snapshot();}
  function update(delta,{active=false,engaged=false,attackBusy=false}={}){
    const dt=Number.isFinite(delta)?Math.min(.1,Math.max(0,delta)):0;
    if(!active)return snapshot();
    if(remaining>1e-8){remaining=Math.max(0,remaining-dt);if(remaining<1e-8)remaining=0;return snapshot();}
    pressure=Math.min(maxPressure,Math.max(0,pressure+(engaged?dt:-dt*.5)));
    if(pressure>=maxPressure-1e-8&&!attackBusy)return release();
    return snapshot();
  }
  function validate(s){return s===undefined||Boolean(s&&Number.isFinite(s.remaining)&&s.remaining>=0&&s.remaining<=120&&Number.isFinite(s.pressure)&&s.pressure>=0&&s.pressure<=maxPressure);}
  function restore(s){if(!validate(s))return false;remaining=s?.remaining??0;pressure=s?.pressure??0;return true;}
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
    for(const angle of [0,.45,-.45,.9,-.9,1.45,-1.45,2.2,-2.2,Math.PI]){
      const tx=x+Math.sin(base+angle)*distance,tz=z+Math.cos(base+angle)*distance;
      if(retreat&&Math.hypot(tx-awayFrom.x,tz-awayFrom.z)<initialDistance+.7)continue;
      if(!isBlocked(tx,tz)&&hasClearPath(x,z,tx,tz))return {x:tx,z:tz};
    }
  }
  return null;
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
