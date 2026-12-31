import {RELEASE_EN} from "./release-locale.js";
// Authored translations of the current original campaign records. Exact-text
// lookup intentionally does not reuse an old translation if the source text
// changes. New material can retain Slovak until a matching entry is supplied.
const EN=Object.freeze({
  ...RELEASE_EN,
  'Poľný zápisník':'Field notebook','TÁBOR 04':'CAMP 04','Osobné poznámky na pracovnom stole opustenej lesnej hliadky.':'Personal notes on the missing forest patrol’s work table.',
  'Kazeta: Lesný okruh 03':'Cassette: Forest Round 03','TÁBOR 04 / SPOJENIE':'CAMP 04 / COMMS','Nahrávka z pracovného stola zachytáva kroky a hlas, ktorý nemal byť na druhej strane lesa.':'A recording from the desk captures footsteps and a voice that should not have come from beyond the woods.',
  'Nočná služba':'Night shift','OPUSTENÁ CHATA':'ABANDONED CABIN','Záznam správcu o signálnej veži a zvláštnom hlase z vysielačky.':'The caretaker’s record about the signal tower and the strange voice on the radio.',
  'Mapa správcu':'Caretaker’s map','SKLAD V PODHORÍ':'PODHORIE STOREROOM','Západný most vedie k starej ťažobnej trase a Jaskyni tieňov.':'The western bridge leads to the old mining route and Shadow Cave.',
  'Zelený prach':'Green dust','ZATOPENÉ KATAKOMBY':'FLOODED CATACOMBS','Ťažobný denník opisuje minerálne žily a ich vplyv na baterku.':'The mining log describes mineral veins and their effect on flashlight charge.',
  'Evakuácia sektora':'Sector evacuation','BUNKER':'BUNKER','Interné oznámenie o evakuácii a opakujúcom sa rádiovom signáli.':'An internal notice about the evacuation and the repeating radio signal.',
  'Výskumná správa':'Research report','LABORATÓRIUM':'LABORATORY','Technický dokument z výskumného komplexu.':'A technical document from the research facility.',
  'LUMEN / posledný prenos':'LUMEN / final transmission','Zachovaný prenos z terminálu LUMEN.':'A preserved transmission from the LUMEN terminal.',
  'Podhorie / ubytovňa':'Podhorie / quarters','Tri mená; Marta mala pripravenú náhradnú trasu cez Jaskyňu tieňov.':'Three names; Marta had prepared an alternate route through Shadow Cave.',
  'Jaskyňa tieňov / chodba':'Shadow Cave / passage','Čas rozdelenia hliadky; Marta zamierila k servisnému výstupu.':'Time when the patrol split; Marta headed for the service exit.',
  'LUMEN / laboratórium':'LUMEN / laboratory','Karta MH-06 opustila LUMEN o 02:19; o dve minúty sa ozvala jej nápodoba.':'Card MH-06 left LUMEN at 02:19; her imitation called two minutes later.',
  'Strážna veža / ochodza':'Watchtower / platform','Posledný overiteľný bod Marty na strážnej veži; záchrana sa nepotvrdila.':'Marta’s last verifiable point at the watchtower; rescue was not confirmed.',
  'Záznam poslednej voľby':'Final choice record','UZAVRETÝ SPIS / RÁDIO':'CLOSED FILE / RADIO','Kanál získal nový hlas. Prenos zostáva aktívny; dôveryhodnosť odpovede sa nepotvrdila.':'The channel acquired a new voice. Transmission remains active; the reply’s authenticity is unconfirmed.',
  'Kanál bol uzavretý bez vysielania. Ďalšie pátranie ostáva oddelené od rádiového signálu.':'The channel was closed without transmitting. Further investigation remains independent of the radio signal.',
  'Operátori odpovedali rozdielne. Signál napodobnil aj hlas mlčiaceho hráča.':'The operators responded differently. The signal imitated even the silent player’s voice.',
  'Overený záchranný protokol':'Verified rescue protocol','Predbežný záchranný protokol':'Preliminary rescue protocol','UZAVRETÝ SPIS / VYHĽADÁVANIE':'CLOSED FILE / SEARCH',
  'Posledná overená stopa Marty: ochodza veže, 02:37, východný chodník. Overiť fyzické značky a nikdy nespoliehať na hlas.':'Marta’s last verified trace: watchtower platform, 02:37, eastern trail. Verify physical markings and never trust a voice.',
  'Pri rozhodnutí neboli založené všetky štyri nezávislé záznamy. Chýbajúce zdroje možno nájsť pri ďalšom prieskume; nemenia už odoslanú voľbu.':'Not all four independent records were filed when the decision was made. Missing sources can be found during further exploration; they do not change the choice already sent.',
  'OSOBNÝ ZÁPISNÍK / ZÁZNAM 04':'PERSONAL NOTEBOOK / RECORD 04','NIEČO JE V LESE':'SOMETHING IS IN THE WOODS',
  'V tábore sme mali zostať len jednu noc. Už tretiu noc počujem kroky okolo stanu aj chaty. V ubytovni na západnom okraji Podhoria som sa tej noci skryl pod posteľou. Kroky chvíľu krúžili okolo domu a potom stíchli.':'We were meant to stay at camp for just one night. For the third night now, I have heard footsteps around the tent and the cabin. That night I hid under the bed in the quarters on the western edge of Podhorie. The footsteps circled the house for a while, then went quiet.',
  'Záznamník zostal na stole spojenia, hlavné rádio som nechal v Podhorí. Od tábora sa drž žltých značiek na severozápad. Dnes som našiel stopy v blate. Viedli až k okraju stromov… a potom sa náhle skončili. Žiadne stopy späť. Ak toto niekto nájde: nechoď za hlasom, ktorý ťa volá z lesa.':'The recorder remains on the communications table; I left the main radio in Podhorie. From camp, follow the yellow signs northwest. Today I found tracks in the mud. They led right to the edge of the trees… then suddenly stopped. None led back. If anyone finds this, do not follow the voice calling you from the woods.',
  '— M. / posledný záznam':'— M. / final entry',
  'KAZETOVÁ NAHRÁVKA / LESNÝ OKRUH 03':'CASSETTE RECORDING / FOREST ROUND 03','NEZASTAVUJ PREHRÁVANIE':'DO NOT STOP PLAYBACK',
  ' [ŠUM PÁSKY] ... Kontrola, počuje ma niekto? Som v tábore pri severnom chodníku. Vysielačka zachytáva kroky, ale v okolí nikto nie je.':' [TAPE NOISE] ... Check, can anyone hear me? I am at camp by the northern trail. The radio is picking up footsteps, but no one is around.',
  ' [HLAS SA STRÁCA] ... Ak sa ozve moje meno z druhej strany stromov, neodpovedajte. Práve som počul vlastný hlas z miesta, kde stojím.':' [VOICE FADES] ... If my name comes from beyond the trees, do not answer. I just heard my own voice from where I am standing.',
  '— poškodená páska / časový údaj chýba':'— damaged tape / timestamp missing',
  'ZÁZNAM Z CHATY / 17. OKTÓBER':'CABIN RECORD / 17 OCTOBER','NOČNÁ SLUŽBA':'NIGHT SHIFT',
  'Signálna veža sa včera v noci sama rozsvietila. Z vysielačky sa ozýval môj hlas, hoci som vtedy spal.':'The signal tower lit up on its own last night. My voice came over the radio, although I was asleep at the time.',
  'Kľúč od skladu je v servisnom kufríku pri rádiu. Západka zase vyvádza; plochý nástroj visí na háku oproti. V sklade zostala mapa starej lesnej trasy. Dnes v noci už nikomu neotvorím.':'The storeroom key is in the service case beside the radio. The latch is acting up again; a flat tool hangs on the hook opposite. The map of the old forest route is still in the storeroom. Tonight I will not open the door to anyone.',
  '— správca chaty':'— cabin caretaker','MAPA SPRÁVCU / ZÁPADNÁ TRASA':'CARETAKER’S MAP / WESTERN ROUTE','CESTA K JASKYNI':'THE WAY TO THE CAVE',
  'Zo zadnej police visí vyblednutý poľný plán. Červenou ceruzkou je vyznačený západný most a Jaskyňa tieňov.':'A faded field plan hangs from the back shelf. The western bridge and Shadow Cave are marked in red pencil.',
  'Z Podhoria sa vydaj na juhozápad. Prejdi západným mostom a sleduj starú značku ťažby. Pri vstupe do jaskyne je záznam, ktorý som tam nemohol nechať na očiach.':'Head southwest from Podhorie. Cross the western bridge and follow the old mining sign. There is a record at the cave entrance that I could not leave in plain sight.',
  'ŤAŽOBNÝ DENNÍK / ZÁZNAM 12':'MINING LOG / RECORD 12','ZELENÝ PRACH':'GREEN DUST',
  'Zelené žily v stene vypúšťajú jemný prach. Keď sa rozvíri, svetlo v baterke slabne dvakrát rýchlejšie. V tej chodbe sa nezdržuj.':'Green veins in the wall release fine dust. When it rises, the flashlight dims twice as fast. Do not linger in that passage.',
  'Kamennú bránu ovláda koleso pri severnej stene. Bez tohto záznamu by si ho možno ani neskúsil otočiť. Za bránou je komora, ktorú sme mali nechať zatvorenú.':'A wheel by the northern wall controls the stone gate. Without this entry, you might not even try turning it. Beyond the gate is a chamber we should have left sealed.',
  '— zápis baníka, dátum nečitateľný':'— miner’s entry, date illegible',
  'BUNKER / INTERNÉ OZNÁMENIE 06':'BUNKER / INTERNAL NOTICE 06','EVAKUÁCIA SEKTORA':'SECTOR EVACUATION',
  'Všetci pracovníci sa mali presunúť do laboratória. Hlavný východ je zavalený a vonkajší rádiový signál sa opakuje v slučke.':'All staff were meant to move to the laboratory. The main exit has collapsed and the external radio signal is repeating on a loop.',
  'Prístupová karta vedúceho zostala na stole. Ak sa ozve hlas z ventilačnej šachty, nereagujte. Záznamy o projekte LUMEN sa nesmú dostať mimo komplexu.':'The supervisor’s access card was left on the desk. If a voice comes from a ventilation shaft, do not respond. Records concerning Project LUMEN must not leave the facility.',
  '— bezpečnostná služba / posledná zmena':'— security service / final shift',
  'LABORATÓRIUM / SPRÁVA 001':'LABORATORY / REPORT 001','REAKCIA NA ZVUK':'RESPONSE TO SOUND',
  'Vzorka L-01 nereaguje na svetlo ani pohyb. Aktivuje sa iba pri opakovanom zvukovom impulze. Po každom teste sa jej poloha mení, hoci pozorovacia komora zostáva uzamknutá.':'Sample L-01 does not respond to light or movement. It activates only in response to a repeated sound impulse. Its position changes after every test, although the observation chamber remains locked.',
  'Núdzový modul M-07 zostal na servisnom stole. Archív má dva okruhy: tichý udrží len slabé svetlo; plné osvetlenie rozsvieti chodby, ale jeho hluk môže prilákať vzorku. Záznam posledného testu sprístupní ktorýkoľvek. Ak počuješ vlastný hlas, test sa už začal.':'Emergency module M-07 remains on the service bench. The archive has two circuits: the quiet one supports only dim light; full lighting illuminates the corridors, but its noise may attract the sample. Either grants access to the final test record. If you hear your own voice, the test has already begun.',
  '— výskumný tím / projekt LUMEN':'— research team / Project LUMEN',
  'PROJEKT LUMEN / AUTOMATICKÝ ZÁZNAM 009':'PROJECT LUMEN / AUTOMATIC RECORD 009','NEODPOVEDAJTE':'DO NOT ANSWER',
  'Ak sa v lese ozve hlas člena vášho tímu, neodpovedajte. Vzorka dokáže napodobniť hlas aj spôsob reči. Zariadenie jej neposkytlo mená operátorov. Napriek tomu ich vyslovila správne.':'If the voice of a team member comes from the woods, do not answer. The sample can imitate voices and patterns of speech. The facility never provided it with the operators’ names. Nevertheless, it pronounced them correctly.',
  'Posledná veta je zaznamenaná hlasom jedného z operátorov: „Neotváraj. Ja som ešte vonku.“ Časová pečiatka je o tri hodiny neskôr než výpadok napájania. V zázname sú uvedené dve aktívne osoby.':'The final sentence was recorded in the voice of one of the operators: “Do not open it. I am still outside.” The timestamp is three hours after the power outage. The record lists two active people.',
  '— automatický archív / LUMEN':'— automatic archive / LUMEN',
  'RÁDIO / SPOLOČNÉ ROZHODNUTIE':'RADIO / SHARED DECISION','RÁDIO / POSLEDNÝ PRENOS':'RADIO / FINAL TRANSMISSION','ODPOVEĎ ALEBO TICHO':'ANSWER OR SILENCE',
  'Prijímač zachytil krátky signál. Je slabý, ale opakuje sa v pravidelných intervaloch.':'The receiver picked up a brief signal. It is weak but repeating at regular intervals.',
  '— otvorený kanál':'— open channel',
  'PODHORIE / SÚKROMNÝ ZÁZNAM':'PODHORIE / PRIVATE RECORD','POD DREVENOU DOSKOU':'BENEATH THE WOODEN BOARD',
  'Keď zhasnú svetlá, ozve sa to pri prednom vchode. Z doliny príde hlas, potom už len škriabanie po doskách. Neotváraj mu.':'When the lights go out, it can be heard at the front entrance. A voice comes from the valley, followed by scratching on the boards. Do not open the door to it.',
  'Zadný servisný východ sa dá odistiť zvnútra aj zvonka. Malý poklop pred zadnou stenou vedie do servisnej pivnice; ukryl som tam poslednú batériu a lekárničku. Vozík posuň cez predný vchod až po otvorení zadnej cesty.':'The rear service exit can be unlocked from either side. A small hatch in front of the rear wall leads to the service cellar; I hid the last battery and a first-aid kit there. Move the cart across the front entrance only after opening the rear route.',
  '— záznam údržbára, neznámy dátum':'— maintenance worker’s record, date unknown',
  'STRÁŽNA CHATA / NOČNÁ HLIADKA':'RANGER CABIN / NIGHT PATROL','POD STRECHOU':'UNDER THE ROOF',
  'Na povale som čakal, až prestane obchádzať chatu. Vietor utíchol, potom som počul, ako dlhé pazúry prechádzajú po vonkajších doskách.':'I waited in the attic until it stopped circling the cabin. The wind died down, then I heard long claws scraping the outer boards.',
  'Z rebríka bolo vidieť svetlo pri mohutnom vývrate na okraji lesa. V rádiu sa chrapľavý hlas ozval dvakrát, ale druhý strážca tú noc nedorazil.':'From the ladder I could see a light near the huge uprooted tree at the forest edge. A hoarse voice came over the radio twice, but the second ranger never arrived that night.',
  '— strážca lesnej služby':'— forest service ranger',
  'PODHORIE / SLUŽOBNÝ ROZPIS':'PODHORIE / DUTY ROSTER','Kto bol v sektore 04':'Who was in sector 04',
  'V služobnom rozpise sú mená troch ľudí: výskumníčka Marta Hrivnáková, technik Ján Varga a lesný sprievodca Milan Bielik. Vysielačky si mali medzi zmenami vymeniť podľa sériových čísel, nie podľa hlasu.':'The duty roster lists three people: researcher Marta Hrivnáková, technician Ján Varga and forest guide Milan Bielik. They were to exchange radios between shifts using serial numbers, not voices.',
  'Pri Martine je dopísaná náhradná trasa: západný most, stará baňa, núdzový výstup LUMEN. Na poslednej zmene sa nikto neodpísal. Zoznam dokazuje, kto tam bol, nie kto sa vrátil.':'An alternate route is noted beside Marta’s name: western bridge, old mine, LUMEN emergency exit. No one signed off after the last shift. The roster proves who was there, not who returned.',
  '— kópia rozpisu / ubytovňa':'— roster copy / quarters',
  'BAŇA / POĽNÁ IDENTIFIKÁCIA':'MINE / FIELD IDENTIFICATION','Identifikačná známka 04-17':'Identification tag 04-17',
  'Na stene pri núdzovej značke visí pretrhnutá šnúrka s identifikačnou známkou Jána Vargu, číslo 04-17. Vedľa je zachytený útržok jeho poznámky: 02:14, rozdeľujeme sa, Marta smeruje k servisnému výstupu.':'A torn cord with Ján Varga’s identification tag, number 04-17, hangs on the wall by an emergency sign. A fragment of his note remains beside it: 02:14, splitting up, Marta heading for the service exit.',
  'Ďalší riadok je nečitateľný. Milan odtiaľ mohol odísť; nezostala po ňom nijaká spoľahlivá stopa. Hlas, ktorý sa neskôr ozval z rádia, nedokazuje, že Ján ešte žil.':'The next line is illegible. Milan may have left; no reliable trace of him remains. The voice that later came over the radio does not prove Ján was still alive.',
  '— známka 04-17 / nájdená na múre':'— tag 04-17 / found on wall',
  'LUMEN / NEZÁVISLÁ ČASOVÁ STOPA':'LUMEN / INDEPENDENT TIMESTAMP','Záznam núdzového výstupu':'Emergency exit record',
  'Nezávislý mechanický zapisovač uvádza otvorenie núdzového výstupu o 02:19. Prístupová karta MH-06 bola použitá iba raz a tlaková podlaha zaznamenala prechod jednej osoby.':'An independent mechanical recorder reports the emergency exit opening at 02:19. Access card MH-06 was used only once, and the pressure floor registered one person passing through.',
  'O 02:21 prijímač zachytil výzvu v Martinom hlase z podzemného sektora, hoci snímač výstupu už zaznamenal odchod. Nápodoba hlasu nedokáže zmeniť fyzický záznam snímača.':'At 02:21 the receiver picked up a call in Marta’s voice from the underground sector, although the exit sensor had already registered her departure. Voice imitation cannot alter the physical sensor record.',
  '— núdzový systém / neprepisovateľný papierový výpis':'— emergency system / immutable paper printout',
  'STRÁŽNA VEŽA / KNIHA ODCHODOV':'WATCHTOWER / DEPARTURE LOG','Posledný podpis na veži':'Last signature at the tower',
  '02:37 — M. Hrivnáková. Sprevod sa rozdelil. V teréne som sa riadila mechanickými značkami, nie hlasom. Zostupujem po východnom chodníku, nasledujúca kontrola na hranici lesa.':'02:37 — M. Hrivnáková. The party split up. In the field I followed mechanical markings, not voices. Descending along the eastern trail; next check at the forest boundary.',
  'Podpis a čas zodpovedajú nezávislým záznamom z bane a LUMEN. Je to posledný overiteľný bod jednej členky hliadky. Ján a Milan zostávajú nezvestní.':'The signature and time agree with the independent records from the mine and LUMEN. It is the last verifiable point of one patrol member. Ján and Milan remain missing.',
  '— vlastnoručný podpis / kniha veže':'— handwritten signature / tower log',
  'Spojili ste rozpis, známku, mechanický záznam výstupu a podpis: Marta dosiahla strážnu vežu. Odpovedali ste však na kanál, ktorý pozná jej hlas. Ďalšie pátranie musí pokračovať podľa fyzických značiek, nie podľa volania.':'You connected the roster, tag, mechanical exit record and signature: Marta reached the watchtower. But you answered a channel that knows her voice. Further searches must follow physical markings, not calls.',
  'Marta sa dostala až na strážnu vežu. Váš úplný spis určuje východný chodník ako poslednú overenú trasu a umožňuje zúžiť pátranie bez ďalšieho vysielania. Ján a Milan zostávajú nezvestní.':'Marta reached the watchtower. Your complete file identifies the eastern trail as the last verified route and allows the search to narrow without further transmissions. Ján and Milan remain missing.',
  'Z nezávislých záznamov viete, že Marta bola pri veži, keď LUMEN použil jej hlas. Rozdelená odpoveď potvrdila, že ani hlas spoluhráča nie je dôkazom totožnosti. Záchranný protokol musí používať iba overené fyzické značky.':'The independent records show that Marta was by the tower when LUMEN used her voice. The split response confirmed that even a partner’s voice is not proof of identity. The rescue protocol must use verified physical markers only.',
  'KONIEC KAPITOLY / ÚDOLIE SMRČINY':'CHAPTER END / SMRČINY VALLEY','ZÁVER PRÍPADU / ÚDOLIE SMRČINY':'CASE CONCLUSION / SMRČINY VALLEY','ODPOVEĎ Z DRUHEJ STRANY':'THE ANSWER FROM BEYOND',
  'Odpoveď prešla. Na okamih sa ozval hlas člena nezvestnej hliadky. Potom zopakoval posledné slová, ktoré ste práve vyslovili.':'The answer went through. For a moment, a voice from the missing patrol spoke. Then it repeated the last words you had just said.',
  'Záznamy potvrdili, že LUMEN dokáže napodobniť hlas. Teraz má ďalší. Signál zostáva aktívny; hliadku sa nepodarilo nájsť.':'The records confirmed that LUMEN can imitate voices. Now it has another. The signal remains active; the patrol could not be found.',
  '— prenos zachytený / zdroj neznámy':'— transmission intercepted / source unknown',
  'TICHO PO PRENOSE':'SILENCE AFTER THE TRANSMISSION',
  'Neodpovedali ste. Prijímač po niekoľkých sekundách stíchol. Z lesa sa ozvali kroky, ale tentoraz sa vzďaľovali.':'You did not answer. After a few seconds the receiver fell silent. Footsteps came from the woods, but this time they were receding.',
  'Záznamy z LUMEN vysvetľujú posledný prenos hliadky, nie jej zmiznutie. Dôkazy máte. Kanál ste uzavreli.':'The LUMEN records explain the patrol’s final transmission, not its disappearance. You have the evidence. You closed the channel.',
  '— prenos ukončený / bez odpovede':'— transmission ended / no reply',
  'DVA HLASY, JEDEN SIGNÁL':'TWO VOICES, ONE SIGNAL',
  'Jeden z vás odpovedal. Druhý zostal ticho. Prijímač najprv zopakoval odpoveď a potom prehovoril hlasom toho, kto nehovoril.':'One of you answered. The other stayed silent. The receiver first repeated the answer, then spoke in the voice of the one who had not said a word.',
  'LUMEN nereaguje iba na slová. Záznam o dvoch operátoroch už nie je teória. Hliadka zostáva nezvestná a kanál sa zmenil.':'LUMEN does not only respond to words. The record of two operators is no longer a theory. The patrol remains missing, and the channel has changed.',
  '— prenos rozdelený / neznáma odozva':'— transmission split / unknown response',
  '[Hlas z prijímača] „Ja som ešte vonku.“':'[Voice from the receiver] “I am still outside.”',
  '[Dva prekryté hlasy] „Ja som ešte vonku.“':'[Two overlapping voices] “I am still outside.”',
  '[Krátke cvaknutie, šum. Kanál stíchol.]':'[Brief click, static. The channel fell silent.]',
});
const RADIO_PREFIX='Odpoveď môže prezradiť ďalší hlas. Mlčanie znamená, že hliadku už cez tento kanál neoslovíte. ';
export function translateStory(language,source){
  if(language!=='en'||typeof source!=='string')return source;
  if(Object.hasOwn(EN,source))return EN[source];
  if(source.startsWith(RADIO_PREFIX)){
    const tail=source.slice(RADIO_PREFIX.length);
    const count=/^Voliteľné pátranie: (\d+\/\d+) nezávislých záznamov\. Môžete rozhodnúť teraz alebo najprv dokončiť spis\.$/.exec(tail);
    const translated=tail==='Štyri nezávislé záznamy už potvrdili poslednú fyzickú stopu Marty.'?'Four independent records have confirmed Marta’s last physical trace.':tail==='Nie všetky záznamy sa podarilo spojiť. Môžete rozhodnúť teraz alebo pokračovať v pátraní.'?'Not all the records could be connected. You can decide now or keep investigating.':count?`Optional investigation: ${count[1]} independent records. You can decide now or finish the file first.`:null;
    if(translated)return 'Answering may give the signal another voice. Silence means you will no longer contact the patrol on this channel. '+translated;
  }
  if(source.startsWith('TERÉNNY PRÍSTROJ / '))return 'FIELD INSTRUMENT / '+translateStory(language,source.slice('TERÉNNY PRÍSTROJ / '.length));
  // Compound ending paragraphs and supplements are made from known complete
  // phrases. Translate the whole composition only when every component is known.
  let remaining=source,translated=[];
  while(remaining){
    const count=/^Overené stanice: (\d+\/\d+)\.$/.exec(remaining);
    if(count){translated.push('Verified stations: '+count[1]+'.');remaining='';break;}
    const match=Object.keys(EN).filter(key=>remaining===key||remaining.startsWith(key+' ')).sort((a,b)=>b.length-a.length)[0];
    if(!match)break;
    translated.push(EN[match]);remaining=remaining.slice(match.length).trimStart();
  }
  if(!remaining&&translated.length)return translated.join(' ');
  return source;
}
