# THE WOODS: UNKNOWN · 24.0
## Handoff pre Cicmoriaka · 1. januára 2027

**Stav**　Hrateľný testovací build prvej kapitoly. [Commit 66c828e52e619ddce14f9ac66589473b413589ac](https://github.com/nosayy/THE-WOODS-UNKNOWN/commit/66c828e52e619ddce14f9ac66589473b413589ac) mení 43 súborov nad 23.0 na `8e3015f`. [Vetva dev/ch1-24-0](https://github.com/nosayy/THE-WOODS-UNKNOWN/tree/dev/ch1-24-0) a [draft PR #3](https://github.com/nosayy/THE-WOODS-UNKNOWN/pull/3) zostávajú mimo produkcie. Porovnanie PR s main zahŕňa aj 23.0 z PR #2. Samotný prírastok 24.0 je [tu](https://github.com/nosayy/THE-WOODS-UNKNOWN/compare/8e3015f...66c828e). Produkčný main pri odovzdaní zostal na 22.8 / d94d196. Bez Pages deployu, Android balíka alebo práce na Chapter 2.

**Verdikt**　Hráč má nový spôsob odlákania, čitateľnú hrozbu v dielni a dôvod po stožiari znova prejsť štyri miesta. Les pôsobí členitejšie, ale na vzdialených konároch sú stále viditeľné ostré hrany a opakovanie. Záťaž stúpla vo väčšine pohľadov. Kým chýba meranie na POCO a dvoch fyzických telefónoch, ponechať PR otvorený.

### Spustenie na Androide

Rozbaliť celý THE-WOODS-UNKNOWN-24.0-QA.zip. V Acode cez lokálny HTTP náhľad otvoriť `test.html`. Hra je výlučne na šírku. Pri otočení na výšku sa sólo zastaví a vyžaduje ručné pokračovanie. Pri CO-OP svet pokračuje. Na rovnakom pôvode prehliadača hrá bežná hra s pôvodným ID uloženia. Na skúšanie novej hry bez zásahu do vlastného postupu použiť iný port alebo oddelené laboratórium. Hra aj meracie trasy obsahujú lokálny Three.js. Bežný online CO-OP vyžaduje sieť.

- V **Laboratóriu** spustiť sólo, otvoriť DEBUG a zvoliť **Páska 01 · hodiť na veko**. Bez otočenia kamery stlačiť Kameň. Jedným kameňom sa ozve dopad a následne druhé zazvonenie.
- V DEBUG zvoliť **Dielňa · skúška závory**. Zostať v miestnosti alebo okamžite utiecť predným vchodom. Počas varovania má zadný vchod držať. Pri stále platnom podnete povolí asi po 2,4 s. V normálnej hre je potrebný predátor pri vonkajšom prahu a zaznamenaný podnet z dielne. Cieľom skúšky je porovnať čas na ústup so zrozumiteľnosťou varovania.
- V kampani ležia prepisy pri plachte v tábore, v Podhorí, v štôlni a LUMEN. Po návrate k stožiaru sa vysunie páska a pribudne strana B. Ide o nepovinné texty bez nového dabingu, bez ďalšieho povinného dôkazu a bez nového save ID.

### Čo sa zmenilo

| Oblasť | Implementácia a hranice |
|---|---|
| Les | Druh, proporcie a náklon stromov sa menia podľa deterministického poľa vlhkosti, výšky a zatienenia. Existujúce kmene a ich kolízie zostali na pôvodných miestach. V diaľke nahradili ploché kríže objemové kmene a vetvené skupiny s výrezmi z atlasu. Pribudli zhluky mladiny a šesť instancovaných skupín koreňov, pňov, vetiev, štrku, trávy a lístia. Dosah 10 / 14 / 18 m, ukladanie matíc a čiastočné uploady. |
| Zem, brehy, voda, svetlo | Jemnejšie prelínanie chodníka, odlišná odozva vlhkej pôdy, upravená voda, atmosféra, výplň a neutrálnejšia baterka. Zem si drží plné rozlíšenie pri hráčovi. Zdieľané indexy menia hustotu 24 m častí s hysteréziou 43 / 48 m a plnými hranami. Pri zaplnení 96 položiek sa použije plná geometria. Diaľkové detaily tábora majú samostatný prah 24 / 27 m. |
| Stavby | Opravené spodné spoje stien, opotrebovanie, vlhkosť v jaskyni, členitejšie kovové koleso a zábrana dielne. Rovnaké hlavné budovy, ich pôdorysy aj príbehové kontrakty. |
| Predátor | Z počuteľného súbehu vyberie jeden podnet. Starý slabší krok nemá v nasledujúcej vzorke prepísať hlasný dopad. Baterka berie do úvahy zvislý uhol aj prekážky. Na konci obchôdzky krátko počúva. Pri prudkom obrate spomalí, dopredné klipy prenášajú fázu kroku, sklon sa premieta do rýchlosti animácie. Pri zablokovaní oboch diagonál skúsi bezpečný pohyb po osi s kontrolou celej dráhy. Samostatné uzamknutie každej labky na povrch zostáva otvorené. |
| Dielňa | Zlomiť sa môže len vymeniteľná priečka zadného servisného východu. Uvoľnenie mení skutočnú kolíziu a prepočíta navigáciu. Dve časti padajú po určenej dráhe. Po opätovnom zaistení je priečka nová. Trvalý stav je pôvodný príznak dverí, úlomky a časovač sa neukladajú. Autoritou je sólo alebo hostiteľ. Podmienky príkazov hosťa sa neuvoľnili. Pivnica a povala zostávajú bezpečné. |
| Dotyk a UI | Ťah z interakcie otáča kameru. Ťuknutie dokončí len ten istý cieľ. Potiahnutie z baterky môže pokračovať pohľadom. Zrušenie dotyku, pauza a otočenie uvoľnia vlastníkov prstov. Zmenšená výška HUD, upravené panely denníka, archívu, mapy, batoha a pauzy. Hlavná ponuka ostala v pôvodnom štýle. |
| Sieť | Pri výpadku žiadosti alebo odpovede hosť opakuje rovnaké ID. Hostiteľ znova potvrdí už započítaný hod bez ďalšieho odpočtu alebo autoritatívneho dopadu. Identifikovaný výpadok komunikácie je ošetrený. Presná príčina historického zlyhania v 23.0 ostáva neurčená. |

### Overenie buildu

GitHub Actions pre 66c828e boli úspešné v oboch kontrolách [Prototype tests](https://github.com/nosayy/THE-WOODS-UNKNOWN/actions/runs/53107039129) a [World map foundation tests](https://github.com/nosayy/THE-WOODS-UNKNOWN/actions/runs/53107039124).

| Kontrola | Výsledok |
|---|---|
| Lokálne Node | 643 z 643, bez preskočených testov. Samostatný výber mapy 10 z 10 patrí do toho istého súboru testov. Syntax, import mapa, zhoda predator-test a git diff --check prešli. |
| Živý WebGL2 | Chromium so SwiftShaderom, menu, vstup, pohyb s kamerou, baterka, pauza a návrat. Overený aj štart z offline balíka. V kontrolovanom teste High / Sharp DPR 1,25, glError 0. Z troch syntetických 120 Hz callbackov sa vykreslili dva. |
| Kampaň | Skriptované prechody a interakcie, 36 udalostí, 12 dôkazov, šesť príbehových podnetov, návrat k stožiaru a rádiu. Kontrola 146 721 buniek, žiadna nahlásená nedostupná brána ani zablokovaná položka. Použité boli aj presuny na testované miesta. Nejde o slepý ľudský prechod. |
| Netypické trasy | 12 z 12. Bez zápisníka a sledovania stôp zostal predátor aktívny, po 63,23 m nastal útok a zdravie kleslo zo 100 na 65. |
| Predátor | 17 bojových situácií vrátane zatvorených dverí počas náprahu, uhýbania, okna a prenasledovania. Model so 51 kosťami a 14 klipmi. Pri nedostupnom GLB sa načítal pôvodný model s 52 kosťami a 5 klipmi. |
| Pásky a dielňa | 4 × 2 čítania v poradí LUMEN, tábor, štôlňa, chata. Jeden kameň, dva podnety po dopade pri veku. Pri 50 ms kroku ostala kolízia aktívna v kroku 42 a v kroku 60 bola preč. Samostatné snímky veka, varovania a prieniku vo WebGL mali glError 0. Obidve nové tlačidlá laboratória prešli. |
| Dotyk | Testy hraníc HUD 568 × 280, 794 × 259 so simulovanými okrajmi, 640 × 360 a 844 × 390. Ľavé rozloženie aj pri 1280 × 800. Ťah z kontextu, zrušenie dotykov, pauza, inventár, mapa a gamepad prešli. Simulovaných 60 s s denníkom a 8 s na výšku bez úbytku zdravia či batérie v sólo. |
| Uloženia | Skutočný testovací IndexedDB checkpoint so zápisníkom z 22.8 aj 23.0, následné uloženie v 24.0 a reload. Pozícia [2,35 / 1,68 / −25,35], zdravie 100, baterka zapnutá. Prešla obnova poškodenej aktuálnej kópie zo zálohy aj obnova stavu kameňov. Nepokrýva všetky historické checkpointy. |
| CO-OP | Dva prehliadače, WebRTC s lokálnym TURN a osobitne lokálne relay spojenie. Vynútená strata prvej žiadosti a prvej odpovede pri kameni, konečný stav [3, 2] na oboch stranách a rovnaká dráha. Overená obnova prevodu zásob, pomoc oboma smermi, spoločné LUMEN, otvorenie priečky na oboch stranách, strata udalostí záveru, obnova zo snapshotu a reconnect bez opakovania konca. Raz sa pri záťaži objavilo varovanie realtime_send_failed, následné kontroly prešli. |

Samostatné rýchle prehliadačové regresie vstupu, logiky a siete mali vypnutú kompiláciu a odosielanie obrazu do GPU. Vizuálne snímky, živá hra, meracie trasy a test vykresľovania High používali skutočné WebGL2. Výsledky vznikali priebežne pri zostavovaní bloku. Posledná zmena pracovnej vetvy po 66c828e je dokumentačná.

### Porovnanie obrazu a ceny scén

Párové pohľady 23.0 a 24.0, rovnaké kamery a seed, High Sharp, 640 × 360 CSS, obraz 800 × 450. Volania a trojuholníky sú počítadlá odoslanej geometrie. Ich súčet cez rôzne zábery nie je čas snímky.

| Pohľad | Volania 23 | Volania 24 | Trojuholníky 23 | Trojuholníky 24 |
|---|---:|---:|---:|---:|
| Breh | 42 | 49 | 33 537 | 37 555 |
| Most | 44 | 49 | 40 006 | 40 656 |
| Hlboký les | 71 | 79 | 67 177 | 70 280 |
| Cesta k táboru | 119 | 110 | 129 241 | 110 902 |
| Prah | 123 | 130 | 82 875 | 86 289 |
| Štart | 87 | 94 | 97 502 | 98 105 |
| Tábor | 118 | 125 | 115 967 | 123 428 |
| Les | 86 | 93 | 86 923 | 90 066 |
| Pred chatou | 136 | 144 | 84 563 | 90 951 |
| Interiér chaty | 158 | 163 | 98 080 | 103 992 |
| Otvorená chata | 123 | 130 | 82 949 | 86 235 |
| Štôlňa | 47 | 47 | 66 316 | 67 532 |
| LUMEN | 74 | 74 | 25 452 | 25 452 |
| **Súčet** | **1 228** | **1 287** | **1 010 588** | **1 031 443** |

Prvá bohatšia verzia 24.0 mala 1 303 volaní a 1 141 449 trojuholníkov. Po úprave terénu, korún a tábora sa odstránilo 110 006 trojuholníkov. Výsledok voči 23.0 je stále **+4,8 % volaní a +2,1 % trojuholníkov**. Najvyšší počet trojuholníkov jedného zo záberov klesol zo 129 241 na 123 428. V štôlni sa zmenšil oranžový odlesk na kolese, v interiéri chaty je rozdiel podstatne menší ako v lese.

**A/B/C**　Každá verzia vykreslila šesť zo šiestich krátkych kontrolných scén v 650 × 325 pri fixnom DPR 1,25. Ani jedna nezaložila kampaňovú databázu. V tejto samostatnej sade bolo na konci zaznamenaných 112 / 114 / 114 programov a 131 / 128 / 128 textúr. Po vypnutí iba novej vrstvy pri zemi v 24.0 klesol súčet zo 676 na 651 volaní a z 529 546 na 499 848 trojuholníkov. Šesť snímok nemá štatistickú hodnotu pre p95 ani p99. Plné 180-sekundové trasy na fyzickom telefóne zostávajú otvorené.

### Zlyhania a hranice dôkazov

- Pôvodný HUD pri 568 × 280 kolidoval s joystickom a liečenie zasahovalo do stredu. Meranie po oprave prešlo. Pri dosiahnutí bodu hliadky v režime úkrytu bola v pracovnej verzii nesprávna referencia na premennú ústupu. Spoločný postup aj samostatný test sú opravené.
- Prvé testy zachytili chybu prístupu k premennej modulu v sieťovej sonde, predčasné volanie auditCamp pri čítaní 22.8, časový limit pri čakaní na vstup predátora a nesúlad selektora s absolútnou adresou trasy. Opravené testy a opakované behy prešli. Testy sa neopierajú o ignorovanie chýb WebGL.
- WebGL 1281 sa nezopakovala pri sondách studeného štartu ani v 13 meraných pohľadoch. Pridané `--trace-gl` kontroluje stav pred vybranými WebGL operáciami a po nich. Používať iba na diagnostiku. Príčina nie je potvrdená.
- Pôvodné zlyhanie hodu nemožno spätne priradiť strate paketu. Úmyselne vynechaná požiadavka a odpoveď sú konkrétny otestovaný prípad, ktorý už nevyžaduje druhé ťuknutie.

### Pokračovanie podľa priority

1. **P0 · POCO X7 Pro.** Na šírku, rovnaké rozlíšenie, jas, obnovovanie a stav batérie. Cez test.html spustiť A, B, C s fixným DPR 1,25 bez izolácie. Uložiť JSON, po ochladení zopakovať C, B, A. Nezrovnávať odlišné drawingBuffer. Potom adaptívny High a dlhšia živá hra s bojom, dažďom a návratom. Cieľ 60 FPS, p95 ≤ 18 ms, p99 ≤ 25 ms, pod 0,5 % intervalov nad 33,33 ms, medián DPR aspoň 1,25. Pre izoláciu postupne vypínať jednu z vrstiev stromy, podrast, nová vrstva pri zemi, odraz vody alebo lokálne svetlá. Sledovať aj zahrievanie a skutočné gestá pri okraji displeja.
2. **P0 · dva telefóny.** Striedať rolu hostiteľa, sieť a návrat z pozadia. Overiť hod po otočení, súbeh hodov, závory a bezpečného úkrytu. Zaznamenať ID hodu, revíziu zásob, stav grounded a čas posledného snapshotu. Preskúmať výstrahu realtime_send_failed. Pri 1281 zaznamenať prvú chybnú operáciu, prehliadač, stav kontextu a zdroj textúry.
3. **P1 · vizuálna kvalita.** Pri prvej páske vidno steblá cez zariadenie. Vyčistiť kontakt s podkladom, skontrolovať koruny v pohybe, kolísanie detailu v hmle, svetlo v chate a prechody brehov. Zmerať posun labiek na svahu po jednotlivých fázach. Vyskúšať, či hráč bez návodu rozpozná veko a rozumie času na únik. Nové texty sú po slovensky. Chýba anglické dopracovanie aj úplná prestavba ostatných budov a lokalít.
4. **Technológia.** Zachovať Three.js r182 a WebGL2. Pre WebGPU chýba ekvivalentná meraná scéna s vlastnými shadermi. [Handoff 23.0](HANDOFF-CICMORIAK-23.0.md) zaznamenáva pre Blood v izolovanom teste 80 000 dopytov medián JS 87,62 ms a WASM 98,53 ms. Ide o starší mikrotest, žiadne nové meranie telefónu. Bez dôvodu na migráciu.

### Reprodukcia

Z koreňa repozitára so súrodeneckými checkoutmi 22.8 a 23.0, lokálnym Three.js 0.182.0, Chromium a Python Playwright. Testovacie priečinky musia byť odlišné od produkčných uložených dát.

```sh
python tools/sync-runtime-importmap.py --check
python tools/sync-predator-test.py --check
node --test $(find src -name '*.test.js')
python tools/check-local-light-game.py ../three ../chrome ../views24 --audit --trace-gl
python tools/check-valley.py ../three ../chrome --campaign-only --investigation
python tools/check-open-exploration.py ../three ../chrome --routes
python tools/check-gameplay-pause.py ../three ../chrome
python tools/check-touch-preferences.py ../three ../chrome
python tools/check-hud.py ../three ../chrome
python tools/check-workshop.py ../three ../chrome --reels
python tools/check-workshop.py ../three ../chrome --latch
python tools/check-workshop.py ../three ../chrome --lab24
python tools/check-upgrade-save.py ../three ../chrome ../base
python tools/check-upgrade-save.py ../three ../chrome ../v23
python tools/check-coop-browser.py ../three ../chrome ../netdeps/node_modules --local-turn --snapshot-ending --stone-loss --latch
python tools/build-mobile-qa.py ../three ../base ../v23 ../kit24-clean
```

Pre lokálny TURN boli použité peer 1.0.2, peerjs 1.5.5 a node-turn 0.0.6. Na mobilnom klientovi netreba npm ani bundler.

### Vývojové referencie

- [Frictional Games · Amnesia: The Bunker](https://frictionalgames.com/2022-12-announcing-amnesia-the-bunker/) — voľba medzi únikom a hlukom v obmedzenom priestore.
- [Alien: Isolation · správanie a vnímanie](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation) a [Feral · mobilné ovládanie](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) — reakcia na pozorovateľný podnet a prispôsobenie ovládania.
- [GDC · Resident Evil Village](https://www.gdcvault.com/play/1027542/-Resident-Evil-Village-Our) — spoločná kontrola výtvarného smeru, čitateľnosti a napätia.
