// Presentation cadence follows animation-frame timestamps, not setTimeout.
// No catch-up loop or simulated extra frame after a stalled refresh.
export function createFrameCap(targetFps=0){
 const period=Number.isFinite(targetFps)&&targetFps>0?1000/targetFps:0;
 let next=null,last=null,skipped=0,rendered=0;
 function allow(now,active=true){
  if(!period||!active||!Number.isFinite(now)){
   next=last=null;return true;
  }
  if(next===null||last===null||now<last||now-last>250){
   next=now+period;last=now;rendered++;return true;
  }
  if(now+1<next){skipped++;return false;}
  if(now-next>=period)next=now+period;
  else next+=period;
  last=now;rendered++;return true;
 }
 return {allow,reset(){next=last=null;},snapshot:()=>({targetFps:period?targetFps:null,skipped,rendered})};
}
