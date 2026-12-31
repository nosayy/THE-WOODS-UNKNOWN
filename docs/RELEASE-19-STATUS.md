# Release 19 – pracovný handoff (nie vydaná verzia)

Dávid schválil realizovať herný backlog 31.12.2026, bez kapitoly 2. 
**O 15:17 SEČ výslovne zastavil tvorbu Android balíčka až do dokončenia hry.**
Žiadny APK/AAB, store draft, Android wrapper ani build sa neintegruje. Dovtedy pokračuje len vývoj samotnej prvej hry. 
Aktuálny produkčný main/Pages 18.3 zostáva nedotknutý, kým kandidát neprejde integračnými skúškami. Samostatná staging vetva `release/polish-19`.

## Integrované bloky, stav pred plnou regresiou

- TW-005: `def8371`, obnoviteľný štart pri nedostupnej CDN/3D, pozastavenie počas WebGL context lost, vedomý návrat, reálny Chromium bez obídenia autoplay. 4 nové testy + normálny prehliadač; integračný rerun prebieha. Fyzický Android/rotácia a skutočný OS background ešte nepotvrdené.
- TW-022: `70bc728`, vlastný Blender model výskumníka (17 kostí, 7 klipov, 8 068 tris, dve farby podľa role), first-person klip/ruka a baterka (1 call, 1 516 tris). Browser sampler kontroloval všetky klipy, podlahu pri skrčení/downed, návrat z downed; reálny herný štart, prepínač baterky/pauza, screenshot. Integrovaný dvojhráčový test a jemnejšie interakčné/revive pózy ešte otvorené.
- TW-004/007: `e789eca` (b8cfb91), bounded ICE timeout/retry/cancel/validation, voliteľný bezpečný TURN endpoint a STUN fallback, atomic checkpoint recovery/rollback, 100 battery cycles, local relay. **Pozor:** tento kandidát nepoužíva starý verejný credential literal; pred produkčným internetovým CO-OP treba schválený endpoint/rotáciu a test odlišných sietí. Nenasadzovať zmenu, ktorá by rozbila existujúci funkčný CO-OP. Podrobnosti COOP-RELEASE-RELAY.md. 
- TW-012/013: `03fa599` (548c2bc), samostatný audio mix, bezpečná voice lifecycle, tri originálne slovenské nahrávky so syntetickým hlasom, titulky/prepis a replay archívu; 24 PCM kategória/zóna, 27 starších PCM a 46 klipov, lokálne dotykové UI. Fyzický posluch neoverený.
- TW-014/020/021/027: `fcb0010` (aa6db29), mapa iba objavených lokácií, konfigurovateľné ovládanie, ľavá/pravá ruka, držanie/ťuknutie, reset, skutočný 4-touch test, gamepad štandard, kontrast/škálovanie/zníženie zábleskov, voliteľný kontextový tréning. Fyzický gamepad, úplné zvukové titulky a final EN ešte otvorené.

Node na integrovanom stave fcb0010: 411/411. Browser integrácia prebieha; nevydávať pred jej ukončením. Ďalšie vetvy story, tested-ai, art, perf, UX follow-up; integrovať až po dôkazoch a kontrole konfliktov. TW-031 zrušená, TW-032 odložená. TW-003/006 fyzické zariadenia ostávajú samostatnou release bránou. Žiadny obsah kapitoly 2 ani packaging.

## Zostávajúce úlohy

Presný stav všetkých TW položiek doplniť po integrácii. P0 najprv, potom gameplay. Neodškrtávať testy, ktoré neboli reálne spustené. Fyzický Android a skutočný internetový CO-OP nemožno nahradiť lokálnou emuláciou. 

## Integračná kontrola 31.12.2026 (stav 02db2a0)

- TW-001/002/008/009/010/011: `bd02a9d` + `56a2491`. Zmyslová AI, korektná strata cieľa, chránený kontakt, blokovanie zatvorenia obsadených dverí, plynulejší pohyb a 9 scenárov v oddelenom DEBUG, 12 netradičných fyzických trás, 16 bojových scén, 14 GLB klipov, skutočný lokálny relay test neporadia. Vhodné na finálne testovanie s ľuďmi; subjektívny strach ešte nemeraný.
- TW-015/016/017/018/019/024: `4d49c94` + `b8fcad6`. Tri voliteľné stanovištia, fyzické indície, sólové a párové potvrdenia, zmysluplný výsledok, dva dôsledky rozhodnutia, odolnosť prejdenia jaskyne pri nulovej batérii/HP25/stamina0 a legacy zadné uvoľnenie brány. 35 mobilných suchých pohľadov bez prekročenia, fyzické balance/playtest ešte nie.
- TW-029: `a21ea18`. Anglická voľba rozhrania a jadra príbehu, mapa/archív, zachovaný SK default, uloženie nastavenia, status preview. Pokračovanie pre nové dialógy a dynamické hlásenia beží.
- TW-005: `f1f0c86`, focus/input isolation počas recovery a gamepad acknowledgement; renderer pri strate kontextu nespúšťa hernú simuláciu. Nový test 1/1.
- TW-006/028: `ffe4baf`. Bounded profiler, rolling p95 frame interval, JS-only práca oddelene, zdroje, export v pauze; pokročilá jednotková regresia 9 testov. Nezávislé dlhé softvérové render cykly a fyzické meranie zatiaľ samostatne.
- TW-022: `02db2a0`. GLB rozšírený na **9 autentických klipov** (Interact, Revive); správna prioritizácia downed/airborne a pohybu, interakcia iba na prijatom world evente a revive len z host state. Offline sampler všetkých klipov a lokálny first-person UI overený; skutočná dvojhráčová animácia sa preveruje.

**Integrovaná validačná vetva b8fcad6**: 7/7 browser regresií úspešných (celá sólo kampaň, 1 175 m chôdze, 36 interakcií, 12 dôkazov vrátane štyroch pôvodných, obidva konce, plný lokálny relay, nové terénne stanovištia solo+relay, dvere, staré uloženia, núdzová jaskyňa, poradie dôkazov, lobby fault). Asynchrónny boot potreboval opravu testu `d9ab51a`. Integrované UI, English preview, syntetický standard gamepad, 4 prsty, tri viewporty a mapka prešli na a21ea18. Reálny audio lifecycle a 24 PCM skupín/zón prešiel na a21ea18; najvyšší peak 0.675, mutes 0. 
**Node 458/458 na 02db2a0.** Zostávajúce integrácie: difficulty/seed, finálna lokalizácia, zvukové titulky a výtvarný pass. Fyzický POCO/Lenovo, internetový CO-OP a subjektívne hodnotenie nie sú overené. Staging remoto: tree sa presne zhoduje s lokálnym ffe4baf; ďalšie commity budú dokončené na branchi, nie priamo na živej hre.

## Záverečná integrácia 19.0 (31.12.2026)

Kód herného kandidáta je spojený a otestovaný, bez kapitoly 2 a bez Android balíčka. Živý build 18.3 nebol prepísaný. Táto vetva je pripravená na rozhodnutie o webovom testovacom nasadení; nie je potvrdená fyzická Android release verzia.

| TW | Stav | Dôkaz / zostávajúce |
|---|---|---|
| 001 | VERIFIED (browser) | 12 nelineárnych trás, preskočený úvod, zmena poradia, návrat, skutočný relay. |
| 002 | VERIFIED (browser) | 16 AI scenárov, obsadené dvere, kontrola steny/okna, 3 úkryty, bezpečný ústup; fyzické zariadenie ďalší krok. |
| 003 | BLOCKED device | Reálny internet, dve Android zariadenia Wi-Fi/mobilné dáta. Lokálny relay nie je NAT/TURN. |
| 004 | VERIFIED code / BLOCKED public relay | Timeout, validácia, cancel, ďalší pokus, STUN fallback, voliteľný bezpečný endpoint. Konfigurácia relay a rotácia historického poverenia vyžadujú vlastníka; nezavádzať produkčnú regresiu bez dohody. |
| 005 | VERIFIED browser | Nedostupný modul, normálny autoplay, skutočná strata/obnova WebGL, pauza, focus a explicitný návrat; OS background/rotácia na Androide ďalej. |
| 006 | VERIFIED instrumentation / BLOCKED device | Bounded p95 / intervals / JS work / DC / tris / resources, copy report. 5/5 reálnych softvérových cyklov identické 109 DC, 98 274 tris, 133 geometries, 40 textures, JS heap estimate 87.45 MiB. Software rolling p95 1 981–5 687 ms pri kontencii, NIE POCO FPS. 30–60 min fyzicky ešte nie. |
| 007 | VERIFIED browser | Atómový save, corrupt/blocked/late transaction, backup, 100 battery cycles bez rastu, escrow/reconnect. |
| 008 | VERIFIED browser | 9 skutočných mobilných debug tlačidiel + izolované RAM save, produkčný bez zmeny. |
| 009 | VERIFIED code/browser | Pacing podľa zóny, obtiažnosti, safe withdrawal a 12 trás; subjektívny fear test ešte nie je fyzicky potvrdený. |
| 010 | VERIFIED browser | Zrak/sluch/memory, occlusion a reálna reakcia v lesných a interiérových scénach, bez nefér teleports. |
| 011 | VERIFIED browser | 14 GLB klipov, stride z paw dát, náklon terénu, 16 kontaktových scenárov. |
| 012 | VERIFIED browser / BLOCKED listening | 24 PCM skupín/zón, 46 klipov a 27 PCM staršej sady, mute nula a peak ~0.675, samostatný mix. Reálny mobil/slúchadlá ešte. |
| 013 | VERIFIED browser | Tri originálne slovenské syntetické nahrávky, transcript SK/EN, archive replay, pause/stop. |
| 014 | VERIFIED browser | Mapa len objavených/indíciou známych miest, smer a vzdialenosť. |
| 015 | VERIFIED browser | 3 lokality s konkrétnymi voliteľnými fyzickými stopami. |
| 016 | VERIFIED browser | 3 originálne mechanizmy, nesprávny výsledok neudelí dôkaz, správny v ľubovoľnom poradí, save/relay. |
| 017 | VERIFIED browser | Kombinácie fyzických dôkazov a zmysluplný výklad, pôvodná kampaň/záverečná voľba zachované. |
| 018 | VERIFIED targeted / device balance pending | Skutočný 10.5m únik pri 0 batérii / HP25 / 0 stamina, zdroje, tri obtiažnosti, 100 cyklov bez duplicity. Ľudské vyváženie podľa herného štýlu neskôr. |
| 019 | VERIFIED relay | Dve nové optional dvojhráčové overenia so skutočným mierením svetla a páčkou, unlit/remote rejection, sólo cesta, reconnect. |
| 020 | VERIFIED Chromium | 4 prsty, tri viewporty, ľavá/pravá ruka, veľkosť, opacity, polohy, toggle/hold; fyzický mobil ešte. |
| 021 | VERIFIED Chromium | Kontrast, veľkosť písma, reduced flashes, standard gamepad fixture, opt-in SK/EN zvukové titulky s reálnym range/pan/occlusion/expiry a layout na 3 profiloch. Fyzický gamepad ešte. |
| 022 | VERIFIED relay | Originálny 17-joint skin, 9 clip poses, dve bundy, 1-draw first-person kit, skutočná dvojhráčová chôdza/beh/skrčenie, Interact iba na potvrdenom evente, Downed, skutočné Revive a reconnect bez opakovania; opravené emitovanie mobilného sprint flagu. |
| 023 | VERIFIED browser | Pred/po 35 pohľadov, lesná pôda, skutočný štrk, vlhké brehy, zvetrané mosty/mólo; 37+37 architecture review, kolízie a navigácia identické. Integrované dry gate max 57 596 triangles/140 DC. |
| 024 | VERIFIED browser | Obe pôvodné voľby s viditeľným odlišným stožiarom, fizické post-ending overenie, vetvy s aj bez dossier. |
| 025 | VERIFIED browser+relay | Príbeh/Survival/Hardcore, legacy seed0, host immutable v8, 640/844 layout, Continue/reconnect. |
| 026 | VERIFIED bounded replay | 30 seed traces, voliteľný nízkorizikový swap 2 cellar zásob, 3 optional plate/control layouts, seeded hliadka a ambient; v seed4 3 reálne páky bez zmeny ID, host/guest rovnaké aj po reconnect, povinné predmety na pôvodných miestach. Nie kompletné 30 fyzických dohratí. |
| 027 | VERIFIED Chromium | Odpojiteľný tréning podľa skutočnej akcie, preskočenie nemení predátora/quest. |
| 028 | VERIFIED targeted | Runtime, profiler, input, locale, caption, field, model a profile izolované do modulov; žiadny zbytočný druhý rozklad celej aplikácie. |
| 029 | VERIFIED Chromium | SK/EN core UI/príbeh/nové terénne stanovištia, dynamické statusy, transcript, CO-OP/lab/recovery; žiadny samostatný EN dabing, dekoratívne tabule zostávajú SK. |
| 030 | VERIFIED game repo / DEFERRED packaging | Licenčné zdroje, diagnostika a verzie, čistá syntax/parita, recoverable boot. Žiadne APK/AAB/store prípravy podľa posledného pokynu. |
| 031 | CANCELLED | Žiadna druhá kapitola v tomto projekte. |
| 032 | DEFERRED | Google Play balenie až po dokončení samotnej hry / schválení ďalšieho kroku. |

**Finálny kód:** 481/481 Node, syntax všetkých 237 JS súborov + HTML parity + diff check bez chýb; zmena neobsahuje android/ ani .apk/.aab. 
**Integračné Chromium:** 4 úplné ending cesty (s/bez optional dossier, quiet/bright), 1 175 m / 36 interakcií a 1 149 m / 32 interakcií; komplexný v8 relay s oba revive, gate/puzzle, evidence, drop/reconnect, shared seed, discord ending. 3 úkryty proti aktívnemu predátorovi, 9 fault lab buttons, 35 dry views, 2 peer avatar real touch controls a animácie, native WebGL recovery, SK/EN + gamepad, field seed4 solo+host/guest reconnect, caption/mute/3 viewporty, audio. Všetky uvedené skutočné browser scenáre na integračných kandidátoch prešli; posledné zmeny boli cielene otestované a finálny celý Node suite čerstvo prešiel.
**Čo sa nedá tvrdiť:** fyzický FPS, dlhodobé teplo/RAM, subjektívny fear/balance a skutočný internetový TURN/NAT test nie sú vykonané. Žiadna Google Play publikácia ani balenie.

## Nasadenie a následný audit

Dávid schválil priame nasadenie 19.0 na GitHub Pages o 15:47 SEČ; `c09f351` sa úspešne nasadil, obe CI kontroly prešli. Následne požiadal o celkovú kontrolu s prioritou odstránenia starých prekážajúcich prvkov namiesto pridávania obsahu. Aktuálne rozhodnutia sú v [audite 19.1](HORROR-RESTRAINT-AUDIT.md). Historické výsledky vyššie patria 19.0. Fyzický večerný playtest a internetové spojenie ostávajú otvorené; Google Play balenie sa stále nezačína.

## Horror Update 19.2 — nadväzujúci produkčný QA blok

Aktuálny prehľad všetkých zmien a dôkazov: [QA-FIXES-19-2](world-design/QA-FIXES-19-2.md).
Hĺbkový audit 19.1 je zachovaný v pôvodnom stave. 19.2 odstraňuje konkrétne potvrdené problémy férovosti, tempo predátora, render, hud/audio, loading a environmentálny polish. Reálny fyzický Android, verejný internetový CO-OP/TURN a subjektívne testovanie pred komerčným vydaním zostávajú samostatnou bránou. Kapitola 2, APK/AAB a Google Play práce sa nezačínajú.
