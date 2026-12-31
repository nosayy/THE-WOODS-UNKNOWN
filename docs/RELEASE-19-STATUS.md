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
