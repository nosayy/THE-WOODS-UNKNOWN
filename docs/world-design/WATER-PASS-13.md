# WATER PASS 13 — voda, mosty a rybárska osada

## Prieskum a mobilný technický smer
- [Naughty Dog: Rendering Rapids in Uncharted 4 (SIGGRAPH)](https://advances.realtimerendering.com/s2016/) rozkladá pohyb vody na lacnejšie komponenty a využíva údaje o toku. Pre webový horor sme zvolili vlastnú jednoduchú mapu smeru toku podľa existujúcej riečnej trasy; jazerá majú len jemné vlnky. Bez simulácie kvapalín.
- [Epic: Water Body Actors](https://dev.epicgames.com/documentation/en-us/unreal-engine/water-body-actors-in-unreal-engine) spája terén, vodné plochy a povrchy. U nás sa rovnaká mriežka výšok použije na výber dlaždíc, hĺbku a farbu brehu; voda už nie je jeden obrovský obdĺžnik pod celou mapou.
- [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [Optimize Lots of Objects](https://threejs.org/manual/pages/optimize-lots-of-objects.html) a [Render Targets](https://threejs.org/manual/pages/rendertargets.html): normálová mapa, zdieľané materiály, dávky objektov a obmedzenie dodatočných vykreslení. Priamo v `three@0.182.0/examples/jsm/objects/Water.js` je potvrdený druhý render scény z odrazovej kamery. Na mobile ho nepoužívame: jediný PBR shader, jedna mapa hĺbky/smeru a jeden normálový atlas. Odlesk je aproximácia, nie zrkadlo skutočnej scény.
- [Frictional: The Struggle Between Light and Dark](https://frictionalgames.com/2009-11-the-struggle-between-light-and-dark/) zdôrazňuje čitateľnosť aj v tmavom exteriéri; [SOMA – Behind the Sound](https://frictionalgames.com/2015-09-soma-behind-the-sound/) opisuje zvuk prepojený s priestorom. Voda je tlmená, odlesky pomáhajú rozlíšiť breh a tichý šum sa plynulo zosilní pri vode. Nemá prekryť varovanie entity.
- Ďalšie bloky: pred každou väčšou úpravou kontrolovať relevantné primárne návody Three.js a skúsenosti skutočných tvorcov hier; Android je hlavná platforma, nie následná úprava desktopu.

## Implementované
- Na oboch mostoch bola opravená nesprávna orientácia dosiek a dlhých zábradlí vzhľadom na fyzickú trasu (správna znamienková rotácia Three.js okolo Y). Pridané pozdĺžne nosníky, pilóty, priečna výstuha, nájazd a malé svetelné označenie. Šírka a dĺžka existujúceho prechodu ostali rovnaké.
- V rybárskej osade bola pôvodná dekoratívna plošina nahradená 16 m dlhým funkčným mólom, vedie zo suchej cesty nad východné jazero. Fyzika a podlaha sú spoločné s viditeľnou geometriou. Hlboká voda zostáva nepriechodná, nepridáva sa plávanie ani nový cieľ kampane. Z príchodu odstránené iba prekážajúce generované stromy/kamene; poradie náhodného generátora ostalo stabilné.
- Prirodzene zafarbené brehy, trsité ostrice namiesto kužeľov, mokré kamene a naplavené drevo. Rieka a jazero majú odlišný pohyb, svetelné vlnky, tlmený odlesk a plytký pás pri brehu. Vykresľujú sa iba dlaždice pokrývajúce podvodný terén. Šum vody závislý od polohy používa pôvodné zvukové spracovanie, hlasitosť klesá do nuly vo vzdialenosti 18 m a v interiéri.
- Mobilný DEBUG → VIZUÁL PROSTREDIA: „Západný most → Jaskyňa tieňov“, „Južný most → Banská jaskyňa“, „Rybárska osada → mólo“. Priamy nástup na príslušnú trasu; v režime debug sa checkpoint neukladá.

## Overenie
- 269 Node testov prešlo, 6 nových: orientácia mostov, pokrytie každého podvodného bodu mriežky, hĺbka a breh, kolízia móla, útlm zvuku, smer rieky verzus pokojné jazero.
- Chromium: skutočná chôdza cez južný most a po móle (85 m samostatnej skúšky vrátane nájazdu, okrajovej kolízie a návratu), západný most v úplnej kampani. 1 126 m, 26 interakcií, 8 dokladov, 4 atmosférické udalosti, oba konce. 146 727 priechodných buniek. Zásoby a obnovy checkpointov prešli.
- 31 reálnych scén v mobilnom WebGL profile (640 × 360), maximum 57 134 trojuholníkov a 125 vykresľovacích volaní. Päť nových vodných záberov 19 392 – 23 650 trojuholníkov, 24 – 32 volaní. Plynulé zosilnenie aj odchod zvuku preverene v skutočnom AudioContext; tri mobilné DEBUG tlačidlá prešli. Nie je to potvrdené FPS na fyzickom telefóne.

- CO-OP cez lokálne relé: dva klienty, pohyb, zdieľané interakcie, hádanky, útok, oživenie a obnovenie spojenia prešli. Dva fyzické Androidy cez verejný internet ostávajú neoverené.

Ďalší blok: model a animácie entity, náklady rigovaných GLB a prirodzená reakcia pri prenasledovaní. Najprv overiť aktuálne importované animácie, GLTFLoader/AnimationMixer z dokumentácie Three.js, animácie a AI na mobile.
