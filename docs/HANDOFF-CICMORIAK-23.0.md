# THE WOODS: UNKNOWN · Kapitola 1
## Technický handoff pre Cicmoriaka · 1. januára 2027

**Stav**　Pracovný build 23.0 na [audit/ch1-mobile-23-0](https://github.com/nosayy/THE-WOODS-UNKNOWN/tree/audit/ch1-mobile-23-0). Východisko [22.8 / d94d196](https://github.com/nosayy/THE-WOODS-UNKNOWN/commit/d94d19623302f8e61b56c6fe3505731ceb39febd). Bez merge a bez vydania pre Android. Zachovať prvú kapitolu, webové ES moduly, verziu protokolu, IndexedDB a existujúce rozhodnutia príbehu.

**Verdikt**　Kampaň má priechodnú logiku, pamätihodné miesto pri rádiu a použiteľnú spoluprácu. Do prémiového mobilného vydania jej stále chýbajú presvedčivé blízke zábery lesa, konzistentná mierka detailov a dôkaz o plynulom behu na telefóne. Najslabšie miesto je priamo pred hráčom po vstupe. Voľný priestor medzi tabuľou a táborom odhaľuje plochy listov, opakovanie objektov a ostré hrany v korunách. Najpresvedčivejší je úzky kužeľ svetla na dreve pri chate. Týmto rozdielom treba začať ďalšiu výtvarnú prácu.

## Čo presne skúšať

Rozbaľ THE-WOODS-UNKNOWN-23.0-QA.zip. V Acode otvor koreňový priečinok a spusti test.html vo webovom náhľade cez lokálny HTTP server. V Termuxe s Pythonom môžeš v tomto priečinku spustiť nasledujúci príkaz.

```sh
python -m http.server 8023 --bind 127.0.0.1
```

Otvor [test.html](http://127.0.0.1:8023/test.html) v Chrome na šírku. Priame otvorenie súboru v správcovi súborov môže zablokovať moduly. Balík obsahuje Three.js r182, potrebné doplnky, licenciu a herné dáta. CO-OP v normálnej hre potrebuje internet. Pri ďalšom spustení používaj rovnakú adresu, port a prehliadač. Uloženia sú viazané na webový pôvod. Lokálna kópia automaticky nevidí postup z GitHub Pages.

- **Spustiť hru** zapne dočasný profil High, SHARP a cieľ 60. Východiskové nastavenia hlavnej stránky zostali zachované. Prechod na profil nezapíše voľbu do nastavení. Ručná zmena grafiky sa ukladá ako doteraz.
- **Hra s meraním** slúži na reálny pohyb, interakcie a prenasledovanie. V pauze exportuj report. Priemerné FPS samy nestačia.
- **Laboratórium** používa izolované údaje. Vyskúšaj úkryt, hluk, útok, LUMEN a preskočenie denníka. Prehliadač modelu umožňuje skontrolovať jednotlivé klipy.
- **A a B** prejdú rovnaký pohyb kamery cez cestu, tábor, most, osadu, chatu a LUMEN. Každý úsek má 30 sekúnd. Nastavenia sú High, jas 1, SHARP, CAP60, rovnaké semeno náhodného generátora a rovnaké aktíva. Kamera sa v rámci úseku otáča a medzi scénami preskočí. Prechody sú zahrnuté v meraní. Záznam pre každý úsek aj celý beh sa dá stiahnuť ako JSON. Trasa používa pamäťové uloženie, nespúšťa súboj ani sieť. Syntetický čas animácie a vypnutý vstup obmedzujú platnosť na render scén. Odozvu ovládania testuj v normálnej hre.

## Výsledky a hranice dôkazu

### Render

V 13 párových pohľadoch klesol súčet kresliacich volaní z 1 363 na 1 228 (−9,9 %). Súčet trojuholníkov stúpol z 997 816 na 1 010 588 (+1,28 %). Dve kompletné kontroly 23.0 dali rovnaké počítadlá a nulové chyby GL vo všetkých 13 pohľadoch. V jednom skoršom behu prvý záber vrátil GL 1281. Tento beh som vyradil a príčinu sa nepodarilo zopakovať. Pri najbližšom studenom štarte ešte preveriť zdroj chyby.

| Pohľad | Volania 22.8 → 23.0 | Trojuholníky 22.8 → 23.0 |
|---|---:|---:|
| Začiatok | 123 → 87 | 95 604 → 97 502 |
| Cesta k táboru | 158 → 119 | 127 793 → 129 241 |
| Les | 119 → 86 | 84 441 → 86 923 |
| Tábor | 118 → 118 | 112 651 → 115 967 |
| Veranda | 126 → 123 | 82 507 → 82 875 |
| Interiér chaty | 165 → 158 | 95 460 → 98 080 |
| Most | 44 → 44 | 39 732 → 40 006 |
| LUMEN | 74 → 74 | 25 452 → 25 452 |

Najväčšia úspora pochádza z vynechania vzdialeného interiéru. Vnútri chaty je 158 volaní aj po úprave. Na ceste ostáva 129 241 trojuholníkov. Tieto dve scény sú nad navrhovaným bežným rozpočtom. Skúška limitu pri syntetických časoch 0 / 8,33 / 16,67 ms vykreslila dve snímky a jednu zámerne preskočila. Obe trasy A/B prešli skrátenou kontrolou šiestich scén bez otvorenia IndexedDB a bez zápisu grafického profilu. Celý 180-sekundový beh na POCO ostáva otvorený.

Meranie prebehlo v headless Chromium 143 cez ANGLE a SwiftShader. Zábery scény majú 640 × 360 CSS px, DPR vykreslenia 1,25, teda 800 × 450 pixelov. Zhodná kamera, semeno a čas, High, zapnutá baterka, bez viditeľného predátora, bez HUD. Súčet cez zábery dáva každej scéne rovnakú váhu. Nehovorí, koľko času v nej strávi hráč. Samostatné obrázky ovládania sú z priebežného hrania 794 × 375 CSS px, s odlišným okamihom pohybu a diagnostikou na staršom zábere.

**POCO X7 Pro**　Priame údaje mám iba z pôvodného handoffu. Build 22.7 mal 59,36 FPS počas 71,06 s, p95 21,5 ms, maximum 172,3 ms, 33 zo 4 218 intervalov nad 33 ms a DPR 0,96. Odlišný viewport a trasa vylučujú priamu percentuálnu komparáciu s 22.6. Buildy 22.8 a 23.0 nemajú nové fyzické meranie. Pri 794 × 375 znamená DPR 0,96 približne 762 × 360 interných pixelov a 1,25 približne 993 × 469. Pri vyššej hodnote ide o 70 % viac pixelov na spracovanie. SHARP vypína priestorové rozmazanie, nevyrieši podvzorkovanie. Profil začína pri 1,25 na dostatočne jemnom displeji a adaptácia môže zostúpiť až na 0,96.

### Skutočná hra a testy

- V prehliadači s plným WebGL2 a skutočným časovaním som otvoril menu, vstúpil do scény, súčasne ovládal pohyb a pohľad, prepol baterku, pozastavil hru a pokračoval. Na lokálnom HTTP som samostatne overil štart balíka s blokovanou externou sieťou. Prehliadač predátora načítal 49 300 trojuholníkov, 51 kostí a 14 akcií.
- Kampaňový skript našiel 146 721 dostupných buniek, žiadny nedostupný povinný cieľ ani blokovanú bránu, 12 dôkazov a šesť príbehových udalostí. Pri príbehových uzloch premiestňuje hráča. Výsledok dokazuje dosiahnuteľnosť a nadväznosť, čas dohrania ani napätie z neho nepoznáme.
- Prešlo 12 netypických trás s pohybom vrátane návratu bez zápisníka, opačného poradia a predčasného zberu. Bez zápisníka a stôp sa predátor dostal z nečinnosti do hliadkovania a spôsobil zásah 35 HP. Krytie v skrčení prerušilo vnímanie, po obídení krytu ho predátor obnovil. Úkryty zablokovali pohyb, vypli svetlo a v overených scenároch nedošlo k útoku cez úkryt.
- Prešli chata, kľúč, nástroj, západka, mapa, mechanizmy dielne, povala a pivnica, vyriešenie LUMEN, kamene a smer zvuku, pauza, obnova ovládania a rozloženie HUD pri dvoch súčasných výzvach. Overené cez CDP dotyky vrátane ľavej ruky, držania, prepínania, samostatného pohľadu a zrušenia gest. Gamepad bol simulovaný. Prechod checkpointu z 22.8 cez novú verziu a opätovné načítanie zachoval zápisník, cieľ, 100 HP a pozíciu (2,35 / 1,68 / −25,35). Pri chybnom aktuálnom zázname nezávislý test IndexedDB obnovil zálohu.
- CO-OP prešiel v dvoch nezávislých reláciách Chromium cez lokálny WebSocket relay aj cez skutočné PeerJS/WebRTC s lokálnou signalizáciou a vynúteným TURN na loopbacku. V prostredí bol len loopback, priamy ICE nezískal kandidáta. Skontroloval som obojsmerný pohyb, inventár bez duplikácie po strate potvrdenia, úkryt, dvere, odovzdávanie predmetov, tlakovú bránu, oživenie každého hráča na 35 HP a spoločný LUMEN. Pri teste TURN som potlačil udalosti výsledku a rozhodnutia hosťa a prerušil hranie hostiteľa. Po obnove z autoritatívneho stavu a výslovnom pokračovaní sa obom zobrazil rozporný záver. Po novom pripojení sa nezopakoval. Oprava viaže obnovenie záveru na aktuálne odoslaný hlas. Nevytvára nový záznam v uložení ani nemení protokol. V jednom skoršom súbežnom teste sa nezapočítal hod kameňom hosťa, obom zostali tri kamene. V samostatnom behu sa zásoba aj let zosúladili. Príčina nie je potvrdená. Otestovať opakovane pri záťaži a strate paketov. Verejná signalizácia, NAT, internetový TURN a dve fyzické zariadenia ostávajú neoverené.
- V časti testov logiky som vypol samotné odosielanie obrazu a kompiláciu shaderov, aby bolo možné krokovať stovky snímok. Dotykové udalosti, DOM, pohyb, AI, IndexedDB a sieť pritom bežali v prehliadači. Tieto behy nepoužívam na hodnotenie obrazu ani FPS. Node prešiel 636/636, samostatná kontrola 10 mapových testov je podmnožinou tohto súčtu.

## Audit podľa oblasti

| Oblasť | Čo sa zmenilo alebo overilo | Zostávajúce riziko |
|---|---|---|
| Render a načítanie | Štart sólo aj CO-OP čaká na dokončenie prípravy scény. Zoskupenie kovových častí skrinky oddelene od pohyblivých dverí a dielov truhlice. Pre mobil sa vo vzdialenosti nad 80 m prestane kresliť vnútorné vybavenie chaty, výhľad z veže má výnimku. Odstránené opakované kópie nastavení, poľa a viaceré zápisy do DOM. | Zmerať prechod cez 80 m pri návrate k chate, zmenu úrovne detailu a najhorší uhol kamery po otvorení dverí. Rozdiel v počte volaní nezaručuje rovnaký rozdiel v čase GPU. |
| Modely, budovy a interiéry | Žlté kvádre na verande boli svietidlá. Majú rám, úchyty a delený svietiaci povrch. Dve skúšané okná prepúšťajú výhľad cez tenkú vrstvu skla, ale hráča zastavia. Dvere a veko zostali osobitne pohyblivé. | Opakujúce sa fasády, priveľmi rovnaká čistota dreva a málo príbehových stôp pri stole. Potrebné sú blízke pohľady vo výške očí aj v drepe. |
| Terén, vegetácia a materiály | Farebná variácia a lokálne stmavenie na existujúcich vrcholoch, upravený odtieň a čítanie textúr skál, zakorenená ohnutá tráva. Stabilné poradie rovnakých rastlín pri pohybe obmedzuje prepisy pamäte GPU. Sedem ohnutých listov paprade má 42 trojuholníkov namiesto 44 a využíva svetlo oblohy aj zospodu. | Stále vidno ploché siluety listov a zúbky. Tmavá spodná vrstva sa miestami zlieva s podkladom. Ak sa na telefóne stratí kresba, najprv odlíšiť nízky DPR od osvetlenia. |
| Voda, hmla a svetlo | Kontrola brehu, mosta, podzemia, kužeľa baterky a existujúcich detailov vody. Priechodnosť a rozloženie tokov ostali zachované. | Jediný záber nedokazuje stabilitu odlesku v pohybe. Pri adaptive High sa mení kvalita odrazu. Na telefóne porovnať šikmý pohľad pri brehu, otočku o 180° a zmenu dažďa. |
| Predátor, animácie a fyzika | Štyri odlišné pózy, počas nábehu útoku sa cieľ nevymenil. V teste baterky zo 4 m ostalo albedo rovnaké, parameter shaderu mal hodnotu 0,5584. V kontrolnom výreze klesol p95 jasu zo 125,33 na 117 z 255. V 12 m a pri vypnutej baterke bez zmeny pixelov. Ide o overenie existujúceho shaderu. | Skontrolovať kĺzanie labiek na svahu, zásah pri prahu, prienik cez rám a úkryt pri vysokej latencii. Fyzické rozbíjanie dverí by menilo pravidlá bezpečia, sieť aj staré uloženia. V tomto bloku sa nezavádza. |
| Príbeh, zvuk a hrateľnosť | Funguje aj netypické poradie. Hrozba sa aktivuje bez povinného prečítania zápisníka. Načítali sa zvukové vzorky a smer hodu kameňom sa odrazil v stereokanáloch. | Chýba slepý test orientácie a porozumenia následkom hlasovania. Hrozba počas čítania v CO-OP a zrozumiteľnosť rádia cez reproduktor POCO sa musia overiť s ľuďmi. |
| Mobilné ovládanie | Kompaktnejší cieľ, vitálne údaje, kruhové tlačidlá. Prst držiaci beh, skok alebo skrčenie po 9 CSS px ťahu otáča pohľad. Existujúci samostatný prst má prednosť. Krátke ťuknutie na skok medzi snímkami nezaniká a držanie nespúšťa ďalšie skoky. Pauzu už neprekrýva oživovanie. | Na 794 × 259 z posledného hlásenia treba skúšku so zobrazenou adresnou lištou, systémovými gestami a výrezom displeja. Na menších rozmeroch sú slovenské popisy stále malé. |
| Výkon a diagnostika | Pozadie pauzy sólo má približne 12 Hz, ovládanie sa kontroluje ďalej. CO-OP beží ďalej. Doplnené p50, p99, intervaly nad 18 ms, počet programov a odhad vynechaných 60 Hz intervalov. | Odhad nie je údaj o reálne prezentovaných snímkach kompozítora. Čas submit zahŕňa čakanie CPU na ovládač. Nedostupný GPU timer nedokazuje úzke miesto na GPU. |

## Rozhodnutie o technológii

Zachovať **Three.js r182 a WebGL2**. V 17 runtime súboroch sú odkazy na ShaderMaterial alebo onBeforeCompile. Vlastné úpravy zasahujú svetlo, materiál predátora, vietor, hmlu, vodu a ďalšie priechody. [Dokumentácia Three.js](https://threejs.org/manual/pages/webgpurenderer) opisuje nutnosť preniesť tieto úpravy pri WebGPURenderer do uzlov a TSL. Skutočnú cenu nepoznáme bez portu aspoň jednej kombinovanej scény. Na experiment použiť tú istú chatu s papradím, baterkou a predátorom, zhodné rozlíšenie, geometriu a zábery. Vyžadovať aspoň 15 % zlepšenie p95 bez horšej ostrosti a bez nových pádov. V tomto bloku sa WebGPU ani natívny engine priamo nemerali. Nie je podklad na zmenu celého stacku.

**Blood / WebAssembly**　V samostatnom [experimente e666050](https://github.com/nosayy/THE-WOODS-UNKNOWN/tree/e6660502b27215d2d13c347056471b4f547541ac/experiments/blood-terrain) som spustil pôvodný benchmark. V prvom behu na V8 vyšiel medián inicializácie JS 249,92 ms a WASM 257,10 ms. Pri 80 000 dopytoch to bolo 125,30 a 144,21 ms. Zapnuté jadro zaznamenalo 5 063 370 volaní. Výsledky ovplyvňujú ostatné procesy. Pri opakovaní bez súbežných testov sa inicializácia posunula na 148,57 / 178,62 ms a dopyty na 87,62 / 98,53 ms v poradí JS / WASM. WASM bol pri dopytoch pomalší o 12,5 %. Mikromeranie nevypovedá o kreslení lesa ani o telefóne. Ďalší pokus má zmysel iba s dávkou bodov cez jednu hranicu JS/WASM a s profilom dokazujúcim vysoký podiel tejto práce vo world fáze. Bez toho experiment ponechať oddelený.

## Merací protokol a návrh rozpočtu High

1. Na tom istom POCO vyrovnať počiatočnú teplotu, jas, režim batérie, obnovovaciu frekvenciu a orientáciu. Ponechať rovnakú veľkosť plochy bez zmeny adresnej lišty. Pred porovnaním načítať oba buildy. Počas merania neprepínať kartu. Striedať A–B–B–A, ukladať JSON každého behu a zapísať verziu Chrome. Rozdielne viewporty alebo neúplné úseky vyradiť.
2. Vyhodnotiť každý úsek aj celý beh. Navrhovaný cieľ je interval 16,67 ms, p95 ≤ 18 ms, p99 ≤ 25 ms, menej ako 0,5 % intervalov nad 33,33 ms a žiadny interval nad 100 ms po zahriatí. Držať medián DPR aspoň 1,25. Pri znížení DPR nesmie výsledok vyzerať ako zrýchlenie pri rovnakej kvalite. Reportuje sa p50, p95, p99, maximum, počet nad 18 a 33 ms a odhad chýbajúcich intervalov. Preskočený druhý callback pri 120 Hz a limite 60 je očakávaný.
3. Orientačný CPU p95 ≤ 8 ms, world ≤ 1,5 ms, submit ≤ 5,5 ms. Cieľ GPU p95 pod 14 ms, iba ak existuje platné meranie. CPU a GPU sa prekrývajú. Bez GPU timeru na rovnakom zábere v izolovanej vetve zamknúť DPR na 0,96 a potom 1,25. Ďalej samostatne vypnúť odrazy, alfa zeleň a lokálne svetlá. Sledovať zmenu intervalov, world a submit pri rovnakých otáčkach kamery. Ak sa oba varianty zastavia na limite, meranie neposkytuje presnú rezervu. Pri dostupnom zariadení použiť Android FrameTimeline v Perfetto.
4. Pracovné hranice pre rozpočet sú p95 do 130 volaní, krátke maximum do 165 a približne 120-tisíc trojuholníkov pre bežnú scénu. Predátor, druhý hráč a zrkadlo sú samostatné záťažové prípady. Vysoký overdraw listov overiť diagnostickým zobrazením prekrytia alebo A/B bez vrstiev. Nepridávať plnoobrazovkový priechod, dynamické tiene či ďalšie stále zdroje naslepo.
5. Textúry počítať podľa rozmerov, počtu mip úrovní a skutočného formátu po transkódovaní KTX2. Štartovací cieľ do 160 MiB rezidentných textúr je návrh, aktuálna hodnota v bajtoch sa nemerala. Po druhom okruhu vyžadovať ustálenie počtu geometrií, textúr a shaderových programov. Po 15 minútach skutočnej hry vrátane dažďa, otočiek, vstupu do miestností a naháňačky zopakovať trasu. Zaznamenať teplotu, percento batérie a zmenu p95. Jediný minútový záznam na posúdenie throttlingu nestačí.

## Referencie a konkrétne rozhodnutia

Externé podklady boli verejné materiály vývojárov, obchody a rozhovory. Vlastné herné merania patria výlučne THE WOODS.

- [Amnesia: The Bunker](https://frictionalgames.com/2022-12-announcing-amnesia-the-bunker/) stavia na rozhodovaní v meniacich sa situáciách. V našom lese použiť existujúce svetlo, hluk kameňa, bočný únik a dôsledky rozhodnutia. V testoch musia fungovať aspoň dva bezpečné spôsoby opustenia stretu.
- [Alien: Isolation na mobile](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) a [rozbor AI](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation) podporujú samostatnú kontrolu dotykovej ergonómie a vnímania nepriateľa. Pri testovaní oddeliť to, čo predátor skutočne vidí a počuje, od režijného tlaku. Pri otočke v behu nesmie byť nutný tretí prst.
- [Resident Evil Village, GDC](https://www.gdcvault.com/play/1027542/-Resident-Evil-Village-Our) spája dizajn hry s výtvarným vedením a grafikou. Pre chatu to znamená teplý orientačný bod, jasne rozoznateľnú kľučku a odlíšenie použiteľného predmetu cez materiál a svetlo. Vnútro nemá konkurovať žiarou cieľu.
- [Blair Witch](https://www.blooberteam.com/blair-witch-game) a [Slender](https://press.blueislestudios.com/sheet.php?p=slender) sú vhodné pre test dávkovania stôp. Náš nosný motív je neprítomná hliadka, záznamy, LUMEN a vysielačka. Pri návrate má hráč spoznať zmenu na mieste, cez ktoré už raz prešiel.
- [Death Forest](https://play.google.com/store/apps/details?id=com.ReoGames.DeathForest.HorrorOnline), [Eyes](https://play.google.com/store/apps/details?id=com.eyesthegame.eyes), [Shadows of the Forest](https://play.google.com/store/apps/details?id=com.gaetanoconsiglio.shadowsoftheforest) a [The Forest](https://store.steampowered.com/app/242760/The_Forest/) použiť ako kontrolné príklady pre krátke spoločné úlohy, čitateľnosť mapy, orientáciu v tmavom lese a návrat z jaskyne. Z ich prezentácie nemožno odvodiť FPS ani kvalitu nášho pripojenia.

## Štyri ďalšie bloky v poradí

| Priorita | Práca a riziko | Podmienka prijatia |
|---|---|---|
| P0 · meranie a stabilita | POCO A/B, studený a teplý štart, 15 minút v hre, fyzické dve zariadenia na Wi-Fi a rozdielnych sieťach. Riziko tepla, NAT a prerušenej relácie. | JSON z oboch buildov, zhodný viewport, uvedené limity p95 a p99, dvojité pripojenie bez straty predmetu a bez opakovania konca. |
| P1 · prvých 100 metrov | Porast v skupinách podľa tieňa a vody, menej pravidelné koruny, prirodzená väzba koreňov na terén, čitateľnosť tabule z pohybu. Najprv jedna malá oblasť. Riziko vyššieho overdraw. | Zhodné zábery chodníka, lesa a brehu plus 10 s otočky bez viditeľného preskakovania rastlín. Nezhoršiť p95 o viac ako 1 ms pri rovnakom DPR. |
| P1 · hrozba a ovládanie | Dve osoby bez inštrukcií, sólo aj CO-OP. Vyskúšať vynechaný zápisník, skrčenie pri stole, kameň, únik cez dvere, zotavenie po zásahu. Riziko nečitateľného zvuku a straty kontroly. | Obaja zvládnu pohyb, otočenie a únik dvoma palcami. V 10 opakovaniach bez zásahu cez prekážku, zmeny cieľa počas nábehu a bez zaseknutého vstupu. Uložiť krátke video a čas od varovania po kontakt. |
| P2 · interiéry a záver | Rozlíšiť osobné stopy v chate a dielni, nasvietiť funkčné predmety v LUMEN, overiť obe zhodné voľby aj rozpor. Riziko umelého predlžovania kampane. | Slepý prechod od tábora po rádio bez premiestnenia a debug pomoci. Počet stratení, čas medzi stopami, porozumenie záveru. Rovnaké tri zábery interiérov a návrat z uloženia. |

## Zopakovanie kontrol

V koreňovom priečinku repozitára. THREE je lokálny obsah balíka three 0.182.0. CHROMIUM je cesta k spustiteľnému prehliadaču. BASE je čistý checkout d94d196. NODE_MODULES obsahuje peer 1.0.2, peerjs 1.5.5 a pre lokálny TURN aj node-turn 0.0.6. Snímky vyžadujú Python s Playwrightom a Pillow. Na produkčný web sa tieto testovacie závislosti neposielajú.

```sh
python tools/sync-runtime-importmap.py --check
python tools/sync-predator-test.py --check
node --test $(find src -name '*.test.js')
python tools/check-save-recovery.py CHROMIUM
python tools/check-upgrade-save.py THREE CHROMIUM BASE
python tools/check-touch-preferences.py THREE CHROMIUM
python tools/check-hud.py THREE CHROMIUM
python tools/check-open-exploration.py THREE CHROMIUM --routes
python tools/check-valley.py THREE CHROMIUM --campaign-only --investigation
python tools/check-workshop.py THREE CHROMIUM
python tools/check-coop-browser.py THREE CHROMIUM . --relay
python tools/check-coop-browser.py THREE CHROMIUM NODE_MODULES --local-turn --snapshot-ending
python tools/check-predator-render-exposure.py THREE CHROMIUM OUT_PREDATOR
python tools/check-cap60-render.py THREE CHROMIUM OUT_CAP
python tools/check-local-light-game.py THREE CHROMIUM OUT_B --audit
python tools/build-mobile-qa.py THREE BASE EMPTY_OUTPUT
```

Pre OUT_A spusti rovnaký skript 23.0 cez absolútnu cestu z adresára BASE. Staršie testy s historickým limitom 60-tisíc trojuholníkov sa nedajú použiť ako potvrdenie dnešného High. Zmeny meracích podmienok vždy uviesť. Staré testy pre farbu predátora a prázdny lúč cez okno teraz kontrolujú skutočný shader, pixely a zákal skla. Opravy v testoch samy osebe nezvyšujú kvalitu hry.
