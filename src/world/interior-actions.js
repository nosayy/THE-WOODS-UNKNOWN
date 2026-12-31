import {CELLAR,inCellar,ATTIC,inAttic,cellarSupplyPoints} from "./cellar-layout.js";
// Fixed optional workshop actions use existing shared boolean mechanism flags;
// no new save/protocol format, no extra permanent mobile buttons.
export const INTERIOR_FLAGS=Object.freeze({
 drawer:'interior-workshop-drawer',cupboard:'interior-workshop-cupboard',fuse:'interior-workshop-fuse',power:'interior-workshop-power',
 floorboard:'interior-workshop-floorboard',note:'interior-workshop-note',exit:'interior-workshop-exit',
 barricade:'interior-workshop-barricade',cellarBattery:'interior-cellar-battery',cellarMedkit:'interior-cellar-medkit',atticNote:'interior-attic-note'
});
const F=INTERIOR_FLAGS,ids=new Set(Object.values(F));
export const isInteriorFlag=id=>ids.has(id);
export function createInteriorLayout(origin){
 const point=(x,z)=>({x:origin.x+x,z:origin.z+z});
 const target=(x,z,r,description,on,off,cue)=>({point:point(x,z),radius:r,description,on,off,cue});
 return Object.freeze({
  [F.drawer]:target(.85,-.68,1.2,'ZÁSUVKA PONKU','OTVORIŤ','ZAVRIEŤ','door'),
  [F.cupboard]:target(-.75,-.72,1.15,'SKRINKA S NÁRADÍM','ODSUNÚŤ DVERE','ZAVRIEŤ','wood-creak'),
  [F.fuse]:target(.85,-.68,1.2,'NÁHRADNÁ POISTKA','VZIAŤ',null,'pickup-tool'),
  [F.power]:target(-.55,-2.28,1.1,'ROZVODŇA DIELNE','OBNOVIŤ OKRUH','VYPNÚŤ','switch'),
  [F.floorboard]:target(.12,.05,1.08,'UVOĽNENÁ DOSKA','NADVIHNÚŤ','POLOŽIŤ','wood-creak'),
  [F.note]:target(.12,.05,1.08,'ODKAZ POD PODLAHOU','PREČÍTAŤ','PREČÍTAŤ','paper'),
  [F.exit]:target(0,-2.95,1.9,'SERVISNÝ VÝCHOD','ODISTIŤ A OTVORIŤ','ZAVRIEŤ','door'),
  [F.barricade]:target(-.20,1.40,1.25,'POSUVNÝ SKLADOVACÍ VOZÍK','ZABARIKÁDOVAŤ','ODSUNÚŤ','wood-creak'),
  [F.cellarBattery]:{point:{...CELLAR.battery},radius:1.55,description:'NÚDZOVÁ BATÉRIA / PIVNICA',on:'VZIAŤ',off:null,cue:'pickup-battery'},
  [F.cellarMedkit]:{point:{...CELLAR.medkit},radius:1.55,description:'NÚDZOVÁ LEKÁRNIČKA / PIVNICA',on:'VZIAŤ',off:null,cue:'pickup-medical'},
  [F.atticNote]:{point:ATTIC.note,radius:1.35,description:'ZÁZNAM STRÁŽCU / POVALA',on:'PREČÍTAŤ',off:null,cue:'paper'}
 });
}
// Mutate only these private target points, which registered interactions read
// through closures. The authored supports and all target identities stay fixed.
export function applyCellarSupplyLayout(layout,seed){
 const points=cellarSupplyPoints(seed);
 Object.assign(layout[F.cellarBattery].point,points.battery);
 Object.assign(layout[F.cellarMedkit].point,points.medkit);
 return points;
}
export function interiorFlagSnapshot(flags){
 return Object.fromEntries([...ids].filter(k=>typeof flags?.[k]==='boolean').map(k=>[k,flags[k]]));
}
export function interiorIntent(layout,id,s){
 if(!layout[id])return null;
 const yes=key=>s?.[key]===true;
 if(id===F.cellarBattery||id===F.cellarMedkit||id===F.atticNote)return !yes(id)?true:null;
 if(id===F.fuse)return yes(F.drawer)&&!yes(F.fuse)?true:null;
 if(id===F.power&&!yes(F.fuse))return null;
 if(id===F.note)return yes(F.floorboard)&&!yes(F.note)?true:null;
 if(id===F.exit&&yes(F.barricade)&&yes(F.exit))return null;
 if(id===F.barricade&&!yes(F.barricade)&&!yes(F.exit))return null;
 return !yes(id);
}
// The original rear wall is split at the new 2.2m portal. The exact final
// closed gap is restored by the dynamic collider. Front cart has two states.
export function interiorCollider(origin,kind,closed,pad=.38){
 if(kind==='exit'){
  if(!closed)return null;
  return {type:'box',minX:origin.x-1.10-pad,maxX:origin.x+1.10+pad,minZ:origin.z-3.125-pad,maxZ:origin.z-2.875+pad};
 }
 const x=origin.x+(closed?0:-2.05),z=origin.z+2.35,w=2.3,d=.54;
 return {type:'box',minX:x-w/2-pad,maxX:x+w/2+pad,minZ:z-d/2-pad,maxZ:z+d/2+pad};
}
export function interiorCartSweep(origin,pad=.38){
 const a=interiorCollider(origin,'barricade',false,pad),b=interiorCollider(origin,'barricade',true,pad);
 return {...a,minX:Math.min(a.minX,b.minX),maxX:Math.max(a.maxX,b.maxX)};
}
const contains=(b,p)=>p&&Math.abs(p.x)<Infinity&&Math.abs(p.z)<Infinity&&p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ;
export function canInteriorCommand(layout,s,command,actor,alive,occupants=[]){
 const id=command?.targetId,t=layout[id];
 if(!alive||!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.z)||!t||command.kind!=='door_state_changed'||typeof command.value!=='boolean'
  ||Math.hypot(actor.x-t.point.x,actor.z-t.point.z)>t.radius+.08||interiorIntent(layout,id,s)!==command.value)return false;
 const origin={x:layout[F.exit].point.x,z:layout[F.exit].point.z+2.95};
 if(id===F.cellarBattery||id===F.cellarMedkit)return inCellar(actor.x,actor.z);
 if(id===F.atticNote)return inAttic(actor.x,actor.z);
 if(id!==F.exit&&(Math.abs(actor.x-origin.x)>=3.22||Math.abs(actor.z-origin.z)>=2.90))return false;
 if(id===F.exit&&!command.value||id===F.barricade){
  const c=id===F.exit?interiorCollider(origin,'exit',true):interiorCartSweep(origin);
  // Destination collision is not allowed to enclose either player or entity.
  if([actor,...occupants].some(p=>contains(c,p)))return false;
 }
 return true;
}

// Route physical mechanisms through the established predator sensory memory.
export function interiorNoise(id){
 if(id===F.barricade)return {kind:'door',loudness:.75};
 if(id===F.exit)return {kind:'door',loudness:.50};
 if(id===F.power)return {kind:'interaction',loudness:.38};
 return {kind:'interaction',loudness:.20};
}
export function canTakeInteriorSupply({pending,locked,roomInInventory}){
 return pending===0&&!locked&&roomInInventory===true;
}
