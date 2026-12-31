# THE WOODS: UNKNOWN — kompletný výtvarný a technický audit 21.0

**31. 12. 2026 | audit commitu c9d4282dbe043a79da64e620fda55625d0210ea3 | návrh etapy 22**

## Verdikt

Hra funguje, ale vizuálne ešte nie je na úrovni, ktorú chce Dávid vydať. 21.0 nahradila časť primitívov skutočnými zdrojovými modelmi a materiálmi; zlepšila vodu, svetlá aj niektoré stavby. Problémom nie je ďalšia chýbajúca textúra: **celé scény sú príliš prázdne, rovnomerné, generické a slabo komponované**. Detailný predátor a dobré menu sú na vyššej výtvarnej úrovni než svet. Pridávanie ďalších efektov bez prestavby scény iba zvyšuje náklady.

Náš smer: opustené stredoeurópske lesné údolie, výskumná hliadka, odľahlé zariadenie LUMEN; skutočný, špinavý a znepokojivý priestor. Každá lokalita má vlastný charakter, ale patrí do jedného sveta. Zachovať prvú hru, príbeh, mapu, existujúce herné súradnice/ID kolízií, mechaniky, uloženie, protokol, predátora, menu a CO-OP. Žiadna druhá kapitola, APK/AAB, Google Play balenie ani zmena mobilného ovládania v tomto bloku. Žiadne napodobňovanie cudzích assetov ani platené služby bez schválenia.

**Tento audit je read-only voči hre.** Práca na samotnej implementácii bude nasledovať po schválení. Najprv jedna reprezentatívna výtvarná skúška na reálnych herných kamerách, potom podľa prijatého štandardu zvyšok scény; nie ďalšia séria miniatúrnych kozmetických updateov.

## 1. Dôkazový rozsah a istota

- Presný commit 21.0, mobilný landscape 844×390, High pri DPR 1,6; skutočný renderer Three.js v lokálnom Chromium/SwiftShader. Nie AI vygenerované koncepty.
- Celá aktívna kampaň Survival seed 4: **1 102,52 m / 332,95 s simulovaného času**, 6 697 framov, 12 dôkazov, záver answer, 65 HP, nula JS chýb. **24** skutočných renderov počas trasy, pohybu, interakcií a AI približne každých 14 sekúnd. Ostatné simulačné framy preskakujú GPU kreslenie na urýchlenie reprodukcie: nie skutočná herná dĺžka nového hráča ani FPS POCO.
- **63** samostatných renderov: 38 High kamier (všetkých 12 mapových landmarkov, tábor, chodníky, chaty, voda, podzemie a veža), 14 tých istých kamier Low/Balanced, 5 High bez baterky, 6 staged kamier predátora a partnera pri 3 a 12 m. Nula page/Three.js chýb. Kamera tower-deck bola označená ako blokovaná/staged – nie dôkaz bežnej priechodnosti, ktorá je overená samostatnou aktívnou cestou. Gated predmety na staged snímkach neboli nútene odomknuté.
- Ďalších **16 rovnakých High orientačných meraní** (4 smery kamery v 4 zónach), A/B priameho renderovania s tieňom a bez neho. Deväť priečnych rezov rieky po 0,25 m, terénové vzorky v zónach po 2 m a celoplošne po 6 m, kontrola GLB a materiálov. Spolu 87 nových záberov a 16 samostatných renderovacích meraní; 4 kompaktné dôkazové atlasy, nie 87 fotiek v chate.
- Predošlý release 21.0: 569 Node testov a dva prehliadače cez lokálny CO-OP relay úspešné. Terajší audit nepredstavuje nový fyzický test na POCO, Lenovo ani NAT/WebRTC na internete. Merania software renderera nie sú reálne FPS telefónu. Všetky kamery a metriky sú v prílohe dôkazov.

## 2. Konkrétne vizuálne nedostatky každej skupiny scén

| Lokalita | Dôkaz / názov záberu | Nález | Rozhodnutie |
|---|---|---|---|
| Tábor a začiatok | 00-spawn, 01-field-recording-01, spawn-high, camp-rain-high, camp-ground-high | Príliš široká rovná plocha, jednoduchá silueta stanu/plotu, opakované mapové tabule, roztrúsená papraď. Osvetlený stôl je už dobrý detail, ale osamotený. | Zoskladať prirodzený okraj lesa, korene, skupiny stromov, mikroterén, priestor stanu a skutočné kotvenie, stopy narýchlo opustenej hliadky. Zachovať funkčné predmety a voľné koridory. |
| Cesty a les, Darkwood | 02-Podhorie_approach, 05-bridge, 17–21-return_to_Podhorie, forest-route-high, darkwood-high | Opakujúci sa rytmus stromov, izolované listy, príliš pravidelné paprade, vzdialené siluety a dither. Stavba lesa nemá tri vizuálne vrstvy. | Biomy s prirodzenými vekmi, skupinami, svetlinami, koreňmi, pňami, opadaným drevom, vrstveným porastom; odlišná hustota Darkwoodu. Nepridávať blokujúce stromy bez parity kolízií. |
| Northern Ridges / Rocky Barrens | northern-ridges-high, rocky-barrens-high | Aj keď terén tu nie je matematicky plochý, kopec pôsobí ako hladký neporastený piesočnatý svah s roztrúsenými kameňmi. | Členené masívy, zreteľná geológia, sutina a erózia podľa sklonu; vlastné materiálové kombinácie horského pásma. |
| Podhorie | valley-outpost-exterior-high, 23-return_to_Podhorie, 03-cabin-record, room-story-high | Lepšie drevené debnenie, stále jednotný pôdorys a čisté bloky, opakované fasády. Blízky kužeľ baterky robí z detailov svetlú škvrnu. | Exteriér vytvoriť ako miesto skutočného bývania, každú chatu odlíšiť tvarom a účelom; rámy, obruby, odkvapy, spoje, nové miestne svetlo. |
| Rybárske a ostatné chaty | fishers-camp-exterior-high, room-fishers-camp-high, room-hut201-high, room-hut187-high, room-hut1200-high, room-village-* | Nové textúry, ale rovnaký regál/stôl/výška svetla a rozloženie; nevzniká dojem rôznych príbehov miestností. | Charakteristická výbava a asymetria: rybár, servis, stráž, dielňa, zásoby, ubytovanie. Rovnaké interakcie, iný výtvarný set. |
| Rieka / mosty a tri jazerá | bridge-1-high, bridge-2-high, river-bank-*, silent-lake, twin-lakes-* | Rieka stále pôsobí ako kanál, jednoduché zábradlie a rovnaké brehy. Jazerá na vzdialenom zábere strácajú identitu. | Mokrá plytčina, nánosy, bahno, porast v skupinách a sediment; reálna konštrukcia mostov, guľatiny/dosky/spoje. Odlíšiť brehy a orientačné siluety. |
| Dážď / kaluže | camp-ground-high, camp-rain-high, 22-return_to_Podhorie | Dielektrická voda je výrazný posun od modrých plôch. Pri určitých uhloch sa kaluž stále číta ako tmavá škvrna na placke; podobné tvary sa opakujú. | Kaluže previazať so zemnou mikrodepresiou a odvodnením; zmenšiť pravidelnosť 18 m masky; mokré oblasti vrstviť podľa sklonu. Zachovať vlnky aj funkčný odrazový základ. |
| Shadow Cave / Mine Cavern | shadow-cave-portal-high, mine-cavern-portal-high, 09-shadow-cave-in, cave-gallery-high, mine-wheel-high, mine-crystal-high | Skutočný skalný materiál je lepší; samotný portál stále pôsobí ako položený skalný objekt na ploche, nie ako krajina, ktorá pokračuje do podzemia. Banská mechanika farebne jednoduchá a bez ťažkého kovu. | Zapustiť geológiu do svahu a vrstiev skál. Výrub, opory, koľaje, blato/štrk, prechod svetla. Kovový ovládací mechanizmus so spojmi, štítkom a čitateľnou siluetou. Zachovať tunely a puzzle. |
| Bunker a LUMEN | 11-bunker-lab-door, 12-bunker-power-console, lumen-facility-exterior-high, bunker-high, lumen-main-high, lumen-archive-high | Najsilnejší vnútorný smer, ale zblízka generické panely/hranaté rámy, bledý kruh baterky pri štítkoch, málo rozlíšených materiálov a účelu výskumných priestorov. | Spoločný priemyselný atlas trimov, rohy/tesnenia/brúsený kov, samostatné technické zóny (archív, prístroj, chodba, napájanie, exteriér), lokálny vizuál podľa existujúcich svetelných stavov. |
| Veža / signál | watchtower-high, 15-watchtower-ladder, 16-signal-mast-return | Nízka čitateľnosť konštrukcie, geometria oplotenia je čierny rovný blok, signál a plot nedávajú dojem prevádzkovaného miesta. | Viditeľné nosníky/traverzy, realistické spoje, oceľ, káble a údržbové prvky, priestorový orientačný bod bez pridanej šípky. Zachovať rebrík a výšku. |
| Predmety a viewmodel | 01-field-recording-01, 03-cabin-record, 10-investigation-cave-tag, 00-spawn | Deväť nových CC0 predmetov pomohlo, ale staré škatule, ovládače, stoly, rádiá, rukavica a baterka sú na blízko nekonzistentné. Nový okrový model baterky má skutočný zdroj, celkový úchop a lacná farba rušia. | Jeden referenčný kit výskumníka; nové komplexné modely len pre hero props blízko hráča, zmysluplný detail a správna mierka. Skosený okraj a kvalitná väzba materiálov sú dôležitejšie než množstvo detailov. |
| Predátor a spoluhráč | actor-predator-*, actor-partner-* (staged) | Predátor je zásadne vyššej úrovne než svet. Partner pôsobí ako rigidná figurína najmä zblízka; jeho vizuál je neporovnateľný s predátorom. | Predátorov model, siluetu, animácie aj mechaniku zachovať. Iba prezentácia v svetle a rozpočet. Partner: lepšie váhy kĺbov a držanie, výstroj a animácie; čitateľná silueta. |
| Hmla / noc / svetlá | spawn-high, spawn-dark, camp-rain-dark, room-story-dark, mine-wheel-dark, lumen-main-dark, aktívne 03/11/12 | Vonkajšie lokality zdieľajú sivomodrý závoj; v interiéri často úplná tma okrem ostrého kruhu, ktorý môže prepáliť štítok. | Lokálny svetelný dizajn, tri hĺbkové vrstvy, jasný zdroj svetla, mäkkosť a nepriamy odraz, miestne farby, charakteristické prechody. Nie globálne zosvetlenie alebo nadmerný bloom. |
| Menu a HUD | reálny 21.0 štart a aktívna kampaň | Menu má dobrý výraz a hierarchiu. HUD a ovládanie zaberajú obraz, ale je to oddelená schválená etapa. | Menu zachovať; až keď výtvarné scény prejdú, samostatne riešiť mobilné ovládanie. FPS overlay zostáva debug, nie retail. |

### 2.1 Zásadný koreň: terén nie je iba zle natretý

[src/world/valley.js#L123-L144](../../src/world/valley.js#L123-L144) používa dvojmetrovú zdieľanú výškovú mriežku. Výška sa tlmí násobením minimom clearing/site/river grade. V tábore je clearing jadro prakticky nulové; v okolí lokality do 16 m a pri rieke do 14 m je grade nulový. To vysvetľuje plošný dojem.

Vzorky 2 m v kruhoch, „ploché“ znamená rozdiel najvyššej/najnižšej výšky bodu a jeho 1 m susedov < 0,02 m; len suché neblokované vzorky.

| Zóna | Polomer | Ploché vzorky | Rozsah výšky |
|---|---:|---:|---:|
| Tábor | 30 m | **81,1 % (575 z 709)** | 0–1,16 m |
| Podhorie | 24 m | **43,5 %** | 0–1,10 m |
| Jaskyňa tieňov | 24 m | 38,3 % | 0–2,08 m |
| Baňa | 24 m | 35,1 % | 0–3,39 m |
| LUMEN | 24 m | 35,8 % | 0–5,16 m |
| Veža | 24 m | 38,3 % | 0–4,32 m |
| Rybárska osada | 24 m | **52,3 %** | −0,78–0,88 m |
| Most 1 / most 2 | 25 m | 31,6 % / 31,3 % | −0,57–0,65 / −0,54–0,55 m |
| Temný les | 24 m | 0,7 % | 1,68–4,45 m |
| Severné hrebene / Skalnaté pustiny | 24 m | 0 % / 0 % | 23,84–50,21 / 4,13–11,82 m |

Celá hrubá mapa (17 820 suchých neblokovaných vzoriek po 6 m): **2,95 %** plochých. Problém teda netreba riešiť chaotickým prerobením celej topografie; najhoršie sú dôležité lokality a brehy, ktoré hráč vidí najčastejšie. Kde sa meniť fyzický heightfield nebude, musí vizuálna mikrogeometria zostať v bezpečnej tolerancii, aby nevytvárala neexistujúce schody/plávanie. Pri väčšej zmene výšky render a fyzika musia dostať rovnaký deterministický model s regresiou každého prechodu.

Lesné inštancie sú rozdelené prevažne náhodným rozmiestnením z pevného seedu (24 200 kandidátov, vynechaný pás pri cestách a stanovištiach; [valley-scene.js:424–455](../../src/world/valley-scene.js#L424-L455)). High už pozná zdrojové geometrie/alpha atlas, ale [forest-lod.js:195](../../src/world/forest-lod.js#L195) používa screen-door vzor v LOD prechode; v obrazovej siluete je stále viditeľný. [understory.js:34,64](../../src/world/understory.js#L34) má High-only dva kruhové pooly po max 320 kusov a odrezávanie v 18–23 m. V aktuálnych záberoch forest-route bolo 268 forest inštancií a 548 understory inštancií s viditeľným príznakom (nejde o počet unikátnych stromov na obrazovke ani viditeľných pixelov). High používa viac rastlín, nie kompaktnejší ekosystém. V riešení zmeniť **plochy porastu a jeho vrstvenie**, nie iba zvýšiť cap. Nižšie profily musia zachovať nový vizuálny jazyk aj pri menšom geometrickom detaile.

### 2.2 Voda — nevymazať pokrok z 21.0

Rieka má koryto z rovnakého wet trace (shoreDistance = distance − 6); hladina −0,25 m, ponorené jadro mriežky −1 m. Deväť priečnych rezov po 0,25 m: wet šírka 11,75–16,25 m, vykreslená voda 11,75–16,0 m, **nula** vizuálne mokrých vzoriek mimo wet, **9** wet vzoriek mimo vizuálnej hranice. Starý nesúlad 19.2 (57 vizuálne mokrých mimo wet) je na týchto vzorkách vyriešený. Všetkých deväť stredov má však hĺbku **presne 0,75 m**; dôvod kanálového vzhľadu. Jednotný kanálový rez, hladké brehy, rovnaké spracovanie na jazerách. Nie je to potvrdený gameplay bug.

Voda v 21.0 už nie je modrý plochý disk: rain-surface.js používa masku mikrodepresie, Roughness/AO a Fresnel; obmedzený High probe 256×144 odráža proxy scény s reálnymi polohami vybraných stromov/stavieb, nie plný presný odraz sveta. Súčasný PUDDLE_TILE_METRES=18 a tvary sa opticky môžu opakovať, preto nové shader/terrain riešenie musí byť viazané na odtok, materiál a členitosť. Základ odrazov aj funkčné pobrežné testy zachovať.

### 2.3 Svetelné testy a aktéri

V aktívnej trase z 24 snímok:
- 03-cabin-record p95 luma centrálnej polovice **214,8** z 255;
- 11-bunker-lab-door p95 **223,3**, **1,43 %** centrálnej plochy všetky tri RGB > 230 (viditeľný prepal štítku);
- 12-bunker-power-console p95 **226,4**, pričom nejde o clipping všetkých RGB; svetelná plocha je dominantná.

Oproti starej 19.2 to nie je automaticky horšie (iná vzdialenosť/kamera). V niektorých predchádzajúcich kontrolách bola centrálna prepálená plocha 12–18 %. Súčasné nálezy sú dôkaz nejednotnej prezentácie, nie tvrdenie o univerzálnej norme jasu. Merať pri 0,8 / 1,5 / 4 / 12 m na konkrétnom štítku, papieri, wet materiáli, aktérovi; vyžadovať viditeľné hranice, text a funkčnú čitateľnosť. Expozíciu nastaviť podľa skutočnej kamery. cinematic-lighting.js High: jeden 1024² shadow caster (baterka alebo mesiac), nie dve; systém je dobrým základom. Treba lokálne svetelné scenáre a selektívne cast/receive, nie drahšiu globálnu volumetriku.

| Model | Veľkosť | Trojuholníky / primitives | Rig a klipy | Rozhodnutie |
|---|---:|---:|---|---|
| Predator v4 | 12,29 MB | 49 300 / 1 | 51 joints, 14 klipov, 4 embedded mapy | Dobre zdrojovaný, pri blízkom LOD a tieňoch merať. Zachovať model, animácie a AI. |
| Researcher | 0,85 MB | 9 788 / 11 | 17 joints, 9 klipov, 3 embedded mapy | 6 519 z 6 709 vrcholov z primitives má len jednu nenulovú skin weight, 190 má dve. Staged Idle pôsobí ako figurína. Dôvod na kontrolu plynulosti kĺbov, nie dôkaz, že všetky pózy sú zlé. |
| First-person kit | existujúci zdroj + atlas | 2 967 podľa skutočného 21.0 testu, 1 draw | procedurálny grip, motion/liečenie, skenovaná baterka | Viditeľný počas celej trasy; priorita kvalitného rukáva/rukavice/úchopu, nie ďalší materiál na valec. |

## 3. Výkon a mobilná správa assetov

POCO X7 Pro v 20.0: reálne 116,77–120,06 FPS pri 1,6×, 38–63k tris a 51–76 calls podľa dvoch snímok. 21.0 ešte nemáme fyzicky premeranú. **Nie je to porovnanie rovnakých kamier**, preto sa nedá vypočítať pokles FPS z tohto čísla.

Aktuálna 24-snímková aktívna High trasa (počítadlá renderer.info vrátane tieňov a prípadnej reflexnej práce):

| Metrika | Min | Medián | p95 | Max |
|---|---:|---:|---:|---:|
| Odoslané trojuholníky | 45 797 | 131 747 | 216 965 | **259 774** |
| Draw calls | 39 | 113 | 219,85 | **240** |

Špička trojuholníkov 03-cabin-record; najvyšší počet calls 23-return_to_Podhorie.

### 3.1 Tá istá kamera, tri grafické profily

| Scéna | Low (tris / calls) | Balanced (tris / calls) | High (tris / calls) |
|---|---:|---:|---:|
| Spawn | 63 074 / 129 | 68 214 / 129 | 191 559 / 161 |
| Forest | 31 858 / 70 | 34 782 / 70 | 141 982 / 80 |
| Camp rain | 68 675 / 81 | 80 327 / 81 | 190 166 / 127 |
| Story hut | 56 685 / 92 | 67 429 / 94 | 116 917 / 148 |
| Bridge 1 | 26 034 / 36 | 32 276 / 37 | 58 402 / 46 |
| Mine wheel | 59 326 / 36 | 59 326 / 36 | 110 200 / 57 |
| LUMEN | 24 290 / 80 | 24 290 / 80 | 45 792 / 137 |

Na mobile Auto výtvarne znamená Balanced. 21.0 zdrojové High stromy a understory sa v tomto profile nepoužívajú; Low/Balanced zachovávajú starý fallback. Forest a spawn sú preto v dvoch profiloch prakticky dve rozličné hry. High forest pri tej istej kamere stojí približne 4,08× Balanced tris vrátane passov, ale stále vyzerá neprimerane riedko. High nie je synonymum kvality: rozpočet sa používa neefektívne.

### 3.2 Otočky a samostatný shadow pass (priame rovnaké renderovanie)

| Zóna, 4 orientácie | Rozsah tris za frame | Rozsah calls | Priamy rozdiel tieň ON − OFF (tris) |
|---|---:|---:|---:|
| Spawn | 118 535–191 577 | 37–162 | 22 750–45 971 |
| Forest | 126 790–137 566 | 44–79 | 27 421–30 553 |
| Cabin | 101 764–160 779 | 144–216 | 29 854–51 746 |
| Mine | 104 948–138 442 | 54–217 | 50 874–65 644 |

Najvyšší priamo nameraný rozdiel: **+76 calls / +65 644 tris** pri jednej orientácii v bani pri zapnutom tieni voči priamemu renderu rovnakého stavu bez tieňa. Toto nie je GPU timing a nie je to dôvod odstrániť všetky tiene; ukazuje, kde treba selekciu casterov, LOD a osvetlenie. Culling forestu už reaguje na smer. Ground patch 96 m, ostatné instance pooly sú svojimi veľkými sférami často za hranou kamery alebo v inej miestnosti. Treba zmerať jemnejšie bunky, oddeliť viditeľnosť, interiérové zóny a shadow proxy; zachovať bezpečný okraj pri rýchlej otočke.

### 3.3 Asset pipeline

Assets: 97 súborov spolu 74,68 MB (statická inventúra, nie veľkosť sťahovania hráčom). 29,89 MB tvorí assets/source/legacy-entity (päť pôvodných GLB), predátor v4 12,29 MB a starý fallback entity 6,78 MB. Starý fallback má v kóde reálnu núdzovú úlohu, preto ho nemaž. Zdrojové archívy nemajú byť súčasťou budúceho production balíka a netreba ich sťahovať pri hre. Terénne normal/rough/AO mapy spolu 5,85 MB WebP; HDR env 1,90 MB, forest mesh 1,50 MB. WebP/JPEG znižujú download, nie nutne GPU VRAM. Zaviesť postupný streaming/budget a test KTX2/Basis transcoding s detekciou GPU a fallbackom (bez zmeny enginu alebo platenej služby).

V zahriatej scéne po načítaní aktérov, PBR a High geometrií: približne **356,27 MiB** odhad dekódovaných RGBA textúr v material properties vrátane mipov, **22,1–22,4 MiB** unikátnych CPU atribútových dát, približne 181 textúr, 284 materiálov, 750+ scéna-geometrií. Ide o horný/čiastkový odhad podľa backing obrázkov, nie VRAM, nevie účtovať presné interné formáty, kompresiu, render targety, onBeforeCompile uniformy ani resident set Androidu. Pri prepnutí z High na Low sa načítané textúry neuvoľňujú (zahriaty test; nie tvrdenie o studenom Low). Všetky nové materiály a glTF/atlas zdroje musia mať viditeľne obmedzený životný cyklus.

### 3.4 Navrhnutá brána rozpočtu etapy 22

- Porovnávací High cieľ aktívnej trasy pri rovnakej kamere a 1,6× p95 ≤ 170k tris, ≤ 180 calls, t. j. približne −22 % / −18 % oproti terajšiemu vzorkovanému p95. Toto nie je samostatná definícia úspechu; ak niektorá scéna vyžaduje viac, musí mať dokázaný vizuálny prínos a fyzický GPU/CPU rozpočet. Znižovať zbytočné passy a skryté kreslenie, nie osekávať nové hero modely.
- POCO High cieľ 60 FPS dlhodobo: 10 minút rovnakej trasy s dažďom, husto pri lese, otočky, interiér, rieka, jaskyňa a CO-OP. Frame p95 približne ≤ 20 ms, 1 % low ≥ 45 FPS, sledovať štart vs zahrievanie. Hardvérová skutočnosť môže vyžadovať úpravu profilu, nie je to garantovaná hodnota. Slabší tablet (Low) cieľ 30 FPS s p95 približne ≤ 40 ms a bez zásadnej straty kompozície.
- Nikdy neposudzovať kvalitu alebo optimalizáciu podľa samotných FPS na software GPU, ani podľa maximálneho FPS v stojacej scéne.

## 4. Referenčné hry a prenositeľné rozhodnutia

Porovnávanie nie je kopírovanie grafiky, modelov, názvov či úrovní. Kvalitný art nie je len počet polygónov. Referencie sú oficiálne vývojárske materiály a galérie, ich princípy sa prispôsobia WebGL2/Android. Hodnotenia uvedené nižšie sú jazykové Steam používateľské hodnotenia z momentálne dostupného vyhľadávania, nie nezávislé skóre grafiky; meniace sa počty sa nemajú použiť ako univerzálna autorita.

| Referencia | Prečo | Prenos do THE WOODS |
|---|---|---|
| [Alan Wake 2 – Northlight](https://www.remedygames.com/article/how-northlight-makes-alan-wake-2-shine) / [PS5 Pro behind the scenes](https://www.remedygames.com/article/alan-wake-2-on-playstation-5-pro---behind-the-scenes) | Husté vrstvené lesy, výhľad, hmla, animácia rastlín a svetlo. | Husto/riedko komponované zóny, detailné vrstvy, LOD a bunkové culling. **NIE** port GPU mesh shaders, path tracing ani DLSS do WebGL. |
| [Sons of the Forest (Endnight)](https://store.steampowered.com/app/1326470/Sons_Of_The_Forest/) – 88 % EN | Les a jaskyne v first-person online CO-OP, prirodzené siluety. | Skupiny kmeňov, rôzny vek/pôda, horské pásmo, korytá a lagúny; nie jednotný scatter. |
| [Resident Evil 7 – rozhovor Capcom](https://www.capcom.co.jp/ir/english/interview/2016/vol03.html) | First-person detail v blízkych scénach, 3D scan, materiálové detaily. | Čitateľné drevo, kov, sklo, guma, povrchy stien, blízke predmety a animovaný úchop. |
| [Resident Evil Village – GOTY](https://www.capcom.co.jp/ir/english/news/html/e211122.html), [mobilná adaptácia](https://www.capcom.co.jp/ir/english/news/html/e230913.html) | Výtvarne veľmi hodnotené odlišné obydlia a zóny; natívna mobilná adaptácia na podporovaných zariadeniach Apple. | Jednotný art jazyk, odlíšenie interiérov a výpravy. Browser na POCO nemá automaticky rovnaké GPU schopnosti. |
| [Silent Hill 2 (Konami)](https://www.konami.com/games/us/en/topics/2681/) / [Steam](https://store.steampowered.com/app/2124490/) – 94 % EN | Hmla je priestorotvorný psychologický prvok, nie univerzálny šedý filter; vlhké prostredie. | Hmlistá silueta na pozadí, temné popredie, orientačné body a oblasti s kontrolovanou viditeľnosťou. |
| [Dead Space – Motive, Intensity Director](https://www.ea.com/games/starwars/jedi/news/inside-dead-space-4-the-intensity-director) | Jasné kontrasty medzi nebezpečným tieňom a nasvieteným bodom. | Lokálne svetelné ostrovy a tmavé prechody v LUMEN, jaskyni a bunkri. Žiadny nový spawn systém. |
| [Alien: Isolation – Feral, Android/iOS port](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) | Referenčný mobilný first-person survival horor. | Technická architektúra, industrial panel trim, čitateľné hrozby, udržateľný výkon. Natívny port, nie WebGL benchmark. |
| [Amnesia: The Bunker](https://store.steampowered.com/app/1944430/Amnesia_The_Bunker/) – 94 % EN | Fyzický priestor, staré technické predmety, atmosféra nebezpečného podzemia. | Banský/výskumný interiér musí mať účel, telesnosť materiálov a lokálne svetlá. |
| [Outlast 2](https://store.steampowered.com/app/414700/Outlast_2/) – 84 % EN | Odľahlá osada, first-person, čitateľné siluety a stiesnené prechody. | Prirodzené okraje lesa, priestory, ktoré vyzerajú opustene, a kontrolovaná tma. |
| [Metro Exodus](https://store.steampowered.com/app/412020/Metro_Exodus/) – 87 % EN | Otvorená krajina, funkčne odlišné priestory a životné prostredie. | Odlíšiť hrebene, Darkwood, vodu, osady, baňu a výskumné zariadenie v jednej konzistentnej hre. |

Technologické hranice: [Three.js shadows](https://threejs.org/manual/pages/shadows.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html), [Android komprimované textúry](https://developer.android.com/games/optimize/textures), [Android thermal API](https://developer.android.com/games/optimize/adpf/thermal), [Epic mobilné zásady](https://dev.epicgames.com/documentation/unreal-engine/performance-guidelines-for-mobile-devices-in-unreal-engine). Android native API nie je automaticky dostupné v statickom WebGL, preto merať browser frame times, reálne zariadenia a skutočný render path. Zdrojové assety iba originálne alebo povolené s manifestom, napr. [Poly Haven CC0](https://polyhaven.com/license).

## 5. Prioritizované zadanie a dôkazy

**[38 konkrétnych úloh s merateľným kritériom hotovo — ART-REBUILD-BACKLOG-22.md](ART-REBUILD-BACKLOG-22.md)**. 6 pracovných balíkov, P0/P1/P2; najprv reprezentatívny diel sveta a akceptačná brána, nie náhodná implementácia všetkých naraz.

Kompaktné atlasy:
- [1. Aktívna trasa a najvýraznejšie nedostatky](visual-audit-21/01-aktivna-trasa.jpg)
- [2. Kompozícia rôznych lokalít](visual-audit-21/02-lokality.jpg)
- [3. Rovnaké kamery Low/Balanced/High](visual-audit-21/03-profily.jpg)
- [4. Detaily a aktéri](visual-audit-21/04-detaily.jpg)

Dáta: [kampaň](visual-audit-21/ACTIVE-SUMMARY.json), [katalóg](visual-audit-21/CATALOG.json), [16 otočiek a rozklad tieňa](visual-audit-21/CAMERA-PERF.json), [terén a prierezy](visual-audit-21/TERRAIN.json), [modely](visual-audit-21/ASSETS.json), [luminancia](visual-audit-21/LUMINANCE.json). Snímky sú vybrané z 87 nových renderov, nie vygenerované koncepty. JSON nesie aj pôvodné názvy všetkých robených snímok; v GitHube sú uložené kompaktné atlasy, nie všetkých 87 samostatných JPEG.

**Brána vydania:** 21.0 prešla predchádzajúcimi hernými testami, nová aktívna cesta a 63 vizuálnych sond bez runtime chýb. Výtvarná kvalita ešte neprešla; fyzické zariadenia ani schválenie nového vizuálu nie sú potvrdené. Neoznačovať hru za 100 % hotovú. Po schválení backlogu implementovať s kontrolou pred/po a až po testoch nasadiť ďalší build.
