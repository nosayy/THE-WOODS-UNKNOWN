# Hide pass 16 — fyzické úkryty namiesto bezcieľneho utekania
Pri komplexnom audite Dávid identifikoval zásadný problém: hra pripomínala Slendermana. Táto dávka pridáva jednu celú aktívnu hernú mechaniku, nie ďalší strašiaci efekt.

## Implementácia
- Podhorie, ubytovňa: posteľ je skutočne vyvýšená a pod ňou je priestor. Hráč sa zníži a plynulo zasunie pod ňu.
- Temný Hvozd, hliadková chata: ďalšia posteľ s rovnakou fyzikálnou logikou.
- Bunker LUMEN, pri vstupe: vysoká oceľová skriňa s dverami na pánte a úzkou pozorovacou štrbinou. Kamera sa ukladá presne do priestoru za dverami.
- Existujúce kontextové tlačidlo „Skryť sa“ / „Opustiť úkryt“, bez nového stáleho HUD tlačidla. Kamera sa môže rozhliadať, pohyb je zastavený. Pri vstupe sa vypne baterka, výstup zostane skrčený. Zvuk látky / kovových dverí patrí k pohybu.
- Rozhodnutie vstúpiť zablokujeme, ak nepriateľ hráča v krátkom dosahu už vidí a prenasleduje. Ak zablokuje výstup, treba počkať. Zakrytie vychádza z fyzickej pozície za prekážkou, nie globálnej neviditeľnosti.
- Hráč nesmie uložiť checkpoint vnútri pevnej geometrie. Starší checkpoint na mieste novej skrine sa lokálne obnoví pred ňou.
- V CO-OP sa poloha ukrytého hráča synchronizuje existujúcimi snapshotmi; druhý hráč nevidí telo cez nábytok a obsadený úkryt nemožno použiť. Žiadny nový platený backend ani nový sieťový protokol.

## Testy
`node --test src/*.test.js src/world-v2/*.test.js` — 288 testov.
`python tools/check-valley.py THREE CHROMIUM --hiding --screenshots PATH`: všetky tri fyzické úkryty otestované cez dotykové tlačidlo, vstup pri viditeľnom blízkom nepriateľovi odmietnutý, pohyb vo vnútri zablokovaný, výstup možný po uvoľnení. Pri každom samostatnom 5-sekundovom behu AI pri úkryte sa entita fyzicky pohla 5,75 m, hráčovi zostalo 100 HP, žiadny útok cez krytie. Skutočné náhľady spod postele a spoza štrbiny vykreslené cez WebGL.

## Zdroj porovnania
[Amnesia: The Bunker — vývojárske materiály a interaktívne objekty](https://wiki.frictionalgames.com/page/HPL3/Amnesia%3A_The_Bunker), [Alien: Isolation — mobilný port](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) a [SOMA — príbeh cez činnosť](https://frictionalgames.com/2013-12-the-five-foundational-design-pillars-of-soma/). Vlastná mechanika a geometria THE WOODS, nie prevzatý obsah. Ďalšie kroky: skutočná rozvodná hádanka LUMEN, prepojenejšie laboratórium, zvukové prehliadanie úkrytov a unikátne animácie. Reálny Android CO-OP zostáva na používateľov test.

Regresia celej kapitoly, 31 mobilných pohľadov, 12 scenárov entity vrátane prechodu do podzemia prešli. Dve nezávislé prehliadačové relácie cez lokálny relay potvrdili vstup hosťa do úkrytu, skrytie jeho modelu za posteľou, odmietnutie druhého hráča pri obsadenom mieste, úplný výstup a ďalšiu kampaň, oživenie, spoločné rozhodnutie aj reconnect. Lokálny relay nie je dôkaz internetového spojenia Androidov.
