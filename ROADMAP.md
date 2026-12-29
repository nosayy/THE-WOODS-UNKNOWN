# THE WOODS: UNKNOWN — vývojový plán 40 blokov

**Rozsah:** bloky 21–60  
**Cieľ:** plnohodnotný mobilný first-person survival horror pre dvoch hráčov.  
**Primárna platforma:** Android, horizontálna orientácia.  
**Technológie:** JavaScript, Three.js, WebRTC/PeerJS podľa výsledku technického overenia.

## Schválené pravidlá CO-OP a ukladania

Tieto rozhodnutia sú záväzné pre návrh ďalších systémov:

1. **Spoločný svet:** obaja hráči sú v tej istej hernej relácii a vidia rovnaký stav sveta.
2. **Spoločný postup:** hlavné úlohy, odomknuté lokality, príbehové udalosti a stav kampane sú spoločné.
3. **Individuálne postavy:** každý hráč má vlastnú postavu a vlastný progres postavy.
4. **Individuálne uloženie postavy:** inventár, vybavenie, atribúty, schopnosti a ďalšie osobné údaje sa ukladajú samostatne pre každého hráča.
5. **Kombinované ukladanie:** spoločný svetový save + samostatný character save pre každého hráča.
6. **Pripojenie:** zakladateľ vytvorí reláciu a druhý hráč sa pripája pozývacím kódom.
7. **Bezpečnosť postupu:** sieťová synchronizácia nesmie dovoliť, aby sa lokálny stav jedného hráča potichu prepísal starším stavom druhého hráča. Konflikty uloženia musia mať definované pravidlá.
8. **Sieťová autorita:** pred implementáciou multiplayeru sa musí vybrať a zdokumentovať autoritatívny model relácie. PeerJS je transportná vrstva, nie hotový herný server ani automatická ochrana pred podvádzaním.

## Etapa 1 — stabilizácia a technický základ

### Blok 21 — bezpečnosť pri prerušení aplikácie
- Pozastavenie pri skrytí stránky, strate fokusu a odchode aplikácie do pozadia.
- Uvoľnenie dotykových vstupov a zvuku; návrat iba cez vedomé pokračovanie.
- Stav: implementované, staticky skontrolované; čaká na Android runtime test.

### Blok 22 — Android výkonový baseline
- [x] Pridaná opt-in diagnostika cez `?debug=perf`: FPS, priemerný/maximálny frame time, draw calls, trojuholníky, geometrie, textúry, dostupný JS heap, pixel ratio a viewport.
- [ ] Zaznamenať reálne hodnoty na referenčných Android zariadeniach a cieľových prehliadačoch; GPU teplota a spotreba sa musia overiť externými nástrojmi zariadenia.
- [ ] Až podľa nameraných dát nastaviť výkonové ciele a upraviť kvalitu rendereru/počty objektov.
- Stav: diagnostika implementovaná; meranie na zariadeniach čaká.

### Blok 23 — mobilné ovládanie a kamera
- [x] Pridané nastavenie citlivosti kamery (0,5×–2,0×), invertovania vertikálnej osi a nastaviteľnej mŕtvej zóny joysticku (0–25 %).
- [x] Nastavenia sú dostupné z pauzy, platia pre mobilnú aj desktopovú kameru a ukladajú sa lokálne.
- [ ] Overiť multitouch, okraje obrazovky a bezpečné oblasti na fyzických Android zariadeniach; doladiť hodnoty podľa reálnych testov.
- Stav: ovládacie nastavenia implementované; Android runtime test čaká.

### Blok 24 — modulárna architektúra
- [x] Vytvorený `ARCHITECTURE.md` s pravidlami závislostí a cieľovými hranicami modulov.
- [x] Pridaný `src/game-config.js` na centralizáciu zdieľaných konštánt a rozsahov nastavení.
- [x] Vyčlenený modul `src/control-settings.js` pre validáciu, lokálne ukladanie a väzby UI nastavení ovládania.
- [x] `src/audio.js` zostáva samostatným audio modulom; `src/main.js` je kompozičný bod.
- [ ] V ďalších etapách vyčleniť pohyb/kameru, interakcie, svet, AI, UI a ukladanie bez zmeny správania hry.
- Stav: prvá vrstva modularizácie hotová; runtime regresný test čaká.

## Etapa 2 — herná slučka

### Blok 25 — systém úloh
- [x] Pridaný `src/quest-system.js` s definíciami hlavnej a vedľajšej úlohy a stavovým manažérom.
- [x] Hlavná úloha „Stopy v lese“ napojená na zápisník, stopy a prvé stretnutie s entitou.
- [x] Vedľajšia úloha „Náhradné batérie“ počíta tri zberateľné batérie a eviduje dokončenie.
- [x] HUD zobrazuje hlavný cieľ aj samostatný vedľajší cieľ.
- [ ] Podmienky, odmeny, uloženie postupu a CO-OP synchronizácia sa doplnia v ďalších blokoch.
- Stav: implementované; runtime test čaká.

### Blok 26 — interakcie
- [x] Pridaný `src/interaction-system.js` s registráciou objektov, dosahom, prioritou, dostupnosťou a jednotným spustením akcie.
- [x] Zápisník a tri batérie používajú jediný kontextový prompt; duplicitný prompt batérií odstránený.
- [x] Jedna interakčná akcia funguje cez dotykové tlačidlo aj kláves E.
- [x] Kontextové tlačidlo má minimálnu výšku 48 CSS px a nezobrazuje sa mimo dosahu objektu.
- [ ] Dvere, páky, skrinky a mechanizmy sa zaregistrujú pri implementácii ich herných systémov.
- Stav: implementované; runtime test čaká.

### Blok 27 — inventár a predmety
- [x] Osobný inventár s 8 slotmi, definíciami predmetov, stohovaním a kapacitnými pravidlami.
- [x] Batérie sa zbierajú do inventára; použitie doplní 35 % energie baterky.
- [x] Odhodená batéria sa vráti do sveta ako vyzdvihnuteľný predmet.
- [x] Inventár sa otvára z pauzy, bez nového stáleho tlačidla v hernom HUD; pohyb a hra sú počas správy pozastavené.
- [ ] Kategórie a ďalšie typy predmetov sa doplnia pri zavádzaní nových herných systémov.
- Stav: implementované; ukladanie patrí do bloku 28, runtime test čaká.

### Blok 28 — checkpointy a ukladanie
- [x] IndexedDB úložisko s verziou schémy, kontrolným súčtom, záložným párom a atomickou transakciou sveta + hráča.
- [x] Svetový záznam: postup úloh, príbehové príznaky, entita a stav predmetov v lese.
- [x] Hráčsky záznam: pozícia/orientácia, baterka a osobný inventár.
- [x] Ručný checkpoint z pauzy, pokračovanie z úvodnej obrazovky a obnova záložného páru pri chybe integrity.
- [x] Ukladanie je zablokované počas aktívneho prenasledovania entity.
- [ ] Serverová synchronizácia a konflikty CO-OP uloženia patria do neskoršej sieťovej vrstvy.
- Stav: implementované; runtime test, reštart a obnova poškodeného záznamu čakajú.

## Etapa 3 — survival systémy

### Blok 29 — zdravie a zranenia
- [x] Modulárny zdravotný model s rozsahom 0–100 a stavmi zdravý, zranený, kritický a neschopný.
- [x] Typované poškodenie a liečenie cez API; zdroj entity spôsobuje fyzické poškodenie.
- [x] Opakované prenasledovanie: zásah uberie 40 bodov, entita sa stiahne a neskôr zaútočí znovu; pri 0 zdravia sa spustí existujúci koniec hry.
- [x] Kompaktný zdravotný HUD, vizuálna spätná väzba pri zásahu a uloženie zdravia v hráčskom checkpointe.
- [x] Staršie checkpointy bez zdravotného poľa sa obnovia s plným zdravím.
- [ ] CO-OP synchronizácia zdravotného stavu a oživovanie spoluhráča zostávajú v sieťovej etape.
- Stav: implementované; runtime test a test Android zariadenia čakajú.

### Blok 30 — liečenie a spotrebné predmety
- [x] Stohovateľná lekárnička v inventári a dve fyzické lekárničky v lese cez existujúci kontextový interakčný systém.
- [x] Časované ošetrovanie: 3 sekundy, obnova 45 bodov zdravia, horný limit 100.
- [x] Ošetrenie blokuje pohyb; preruší sa pri pohybe, zásahu entity, pauze alebo odchode aplikácie.
- [x] Lekárnička sa spotrebuje až po úspešnom dokončení; pri prerušení zostáva v inventári.
- [x] Neinteraktívny indikátor priebehu, bez ďalších trvalých mobilných tlačidiel.
- [x] Zozbierané lekárničky sa ukladajú v stave sveta a zásoba v osobnom inventári.
- [ ] Zdieľanie/odovzdávanie predmetov medzi hráčmi čaká na CO-OP.
- Stav: implementované; runtime test a test Android zariadenia čakajú.

### Blok 31 — výdrž a únava
- [x] Výdrž 0–100; spotreba 24 bodov/s iba pri skutočnom šprinte.
- [x] Pri vyčerpaní sa šprint zmení na bežnú chôdzu.
- [x] Regenerácia 18 bodov/s po 1 sekunde od uvoľnenia šprintu.
- [x] Kompaktný HUD sa zobrazuje iba pri šprinte alebo neúplnej výdrži; po doplnení zmizne.
- [x] Výdrž sa ukladá do osobného checkpointu; staršie uloženia sa obnovia na 100.
- [ ] Náklady na skok a ďalšie činnosti sa vyvážia v nadväzujúcich blokoch.
- Stav: implementované; runtime a Android test čakajú.

### Blok 32 — správa zdrojov
- [x] Centralizované limity baterky: kapacita 100 %, spotreba 100 %/15 min aktívneho svietenia, upozornenie pri 20 %, kritický stav pri 5 %.
- [x] Náhradná batéria doplní 35 % alebo chýbajúcu kapacitu; pri plnej baterke sa predmet nespotrebuje.
- [x] Zásoba batérií: najviac 3 kusy v jednom slote.
- [x] Kontextový HUD baterky sa skryje pri vypnutom svetle a dostatočnej energii; nízky a kritický stav ostávajú viditeľné s textovým upozornením.
- [x] Mobilné safe-area rozloženie: zdravie a batéria majú oddelené pozície; výdrž zostáva kontextová.
- [ ] Zdieľanie zdrojov a sieťová synchronizácia čakajú na CO-OP.
- Stav: implementované; runtime a fyzický Android test čakajú.

## Etapa 4 — entita a hororové správanie

### Blok 33 — AI architektúra
- [x] Samostatný FSM modul: dormant, roaming, listening, investigating, chasing, attacking, retreating a defeated.
- [x] Prechody reagujú na odhalenie hráča, hluk, viditeľnosť cieľa, stratu cieľa, dosah útoku, výsledok zásahu a dokončenie ústupu.
- [x] Rozhodovanie oddelené v `src/entity-ai.js`; pohyb a obchádzanie prekážok v `src/entity-movement.js`; animácia a viditeľnosť v `src/entity-presentation.js`; zvuková hrozba zostáva v `src/audio.js`.
- [x] AI stav sa ukladá do world checkpointu; staršie checkpointy bez AI snapshotu sa obnovia odvodeným počiatočným stavom.
- [ ] Plná percepcia zraku/sluchu, navigácia a testovanie viacerých hráčov patria do blokov 34–37.
- Stav: architektúra implementovaná; runtime a fyzický Android test čakajú.

### Blok 34 — navigácia
- [x] Lazy cached grid s A* pre hľadanie obchádzky v procedurálnom lese.
- [x] Osem smerov pohybu, zákaz diagonálneho prechodu cez zablokované rohy a vyhladzovanie trasy podľa priamej priechodnosti.
- [x] Priama cesta sa používa bez A*; prepočítanie nastáva po významnom posune hráča alebo dokončení trasy. Neúspešné hľadanie má časový odstup.
- [x] Lokálne obchádzanie zostáva ako záloha pri nedostupnej trase. Navigačná mriežka sa vytvorí až pri prvej potrebe.
- [ ] Navigácia v interiéroch, úzke priestory, dvere/schody a robustné zotavenie zo zaseknutia ostávajú otvorené pre ďalšie bloky a testy.
- Stav: lesná A* navigácia implementovaná; runtime a fyzický Android test čakajú.

### Blok 35 — vnímanie hráčov
- [x] Smerový kužeľ zraku, vzdialenosť a kontrola prekážok.
- [x] Detekcia baterky: svetlo namierené priamo na entitu rozšíri dosah zraku a upozorní ju na hráča.
- [x] Udalosti hluku z krokov, šprintu, skoku a dopadu; hlasitosť ovplyvňuje dosah a prekážky tlmia zvuk.
- [x] Pamäť poslednej známej pozície, odlíšenie zraku a zvuku, časové zabúdanie.
- [x] AI pri strate zraku naviguje k poslednej známej pozícii namiesto okamžitého sledovania aktuálnych súradníc.
- [x] Vyhodnocovanie je obmedzené intervalom 0,16 s; udalosti hluku majú limitovanú frontu.
- [ ] Zdieľanie podnetov medzi viacerými AI a multiplayerovou reláciou až po implementácii sieťovej vrstvy.
- Stav: lokálne vnímanie pre jedného hráča implementované; runtime a Android test čakajú.

### Blok 36 — útoky a vyváženie
- [x] Útok má oddelenú prípravu (0,9 s), aktívne okno (0,18 s) a zotavenie (1,05 s).
- [x] Varovanie vo svete: pulzujúci kruh pri entite, zmena očí a procedurálny zvuk; bez nového HUD tlačidla.
- [x] Zásah sa vyhodnotí iba raz a len v dosahu, prednom oblúku a pri voľnej trase.
- [x] Hráč sa môže útoku vyhnúť pohybom mimo dosahu alebo za chrbát entity ešte pred zásahom.
- [x] Minutý aj úspešný výpad má zotavenie a následný odstup entity; opakovaný okamžitý útok nie je možný.
- [x] Vyváženie: 35 bodov poškodenia, tri zásahy pri plnom zdraví; poškodenie a kritické stavy používajú existujúci health systém.
- [ ] CO-OP target selection a synchronizácia útokov až po implementácii sieťovej vrstvy.
- Stav: lokálny súbojový cyklus implementovaný; runtime a Android test čakajú.

## Etapa 5 — online CO-OP základ

### Blok 37 — sieťová vrstva
- [x] Technické vyhodnotenie PeerJS/WebRTC: PeerJS zabezpečuje signalizáciu, samotné dáta tečú cez WebRTC P2P; pri obmedzujúcom NAT/firewalle môže byť potrebný TURN relay.
- [x] Pridaný src/network-protocol.js: verzia protokolu, povolené typy správ, kontrola session/peer ID, sekvencie, časovej značky, payload polí a limit 4 096 znakov.
- [x] Pridaný src/network-session.js: handshake host/guest, stavy idle/connecting/connected/degraded/closed, heartbeat každé 3 s, timeout 10 s, handshake timeout 12 s, ochrana pred opakovanými/starými správami a limit odosielacej fronty.
- [x] Pridaný src/network-peerjs.js: oddelený PeerJS adaptér s JSON a spoľahlivým riadiacim kanálom; PeerJS konštruktor a ICE/STUN/TURN konfigurácia sa dodávajú zvonka.
- [x] Sieťové moduly nie sú previazané s DOM, Three.js ani lokálnymi hernými systémami. PeerJS peer ID je iba transportný identifikátor, nie overená identita hráča.
- [ ] Reálne spojenie dvoch zariadení, NAT typy, Wi-Fi ↔ mobilné dáta, TURN relay a výpadky treba otestovať na zariadeniach a nakonfigurovanom serveri.
- [ ] Autentifikácia hráča, autorita host/server a ochrana proti podvádzaniu musia byť vyriešené pred synchronizáciou herného stavu.
- Stav: protokol a transportná kostra implementované; živé spojenie, lobby, pozývacie kódy a synchronizácia hry ešte nie sú implementované.

### Blok 38 — serverless pozývací kód (náhrada pôvodného návrhu)
- [ ] Nahradiť serverom vydávaný kód lokálne vytvorenou pozvánkou hostiteľa; payload obsahuje PeerJS ID hostiteľa, náhodné ID relácie, 256-bitový tajný token a čas expirácie.
- [ ] Pozvánku bezpečne zakódovať do prenositeľného textu a validovať verziu, formát, dĺžky polí aj expiráciu ešte pred pokusom o spojenie.
- [ ] Odstrániť závislosť od lobby HTTP API až po dokončení a otestovaní náhradného toku; dovtedy starý serverový kód zostáva iba ako dočasná implementácia.
- [ ] Zdokumentovať hranice: token je zdieľané bearer tajomstvo, nie identita hráča; hostiteľ ho overuje lokálne a stav pozvánky sa neukladá centrálne.
- [x] Pridaný `src/invite-code.js`: hostiteľ vytvára pozvánku lokálne s expiráciou a náhodným 256-bitovým bearer tokenom.
- [x] Pridaná validácia formátu, expirácie, ID relácie a PeerJS ID.
- Stav: klientsky generátor je implementovaný a automaticky testovaný; starý Node.js invite backend a jeho HTTP klient boli odstránené; hráči nepotrebujú vlastný server. Vlastný herný/invite server sa nemá vyžadovať.

### Blok 39 — priame pripojenie druhého hráča
- [ ] Hosť dekóduje pozvánku a pripojí sa priamo na PeerJS ID hostiteľa; token a ID relácie odošle v PeerJS connection metadata.
- [ ] Hostiteľ prijme iba správne označený control channel s platným session ID a tajným tokenom; prvé platné spojenie obsadí jediný hosťovský slot.
- [ ] Opakované spojenie povoliť iba tomu istému PeerJS ID počas definovaného grace period; ostatné spojenia odmietnuť.
- [ ] Upraviť lobby UI pre dlhší pozývací text, bezpečné kopírovanie a vloženie; odstrániť 12-znakové obmedzenie až spolu s novým formátom.
- [ ] Automatické testy pokryjú poškodený/pozmenený kód, expiráciu, nesprávny token, druhého hosťa a správne pridelenie slotov.
- [x] Lobby UI prijíma a kopíruje celý pozývací reťazec; PeerJS sa pripája priamo na hostiteľa bez HTTP invite API.
- [x] Hostiteľ overuje session ID a tajný token v PeerJS metadata, prijme jediného hosťa a odmietne ďalšie alebo neplatné spojenia.
- [x] Automatické testy pokrývajú vytvorenie pozvánky, priame pripojenie, token a obsadenie slotov.
- Stav: implementácia a automatické testy hotové; živý test dvoch Android zariadení a reálna NAT kompatibilita čakajú.

### Blok 40 — odpojenie a opätovné pripojenie
- [x] Rozlíšiť krátky výpadok dátového kanála (stav disconnected), degradované spojenie a terminálne ukončenie relácie (closed).
- [x] PeerJS signalizáciu obnovovať cez peer.reconnect() po udalosti disconnected; existujúce P2P kanály sa tým automaticky nezatvárajú.
- [x] Po návrate aplikácie do popredia (visibilitychange) okamžite obnoviť pokus o spojenie.
- [x] Neotvorený dátový kanál ukončiť po 20 sekundách; zánik PeerJS peeru ukončí neobnoviteľnú reláciu.
- [x] Po strate kanála zachovať reláciu počas 30-sekundového grace period; hosť skúša nové spojenie každé 2 sekundy a hostiteľ prijme iba pôvodný PeerJS identifikátor.
- [x] Každý nový dátový kanál dostane novú lokálnu generáciu, sekvencie sa resetujú a oneskorené správy zo starého kanála sa ignorujú.
- [x] Po vypršaní grace period sa relácia ukončí; zánik/obnovenie stránky hostiteľa stále znamená koniec relácie, pretože neexistuje centrálne úložisko.
- [x] Automatické testy pokrývajú nový handshake po výpadku, reset sekvencií, odmietnutie oneskorených správ a opätovné prijatie pôvodného hosťa.
- [ ] Manuálne otestovať reálny výpadok Wi-Fi/mobilných dát, expiráciu 30-sekundového okna a opätovné pripojenie na dvoch Android zariadeniach.
- Stav: implementované a automaticky otestované; manuálny Android test čaká.

### Blok 41 — synchronizácia postáv
- Pozície, rotácie, animácie, stavy pohybu a relevantné interakcie.
- Interpolácia, obmedzenie jitteru a validácia neplatných aktualizácií.

### Blok 42 — spoločný svet a úlohy
- Synchronizácia dverí, predmetov, nepriateľov, udalostí, cieľov a odomknutých oblastí.
- Jednoznačné pravidlá autority a riešenia konfliktov.

### Blok 43 — pomoc a oživovanie
- Zranený/neschopný hráč, pomoc druhého hráča, oživovanie a následky zlyhania.
- Individuálny stav postáv pri zachovaní spoločného postupu sveta.

### Blok 44 — kooperatívne hádanky
- Mechanizmy vyžadujúce spoluprácu dvoch hráčov, synchronizované spúšťače a spoločné udalosti.
- Bezpečné spracovanie odpojenia hráča počas hádanky.

## Etapa 7 — rozšírenie sveta

### Blok 45 — les a odomykanie oblastí
- Rozšíriť les o jasné orientačné body, cesty a prepojenia.
- Odomykanie oblastí je súčasťou spoločného world save.

### Blok 46 — opustená chata
- Plnohodnotná preskúmateľná lokalita s miestnosťami, predmetmi, udalosťami a úlohami.
- Vstupy, dvere, svetelné zdroje a prepojenie s lesom.

### Blok 47 — jaskyňa
- Podzemná lokalita s navigáciou, nebezpečenstvami, hádankami a vlastnými zvukovými podmienkami.
- Optimalizácia svetiel a geometrie pre mobil.

### Blok 48 — bunker a laboratórium
- Dve nadväzujúce podzemné oblasti s prístupovými podmienkami, dokumentmi a príbehovými udalosťami.
- CO-OP interakcie a spoločné odomykanie.

## Etapa 8 — príbeh a obsah

### Blok 49 — hlavná príbehová línia
- Kapitoly, hlavné zvraty, motivácie a väzby medzi lokalitami.
- Príbeh sa ukladá ako spoločný postup sveta.

### Blok 50 — dokumenty a vedľajšie úlohy
- Záznamy, nahrávky, stopy, voliteľné ciele a odmeny.
- Zdieľanie objavených príbehových dôkazov medzi hráčmi.

### Blok 51 — progres kampane
- Odomykanie lokalít, návraty do známych miest a dôsledky rozhodnutí.
- Spoločný stav kampane a bezpečné pokračovanie po opätovnom pripojení.

### Blok 52 — udalosti a konce
- Dynamické udalosti, variácie stretnutí, konce a dôvody na opakované hranie.
- Pravidlá rozhodnutí a koncov pre dvojicu hráčov.

## Etapa 9 — grafika, zvuk a UX

### Blok 53 — finálne modely a animácie
- Produkčné modely postáv, ruky, predmety, entita a prostredia.
- Optimalizované LOD, materiály, rigy a animácie vhodné pre mobil.

### Blok 54 — osvetlenie, počasie a efekty
- Atmosférické svetlá, hmla, počasie, častice a efekty udalostí.
- Kvalitatívne profily s kontrolovaným dopadom na výkon.

### Blok 55 — audio dizajn
- Priestorové zvuky, mix, hudobné vrstvy, zvukové signály AI a nastavenia kanálov.
- Synchronizácia udalostí dôležitých pre oboch hráčov.

### Blok 56 — menu, lobby a nastavenia
- Hlavné menu, vytvorenie/pripojenie relácie, lobby, pauza a obrazovky výsledkov.
- Grafika, citlivosť, zvuk, jazyk, ovládanie a prístupnosť.

## Etapa 10 — testovanie a príprava vydania

### Blok 57 — automatizované testy
- Testy herných systémov, ukladania, sieťového protokolu a regresií.
- CI kontrola syntaxe, lint, test suite a reprodukovateľné buildy.

### Blok 58 — CO-OP záťažové testy
- Testovať stratu paketov, latenciu, výpadky, opätovné pripojenie a konflikty uloženia.
- Overiť dlhšie relácie dvoch hráčov a obnovu po chybe.

### Blok 59 — Android optimalizácia
- Profilovanie na rôznych triedach zariadení, pamäť, teplota, batéria a stabilita FPS.
- Finálne nastavenie kvality a kompatibility pre cieľové zariadenia.

### Blok 60 — stabilizácia a vydanie
- Opravy kritických chýb, regresné testy, release checklist a verzovanie.
- Pripraviť testovaciu distribúciu a až po splnení kritérií verejné vydanie.

## Pravidlá dokončenia bloku

Blok sa nesmie označiť za plne dokončený iba na základe zápisu kódu. Pri každom bloku sa eviduje:

- implementácia a dotknuté súbory,
- statické kontroly a automatizované testy,
- manuálne testy v prehliadači,
- manuálne testy na fyzickom Androide,
- známe obmedzenia a závislosti na ďalších blokoch.

Stav sa uvádza presne ako **implementované**, **automaticky otestované**, **manuálne overené** alebo **čaká na test**.
