// Optional witness trail; no new quest stage, save schema or network event kind.
// The four primary sources can be read in any order. Hints form a route without
// locking the core campaign or a player returning to an older checkpoint.
import {getRadioChoiceOutcome} from './campaign-decisions.js';

const RECORDS=Object.freeze([
  Object.freeze({id:'investigation-roster',title:'Kto bol v sektore 04',location:'Podhorie / ubytovňa',
    eyebrow:'PODHORIE / SLUŽOBNÝ ROZPIS',label:'ROZPIS VÝSKUMNEJ HLIADKY',
    paragraphs:[
      'V služobnom rozpise sú mená troch ľudí: výskumníčka Marta Hrivnáková, technik Ján Varga a lesný sprievodca Milan Bielik. Vysielačky si mali medzi zmenami vymeniť podľa sériových čísel, nie podľa hlasu.',
      'Pri Martine je dopísaná náhradná trasa: západný most, stará baňa, núdzový výstup LUMEN. Na poslednej zmene sa nikto neodpísal. Zoznam dokazuje, kto tam bol, nie kto sa vrátil.'
    ],signature:'— kópia rozpisu / ubytovňa',summary:'Tri mená; Marta mala pripravenú náhradnú trasu cez Jaskyňu tieňov.'}),
  Object.freeze({id:'investigation-cave-tag',title:'Identifikačná známka 04-17',location:'Jaskyňa tieňov / chodba',
    eyebrow:'BAŇA / POĽNÁ IDENTIFIKÁCIA',label:'POŠKODENÁ IDENTIFIKAČNÁ ZNÁMKA',
    paragraphs:[
      'Na stene pri núdzovej značke visí pretrhnutá šnúrka s identifikačnou známkou Jána Vargu, číslo 04-17. Vedľa je zachytený útržok jeho poznámky: 02:14, rozdeľujeme sa, Marta smeruje k servisnému výstupu.',
      'Ďalší riadok je nečitateľný. Milan odtiaľ mohol odísť; nezostala po ňom nijaká spoľahlivá stopa. Hlas, ktorý sa neskôr ozval z rádia, nedokazuje, že Ján ešte žil.'
    ],signature:'— známka 04-17 / nájdená na múre',summary:'Čas rozdelenia hliadky; Marta zamierila k servisnému výstupu.'}),
  Object.freeze({id:'investigation-lumen-trace',title:'Záznam núdzového výstupu',location:'LUMEN / laboratórium',
    eyebrow:'LUMEN / NEZÁVISLÁ ČASOVÁ STOPA',label:'SERVISNÝ ZÁZNAM VÝSTUPU',
    paragraphs:[
      'Nezávislý mechanický zapisovač uvádza otvorenie núdzového výstupu o 02:19. Prístupová karta MH-06 bola použitá iba raz a tlaková podlaha zaznamenala prechod jednej osoby.',
      'O 02:21 prijímač zachytil výzvu v Martinom hlase z podzemného sektora, hoci snímač výstupu už zaznamenal odchod. Nápodoba hlasu nedokáže zmeniť fyzický záznam snímača.'
    ],signature:'— núdzový systém / neprepisovateľný papierový výpis',summary:'Karta MH-06 opustila LUMEN o 02:19; o dve minúty sa ozvala jej nápodoba.'}),
  Object.freeze({id:'investigation-tower-log',title:'Posledný podpis na veži',location:'Strážna veža / ochodza',
    eyebrow:'STRÁŽNA VEŽA / KNIHA ODCHODOV',label:'ZÁPIS NA OCHODZI',
    paragraphs:[
      '02:37 — M. Hrivnáková. Sprevod sa rozdelil. V teréne som sa riadila mechanickými značkami, nie hlasom. Zostupujem po východnom chodníku, nasledujúca kontrola na hranici lesa.',
      'Podpis a čas zodpovedajú nezávislým záznamom z bane a LUMEN. Je to posledný overiteľný bod jednej členky hliadky. Ján a Milan zostávajú nezvestní.'
    ],signature:'— vlastnoručný podpis / kniha veže',summary:'Posledný overiteľný bod Marty na strážnej veži; záchrana sa nepotvrdila.'}),
]);
export const INVESTIGATION_IDS=Object.freeze(RECORDS.map(record=>record.id));
export const INVESTIGATION_ARCHIVE_ENTRIES=RECORDS;
export const INVESTIGATION_FILED='investigation-filed';
export function investigationRecord(id){return RECORDS.find(record=>record.id===id)??null;}
export function investigationProgress(discovered=[]){
 const found=RECORDS.filter(record=>Array.isArray(discovered)&&discovered.includes(record.id));
 const next=RECORDS.find(record=>!found.includes(record))??null;
 return {count:found.length,total:RECORDS.length,complete:found.length===RECORDS.length,next};
}

// Positions and room limits deliberately keep contextual clues off the main
// action locations. The reader stands on a documented free approach in the
// current room, not on another side of a locked wall.
export function investigationSites({village,tower,villageOffsets,undergroundZ,deckY}){
 const quarters={x:village.x+villageOffsets[0][0],z:village.z+villageOffsets[0][1]};
 const caveZ=undergroundZ-34.2;
 return [
  {id:INVESTIGATION_IDS[0],position:{x:quarters.x+.2,y:1.26,z:quarters.z-2.78},approach:{x:quarters.x+.2,y:1.68,z:quarters.z-1.6},room:{x:quarters.x,z:quarters.z,halfX:3.1,halfZ:2.7},floor:0,yaw:0},
  {id:INVESTIGATION_IDS[1],position:{x:-25.5,y:1.15,z:caveZ+3.06},approach:{x:-25.5,y:1.68,z:caveZ+2},room:{x:-25.5,z:caveZ,halfX:2,halfZ:3},floor:0,yaw:Math.PI},
  {id:INVESTIGATION_IDS[2],position:{x:-65.25,y:1.55,z:caveZ+3.68},approach:{x:-65.25,y:1.68,z:caveZ+2.25},room:{x:-65.25,z:caveZ,halfX:1.0,halfZ:3.65},floor:0,yaw:Math.PI,requires:'story-lab-access'},
  {id:INVESTIGATION_IDS[3],position:{x:tower.x+2.78,y:deckY+1.05,z:tower.z-1.55},approach:{x:tower.x+1.35,y:deckY+1.68,z:tower.z-1.55},room:{x:tower.x,z:tower.z,halfX:2.48,halfZ:2.48},floor:deckY,yaw:-Math.PI/2},
 ];
}
export function mayReadInvestigation(site,player,discovered=[],areas=[]){
 if(!site||!player||![player.x,player.y,player.z].every(Number.isFinite)||discovered.includes(site.id))return false;
 if(site.requires&&!areas.includes(site.requires))return false;
 const {room,approach,floor}=site;
 return Math.abs(player.x-room.x)<=room.halfX && Math.abs(player.z-room.z)<=room.halfZ
   && player.y>=floor+.5&&player.y<=floor+2.7
   && Math.hypot(player.x-approach.x,player.z-approach.z)<=1.25;
}
export function mayFileInvestigation(discovered,areas){
 return investigationProgress(discovered).complete&&Array.isArray(areas)
   && areas.includes('story-cabin-response')&&getRadioChoiceOutcome(areas)!==null
   && !areas.includes(INVESTIGATION_FILED)
   && !areas.includes('story-radio-decision')
   && !areas.some(id=>id.startsWith('story-radio-outcome-'));
}
export function investigationEndingDetail(outcome,areas){
 if(!Array.isArray(areas)||!areas.includes(INVESTIGATION_FILED))return null;
 return ({
  answer:'Spojili ste rozpis, známku, mechanický záznam výstupu a podpis: Marta dosiahla strážnu vežu. Odpovedali ste však na kanál, ktorý pozná jej hlas. Ďalšie pátranie musí pokračovať podľa fyzických značiek, nie podľa volania.',
  silence:'Marta sa dostala až na strážnu vežu. Váš úplný spis určuje východný chodník ako poslednú overenú trasu a umožňuje zúžiť pátranie bez ďalšieho vysielania. Ján a Milan zostávajú nezvestní.',
  discord:'Z nezávislých záznamov viete, že Marta bola pri veži, keď LUMEN použil jej hlas. Rozdelená odpoveď potvrdila, že ani hlas spoluhráča nie je dôkazom totožnosti. Záchranný protokol musí používať iba overené fyzické značky.',
 })[outcome]??null;
}
export function postEndingArchive(areas,discovered=[]){
 if(!areas?.includes('story-radio-decision'))return [];
 const outcome=getRadioChoiceOutcome(areas);
 if(!outcome)return [];
 const filed=areas.includes(INVESTIGATION_FILED);
 return [
   {id:'post-radio-transcript',title:'Záznam poslednej voľby',location:'UZAVRETÝ SPIS / RÁDIO',summary:({
     answer:'Kanál získal nový hlas. Prenos zostáva aktívny; dôveryhodnosť odpovede sa nepotvrdila.',
     silence:'Kanál bol uzavretý bez vysielania. Ďalšie pátranie ostáva oddelené od rádiového signálu.',
     discord:'Operátori odpovedali rozdielne. Signál napodobnil aj hlas mlčiaceho hráča.',
   })[outcome]},
   {id:'post-field-protocol',title:filed?'Overený záchranný protokol':'Predbežný záchranný protokol',location:'UZAVRETÝ SPIS / VYHĽADÁVANIE',
    summary:filed?'Posledná overená stopa Marty: ochodza veže, 02:37, východný chodník. Overiť fyzické značky a nikdy nespoliehať na hlas.'
      :'Pri rozhodnutí neboli založené všetky štyri nezávislé záznamy. Chýbajúce zdroje možno nájsť pri ďalšom prieskume; nemenia už odoslanú voľbu.'}
 ];
}
