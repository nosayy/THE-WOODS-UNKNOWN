// Service copies, never required evidence. The second side follows a
// pre-existing campaign milestone, so an old checkpoint hears it too.
export function tapeLine(village,under){
 return [
  ['camp',5.81,-25.72,.34,'01  /  POD PLACHTOU','DVA KLINCE',
   'M. držal hrniec a ja som doň urobila dve diery. Na druhej strane potoka sme cez ne prevliekli drôt. Keď naň spadla šiška, hrniec sa rozhojdal a od lesa prišli kroky.',
   'M. chcel natiahnuť drôt pred stan. Presvedčila som ho, aby to nechal pri vode. Noc sme prespali prvý raz po troch dňoch.',
   'Na konci sa ozve moje kýchnutie. Ja som vtedy držala mikrofón na druhej strane potoka.'],
  ['hut',village.x-1.97,village.z+1.86,1.04,'02  /  PODHORIE','DLŽNÍCI',
   'Na spodnej strane kotúča sú dve sumy. Sedem korún za petrolej, štyri za západku. Pod nimi ceruzkou „Zaplatím, keď sa vrátiš.“',
   'M. mi ukázal zadné dvere dielne. Priečka v strede praskla. Keď zapneš rozvodňu a za stenou niečo zavrčí, bež k ponku alebo k prednému východu.',
   'Kov sa rozdrnčí presne vo chvíli, keď v rádiu zapraská stožiar. Potom niekto celkom blízko mikrofónu odrátava drobné.'],
  ['mine',-27.9,under-35.64,-.6,'03  /  ŠTÔLŇA','ĽAVÝ KANÁL',
   'Vozík vyšiel prázdny. V prachu pod ním ostali dve čisté čiary, akoby niekto po celý čas ťahal špičky topánok po zemi.',
   'Vypočula som si ľavý kanál. M. tam udiera kľúčom do koľajnice, raz dlho a dvakrát krátko. Na pravom kanáli počujem rovnaké údery o chvíľu skôr.',
   'Po návrate signálu ostalo na ľavom kanáli iba šúchanie topánok. Na pravom pribudol tretí krátky úder.'],
  ['lab',-66.48,under-33.12,2.52,'04  /  LUMEN','SKÚŠKA TICHA',
   'V protokole je jeden riadok pretretý bielou farbou. Proti svetlu sa dá prečítať „Kontrolný záznam bez obsluhy.“ Podpis M. je vyškrabaný až na druhú stranu.',
   'Technik odviezol poslednú cievku na povrch. O štyri minúty neskôr zapisovač zachytil jeho hlas. Pýtal sa, kde má vrátiť prázdny kotúč.',
   'Keď sa obvod znovu uzavrel, záznam pokračoval. Hlas na páske sa pýta, či mu ešte dlhujem jedenásť korún.']
 ].map(([id,x,z,yaw,site,title,a,b,after])=>({id:'reel-'+id,x,z,yaw,site,title,a,b,after}));
}
export function tapeHit(rows,x,z,clear){
 return rows.find(p=>(p.x-x)**2+(p.z-z)**2<=.85**2&&clear(x,z,p.x,p.z));
}
export function reelEntry(row,returned){
 return {eyebrow:row.site+'  ·  STRANA '+(returned?'B':'A'),title:row.title,
  paragraphs:[row.a,row.b,returned?row.after:'Na kryte je rytina. Kameň dopadajúci k plechovému veku ho rozhojdá. Po chvíli zazvoní druhýkrát.'],
  signature:'— kópia z meracej súpravy 07',status:'POĽNÁ PÁSKA / MIESTNA STOPA'};
}
