# THE WOODS: UNKNOWN — vývojový plán 40 blokov

> Historický plán a rozhodnutia. Aktuálnu implementáciu a overenia sleduj v [README](README.md) a [Horror Upgrade](docs/2027-HORROR-UPGRADE.md). Stavové označenia nižšie zachytávajú stav pri jednotlivých vývojových blokoch, nie nový audit.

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
- [x] Pridaný `src/core/game-config.js` na centralizáciu zdieľaných konštánt a rozsahov nastavení.
- [x] Vyčlenený modul `src/ui/control-settings.js` pre validáciu, lokálne ukladanie a väzby UI nastavení ovládania.
- [x] `src/audio/audio.js` zostáva samostatným audio modulom; `src/main.js` je kompozičný bod.
- [ ] V ďalších etapách vyčleniť pohyb/kameru, interakcie, svet, AI, UI a ukladanie bez zmeny správania hry.
- Stav: prvá vrstva modularizácie hotová; runtime regresný test čaká.

## Etapa 2 — herná slučka

### Blok 25 — systém úloh
- [x] Pridaný `src/campaign/quest-system.js` s definíciami hlavnej a vedľajšej úlohy a stavovým manažérom.
- [x] Hlavná úloha „Stopy v lese“ napojená na zápisník, stopy a prvé stretnutie s entitou.
- [x] Vedľajšia úloha „Náhradné batérie“ počíta tri zberateľné batérie a eviduje dokončenie.
- [x] HUD zobrazuje hlavný cieľ aj samostatný vedľajší cieľ.
- [ ] Podmienky, odmeny, uloženie postupu a CO-OP synchronizácia sa doplnia v ďalších blokoch.
- Stav: implementované; runtime test čaká.

### Blok 26 — interakcie
- [x] Pridaný `src/core/interaction-system.js` s registráciou objektov, dosahom, prioritou, dostupnosťou a jednotným spustením akcie.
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
- [x] Rozhodovanie oddelené v `src/entities/entity-ai.js`; pohyb a obchádzanie prekážok v `src/entities/entity-movement.js`; animácia a viditeľnosť v `src/entities/entity-presentation.js`; zvuková hrozba zostáva v `src/audio/audio.js`.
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
- [x] Pridaný src/network/network-protocol.js: protokol v6, povolené typy správ, kontrola session/peer ID, sekvencie, časovej značky, payload polí a limit 4 096 znakov.
- [x] Pridaný src/network/network-session.js: handshake host/guest, stavy idle/connecting/connected/degraded/closed, heartbeat každé 3 s, timeout 10 s, handshake timeout 12 s, ochrana pred opakovanými/starými správami a limit odosielacej fronty.
- [x] Pridaný src/network/network-peerjs.js: oddelený PeerJS adaptér s JSON a spoľahlivým riadiacim kanálom; PeerJS konštruktor a ICE/STUN/TURN konfigurácia sa dodávajú zvonka.
- [x] Sieťové moduly nie sú previazané s DOM, Three.js ani lokálnymi hernými systémami. PeerJS peer ID je iba transportný identifikátor, nie overená identita hráča.
- [ ] Reálne spojenie dvoch zariadení, NAT typy, Wi-Fi ↔ mobilné dáta, TURN relay a výpadky sa otestujú až po dokončení hry.
- [ ] P2P hostiteľ je iba dočasná autorita pre ďalšie herné udalosti; anti-cheat a bezpečnostné hranice musia byť vyhodnotené pred vydaním.
- Stav: protokol v6, transport, lobby, pozvánky, obnova spojenia, hráčske/entity snapshoty a základná synchronizácia pickupov/úloh implementované; fyzické Android testy odložené až po dokončení hry.

### Blok 38 — serverless pozývací kód
- [x] Hostiteľ vytvára pozvánku lokálne; obsahuje PeerJS ID hostiteľa, ID relácie, náhodný 256-bitový bearer token a expiráciu.
- [x] Pozvánka sa bezpečne zakóduje do prenositeľného textu a validuje sa pred vytvorením PeerJS spojenia.
- [x] Starý Node.js invite backend a HTTP klient boli odstránené; vlastný herný ani pozývací server sa nevyžaduje.
- [x] Hranice sú zdokumentované: token je zdieľané bearer tajomstvo, nie identita hráča; PeerJS Cloud poskytuje signalizáciu.
- Stav: implementované a automaticky otestované. Bezplatná dostupnosť PeerJS Cloud nie je zárukou služby navždy.

### Blok 39 — priame pripojenie druhého hráča
- [x] Hosť dekóduje pozvánku a pripája sa priamo na PeerJS ID hostiteľa; token a ID relácie odošle v PeerJS metadata.
- [x] Hostiteľ overí control channel, session ID a tajný token a obsadí jediný hosťovský slot.
- [x] Opätovné spojenie povoľuje iba pôvodný PeerJS identifikátor v rámci grace period.
- [x] Lobby prijíma a kopíruje celý pozývací reťazec; PeerJS sa pripája bez HTTP invite API.
- Stav: implementované a automaticky otestované; fyzické Android testy sú odložené až po dokončení hry.

### Blok 40 — odpojenie a opätovné pripojenie
- [x] Rozlíšiť krátky výpadok dátového kanála (stav disconnected), degradované spojenie a terminálne ukončenie relácie (closed).
- [x] PeerJS signalizáciu obnovovať cez peer.reconnect() po udalosti disconnected; existujúce P2P kanály sa tým automaticky nezatvárajú.
- [x] Po návrate aplikácie do popredia (visibilitychange) okamžite obnoviť pokus o spojenie.
- [x] Neotvorený dátový kanál ukončiť po 20 sekundách; zánik PeerJS peeru ukončí neobnoviteľnú reláciu.
- [x] Po strate kanála zachovať reláciu počas 30-sekundového grace period; hosť skúša nové spojenie každé 2 sekundy a hostiteľ prijme iba pôvodný PeerJS identifikátor.
- [x] Každý nový dátový kanál dostane novú lokálnu generáciu, sekvencie sa resetujú a oneskorené správy zo starého kanála sa ignorujú.
- [x] Po vypršaní grace period sa relácia ukončí; zánik/obnovenie stránky hostiteľa stále znamená koniec relácie, pretože neexistuje centrálne úložisko.
- [x] Automatické testy pokrývajú nový handshake po výpadku, reset sekvencií, odmietnutie oneskorených správ a opätovné prijatie pôvodného hosťa.
- [ ] Manuálne otestovať reálny výpadok Wi-Fi/mobilných dát, expiráciu 30-sekundového okna a opätovné pripojenie na dvoch Android zariadeniach po dokončení celej hry.
- Stav: implementované a automaticky otestované; manuálny Android test je zámerne odložený až po dokončení hry.

### Blok 41 — synchronizácia postáv
- [x] Protokol v6 a validácia hráčskych snímok: pozícia, yaw/pitch, rýchlosť a stavy pohybu.
- [x] Odosielanie lokálneho stavu v 10 Hz, nezávisle od renderovacej frekvencie.
- [x] Buffer vzdialeného hráča, interpolácia, krátka obmedzená extrapolácia a vypršanie zastaraného stavu.
- [x] Dočasná ľahká 3D silueta vzdialeného hráča; finálny rig a animácie sa doplnia v bloku 53.
- [ ] Synchronizovať finálne animácie, interakcie a herné udalosti; nadväzuje na bloky 42–44 a 53.
- Stav: základný prenos a prezentácia implementované; 18 automatických testov prešlo. Reálny Android test odložený až po dokončení hry.


### Blok 42 — spoločný svet a úlohy
- [x] Protokol v6 pridáva validované world_command, world_event, world_snapshot, entity_snapshot a player_damage správy.
- [x] `src/network/coop-world-state.js` zavádza hostiteľskú autoritu, monotónne revízie, deduplikáciu príkazov, idempotentné udalosti a obnovu hosťa zo snapshotu.
- [x] Model stavu pokrýva vyzdvihnuté predmety, stavy dverí, postup hlavnej/vedľajšej úlohy a stav entity.
- [x] Lobby posiela po spojení úvodný snapshot; hostiteľ spracúva požiadavky hosťa a vysiela potvrdené udalosti.
- [x] Zbieranie zápisníka, batérií a lekárničiek a postup úloh používajú spoločný hostiteľský stav; získané predmety zostávajú v osobnom inventári hráča, ktorý ich vyzdvihol.
- [x] Samostatný PeerJS realtime kanál s neusporiadaným doručovaním oddeľuje snímky postáv/entity od spoľahlivých udalostí sveta.
- [x] Hostiteľ ako jediný simuluje AI entity; hosť interpoluje jej transformáciu a prezentáciu z validovaných snapshotov.
- [x] `src/network/coop-target-selection.js` vyberá medzi aktívnymi hráčmi podľa vzdialenosti a priechodnej viditeľnosti; hysterézia obmedzuje rýchle prepínanie cieľa.
- [x] Hostiteľ aplikuje poškodenie vzdialenému hráčovi a odosiela validovanú, deduplikovanú `player_damage` udalosť cez spoľahlivý kanál; hosť aktualizuje vlastný health systém iba z hostiteľskej udalosti.
- [x] Zmeny AI stavov sa zapisujú do spoločnej revízie sveta a posielajú ako potvrdené udalosti.
- [ ] Doplniť synchronizáciu dverí a ďalších príbehových udalostí.
- [x] Integračné testy sieťovej cesty pre poškodenie oboch hráčov, vyradenie, požiadavku na oživenie, úspešné obnovenie a zrušenie oživovania; CI prechádza. Fyzické Android testy až po dokončení hry.
- Stav: základný event/revision systém, pickupy/úlohy a hostiteľská synchronizácia entity implementované; automatické testy vrátane co-op revive flow prechádzajú. Reálny Android test zostáva odložený až po dokončení hry. P2P hostiteľ je dôveryhodný klient, nie bezpečný server; proti podvádzaniu neposkytuje serverovú ochranu.

### Blok 43 — pomoc a oživovanie
- [x] Základný doménový model: stav downed/dead, čas na záchranu, časované oživenie, zrušenie a validované obnovenie stavu.
- [x] Napojenie na autoritatívne poškodenie hostiteľa, validované sieťové správy, mobilnú interakciu a kontextové UI; pohyb a vzdialenosť prerušujú oživovanie.
- [x] Bezpečná obnova autoritatívneho revive snapshotu pri reconnecte; prebiehajúce oživovanie čaká na nové pozičné údaje a následne opäť kontroluje vzdialenosť a pohyb.
- [x] Automatické integračné testy pre poškodenie, downed/dead, začatie, prerušenie, dokončenie a reconnect vrátane oneskorených pozičných údajov; CI úspešné.
- [ ] Otestovať celý tok na dvoch zariadeniach; fyzické Android testy zostávajú odložené až po dokončení hry.
- [x] Automaticky spracovať súčasné vyradenie oboch hráčov a prechod do stavu dead po vypršaní času na záchranu.
- Individuálny stav postáv pri zachovaní spoločného postupu sveta.

### Blok 44 — kooperatívne hádanky
- [x] Návrh prvého mechanizmu: dve samostatné tlakové dosky, ktoré musia hráči aktivovať súčasne a podržať 1,5 sekundy.
- [x] Hostiteľský stavový model s kontrolou vzdialenosti, ochranou proti duplicitným príkazom, resetom pri opustení dosky a odpojení hráča.
- [x] Validované sieťové správy pre požiadavky a autoritatívny stav hádanky; doménové a protokolové testy.
- [x] Napojenie dvoch viditeľných tlakových dosiek na kontextovú interakciu; každý hráč aktivuje svoju dosku a hostiteľ kontroluje vzdialenosť aj opustenie dosky.
- [x] Vyriešenie hádanky otvorí fyzickú bránu a odstráni jej kolíznu prekážku.
- [x] Odomknutie brány sa zapíše ako door_state_changed do spoločného world state; hostiteľ aj hosť ho aplikujú z udalosti a obnoveného snapshotu.
- [x] Automatický test overuje otvorenie brány, prijatie udalosti hosťom a obnovenie stavu po reconnect snapshot-e.
- [ ] Spustiť kompletnú CI sadu a fyzické Android testy na dvoch zariadeniach po dokončení hry.

## Etapa 7 — rozšírenie sveta

### Blok 45 — les a odomykanie oblastí
- [x] Rozšíriť les o voliteľnú bočnú cestu k rozpoznateľnému kamennému orientačnému bodu.
- [x] Predĺžiť hlavnú lesnú cestu za kooperatívnu bránu a vytvoriť vzdialený červený signalizačný stožiar ako vizuálny cieľ.
- [x] Pridať spoločný stav `unlockedAreas` a autoritatívnu udalosť `area_unlocked` s ochranou proti duplicite a limitom počtu oblastí.
- [x] Odomknutie oblasti `deep-woods` sa aktivuje po otvorení kooperatívnej brány; hosť obnoví stav zo snapshotu.
- [x] Spoločný stav oblastí a dverí sa prenáša do lokálneho IndexedDB checkpointu a obnoví sa pri načítaní uloženia; staršie checkpointy bez tejto voliteľnej položky ostávajú kompatibilné.
- [x] Zvýšiť sieťový protokol na v7, aby starý klient neprijal nekompatibilný world snapshot.
- [x] Automatické testy pokrývajú validáciu udalosti, snapshotu, odomykanie a obnovu hosťa.
- [ ] Overiť priechodnosť trás, čitateľnosť orientačných bodov a výkon na fyzických Android zariadeniach.

### Blok 46 — opustená chata
- [x] Nahradiť nepriechodnú krabicovú kolíziu priechodnou konštrukciou s podlahou, obvodovými stenami a funkčným vstupom.
- [x] Vytvoriť prednú miestnosť a samostatný zadný sklad; skladové dvere vyžadujú fyzický mosadzný kľúč nájdený pri rádiu.
- [x] Pridať interaktívne vstupné a skladové dvere; stav sa synchronizuje cez autoritatívne `door_state_changed` udalosti a ukladá do checkpointu. Hostiteľ odmieta otvorenie skladu bez zdieľaného stavu získaného kľúča.
- [x] Doplniť stôl, rádio, police, svetelný zdroj a príbehovú poznámku s vlastným čítacím záznamom.
- [x] Pridať voliteľnú batériu a lekárničku do skladu cez existujúci inventár, interakcie, spoločné pickupy a ukladanie.
- [x] Pridať `src/campaign/cabin-state.js` s validáciou, snapshotom a obnovou stavu dverí a prečítanej poznámky.
- [x] Automatické testy stavu chaty a kontroly syntaxe.
- [ ] Overiť priechodnosť oboch dverí, kolízie nábytku, osvetlenie a výkon na fyzických Android zariadeniach.

### Blok 47 — jaskyňa
- [x] Vytvoriť priechodnú bočnú jaskyňu s chodbou, komorou, nízkopolygónovými stenami, stropom, stalaktitmi a kolíziami.
- [x] Pridať ťažobný záznam, ktorý odhalí pravidlo zelenej minerálnej zóny a odomkne ovládacie koleso.
- [x] Pridať kamennú bránu s fyzickou kolíziou a interakčným mechanizmom; otvorenie je podmienené prečítaním záznamu.
- [x] Pridať minerálny vzorok v komore ako voliteľný objav.
- [x] Zelená minerálna zóna zrýchľuje vybíjanie baterky; upozornenie je zakomponované do nájdeného záznamu.
- [x] Pridať jaskynnú zvukovú atmosféru a odlišné kroky bez pridávania ďalších dynamických svetiel.
- [x] Synchronizovať bránu a objavy v CO-OP; zahrnúť stav do checkpointu.
- [x] Opraviť čítanie a obnovu stavu chaty v checkpointoch (story.cabin) a doplniť testy jaskynného postupu.
- [ ] Overiť navigáciu, zvuk, kolízie, plynovú zónu a výkon na fyzických Android zariadeniach.

### Blok 48 — bunker a laboratórium
- [x] Prepojiť východ z jaskynnej komory s priechodným podzemným bunkrom bez načítavacej obrazovky.
- [x] Vytvoriť bunker, kancelársku časť a samostatné laboratórium s priestorovým blokoutom, stropom, stenami a fyzickými kolíziami.
- [x] Pridať prístupovú kartu a bezpečnostnú bránu laboratória; brána sa nedá otvoriť bez karty.
- [x] Pridať záznam o evakuácii bunkra a výskumnú správu projektu LUMEN.
- [x] Pridať prázdne výskumné komory a núdzový rozvádzač; napájanie sa obnoví až po prečítaní správy.
- [x] Obnovenie energie mení stav signalizácie a pridáva hlbší elektrický tón zariadenia.
- [x] Zdieľať prístupovú kartu, dokumenty, laboratórnu bránu a stav napájania v CO-OP; hostiteľ overuje podmienky odomknutia.
- [x] Ukladať a obnovovať celý postup bunkra a laboratória v checkpointoch.
- [x] Pridať testy podmienok prístupovej karty, čítania správy, napájania a obnovy stavu.
- [x] GitHub Actions: kontrola syntaxe a 83/83 automatických testov úspešných.
- [ ] Overiť priechodnosť, kolízie, čitateľnosť interakcií a výkon na fyzických Android zariadeniach.

## Etapa 8 — príbeh a obsah

### Blok 49 — hlavná príbehová línia
- [x] Prepojiť les, chatu, jaskyňu, bunker a laboratórium jednou postupnou príbehovou líniou.
- [x] Pridať usporiadané príbehové míľniky a kontextové ciele, ktoré sa odhaľujú podľa nájdených dôkazov.
- [x] Zachovať úvodnú úlohu a existujúci systém prenasledovania; príbehová línia nadväzuje naň bez prepisovania starých stavov.
- [x] Zdieľať príbehové míľniky cez autoritatívne odomykanie oblastí v CO-OP a ukladať ich do checkpointov.
- [x] Doplniť posledný terminálový záznam projektu LUMEN, dostupný až po obnovení napájania.
- [x] Pridať zámerne neúplné odhalenie: entita napodobňuje hlasy a pozná prítomnosť dvoch operátorov.
- [x] Migrovať staršie checkpointy podľa už nájdených záznamov a stavu laboratória.
- [x] Pridať automatické testy poradia kapitol a príbehových cieľov; GitHub Actions: syntax kontrola a 86/86 testov úspešných.
- [ ] Overiť priebeh celej línie a čitateľnosť cieľov na fyzických Android zariadeniach.

### Blok 50 — dokumenty a vedľajšie úlohy
- [x] Vytvoriť dátovo riadený základ archívu dôkazov s deduplikáciou objavov a validáciou identifikátorov.
- [x] Pridať stav voliteľných cieľov s limitovaným progresom, dokončením a jednorazovým vyzdvihnutím odmeny.
- [x] Pridať obnovu a validáciu snapshotu vrátane ochrany pred neplatnými dôkazmi, nemožným progresom a sfalšovanou odmenou.
- [x] Napojiť zápisník, záznam chaty, jaskyne, bunkra, laboratórnu správu a LUMEN prenos na archív.
- [x] Zdieľať objavy cez existujúce autoritatívne CO-OP pickup udalosti a obnovovať archív z hostiteľského snapshotu.
- [x] Ukladať archív do checkpointu; staršie uloženia migrovať podľa už objavených dokumentov.
- [x] Voliteľný cieľ „Archivár“: nájsť všetkých 6 dôkazov; odmena je jedna náhradná batéria do inventára každého hráča.
- [x] Pridať testy deduplikácie, progresu, jednorazovej odmeny, obnovy, resetu a validácie snapshotu.
- [x] Pridať fyzický kazetový záznamník na okraj prvej lesnej stopy s kontextovým dotykovým ovládaním.
- [x] Prehrať pri otvorení krátky procedurálny rádiový šum a nosný tón; dialóg je dostupný aj textovo.
- [x] Zdieľať objav nahrávky cez existujúcu CO-OP pickup udalosť a obnovovať jej stav zo snapshotu/checkpointu.
- [x] Zachovať pôvodný cieľ Archivár 6/6, aby staršie dokončené checkpointy zostali kompatibilné.
- [x] GitHub Actions: kontrola syntaxe a automatické testy úspešné (run 52627746855, #225).
- [x] Pridať prehľadný archív do pauzového menu: objavené dôkazy majú názov, lokalitu a stručný opis; neobjavené zostávajú bez príbehových spoilerov.
- [x] Zobraziť samostatne počet zaznamenaných dôkazov a progres voliteľného cieľa Archivár.
- [x] Archív je dostupný z pauzy, takže nepridáva stále tlačidlo do mobilného HUD; podporuje bezpečné oblasti a rolovanie na nízkej výške.
- [x] Opraviť zastaraný text lobby, ktorý nesprávne tvrdil, že sa svet a postavy nesynchronizujú.
- [ ] Pridať ďalšie fyzické stopy/nahrávky a overiť čitateľnosť, ovládanie, odmenu v CO-OP a výkon na fyzickom Androide.
- [x] GitHub Actions: syntaxe JavaScriptu a existujúca automatická testovacia sada úspešné (run 52628482665, #230).
- Stav: prvá fyzická nahrávka a archív dôkazov implementované a automaticky otestované; ďalší obsah a Android testy čakajú.

### Blok 51 — progres kampane
- [x] Pridať návratovú udalosť pri signálnej veži po obnove a prečítaní posledného LUMEN prenosu.
- [x] Odomknutie návratovej udalosti je hostiteľom overené v CO-OP a uložené v spoločnom stave kampane.
- [x] Po aktivácii sa fyzicky zmení farba majáka aj prijímača; ďalší cieľ kampane sa aktualizuje.
- [x] Obnova checkpointu a prijatie hostiteľského snapshotu obnovujú rovnaký vizuálny stav prijímača.
- [x] Opraviť tvorbu CO-OP snapshotu tak, aby LUMEN prenos kontroloval skutočný zoznam odomknutých míľnikov.
- [x] Testovať poradie nového míľnika a návratového cieľa.
- [x] Pridať druhú návratovú udalosť: po kontrole prijímača pri veži sa v chatke odomkne interakcia so starým rádiom.
- [x] Aktivácia rádia mení fyzický indikátor prijímača a vytvorí ďalší hostiteľom overený míľnik kampane.
- [x] Obnova checkpointu aj CO-OP snapshotu obnovuje stav rádia; poradie míľnikov pokrývajú testy.
- [ ] Doplniť ďalšie návratové udalosti, dôsledky rozhodnutí a otestovať reálne opätovné pripojenie dvoch Android zariadení.
- Stav: dve prepojené návratové udalosti sú implementované; fyzické sieťové testy a ďalšie dôsledky čakajú.

### Blok 52 — udalosti a konce
- [x] Pridať prvé spoločné rozhodnutie pri rádiu: odpovedať alebo zostať ticho.
- [x] V CO-OP zbierať nezávislú voľbu každého hráča; výsledok sa uzavrie až po oboch hlasoch.
- [x] Rozlíšiť zhodu aj nezhodu hlasov, odmietnuť duplicitný alebo cudzí hlas a uložiť výsledok do zdieľaného sveta.
- [x] Zobraziť kontextové rozhodnutie cez dotykovo prístupné tlačidlá bez trvalého HUD prvku.
- [x] Obnoviť vizuálny stav rádia z checkpointu aj CO-OP snapshotu.
- [x] Odpoveď pri rádiu zvyšuje neskorší tlak entity počas prenasledovania; ticho ho znižuje a nezhoda vytvára mierny medzistupeň.
- [x] Dôsledok sa odvodzuje z jedného uloženého výsledku, takže po načítaní checkpointu alebo CO-OP snapshotu nevznikajú odlišné lokálne verzie.
- [x] Pridať ľahký AI Director pre tempo prenasledovania: napätie rastie pri blízkej hrozbe a klesá po vzdialení entity.
- [x] Director mení iba rýchlostný multiplikátor v bezpečných hraniciach; entite neposkytuje polohu hráča, nemení zmyslové vnímanie a nepoužíva teleport.
- [x] Stav Directoru je prechodný a resetuje sa pri obnove checkpointu; CO-OP pohyb zostáva autoritatívny na hostiteľovi.
- [x] Po strate priameho kontaktu entita najprv preverí poslednú známu pozíciu a potom vykoná krátke bočné prehľadanie okolia.
- [x] Vyhľadávanie používa iba uloženú vizuálnu alebo zvukovú stopu, postupne sa ukončí a nikdy nečíta aktuálnu polohu skrytého hráča.
- [x] Rozlíšiť reakciu entity na bežné kroky, šprint, skok/dopad, priamy vizuálny kontakt a zásah kužeľom baterky; reakcia mení mieru ostražitosti a rýchlosť priblíženia.
- [ ] Rozšíriť dôsledky rozhodnutia do ďalších stretnutí, udalostí a koncov.
- Stav: prvé rozhodnutie ovplyvňuje tlak entity a Director riadi tempo prenasledovania bez obchádzania AI vnímania; reálne testovanie na dvoch Android zariadeniach zostáva otvorené.

## Etapa 9 — grafika, zvuk a UX

#### Doplnok AI — psychologické správanie entity
- [x] Pridať časovo riadené pozorovanie: pri dlhšom priamom pohľade sa entita zastaví namiesto neprirodzeného približovania.
- [x] Po strate priameho pohľadu môže krátko zrýchliť presun k poslednej známej stope; pri strate kontaktu nepoužíva aktuálnu polohu skrytého hráča.
- [x] Správanie je oddelené do čistého modulu, má ohraničené časovače a resetuje sa pri obnove checkpointu.
- [x] Zachovať existujúci jednorazový klamlivý ústup; nový systém nepridáva teleportovanie ani nové priame zásahy do AI vnímania.
- [ ] Overiť načasovanie, čitateľnosť animácie a férovosť pri hraní na Androide aj v CO-OP.
- Stav: implementované; automatické testy a runtime/Android overenie čakajú.

#### Doplnok atmosféry — zvukové klamy lesa
- [x] Pridať zriedkavé vzdialené prasknutie, šuchot a drevené zavŕzganie s jemným stereo posunom.
- [x] Spúšťať ich iba počas aktívneho prieskumu lesa, mimo jaskyne, zariadenia a fázy prenasledovania.
- [x] Zvukové klamy sú čisto prezentačné: nevytvárajú AI hlukový podnet a neprezrádzajú polohu entity.
- [ ] Doladiť hlasitosť, stereo čitateľnosť a frekvenciu na Android zariadeniach.
- Stav: implementované; automatické testy a audio runtime overenie čakajú.

#### Doplnok entity — krátke periférne zjavenia
- [x] Entita sa môže na krátky okamih ukázať na okraji periférneho videnia, iba v bezpečnej vzdialenosti a bez prekážky medzi ňou a hráčom.
- [x] Zjavenie má krátke trvanie a dlhý cooldown; pri priamom pohľade sa nespúšťa.
- [x] Nevykonáva teleport ani nemení pozíciu entity; využíva iba jej aktuálnu fyzickú polohu.
- [x] Správanie je oddelené do čistého modulu a pokryté automatickými testami.
- [ ] Overiť čitateľnosť, férovosť a výkon na fyzickom Androide aj v CO-OP.
- Stav: implementované; CI a runtime/Android test čakajú.

### Blok 53 — finálne modely a animácie
- [x] Začať produkčnú animačnú vrstvu entity: oddeliť hlavu, ramená a nohy do artikulovaných pivotov namiesto jedného statického primitívneho modelu.
- [x] Pridať procedurálny cyklus pomalého pohybu, jemné mikropohyby pri pozorovaní a čitateľnú prípravu útoku; animácia nemení AI rozhodnutia ani sieťovú autoritu.
- [x] Zjednotiť deterministickú prezentáciu entity pre hostiteľa aj hosťa a odstrániť kumulatívne otáčanie pri pozorovaní.
- [x] Pridať automatické testy pre pózy, symetriu pohybu, stabilitu pozorovania a viditeľnosť.
- [x] Pripraviť samostatný glTF/GLB loader wrapper a lifecycle-safe animation controller pre Blender exporty vrátane cross-fade, one-shot klipov a uvoľnenia zdrojov.
- [x] Pokryť načítanie modelu, registráciu klipov, prepínanie animácií, frame-delta limit a dispose automatickými testami.
- [x] Definovať Blender → GLB exportný kontrakt, štandardné názvy animácií, mobilné akceptačné kritériá a validáciu povinných klipov podľa typu assetu.
- [x] Prepojiť gameplay fázy entity (`watching`, `stalking`, `attacking`) s budúcimi GLB klipmi (`Idle`, `Walk`, `Attack`) cez animačný bridge; procedurálna animácia zostáva automatickým fallbackom.
- [ ] Nahradiť dočasnú procedurálnu siluetu finálnymi rigovanými modelmi postáv, rúk, predmetov, entity a prostredia.
- [ ] Doplniť LOD, optimalizované materiály, UV/textúry, finálne rigy a animácie; overiť pamäť a výkon na Android zariadeniach.
- Stav: procedurálna animačná vrstva, GLB/rig controller a gameplay-to-rig animačný bridge implementované a pokryté testami; finálne externé modely, ich integrácia, LOD a Android profilovanie zostávajú otvorené; repozitár zatiaľ neobsahuje produkčné GLB assety.

### Blok 54 — osvetlenie, počasie a efekty
- [x] Pridať samostatné mobilné a desktopové atmosférické profily s odlišnou hustotou hmly, intenzitou svetiel, počtom častíc a tieňmi.
- [x] Pridať deterministické, riedke pohyblivé častice hmly bez alokácií v hernom frame loope.
- [x] Na mobilnom profile vypnúť real-time tiene smerového mesačného svetla a znížiť počet častíc; baterka si ponecháva vlastné osvetlenie bez tieňov.
- [x] Pridať automatické testy profilov, deterministického generovania, wrap pohybu a validácie vstupov.
- [ ] Overiť vizuálnu čitateľnosť, frame pacing a spotrebu na fyzických Android zariadeniach; hodnoty upraviť až podľa meraní.
- Stav: prvá optimalizovaná atmosférická vrstva implementovaná; reálne Android profilovanie čaká.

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


### Block 49 — cover-aware entity search

- [x] Add an occluded waypoint selector around the last remembered sighting.
- [x] Keep the entity's search grounded in remembered coordinates; do not grant hidden player tracking.
- [x] Reuse existing terrain blocking and A* navigation, without teleporting the entity.
- [x] Add deterministic unit tests and include them in CI.


### Block 50 — sound-aware entity reactions

- [x] Preserve the strongest heard sound's loudness and source type in perception snapshots.
- [x] Feed the sound details into the existing stimulus response so louder events produce stronger awareness.
- [x] Add unit coverage for sound selection, one-frame event clearing, and reset behavior.


### Block 51 — co-op threat-aware targeting

- [x] Score eligible players by visibility, distance, and activity-based threat.
- [x] Apply target-switch hysteresis to the combined score to avoid rapid swaps.
- [x] Clamp threat inputs and cover the behavior with deterministic selector tests.
