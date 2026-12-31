# THE WOODS: UNKNOWN — audit kvality a návrh prechodu z prototypu na horor
**30. 12. 2026 | audit main `98019f3` | návrhy na rozhodnutie, nie schválené zmeny príbehu**

## 1. Verdikt
Máme technický základ hry, ale ešte nie presvedčivý herný zážitok. Funkčná mapa, kolízie, príbehové spúšťače, entita s animáciami a základ CO-OP sú cenné; netreba ich zahodiť. Výsledný svet však pripomína vizualizovaný blockout turistického chodníka: geometrické smreky, čisté chaty, prázdne podzemie, nápadné herné predmety a rovnaká zelenkastá tma. Hráč postupuje podľa zoznamu úloh, namiesto toho, aby mal vlastný dôvod báť sa, skúmať a riskovať.

**Hlavný cieľ:** vytvoriť atmosférický, uzemnený psychologický survival horor v opustenom slovenskom údolí. Nesnažiť sa nahradiť atmosféru stovkami strašení, väčšou mapou či počtom polygónov.

Zachovať schválenú geografiu z [MAP-DESIGN.md](MAP-DESIGN.md) a pôvodný [obrázok](../../assets/maps/1798619439514.png), kampaň LUMEN, súčasný technický základ a možnosť hry vo dvojici. Konkrétne príbehové doplnky v tomto audite sú návrhy.

## 2. Čo bolo overené
- Prečítané aktuálne zdrojové súbory sveta, atmosféry, kampane, menu a rozhrania; vizuálna kontrola reálnych scén v izolovanom Chromium v mobilnom rozlíšení.
- Zachytené lokality: začiatok chodníka, les, Podhorie, interiér chaty, veža, jaskyne, bunker, LUMEN, okolie vody a entita. Nie sú to marketingové náhľady.
- Predchádzajúci automatizovaný audit v [VALLEY-AUDIT.md](VALLEY-AUDIT.md): 1 073 m priechodnej kampane, 22 interakcií, 7 záznamov, 11 dostupných lokalít. Približne 5 minút čistého pohybu pri 3,65 m/s nie je meranie času reálneho dohratia.
- Aktualizovaná entita bola v predošlom bloku overená bez teleportovania v konkrétnych regresných scenároch; jej prirodzenosť v celej hre stále vyžaduje test. Produkčný CO-OP na dvoch Android zariadeniach nie je potvrdený.
- Počet trojuholníkov vybraných záberov približne 2–49 tisíc bez entity; záber s entitou približne 81 tisíc. Ide o konkrétne renderované zábery, nie meranie FPS na telefóne.

## 3. Čo prerobiť a čo doladiť

| Oblasť | Pozorovanie a problém | Navrhovaná zmena | Priorita |
|---|---|---|---|
| Les | Rovnaké hranaté koruny, hviezdicovité rastliny, pravidelná silueta. | Sada rôznych smrekov, mladé a odumreté stromy, koreňové vývraty, mach, paprade, husté húštiny a prirodzené čistiny. Trasy zoskupovať ručne, nie všade rovnakým rozptylom. | P0 |
| Terén | Opakujúci sa hladký povrch, uniformná cesta a zarovnané priestory pri objektoch. | Skutočné materiálové vrstvy blata, lístia, štrku a mokrého kameňa; koľaje, korene, priekopy, svahy, premyslené okraje chodníkov a brehov. Fyzika a priechodnosť sa nesmú zhoršiť. | P0 |
| Budovy | Podhorie je čisté a symetrické, interiér má prázdne steny a veľmi jednoduchý nábytok. Väčšina chát má podobný tvar. | Každá príbehová budova dostane vlastnú minulosť, pôdorys, materiály, dôvod návštevy, logické vstupy/východy. Zvetralé drevo, dažďové fľaky, opravy, poškodené okná, veci po bývalých obyvateľoch. | P0 |
| Osvetlenie | Rovnomerná zelená hmla, tvrdý kruh baterky, na mobilnom profile bez tieňov. | Oddeliť tiché tóny noci, teplejšie lokálne zdroje, kontrast a siluety. Predpečené kontaktné tiene/AO, nepravidelná hmla, jemnejší okraj baterky, nastavenie jasu. V tme musí zostať čitateľná cesta. | P0 |
| Jaskyne a baňa | Hranaté steny, pravidelné hroty, žiarivo zelené diamanty, málo stôp používania. | Prírodné tvary vrstvených skál, mokré steny, úzke a široké priestory, kvapkanie, drevené výstuže, koľaje, vozíky či závaly. Vzorky majú pôsobiť ako materiál, nie bonusové ikony. | P1 |
| Bunker a LUMEN | Dlhé prázdne geometrické miestnosti, generické panely. | Čitateľné technologické zóny (archív, evakuácia, technické zázemie, pozorovacia sála), káble a výstrahy s účelom, dôkazy o prerušení práce, originálne materiály a vizuálny stav pred/po napájaní. | P1 |
| Voda a exteriér | Opakovaný vzhľad; slabá identita jazier, pobrežia a táborísk. | Kamienky, bahno, naplaveniny, trstina, rozbité mólo, rozdielne siluety každej lokality a odrazy podľa výkonnostného profilu. | P1 |
| Entita | Kvalitnejší GLB model je v rozpore s primitívnym prostredím. Samotné technické AI opravy nevytvoria napätie. | Zachovať model a päť animácií; zladiť materiál so svetom, čitateľnú siluetu, fyzické trasy, zmyslové podnety, stavy a pravidlá ústupu. Neskrývať/nerespawnovať podľa pohľadu hráča. | P0 |
| Rozhranie | Úvodné menu otvorene hovorí „prototyp“, HUD ukazuje percentá, úlohy a technické informácie naraz. | Filmový, ale úsporný názov a menu Nová hra/Pokračovať/CO-OP/Nastavenia; herný HUD zobrazovať kontextovo, technický debug oddeliť. Pohodlné dotykové ovládanie a nastaviteľná citlivosť. | P1 |
| Zvuk | Sú už zvukové spúšťače, ale jednotlivé udalosti samy nezabezpečia živé prostredie. | Viacvrstvový priestorový zvuk: štrk vs. ihličie vs. drevo, vietor v korunách, interiérová ozvena, vzdialené prasknutie, zmena ticha, originálne nahrávky. Bez nepretržitého výstražného dronu alebo skákania hlasitosti. | P0 |
| Príbeh | Desať postupových míľnikov, veľa záznamov/prechodov a kľúčov; viaceré lokality fungujú najmä ako kulisa. | Jasná motivácia hráča, dôkazy viditeľné priamo vo svete, fyzické hádanky s dôsledkami, vedľajšie lokality s konkrétnym objavom či alternatívou. Obe finálne rozhodnutia nech majú odlíšiteľný následok. | P0 |

## 4. Príbeh, ktorý patrí do tohto sveta
Návrh (nie nová záväzná kánonická verzia): výprava príde do údolia kvôli nezvestnému človeku alebo zvláštnemu signálu. LUMEN mohol narušiť hranicu medzi tým, čo hráči počujú, a tým, čo sa v lese skutočne nachádza. Hráč postupne nachádza rozporuplné stopy; entita nie je pomenované monštrum na každom rohu, ale neznáma prítomnosť.

- **Lesná hranica a Podhorie:** normálne, znepokojivo opustené prostredie. Prvé autentické stopy udalosti a konkrétna úloha.
- **Most a jaskyne:** fyzický problém na ceste, zmena akustiky, obmedzený výhľad, prvá vedomá potreba vyhnúť sa nebezpečenstvu.
- **Bunker a LUMEN:** príčina udalosti sa odkrýva pri manipulácii so zariadením, nie iba čítaním textu; obnovenie elektriny zmení trasu či riziko.
- **Veža a návrat:** hráč pozná les, ale jeho interpretácia zvukov sa zmenila; posledná voľba odpovedať alebo mlčať má konkrétny, viditeľný dôsledok.
- **Voliteľné lokality:** jazero, tábory a odľahlé chaty ponúknu odlišnú stopu, užitočný nástroj alebo alternatívnu trasu, nie povinné umelé obchádzky.

## 5. Hrateľnosť, ktorú doplniť
Základná slučka: **preskúmaj → objav stopu → posúď riziko → vyhni sa hrozbe alebo ju odlákaj → vyrieš fyzický problém → odkrývaj príbeh → vydýchni si.**

1. Skrčenie a pomalá tichá chôdza; materiál povrchu mení hluk. Čitateľné reakcie entity na skutočný podnet.
2. Úkryty v skrini, pod stolom či za prekážkou. Nie absolútna neviditeľnosť; ak entita videla vstup, môže ho preveriť. Vyhnutie sa hrozbe musí byť reálne možné aj v sólo režime.
3. Obmedzené odlákavacie predmety (kameň, fľaša), ktoré vytvoria zvuk tam, kde dopadnú. Nie nekonečné spamovanie.
4. Fyzické interakcie s jasnou logikou: zastrčená závora, poškodená poistka, ručný mechanizmus, mapa s nájdenou stopou. Riešenia viazať na prostredie a dôvody v príbehu, nie náhodné kódy a zber desiatok predmetov.
5. Denník dôkazov s fotografiou/poznámkou alebo pôvodnou zvukovou nahrávkou; ukazuje, čo už hráč pochopil, nie neustále šípky.
6. Napätie v cykle: pokoj → neurčitý signál → nepravidelná hrozba → krátka kríza → úľava. Entita smie byť dlhší čas neprítomná. Eventy rozdeľovať podľa scén, neprehrávať opakovane pri pohybe tam a späť.
7. CO-OP rozšírenie vybraných logických situácií (jeden drží svetlo, druhý manipuluje s predmetom; upozornenie na hrozbu). Nevynucovať druhého hráča v sólo kampani.
8. Obtiažnosť, jas, prístupné ovládanie; režim príbeh môže znížiť tlak entity bez zrušenia atmosféry.

Zatiaľ nepridávať veľký crafting, systém hladu/smädu, strelné zbrane, desiatky nepriateľov, rozsiahle nové mapy ani skokové strašenie na každom kroku. To by odvádzalo od kvality základného zážitku.

## 6. Porovnanie s prístupmi štúdií (primárne zdroje)
- **Frictional Games / SOMA:** príbeh a interakcie majú byť súčasťou sveta, strach potrebuje kontrast, hádanky nemajú iba predlžovať čas. [Princípy dizajnu](https://frictionalgames.com/2013-12-the-five-foundational-design-pillars-of-soma/), [lekcie z hororu](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/), [otázky k SOMA](https://frictionalgames.com/2015-09-top-three-questions-about-soma/).
- **Bloober Team / Blair Witch:** les a konkrétne vyšetrovanie nezvestného človeka sú centrom skúsenosti. Nie je to mobilný benchmark; je to relevantná referencia identity lesného hororu. [Oficiálna stránka](https://www.blooberteam.com/blair-witch-game).
- **Keplerians / Ice Scream a Evil Nun:** mobilné horory používajú skrývanie, hádanky, únik a rozdielne miesta/difficulty. Hráč má dôvod zostať na mieste a plánovať, nielen utekať. [Ice Scream](https://keplerians.com/ice-scream/), [Evil Nun](https://keplerians.com/evil-nun/).
- **DVloper / Granny:** mobilná hra priamo stavia na hluku, úkrytoch a úniku. [Oficiálny popis](https://play.google.com/store/apps/details?id=com.dvloper.granny).
- **Creative Assembly / Alien: Isolation:** pocit hrozby vzniká prepojením zmyslov protivníka, sveta a zvuku; existuje aj plná mobilná verzia s prispôsobeným dotykom od Feral. [GDC Building Fear](https://www.gdcvault.com/play/1021852/contactUs), [Feral Android/iOS](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/).
- **Frictional – zvuk:** odlišné prostredia, materiály, priestor a kontrast sú základ. [SOMA Behind the Sound](https://frictionalgames.com/2015-09-soma-behind-the-sound/), [svetlo a tma](https://frictionalgames.com/2009-11-the-struggle-between-light-and-dark/).
- **The Level Design Book:** orientáciu podporujú kompozícia, siluety, viditeľné ciele a autorsky navrhnutá trasa, nie len tabule. [Layout](https://book.leveldesignbook.com/process/layout), [Wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding), [Environmental storytelling](https://book.leveldesignbook.com/process/env-art/storytelling).
- **Unity – optimalizácia mobilného 3D:** predpečené osvetlenie, LOD, zdieľané materiály a obmedzenie dynamických tieňov. Ide o prenesiteľné princípy, nie dôvod meniť náš Three.js engine. [Mobilná grafika](https://unity.com/how-to/mobile-game-optimization-tips-part-2), [mobilné osvetlenie](https://unity.com/how-to/optimize-lighting-mobile-games).

Náš návrh vychádza z verejne popísaných dizajnových princípov; netvrdíme, že poznáme interný kód komerčných hier, ani ich nekopírujeme.

## 7. Produkčný plán v blokoch
**Fáza A (P0) – prvých 10–15 minút ako hotová ukážka kvality.** Chodník → Podhorie → most/prvý vstup do podzemia. Zjednotiť art direction (vlhký karpatský les, zaprášené opustené interiéry, tlmená paleta, kontrast teplého a studeného svetla). Vytvoriť originálnu alebo riadne licencovanú sadu GLB assetov, opotrebovaných textúr a zvukov. Urobiť jednu príbehovú miestnosť s dôkazmi, jednu fyzickú hádanku, jeden prirodzený kontakt s entitou, možnosť vyhnutia/odlákania, pokojovú fázu. Nie umelé natiahnutie chôdze. Predĺženie len hodnotným obsahom.

**Fáza B – zvyšok existujúcej mapy.** Preniesť schválený vizuálny štandard na vežu, dedinu, jazerá, tábory, lesné zóny; unikátne dominanty a interiéry; následne jaskyne, baňu, LUMEN a bunker. Prepojiť všetky významné lokality s príbehom alebo vedľajším objavom.

**Fáza C – zážitok a dokončenie kampane.** Prepojiť fyzické hádanky, stopy, zvuk, postupové checkpointy, entity a oba závery. Zjednotiť menu/HUD, prístupnosť a nastavenia. Otestovať každú trasu s obmedzenými batériami a bez povinného súboja.

**Fáza D – mobilná a CO-OP kvalita.** Reálny Android test, vrátane tepla, RAM, plynulosti, dotyku a dlhšej relácie; dva fyzické telefóny pre produkčný PeerJS/WebRTC, obnovu po výpadku, dvere, predmety, zásah, záchranu a záverečné rozhodnutie. Neoznačovať za hotové len na základe simulovaného relé.

### Grafická stratégia bez zbytočného výkonového dlhu
- 3 úrovne detailu pri vegetácii a objektoch, opakovateľné materiálové atlasy (orientačne 512–1024 px), instancing s variantmi. Používať správnu mierku, normály/baked AO, drsnosť materiálov a siluetu skôr než bezhlavé zvyšovanie polygónov.
- Predpekané kontaktné tiene pre statické stavby, voliteľné lokálne dynamické tiene na vyššom profile; obmedziť prekrývajúce sa priehľadné plochy.
- Nový asset musí mať zdroj/licenciu, záznam rozpočtu, LOD a kolízny proxy model. Žiadne platené zdroje bez súhlasu.
- Cieľ (zatiaľ neoverený): stabilných 30 FPS na slabšom mobilnom profile, 60 FPS preferované na POCO. Zmerať 95. percentil času snímky, pamäť a dlhodobý výkon, nie len priemerné FPS.

### Brána kvality pred rozširovaním sveta
1. Pred/po screenshoty v rovnakých kamerách: chodník, Podhorie, interiér, most, jaskyňa. Nový vizuál pôsobí ako jeden svet aj s vypnutou baterkou, protagonista sa vie orientovať.
2. Prvý nezávislý hráč vie vysvetliť prečo je v lese, čo sa snaží dosiahnuť a čoho sa bojí. Neplní len textové príkazy.
3. V úvode sa dá zmysluplne skúmať, riešiť a unikať; najmenej jedna bezpečná cesta bez zranenia, žiadne zaseknutie ani nevyhnutné neustále utekanie. Žiadne opakované eventy pri otáčaní kamery.
4. Automatické regresie trasy, predmetov, kolízií, animácie, zmyslov entity a save/checkpointu; viditeľná verzia buildu a mobilný debug scenár pre každú kritickú zmenu.
5. Android výkon a čitateľnosť; vizuálna spätná väzba je rovnako dôležitá ako zelené testy. Nepokračovať do ďalšej oblasti, kým integračný blok nespĺňa tieto kritériá.

**Odporúčanie:** Najprv jedna kvalitná, ucelená časť existujúceho sveta. Až keď bude vyzerať a hrať sa ako horor, použijeme jej štandard na ostatné zóny. Audit nemení zdrojový kód ani schválený príbeh.
