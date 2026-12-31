# Údolie Smrčiny — audit hrateľnej verzie

Východiskom je commit `0cc6034`. Výsledok je hrateľný prototyp pre Three.js 0.182.0. Nový povrch je zapojený v hlavnej hre. Druhá verzia rozmiestnenia nahrádza pôvodné lesné dávky a rovné pásy ciest spoločným terénom. Chata s rádiom je v Podhorí. Prijímač, vysielač, brána a dvojica tlakových dosiek sú pri strážnej veži. Podzemie má samostatné ohraničené súradnice mimo povrchu. Zachováva polohy príbehových predmetov v novom skalnom tuneli a v bunkri. Prechody vedú cez Jaskyňu tieňov, Banskú jaskyňu a LUMEN. Zápisník, stopy a prvé stretnutie s entitou zostávajú v štartovacej oblasti.

## Mapa a priechodnosť

Podklad [1798619439514.png](../../assets/maps/1798619439514.png) má 1600 × 1000 px. Mierka 0 až 150 m siaha približne od x = 95 po 305 pri y = 895. Súradnice existujúceho nákresu sú na 96 % pôvodnej veľkosti. Vnútorný rám približne x = 51 až 1549 a y = 51 až 947 dáva svet asi 1070 × 640 m. Reliéf, brehy, polohy vstupov a doplnkové cesty sú autorské odhady. Smer severu zodpovedá zápornému Z.

| Miesto | Čo je v hre | Čo treba ešte overiť alebo dopracovať |
| --- | --- | --- |
| Severné vrchy | Horský chrbát, dva skalné vstupy, ústie rieky | Priechodnosť strmých svahov a siluety z diaľky |
| Jazero ticha | Západná vodná plocha a chata na brehu | Vizuálny súlad brehu a kolízie pri chôdzi |
| Osada Podhorie | Štyri chaty, zásoby, tabuľa | Rozlíšiť interiéry, doplniť príbehové stopy |
| Kamenné pustiny | Skalné pásmo, samota, chodníky | Presnosť skalných kolízií |
| Jaskyňa tieňov | Prechod do úvodnej časti tunela | Prejsť celú kapitolu v oboch smeroch |
| Banská jaskyňa | Výstuž, koľaje, spojenie za bránou po otvorení | Overiť návrat pri obnovení starej pozície |
| LUMEN | Exteriér a prístup do laboratória po obnovení elektriny | Celá sekvencia karty, správy a napájania v CO-OP |
| Strážna veža | Rebrík na južnej strane, pochôdzna plošina, zábradlie, maják a mapa | Overiť čitateľnosť výhľadu na telefóne. Prijímač je pri päte vysielača |
| Temný hvozd | Hustejší tmavý porast, chodník, chata | Dlhé prenasledovanie v poraste |
| Rybárska osada | Chata s mólom, zásoby a mapa | Detail móla a brehu |
| Dvojité jazerá | Dve plochy, rieka s odbočkou a dva drevené mosty na hlavnom toku | Kontrola nájazdov na zariadení |

## Budovy, jaskyne a zvuk

Drevené stavby zdieľajú výpočet krovu v `architecture.js`. Kontrola v Chromiu porovnáva výšku oboch strán pri hrebeni, sklon a dosah strešných dielov do stredu stavby. Chaty majú doskové obklady, rámy a podlahy. Rybárske domy majú veslá, vedľajšie domy v osade police so zásobami. Veža má oceľové výstuhy, kovanie a anténu. LUMEN má prístrešok, mreže, rozvody a označenie chodby.

V `cavern.js` vzniká klenba spojením nepravidelných prierezov. Zvislý lúč pri vytvorení scény určí miesto uchytenia kvapľov na trojuholníkoch klenby. Pohyb naďalej vymedzujú herné kolízie. Drobné kamene, kaluže a kvaple sú dekorácie.

Web Audio generuje deväť efektov vrátane pántov, brány, kvapiek, rebríka a dychu. Smer krokov entity závisí od otočenia kamery. Vzdialenosť sa meria od poslucháča aj pri prenasledovaní spoluhráča. Test v Chromiu kontroluje špičky signálu, smer, odrazy, stíšenie, pozastavenie a pokračovanie. Hlasitosť a presvedčivosť zvukov treba posúdiť aj na slúchadlách a mobilných reproduktoroch.

## Výsledky kontroly

Na pôvodnom stave zlyhalo päť súborov testov. Po úpravách prešlo 206 testov v Node 24.22.3. Testy zahŕňajú aj inventár, výdrž, zdravie, úlohy, rozhodnutia, zvukové podnety, stavy budov, sieťový protokol a obnovu stavu. Pri periférnom zjavení bol opravený aj samotný test. Pri 800 ms čakaní pôvodne kontroloval zjavenie už po prvých 100 ms.

- **Výhľad a boj.** Pôvodná kontrola vracala pri prekrytí lúča hodnotu true. Po oprave stena a kmeň rušia výhľad. Test zásahu nameral 35 bodov poškodenia raz pri voľnej trase a 0 pri zatvorených dverách.
- **Entita.** Sledovanie už neprepisuje natočenie tela. Oči sú pripojené k hlave. Pri útoku hostiteľa riadi pohyb rúk časovanie napriahnutia, zásahu a zotavenia. Opravené bolo aj dvojité počítanie času AI, výber miesta za hráčom a obnovenie navigácie po zmene dverí. Hosť rozlišuje beh podľa stavu naháňania. Presná fáza pohybu rúk sa cez sieť neprenáša.
- **Reálna scéna.** Chromium s WebGL cez SwiftShader vykreslilo úvodnú scénu v dotykovom profile. Kontrola zaznamenala 122 vykresľovacích volaní v jednom zábere. Kontrola na dvojmetrovej mriežke od bodu (0, 10) dosiahla 146 747 buniek a okolie všetkých 11 vstupov a stavieb v zozname sites. Prekážka neblokovala žiadny kontrolovaný predmet ani šesť koncov priechodov. Kontrola po obnovení preverila aj polohy podzemných predmetov a kolíziu zatvoreného aj otvoreného vstupu do chaty, kamennej brány, laboratórnych dverí a brány pri veži. Overený bol výhľad od konca stôp, voľná cesta a zavreté dvere chaty.
- **Animácie.** V živej scéne sa pri sledovaní, zakrádaní, behu a útoku líšila rotácia ramena. Hra používa procedurálnu kostru. Externý animovaný GLB nie je pripojený. Kontrola póz nehodnotí plynulosť celej sekvencie v boji.
- **Uloženie.** Validácia a obnova čerstvej snímky v pamäti prešli. Pre staršie uloženia sa prepočítava poloha hráča a entity v chate a v podzemí. Zahodené batérie sa presúvajú za pevné sloty novej mapy. Pred vydaním treba otestovať migráciu na kópiách uložených hier.

## Kontrola kampane v Chromiu

Test v súbore `tools/check-valley-browser.js` aktivuje zápisník, koniec stôp, dvere, poznámku, kľúč a sklad. V podzemí preveruje ťažobný záznam, ovládacie koleso, kartu, bunker, laboratórium, napájanie, terminál a výstup LUMEN. Pri veži preveruje výstup, obnovenie pozície na plošine, pohyb po nej, zostup a prijímač. V Podhorí načíta stav pred rozhodnutím a preverí obe sólové možnosti rádia.

Pri chôdzi v chate, podzemí a na plošine používa test herný ovládač pohybu. Medzi vzdialenými lokalitami nastavuje polohu priamo. Test nepreveruje boj počas prechodu príbehom, sieť ani plynulosť hry. Obnova využíva snímku v pamäti.

Na rebríku použite tlačidlo interakcie pri spodnej alebo hornej hrane. Presun je okamžitý. Priestor pod plošinou je oplotený. Plošina má vlastnú hranicu chôdze a entita nemôže zasiahnuť hráča zo zeme cez podlahu. V chate je stôl pri bočnej stene, aby ostala voľná cesta k predmetom a do skladu.

## Otvorené riziká pred vydaním

1. Ručne prejsť kampaň od zápisníka po záverečný rádiový výber, vrátane smrti, obnovy pozície a alternatívnych ciest. Prechod do podzemia mení lokálnu polohu hráča. Entita tieto skratky sama nepoužíva.
2. Na dvoch zariadeniach preveriť založenie lobby, pripojenie, oneskorenie, opätovné spojenie, dvere, prechody medzi lokalitami, oživenie a spoločné predmety. Použiť rovnakú verziu hry na oboch stranách.
3. Na fyzickom Androide zmerať čas snímky, pamäť a zahrievanie. Všetky bloky sa vytvárajú pri štarte, následne sa vzdialené bloky skrývajú. Terén ešte nemá načítavanie na požiadanie. Prepínanie detailov treba posúdiť aj pri behu na telefóne. Softvérové vykresľovanie v cloude bolo pomalé, pri jednej sérii snímok nastal časový limit.
4. Výmena jednoduchých modelov, vrstvenie vegetácie, detail povrchov, úprava hraníc mapy, kontrola miestnych zvukov a osvetlenia potrebujú ďalšie výtvarné a hráčske testy. Boj sa naďalej spúšťa cez sledovanie stôp.

## Mobilné vykresľovanie lesa a terénu

Porovnanie s commitom `9fd449b` pri rovnakých polohách kamery v Chromiu cez SwiftShader, 640 × 360 px, dotykový profil. Údaje z `renderer.info.render` platia pre päť konkrétnych záberov. Nevyjadrujú FPS ani maximálnu záťaž celej hry.

| Záber | Trojuholníky pred | Trojuholníky po | Volania pred | Volania po |
| --- | ---: | ---: | ---: | ---: |
| Štart | 173 042 | 41 109 | 147 | 122 |
| Temný hvozd | 190 176 | 31 574 | 70 | 49 |
| Podhorie | 117 088 | 35 180 | 97 | 80 |
| Veža | 166 040 | 48 559 | 52 | 48 |
| Jaskyňa | 16 746 | 16 744 | 71 | 70 |

Na mobile sa stromy prepínajú medzi tromi modelmi pri 16 a 36 m. Výber sa prepočíta po dvoch metroch pohybu alebo po výstupe na vežu. Dosah lesa je 72 m na zemi a 174 m na veži. Terénne bloky vzdialenejšie ako 42 m používajú 720 namiesto 4 608 trojuholníkov s rovnakými okrajmi. Kolízie zostávajú v plnom rozlíšení. Mobilný profil zdieľa štyri bodové svetlá medzi okolím a predmetmi. Baterka zostáva samostatná.

Spusti `python tools/check-valley.py /cesta/k/node_modules/three --mobile`. Voľba `--screenshots /tmp/valley` uloží zábery. Kontrolné hranice 60 000 trojuholníkov a 140 volaní pre tieto zábery slúžia na zachytenie regresií. Na zariadení použi `?debug=perf` a sleduj aj čas snímky počas pohybu.

## Opakovanie kontrol

Z koreňa repozitára spusti `node --test --test-isolation=none`. Test scény používa Python Playwright, Chromium v /usr/bin/chromium a lokálnu kópiu balíka three 0.182.0. Príkaz `python tools/check-valley.py /cesta/k/node_modules/three` načíta lokálne súbory a ručne vykoná vykresľovací cyklus. Pri hraní spusti `python -m http.server 8000` a otvor http://localhost:8000/. Hra štandardne načítava Three.js z CDN.

## Použité zdroje

- [Frictional Games — 9 Years, 9 Lessons on Horror](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/) inšpirovali prácu s neistotou, zakrytým výhľadom a krátkym zjavením.
- [The Level Design Book — Layout](https://book.leveldesignbook.com/process/layout) a [Flow](https://book.leveldesignbook.com/process/layout/flow) viedli k návrhu trás od pôdorysu cez úzke prechody až po kontrolu dosiahnuteľnosti.
- [Three.js — InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) opisuje zdieľanie geometrie a materiálov. Les, skaly a opakované stavebné diely sa vykresľujú v priestorových skupinách.

## 30. 12. 2026 — súvislá kontrola príbehu a mobilný DEBUG

Po integrácii GLB entity (main dd846e3) bol test príbehu rozšírený:
- 1 073 metrov pohybu cez skutočný ovládač pohybu, vrátane západného mosta, vstupu do Podhoria a návratu od veže. Medzi povrchovými lokalitami už test nenastavuje polohu priamo; prechody do podzemia a výstup na rebrík vykonáva hra. Obnova checkpointu na veži je samostatný test.
- 22 úspešných interakcií vrátane oboch rádiových volieb, kazety a minerálu. Všetkých sedem dôkazov je v archíve. Výška 13 príbehových objektov a 14 odtlačkov sú v očakávanom rozsahu; odtlačky neležia v kolízii.
- Kontrola 146 747 buniek, prístupov k 11 lokalitám, štyroch brán, strechy a zvuku opäť prešla.
- Opravené zavádzajúce úlohy: zápisník je za rázcestím, stopy smerujú hráča do Podhoria, zápis v chate odkazuje na Jaskyňu tieňov cez západný most.
- Mobilný DEBUG bol mimo fullscreen kontajnera; reálny dotyk zlyhal, pretože ho zachytil canvas. Po presune do #game funguje otvorenie aj zatvorenie v celoobrazovkovom dotykovom režime.

Opakovanie s voliteľnou cestou k Chromiu:
`python tools/check-valley.py /cesta/three /cesta/chromium`
`python tools/check-valley.py /cesta/three /cesta/chromium --debug`

Test trasy overuje kolízie a príbeh oddelene od živej AI, nie kompletne načasovanú hru s prenasledovaním. Fyzický Android a skutočný dvojhráčový CO-OP stále čakajú na overenie.

## 30. 12. 2026 — AI a útok pri chate (Entity Lab 02)

Skutočná herná simulácia v Chromium/SwiftShader s originálnym GLB modelom:
- Reprodukcia poruchy po otvorení dverí: entita došla presne na súradnice hráča, AI prešla do attacking, ale útok odmietol nulový smer, takže zostal v idle. Oprava drží odstup približne 0,8 m, pri dosiahnutí dosahu nepokračuje v chôdzi a pri prekrytí polôh použije aktuálne natočenie. Blízky zapamätaný zvuk môže nasmerovať entitu pred ďalšou kontrolou zraku.
- Zatvorené dvere: 100 HP, žiadna kolízia; otvorenie tých istých dverí: varovanie, jediný zásah 35 HP, zotavenie a ústup. Únik skutočným pohybom počas varovania: 100 HP.
- Nehybná entita bez podnetu prešla z Walk na Idle; Attack sa prehráva od prvého snímku varovania až do zotavenia. Hostiteľ posiela prezentáciu státia a hosť zachováva Attack počas celého stavu attacking; reálne dvojzariadenie nebolo testované.
- Entity Lab 02 pridáva dve tlačidlá pre zatvorené/otvorené dvere chaty a názov aktuálneho animačného klipu. Obe tlačidlá overené dotykom vo fullscreen. Režim neukladá checkpointy.
- Node testy: 209 úspešných. CI spúšťa všetky testy v src, vrátane regresie prekrytia hráča s entitou.

Opakovanie: `python tools/check-entity-model.py /cesta/three /cesta/chromium` a `python tools/check-valley.py /cesta/three /cesta/chromium --debug`. Kontroluje výber animačných klipov, stav/damage a pohyb, nie presný kontakt rúk s modelom ani výkon fyzického Androidu.

## 30. 12. 2026 — príbehové napätie (Entity Lab 03)

Štyri nové, jednorazové lokálne udalosti sú naviazané na skutočné objekty a existujúce míľniky:
- **Podhorie:** tri nepravidelné údery na zatvorené dvere po prečítaní záznamu, krátke stlmenie lampy.
- **Jaskyňa tieňov:** tri kroky z chodby za hráčom po prečítaní ťažobného záznamu, s existujúcimi jaskynnými odrazmi.
- **LUMEN:** krátky pokles svetla a zvuk relé po obnovení núdzového napájania; neodpája napájanie ani baterku.
- **Strážna veža:** rádiový šum a krátke stlmenie majáka po kontrole prijímača; nemení rádiovú voľbu.

`story-suspense.js` vyžaduje 1,6 s aktívneho pobytu pri dejisku, 12 s odstup medzi udalosťami a pri blízkom prenasledovaní/útoku ďalšiu udalosť odloží. Pauza, inventár a čítanie záznamov neodpočítavajú čas. Miestne efekty nevytvárajú zvukový podnet AI, nemenia zdravie, dvere, inventár ani míľniky. Ich prehratie sa ukladá v lokálnom hráčskom checkpointe; staršie checkpointy zostávajú použiteľné. CO-OP nepoužíva nové sieťové správy; efekty sú lokálne, podmienky vychádzajú zo zdieľaného stavu. Obsahuje iba krátke originálne zvukové efekty, nie hovorený hlas.

Entity Lab 03 má štyri ďalšie dotykové tlačidlá. Presunie hráča k dejisku a prehrá náhľad bez zmeny príbehu, zdravia či záznamu prehratých udalostí; v debug režime sa checkpointy neukladajú.
Test v Chromiu prešiel všetkých 1 073 m, 22 interakcií, sedem dôkazov a všetky štyri nové udalosti. Overil návrat intenzity svetiel, nezmenený gameplay stav, obnovu checkpointu, nenulové zvukové špičky a dotykové DEBUG náhľady. Fyzický Android a dvojzariadenie treba ešte otestovať.

## 30. 12. 2026 — CO-OP vstup, autorita a obnovenie spojenia

- Opravený zásadný problém menu: po pripojení dvoch hráčov sa zobrazí **Vstúpiť do CO-OP hry**. Zatvorenie pripojenej lobby nezruší reláciu. Explicitné ukončenie je v pauze; výpadok siete pozastaví hru, zablokuje akcie aj uloženie a po obnovení vyžaduje stlačiť Pokračovať. Otvorený denník sa pri výpadku nezapočíta ako sólo akcia.
- Hostiteľ posiela autoritatívny stav pri každom odmietnutom príkaze hosťa, aj pri nesplnenej podmienke. Hosť nezostane zaseknutý v čakaní na potvrdenie.
- Tlakové dosky používajú poslednú platnú aktuálnu polohu spoluhráča, nie oneskorený interpolovaný vizuálny model. Staré údaje neumožnia aktiváciu.
- Po začiatku varovania útok uzamkne cieľ. Reprodukcia: hosť pred entitou, výmena pozícií počas varovania, starý kód zasiahol hostiteľa (65 HP). Po oprave obaja zostali na 100 HP; samostatný skutočný útok na hosťa ubral presne 35 HP.
- Dve samostatné dotykové Chromium relácie cez lokálny testovací WebSocket prenos: pozvánka a handshake, vstup, obojsmerné snapshoty, dvere a príbehový dôkaz, odmietnutý príkaz, dvojica tlakových dosiek a fyzická brána, skutočný zásah entity, vyradenie/oživenie na 35 HP a obnovenie prerušeného kanála so zhodným svetom.
- Produkčný PeerJS/WebRTC prenos nebol v tomto cloudovom prostredí potvrdený: lokálna signalizácia pridelila ID a obaja začali spojenie, ale priame dátové spojenie sa neotvorilo. Testovací prenos nahrádza iba PeerJS transport, nie protokol, autoritu, UI ani herné systémy. Reálny Android ↔ Android a TURN/NAT zostávajú otvorené.

Opakovanie lokálneho testu: nainštaluj `peer@1.0.2`, `peerjs@1.5.5` do samostatného testovacieho adresára; potom spusti
`python tools/check-coop-browser.py /cesta/three /cesta/chromium /cesta/node_modules --relay`.
Bez `--relay` skúša reálny PeerJS/WebRTC s lokálnou signalizáciou a bez externého TURN. Test načíta obe originálne herné scény, následne vykonáva herné snímky bez nákladného opakovaného renderovania.

## 30. 12. 2026 — prirodzená AI po hráčskom teste (Entity Lab 04)

Dávid nahlásil príliš časté zjavenia, beh na mieste a nemožnosť pokojne skúmať. Doterajší krátky test úderu neodhalil správanie počas dlhšieho sledovania entity.

### Prieskum a príčina
- [Granny, DVloper (oficiálny popis)](https://play.google.com/store/apps/details?id=com.dvloper.granny) opisuje nepriateľa reagujúceho na hluk a možnosť skrývania pri úniku.
- [Ice Scream, Keplerians](https://keplerians.com/ice-scream/) kombinuje reakcie Roda na pohyb hráča, možnosť ukryť sa či ho oklamať a riešenie hádaniek.
- [Frictional Games, 9 Years, 9 Lessons on Horror](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/) opisuje skúsenosť, že väčší odstup medzi strašidelnými momentmi zvýšil napätie.
- [Gary Napper, lead designer Alien: Isolation, rozhovor](https://videogamesuncovered.com/features/alien-isolation-interview-with-lead-designer-gary-napper/) vysvetľuje význam neprítomnosti nepriateľa a neistoty. [Feral Interactive](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) potvrdzuje mobilný port. Verejné popisy nie sú prístup k ich proprietárnemu kódu; konkrétne časovanie a riešenia nižšie sú vlastné.

Pred zmenou `updateEntityVisibility` prepínal viditeľnosť na základe pohľadu hráča. Prvé stretnutie zmizlo a presunulo entitu za hráča. Po údere sa opakoval presun po 4,5 s a starý feint tiež premiestňoval entitu. Dlhší Chromium test reprodukoval skok o 19,905 m po prvej siluete a 18,3 m po útoku. Gaze hold mohol trvalo zastaviť pohyb; animácia nemala dostatočnú väzbu na jeho skutočnú rýchlosť.

### Implementácia
- Jedna fyzická entita zostane po prvom stretnutí v priestore; viditeľnosť rieši kamera/prekážky, nie otočenie hráča. Žiadne premiestňovanie za chrbát protivníka ani staré feinty v aktívnom runtime.
- Makro pacing je oddelený od zmyslov. Po prvom stretnutí 18 s ústupu, pri 16 s nahromadeného blízkeho tlaku 30 s uvoľnenia; po vyriešení útoku 30 s bez ďalšieho lovu. Ústup vyberá fyzicky priechodné lokálne body a zväčšuje vzdialenosť. Po strate stopy vyhľadá posledný vnímaný podnet alebo pokračuje v hliadke. Nič sa neteleportuje na cieľ. Časy sú vlastné počiatočné hodnoty na hráčske ladenie.
- Zrušené úplné zamrznutie pri pohľade. Chôdza/beh podľa skutočnej rýchlosti transformácie, priebežný playback rate bez resetu klipu, obmedzená rýchlosť otáčania, jednotné YXZ natočenie (oprava reálnej chyby, pri ktorej XYZ lookAt mohol zakódovať otočenie v pitch/roll). Zvuk krokov podľa pohybu, nie iba blízkosti. Ležérna chôdza neprehráva Run. Viditeľná entita má odstup tela približne 0,75 m.
- V sólo režime čítanie denníka zastaví simuláciu a čas napätia; bezpečnejšie uloženie počas ústupu/hliadky. Checkpoint ukladá pacing a akceptuje staršie formáty.
- Entity Lab 04 pridáva `Prirodzená hliadka` a odpočet pokojnej fázy. Existujúce testy útoku stále používajú zámerne okamžitú situáciu.

### Overenie
V bežiacej hre Chromium s GLB rigom: 12 s sledovania entity pri prvom stretnutí, max posun 0,205 m za 50 ms snímku, 43,2 m fyzickej trasy, nula zmiznutí, nula Run bez pohybu, 100 HP. Po jednom útoku ďalších približne 24 s sledovania/ústupu, 90 m fyzickej trasy, bez teleportu či ďalšieho zásahu (65 HP). Zatvorené dvere 100 HP, otvorené dvere jeden zásah 35 HP, únik 100 HP, kontakt tela 0,752 m bez prechodu skrz model. Celá príbehová trasa a štyri udalosti, lokálny dvojhráčový test a fullscreen DEBUG prešli. Nie je to potvrdenie finálnej výtvarnej plynulosti alebo fyzického výkonu na Androide; nutné je hráčske doladenie dĺžky ústupu.
