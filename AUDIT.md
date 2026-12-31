# THE WOODS: UNKNOWN — technický a obsahový audit
> Historický audit. Novšie výsledky sú v [audite Údolia Smrčiny](docs/world-design/VALLEY-AUDIT.md).


**Dátum auditu:** 29. 12. 2026  
**Rozsah:** aktuálna vetva `main`, zdrojové súbory `index.html`, `src/main.js`, `src/audio/audio.js`, `src/ui/style.css` a `README.md`.
**Typ kontroly:** statická kontrola zdrojového kódu a dokumentácie. Hra nebola spustená v prehliadači ani na fyzickom Androide; výsledky preto nepotvrdzujú funkčnosť runtime.

## Zhrnutie

Repozitár obsahuje hrateľný základ lokálneho first-person prototypu: procedurálny les, pohyb, dotykové ovládanie, baterku, jednoduchú úlohu, zápisník, stopy, jednu skriptovanú entitu a sekvenciu prehry.

**Nie je to zatiaľ kompletná kooperatívna survival horror hra.** Aktuálny build je single-player vertikálny výrez jednej krátkej lesnej sekvencie. CO-OP, ďalšie lokality, systém prežitia a dlhodobý progres ešte chýbajú.

## Čo už existuje

- Three.js scéna a WebGL renderer; les s procedurálnou pôdou, stromami, skalami, trávou, popadanými kmeňmi, cestou a chatou.
- First-person kamera, pohyb, šprint, skok a jednoduché kolízie.
- Android orientácia na šírku, joystick, samostatné rozhliadanie, beh, skok, baterka a pauza.
- Procedurálny vietor, nočné pozadie, kroky, dopady a zvukové signály entity cez Web Audio API.
- Baterka s výdržou a tromi dobíjacími pickupmi.
- Jeden zápisník, jedna úloha, fyzické stopy a jedna skriptovaná entita.
- Základná obrazovka prehry a opätovného spustenia.
- Základné CSS pravidlá pre safe areas, focus a reduced motion.

## Zistenia a riziká

### P0 — blokuje cieľovú hru

1. **Online CO-OP nie je implementovaný.** V kóde sa nenašla sieťová vrstva PeerJS, WebRTC, server, lobby, vytvorenie relácie, pozvánkový kód ani synchronizácia hráčov. Aktuálna hra je lokálny single-player.
2. **Chýba druhý hráč a multiplayerová autorita.** Nie je výber/priradenie postáv, synchronizácia pozícií, animácií, interakcií, nepriateľa, objektívov ani stavu hry.
3. **Chýba kompletná herná slučka.** Po jedinej skriptovanej sekvencii hráč prehrá a môže iba reštartovať. Nie je viac úloh, postup medzi kapitolami, úspešné dokončenie ani pokračovanie kampane.
4. **Chýbajú plánované lokality.** V scéne je les a jedna chata. Jaskyňa, bunker, laboratórium a ďalšie odomykateľné miesta nie sú súčasťou aktuálneho buildu.

### P1 — zásadné herné systémy

5. **Prežitie je zatiaľ len baterka.** Chýba zdravie, zranenia, liečenie, stamina, hlad/žízeň (ak ich dizajn potvrdí), inventár, predmety a manažment zdrojov.
6. **Entita nie je plnohodnotná AI.** Je to jedna skriptovaná sekvencia s približovaním, skrytím a obchádzaním jednoduchých kolízií. Chýba robustná navigácia, stavový strom/utility rozhodovanie, vyhľadávanie, strata stopy, reakcia na zvuky naprieč mapou a férové vyvažovanie.
7. **Chýbajú interakčné systémy.** Zatiaľ je len zápisník a pickup batérie. Chýbajú dvere, kľúče, zamykanie, predmety, fyzikálne/kontextové interakcie, hádanky a kooperatívne úlohy.
8. **Chýba progres a ukladanie.** Nie sú uložené nastavenia, checkpointy, pozícia, úlohy, inventár ani postup. Reštart prehry načíta stránku od začiatku.
9. **Chýba herné menu a nastavenia.** Nie sú samostatné nastavenia citlivosti kamery, hlasitosti, grafiky, ovládania, jazyka ani prístupnosti.

### P1 — technické a mobilné riziká

10. **Runtime a Android testy neprebehli.** Treba overiť štart, fullscreen/orientáciu, multitouch, návrat z minimalizácie, prehrávanie zvuku, kolízie, reštart a stabilitu FPS na reálnych zariadeniach.
11. **Chýba automatizované testovanie a CI.** V koreňovom priečinku nie je `package.json`, test runner ani workflow na kontrolu syntaxe, lint, testy či build. CDN import map znamená závislosť od internetu a dostupnosti CDN.
12. **Výkon nie je profilovaný.** Renderer má zapnuté shadow maps a limit pixel ratio 1.6; skutočnú spotrebu GPU, draw calls, pamäť a teplotu telefónu treba zmerať. Procedurálne generovanie scény a audio bufferu treba otestovať na slabšom mobile.
13. **Správanie po prerušení aplikácie potrebuje kontrolu.** Pri skrytí stránky sa dotykové vstupy uvoľnia, ale dotyková hra sa explicitne neprepne do pauzy. Treba otestovať návrat z notifikácie, prepnutie aplikácie a uzamknutie displeja.
14. **Chýba odolná obsluha zlyhaní.** Pri chybe WebGL sa zobrazí hlásenie, ale následne sa chyba znovu vyhodí; treba overiť, či používateľ vždy dostane zrozumiteľnú obnoviteľnú obrazovku. Chýba aj diagnostický panel a zber chýb.

### P2 — obsah, UX a produkcia

15. **Chýbajú finálne assety a animácie.** Aktuálna scéna je prevažne procedurálna; nie sú finálne modely postáv, ruky hráča, animácie, zvukové assety ani vizuálna identita entity.
16. **Chýba širší audio dizajn.** Súčasné zvuky sú syntetické prototypové signály. Chýba priestorový zvuk, smerovanie podľa polohy, mix, dynamika, titulky zvukových udalostí a ovládanie jednotlivých kanálov.
17. **Chýba prístupnosť a lokalizácia v hre.** Základné ARIA prvky existujú, ale treba doplniť ovládanie a focus pre všetky overlaye, titulky, škálovanie UI, kontrast, remapovanie ovládania a jazykové reťazce.
18. **Chýba produkčné nasadenie.** Nie je definovaný hosting, HTTPS, verzovanie releasov, crash reporting, analytika, kompatibilitná matica ani plán aktualizácií.

## Odporúčané poradie ďalšej práce

| Poradie | Etapa | Výsledok |
|---|---|---|
| 1 | Runtime QA na Androide | Overený štart, multitouch, zvuk, kolízie, výkon a opravené chyby |
| 2 | Stabilizácia základov | Správna pauza pri background/foreground, diagnostika, testy a bezpečné chybové stavy |
| 3 | Herná slučka | Viac úloh, cieľ, úspešné dokončenie, checkpointy a pokračovanie |
| 4 | Prežitie a inventár | Zdravie, stamina, predmety, zdroje a interakcie podľa finálneho dizajnu |
| 5 | Entita 2.0 | Robustnejšia AI, navigácia, pátranie, zvuková detekcia a vyváženie |
| 6 | CO-OP základ | Lobby, relácia, pozývací kód, pripojenie druhého hráča a synchronizácia |
| 7 | Kooperatívne systémy | Spoločné úlohy, oživovanie, zdieľané udalosti a oddelený hráčsky progres |
| 8 | Ďalšie lokality a obsah | Chata, jaskyňa, bunker, laboratórium a prepojenie oblastí |
| 9 | Produkčná kvalita | Finálne assety, zvuk, nastavenia, optimalizácia, lokalizácia a vydanie |

## Minimálne akceptačné testy pred ďalšou obsahovou etapou

- Hra sa načíta na podporovanom Androide bez konzolovej chyby.
- Hráč sa vie pohybovať joystickom a zároveň rozhliadať druhým prstom.
- Beh, skok, baterka a pauza fungujú pri súčasnom dotyku a nezostanú zaseknuté.
- Po minimalizovaní/uzamknutí telefónu sa hra bezpečne pozastaví a po návrate sa obnoví podľa očakávania.
- Zápisník, stopy, entity, prehra a reštart sa dajú dokončiť opakovane.
- Výkon sa zmeria na konkrétnych zariadeniach; cieľové FPS a minimálne zariadenia sa musia stanoviť.
- Desktopové a mobilné prehliadače sa testujú oddelene.

## Záver

**Aktuálny stav: prototyp základnej lesnej sekvencie — nie alfa verzia kompletnej hry.** Najväčšia medzera nie je ďalšia grafika, ale chýbajúca herná slučka, survival systémy, obsah a najmä online kooperácia. Najbližší krok má byť reálne testovanie na Androide a oprava základov; až potom je bezpečné rozširovať hru a stavať multiplayer.


## Následná oprava po audite — blok 21

- Aktívna hra sa teraz pri skrytí stránky, strate fokusu alebo udalosti `pagehide` pozastaví.
- Návrat do hry vyžaduje vedomé stlačenie tlačidla pokračovania; automatické pokračovanie je zakázané.
- Zmena bola staticky overená v 8 kontrolách. Fyzické Android testovanie stále čaká.
