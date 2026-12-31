import {investigationEndingDetail} from "./campaign-investigation.js";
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
export function campaignEnding(outcome,areas=[]){
 const base=ENDINGS[outcome]??null;
 if(!base)return null;
 const detail=investigationEndingDetail(outcome,areas);
 return detail?{...base,paragraphs:[...base.paragraphs,detail]}:base;
}
