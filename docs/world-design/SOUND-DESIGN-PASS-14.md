# SOUND DESIGN PASS 14 — skutočný zvukový svet, mobilný mix

## Prieskum od vývojárov a technické rozhodnutia
- [Frictional Games – SOMA Behind the Sound](https://frictionalgames.com/2015-09-soma-behind-the-sound/) a [Samuel Justice, vrstvenie SFX](https://frictionalgames.com/2014-08-people-of-frictional-samuel-justice/): konkrétne materiály, priestor, skutočné nahrávky a zmysluplné vrstvy. Nestačí jeden syntetický šum pre všetky predmety.
- [Capcom: Resident Evil 4 VR](https://blog.playstation.com/2023/12/06/resident-evil-4-vr-mode-interview-new-gameplay-features-learnings-from-re-village-and-more/) a [Supermassive: The Inpatient](https://blog.playstation.com/2017/12/14/how-until-dawn-prequel-the-inpatient-plays-with-your-sensory-perceptions-to-immerse-you-in-its-world/): lokalizácia hrozby, prirodzené zvuky hráča a prostredia. [Resident Evil Requiem](https://blog.playstation.com/2026/01/29/resident-evil-requiem-interview-chainsaws-reinvented-zombies-fear-balancing-and-more/): striedanie napätia s priestorom na oddych; nepoužiť trvalý krik či prehlušujúcu hudbu.
- [Three.js AudioListener](https://threejs.org/docs/pages/AudioListener.html) a [PositionalAudio](https://archive.threejs.org/docs/api/en/audio/PositionalAudio.html): zvuk sa riadi skutočnou polohou a orientáciou kamery. Existujúci Web Audio graph sme zachovali a doplnili lacný stereo panning, vzdialenosť a filtráciu pre prekážky. [W3C Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/) popisuje equal-power panning a útlm, [Chrome autoplay pre hry](https://developer.chrome.com/blog/web-audio-autoplay/) odomknutie audia používateľským dotykom. Žiadny externý runtime, HRTF pre každý objekt ani platený nástroj.

## Vybrané skutočné nahrávky
19 zdrojov CC0, všetky odkazy na pôvodných autorov a presné strihy v [assets/audio/SOURCES.md](../../assets/audio/SOURCES.md). Les/blato, štrk, most/drevo, kamenné a kovové povrchy, skutočný škrípavý prah, dvere, páčka, kovová brána, papier, kľúče, zips, baterka, obväz, dych, prirodzený šum rieky a vetra, pôvodná hlasová nahrávka vrčania a netvora. Neobsahuje zvuk z komerčnej hry ani hudobné dielo.
- 46 klipov (päť náhodne striedaných variantov každého povrchu, ďalšie predmety a slučky), mono 24 kHz pred kódovaním, jeden Ogg Opus 368 733 B (~360 KiB), 61,30 s. Strih, high-pass 90 Hz, úprava dynamiky, fade, dve 12 s slučky so spojením konca a začiatku. Atlas sa načíta asynchrónne z vlastného servera; pri zlyhaní sa použijú pôvodné procedurálne efekty. Maximálne 14 súbežných jednorazových vzoriek, vyššia priorita entity môže vytlačiť obyčajnú vzorku. Dva slučkové podklady.

## Prehľad herných miest a udalostí
| Vrstva | Pokrytie |
|---|---|
| Prostredie | vietor v lese, šum pri vode podľa vzdialenosti, jaskynné kvapky/odrazy, bunker a napájanie, veža a kábel, tiché drevené prasknutie v chate; bez automatického otvárania dverí zvukom |
| Hráč | 5 povrchov kroku, sprint/sklonenie, skok/dopad, dýchanie od únavy a zdravia, prepínač baterky, prah vybitej batérie, dotyk oblečenia |
| Interakcie | list/zápisník/mapa, kazeta/radio, kľúč, nástroj, západka, veko, dvere, batéria a lekárnička, karta, minerál, koleso, brány, elektrický rozvádzač, terminál, prechod do podzemia, rebrík, hod a dopad kameňa |
| Inventár a zdravie | manipulácia batohu, výmena/odloženie batérie, otvorenie a dokončenie ošetrenia, prerušenie, dopad pri zásahu, výber rádiovej odpovede; inventár v pauze zachová ticho, posledný podstatný foley sa prehrá po návrate |
| Entita | prvé zahliadnutie len v dosahu, kroky podľa reálneho pohybu, vrstvené vrčanie, prioritný varovný rev, zásah, postupný útlm za prekážkou a mimo dosahu; atmosféra sa stlmí pri hrozbe a obnoví v bezpečí |
| CO-OP | vzdialené kroky podľa reálnych pohybových snapshotov a materiálu, útlm cez stenu, potvrdené zvuky spoločných interakcií presne raz, tlakové dosky, brána, hod, oživenie; nič sa spätne neprehrá pri synchronizácii stavu |

## Mobilný mix a overenie
- Tri samostatné skupiny (svet, hrozba, atmosféra), dynamické stlmenie pozadia, zachovaný master, mute, kompresor a bezpečnostné obmedzenie špičiek. Vytvorenie kontextu dotykom; prehrávanie je zablokované pri pozastavení. Žiadna zmena príbehu, AI detekcie hluku ani sieťového protokolu.
- 275 Node testov; nových 6 pre mapovanie a potvrdenie udalostí, stereo útlm/occlusion, priority, manifest a fallback. Celá kampaň prešla 1 126 m / 26 interakcií / 8 dôkazov / 4 atmosférické udalosti / oba konce a 85 m vodnej skúšky. Lokálne dva mobilné Chromium klienty: kroky spoluhráča z reálneho snapshotu, dvere iba raz a nie cez celé údolie, ostatné úlohy, útok, oživenie, reconnect prešli. Dva fyzické Androidy cez verejný internet naďalej neoverené.
- Mobilný Chromium bez výnimky z autoplay: reálne dekódovaný bank, dotykový DEBUG, baterka a fyzická batéria. Offline PCM testy skutočného audio graphu filtrujú pásmo 220 Hz – 6 kHz ako približný test malého reproduktora. Nie je to kalibrácia akustického SPL ani meranie reproduktora konkrétneho telefónu. Rôzne materiály rozlíšené, skrčenie tichšie, správny ľavý/pravý kanál a stena tlmí. Súbeh varovania, vrčania, zásahu, kroku, brány a ošetrenia zostal pod stropom 0,88; mute je presne nula. Presné merania podľa záverečného testu nižšie.
- DEBUG → ZVUKOVÝ TEST: jednotlivé kroky, dvere, predmety, baterka, rádio, ošetrenie, dych, vrčanie, varovanie a spoluhráč vľavo/vpravo. Žiadna nutnosť zadávať príkazy.

### Záverečné namerané hodnoty (amplitúda na výstupe, nie dB SPL)
| Situácia | PCM špička | RMS v pásme 220–6000 Hz |
|---|---:|---:|
| lesný krok | 0,5819 | 0,03798 |
| tichý krok | 0,3043 | 0,01669 |
| spoluhráč cez stenu | 0,3328 | 0,01481 |
| rovnaký krok bez steny | 0,5222 | 0,02252 |
| vrčanie | 0,5589 | 0,07158 |
| varovanie zblízka | 0,6103 | 0,18587 |
| varovanie vo vzdialenosti 12 m | 0,5116 | 0,12347 |
| kombinovaný stresový mix | 0,6655 | 0,17533 |
| stlmenie | 0,0000 | 0,00000 |

Varovanie zblízka má približne 4,9× RMS lesného kroku (~14 dB rozdiel v tomto teste); skrčenie má približne 44 % RMS bežného kroku. Porovnanie stereo energie pre ľavú/pravú stranu: pravá/ľavá 0,05 resp. 19,72. Aj pôvodná syntetická záloha prešla samostatným testom. Rádiové a páskové zvuky sú doplnené, pôvodné texty replík zatiaľ ostávajú bez dabingu.

Ďalší blok: model a animácie entity pre Android, s predchádzajúcim prieskumom Three.js GLTFLoader/AnimationMixer a vývojárskych postupov.
