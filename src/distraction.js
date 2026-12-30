export const STONE_LIMIT=3;
export const STONE_COOLDOWN_MS=1300;
export const STONE_IMPACT_LOUDNESS=1.15;
const validSlot=slot=>slot==="player-1"||slot==="player-2";
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function validStoneSnapshot(state){
  return Boolean(state&&Array.isArray(state.remaining)&&state.remaining.length===2
    &&state.remaining.every(n=>Number.isInteger(n)&&n>=0&&n<=STONE_LIMIT)
    &&state.revision===STONE_LIMIT*2-state.remaining[0]-state.remaining[1]);
}
export function planStoneThrow(origin,direction,{floorAt,isBlocked}={}){
  if(!origin||!direction||![origin.x,origin.y,origin.z,direction.x,direction.z].every(Number.isFinite)
    ||typeof floorAt!=="function"||typeof isBlocked!=="function")return null;
  const length=Math.hypot(direction.x,direction.z);
  if(length<.01)return null;
  const dx=direction.x/length,dz=direction.z/length;
  const startFloor=floorAt(origin.x,origin.z);
  if(!Number.isFinite(startFloor)||isBlocked(origin.x,origin.z))return null;
  let last=null;
  for(let i=1;i<=30;i++){
    const distance=i*.3, x=origin.x+dx*distance,z=origin.z+dz*distance,floor=floorAt(x,z);
    // Conservative swept horizontal collision, including terrain and walls;
    // a blocked cell stops the throw at the preceding reachable sample.
    if(!Number.isFinite(floor)||(z>400)!==(origin.z>400)||isBlocked(x,z)||Math.abs(floor-startFloor)>1.2)break;
    last={x,z,floor,distance};
  }
  if(!last||last.distance<1.2)return null;
  const startY=Math.max(startFloor+.35,Math.min(startFloor+1.68,origin.y-.12));
  return {from:[origin.x,startY,origin.z],to:[last.x,last.floor+.09,last.z],duration:.38+last.distance*.055};
}
export function validStoneFlight(flight){
  if(!flight||!finite3(flight.from)||!finite3(flight.to)
    ||[...flight.from,...flight.to].some(n=>Math.abs(n)>10000)
    ||!Number.isFinite(flight.duration)||flight.duration<.44||flight.duration>.89)return false;
  const d=Math.hypot(flight.to[0]-flight.from[0],flight.to[2]-flight.from[2]);
  return d>=1.19&&d<=9.01&&Math.abs(flight.from[1]-flight.to[1])<=3.1
    &&(flight.from[2]>400)===(flight.to[2]>400);
}
export function stonePositionAt(flight,elapsed){
  const t=Math.max(0,Math.min(1,elapsed/flight.duration));
  if(t===0)return [...flight.from];if(t===1)return [...flight.to];
  const result=flight.from.map((n,i)=>n+(flight.to[i]-n)*t);
  result[1]+=4*t*(1-t)*.72;
  return result;
}
export function createStoneAuthority(){
  let remaining=[STONE_LIMIT,STONE_LIMIT],revision=0,last=[-Infinity,-Infinity],seen=[new Set(),new Set()];
  const snapshot=()=>({revision,remaining:[...remaining]});
  function throwStone(slot,id,now,origin,direction,world){
    if(!validSlot(slot)||typeof id!=="string"||!id||id.length>64||!Number.isFinite(now))return {ok:false,reason:"invalid"};
    const i=slot==="player-1"?0:1;
    if(seen[i].has(id))return {ok:false,reason:"duplicate"};
    if(remaining[i]<=0)return {ok:false,reason:"empty"};
    if(now-last[i]<STONE_COOLDOWN_MS)return {ok:false,reason:"cooldown"};
    const flight=planStoneThrow(origin,direction,world);
    if(!validStoneFlight(flight))return {ok:false,reason:"blocked"};
    remaining[i]--;revision++;last[i]=now;seen[i].add(id);
    return {ok:true,flight:{...flight,slot},state:snapshot()};
  }
  function restore(state){
    if(!validStoneSnapshot(state))return false;
    remaining=[...state.remaining];revision=state.revision;last=[-Infinity,-Infinity];seen=[new Set(),new Set()];
    return true;
  }
  return Object.freeze({snapshot,throwStone,restore});
}
