# THE WOODS: UNKNOWN
Aktuálny stav k 31.12.2026: **HORROR UPDATE 18.1**. Nový vizuál 18 lokalít, funkčná dielňa, pivnica a povala, audio atmosféra, pátranie, nové správanie a 14 animácií LUMEN predátora, synchronizované odovzdávanie zásob, vysielačky a duálny núdzový okruh v CO-OP. [Úplný zoznam implementácie a overenia](docs/2027-HORROR-UPGRADE.md).

- Hra: https://nosayy.github.io/THE-WOODS-UNKNOWN/
- Diagnostika mechaník: https://nosayy.github.io/THE-WOODS-UNKNOWN/?debug=entity
- FPS / draw calls: https://nosayy.github.io/THE-WOODS-UNKNOWN/?debug=perf
- Predátor a animácie: https://nosayy.github.io/THE-WOODS-UNKNOWN/predator-viewer.html

Hotfix 18.1: predátor od začiatku fyzicky hliadkuje, nezávisle od úvodného zápisníka, stôp alebo pohľadu hráča. Úvodné dôkazy sa automaticky nedopĺňajú. Rozšírený nelineárny test: `python tools/check-open-exploration.py THREE CHROMIUM` a CO-OP `python tools/check-coop-browser.py THREE CHROMIUM . --relay --opening-only`.

Jedna hrateľná kapitola; staršie vývojové záznamy nižšie sú historické. Fyzické FPS na Androidoch a reálne internetové spojenie CO-OP zostávajú samostatnou validáciou. Predchádzajúce bloky: [LUMEN 17](docs/world-design/LUMEN-PASS-17.md), [úkryty 16](docs/world-design/HIDE-PASS-16.md), [audit 15](docs/world-design/RELEASE-AUDIT-15.md), [Údolie Smrčiny](docs/world-design/VALLEY-AUDIT.md).


THE WOODS: UNKNOWN je first-person survival horror pre Android v horizontálnej orientácii. Cieľová hra podporuje online CO-OP pre dvoch hráčov. P2P lobby používa časovo obmedzené pozvánky; PeerJS Cloud slúži iba na signalizáciu a herné dáta sa prenášajú priamo cez WebRTC. Základná synchronizácia hráčov (10 Hz snapshoty, interpolácia) a hostiteľská synchronizácia spoločného sveta, pickupov, úloh a transformácie lesnej entity sú implementované. Hosť zobrazuje hostiteľom simulovanú entitu; hostiteľ vyberá cieľ medzi aktívnymi hráčmi a spoľahlivo synchronizuje zásahy na hosťa. Živé dvere, príbehové udalosti a hostiteľská autorita sú implementované. Inventár je individuálny. Fyzický test dvoch Android zariadení cez internet je potrebný pred označením multiplayeru ako stabilného.

## Vývojový plán

Schválený plán ďalšej výstavby obsahuje bloky 21–60, vrátane online CO-OP pre dvoch hráčov, spoločného postupu sveta a individuálne ukladaných postáv. Podrobnosti sú v [ROADMAP.md](./ROADMAP.md).

## Aktuálny stav

- [x] Blok 1 — technický základ a prvá 3D lesná scéna
- [x] Blok 2 — FPS pohyb, kamera a základné kolízie (implementované, čaká na test v prehliadači)
- [x] Blok 3 — rozšírený les, podrasť a atmosféra (implementované, čaká na test v prehliadači)
- [x] Blok 4 — mobilný režim na šírku, fullscreen a odolnejšie dotykové vstupy (implementované, čaká na Android test)
- [x] Blok 5 — procedurálne zvuky lesa a ovládanie hlasitosti (implementované, čaká na runtime test)
- [x] Blok 6 — kroky, šprint, skok, dopad a šuchot porastu (implementované, čaká na runtime test)
- [x] Blok 7 — baterka s kužeľom svetla, dosvitom a dotykovým prepínačom (implementované, čaká na runtime test)
- [x] Blok 8 — spotreba batérie, HUD, slabnutie a automatické vypnutie (implementované, čaká na runtime test)
- [x] Blok 9 — náhradné batérie v lese a zbieranie na blízko (implementované, čaká na runtime test)
- [x] Blok 10 — prvá úloha a interakcia so zápisníkom (implementované, čaká na runtime test)
- [x] Blok 11 — obsah zápisníka a prvá stopa po entite (implementované, čaká na runtime test)
- [x] Blok 12 — fyzické stopy v lese a sledovanie ich trasy (implementované, čaká na runtime test)
- [x] Blok 13 — prvé vzdialené zjavenie entity medzi stromami (implementované, čaká na runtime test)
- [x] Blok 14 — prvé tiché prenasledovanie entity (implementované, čaká na runtime test)
- [x] Blok 15 — zvukové prenasledovanie entity a stupňovanie napätia (implementované, čaká na runtime test)
- [x] Blok 16 — reakcie entity na pohyb hráča a priamy pohľad (implementované, čaká na runtime test)
- [x] Blok 17 — skrývanie entity za prekážkami a obchádzanie stromov (implementované, čaká na runtime test)
- [x] Blok 18 — klamlivý ústup a skryté znovuzjavenie entity (implementované, čaká na runtime test)
- [x] Blok 19 — dostihnutie hráča, strašidelná udalosť a obrazovka neúspechu (implementované, čaká na runtime test)
- [x] Blok 20 — príprava prototypu na audit a prvé testovanie (implementované; runtime test ešte čaká)
- [x] Blok 21 — bezpečná pauza pri prerušení aplikácie (implementované, staticky skontrolované; čaká na Android runtime test)
- [x] Blok 22 — diagnostika výkonového baseline (implementovaná; merania vyžadujú reálny prehliadač/zariadenie)
- [x] Blok 23 — nastavenia citlivosti kamery, invertovania a dead zone joysticku (implementované; čaká na Android runtime test)
- [x] Blok 24 — prvé oddelenie konfigurácie a nastavení ovládania do modulov (implementované; čaká na runtime regresný test)
- [x] Blok 25 — dátovo riadené hlavné a vedľajšie úlohy, stavové prechody a počítanie predmetov (implementované; čaká na runtime test)
- [x] Blok 26 — jednotný kontextový systém interakcií a jedno zdieľané mobilné tlačidlo (implementované; čaká na runtime test)
- [x] Blok 27 — osobný inventár s kapacitou, slotmi, stohovaním, použitím a odhodením batérií (implementované; čaká na runtime test)
- [x] Blok 28 — lokálne checkpointy, oddelený stav sveta a hráča, IndexedDB, verzovanie a obnova zálohy (implementované; čaká na runtime test)
- [x] Blok 29 — modulárne zdravie, typované poškodenie, zranený/kritický/neschopný stav a zdravotný HUD (implementované; čaká na runtime test)
- [x] Blok 30 — lekárničky, časované ošetrovanie, prerušenie pri pohybe/zásahu/pauze a obnova zdravia (implementované; čaká na runtime test)
- [x] Blok 31 — výdrž pri šprinte, oneskorená regenerácia, vyčerpanie a kompaktný kontextový HUD (implementované; čaká na runtime test)
- [x] Blok 32 — jednotné pravidlá baterky, náhradných batérií, kontextové varovania a prehľadnejší survival HUD (implementované; čaká na runtime test)
- [x] Blok 33 — stavový automat entity, samostatný pohyb, animácia a prezentácia hrozby (implementované; čaká na runtime test)
- [x] Blok 34 — A* navigácia lesa, cache priechodnosti a obchádzanie prekážok (implementované; čaká na runtime test)
- [x] Blok 35 — vnímanie entity: zrak, baterka, zvukové podnety a pamäť pozície (implementované; čaká na runtime test)
- [x] Blok 36 — útoky entity: varovanie, únik, presný zásah a zotavenie (implementované; čaká na runtime test)
- [x] Blok 37 — sieťový základ: protokol v6, handshake, heartbeat a PeerJS adaptér (automaticky otestované; fyzický test odložený do dokončenia hry)
- [x] Blok 38 — lokálne vytvárané pozvánky s náhodným 256-bitovým tokenom a expiráciou (serverless, automaticky otestované)
- [x] Blok 39 — klientské lobby, priame PeerJS spojenie, overenie tokenu a pridelenie slotov 1/2 (automaticky otestované)
- [x] Blok 40 — obnova spojenia po výpadku, 30-sekundové grace period a Android návrat aplikácie (automaticky otestované; fyzický test odložený do dokončenia hry)
- [x] Blok 41 — 10 Hz hráčske snapshoty, validácia, interpolácia a dočasná 3D silueta vzdialeného hráča (18 automatických testov úspešných; finálne animácie a interakcie zostávajú v ďalších blokoch)
- [ ] Blok 42 — hostiteľská autorita sveta, pickupov/úloh a entity; výber cieľa medzi hráčmi a spoľahlivé udalosti poškodenia (implementované a automaticky testované; Android test až po dokončení hry)
- [x] Blok 43 — rozdielne reakcie entity na chôdzu, šprint, skok/dopad, zrak a svetlo baterky (implementované; automatické testy doplnené, runtime/Android test čaká)
- [x] Doplnok AI — psychologické správanie entity: zastavenie pri dlhom pohľade a krátky presun po strate kontaktu (implementované; 5 modulových testov úspešne spustených lokálne, runtime/Android test čaká)

- [x] Doplnok atmosféry — zriedkavé zvukové klamy lesa bez vplyvu na AI vnímanie (implementované; automatické testy čakajú na CI, audio/Android test čaká).
- [x] Doplnok entity — krátke periférne zjavenia bez teleportovania (implementované; automatické testy čakajú na CI, runtime/Android test čaká).
- [x] Blok 53 — artikulovaný rig entity a procedurálne animácie chôdze, pozorovania a útoku (automatické testy doplnené; finálne assety/LOD a Android test čakajú).

## Spustenie prototypu

Projekt používa ES moduly a import mapu. Nespúšťaj `index.html`
priamo cez `file://`; otvor ho cez lokálny HTTP server.

### Python

V koreňovom priečinku projektu spusti:

```bash
python -m http.server 8000
```

Potom otvor v prehliadači:

```text
http://localhost:8000
```

Na načítanie Three.js z CDN je potrebné internetové pripojenie.

## Technológie

- Three.js 0.182.0 — 3D scéna a WebGL renderer
- ES Modules a natívna import map
- PeerJS 1.5.5 — načítaný len pri otvorení CO-OP lobby; PeerJS Cloud poskytuje signalizáciu, herné dáta sa prenášajú cez WebRTC P2P
- Node.js 22+ — používa sa iba na automatické automatizované testy; hra nevyžaduje vlastný Node.js server

## Poznámky k vývoju

- Three.js a jeho prípadné addony musia používať rovnakú verziu a CDN.
- Renderer používa `setAnimationLoop()`.
- Blok 2 používa oficiálny addon `PointerLockControls` z rovnakej verzie Three.js.
- Mobilné ovládanie: virtuálny joystick, potiahnutie pravej strany na rozhliadanie, podržanie BEH, SKOK a PAUZA. Desktopové WASD/myš ostáva len na vývojové testovanie.
- Kolízie sú v tejto fáze jednoduché kruhové prekážky pre stromy/kamene a oblasť chaty.
- CO-OP technický základ je implementovaný; spoločný boj, zdravie/oživovanie a ďalšie kooperatívne mechaniky sa dokončujú v blokoch 42–44.


## Ovládanie

### Android / mobil

- Klikni na **ZOBRAZIŤ PROTOTYP**.
- Ľavý virtuálny joystick — pohyb.
- Potiahni prstom po pravej strane obrazovky — rozhliadanie.
- Podrž **BEH** — šprint.
- **SKOK** — skok.
- **Ⅱ** — pauza.

### Desktop (pomocné testovanie; nie cieľová platforma)



- Klikni na **ZOBRAZIŤ PROTOTYP** a povoľ zachytenie kurzora.
- `W A S D` — pohyb
- Myš — rozhliadanie
- `Shift` — beh
- `Space` — skok
- `Escape` — pauza / uvoľnenie kurzora


## Blok 3 — lesné prostredie

- Procedurálna textúra lesnej pôdy bez externých assetov.
- Hustejšie rozmiestnenie stromov a kameňov.
- 520 inštancií trávy/podrastu a 9 popadaných kmeňov; inštancovanie znižuje počet draw callov.
- Zachovaná cesta k opustenej chate a pôvodné kolízie hráča.
- Blok 3 je implementovaný; vizuálny a výkonový test v prehliadači ešte čaká.


## Mobilná podpora

- Dotykové vstupy používajú Pointer Events a pointer capture, aby joystick a rozhliadanie mohli fungovať súčasne.
- Oblasti dotyku majú `touch-action: none`, aby prehliadač nepreberal gestá na posúvanie stránky alebo zoom.
- Android je cieľová platforma; desktopové ovládanie zostáva len na vývojové testovanie.
- Reálne testovanie na fyzickom Androide ešte čaká.


## Blok 4 — mobilný režim

- Hra cieli na horizontálnu orientáciu; pri portréte sa zobrazí výzva otočiť telefón.
- Pri spustení sa hra pokúsi aktivovať fullscreen a `screen.orientation.lock("landscape")`; pri nepodporovanom prehliadači pokračuje s vizuálnou výzvou.
- Dotykové vstupy sa bezpečne uvoľnia pri strate fokusu alebo skrytí stránky, aby nezostal zaseknutý beh/skok/joystick.
- Reálne testovanie na fyzickom Androide ešte čaká.


## Blok 5 — zvuk lesa

- Procedurálny vietor a tlmený nočný tón vytvárané cez Web Audio API; bez externých zvukových súborov.
- Občasné prasknutie konára s náhodným časovaním, nie v pravidelnom rytme.
- Zvuk sa inicializuje až po stlačení **ZOBRAZIŤ PROTOTYP**, aby rešpektoval pravidlá prehrávania v mobilných prehliadačoch.
- Tlačidlo **ZVUK: ZAPNUTÝ/VYPNUTÝ** umožňuje atmosféru stíšiť; pri pauze sa audio kontext pozastaví.
- Procedurálny zvuk je zatiaľ atmosféra prototypu. Priestorové zvuky entity a konkrétnych lokácií prídu v ďalších blokoch.
- Test prehrávania v reálnom Android prehliadači ešte čaká.


## Blok 6 — zvuky pohybu

- Kroky sa prehrávajú podľa skutočného posunu hráča, nie iba podľa stlačenia joysticku.
- Chôdza a šprint majú odlišnú kadenciu a charakter úderu.
- Cesta má tlmenejší krok; mimo nej sa pridáva jemný šuchot porastu.
- Skok a dopad majú samostatné krátke procedurálne zvuky.
- Zvuk krokov sa nevytvára počas státia, vo vzduchu, pri pauze ani pri vypnutom zvuku.
- Testovanie synchronizácie a hlasitosti na fyzickom Androide ešte čaká.


## Blok 7 — baterka

- Kamera nesie teplý kužeľ svetla vytvorený cez Three.js SpotLight a jemné blízke doplnkové svetlo.
- Baterka sa dá zapnúť/vypnúť dotykovým tlačidlom **SVETLO** alebo klávesom `F` pri desktopovom testovaní.
- Kužeľ má obmedzený dosvit a mäkký okraj; baterka nevytvára ďalšie dynamické tiene, aby sa zbytočne nezaťažoval mobil.
- Baterka je v prototype zatiaľ predvolene zapnutá. Batéria, blikanie pri nízkom stave a nabíjanie prídu v ďalšej etape.
- Vizuálny a výkonový test na fyzickom Androide ešte čaká.


## Blok 8 — batéria baterky

- Batéria začína na 100 % a pri zapnutej baterke sa vybíja iba počas aktívnej hry.
- Plné nabitie vydrží približne 15 minút nepretržitého svietenia; pri vypnutej baterke sa energia šetrí.
- HUD zobrazuje percentá aj stavový pásik; pri nízkej energii sa mení jeho farba.
- Pod 20 % začne kužeľ svetla nepravidelne slabnúť; pri 0 % sa baterka automaticky vypne a tlačidlo sa zablokuje.
- Funkcia `addFlashlightCharge(amount)` je pripravená pre budúce predmety na doplnenie energie.
- Pauza a skrytá karta energiu nespotrebúvajú.
- Vyváženie výdrže a blikania treba ešte otestovať priamo v Android prehliadači.


## Blok 9 — náhradné batérie

- V lese sú tri viditeľné náhradné batérie s jemným zelenkastým svetlom a pomalým vznášaním.
- Keď sa hráč priblíži, zobrazí sa výzva **ZOBRAŤ BATÉRIU**; na mobile stačí ťuknúť, pri desktopovom testovaní možno použiť kláves E.
- Každá náhradná batéria doplní 35 % energie, najviac do 100 %.
- Predmet sa odstráni po zobratí; pri plnej batérii sa nedá vyzdvihnúť.
- Pozície predmetov sú zatiaľ pevne určené pre prvú lesnú mapu.
- Rozmiestnenie a čitateľnosť predmetov treba ešte otestovať v 3D scéne na Androide.


## Blok 10 — prvá úloha a interakcia

- Prvá úloha hráča je nájsť starý poľný zápisník pri opustenej chate.
- Zápisník je vytvorený priamo v Three.js scéne, jemne sa vznáša a má decentné svetlo, aby sa dal v tme nájsť.
- Pri priblížení sa zobrazí tlačidlo **OTVORIŤ ZÁPISNÍK**; na mobile stačí ťuknúť, pri desktopovom testovaní sa používa kláves E.
- Po interakcii sa zápisník odstráni a HUD označí prvú úlohu ako splnenú.
- Zatiaľ ide o prvú jednoduchú úlohu bez dialógov a bez ukladania postupu; tie prídu v ďalších blokoch.


## Blok 11 — zápisník a prvá stopa

- Interakcia so zápisníkom otvorí čitateľnú stránku s prvým príbehovým záznamom.
- Záznam opisuje kroky pri chate, stopy končiace na okraji lesa a varovanie pred hlasom, ktorý napodobňuje človeka.
- Po zatvorení zápisníka sa predmet odstráni a úloha sa zmení na preskúmanie okolia opustenej chaty.
- Počas čítania je pohyb zablokovaný; stránka sa dá zavrieť tlačidlom alebo klávesom Enter/medzerníkom.
- Príbehový text je zatiaľ pevne vložený v prototype; neskôr ho presunieme do dátového systému úloh a dialógov.


## Blok 12 — stopy v lese

- Po prečítaní zápisníka sa pri chate objaví séria párov odtlačkov v blate.
- Odtlačky sú nízko nad zemou, majú tlmený vzhľad a jemne pulzujúci svetlý detail, aby sa dali sledovať v nočnej scéne.
- Trasa vedie od chaty hlbšie medzi stromy; po priblížení ku koncu sa úloha zmení na zistenie, že stopy sa náhle končia.
- Stopy sa zobrazia až po prečítaní zápisníka, aby nadväzovali na príbeh.
- Rozmiestnenie a čitateľnosť stôp treba ešte otestovať v 3D scéne a na fyzickom Androide.


## Blok 13 — prvé zjavenie entity

- Po sledovaní odtlačkov sa v hlbšom lese môže v zornom poli hráča objaviť vzdialená ľudská silueta.
- Entita je zostavená z jednoduchých nízkopolygónových častí, bez náročných animácií a dynamických tieňov; jemné svetlé oči sú viditeľné len zblízka.
- Silueta sa objaví iba po splnení predchádzajúcej stopy a pri pohľade smerom k nej.
- Keď sa hráč priblíži, entita zmizne a úloha sa aktualizuje. Je to prvé krátke stretnutie, nie súboj.
- Pozícia sa vyberá z viacerých miest mimo kolíznych oblastí. Vizuálnu čitateľnosť a načasovanie treba ešte otestovať v prehliadači aj na fyzickom Androide.


## Blok 14 — prvé prenasledovanie

- Po prvom zmiznutí entity nastane krátke ticho; následne sa entita objaví za hráčom.
- Entita sa pomaly približuje zozadu. Zostáva skrytá, keď sa hráč pozerá iným smerom, a ukáže sa pri otočení späť.
- Ak sa dostane príliš blízko, opäť zmizne a úloha potvrdí, že hráč unikol.
- Prenasledovanie je zatiaľ krátka atmosférická sekvencia bez útoku alebo poškodenia hráča.
- Rýchlosť, vzdialenosti a čitateľnosť sekvencie treba otestovať v prehliadači aj na fyzickom Androide.


## Blok 15 — zvukové prenasledovanie

- Po začatí prenasledovania sa za hráčom ozývajú tlmené, nepravidelné kroky entity.
- S približovaním entity sa kroky zrýchľujú a zosilňujú.
- V nepravidelných intervaloch sa môže ozvať prasknutie konára.
- Vietor v pozadí mierne zosilnie podľa blízkosti entity; po skončení sekvencie sa vráti na bežnú úroveň.
- Zvuk používa procedurálne generovanie cez existujúci Web Audio engine bez externých audio súborov.
- Intenzitu, hlasitosť a správanie na mobilných reproduktoroch treba ešte otestovať v reálnom prehliadači.


## Blok 16 — reaktívna inteligencia entity

- Entita sleduje pohyb hráča počas prenasledovania a približuje sa rôznou rýchlosťou podľa jeho aktivity.
- Bežný pohyb ju upozorní; šprint zvyšuje jej „povedomie“ a zrýchľuje približovanie.
- Keď sa hráč priamo otočí a sleduje ju, entita takmer zastane. Keď hráč odvráti zrak, pokračuje v približovaní.
- Reakcia sa vyhladzuje v čase, aby sa rýchlosť nemenila skokovo pri každom dotyku ovládania.
- Ide o prvú jednoduchú behaviorálnu vrstvu; obchádzanie prekážok, skrývanie a pokročilé rozhodovanie sú plánované na ďalšie bloky.
- Správanie a vyváženie rýchlosti treba ešte otestovať v prehliadači aj na fyzickom Androide.


## Blok 17 — skrývanie a obchádzanie prekážok

- Entita pri prenasledovaní najprv skúša priamu cestu k hráčovi.
- Ak jej cestu blokuje strom alebo kameň, skúsi bočný obchvat z oboch strán a vyberie voľnú možnosť bližšie k hráčovi.
- Pri pohľade hráča sa silueta skryje, ak je medzi ňou a hráčom prekážka.
- Bočná strana obchádzania sa pri neúspešnom pokuse mení, aby sa entita nezasekla pri jednej hrane.
- Ide o ľahký lokálny steering, nie plnohodnotný navigačný mesh; zložité situácie a úzke priestory vyžadujú ďalšie testovanie.
- Kolízie a viditeľnosť treba overiť v bežiacej 3D scéne aj na fyzickom Androide.


## Blok 18 — klamlivý ústup a znovuzjavenie

- Počas prenasledovania môže entita pri priamom pohľade hráča raz predstierať ústup.
- Na krátky čas zmizne a následne si vyberie inú bezpečnú pozíciu za hráčom alebo mimo jeho priameho zorného poľa.
- Pri výbere miesta kontroluje kolízie s existujúcimi stromami a kameňmi.
- Po znovuzjavení pokračuje v prenasledovaní; udalosť sa v jednej sekvencii nespúšťa opakovane.
- Ak nie je dostupné vhodné bočné miesto, použije záložnú pozíciu za hráčom.
- Časovanie, férovosť presunu a výber pozície treba ešte otestovať v bežiacej hre a na Androide.


## Blok 19 — prvá skutočná hrozba

- Ak sa entita počas prenasledovania dostane na bezprostrednú vzdialenosť, hráča dostihne.
- Nasleduje krátky vizuálny prechod do tmavej obrazovky s textom **NAŠLA ŤA.**
- Pohyb a dotykové ovládanie sa pri udalosti zastavia a zvuková atmosféra sa pozastaví.
- Hráč môže zvoliť **SKÚSIŤ ZNOVA**, čím sa prototyp načíta od začiatku.
- Ide o prvý stav neúspechu; zatiaľ nejde o uloženie postupu ani multiplayerové vyhodnotenie.
- Spúšťaciu vzdialenosť, časovanie a čitateľnosť obrazovky treba otestovať v prehliadači aj na fyzickom Androide.


## Blok 20 — príprava prototypu na prvé testovanie

- Opravené označenie aktuálneho bloku v úvodnej obrazovke aj stavovom HUD.
- Stav hry a aktuálna úloha oznamujú zmeny cez prístupné live oblasti.
- Po dostihnutí entity sa fokus presunie na tlačidlo **SKÚSIŤ ZNOVA**, aby sa dalo pohodlne použiť aj klávesnicou a čítačkou obrazovky.
- Meta popis stránky teraz jasne rozlišuje hotový lokálny prototyp od plánovanej online kooperácie.
- Opravený stavový zoznam: blok 2 je označený ako implementovaný, no stále čaká na runtime test.
- **Dôležité:** bloky 1–20 sú implementované ako prototypové etapy, ale hra ešte nebola potvrdená runtime testom v prehliadači ani na fyzickom Androide. Online multiplayer pre dvoch hráčov zatiaľ nie je implementovaný.


## Blok 21 — bezpečná pauza pri prerušení aplikácie

- Pri prepnutí aplikácie na pozadie, skrytí karty alebo strate fokusu sa aktívna hra automaticky pozastaví.
- Dotykové vstupy sa uvoľnia cez existujúcu pauzovaciu procedúru, aby nezostal zaseknutý joystick, beh ani skok.
- Zvuk sa pozastaví a hráč sa po návrate musí vedome vrátiť tlačidlom **POKRAČOVAŤ**; hra sa sama nerozbehne.
- Udalosti sa ignorujú pred štartom hry, počas už pozastavenej hry a po obrazovke prehry.
- Zmena je staticky skontrolovaná; správanie pri notifikáciách, prepnutí aplikácie a uzamknutí displeja ešte treba overiť na fyzickom Androide.


## Blok 22 — výkonový baseline

- Diagnostika je zámerne vypnutá v bežnom hraní; zapína sa parametrom `?debug=perf` v URL.
- Každých 5 sekúnd aktívneho hrania ukáže kompaktné FPS, draw calls, tris a reálne rozlíšenie priamo na obrazovke; podrobný čas vykreslenia, počet geometrií a textúr vypíše do konzoly. Automatické mobilné rozlíšenie má hysteréziu a nemení geometriu ani manuálne nastavenie.
- Ak prehliadač sprístupní `performance.memory`, vypíše aj približnú veľkosť JS heapu; inak uvedie, že údaj nie je dostupný.
- Výstup obsahuje pixel ratio, rozlíšenie viewportu a informáciu o dotykovom zariadení.
- Tieto údaje sú diagnostický baseline, nie automatické meranie GPU teploty ani celkovej spotreby pamäte. Skutočné referenčné hodnoty sa musia zaznamenať na fyzických Android zariadeniach a v cieľových prehliadačoch.
- Chromium mobilný profil a adaptívne rozlíšenie boli overené, fyzický Android výkon zatiaľ nie.


## Blok 23 — mobilné ovládanie a kamera

- Nastavenia sú dostupné z menu pauzy a platia pre mobilnú aj desktopovú vývojovú kameru.
- Citlivosť kamery je nastaviteľná v rozsahu 0,5× až 2,0×.
- Vertikálnu os kamery možno invertovať.
- Mŕtva zóna joysticku je nastaviteľná od 0 % do 25 %; vstup sa po prekročení zóny plynulo premapuje na celý rozsah.
- Nastavenia sa ukladajú lokálne v prehliadači; pri nedostupnom úložisku hra bezpečne použije predvolené hodnoty.
- Dotykové oblasti používajú Pointer Events, pointer capture a spracovanie zrušenia/straty pointer capture, aby sa vstupy uvoľnili korektne.
- Súčasný joystick, rozhliadanie a akčné tlačidlá ostávajú oddelené dotykové oblasti. Reálne testovanie súbežných gest na fyzickom Androide ešte čaká.


## Blok 24 — modulárna architektúra

- `src/main.js` zostáva kompozičným bodom hry.
- `src/game-config.js` centralizuje zdieľané herné konštanty a rozsahy nastavení.
- `src/control-settings.js` vlastní validáciu, lokálne ukladanie a UI väzby nastavení ovládania.
- `src/audio.js` už samostatne vlastní procedurálny audio engine.
- Pravidlá závislostí a plánované hranice ďalších modulov sú v [ARCHITECTURE.md](./ARCHITECTURE.md).
- Ide o prvý bezpečný krok modularizácie; svet, pohyb, AI a UI ešte nie sú plne vyčlenené do samostatných modulov.
- Runtime regresný test zatiaľ nebol vykonaný.


## Blok 25 — dátovo riadený systém úloh

- `src/quest-system.js` definuje hlavné a vedľajšie úlohy oddelene od vykresľovania a hernej slučky.
- Hlavná úloha „Stopy v lese“ má definované fázy od nájdenia zápisníka po stretnutie s entitou.
- Vedľajšia úloha „Náhradné batérie“ sleduje tri zberateľné batérie a po tretej sa označí ako dokončená.
- `createQuestManager` poskytuje rozhranie na zmenu fázy hlavnej úlohy, pridávanie progresu vedľajšej úlohy a získanie snapshotu stavu.
- HUD zobrazuje samostatne hlavnú a vedľajšiu úlohu.
- Stav úloh je zatiaľ iba v pamäti aktuálnej relácie; ukladanie a CO-OP synchronizácia patria do neskorších blokov.
- Runtime test v prehliadači a na Androide zatiaľ nebol vykonaný.


## Blok 26 — jednotný systém interakcií

- `src/interaction-system.js` spravuje registráciu interaktívnych objektov, dosah, výber najbližšieho cieľa, dostupnosť akcie a jej vykonanie.
- Zápisník aj všetky tri batérie používajú rovnaký systém a rovnaké kontextové tlačidlo.
- Samostatný prompt batérie bol odstránený; na obrazovke sa zobrazuje najviac jedna relevantná interakcia.
- Tlačidlo má minimálnu výšku 48 CSS px, ostáva kontextové a je skryté, keď hráč nie je pri objekte.
- Kláves E a dotykové tlačidlo používajú rovnakú akciu systému.
- Dvere, páky, skrinky a mechanizmy možno neskôr registrovať bez pridávania ďalších stálych tlačidiel.
- Runtime test na prehliadači a fyzickom Androide zatiaľ nebol vykonaný.


## Blok 27 — inventár a predmety

- `src/inventory-system.js` oddeľuje definície predmetov a stav osobného inventára od používateľského rozhrania.
- Inventár má 8 slotov; náhradné batérie sa ukladajú do stohu s limitom 3 kusy.
- Získanie batérie ju vloží do batoha, nie priamo do baterky. Použitie v inventári doplní 35 % energie.
- Predmet možno odhodiť späť do sveta; opätovné vyzdvihnutie odhodeného predmetu nepridáva duplicitný postup vedľajšej úlohy.
- Inventár sa otvára z existujúcej pauzy (na desktope aj klávesom I, keď je hra pozastavená); nevzniká nové stále tlačidlo v HUD.
- Hra je pri správe inventára pozastavená a pohybové vstupy sú blokované.
- Ukladanie inventára zatiaľ nie je implementované; patrí do bloku 28.
- Runtime test v prehliadači a na Androide zatiaľ nebol vykonaný.


## Blok 28 — checkpointy a ukladanie

- `src/save-system.js` ukladá údaje asynchrónne do IndexedDB; svetový a hráčsky záznam sa zapisujú v jednej transakcii.
- Každý záznam obsahuje verziu schémy, identifikátor generácie, čas a kontrolný súčet. Predchádzajúci platný pár sa uchováva ako záloha.
- Načítanie overuje integritu a konzistenciu dvojice svet/hráč; pri poškodení aktuálneho páru skúsi záložnú dvojicu.
- Svetový save obsahuje postup úloh, príbehové príznaky entity a zápisníka a stav batérií v lese.
- Hráčsky save obsahuje pozíciu a orientáciu kamery, stav baterky a osobný inventár.
- Checkpoint sa ukladá ručne z pauzy; počas aktívneho prenasledovania entity je uloženie zablokované.
- Úvodná obrazovka zobrazí možnosť pokračovať, ak je dostupný platný checkpoint.
- Ide zatiaľ o lokálne uloženie jedného hráča. Serverová synchronizácia a skutočné CO-OP save konflikty nie sú implementované.
- Prehliadač môže lokálne dáta odstrániť pri vymazaní dát webu alebo v súkromnom režime; runtime test a test obnovy po reštarte zatiaľ čakajú.


## Blok 29 — zdravie a zranenia

- `src/health-system.js` oddeľuje zdravotný model od UI a zdrojov poškodenia; zmeny oznamuje cez callback.
- Základné zdravie hráča je 100 bodov. Stavy: zdravý, zranený (65 a menej), kritický (30 a menej) a neschopný (0).
- Systém podporuje typované poškodenie, liečenie a validované obnovenie stavu. Liečenie je API pripravené pre blok 30; zatiaľ nemá samostatné tlačidlo ani spotrebný predmet.
- Kontakt s entitou spôsobí 40 fyzického poškodenia. Ak hráč prežije, entita sa stiahne a po krátkej pauze obnoví prenasledovanie; tretí zásah pri plnom zdraví hráča vyradí.
- Zdravotný HUD je kompaktný a iba informatívny; pri zásahu sa zobrazí krátky červený vizuálny signál. Neboli pridané nové trvalé mobilné ovládacie prvky.
- Zdravie sa ukladá spolu s individuálnym hráčskym checkpointom. Staršie checkpointy bez poľa zdravia sa obnovia so 100 bodmi.
- Online zdieľanie zdravia a oživovanie spoluhráča nie sú implementované; patria do budúcej CO-OP vrstvy.
- Runtime test zásahov, hraníc zdravia a obnovy checkpointu čaká.


## Blok 30 — liečenie a spotrebné predmety

- Inventár obsahuje stohovateľnú lekárničku (max. 2 kusy); vo svete sú dve fyzické lekárničky zbierateľné cez existujúcu kontextovú interakciu.
- Použitie lekárničky spustí 3-sekundové ošetrovanie, ktoré obnoví 45 bodov zdravia (najviac do 100).
- Hráč sa počas ošetrovania nemôže pohybovať. Pohyb, zásah entity, pauza alebo odchod aplikácie ošetrovanie preruší.
- Predmet sa spotrebuje až po úspešnom dokončení. Pri prerušení zostáva v inventári.
- Priebeh ošetrovania je zobrazený malým neinteraktívnym indikátorom; neboli pridané ďalšie trvalé mobilné tlačidlá.
- Stav zozbieraných lekárničiek sa ukladá do checkpointu sveta; počet lekárničiek v inventári je súčasťou osobného uloženia hráča.
- Liečenie nemôže oživiť hráča s nulovým zdravím. Zdieľanie predmetov medzi hráčmi čaká na implementáciu CO-OP.
- Runtime test dokončenia a prerušenia ošetrovania na Androide čaká.


## Blok 31 — výdrž a únava

- Výdrž má rozsah 0–100 a čerpá sa iba počas skutočného pohybu v šprinte.
- Šprint spotrebúva 24 bodov za sekundu; pri vyčerpaní sa postava automaticky vráti k bežnej rýchlosti chôdze.
- Po uvoľnení šprintu sa po 1 sekunde začne regenerácia rýchlosťou 18 bodov za sekundu. Držanie šprintu na mieste regeneráciu nespustí.
- HUD výdrže sa zobrazí iba počas šprintu alebo kým výdrž nie je plná; po doplnení sa skryje. Nepribudlo žiadne nové mobilné tlačidlo.
- Výdrž je súčasťou osobného checkpointu hráča. Staršie checkpointy bez poľa výdrže sa obnovia so 100 bodmi.
- Blok zatiaľ nepridáva cenu za skok ani iné činnosti; tie sa budú vyvažovať až podľa ďalších mechaník.
- Runtime a fyzický Android test čakajú.


## Blok 32 — správa zdrojov

- Parametre baterky sú centralizované v `src/game-config.js`: kapacita 100 %, spotreba 100 % za 15 minút aktívneho svietenia, upozornenie pri 20 %, kritický stav pri 5 %.
- Náhradná batéria doplní 35 % alebo iba chýbajúcu kapacitu do 100 %. Predmet sa nespotrebuje, ak je baterka plná.
- Zásoba batérií používa rovnakú konfiguráciu: maximálne 3 kusy v jednom slote inventára.
- HUD baterky sa zobrazí pri zapnutom svetle alebo pri nízkej/kritickej energii. Pri vypnutom svetle a dostatočnej energii sa skryje.
- Pri nízkej energii sa v existujúcom HUD zobrazí textové upozornenie; kritický stav a vybitie majú odlíšený stav. Bez nových tlačidiel či ďalšieho trvalého panelu.
- Mobilné rozloženie má oddelené bezpečné pozície: zdravie hore, batéria pod ním, výdrž sa zobrazuje kontextovo. Opravené prekrytie zdravotného a batériového HUD-u na úzkych displejoch.
- Lekárničky a výdrž zostávajú v existujúcich systémoch; ich pravidlá sú zdokumentované v príslušných blokoch.
- Zdieľanie zdrojov medzi hráčmi a sieťová synchronizácia ešte nie sú implementované.
- Runtime a fyzický Android test čakajú.


## Blok 33 — AI architektúra entity

- `src/entity-ai.js` implementuje FSM so stavmi dormant, roaming, listening, investigating, chasing, attacking, retreating a defeated.
- Prechody sa rozhodujú podľa vstupných signálov: odhalenie entity, hluk hráča, viditeľnosť cieľa, strata cieľa, dosah útoku, výsledok zásahu a dokončenie ústupu.
- `src/entity-movement.js` oddeľuje pohyb od rozhodovania. Zachováva priamy smer k hráčovi a dve alternatívy obchádzania prekážky.
- `src/entity-presentation.js` vlastní animáciu siluety a pravidlo viditeľnosti; zvuková prezentácia hrozby zostáva v `src/audio.js`.
- Stav FSM a časovače sa ukladajú do world checkpointu. Staršie uložené pozície bez AI snapshotu zostávajú kompatibilné.
- Percepcia je zatiaľ napájaná existujúcimi signálmi prototypu; presné zorné pole, plnohodnotné sluchové senzory a navigácia sú samostatné ďalšie bloky.
- CO-OP cieľovanie viacerých hráčov ešte nie je implementované.
- Statická kontrola a runtime/Android test sú evidované samostatne.


## Blok 34 — navigácia entity

- `src/entity-navigation.js` vytvára pri prvej potrebe statickú mriežku priechodnosti lesa a hľadá trasu algoritmom A*.
- Mriežka používa bunky s veľkosťou 2 herné jednotky a limit 2 400 rozvinutých uzlov na jedno hľadanie; hodnoty sú v `src/game-config.js`.
- Osem smerov pohybu povoľuje diagonálu iba vtedy, keď sú voľné aj susedné ortogonálne bunky. Výsledná cesta sa vyhladzuje kontrolou priamej priechodnosti.
- Pri voľnej priamej trase sa A* nepúšťa. Cesta sa prepočíta po posune hráča o 2,5 jednotky alebo po dokončení aktuálnej trasy. Neúspešné hľadanie sa opakuje najskôr po 1,25 sekundy.
- Existujúci lokálny pohyb a obchádzanie prekážok zostávajú záložným riešením.
- Zatiaľ je pokrytý procedurálny exteriér; interiéry, dvere, schody a fyzické testy zostávajú otvorené.
- CO-OP cieľovanie viacerých hráčov nie je súčasťou tohto bloku.
- Statická kontrola a runtime/Android test sú evidované samostatne.


## Blok 35 — vnímanie entity

- Nový modul `src/entity-perception.js` oddeľuje zmysly a pamäť entity od Three.js scény a DOM.
- Zrak používa smerový kužeľ, dosah a kontrolu priechodnosti medzi entitou a hráčom. Ak hráč namieri zapnutú baterku priamo na entitu a lúč nie je blokovaný, entita ho dokáže zachytiť aj mimo bežného kužeľa.
- Skutočný pohyb hráča vytvára zvukové podnety: kroky, šprint, skok a dopad. Hlasitosť mení dosah; prekážky dosah zvuku tlmia.
- Entita si uchováva poslednú známu pozíciu a typ podnetu. Pri strate zraku sa naviguje k poslednej známej pozícii; po uplynutí pamäťového limitu pozíciu zabudne.
- Vyhodnocovanie prebieha v intervale 0,16 sekundy a počet čakajúcich zvukových podnetov je obmedzený. Parametre sú centralizované v `src/game-config.js`.
- Pamäť vnímania sa pri obnovení checkpointu resetuje; do checkpointu sa neukladá momentálna poloha ani zmyslový stav entity.
- Zdieľanie vnímania medzi hráčmi a sieťová synchronizácia nie sú implementované.
- Statická kontrola a runtime/Android test sú evidované samostatne.


## Blok 36 — útoky a vyváženie

- Nový modul `src/entity-attack.js` oddeľuje časovanie útoku a kontrolu kontaktu od Three.js scény a HUD.
- Útok má 0,9 s prípravu, 0,18 s aktívne okno a 1,05 s zotavenie. Počas prípravy sa entita zastaví a zamkne smer výpadu; hráč môže uniknúť pohybom mimo dosahu alebo za jej chrbát.
- Varovanie je priamo v hernom svete: pulzujúci kruh pri entite, jasnejšie oči a krátky procedurálny zvuk. Nepribudlo žiadne stále mobilné tlačidlo ani nový HUD panel.
- Zásah sa vyhodnotí iba raz, ak je hráč v dosahu 1,85 jednotky, v prednom oblúku entity a bez prekážky medzi nimi. Minutý útok nespôsobí poškodenie.
- Zásah spôsobí 35 bodov poškodenia; pri plnom zdraví sú potrebné tri zásahy na vyradenie hráča. Úspešný aj minutý výpad sa ukončí zotavením a odstupom entity.
- Damage, kritické zdravie a vyradenie používajú existujúci health systém. V CO-OP hostiteľ vyberá cieľ medzi hráčmi a posiela validovanú udalosť poškodenia hosťovi cez spoľahlivý control kanál.
- Statická kontrola a runtime/Android test sú evidované samostatne.


## Blok 37 — sieťová vrstva

- Výskum PeerJS/WebRTC: PeerJS rieši signalizáciu a identifikáciu transportného peeru; dátová komunikácia prebieha cez WebRTC DataChannel. Pri priamom spojení obmedzenom NAT alebo firewallom môže byť potrebný TURN relay.
- `src/network-protocol.js` definuje protokol v6 vrátane validovanej správy `player_damage`; spoľahlivý control kanál prenáša kritické bojové udalosti a samostatný realtime kanál pohybové/entity snapshoty.
- src/network-session.js implementuje host/guest handshake, životný cyklus spojenia, heartbeat každé 3 sekundy, timeout 10 sekúnd, handshake timeout 12 sekúnd, kontrolu poradia/duplicitných správ a ochranu pred preplnením odosielacej fronty.
- src/network-peerjs.js izoluje PeerJS API. Riadiaci kanál používa JSON a spoľahlivý prenos; konštruktor PeerJS a ICE/STUN/TURN konfigurácia sa dodávajú zvonka, aby sieťová vrstva nebola previazaná s herným UI.
- PeerJS ID slúži iba na smerovanie spojenia; samo osebe nepreukazuje identitu hráča. DTLS chráni WebRTC dátový kanál pri prenose, ale nenahrádza autentifikáciu, autoritu relácie ani serverové overovanie herných akcií.
- PeerJS 1.5.5 sa načítava až po otvorení lobby; spojenie sa vytvára až pri vytvorení alebo uplatnení pozvánky. Sloty hráčov 1/2 sa potvrdzujú v aktuálnom protokole v6. Synchronizácia herného sveta a postáv je odložená do ďalších blokov.
- Živý NAT/TURN test, Android ↔ Android test a test pri prepnutí Wi-Fi/mobilných dát neboli vykonané.


## Blok 38 — lobby a pozývací kód

- Samostatná Node.js služba v server/ vytvára, uplatňuje a ruší pozvánky. Spustenie a API sú zdokumentované v [server/README.md](./server/README.md).
- Pozývací kód má 12 znakov z 32-znakovej abecedy (60 bitov), zobrazuje sa v tvare 6–6 a predvolene platí 10 minút. Možný rozsah platnosti je 1 až 60 minút.
- Kód sa v úložisku neukladá v čitateľnej podobe. Zakladateľ dostane samostatný 256-bitový token na zrušenie pozvánky; server uchováva iba jeho SHA-256 odtlačok.
- Uplatnenie pozvánky obsadí jediný slot hosťa; opakované použitie vráti chybu session_full. Zakladateľ vie cez bearer owner token získať stav waiting/claimed a overiť PeerJS ID hosťa. Súčasťou API je aj obmedzenie požiadaviek podľa IP a obmedzenie veľkosti JSON tela.
- Klientsky modul src/lobby-api.js komunikuje so serverom bez ukladania citlivých údajov do URL alebo localStorage.
- Aktuálne úložisko pozvánok a rate limit sú v pamäti jedného procesu. Reštart servera zruší aktívne pozvánky; viac inštancií zatiaľ nezdieľa stav. Pred verejným nasadením treba atomické zdieľané úložisko a zdieľaný rate limiter.
- UI lobby, PeerJS pripojenie a synchronizácia hry nie sú v tomto bloku integrované; nadväzujú v bloku 39.


## Blok 39 — lobby a pripojenie druhého hráča

- V úvodnej obrazovke pribudlo jedno tlačidlo ONLINE CO-OP. Lobby sa zobrazuje v samostatnom modálnom paneli; počas hry sa nepridávajú ďalšie stále tlačidlá ani HUD.
- PeerJS 1.5.5 sa načítava dynamicky až po otvorení lobby. API server sa nastavuje cez meta tag `lobby-api-url`; prázdna hodnota používa rovnaký origin a produkcia môže použiť reverse proxy.
- Hostiteľ vytvorí reláciu, dostane pozývací kód a čaká na serverom potvrdeného hosťa. Hosť zadá kód, server ho spotrebuje a vráti host PeerJS ID. Host prijme iba PeerJS spojenie, ktorého ID sa zhoduje s hosťom potvrdeným serverom.
- Sieťový handshake prideľuje hostiteľovi `player-1` a hosťovi `player-2`. Nesúlad roly alebo slotu odmietne spojenie. Spojenie používa spoľahlivý JSON DataChannel.
- Lobby má časové limity a možnosť zrušiť reláciu. Hostiteľ pri zrušení odvolá aj pozvánku.
- Po úspešnom spojení sa zatiaľ zobrazuje len stav spojenia a pridelené sloty. Žiadny vzdialený 3D model, pohyb, inventár ani spoločný world save sa ešte nesynchronizuje; to je ďalšia fáza.
- Automatické testy sa spúšťajú cez GitHub Actions workflow `.github/workflows/tests.yml`. Reálny Android ↔ Android, NAT/TURN a prepínanie Wi-Fi/mobilných dát zatiaľ neboli otestované.


### Entity cover behavior

When the entity loses sight behind terrain, it can choose an occluded waypoint around the last remembered position and route toward it using the existing navigation grid. The behavior uses remembered evidence rather than the player's live position, and it does not teleport the entity.


The entity perception layer now exposes the loudness and type of the strongest sound it hears, allowing the existing response system to distinguish a quiet footstep from a sprint, landing, or impact.


In co-op, the entity's target choice now weighs visibility, distance, and player activity (such as sprinting) with a hysteresis margin, reducing abrupt target swaps while still allowing a more conspicuous player to draw attention.


### Blok 53 — príprava finálnych rigovaných assetov
- Pridaný `src/rigged-model.js`: bezpečné načítanie GLB cez injektovaný Three.js loader a správa pomenovaných animačných klipov s cross-fade, one-shot režimom a uvoľnením mixer root.
- Produkčné modely sa nesimulujú kockami ani procedurálnou geometriou: dočasná entita zostáva výslovne fallbackom, kým nebudú dostupné reálne Blender exporty.


### Asset pipeline
- Pridaný `ASSET_PIPELINE.md` s exportným kontraktom Blender → GLB, konvenciami rigov a animačných klipov a Android akceptačnými kritériami.
- Pridaný `src/rigged-asset-contract.js` na kontrolu povinných animačných klipov pre hráčske postavy a lesnú entitu.
- Reálne GLB assety zatiaľ nie sú v repozitári; manifest zámerne neobsahuje vymyslené cesty k modelom.

- Prepojené gameplay fázy entity s pomenovanými GLB animačnými klipmi cez `src/entity-animation-bridge.js`; pri chýbajúcom modeli alebo klipe zostáva aktívny procedurálny fallback.


### Blok 54 — atmosféra a mobilné profily
- Pridaný `src/atmosphere.js` s mobilným/desktopovým profilom, deterministickým rozmiestnením častíc hmly a ich aktualizáciou bez alokácií v hernej slučke.
- `src/main.js` používa profil zariadenia na nastavenie hmly, ambientného a mesačného svetla, tieňov a počtu častíc.
- Mobilný profil vypína tiene smerového svetla a používa 24 častíc; desktopový profil používa 72. Tieto hodnoty sú počiatočné, nie výsledok Android benchmarku.
