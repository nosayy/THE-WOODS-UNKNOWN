# THE WOODS: UNKNOWN — Horror Update 19.2
Implementácia hĺbkového auditu 19.1, nie vyhlásenie komerčnej release pripravenosti. Prvá hra, rovnaké úlohy, lokality, sólo/CO-OP, save kontrakty a protokol v8; kapitola 2 a Android balenie sú mimo rozsahu.

## Čo sa zmenilo (stručne)
- **DEEP-01:** portrait preruší lokálne ovládanie; sólo predátor, zdroje a pohyb sa zastavia, vedomý Resume až po otočení. CO-OP explicitne upozorňuje, že spoločný svet ďalej žije.
- **DEEP-02:** batéria sa pri sólo čítaní, inventári a pauze nespotrebúva. Žiadne rozdávanie energie. 
- **DEEP-03:** samostatná fyzická hliadka prechádza teritóriami vrátane jaskyne, bane, bunkra a LUMEN; skutočné prechody podľa dostupnosti, A* grid/colliders, žiadna telepatia či teleport k hráčovi.
- **DEEP-04:** výpad je fyzický, pevný smer, max. 1,45 m počas viditeľného varovania, pôvodný hit arc/LOS/35 HP; obsadený výstup a rebrík neumiestnia hráča do entity.
- **DEEP-05:** 49 300 → 13 562 tris pre vzdialený skinned model (−72,5 %), blízka plná geometria, hysterézia, konzervatívne culling mimo obrazu. AI, zvuk, kolízie a sieťová autorita nezmenené.
- **DEEP-06:** nepravidelné lesné zvuky fungujú aj po zazretí; existujúce originálne klipy, ticho pri aktuálnej hrozbe, príbehovom zvuku a minimálne 18 s následného pokoja. Žiadny audio radar.
- **DEEP-07:** New/Continue/CO-OP Start čakajú na skutočný rig, fallback len po chybe/časovom limite; title a nastavenia prístupné. Legacy rig/bezmodelová záloha zostali.
- **DEEP-08:** CSS responsive pozície bez zastaraných JS pixelových súradníc; titulky, akcie, ľavá/pravá ruka, portrait resize.
- **DEEP-09:** lobby odlíši neprítomný relay, nedostupný relay alebo načítanú ale ešte neoverenú konfiguráciu. Lokálny relay funguje, verejný TURN/NAT nie je potvrdený; bez nových účtov, služieb alebo platených operácií.
- **DEEP-10:** autentickejší úchop, rukáv a baterka (1 draw, 2 312 tris), lokálny kontrast predátora/výskumníka, opustená výbava tábora, 7 odlíšených účelových interiérov s nižším počtom tris, odlišná jaskyňa/baňa. Žiadne nové pickup alebo collider.
- **DEEP-11:** dva situačné fyzické rádiové opakovače na existujúcom návrate, bez zmeny trasy či novej úlohy; analógový meter pôvodného rádia vizualizuje výsledok answer/silence/discord.
- **AAA-14:** odstránený nepoužívaný helper gaze visibility (produkčné referencie 0), zachované save flagy, v8, debug.
- **DEEP-12 / AAA-15:** fyzický POCO/Lenovo/lower-profile a internetový CO-OP (Wi‑Fi aj odlišné siete), posluch, teplotná stabilita a skúsenosť prvých hráčov stále vyžadujú reálne zariadenia. Žiadna deklarácia AAA certifikácie ani FPS fyzického telefónu.

## Rozdiely pred/po z browseru
![Porovnanie pred a po vybraných izolovaných overených blokoch](QA-VISUAL-DIFF-19-2.jpg)

Fotografie sú skutočné WebGL render výstupy jednotlivých passov (nie návrh ani reklamná vizualizácia). 4 m torch ON u predátora 95. percentil jasu ROI 215,67→190,33; počet pixelov nad 230 klesol 61→8. Torch OFF 4 m a 12 m ON/OFF pixelovo rovnaké. Výskumník 3m hráč 2: 625→0 pixelov s max RGB >230 v 32×35 torso ROI, p95 priemerného RGB 222,3→167,3. OFF ROI numericky rovnaké; 54 draw / 51 782 tris v testovanej statickej scéne. 
Pri 43 m vzdialenom predátorovi frame 93 014→57 276 tris; otočenie mimo obrazu ušetrilo presných 49 300 tris / 1 draw. Toto sú údaje softvérovej WebGL scény, nie Android FPS.

## Regresie dynamickej kampane
Simulované 50 ms kroky originálnej frame callback s reálnym pohybom/AI a interakciami; len GPU drawing počas merania vypnutý. Známa trasa, nie doba hrania nového človeka.
| Run | 19.1 | 19.2 |
|---|---|---|
| Survival seed7 len chôdza (AI pass) | 335 s / 100 HP / 0 s predátora v podzemí | 336,89 s / 65 HP / 31,22 s v podzemí; hráč aj entita 26,98 s |
| Survival seed31 opatrné hranie (AI pass) | 636,93 s / 100 HP / prvý chase 600,36 s, pursuit 4,60 s | 616,98 s / 65 HP / prvý chase 258,74 s, pursuit 43,10 s; 44,29 s spoločne v podzemí |
| Survival seed4 finálna aktívna integrácia | 330,12 s / 100 HP / 0 s spoločne v podzemí | 332,95 s / 65 HP / 26,03 s spoločne; 12 dôkazov, 0 JS error; krátka 2 s fyzická kolízia na trase neblokovala dohratie |
| Hardcore seed13 aktívna integrácia | 330,95 s / 100 HP / 0 s spoločne v podzemí | 330,92 s / 100 HP / 27,58 s spoločne; 12 dôkazov, 0 JS error, 0 blocked time; oba return cues zaznamenané |

Poškodenie 35 HP prebehlo iba skutočným kontaktom, bez nového damage buffu. Solo battery spent during tracked modal frames = 0. 
Reprodukčné nástroje v `tools/audit-live-route.py`, `tools/check-gameplay-pause.py`, `tools/check-predator-render-detail.py`, `tools/check-predator-render-exposure.py`, `tools/check-forest-suspense.py`, `tools/check-sound-captions.py`, `tools/check-first-person-kit.py`, `tools/check-coop-browser.py --relay`.

### Druhý integračný blok
- **AAA-01**: lokálny shader rolloff drevených/papierových/kamenných materiálov, bez globálnej expozície; jasné pixely steny 23 898→9 823 pri rovnakom svetle, torch OFF byte-identical. Čitateľnosť fyzických dokumentov sa nezhoršila, samotný text sa číta cez existujúcu interakciu.
- **AAA-02**: krátky plynulý pohyb baterky pri prepnutí a menej rušivý úchop pri skutočnom použití lekárničky. Stop/cancel a spotreba predmetu nezmenené; reduced motion bez animácie, stále jedna dávka.
- **AAA-07**: menej pravidelný atlas ihličia, prirodzenejšie vlny, odstránený viditeľný štvorcový point-sprite mist; pôvodné vzdialenostné zahmlenie a počasie zostali. Deväť render LOD prechodov prešlo bez zmeny geometrie či kolízií.
- **AAA-10**: LUMEN zóny čitateľnejšie podľa funkcie, opravené zakryté tabule, M-07 modul/slott farebne a fyzicky zodpovedajú, powered/unpowered obrazovka rozlíšená. 11 párov testovaných; tri klesli o 82–204 v každom zábere, max 119 calls v samostatnom lab.
- **AAA-11**: answer krátky originálny úryvok už existujúcej nahrávky LUMEN „Ja som ešte vonku“, discord prekryté originálne rádio, silence vlastný tlmený zvuk; odpoveď vyvolaná iba novým potvrdeným výsledkom, bez automatického opakovania po uložení/reconnecte. SK/EN prepis, rovnaké voľby a bez ďalších úloh.
- **DEEP-01 doplnok**: ďalšia zistená regresia (skutočný blur/visibility interruption zavrel záznam a automaticky ho označil ako prečítaný) je odstránená. Journal zostáva otvorený nad pauzou; explicitným zavretím sa zaznamená dôkaz až potom. RED aj GREEN zachytené v Chromium.
- **DEEP-09 doplnok**: vo v8 guest čaká na prvú skutočnú host player snapshot po vstupe hostiteľa; host neakceptuje world command z menu ani vzdialený poľný zápisník/záznam. Legitimná fyzická guest interakcia akceptovaná. Bez zmeny wire schémy, žiadna domnienka serverovej anti-cheat bezpečnosti.

![Integrovaná verzia, 15 z 40 render pohľadov](QA-INTEGRATED-VIEWS-19-2.jpg)

**Všetkých 40 integračných 640×360 suchých pohľadov:** 57 596 max tris, 139 max draw calls (limit 60 000/140 pre túto konkrétnu dry sadu). Reálny aktívny render s actor/kit/remote má samostatné rozpočty. Fyzické FPS netvrdiť.

### Finálna regresia a dôkazy
- **520/520 Node testov** na integrovanej verzii; JS syntax a statické test HTML parity.
- Finálny seed4 prešiel všetkých 12 dôkazov, 65 HP, bez JS errors. Obe nové návratové zvukové udalosti nastali, 0 stratených bodov batérie v modálnom režime. Žiadny zásah do bežných dverí, saves či príbehových ID.
- Kompletný dvojklientový Chromium lokálny relay po host-start guard: bidirectional snapshots, pickup, handoff, escrow/reconnect, dvere, hide, hádanky, skutočný 35 HP zásah, down/revive host+guest, LUMEN, discord a reconnect prešli. Samostatný portrait test host aj guest potvrdil zastavenie lokálneho vstupu a pokračovanie druhého hráča/AI.
- Natívny WebGL context loss race reprodukovaný a odstránený; renderer zastaví draw pri skutočnom `gl.isContextLost()`, nezakrýva chybu v zdravom kontexte. Reálne straty/obnovy menu aj hry prešli, explicitné Resume, SK aj EN. 
- Test menu/checkpoint/Continue/new game prešiel; zachovaný seed a obtiažnosť, nastavenia, mobilný a desktop reduced motion.
- [Surové reprodukčné výsledky (ZIP)](QA-PROOF-19-2.zip) obsahujú finálne test logy, dynamické stopy a vybrané izolované regresné výsledky. 
- **Verdikt:** pre webový playtest po nasadení. Nie finálne vydanie na Google Play; DEEP-09 verejný internet a DEEP-12 reálne zariadenia otvorené. Skutočnú intenzitu strachu posúdia ľudskí hráči, nie syntetické meranie.
