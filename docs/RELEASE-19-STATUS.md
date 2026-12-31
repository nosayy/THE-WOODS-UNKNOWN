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
