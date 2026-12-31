// A closing collider must never be imposed on an actor already occupying
// its expanded collision footprint. The authoritative host checks both
// players and the predator; this adds no teleport or forced displacement.
export function physicalDoorOccupied(collider,positions=[]){
 if(!collider||![collider.minX,collider.maxX,collider.minZ,collider.maxZ].every(Number.isFinite))return false;
 return positions.some(p=>p&&[p.x,p.z].every(Number.isFinite)&&
   p.x>=collider.minX&&p.x<=collider.maxX&&p.z>=collider.minZ&&p.z<=collider.maxZ);
}
