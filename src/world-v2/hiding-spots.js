// Fixed world coordinates shared by visual presentation, movement, collision,
// authoritative perception and multiplayer snapshots. No new network fields.
export function hidingSpots(sites,offsets,undergroundZ){
  const village=sites.find(p=>p.id==="valley-outpost"),ranger=sites.find(p=>p.id==="hut1200");
  const [dx,dz]=offsets[0],beds=[{id:"hide-podhorie-bed",x:village.x+dx,z:village.z+dz},{id:"hide-ranger-bed",x:ranger.x,z:ranger.z}];
  const [wx,wz]=offsets[1];
  return [...beds.map(b=>({id:b.id,kind:"bed",x:b.x+2.15,z:b.z-1.68,
    entry:{x:b.x+.78,z:b.z-1.68},eye:.32,look:{x:-1,z:0},label:"POSTEĽ / ÚKRYT"})),
    {id:"hide-workshop-bench",kind:"bed",x:village.x+wx+2.05,z:village.z+wz-1.85,
      entry:{x:village.x+wx+.48,z:village.z+wz-1.85},eye:.30,look:{x:-1,z:0},label:"POD PONKOM / ÚKRYT"},
    {id:"hide-lumen-locker",kind:"locker",x:-50.7,z:undergroundZ-31.4,
      entry:{x:-50.7,z:undergroundZ-32.45},eye:1.20,look:{x:0,z:-1},label:"SKRIŇA / ÚKRYT"}];
}
export function hidingSpotAt(spots,position,crouched=true){
  if(!crouched||!position)return null;
  return spots.find(s=>Math.hypot(s.x-position.x,s.z-position.z)<.32)??null;
}
export function canEnterHiding({spot,player,blocked,clear,entity,entityVisible=false,entityState,visibleToEntity=false,occupied=false}){
  if(!spot||occupied||blocked(spot.entry.x,spot.entry.z)||Math.hypot(player.x-spot.entry.x,player.z-spot.entry.z)>1.45
    ||!clear(player.x,player.z,spot.entry.x,spot.entry.z))return false;
  const distance=entity?Math.hypot(entity.x-player.x,entity.z-player.z):Infinity;
  // A creature which already sees you cannot be fooled by disappearing into
  // a cupboard. Approach out of sight before taking cover.
  return !(entityVisible&&distance<18&&visibleToEntity&&["chasing","attacking","investigating"].includes(entityState));
}
export function hidingPose(from,to,progress,kind,entering){
  const t=Math.max(0,Math.min(1,progress)),smooth=v=>v*v*(3-2*v);
  // Under beds lower first, slide second; exit in the reverse order.
  const horizontal=kind==="bed"?smooth(entering?Math.max(0,(t-.36)/.64):Math.min(1,t/.64)):smooth(t);
  const vertical=kind==="bed"?smooth(entering?Math.min(1,t/.36):Math.max(0,(t-.64)/.36)):smooth(t);
  return [from[0]+(to[0]-from[0])*horizontal,from[1]+(to[1]-from[1])*vertical,from[2]+(to[2]-from[2])*horizontal];
}
