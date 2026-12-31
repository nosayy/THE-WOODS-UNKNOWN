import {investigationEndingDetail} from "./campaign-investigation.js";
import {fieldDiagnosis} from "./field-investigation.js";
// Final chapter resolves the missing-patrol thread without over-explaining
// what LUMEN is. This is narrative presentation only; existing vote IDs and
// world milestones remain the authority for outcome/save/network decisions.
export const CAMPAIGN_INTRO="Z Údolia Smrčiny sa nevrátila lesná hliadka. Jej posledný prenos obsahoval vlastný hlas volajúci z druhej strany stromov. Prišli ste nájsť posádku a zistiť, čo sa stalo.";
const ENDINGS=Object.freeze({
 answer:Object.freeze({title:"ODPOVEĎ Z DRUHEJ STRANY",paragraphs:[
  "Odpoveď prešla. Na okamih sa ozval hlas člena nezvestnej hliadky. Potom zopakoval posledné slová, ktoré ste práve vyslovili.",
  "Záznamy potvrdili, že LUMEN dokáže napodobniť hlas. Teraz má ďalší. Signál zostáva aktívny; hliadku sa nepodarilo nájsť."
 ],signature:"— prenos zachytený / zdroj neznámy"}),
 silence:Object.freeze({title:"TICHO PO PRENOSE",paragraphs:[
  "Neodpovedali ste. Prijímač po niekoľkých sekundách stíchol. Z lesa sa ozvali kroky, ale tentoraz sa vzďaľovali.",
  "Záznamy z LUMEN vysvetľujú posledný prenos hliadky, nie jej zmiznutie. Dôkazy máte. Kanál ste uzavreli."
 ],signature:"— prenos ukončený / bez odpovede"}),
 discord:Object.freeze({title:"DVA HLASY, JEDEN SIGNÁL",paragraphs:[
  "Jeden z vás odpovedal. Druhý zostal ticho. Prijímač najprv zopakoval odpoveď a potom prehovoril hlasom toho, kto nehovoril.",
  "LUMEN nereaguje iba na slová. Záznam o dvoch operátoroch už nie je teória. Hliadka zostáva nezvestná a kanál sa zmenil."
 ],signature:"— prenos rozdelený / neznáma odozva"})
});
export function campaignEnding(outcome,areas=[],discovered=[]){
 const base=ENDINGS[outcome]??null;
 if(!base)return null;
 const detail=investigationEndingDetail(outcome,areas);
 const field=fieldDiagnosis(discovered).detail;
 const combined=[detail,field].filter(Boolean).join(' ');
 return combined?{...base,paragraphs:[...base.paragraphs,combined]}:base;
}

// The completed decision is visible at two familiar locations, not just at a
// text overlay. The mast's state is derived from existing vote IDs on restore;
// it cannot change the campaign result or create a different next chapter.
const SIGNAL_AFTERMATH=Object.freeze({
 answer:Object.freeze({beacon:0xffbb60,intensity:3.1,screen:0x593a1b,emissive:0xbb7928,emission:.9,title:'KANÁL STÁLE OTVORENÝ',summary:'Prijímač po odpovedi stále zobrazuje aktívnu frekvenciu. Známy hlas sa stal súčasťou signálu, no totožnosť hliadky nepotvrdil.'}),
 silence:Object.freeze({beacon:0x32363c,intensity:0,screen:0x273342,emissive:0x334454,emission:.10,title:'KANÁL UZAVRETÝ',summary:'Maják stíchol spolu s prijímačom. Fyzické dôkazy zostali zachované; posledný prenos už neodpovedá.'}),
 discord:Object.freeze({beacon:0xd08ca2,intensity:2.5,screen:0x493345,emissive:0x9c5e85,emission:.72,title:'DVE ODPOVEDE / JEDEN ZDROJ',summary:'Prijímač zachoval rozdielnu odpoveď operátorov. Signál má dve hlasové stopy, ale nevie preukázať prítomnosť druhej osoby.'}),
});
export const campaignSignalAftermath=outcome=>SIGNAL_AFTERMATH[outcome]??null;
