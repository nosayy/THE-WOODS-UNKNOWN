// Forward root advance is a bounded part of the readable windup, not homing.
// Actual collision position moves before the existing contact resolver runs.
const clamp=n=>Math.max(0,Math.min(1,n));
export function createAttackAdvance(){
 let facingX=0,facingZ=1,extent=0,moved=0,stopped=true;
 function start({clip='Attack',facingX:x,facingZ:z}={}){
  const length=Math.hypot(x,z);
  if(!Number.isFinite(length)||length<.001){stopped=true;return;}
  facingX=x/length;facingZ=z/length;extent=clip==='Pounce'?1.45:.42;moved=0;stopped=false;
 }
 function advance({entity,phase,phaseTime,delta,windup=.9,isBlocked}={}){
  if(stopped||phase!=='windup'||!entity||![entity.x,entity.z,phaseTime,delta,windup].every(Number.isFinite)||windup<=0)return entity;
  // Hold a clear initial tell; the physical step happens in the latter windup.
  const u=clamp(((phaseTime+Math.min(.1,Math.max(0,delta)))/windup-.38)/.62),desired=extent*u*u*(3-2*u);
  const remaining=Math.max(0,desired-moved);let x=entity.x,z=entity.z;
  const count=Math.max(1,Math.ceil(remaining/.065)),step=remaining/count;
  for(let i=0;i<count&&step>1e-8;i++){
   const tx=x+facingX*step,tz=z+facingZ*step;
   if(isBlocked(tx,tz,x,z)){stopped=true;break;}
   x=tx;z=tz;moved+=step;
  }
  return {x,z};
 }
 return Object.freeze({start,advance});
}
