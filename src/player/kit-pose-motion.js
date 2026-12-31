// Display-only motion. The existing flashlight/use systems own their timing,
// inputs, effects and consumption; visual blending must never gate them.
export function createKitPoseMotion() {
  let torch=0,handling=0;
  const advance=(value,target,dt,duration)=>value<target?Math.min(target,value+dt/duration):Math.max(target,value-dt/duration);
  const smooth=value=>value*value*(3-2*value);
  return Object.freeze({
    update(delta,{active=false,flashlight=true,usingItem=false,reducedMotion=false}={}){
      const target=flashlight?0:1,use=active&&usingItem?1:0;
      const dt=Number.isFinite(delta)?Math.min(.1,Math.max(0,delta)):0;
      if(!active||reducedMotion){torch=target;handling=use;}
      else {
        torch=advance(torch,target,dt,.18);
        handling=advance(handling,use,dt,.22);
      }
      return {lowered:smooth(torch),handling:smooth(handling)};
    },
  });
}
