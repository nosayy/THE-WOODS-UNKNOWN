# THE WOODS: UNKNOWN — prioritný backlog kvality po 18.3

**Dátum:** 31.12.2026 • **Auditovaný základ:** [main / e3c512f](https://github.com/nosayy/THE-WOODS-UNKNOWN/commit/e3c512fcbb2a85940bb0d4b84bd3b13a1383d2bd)

Tento dokument je pracovný zoznam pre nasledujúceho vývojára/AI, nie tvrdenie o dokončených funkciách. **Rozhodnutie Dávida 31.12.2026:** dokončiť výlučne prvú hru; kapitolu 2 nezačínať (má byť prípadne samostatná hra). Google Play/Android packaging, APK/AAB, store prípravu a publikáciu odložiť až po dokončení hry. [Aktuálny stav implementácie 19](RELEASE-19-STATUS.md). Pri ďalšom „pokračuj“ najprv skontroluj aktuálny main a stav tohto zoznamu; začni najvyššou otvorenou úlohou, ktorej závislosti sú splnené. Aktualizuj ho po každom overenom bloku (stav, commit, testy, zostávajúci problém). Návrhy na zmenu mechaník sú prioritami na budúcu realizáciu, nie schválením nových platených služieb ani úplnej zmeny príbehu.

## Verdikt a východisko

Už máme hrateľnú prvú kapitolu: Údolie Smrčiny (18 prepracovaných lokalít), tábor, príbehové stopy, Podhorie, podzemie, LUMEN, vežu, finálne rozhodnutie, 14-klipového predátora, sluch/zrak, úkryty, kamene, liečenie, inventár, checkpointy a dvojhráčový CO-OP. Menu 18.3 má živú kameru, hmlu, siluetu, voliteľné audio a spoločné nastavenia. **Nerobiť tieto systémy znova od nuly.**

Posledná overená automatická regresia 18.3: 361/361 testov; CI a súbory na Pages potvrdené. V integračnej dokumentácii update 18 sú 35 mobilných pohľadov, 14 bojových scenárov, 36 interakcií a 1 175 m chôdze v kampani, 12 evidenčných záznamov, obe voľby a 19 krokov lokálneho CO-OP relay testu. To NIE je meranie času ľudského hrania ani potvrdenie kvality strachu. Fyzický POCO/Lenovo a skutočný internetový CO-OP zatiaľ nie sú potvrdené. Pri dodatočnej kontrole živého 18.3 mal cloudový Chrome WebGL vypnuté; zobrazenie fallbacku bolo pozorované, nie vykonaná celá 3D kampaň.

**Nová kontrola kódu:** `src/main.js` má 7 156 riadkov; väčšina mechaník je rozdelená, ale kompozičný súbor stále nesie významnú komplexitu. `control-settings.js` ukladá iba citlivosť, deadzone a invertovanie. HTML má nastavenie jasu, 4 grafické voľby (auto, low/balanced/high), hlasitosť a pevné dotykové prvky. Nepridávaj ich duplicitne. Zdroj `ensureCoopController` v main (okolo r. 5080) požaduje úspešný fetch ICE konfigurácie, inak končí chybou; preto samostatne prever dostupnosť konfigurácie a bezpečnosť prístupu. Nezverejňovať jej obsah či prihlasovacie údaje. V main sa nenašiel handler `webglcontextlost`/`webglcontextrestored`; ide o konkrétnu medzeru na overenie. Pacing `entity-encounter.js` má 16 s limit tlaku a 30 s uvoľnenie, s výnimkou pri reálnom vyprovokovaní; nenahrádzať existujúce pravidlá ďalšou náhodnou teleportáciou.

## Referenčné hry a prenos princípov

| Referencia (primárny zdroj) | Silná stránka | Čo upravíme v TWU |
|---|---|---|
| [Alien: Isolation – Feral Interactive, mobil](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) | Napätie z lovca, konfigurovateľný touch layout, gamepad. | Férové pátranie, signály hrozby, nastaviteľné ovládanie a rovnaké herné pravidlá vo všetkých profiloch. |
| [Granny – DVloper, Google Play](https://play.google.com/store/apps/details?id=com.dvloper.granny) | Hluk, úkryty, pochopiteľná úniková slučka. | Overovať dôsledky zatvorenia/otvorenia dverí, hluku a úkrytov. Viac zmysluplných riešení problému, nie viac zberateľných predmetov. |
| [Amnesia: The Bunker – Frictional](https://frictionalgames.com/2022-12-announcing-amnesia-the-bunker/) / [Halloween update](https://frictionalgames.com/2023-10-amnesia-the-bunker-halloween-update-launch/) | Zdroje, osvetlenie, rozhodnutia, znovuhrateľnosť a variabilita. | V LUMEN/lese nech svetlo, hluk, obmedzené zdroje a alternatívna trasa vytvárajú riziko; neskôr seedované varianty nepovinných zásob. |
| [The Ghost – Gameplier, Google Play](https://play.google.com/store/apps/details?id=com.Gameplier.TheGhost) | Mobilné tímové riešenie mechanizmov, spoločný únik. | CO-OP situácie vyžadujúce komunikáciu, rozdielne roly v momente, ale funkčné sólo riešenie a odolný reconnect. |
| [Phasmophobia – Kinetic Games](https://www.kineticgames.co.uk/phasmophobia) | Dôkazy s praktickým účelom, tímová spolupráca a nástroje. | Originálne vyšetrovanie anomálií LUMEN; meranie/porovnávanie stôp namiesto pasívneho čítania. |
| [SOMA – dizajnové piliere](https://frictionalgames.com/2013-12-the-five-foundational-design-pillars-of-soma/) / [devblog o zvuku](https://frictionalgames.com/2015-09-soma-behind-the-sound/) | Príbeh prepojený s interakciou, priestorová akustika. | Každá hádanka vypovedá o udalosti, slovenské nahrávky a výrazná identita miest. |
| [Blair Witch – Bloober Team](https://www.blooberteam.com/blair-witch-game) | Lesné pátranie sa zmení na psychologickú hrozbu. | Údolie ako postava príbehu: známe miesta nadobudnú pri návrate iný význam bez rozbitia mapy. |

Doplňujúca metodika: [Frictional: 9 lekcií o horore](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/). Obava a neistota majú väčšiu hodnotu než neustále útoky. Referencie sú zdrojom princípov, nie požiadavka kopírovať modely, hudbu, príbehy, mapy alebo cudzie nahrávky. Popisy vychádzajú z oficiálnych zdrojov; nejde o predstierané osobné odohratie všetkých referenčných hier.

## Spôsob práce

- **P0:** blokujúca stabilita, férovosť a testy. **P1:** kvalita aktuálnej kapitoly. **P2:** znovuhrateľnosť a širšia produkčná kvalita. **P3:** komerčný rozsah až po gate.
- Stav každej úlohy: OPEN / WORKING / VERIFIED / BLOCKED / PROPOSAL. Neodškrtávať len podľa existencie kódu. P0 najskôr reprodukovať. Nové návrhy meniace príbeh alebo rozsah posúdiť pred realizáciou. Po 2 rovnakých zlyhaniach zmeniť prístup.
- Zachovať čisté HTML/CSS/ES moduly, Three.js 0.182.0, GitHub Pages bez bundlera. Android landscape-first, mouse/keyboard; žiadny povinný backend pre sólo, nový platený produkt alebo neoverené zmeny produkcie. Hostiteľská autorita, oddelený inventár, existujúce/stabilné ID, kompatibilné v1 checkpointy a oddelený debug save.
- Pre novú mechaniku najprv failing regression, potom implementácia, regresia a reálny browser scenár s normálnym časom a prvkami UI. Zachovať podrobné debug situácie vyvolateľné tlačidlom, nie konzolou na telefóne. Neskákať priamo na súradnice v teste zameranom na priechodnosť.
- Pri každom bloku spusti syntax, `node --test $(find src -name '*.test.js')`, `python tools/sync-predator-test.py --check` a relevantné Playwright testy v [CURRENT-GAMEPLAY](CURRENT-GAMEPLAY.md). Pred release plná kampaň, oba konce, out-of-order, mobile view, staré save a relay. Over CI aj konkrétnu verziu Pages, presný SHA a živý link. Nepripisovať fyzickému Androidu výsledky SwiftShader.

## P0 — opravy a tvrdé overenie pred rozširovaním (8)

| ID / stav | Pracovná úloha | Akceptácia / test |
|---|---|---|
| TW-001 OPEN | **Nelineárny hráč.** Rozšír regresiu 18.1 nad rámec preskočenia úvodu: začať pri tábore, ísť najprv k osade, vrátiť sa, zobrať dôkazy v rôznych poradiach, skúsiť predčasný vstup LUMEN, získať/odložiť zásoby a obnoviť checkpoint. `src/campaign`, `tools/check-open-exploration.py`. | Minimálne 12 seedovaných/ručne určených trás v sólo a reprezentatívne CO-OP poradia; hliadkuje od začiatku, žiadny softlock, nevytvoria sa chýbajúce dôkazy falošne. |
| TW-002 OPEN | **Predátor na hranách a v interiéri.** Overiť dvere, okenné medzery, rohy, nábytok, mosty, bunkrové hranice, úkryty, výškové prechody, hráča stojaceho na prekážke; odstrániť reprodukované zaseknutia a nefér zásahy. `entity-navigation.js`, `entity-movement.js`, `entity-perception.js`. | 10+ reálnych scenárov (vrátane dvoch hráčov), never visible teleport, 0 zásahov cez pevné krytie, nezostane dlhodobo bežať na mieste. Neporušiť vopred určené bezpečné priestory; alternatívna reakcia, nie neviditeľná penalizácia. |
| TW-003 OPEN | **Reálne mobilné CO-OP.** Závisí od dvoch dostupných zariadení. Wi-Fi/Wi-Fi a Wi-Fi/mobilné dáta, výmena host/guest, pozvánka, 3 cykly 10–20 s výpadku, dvere, pickup, puzzle, revive, hlasovanie, návrat aplikácie. `src/network`. | Obaja majú rovnaký svet a ending, žiadne duplikácie inventára, zrozumiteľné chyby a obnova v podporovanom okne. Zaznamenať ICE typ bez tajomstiev, latenciu/jitter. |
| TW-004 OPEN | **Odolnosť konfigurácie CO-OP.** `src/network/turn-config.js`, `ensureCoopController`: test nedostupného endpointu, timeout, 429/5xx, expirované údaje a neplatný formát. Zvážiť obmedzené opakovanie a jasnú možnosť skúsiť priame spojenie tam, kde to funguje. Bez platených zásahov a bez vypisovania poverení. | Sólo nezávislé od endpointu, lobby nevisí/zrozumiteľne skončí, ďalší legitímny pokus funguje, tajomstvo ani celé ICE údaje v logu či klientskom commite. Pri požadovanom TURN overiť autorizáciu a limity pred ďalším sprístupnením. |
| TW-005 OPEN | **Životný cyklus a obnoviteľný renderer.** Skutočné mobile autoplay, prepnutie aplikácie, zamknutie, rotácia, context lost/restore, offline/CDN výpadok na štarte. `src/main.js`, `src/ui/menu-scene.js`, audio. | Zachovaný checkpoint, žiadne zamrznutie vstupov alebo nechcený zvuk; používateľ vidí jasný retry/fallback. Smoke v čerstvom prehliadači bez vypnutých autoplay pravidiel a bez manuálne riadenej slučky. |
| TW-006 OPEN | **Fyzický výkon a dlhá relácia.** POCO X7 Pro + Lenovo, 30–60 min: tábor, les, Podhorie, jaskyňa, LUMEN, predátor v boji, menu ↔ hra, CO-OP. `?debug=perf`; navrhnutý cieľ stabilných 60 FPS na referenčnom POCO a 30 FPS na slabšom profile (potvrdiť podľa meraní). | Ukladať priemer + p95 frame time, draw calls, triangles, GPU/JS pamäť a teplotu ak sú dostupné, bez trvalého rastu po 5 cykloch menu/hry. Zachovať 35 pohľadov <=60k/140 bez entity; jej náklady merať osobitne, nehlásiť virtuálne FPS ako fyzické. |
| TW-007 OPEN | **Save a CO-OP poruchy počas akcií.** `src/persistence/save-core.js`, transfer/escrow, pri odchode hosťa, reload hostiteľa, chybe IndexDB, smrti počas animácie a po novom potvrdení hry. | 100 batériových cyklov bez rastu, starý checkpoint obnoviteľný, transakcia najviac raz, nezmazaný save pri zrušení. Ak hostiteľ vypadne natrvalo, vysvetliť stav, nedeklarovať persistentný server. |
| TW-008 OPEN | **Nezávislé debug scény a testy porúch.** Rozšíriť trvalý DEBUG panel pre všetky vyššie uvedené reprodukcie vrátane AI bez úvodu, zavreté/otvorené dvere, úkryt, výpadok a safe restore. `tools/check-*` a debug vstup. | Každý scenár má tlačidlo, stručné kroky a očakávaný výstup; debug nedotkne produkčného save ani reálneho CO-OP. Test používa bežné inputy, log a snímku. |

## P1 — dotiahnutie existujúcej kapitoly (16)

| ID / stav | Pracovná úloha | Akceptácia / test |
|---|---|---|
| TW-009 OPEN | **Dramaturgia hrozby.** Zmerať a doladiť existujúci 16/30 pacing podľa lokality a typu situácie. Ticho → podnet → neistota → konflikt → úľava; entita naďalej fyzicky hliadkuje. `src/entities/entity-encounter.js` a zónové udalosti. | 3 10+ min seeded trasy: žiadne reťazenie rovnakých scare cue, pri nevyprovokovanom ústupe čas na hádanku; provokácia stále možná, hráč nie je nesmrteľný. |
| TW-010 PROPOSAL | **Intelekt predátora.** Rozšíriť pátranie pri poslednom mieste, obchádzanie krytu, kontrolu známeho vstupu, reakciu na videné dôkazy a zmyslové podnety; nerozširovať vševedúcnosť. | Hráč po strate zraku reálne môže odbočiť, tichý vs hlučný únik má zmysel, predátor nerozpozná nevidený úkryt. Dva ciele, férový prechod. |
| TW-011 OPEN | **Animácie a zviazanie kontaktu.** 14 klipov existuje. Doladiť walk/run/turn, kroky bez klzania, sklonený terén, prechod z výpadu, stiesnené interiéry, správnu siluetu v tme, ústup; overiť hosťa. | Frame-by-frame klip, nohy a výpad na reálnom povrchu, zásah iba v aktívnom kontakte, model sa neprepadá/nekĺže. Fallback a LOD zachované. |
| TW-012 OPEN | **Zvuk na telefóne.** Porovnať reproduktor vs slúchadlá na rôznych profiloch, čitateľnosť smeru krokov, vzdialeného a blízkeho predátora, priestorov a ticha. Doplniť oddelené posuvníky (prostredie/efekty/hlas), nie ďalší dron. `src/audio/audio.js`. | 5 zón × near/far/prekážka; zvuk sa po pauze vráti, neduplikuje, špička pod 0.88, nula po mute. Danger cue rozoznateľné pri normálnej hlasitosti na reálnom telefóne. |
| TW-013 PROPOSAL | **Originálne nahrávky a dialógy.** Stručný rádiový hlas, záznam hliadky a LUMEN výpoveď, postupne meniace chápanie udalosti. Slovak first, titulky, dostupné z denníka. Iba vlastné/licencované audio. | Každý hlas má prepis, normálnu hlasitosť a dôvod; neprekrýva hrozbu ani sa neprehrá dvakrát po reconnecte. Bez povinnej hudby. |
| TW-014 PROPOSAL | **Mapka a zisťovanie smeru.** Ručne zakreslená mapa/kompas a denník už objavených miest, dôkazy, zistené skratky, umiestnenie nápovedy. Bez všadeprítomných šípok a bez live pozície monštra. `src/ui`, `src/campaign`, `src/world`. | Neobjavené oblasti skryté, návrat ku kľúčovým miestam bez čítania návodu, mapa nezmení save ID a neprezrádza koniec; hráč vie zvoliť jednoduchú nápovedu. |
| TW-015 PROPOSAL | **Priestorové rozprávanie a bočné lokality.** Zhodnotiť každu z 18 lokalít podľa vlastnej funkcie; Temný hvozd, Rybárska osada, Jazero ticha a pustiny majú ponúknuť zmysluplnú stopu/zdroj/alternatívu. Založiť mapu „kde, prečo, čo hráč získa“. | Žiadna povinná obchádzka len kvôli času; aspoň 3 odlišné nepovinné voľby s viditeľným následkom, sólo aj CO-OP konzistentne. |
| TW-016 PROPOSAL | **Fyzické hádanky s alternatívou.** LUMEN a Podhorie už funkčné; pridať 2–3 originálne mechanizmy v existujúcom svete, napr. rekonštrukcia poruchy v bani a presmerovanie signálu vo veži. | Každý má fyzickú indíciu, zrozumiteľný feedback, legitímne alternatívne poradie, dovolí prerušiť/odísť/obnoviť. Žiadny náhodný PIN bez stopy. |
| TW-017 PROPOSAL | **Investigácie LUMEN.** Dôkazy spojiť do riešenia (napr. miesto, poradie signálov, rozdiel medzi záznamami), nie iba zbierania textu; následky pri archive/light a konečnej voľbe. | Dve odlišné kombinácie dôkazov zmenia interpretáciu/výsledok bez náhodnej penalizácie; oba existujúce konce dosiahnuteľné po starom save. |
| TW-018 OPEN | **Zásoby a férové prežitie.** Zmerať batérie/liečenie, zásoby po rôznych trasách, vybitie baterky v jaskyni, 0 stamina pri úniku, low HP. Úmyselné rozhodnutie riskovať, nie nevyhnutná smrť. | Minimálne 3 stratégie (šetrenie, šprint, prieskum), najhorší legitímny stav má čitateľné východisko; žiadny nekonečný exploit či duplication. |
| TW-019 PROPOSAL | **Dvojhráčové situácie.** Jeden osvetľuje/kryje výhľad, druhý obsluhuje zariadenie; koordinácia signálu, odlákavanie; záchrana zo situácie. Existujúci voliteľný LUMEN relay a taktická vysielačka sa zachovajú. | 2 nové situácie so skutočným zdieľaným záväzkom a samostatnou sólo cestou; prerušenie jednej strany ruší iba rozrobenú akciu, nie postup. |
| TW-020 OPEN | **Dotykový UX.** Nastaviteľná veľkosť, poloha a priehľadnosť tlačidiel, ľavá/pravá ruka, prepínač držať/ťuknúť pre šprint/skrčenie podľa potreby, ukážka v nastaveniach. `src/ui/control-settings.js`, CSS, main input. | 640×360, 844×390 a tablet; dva prsty súčasne pohyb+camera+kontext; safe area, reset a ukladanie. Žiadne nové permanentné tlačidlo za každú funkciu. |
| TW-021 PROPOSAL | **Prístupnosť a nastavenia.** Nastaviteľné titulky a veľkosť textu, zmiernenie camera sway/flashes, kontrast, sound cues ako voliteľné smerové titulky; gamepad s deadzone a focus. Existujúci jas/quality zachovať. | Ovládanie nastavení aj z menu i pauzy, preferencie prežijú reload, bez zvýhodnenia útočných kolízií. Herné prístupové voľby nemenia AI autoritu. |
| TW-022 PROPOSAL | **Postava hráča a spoluhráč.** Overiť súčasnú vzdialenú siluetu; vytvoriť dve konzistentné originálne výskumnícke postavy, ruky/baterku a animácie chôdza, beh, skrčenie, interakcia, downed/revive. | Synchronizované pohyby a orientácia, nohy bez klzania, žiadne ruky v kamere/prechádzanie stenou, animácia interakcie nezdržuje kritický input. Mobilný rozpočet podľa merania. |
| TW-023 OPEN | **Vizuál z pohľadu hrania.** 18 lokalít porovnať aktuálnymi snímkami, nie starým auditom: prah dverí, okná, mosty, podlaha, breh, lesné chodníky, stopy, LUMEN, deň/temno. Lokálne materiály, kontakt, jemná hmla a čitateľnosť. | Snímky pred/po na mobile pre problematické miesta, viditeľné interakcie bez žiariacich ikon, zdroje fyzicky položené, konzistentné LOD. Bez regresie rozpočtu/kolízií. |
| TW-024 PROPOSAL | **Záver kapitoly a návrat.** Po existujúcej voľbe dať viditeľný dôsledok pri rovnakých miestach; uzavrieť prvý príbeh a zrozumiteľne ponechať otvorenú otázku. | Obe finálne voľby majú odlíšiteľný účinok aj v CO-OP; žiadna automatická strata save. Čas a kvalitu kapitoly merať ľudským playtestom, nepredlžovať chôdzou. |

## P2 — znovuhrateľnosť a kvalita (6)

| ID / stav | Pracovná úloha | Akceptácia / test |
|---|---|---|
| TW-025 PROPOSAL | Tri úrovne tlaku (Príbeh / Survival / Hardcore) a sandbox neskôr. Predvolenú zachovať, rozdiely v citlivosti, zdrojoch a rytme, nie životy nepriateľa. | Rovnaká kampaň a logika dôkazov, nastavenie vysvetlené a uložené, rovnaké pre host/guest. Starý save je pôvodný profil. |
| TW-026 PROPOSAL | Seedované varianty voliteľných zásob, stôp, hliadky a ambient udalostí. Povinné kľúče a príbeh nemenia ID ani dostupnosť. | 20 seedov, všetky hlavné cesty riešiteľné; seed uložený a zhodný CO-OP, žiadny duplikát. |
| TW-027 PROPOSAL | Ľahký štartovací tréning v tábore (interakcia, svetlo, zvuk, skrčenie), skip a vysvetlenie pri potrebe. Bez dočasného vypnutia predátora v normálnej hre. | Nový hráč rozumie ovládaniu bez dlhých školských pokynov, preskočenie nemení AI ani príbeh, normálna hra pokračuje. |
| TW-028 OPEN | Vyťažiť rizikové veľké zodpovednosti z main.js po jednom (input lifecycle, menu/lobby, testovateľné world interakcie) iba keď meníme daný subsystém. | Rovnaký boot, trasy, save, sieť; žiadny cyklus modulov, odstránenie duplicít až po dôkaze; nereštrukturalizovať celú hru znovu. |
| TW-029 PROPOSAL | Slovenské/anglické reťazce a titulky, ovládanie jazyka z menu. Texty príbehu zostanú prirodzené. | Všetky relevantné UI a story záznamy, žiadne rozbité diakritiky, test dlhších EN/SK textov v úzkych view. |
| TW-030 OPEN | Vydávací checklist: asset licencie, chybové správy, verzie, CDN výpadky, PWA/Android balenie ako samostatný návrh, žiadne neodôvodnené externé služby. | Clean profile a upgrade, offline správanie transparentné, file paths a Pages overené, diagnostika nezbiera súkromné údaje bez súhlasu. |

## P3 — ďalšia kapitola (2)

- TW-031 CANCELLED: kapitolu 2 v tejto hre nezačínať; podľa Dávida prípadná druhá hra až po vydaní prvej.
- TW-032 DEFERRED: Android/Google Play balenie až po dokončení hry. Nevytvárať, nebuildovať, neintegrovať balíčky ani robiť store prípravu pred týmto míľnikom. Zachovať funkčný webový build a bezpečné CO-OP.

## Odporúčaná postupnosť blokov

1. **Stabilita a férovosť:** TW-001/002/004/005/007/008, plus reálne zariadenia TW-003/006 ak sú dostupné. Priorita diagnostiky CO-OP a odolnosti; nevyčkávať na fyzické testy, ak sú iné bezpečné bloky pripravené.
2. **Horror experience:** TW-009/010/011/012, prioritne podľa reprodukovaných problémov pri hre. Prvé merateľné vylepšenie strachu, nie len počtu animácií.
3. **Investigation & map:** TW-014–018 + TW-013/024. Rozšíriť kvalitu existujúcej kapitoly pred rozšírením sveta.
4. **CO-OP & mobile polish:** TW-019–023.
5. **Replay a release:** TW-025–030. TW-031 zrušená, TW-032 odložená podľa výslovného rozhodnutia Dávida.

**Najbližší konkrétny blok:** TW-001 + TW-002 + TW-008. Hráč, ktorý sa správa neočakávane, nesmie zlomiť príbeh ani predátora. Zaznamenať v dokumente presnú reprodukciu, opravu, debug tlačidlo, test a commit. Ak je potvrdený problém s internetovým CO-OP, TW-003/004 majú prednosť.

## Krátky formulár na playtest (nikdy nie podmienka každého releasu)

Dĺžka 20–30 min, sólo a dvojica podľa dostupnosti. Poznamenať verziu, zariadenie, priemer FPS/p95 ak existuje; kde sa hráč stratil, ktorá situácia ho vystrašila, prečo cítil útok ako neférový, či sa naučil predvídať predátora, či kontrola vyžadovala priveľa tlačidiel, či každý hráč mal čo robiť, a čo pochopil z príbehu. Oddeliť subjektívny feedback od technického reprodukovaného bugu. Prioritné zistenie preniesť do príslušného TW-ID, nie vytvárať paralelný audit.

## Handoff

- Posledné overené vydanie: 18.3 (e3c512f), [živá hra](https://nosayy.github.io/THE-WOODS-UNKNOWN/?v=e3c512f).
- Tento commit je dokumentácia, nie zmena runtime. Všetky TW položky sú otvorené/návrhové; už hotový základ je opísaný vyššie.
- Autoritatívne doplnky: [aktuálny herný kontrakt](CURRENT-GAMEPLAY.md), [upgrade 18](2027-HORROR-UPGRADE.md), [architektúra](../ARCHITECTURE.md), [mapa](world-design/MAP-DESIGN.md), [CO-OP](COOP-SUPPORT.md). Historickým plánom neprideľovať znovu uzavreté úlohy.
- Budúci vývojár nech sem zapíše `TW-ID · VERIFIED/BLOCKED · commit · konkrétny test · zvyšná medzera`. Ak úloha už bola splnená iným commitom, overiť ju a označiť, neimplementovať duplicitne.
