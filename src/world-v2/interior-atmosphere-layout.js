// Fixed, collision-free story details and acoustic domains. Existing wall,
// doorway and furniture footprints remain the source of truth.
import { INTRO_CAMP } from './intro-camp-layout.js';
import { inCellar,inAttic } from './cellar-layout.js';
const freeze=Object.freeze;
const room=(id,x,z,halfX,halfZ,profile,type='hut')=>freeze({id,x,z,halfX,halfZ,profile,type});
export function acousticRooms(sites,offsets){
 const v=sites.find(p=>p.id==='valley-outpost');
 if(!v)return [];
 const roles={'fishers-camp':'fishers',hut201:'boat',hut187:'forest-service',hut1200:'ranger'};
 return freeze([
   room('story',v.x,v.z,2.7,2.5,'story-front','story'),
   ...sites.filter(p=>roles[p.id]).map(s=>room(s.id,s.x,s.z,3.4,3,roles[s.id])),
   ...offsets.map(([x,z],i)=>room('village-'+i,v.x+x,v.z+z,3.4,3,['quarters','workshop','provisions'][i])),
   room('camp',INTRO_CAMP.shelter.x,INTRO_CAMP.shelter.z,INTRO_CAMP.shelter.width/2,INTRO_CAMP.shelter.depth/2,'camp','shelter'),
   ...sites.filter(s=>s.id==='lumen-facility').map(s=>room(s.id,s.x,s.z,9.2,5,'facility','facility')),
   ...sites.filter(s=>s.kind==='cave').map(s=>room(s.id,s.x,s.z-5.5,2.2,5.7,'cave','cave'))
 ]);
}
const synthetic=(id,profile)=>({id,profile,type:'underground'});
export function roomAt(x,z,rooms){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 if(inCellar(x,z))return synthetic('cellar','cellar');
 if(inAttic(x,z))return synthetic('attic','attic');
 if(z>400) return x>=-44?synthetic('cave','cave'):x>-61?synthetic('bunker','bunker'):x>-73?synthetic('lab','lab'):synthetic('archive','archive');
 const r=rooms.find(p=>Math.abs(p.x-x)<p.halfX&&Math.abs(p.z-z)<p.halfZ);
 if(r?.type==='story'&&z<r.z-.05)return {...r,profile:'story-store'};
 return r??null;
}
const acoustic=(delay,echo,cutoff,roof,roofCutoff)=>freeze({delay,echo,cutoff,roof,roofCutoff});
// delay / parallel dry-reflection balance / high-frequency absorption / rain
// cover response / rain noise resonance. Gains are conservative, not dB.
export const ROOM_SOUND=freeze({
 outdoor:acoustic(.04,0,3200,.24,2700),
 'story-front':acoustic(.029,.11,1900,.43,860),
 'story-store':acoustic(.018,.075,1200,.31,640),
 fishers:acoustic(.034,.12,2100,.56,1500),
 boat:acoustic(.039,.145,2700,.72,2100),
 'forest-service':acoustic(.035,.12,2100,.44,920),
 ranger:acoustic(.028,.1,1650,.36,810),
 quarters:acoustic(.022,.065,1250,.40,830),
 workshop:acoustic(.043,.16,2200,.68,1950),
 provisions:acoustic(.051,.18,2200,.36,760),
 camp:acoustic(.025,.025,1800,.61,1330),
 facility:acoustic(.066,.19,2800,.31,1250),
 cave:acoustic(.112,.12,1400,0,200),
 bunker:acoustic(.081,.16,2300,0,200),
 lab:acoustic(.055,.15,2800,0,200),
 archive:acoustic(.032,.10,1700,0,200),
 cellar:acoustic(.055,.14,1300,0,200),
 attic:acoustic(.024,.07,1450,.56,790),
});
const smooth=t=>t*t*(3-2*t);
export function weatherAt(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return 0;
 const t=seconds%140;
 if(t<18||t>123)return 0;
 if(t<39)return smooth((t-18)/21);
 if(t<91)return 1;
 return 1-smooth((t-91)/32);
}
export function shouldObserveRoom(room,x,z){
 const dx=Math.abs(x-room.x),dz=z-room.z;
 if(dx<room.halfX+.1&&Math.abs(dz)<room.halfZ+.1)return true;
 return dz>=room.halfZ-.2&&Math.hypot(dx,dz)<10&&dx<(dz-room.halfZ)*1.5+2.9;
}
export function clawNearWall(room,p){
 if(!p?.visible||!Number.isFinite(p.x)||!Number.isFinite(p.z))return false;
 const dx=Math.abs(p.x-room.x),dz=Math.abs(p.z-room.z);
 const flank=dx>=room.halfX-.15&&dx<room.halfX+1.25&&dz<room.halfZ-.28;
 const back=p.z<room.z&&dz>=room.halfZ-.15&&dz<room.halfZ+1.25&&dx<room.halfX-.28;
 return flank||back;
}
// Small note or desk device: already solid furniture top, with a clear
// approach on its front; not a new obstacle or collectible progression item.
const labels=freeze({
 'village-0': ['ROZPIS HLIADOK','Druhá hliadka sa nevrátila. Lôžko nechajte voľné.','Na stene pri severnej posteli pribudli ryhy. Nie sú od noža.'],
 'village-1': ['ZÁPIS DIELNE','Vysielačka znovu otvorila kanál bez povelu.','Pri oprave používajte iba ručné nástroje; svetlá priveľa priťahujú pozornosť.'],
 'village-2': ['INVENTÚRA','Dve baterky, jedna lekárnička, tri prázdne obaly.','Chýba výstroj z poslednej výpravy. Nehľadajte ju sami.'],
 'fishers-camp': ['DENNÍK PRI VODE','Niekto vytiahol sieť na breh bez člna.','V blate zostali štyri široké otlačky. Ryby už neprichádzajú.'],
 hut201:['ZÁPIS OPRAVY','Na prístavnej doske nie je poškodenie od kameňa.','Ryhy vedú z brehu nahor, v opačnom smere než čln.'],
 hut187:['SLUŽOBNÝ ZÁZNAM','Televízor zachytil pás bez stanice.','Obraz sa na chvíľu obrátil, hoci anténa bola odpojená.'],
 hut1200:['ZÁZNAM STRÁŽCU','Vysielač zachytil slabý signál z lesa ešte pred príchodom hliadky.','Ak sa signál zopakuje, zostaňte ticho a počúvajte odkiaľ prichádza.']
});
export function cluePlacement(id){
 const copy=labels[id];if(!copy)return null;
 return {id:'ambient-inspect-'+id,x:-1.45,y:.83,z:-1.72,title:copy[0],paragraphs:copy.slice(1),kind:id==='hut187'?'crt':id==='hut1200'?'radio':'note'};
}
