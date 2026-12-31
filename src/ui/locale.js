// Interface translation boundary. Canonical quest IDs, checkpoint values,
// peer messages and evidence IDs remain untouched. Unknown authored strings
// deliberately fall back to Slovak rather than guessing at their meaning.
import {RELEASE_EN} from "./release-locale.js";
const EN=Object.freeze({
  ...RELEASE_EN,
  'Zatiaľ bez záznamov.':'No records recovered yet.',
  'NÁHRADNÁ BATÉRIA V BATOHU':'SPARE BATTERY IN BACKPACK',
  'NÁHRADNÁ BATÉRIA / UVOĽNI MIESTO V BATOHU':'SPARE BATTERY / MAKE ROOM IN BACKPACK',
  'SPOLOČNÁ STOPA OVERENÁ':'JOINT CLUE VERIFIED',
  'FYZICKÝ SIGNÁL OVERENÝ':'PHYSICAL SIGNAL VERIFIED',
  'ZÁZNAMY PREPOJENÉ':'RECORDS CONNECTED',
  'NEZÁVISLÁ STOPA ULOŽENÁ':'INDEPENDENT CLUE SAVED',
  'DÔKAZ ULOŽENÝ':'EVIDENCE SAVED',
  'POSLEDNÝ KAMEŇ HODENÝ':'LAST STONE THROWN',
  'WASD — pohyb · myš — pohľad · Shift — beh · Space — skok · C — skrčenie · E — interakcia · F — baterka · G — kameň · I — batoh (v pauze) · H — detaily cieľa · Esc — pauza':'WASD — move · mouse — look · Shift — sprint · Space — jump · C — crouch · E — interact · F — flashlight · G — stone · I — backpack (while paused) · H — objective details · Esc — pause',

  'OTOČ MOBIL NA ŠÍRKU':'ROTATE TO LANDSCAPE','THE WOODS: UNKNOWN sa hrá v horizontálnom režime.':'THE WOODS: UNKNOWN is played in landscape.',
  'Hra je pozastavená. Po otočení pokračuj v hre.':'Game paused. Rotate to continue.',
  'Online svet pokračuje. Spoluhráč aj nebezpečenstvo zostávajú aktívni.':'The online world continues. Your partner and danger remain active.',
  'NAČÍTAVAM LES…':'LOADING THE WOODS…','ZDRAVIE':'HEALTH','BATÉRIA':'BATTERY','VÝDRŽ':'STAMINA',
  'Tábor 04':'Camp 04','Lesná hranica':'Forest boundary','Les':'Woods','Podhorie':'Podhorie',
  'Jaskyňa tieňov':'Shadow Cave','Podzemie':'Underground','Bunker':'Bunker','LUMEN':'LUMEN','Strážna veža':'Watchtower','Vyšetrovanie':'Investigation',
  'Detaily':'Details','Stopa':'Clue','Voliteľné':'Optional','SKRYŤ POMOC':'HIDE HELP',
  'Preskúmať opustený tábor':'Search the abandoned camp',
  'Poľný zápisník na osvetlenom stole môže objasniť, čo sa tu stalo.':'The field notebook on the lit table may explain what happened here.',
  'Zistiť, kam vedú stopy':'Find where the tracks lead',
  'Odtlačky v blate vedú z tábora. Záznamník hliadky môže vysvetliť ich pôvod.':'Tracks in the mud lead away from camp. The patrol recorder may explain their origin.',
  'Preveriť Podhorie':'Investigate Podhorie','Zápisník spomína rádio v chate. Žlté smerovníky vedú do Podhoria.':'The notebook mentions a radio in the cabin. Yellow signposts lead to Podhorie.',
  'Dostať sa do Podhoria':'Reach Podhorie','Rádio zostalo v chate pri tabuli Podhorie.':'The radio was left in the cabin by the Podhorie sign.',
  'Dostať sa do chaty v Podhorí':'Reach the cabin in Podhorie',
  'V chate môže byť záznam o vysielačke. Les už nie je bezpečný.':'The cabin may contain a record about the transmitter. The woods are no longer safe.',
  'Spojenie prerušené':'Contact lost','Návrat k poslednému uloženému bodu.':'Return to the last saved checkpoint.',
  'Preskúmať chatu v Podhorí':'Search the cabin in Podhorie','Záznam pri rádiu môže vysvetliť nezvyčajný signál.':'The record by the radio may explain the unusual signal.',
  'Preskúmať Jaskyňu tieňov':'Explore Shadow Cave','Mapa správcu ukazuje cestu cez západný most k starej banskej trase.':'The caretaker’s map shows the way over the western bridge to the old mining route.',
  'Preniknúť do bunkra':'Enter the bunker','Ťažobný denník spomína bránu a koleso v jaskyni. V bunkri zostal evakuačný záznam.':'The mining log mentions a gate and a wheel in the cave. An evacuation record remains in the bunker.',
  'Získať prístup do laboratória':'Gain access to the laboratory','Podľa záznamu vedúceho zostala prístupová karta na stole v kancelárii.':'The supervisor’s record says the access card was left on the office desk.',
  'Objasniť výskum projektu LUMEN':'Uncover the LUMEN research','Správa z pozorovania vzorky je na laboratórnom stole.':'The sample observation report is on the laboratory table.',
  'Obnoviť núdzové napájanie':'Restore emergency power','V zadnej časti laboratória je ručný rozvádzač.':'There is a manual switchboard at the back of the laboratory.',
  'Zrekonštruovať posledný prenos':'Reconstruct the last transmission','Riadiaci terminál po obnovení okruhu sprístupnil archív.':'Restoring the circuit unlocked the archive in the control terminal.',
  'Overiť signál pri strážnej veži':'Verify the signal at the watchtower','Východ z LUMEN vedie späť do údolia. Prijímač je pri veži na východe.':'The LUMEN exit leads back into the valley. The receiver is near the eastern tower.',
  'Preskúmať nový prenos v Podhorí':'Investigate the new transmission in Podhorie','Rádio v chate by po kontrole prijímača malo zachytiť rovnaký signál.':'After checking the receiver, the cabin radio should pick up the same signal.',
  'Rozhodnúť o odpovedi na signál':'Decide whether to answer the signal','Otvorený kanál čaká na odpoveď. V CO-OP rozhodujú obaja hráči.':'The open channel awaits a reply. In co-op both players decide.',
  'Spojenie ukončené':'Contact ended','Zdroj signálu zostáva v hlbokom lese.':'The source of the signal remains deep in the woods.',
  'Preskúmať sklad':'Search the storeroom','Dostať sa do skladu':'Enter the storeroom',
  'Zápis správcu spomína kufrík pri rádiu a servisný nástroj na protiľahlej stene.':'The caretaker mentions a case by the radio and a tool on the opposite wall.',
  'Servisný kufrík pri rádiu má zaseknutú západku.':'The service case by the radio has a jammed latch.',
  'Západka povolila. Kufrík už nie je zaistený.':'The latch gave way. The case is no longer secured.',
  'V otvorenom kufríku je kľúč od skladu.':'The open case contains the storeroom key.',
  'Kľúč zo servisného kufríka patrí k dverám skladu.':'The key from the service case fits the storeroom door.',
  'Správca nechal mapu starej lesnej trasy v sklade.':'The caretaker left a map of the old forest route in the storeroom.',
  'Na servisnom stole zostal náhradný modul.':'A spare module remains on the service bench.',
  'Pripoj modul do zásuvky. Zvoľ tichý alebo svetelný okruh.':'Connect the module to its socket. Choose the quiet or illuminated circuit.',
  'Modul ešte nie je v zásuvke rozvádzača.':'The module is not yet in the switchboard socket.',
  'Vyber prevádzkový režim: tichý archív alebo plné osvetlenie.':'Choose an operating mode: quiet archive or full lighting.',
  'Spusti núdzový rozvádzač. Zvolený režim ovplyvní svetlo a hluk.':'Start the emergency switchboard. Your selected mode affects light and noise.',
  'Batérie · doplnená':'Batteries · supplied',
  'OŠETRUJEŠ SA':'USING FIRST AID','SPOLUHRÁČ POTREBUJE POMOC':'PARTNER NEEDS HELP','OŽIVIŤ SPOLUHRÁČA':'REVIVE PARTNER','STARÝ POĽNÝ ZÁPISNÍK':'OLD FIELD NOTEBOOK','OTVORIŤ ZÁPISNÍK':'OPEN NOTEBOOK',
  'ODPOVEDAŤ':'ANSWER','ZOSTAŤ TICHO':'REMAIN SILENT','ZAVRIEŤ':'CLOSE','OSOBNÉ VYBAVENIE':'PERSONAL EQUIPMENT','BATOH':'BACKPACK','Vyber predmet v batohu.':'Select an item in your backpack.',
  'POUŽIŤ':'USE','ODHODIŤ 1':'DROP 1','HRA JE POČAS SPRÁVY BATOHA POZASTAVENÁ':'GAME PAUSED WHILE MANAGING BACKPACK',
  'OSOBNÝ ARCHÍV / ZACHOVANÉ DÔKAZY':'PERSONAL ARCHIVE / RECOVERED EVIDENCE','ARCHÍV':'ARCHIVE',
  'POĽNÁ MAPA / ZNÁME MIESTA':'FIELD MAP / KNOWN PLACES','Vzdialenosť a smer ku známemu miestu':'Distance and direction to a known place',
  'Severné vrchy':'Northern Ridges','Jazero ticha':'Silent Lake','Kamenné pustiny':'Rocky Barrens','Stará baňa':'Old Mine','Komplex LUMEN':'LUMEN Facility','Temný hvozd':'Darkwood','Rybárska osada':'Fisher’s Camp','Západné jazero':'Western Lake','Východné jazero':'Eastern Lake','Západný most':'Western Bridge','Južný most':'Southern Bridge',
  'sever':'north','severovýchod':'northeast','východ':'east','juhovýchod':'southeast','juh':'south','juhozápad':'southwest','západ':'west','severozápad':'northwest','v bezprostrednom okolí':'nearby',
  'Vyber známe miesto':'Choose a known place','SPÄŤ DO PAUZY':'BACK TO PAUSE','ZVUK: ZAPNUTÝ':'SOUND: ON','ZVUK: VYPNUTÝ':'SOUND: OFF',
  'PSYCHOLOGICKÝ SURVIVAL HOROR':'PSYCHOLOGICAL SURVIVAL HORROR','LES SI PAMÄTÁ KAŽDÝ KROK.':'THE WOODS REMEMBER EVERY STEP.',
  'Z Údolia Smrčiny sa nevrátila lesná hliadka. Jej posledný prenos obsahoval vlastný hlas volajúci z druhej strany stromov. Prišli ste nájsť posádku a zistiť, čo sa stalo.':'A forest patrol never returned from Smrčiny Valley. Their last transmission carried one of their own voices calling from beyond the trees. You have come to find the crew and learn what happened.',
  'POKRAČOVAŤ':'CONTINUE','NOVÁ HRA':'NEW GAME','2 HRÁČI':'2 PLAYERS','NASTAVENIA':'SETTINGS','KREDITY':'CREDITS','PRIPRAVUJEM LES…':'PREPARING THE WOODS…',
  '04 / ZÁZNAM HLIADKY':'04 / PATROL RECORD','ÚDOLIE SMRČINY':'SMRČINY VALLEY','POSLEDNÝ SIGNÁL · NEZNÁMY':'LAST SIGNAL · UNKNOWN',
  '◉ ZAPNÚŤ ATMOSFÉRU':'◉ ENABLE AMBIENCE','◉ ATMOSFÉRA ZAPNUTÁ':'◉ AMBIENCE ENABLED',
  'SPÄŤ':'BACK','Existujúci checkpoint sa pri spustení novej hry nezmaže okamžite. Nový postup ho však môže nahradiť.':'Starting a new game does not immediately erase your checkpoint. New progress can replace it.',
  'Chceš naozaj začať od začiatku?':'Are you sure you want to start again?','ZAČAŤ NOVÚ HRU':'START NEW GAME','ZRUŠIŤ':'CANCEL',
  'Neuložený postup sa stratí. Posledný checkpoint zostane zachovaný.':'Unsaved progress will be lost. Your last checkpoint will remain.',
  'VRÁTIŤ SA DO MENU':'RETURN TO MENU','Originálny psychologický survival horor.':'An original psychological survival horror.',
  'Projekt':'Project','Technológie':'Technology','3D a animácie':'3D and animation','Originálne modely, Blender a vlastná herná geometria.':'Original models, Blender and custom game geometry.',
  'Zvuky a textúry':'Audio and textures','Originálne efekty a licencované CC0 zdroje.':'Original effects and licensed CC0 assets.','Autori a licencie zvukov ↗':'Audio authors and licences ↗','Autori a licencie textúr ↗':'Texture authors and licences ↗',
  'THE WOODS: UNKNOWN / ONLINE REŽIM':'THE WOODS: UNKNOWN / ONLINE MODE','KOOPERÁCIA':'CO-OP','Dve vysielačky. Jeden spoločný svet. Vytvor reláciu alebo sa pripoj s pozvánkou.':'Two radios. One shared world. Host a session or join using an invite.',
  'VYTVORIŤ RELÁCIU':'HOST SESSION','CELÁ POZVÁNKA':'FULL INVITE','PRIPOJIŤ SA':'JOIN','POŠLI TÚTO POZVÁNKU DRUHÉMU HRÁČOVI':'SEND THIS INVITE TO YOUR PARTNER','SKOPÍROVAŤ POZVÁNKU':'COPY INVITE',
  'ČAKÁM NA HOSTITEĽA…':'WAITING FOR HOST TO START…','ONLINE SPOJENIE VYŽADUJE INTERNET.':'ONLINE PLAY REQUIRES INTERNET.','VSTÚPIŤ DO CO-OP HRY':'START CO-OP GAME','ZRUŠIŤ RELÁCIU':'CANCEL SESSION',
  'SPOLOČNÝ SVET A POSTUP · OSOBNÝ INVENTÁR A ZDRAVIE · INTERNETOVÉ SPOJENIE':'SHARED WORLD & PROGRESS · PERSONAL INVENTORY & HEALTH · INTERNET CONNECTION',
  'PAUZA':'PAUSED','Les nikam neodíde. Zatiaľ.':'The woods are going nowhere. For now.','HLAVNÉ MENU':'MAIN MENU','UKONČIŤ CO-OP A VRÁTIŤ SA DO MENU':'LEAVE CO-OP AND RETURN TO MENU',
  'OTVORIŤ BATOH':'OPEN BACKPACK','ARCHÍV DÔKAZOV':'EVIDENCE ARCHIVE','ULOŽIŤ CHECKPOINT':'SAVE CHECKPOINT','NASTAVENIA GRAFIKY, OVLÁDANIA A ZVUKU':'GRAPHICS, CONTROLS AND SOUND',
  'ROZLÍŠENIE 3D SCÉNY':'3D SCENE RESOLUTION','Automaticky podľa zariadenia':'Automatic by device','Výkon':'Performance','Vyvážené':'Balanced','Vysoké':'High','JAS SCÉNY':'SCENE BRIGHTNESS','HLASITOSŤ ZVUKU':'MASTER VOLUME',
  'CITLIVOSŤ KAMERY':'LOOK SENSITIVITY','MŔTVA ZÓNA JOYSTICKU':'JOYSTICK DEADZONE','INVERTOVAŤ VERTIKÁLNU KAMERU':'INVERT VERTICAL LOOK',
  'DOTYKOVÉ OVLÁDANIE A ROZLOŽENIE':'TOUCH CONTROLS AND LAYOUT','JOYSTICK VPRAVO (ĽAVÁK)':'JOYSTICK ON RIGHT (LEFT-HANDED)','VEĽKOSŤ':'SIZE','VIDITEĽNOSŤ':'OPACITY','OD BOČNÝCH OKRAJOV':'SIDE INSET','VYŠŠIE OD SPODU':'BOTTOM LIFT',
  'BEH':'SPRINT','Držať':'Hold','Ťuknúť / prepnúť':'Tap / toggle','SKRČENIE':'CROUCH','Pohyb':'Move','Akcie':'Actions',
  'PRÍSTUPNOSŤ A GAMEPAD':'ACCESSIBILITY AND GAMEPAD','VEĽKOSŤ TEXTU':'TEXT SIZE','ZMIERNIŤ BLIKANIE BATERKY A ZÁSAHOV':'REDUCE FLASHLIGHT AND DAMAGE FLASHES',
  'VYSOKÝ KONTRAST HUD A VAROVANÍ':'HIGH CONTRAST HUD AND WARNINGS','TITULKY ZVUKOV':'SOUND CAPTIONS','MŔTVA ZÓNA GAMEPADU':'GAMEPAD DEADZONE','POMOC S OVLÁDANÍM PRI TÁBORE':'CAMP CONTROL HINTS',
  'Gamepad: ľavá páčka pohyb, pravá pohľad, A skok, X interakcia, B skrčenie, Y baterka, LB kameň, RB beh, Start pauza. Menu: smerové tlačidlá + A/B.':'Gamepad: left stick move, right stick look, A jump, X interact, B crouch, Y flashlight, LB stone, RB sprint, Start pause. Menu: directional pad + A/B.',
  'OBNOVIŤ PREDVOLENÉ OVLÁDANIE':'RESET CONTROLS','NAŠLA ŤA.':'IT FOUND YOU.','Les stíchol. Tentoraz si sa nestihol skryť.':'The woods fell silent. This time you did not hide in time.','SKÚSIŤ ZNOVA':'TRY AGAIN',
  'SKRČ SA':'CROUCH','VSTAŇ':'STAND','SKOK':'JUMP','SVETLO':'LIGHT','ŤAHOM ROZHLIADAJ':'DRAG TO LOOK','POHYB':'MOVE','MYŠ':'MOUSE','ROZHLIADANIE':'LOOK','HODIŤ KAMEŇ':'THROW STONE','RÁDIO':'RADIO',
  'JAZYK ROZHRANIA':'INTERFACE LANGUAGE','POKRAČOVAŤ V PRIESKUME':'KEEP EXPLORING',
  'Ovládanie:':'Controls:',
  'Pohyb: pravým joystickom.':'Move: right joystick.','Pohyb: ľavým joystickom.':'Move: left joystick.',
  'Obzri okolie potiahnutím ľavej strany obrazovky.':'Drag the left side to look around.','Obzri okolie potiahnutím pravej strany obrazovky.':'Drag the right side to look around.',
  'Svetlo: tlačidlo SVETLO. V tme šetri batériou.':'LIGHT: use the flashlight button. Conserve its battery.',
  'Priblíž sa k zápisníku. Keď sa zobrazí akcia, dotkni sa jej.':'Approach the notebook. Tap the action when it appears.',
  'SKRČ SA: kroky budú tichšie.':'CROUCH: footsteps become quieter.',
  'Pohyb: ľavá páčka.':'Move: left stick.','Rozhliadanie: pravá páčka.':'Look: right stick.',
  'Y: baterka; v tme šetri energiou.':'Y: flashlight; save its battery in the dark.','Priblíž sa k zápisníku; X otvorí ponúknutú akciu.':'Approach the notebook; X starts the available interaction.','B: skrčenie, tichšie kroky.':'B: crouch, quieter footsteps.',
  'Pohyb: WASD.':'Move: WASD.','Obzri okolie myšou.':'Look around with the mouse.','F: baterka; v tme šetri energiou.':'F: flashlight; conserve its charge.','Priblíž sa k zápisníku; E spustí ponúknutú akciu.':'Approach the notebook; E starts the available interaction.','C: skrčenie, tichšie kroky.':'C: crouch, quieter footsteps.',
  'POĽNÝ ZÁPISNÍK / TÁBOR 04':'FIELD NOTEBOOK / CAMP 04','VCHOD DO OPUSTENEJ CHATY':'ABANDONED CABIN ENTRANCE','ZATVORIŤ DVERE':'CLOSE DOOR','OTVORIŤ DVERE':'OPEN DOOR',
  'DVERE DO SKLADU':'STOREROOM DOOR','ZAMKNUTÉ / NÁJDI KĽÚČ':'LOCKED / FIND KEY','KAZETOVÝ ZÁZNAMNÍK / STÔL SPOJENIA':'CASSETTE RECORDER / RADIO TABLE','PREHRAŤ NAHRÁVKU':'PLAY RECORDING',
  'POZNÁMKA PRI RÁDIOVOM PRIJÍMAČI':'NOTE BY THE RADIO RECEIVER','PREČÍTAŤ ZÁZNAM':'READ RECORD','STARÝ ŤAŽOBNÝ ZÁZNAM':'OLD MINING RECORD','STARÉ OVLÁDACIE KOLESO':'OLD CONTROL WHEEL',
  'BRÁNA JE OTVORENÁ':'GATE OPEN','OTOČIŤ KOLESOM':'TURN WHEEL','ZAMKNUTÉ / PREČÍTAJ ZÁZNAM':'LOCKED / READ RECORD','PRÍSTUPOVÁ KARTA / VÝSKUMNÝ KOMPLEX':'ACCESS CARD / RESEARCH FACILITY','ZOBRAŤ KARTU':'TAKE CARD',
  'ZÁZNAM VEDÚCEHO ZARIADENIA':'FACILITY SUPERVISOR RECORD','LABORATÓRIUM / BEZPEČNOSTNÁ BRÁNA':'LABORATORY / SECURITY GATE','ZATVORIŤ BRÁNU':'CLOSE GATE','POUŽIŤ PRÍSTUPOVÚ KARTU':'USE ACCESS CARD','ZAMKNUTÉ / NÁJDI KARTU':'LOCKED / FIND CARD',
  'VÝSKUMNÁ SPRÁVA / PROJEKT LUMEN':'RESEARCH REPORT / PROJECT LUMEN','PREČÍTAŤ SPRÁVU':'READ REPORT',
  'SERVISNÝ MODUL M-07':'SERVICE MODULE M-07','ZOBRAŤ MODUL':'TAKE MODULE','ZÁSUVKA ARCHÍVU':'ARCHIVE SOCKET','ZAPOJIŤ MODUL':'INSTALL MODULE',
  'TICHÝ ARCHÍV / SLABŠIE SVETLO':'QUIET ARCHIVE / DIM LIGHT','ZVOLIŤ TICHÝ OKRUH':'SELECT QUIET CIRCUIT','PLNÉ OSVETLENIE / HLUČNÝ OKRUH':'FULL LIGHTING / NOISY CIRCUIT','ZVOLIŤ PLNÉ SVETLO':'SELECT FULL LIGHT',
  'NÚDZOVÝ ROZVÁDZAČ':'EMERGENCY SWITCHBOARD','OBNOVIŤ NAPÁJANIE':'RESTORE POWER','PREČÍTAJ VÝSKUMNÚ SPRÁVU':'READ RESEARCH REPORT','CHÝBA MODUL M-07':'MODULE M-07 MISSING','MODUL ZAPOJENÝ':'MODULE INSTALLED','REŽIM ZVOLENÝ':'MODE SELECTED','ZAPOJ MODUL':'INSTALL MODULE','ZVOĽ OKRUH':'SELECT CIRCUIT','NEDOSTUPNÉ / PRÍĎ BLIŽŠIE':'UNAVAILABLE / MOVE CLOSER',
  'RIADIACI TERMINÁL / POSLEDNÝ ZÁZNAM':'CONTROL TERMINAL / LAST RECORD','PREHRAŤ ZÁZNAM':'PLAY RECORD',
  'NEZNÁMY MODRASTÝ MINERÁL':'UNKNOWN BLUE MINERAL','ODLOMIŤ VZORKU':'BREAK OFF SAMPLE','PREČÍTAŤ STOPU':'READ CLUE',
  'STARÝ TLAKOVÝ MECHANIZMUS':'OLD PRESSURE MECHANISM','AKTIVOVAŤ DOSKU':'ACTIVATE PLATE','PODRŽAŤ PÁKU':'HOLD LEVER',
  'SKRYTÁ SERVISNÁ PIVNICA':'HIDDEN SERVICE CELLAR','ZOSTÚPIŤ':'DESCEND','REBRÍK / DIELŇA':'LADDER / WORKSHOP','VYLIEZŤ':'CLIMB UP','REBRÍK NA POVALU':'ATTIC LADDER','POKLOP / REBRÍK':'HATCH / LADDER','ZLIEZŤ':'CLIMB DOWN',
  'NÁHRADNÁ BATÉRIA':'SPARE BATTERY','ZOBRAŤ BATÉRIU':'TAKE BATTERY','BATOH PLNÝ':'BACKPACK FULL','LEKÁRNIČKA':'FIRST-AID KIT','ZOBRAŤ LEKÁRNIČKU':'TAKE FIRST-AID KIT',
  'SPOLUHRÁČ / ZÁSOBY':'PARTNER / SUPPLIES','PODAŤ ZÁSOBY':'HAND OVER SUPPLIES',
  'CHRÁNIM SA…':'HIDING…','OPUSTIŤ ÚKRYT':'LEAVE HIDING PLACE','POČKAJ / VÝCHOD BLOKOVANÝ':'WAIT / EXIT BLOCKED','SKRYŤ SA':'HIDE','TERAZ SA NEDÁ SKRYŤ':'CANNOT HIDE NOW',
  'STARÝ RÁDIOVÝ PRIJÍMAČ / NOVÁ FREKVENCIA':'OLD RADIO RECEIVER / NEW FREQUENCY','NALADIŤ SIGNÁL':'TUNE SIGNAL','RÁDIO / ZACHYTENÁ ODPOVEĎ':'RADIO / RESPONSE RECEIVED','ROZHODNÚŤ SA':'DECIDE','ČAKÁ SA NA DRUHÉHO HRÁČA':'WAITING FOR PARTNER','SIGNÁLNA VEŽA / PRIJÍMAČ ZNOVA VYSIELA':'SIGNAL TOWER / RECEIVER TRANSMITTING','SKONTROLOVAŤ PRIJÍMAČ':'CHECK RECEIVER',
  'Vstúpiť do podzemia':'Enter underground','Vyjsť na povrch':'Return to the surface','VZIAŤ':'TAKE','PREČÍTAŤ':'READ','ZAPNÚŤ':'SWITCH ON',
  'VYBITÁ':'EMPTY','BATERKA':'FLASHLIGHT','Batéria baterky je vybitá':'Flashlight battery is empty','BATÉRIA VYBITÁ':'BATTERY EMPTY','BATÉRIA KRITICKÁ':'BATTERY CRITICAL','BATÉRIA SLABNE':'BATTERY LOW',
  'PRÁZDNY SLOT':'EMPTY SLOT','ZDRAVIE JE PLNÉ':'HEALTH FULL','OŠETRIŤ SA':'USE FIRST AID','BATERKA JE PLNÁ':'FLASHLIGHT FULL',
  'Skrčiť sa':'Crouch','Postaviť sa':'Stand','Hodiť kameň':'Throw stone','Vypnúť baterku':'Turn flashlight off','Zapnúť baterku':'Turn flashlight on',
  'Vypnúť zvuk':'Mute sound','Zapnúť zvuk':'Unmute sound','Joystick na pohyb':'Movement joystick','Dotykové ovládanie':'Touch controls','Pauza':'Pause','Potiahni prstom pre rozhliadanie':'Drag to look','Vlož sem celú pozvánku':'Paste the full invite',
});
export function translateInterface(language,source){
  if(language!=='en'||typeof source!=='string')return source;
  if(Object.hasOwn(EN,source))return EN[source];
  if(/^Batérie · \d+\/\d+$/.test(source))return source.replace('Batérie','Batteries');
  if(/^KAMEŇ \d+$/.test(source))return source.replace('KAMEŇ','STONE');
  if(/^OBSADENÉ SLOTY \d+\/\d+$/.test(source))return source.replace('OBSADENÉ SLOTY','USED SLOTS');
  if(/^VÝVOJOVÁ VERZIA \/ HORROR UPDATE /.test(source))return source.replace('VÝVOJOVÁ VERZIA','DEVELOPMENT VERSION');
  const connected=/^SPOJENIE HOTOVÉ · TY SI HRÁČ ([12]) · DRUHÝ HRÁČ JE HRÁČ ([12])\.$/.exec(source);
  if(connected)return `CONNECTED · YOU ARE PLAYER ${connected[1]} · PARTNER IS PLAYER ${connected[2]}.`;
  for(const prefix of ['SKOPÍRUJ KÓD RUČNE: ','FYZICKÝ SIGNÁL OVERENÝ / '])if(source.startsWith(prefix))return EN[prefix]+source.slice(prefix.length);
  const relayNotices={
    ' · TURN RELAY NIE JE NASTAVENÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ.':' · TURN RELAY NOT CONFIGURED; TRY THE SAME WI-FI. CONNECTION IS NOT GUARANTEED.',
    ' · TURN RELAY NEDOSTUPNÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ.':' · TURN RELAY UNAVAILABLE; TRY THE SAME WI-FI. CONNECTION IS NOT GUARANTEED.',
    ' · TURN KONFIGURÁCIA NAČÍTANÁ; SPOJENIE SA EŠTE OVERUJE.':' · TURN CONFIGURATION LOADED; CONNECTION IS NOT YET VERIFIED.',
    ' · TURN RELAY NEDOSTUPNÝ; PRE PRIAME SPOJENIE SKÚS ROVNAKÚ WI-FI.':' · TURN RELAY UNAVAILABLE; TRY THE SAME WI-FI FOR A DIRECT CONNECTION.',
  };
  for(const [suffix,translation] of Object.entries(relayNotices))if(source.endsWith(suffix))return translateInterface(language,source.slice(0,-suffix.length))+translation;
  const countPrefixes={'DÔKAZ ZAZNAMENANÝ / ARCHÍV ':'EVIDENCE RECORDED / ARCHIVE ','PÁTRANIE / NEZÁVISLÁ STOPA ':'INVESTIGATION / INDEPENDENT CLUE ','Hodiť kameň, zostáva ':'Throw stone, remaining ','Prečítať stopu: ':'Read clue: ','KAPITOLA ODOMKNUTÁ / ':'CHAPTER UNLOCKED / '};
  for(const [a,b] of Object.entries(countPrefixes))if(source.startsWith(a))return b+translateInterface(language,source.slice(a.length));
  const patterns=[
    [/^OŠETRENIE DOKONČENÉ \/ \+(\d+) ZDRAVIA$/,'FIRST AID COMPLETE / +$1 HEALTH'],
    [/^BATÉRIA POUŽITÁ · \+(\d+) %$/,'BATTERY USED · +$1 %'],
    [/^BATERKA DOBITÁ \/ \+(\d+) %$/,'FLASHLIGHT RECHARGED / +$1 %'],
    [/^AUTOMATICKÝ CHECKPOINT ULOŽENÝ · (.+)$/,'AUTOSAVE COMPLETE · $1'],
    [/^CHECKPOINT ULOŽENÝ · (.+)$/,'CHECKPOINT SAVED · $1'],
    [/^Jednorazovo doplní (\d+) % energie baterky\.$/,'Restores $1% of the flashlight battery once.'],
    [/^KAMEŇ …$/,'STONE …'],
  ];
  for(const [pattern,replacement] of patterns)if(pattern.test(source))return source.replace(pattern,replacement);
  const radio=/^([1-6]) · (.+)$/.exec(source);
  if(radio&&Object.hasOwn(EN,radio[2]))return radio[1]+' · '+EN[radio[2]];
  if(source.endsWith(' / DVOJITÁ KONTROLA'))return translateInterface(language,source.slice(0,-' / DVOJITÁ KONTROLA'.length))+' / DUAL VERIFICATION';
  return source;
}
const LANGUAGE_KEY='the-woods-unknown-interface-language-v1';
export function createLocaleStore(storage){
  let language='sk';
  try{if(storage?.getItem(LANGUAGE_KEY)==='en')language='en';}catch{}
  return {
    get language(){return language;},
    translate:source=>translateInterface(language,source),
    set(value){
      if(value!=='sk'&&value!=='en')return false;
      language=value;try{storage?.setItem(LANGUAGE_KEY,value);}catch{}return true;
    }
  };
}

// Translate only recognized authored text; user-entered codes and unknown
// narrative content are left byte-for-byte unchanged. No gameplay observer or
// text-driven mechanics. Canonical text nodes are retained for reset/locale change.
export function attachStaticInterfaceLocale(root,store){
  const originals=new WeakMap(),attrs=new WeakMap();
  function apply(){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(node){
        const owner=node.parentElement;
        if(!owner||owner.closest('script,style,input,textarea,.journal-page:not(.evidence-archive-page) p,.journal-page:not(.evidence-archive-page) .journal-page__signature,#evidence-archive-list'))return NodeFilter.FILTER_REJECT;
        return node.nodeValue.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
      }
    });
    let node;
    while(node=walker.nextNode()){
      let record=originals.get(node);
      if(!record||node.nodeValue!==record.last)record={source:node.nodeValue,last:node.nodeValue};
      const next=record.source.replace(/\S(?:[\s\S]*\S)?/,value=>store.translate(value));
      if(next!==node.nodeValue)node.nodeValue=next;
      record.last=node.nodeValue;originals.set(node,record);
    }
    for(const element of root.querySelectorAll('[aria-label],[placeholder],[title]')){
      let records=attrs.get(element)||{};
      for(const attr of ['aria-label','placeholder','title']){
        const value=element.getAttribute(attr);if(value===null)continue;
        let record=records[attr];
        if(!record||value!==record.last)record={source:value,last:value};
        const next=store.translate(record.source);
        if(next!==value)element.setAttribute(attr,next);
        record.last=next;records[attr]=record;
      }
      attrs.set(element,records);
    }
  }
  return {apply};
}
