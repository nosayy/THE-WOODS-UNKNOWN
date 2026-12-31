// A fixed map itinerary, independent of player coordinates or quest stage.
// This controller never moves the actor, opens doors, or creates new exits.
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const level=p=>p.z>400;
const idle=()=>({target:null,cross:null,waiting:false});
export function createTerritoryCircuit(nodes,{initialDelay=18}={}){
 if(!Array.isArray(nodes)||!nodes.length||nodes.some(n=>!n?.point||![n.point.x,n.point.z].every(Number.isFinite)))throw new TypeError('Invalid territory circuit');
 let index=0,delay=initialDelay,wait=0;
 function snapshot(){return {index,delay,wait};}
 function validate(s){return s===undefined||Boolean(s&&Number.isInteger(s.index)&&s.index>=0&&s.index<nodes.length&&Number.isFinite(s.delay)&&s.delay>=0&&s.delay<=initialDelay&&Number.isFinite(s.wait)&&s.wait>=0&&s.wait<=8);}
 function sync(entity){
  if(!entity)return;
  if(level(nodes[index].point)!==level(entity)){
   const nearest=nodes.map((n,i)=>({n,i})).filter(({n})=>level(n.point)===level(entity)).sort((a,b)=>d(a.n.point,entity)-d(b.n.point,entity))[0];
   if(nearest)index=nearest.i;
   wait=0;delay=0;
  }
 }
 function restore(s,entity){
  if(!validate(s))return false;
  index=s?.index??0;delay=s?.delay??initialDelay;wait=s?.wait??0;sync(entity);return true;
 }
 function update(dt,{entity,eligible=false,links=[],isBlocked,occupied=()=>false}={}){
  if(!eligible||!entity){wait=0;return idle();}
  sync(entity);const delta=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
  if(delay>1e-8){delay=Math.max(0,delay-delta);return idle();}
  const node=nodes[index];if(level(node.point)!==level(entity)||node.available&&!node.available()||isBlocked(node.point.x,node.point.z)){wait=0;return idle();}
  const link=node.portal?links.find(l=>l.id===node.portal&&l.inbound===node.inbound&&d(l.from,node.point)<.05):null;
  if(node.portal&&(!link||!link.unlocked()||isBlocked(link.to.x,link.to.z))){wait=0;return idle();}
  if(d(entity,node.point)>.45){wait=0;return {target:node.point,cross:null,waiting:false};}
  if(link&&occupied(link.to)){wait=0;return {target:node.point,cross:null,waiting:true};}
  wait+=delta;
  if(wait+1e-8<(link ? .8 : (node.dwell??1)))return {target:node.point,cross:null,waiting:true};
  index=(index+1)%nodes.length;wait=0;
  return link?{target:null,cross:link,waiting:false}:idle();
 }
 return Object.freeze({update,snapshot,validate,restore,sync});
}
