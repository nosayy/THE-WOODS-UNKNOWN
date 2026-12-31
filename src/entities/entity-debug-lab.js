// The fault lab is intentionally page-local. It never opens the production
// IndexedDB or joins a real peer session; a reload discards all fixture state.
export function createLabSaveSystem(){
 let saved=null,next=0;
 return Object.freeze({
  async save({world,player}){
   if(!world||!player)throw new TypeError('Testovací stav potrebuje svet a hráča.');
   const savedAt=Date.now(),generationId=`lab-${++next}`;
   saved=structuredClone({world,player,savedAt,generationId,recovered:false});
   return {savedAt,generationId};
  },
  async load({validate=null}={}){
   if(!saved)return null;
   const candidate=structuredClone(saved);
   if(validate!==null){
    try{if(typeof validate!=='function'||validate(structuredClone(candidate))!==true)return null;}
    catch{return null;}
   }
   return candidate;
  },
 });
}

// Concrete fault reproductions rather than an arbitrary teleport/quest grant.
// The starting points are prepared in main; everything after the start uses
// the existing interaction, movement, AI and checkpoint systems.
export const LAB_SCENARIOS=Object.freeze([
 {id:'fresh',label:'Nový začiatok / bez zápisníka',steps:'Obíď zápisník a choď vlastnou trasou.',expected:'Predátor hliadkuje, žiadny falošný dôkaz.'},
 {id:'village',label:'Podhorie pred zápisníkom',steps:'Vojdi do chaty, najprv prečítaj jej záznam, potom sa vráť do tábora.',expected:'Záznam z chaty je skutočný, úvod nepreskočí.'},
 {id:'lumen',label:'LUMEN pred napájaním',steps:'Skús vojsť do odomknuteľného prechodu.',expected:'Zamknutý vstup nepovolí obejsť príbeh.'},
 {id:'refuge',label:'Veža / bezpečné útočisko',steps:'Pozeraj dolu a počkaj pár sekúnd, potom bežným rebríkom zostúp.',expected:'Predátor ostáva na zemi, fyzicky sa pohybuje a neútočí cez výšku.'},
 {id:'hide',label:'Úkryt / bežná interakcia',steps:'Skrč sa, použi SKRYŤ SA a čakaj. Opusť úkryt keď je cesta voľná.',expected:'Žiadny zásah cez pevný kryt; výstup až pri voľnej ceste.'},
 {id:'interrupted',label:'Obnova prerušeného výpadu',steps:'Tlačidlo obnoví izolovaný checkpoint so starým stavom attacking.',expected:'Zruší nedokončený výpad, zachová HP a dočasne ustúpi.'},
 {id:'save',label:'Uložiť testovací stav do RAM',steps:'Ulož aktuálny priebeh, potom sa presuň alebo zober zásobu.',expected:'Záznam existuje iba v tejto otvorenej stránke.'},
 {id:'restore',label:'Obnoviť testovací stav z RAM',steps:'Po uložení sa vzdiaľ a obnov stav.',expected:'Pozícia, dôkazy, zásoby aj predátor sa vrátia do uloženého stavu.'},
 {id:'pause',label:'Prerušenie / pauza simulácie',steps:'Stlač, počkaj päť sekúnd a zvoľ POKRAČOVAŤ.',expected:'Sólový svet čaká; žiadny zásah ani posun predátora cez pauzu.'},
].map(Object.freeze));
