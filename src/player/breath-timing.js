// Cosmetic cadence only. No sound, perception, simulation or replication.
export const coldBreathRoom=room=>room==='outdoor'||room==='cave';
export function createBreathTiming(local=false){
 let clock=0,sequence=0;
 return {step(delta,{active=false,sprint=false,reducedMotion=false}={}){
  if(!active||reducedMotion||(local&&!sprint)){clock=0;return false;}
  clock+=Number.isFinite(delta)?Math.min(.10,Math.max(0,delta)):0;
  const jitter=.28*Math.sin(sequence*2.39);
  const interval=(local?6.6:sprint?1.55:3.65)+jitter;
  if(clock<interval)return false;
  clock%=interval;sequence++;return true;
 }};
}
export function breathShape(age,local=false){
 const t=Number.isFinite(age)?Math.max(0,Math.min(1,age)):1;
 const fade=t===0||t===1?0:Math.sin(Math.PI*t)**1.35;
 return {alpha:(local?.083:.205)*fade,size:local?.095+.14*t:.080+.245*t};
}
