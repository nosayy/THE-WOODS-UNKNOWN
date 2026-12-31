// The index of each fixed supply is its existing checkpoint/network ID.
export const SUPPLY_SCALE=Object.freeze({battery:.57,medkit:.75});
export const SUPPLY_HALF_HEIGHT=.19;
export function supplyLayout(sites){
  const village=sites.find(p=>p.id==='valley-outpost');
  const crate=(kind,x,z,location,top=.57,countsForQuest=false)=>Object.freeze({kind,x,z,location,top,width:.88,depth:.72,support:'crate',countsForQuest});
  const batteries=[crate('battery',-8,5,'Lesná hliadka / zásoby',.48,true),crate('battery',9,-15,'Lesný chodník / výstroj',.56,true),crate('battery',10.5,-32.8,'Tábor 04 / zásoby',.63,true),crate('battery',village.x+1.45,village.z-1.42,'Podhorie / sklad',.64)];
  const medkits=[crate('medkit',-5,-38,'Lesná hliadka / núdzové zásoby',.58),crate('medkit',15,-28,'Tábor / záchranná výstroj',.60),Object.freeze({kind:'medkit',x:village.x-3.2,z:village.z+4.7,location:'Podhorie / zásobovacia truhlica',top:1.28,support:'chest'})];
  for(const {x,z,kind,id} of sites){
    if(kind==='cave')medkits.push(crate('medkit',x+1.24,z+2.7,'Ťažobná výstroj / '+id,.61));
    else if(kind==='facility')medkits.push(crate('medkit',x+2.5,z+1,'LUMEN / núdzový sklad',.74));
    else if(kind==='watchtower')batteries.push(crate('battery',x+1.5,z-4,'Strážna veža / servis',.65));
    else if(id==='valley-outpost')batteries.push(crate('battery',x+1.75,z+4.4,'Podhorie / zásobovanie',.61));
    else batteries.push(crate('battery',x+.95,z+1.15,'Lesná chata / výstroj',.59));
  }
  return {batteries:Object.freeze(batteries),medkits:Object.freeze(medkits)};
}
export function supplyHeight(kind,x,z,floorAt,placement){
  return floorAt(x,z)+(placement?.top??0)+SUPPLY_HALF_HEIGHT*SUPPLY_SCALE[kind];
}
export function restoreSupplySlot(saved,fixed){return fixed?{...saved,x:fixed.x,z:fixed.z}:saved;}
export function supplyCollider(p,radius){return {type:'box',minX:p.x-p.width/2-radius,maxX:p.x+p.width/2+radius,minZ:p.z-p.depth/2-radius,maxZ:p.z+p.depth/2+radius,lowCover:true};}
export function supplyApproaches(c,x,z){return [[c.minX-.18,z],[c.maxX+.18,z],[x,c.minZ-.18],[x,c.maxZ+.18]];}
