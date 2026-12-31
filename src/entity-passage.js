// A creature may only follow a sensed player through the actual unlocked
// passage used by that player. This module never changes position itself.
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const level=p=>p.z>400;
export function witnessedPassage({links,from,to,entity,memory,visible,state,slot}){
 if(!['chasing','investigating'].includes(state)||level(from)===level(to)||level(entity)!==level(from)||d(entity,from)>24)return null;
 const link=links.find(l=>l.unlocked()&&d(l.from,from)<2.1&&d(l.to,to)<2.2);
 if(!link||!visible&&!(memory?.lastKnownPosition&&memory.memoryAge!==null&&memory.memoryAge<3&&d(memory.lastKnownPosition,link.from)<4))return null;
 return {link,slot,remaining:18,wait:0};
}
export function advancePassage(trail,{dt,entity,target,slot,occupied=false,isBlocked}){
 if(!trail||trail.slot!==slot||level(target)===level(entity)||!trail.link.unlocked()||isBlocked(trail.link.to.x,trail.link.to.z))return {trail:null,cross:false};
 const remaining=trail.remaining-dt;
 if(remaining<=0)return {trail:null,cross:false};
 const near=d(entity,trail.link.from)<.52;
 const wait=near&&!occupied?trail.wait+dt:0;
 if(wait>=.7)return {trail:null,cross:true};
 return {trail:{...trail,remaining,wait},cross:false};
}
