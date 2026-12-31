# THE WOODS: UNKNOWN

Android-first psychologický first-person survival horor z Údolia Smrčiny, hrateľný samostatne alebo v online CO-OP pre dvoch hráčov. Aktuálna hrateľná kapitola zahŕňa opustený tábor, les, Podhorie, jaskyne, bunker a LUMEN, strážnu vežu, vyšetrovanie a záverečné rozhodnutie.

## Hra a diagnostika

- [Hra](https://nosayy.github.io/THE-WOODS-UNKNOWN/)
- [DEBUG mechaník](https://nosayy.github.io/THE-WOODS-UNKNOWN/?debug=entity)
- [Diagnostika výkonu](https://nosayy.github.io/THE-WOODS-UNKNOWN/?debug=perf)
- [Predátor a 14 animácií](https://nosayy.github.io/THE-WOODS-UNKNOWN/predator-viewer.html)
- [Samostatná testovacia hra predátora](https://nosayy.github.io/THE-WOODS-UNKNOWN/predator-test.html?debug=entity) — nepoužíva uloženie hlavnej hry.

## Stav implementácie

**Horror Update 19.1 (testovacia verzia prvej hry)** zachováva schválené filmové 3D menu 18.3, pridáva reálnu obnovu WebGL, nastaviteľné ovládanie, SK/EN rozhranie a príbeh, tri obtiažnosti a seedované varianty. Zjednodušenie HUD a predátora, odstránenie spoilerov a oprava CO-OP modálov: [audit 19.1](docs/HORROR-RESTRAINT-AUDIT.md). Stav základných testov: [release 19 handoff](docs/RELEASE-19-STATUS.md). Nadväzuje na [update 18 a jeho integračné overenie](docs/2027-HORROR-UPGRADE.md). Predátor fyzicky hliadkuje od začiatku aj pri preskočení úvodného zápisníka a stôp; úvodné dôkazy sa automaticky nedopĺňajú.

- **Svet:** 18 vizuálne prepracovaných lokalít, funkčné interiéry, zadný únik z dielne, skrýše, pivnica a povala, fyzické dvere a hádanky.
- **Survival:** zdravie, výdrž, baterka a náhradné zásoby, osobný inventár, liečenie, skrčenie, kamene a odlákanie predátora.
- **Predátor:** originálny 51-kostrový GLB, 14 animačných klipov, zrak, sluch, posledná známa pozícia, teritórium, fyzické prenasledovanie, útoky a zotavenie. Starší GLB je záloha pri zlyhaní načítania; procedurálny fallback ostáva poslednou možnosťou.
- **Príbeh a atmosféra:** hlavná kampaň, štyri pôvodné voliteľné dôkazy, tri fyzické terénne stanovištia a voliteľné párové potvrdenia, rozhodnutie s odlíšiteľným následkom, lokálne zvukové udalosti, odlišná akustika interiérov a dynamické počasie.
- **CO-OP:** časovo obmedzené pozvánky, hostiteľská autorita spoločného sveta, synchronizácia hráčov/entity, osobný inventár, oživovanie, odovzdávanie zásob, šesť taktických správ a voliteľný dvojitý LUMEN mechanizmus. PeerJS Cloud slúži na signalizáciu, herné dáta idú cez WebRTC. Protokol v8 synchronizuje obtiažnosť a seed hostiteľa; obe zariadenia musia mať rovnakú verziu. Nový kandidát používa bezpečne konfigurovateľný relay endpoint a priamu STUN zálohu; [skutočný TURN endpoint a release brána](docs/COOP-RELEASE-RELAY.md) zatiaľ vyžaduje overenie. Toto nie je samostatný herný server ani persistujúci svet bez hostiteľa.
- **Postavy a zvuk:** pôvodný skinned výskumník s 17 kosťami a 9 klipmi, vizuál baterky v ruke, 3 originálne slovenské rádiové nahrávky s anglickým prepisom, nezávislé nastavenia mixu.
- **Uloženia:** IndexedDB, schema v1, atómový pár svet + hráč, kontrolný súčet a záložný pár. Hlavná a testovacia hra majú rozdielne databázy a zdieľajú implementáciu ukladania. DEBUG ?debug=entity používa RAM save izolovaný od produkcie.

Reálne internetové spojenie CO-OP medzi dvoma Android telefónmi a dlhodobé FPS na fyzickom POCO zostávajú samostatnou validáciou. Úspešná emulácia Chromium a lokálny relay nie sú náhradou merania fyzického zariadenia ani NAT/TURN testu.

## Spustenie bez buildu

Projekt používa čisté HTML, CSS a JavaScript ES moduly. V koreňovom priečinku spusti:

```bash
python -m http.server 8000
```

Otvor `http://localhost:8000/`. Nespúšťaj stránku priamo cez `file://`. Three.js 0.182.0 a jeho addony sa načítavajú z CDN; PeerJS 1.5.5 je potrebný pri otvorení CO-OP lobby. GitHub Pages môže hostiť repozitár priamo, bez `npm install` a bez produkčného buildu.

### Ovládanie

- Android: hra na šírku, **NOVÁ HRA** alebo pokračovanie z checkpointu, ľavý joystick a ťahanie pravej strany pre kameru. Dotykové tlačidlá ovládajú beh, skrčenie, skok, baterku, kamene, inventár, interakciu a pauzu. CO-OP má samostatnú taktickú vysielačku.
- Mobilné ovládanie: meniteľné rozmery, umiestnenie, priehľadnosť, ľavá/pravá ruka, držanie/ťuknutie, reset; podporovaný štandardný gamepad s nastaviteľnou deadzone.
- Desktop: `WASD` a myš, `Shift` beh, `Space` skok, `C` skrčenie, `G` kameň, `F` baterka, `E` interakcia, `R` vysielačka (CO-OP), `Esc` pauza. Nastavenia kamery a grafiky sú dostupné v hre.

## Vývoj a testy

Node.js 22+ používa iba testovací workflow. Žiadny Node.js server nie je potrebný pre samotnú statickú hru.

```bash
find src -name '*.js' -print0 | xargs -0 -n1 node --check
node --test $(find src -name '*.test.js')
```

Skriptové regresie v `tools/` používajú Playwright, lokálnu kópiu Three.js a Chromium. Napríklad:

```bash
python tools/check-main-menu.py THREE CHROMIUM
python tools/check-valley.py THREE CHROMIUM --mobile
python tools/check-open-exploration.py THREE CHROMIUM
python tools/check-workshop.py THREE CHROMIUM
python tools/check-coop-browser.py THREE CHROMIUM . --relay --opening-only
python tools/check-upgrade-save.py THREE CHROMIUM BASE_CHECKOUT
python tools/check-save-recovery.py CHROMIUM
```

`THREE`, `CHROMIUM` a `BASE_CHECKOUT` sú cesty k testovacím závislostiam/predchádzajúcemu checkoutu. CO-OP relay slúži výhradne lokálnemu testu. Všetky browser testy ukladania používajú izolované testovacie dáta, nie používateľské checkpointy.

## Dokumentácia

- [Pracovný stav 19.0, regresie a zostávajúce release brány](docs/RELEASE-19-STATUS.md)
- [Prioritný backlog po verzii 18.3 (32 úloh, akceptačné testy a referenčné hry)](docs/NEXT-RELEASE-BACKLOG.md)
- [Architektúra](ARCHITECTURE.md) a [asset pipeline](ASSET_PIPELINE.md)
- [Aktuálne mechaniky, testovací kontrakt a zostávajúce úlohy](docs/CURRENT-GAMEPLAY.md)
- [Horror upgrade a overenie](docs/2027-HORROR-UPGRADE.md)
- [Mapa a schválené geografické rozhodnutia](docs/world-design/MAP-DESIGN.md), [aktuálny audit Údolia](docs/world-design/VALLEY-AUDIT.md)
- [Interiéry](docs/INTERACTIVE-INTERIORS.md), [atmosféra](docs/INTERIOR-ATMOSPHERE.md), [predátor](docs/PREDATOR-INTEGRATION.md), [pátranie](docs/INVESTIGATION.md), [CO-OP](docs/COOP-SUPPORT.md)
- [Historický plán a schválené pravidlá CO-OP](ROADMAP.md), [audit technických blokov](AUDIT.md)
- [Zdrojové audio](assets/audio/SOURCES.md), [textúry](assets/textures/SOURCES.md)

Nahradené pass reporty a prototypové podklady sú zachované v Git histórii; ich platné pravidlá, testovacie príkazy a otvorené úlohy sú konsolidované v aktuálnej špecifikácii. Autoritatívna mapa PNG a originálne modelové vstupy zostávajú v repozitári. Samostatné staré greybox náhľady a nahradené algoritmy nie sú súčasťou aktuálnej hrateľnej verzie.
