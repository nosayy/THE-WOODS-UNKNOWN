import {seededUnit} from "../core/run-profile.js";
// Optional first-chapter field verification. Evidence is a normal shared pickup
// ID, not a quest gate or a new save schema. Controls remain at the existing huts.
export const FIELD_STATIONS=Object.freeze([
 Object.freeze({id:'field-lake-tape',siteId:'hut201',title:'Zrkadlený záznam',location:'Jazero ticha / zadná stena chaty',
  device:'PRIJÍMAČ PRI JAZERE',clue:'Na štítku zostal servisný postup. Anténu pri výpadku odpojili o 02:16. Jediné médium schopné uchovať výzvu z 02:21 bola magnetická páska. Skontroluj záznam bez živého kanála.',
  plate:['02:16 — ANTÉNA ODPOJENÁ','02:21 — HLAS NA PÁSKE','OVER ZÁZNAM BEZ ANTÉNY'],options:['MAGNETOFÓN / PÁSKA','ŽIVÝ KANÁL'],correct:0,
  incorrect:'ANTÉNA JE ODPOJENÁ. ŽIVÝ KANÁL NEPOTVRDÍ ZDROJ.',
  summary:'Páska uchovala výzvu o 02:21 aj po fyzickom odpojení antény. Prijímač nepreukazuje, že išlo o živý hlas.',short:'Páska pri jazere uchovala výzvu bez pripojenej antény.'}),
 Object.freeze({id:'field-fishers-bearing',siteId:'fishers-camp',title:'Posledné smerovanie',location:'Rybárska osada / zadná stena chaty',
  device:'MECHANICKÝ KOMPAS',clue:'Pod kompasom je ručne vyrytá kontrolná značka M. H. zo zmeny 17. októbra: východný chodník, za vodou k veži. Stupnica označuje E ako východ. Nastav poslednú vyznačenú trasu namiesto smeru rádiového signálu.',
  plate:['M. H. — VÝCHODNÝ CHODNÍK','ZÁPAD   W   |   E   VÝCHOD','ZÁZNAM: MANUÁLNY SMER'],options:['NASTAVIŤ W / ZÁPAD','NASTAVIŤ E / VÝCHOD'],correct:1,
  incorrect:'SMER W NEZODPOVEDÁ RUČNEJ ZNAČKE. SKONTROLUJ KOMPAS.',
  summary:'Zachovaná ručná značka vedie východným chodníkom k veži, nezávisle od rádiového signálu. Nie je sama dôkazom záchrany.',short:'Ručná značka pri rybároch smeruje k veži po východnom chodníku.'}),
 Object.freeze({id:'field-darkwood-counter',siteId:'hut1200',title:'Dva signály, jeden prechod',location:'Temný hvozd / zadná stena chaty',
  device:'POĽNÉ POČÍTADLO PRECHODOV',clue:'Mechanický počítač vrátnice označuje jeden prechod o 02:19. Elektrický kanál o dve minúty zaznačil dva hlasy. Hliadka overovala fyzické prechody ručným počítadlom, nie počtom zachytených hlasov. Prepni zariadenie na skutočný spôsob kontroly.',
  plate:['02:19 — POČÍTADLO: 1','02:21 — RÁDIO: 2 HLASY','KONTROLA: FYZICKÝ PRECHOD'],options:['HLASOVÝ REGISTRÁTOR','RUČNÉ POČÍTADLO'],correct:1,
  incorrect:'RÁDIO POČÍTA HLASY, NIE OSOBY. POUŽI FYZICKÝ ZÁZNAM.',
  summary:'Počet hlasov a mechanický počet prechodov nesúhlasia. Samotné volanie už nie je dôveryhodnou identifikáciou hliadky.',short:'V Temnom hvozde sa počet hlasov nezhoduje s mechanickým prechodom.'}),
]);
export const FIELD_EVIDENCE_IDS=Object.freeze(FIELD_STATIONS.map(s=>s.id));
export const FIELD_ARCHIVE_ENTRIES=FIELD_STATIONS;
const inRange=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<=r;
const finitePosition=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const TARGET_RADIUS=.87;

// The panels are mounted flush against the solid rear wall, no new collider.
// Targets are on the *outside* walkable ground, not inside the wall or on a roof.
export function fieldInvestigationSites(sites,floorAt){
 return FIELD_STATIONS.map(station=>{
  const origin=sites.find(p=>p.id===station.siteId);
  if(!origin)throw new Error('Missing field station site: '+station.siteId);
  const approach=(x)=>({x:origin.x+x,y:floorAt(origin.x+x,origin.z-4.25)+1.68,z:origin.z-4.25});
  const actions=[1.16,-1.16].map((x,i)=>({id:i===station.correct?station.id:station.id+'-wrong',index:i,position:approach(x),radius:TARGET_RADIUS}));
  return {station,origin,position:{x:origin.x,y:floorAt(origin.x,origin.z)+1.58,z:origin.z-3.18},
   inspect:{id:station.id+'-inspect',position:approach(0),radius:TARGET_RADIUS},actions};
 });
}
function reachable(row,position,target,clear){
 return finitePosition(position)&&position.z<row.origin.z-3.58&&Math.abs(position.y-target.position.y)<1.05
  &&inRange(position,target.position,target.radius+.03)&&clear(position.x,position.z,target.position.x,target.position.z);
}
export function canInspectFieldStation(row,position,clear){
 return Boolean(row&&typeof clear==='function'&&[row.inspect,...row.actions].some(t=>reachable(row,position,t,clear)));
}
export function fieldStationAttempt(row,targetId,position,found=[],clear){
 const action=row?.actions.find(a=>a.id===targetId);
 if(!action||!Array.isArray(found)||found.includes(row.station.id)||typeof clear!=='function'||!reachable(row,position,action,clear))return {status:'unavailable'};
 return action.index===row.station.correct?{status:'solved',evidenceId:row.station.id,feedback:row.station.short}:{status:'incorrect',feedback:row.station.incorrect};
}
export function canCommitFieldEvidence(row,command,position,found,alive,clear){
 return Boolean(row&&alive&&command?.kind==='pickup_collected'&&command?.targetId===row.station.id&&
  fieldStationAttempt(row,command.targetId,position,found,clear).status==='solved');
}

// Independent evidence combinations are an interpretation, never a forced
// ending or a live monster map. Discovery after the ending only adds an archive
// supplement; the original two votes and four-source witness file cannot change.
export function fieldDiagnosis(discovered=[]){
 const found=FIELD_STATIONS.filter(s=>Array.isArray(discovered)&&discovered.includes(s.id));
 const has=id=>found.some(s=>s.id===id);
 const a=has('field-lake-tape'),b=has('field-fishers-bearing'),c=has('field-darkwood-counter');
 let detail='';
 if(a&&c)detail='Páska bez antény a odlišný počet hlasov od prechodov nezávisle potvrdzujú, že hlas nie je dôkazom prítomnosti osoby.';
 else if(a)detail='Páska pri jazere ukazuje, že výzva nemusí byť živým vysielaním.';
 else if(c)detail='Počítadlo v Temnom hvozde ukazuje, že dva hlasy nemusia znamenať dve osoby.';
 if(b)detail+=(detail?' ':'')+'Ručná značka pri rybároch určuje východnú trasu k veži ako fyzickú alternatívu k hlasu.';
 return {count:found.length,total:FIELD_STATIONS.length,detail};
}
export function fieldEvidenceArchive(discovered=[]){
 const d=fieldDiagnosis(discovered);return d.count?[{id:'field-analysis',title:'Terénne overenie signálu',location:'DOPLNKOVÝ SPIS / FYZICKÉ STOPY',summary:d.detail+' Overené stanice: '+d.count+'/'+d.total+'.'}]:[];
}

// A second person can corroborate two instruments: one aims a working lamp
// at the service plate while the other physically moves the correct lever.
// This is an optional additional record and never withholds the solo result.
export const FIELD_PAIRED_IDS=Object.freeze(['field-lake-tape-paired','field-darkwood-counter-paired']);
export const FIELD_PAIRED_ARCHIVE_ENTRIES=Object.freeze(FIELD_STATIONS.filter(s=>FIELD_PAIRED_IDS.includes(s.id+'-paired')).map(s=>Object.freeze({
 id:s.id+'-paired',title:'Dvojitá kontrola / '+s.title,location:s.location,
 summary:'Jeden operátor osvetlil fyzický štítok, druhý vykonal nezávislú kontrolu ovládacej páky. Výsledok zdieľajú obaja.'
})));
export function fieldPairReady(row,actor,partner,found=[],clear){
 if(!row||!FIELD_PAIRED_IDS.includes(row.station.id+'-paired')||!Array.isArray(found)||!found.includes(row.station.id)||found.includes(row.station.id+'-paired')
   ||!partner?.alive||!partner.grounded||partner.flashlightOn!==true||!Number.isFinite(partner.yaw)||!Number.isFinite(partner.pitch)||!finitePosition(partner.position)||typeof clear!=='function')return false;
 const control=row.actions[row.station.correct];
 if(!reachable(row,actor,control,clear)||!reachable(row,partner.position,row.inspect,clear)||!inRange(partner.position,row.inspect.position,.60))return false;
 const dx=row.position.x-partner.position.x,dy=row.position.y-partner.position.y,dz=row.position.z-partner.position.z,d=Math.hypot(dx,dy,dz);
 const horizontal=Math.cos(partner.pitch);
 return d>.05&&(-Math.sin(partner.yaw)*horizontal*dx+Math.sin(partner.pitch)*dy-Math.cos(partner.yaw)*horizontal*dz)/d>.65;
}
export function canCommitFieldPair(row,command,actor,partner,found,alive,clear){
 return Boolean(alive&&command?.kind==='pickup_collected'&&command?.targetId===row?.station.id+'-paired'&&fieldPairReady(row,actor,partner,found,clear));
}
// Rear-wall service plates vary physical A/B wiring between runs; the
// evidence, inscription, correct semantic option and authoritative ID remain.
export function applyFieldStationSeed(rows,seed,floorAt){
 return rows.map(row=>{
  const swapped=seed!==0&&seededUnit(seed,"field-plate:"+row.station.id)<.5;
  row.swapped=swapped;
  for(const action of row.actions){
   const physicalIndex=swapped?1-action.index:action.index;
   action.position.x=row.origin.x+(physicalIndex===0?1.16:-1.16);
   action.position.y=floorAt(action.position.x,action.position.z)+1.68;
  }
  return {id:row.station.id,swapped};
 });
}
export function fieldStationDisplay(row){
 if(!row.swapped)return row.station;
 return {...row.station,options:[...row.station.options].reverse(),correct:1-row.station.correct};
}
