# THE WOODS: UNKNOWN — záväzný výtvarný backlog navrhnutý auditom 21.0

**Stav: žiadna úloha nižšie zatiaľ nebola implementovaná.** Vychádza z [auditu 21.0](VISUAL-AUDIT-21.md). P0 = bez splnenia neposúvame release; P1 = obsahový art štandard; P2 = posledné doladenie, nie ďalšie veľké funkcie. Všetky zmeny sú iba v prvej hre; samostatný návrh mobilného ovládania až po výtvarnej etape. Predvolený renderer Three.js/WebGL2, čistý statický web, žiadny povinný nový backend.

## A — Najprv dôkazový štandard a smer
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| A01 | P0 | Zmraziť referenčný commit a mapové/questové zmluvy | Uložiť existujúce mapové súradnice, kolízne kontúry, povinné interakcie, uloženie, protokol, aktérov a tri profily. Porovnať po každom bloku; nezmeniť Chapter 1 story, predator ani controls. |
| A02 | P0 | Výtvarná biblia: paleta, mierka a materiálové rodiny | Jedna súvislá vizuálna paleta pre les, podhorie, vodu, baňu, LUMEN; odlišná farebná teplota lokálne, rovnaké mierky trimov, čitateľnosť indícií. Mať 5 skutočných cieľových herných záberov, nie iba moodboard. |
| A03 | P0 | Vertikálny art prototyp na existujúcom svete | Tábor→chodník→drevený interiér→most. Najprv tieto štyri konkrétne kamery v troch profiloch, pred/po pri rovnakej polohe/rozlíšení; znovu prejsť existujúcim vstupom. Až keď je výsledok kvalitný, rozšíriť zásady na celú mapu. |
| A04 | P0 | Asset/scene budget každého zóny | Zmerať shadow/no shadow, real culling, +16 otočiek, warm vs cold, draw calls/tris a decoded texture estimates; fyzické POCO/Lenovo nie software FPS. Nesmie sa zameniť vyššie FPS za lepšie spravenú scénu. |

## B — Celý terén, vegetácia a voda
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| B01 | P0 | Mikroterén tábora, Podhoria, budov a brehov | Nahradiť vizuálny dojem plochých clearingov prírodnou členitosťou, depresie a koreňové výstupky, nezablokovať chodník. Zmerať 81,1 % camp flat vzoriek pred/po; zachovať fyzický floor parity; prípadná zmena heightfield je zdieľaná renderom a fyzikou. |
| B02 | P0 | Autorské skupiny stromov a svetlín | Odlišné zloženie druhov, 3 vekové/veľkostné vrstvy, mŕtve drevo, pníky a mladé stromy; zábery na Darkwood a hlavný les z 1, 5, 15, 30 m. Zachovať všetkých 7 832 existujúcich tree mounts a kolízie, nové vizuály nesmú predstierať blokovanie. |
| B03 | P0 | Podrast, ihličie, opad a poľná pôda | Husté skupiny pri kmeňoch a okrajoch, nie roztrúsená papraď; prechody pri pohybe bez viditeľného 23 m odrezania. Low/Balanced majú rovnaký vizuálny jazyk v lacnejšej geometrii, High viac detailov. |
| B04 | P1 | Horský pás a skalná geológia | Northern Ridges + Rocky Barrens: svah, výstupy hornín, sutina a vlastný materiál; nevyzerá ako hladký otvorený pieskový kopec s dekoračnými kameňmi. |
| B05 | P0 | Plynulé LOD a view-culling lesného detailu | Odmerať rovnaký strom pri 1/5/15/30/50 m pri 640×360 i 844×390 a otočke 180°. Minimalizovať screen-door a úplný pop; nerozšíriť vzdialenosti bez rozpočtu. |
| B06 | P0 | Breh a riečne koryto | Zjednotiť organické vizuálne plytčiny so skutočnou wet hranicou, nie zmeniť mapu. Deväť rezov po .25 m: 0 renderedOnly, existujúce mosty a mólo prejdú, bez nebezpečného nesúladu vizuál/fyzika. |
| B07 | P1 | Silent Lake, Twin Lakes, brehy Rybárskej osady | Každé jazero viditeľne odlišovať pri rovnakom svetle: tvar, okraj, reed/skalnaté nánosy, landmark a silueta. Nesmie len zmiznúť v rovnakej hmle. |
| B08 | P1 | Mokré drevo, kaluže a povrchový dážď | Fyzicky uveriteľné stmavnutie a odlesky, kaluže viazané na terén, menej opakujúca sa 18 m maska, žiadna nová modrá voda. Zachovať 256×144 probe, test dry/rain/Low/Balanced/High, interiér a reduced motion. |
| B09 | P1 | Zdrojové PBR vrstvy a makrotextúra zeme | Lesná pôda, chodník, breh, kameň; normal/roughness/AO v lineárnom priestore, vhodná mierka bez šumu a viditeľného dlaždicovania. Neprekresliť scan len ďalšou farbou. |

## C — Stavby a interiéry
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| C01 | P0 | Tábor 04 ako naozajstná lesná hliadka | Plachta, nosníky, laná/kolíky, stan, podložie, svetlo a predmety s logickým rozmiestnením; 3 pohľady + nočný dážď, prejde notebook/radio, nič neblokuje cesty. |
| C02 | P0 | Podhorie exteriéry a jednotlivé chýbajúce architektonické detaily | Domy odlíšiť tvarom fasády, rámy a spoje, patina, dvere, odkvap a strecha. Štítky/plot/zábradlie odstrániť ako čisté kocky, ale ponechať ich funkciu. |
| C03 | P1 | Osem timber interiérov podľa roly | Story predná izba/sklad, Rybári, boat, forest-service, ranger, quarters/workshop/provisions: konkrétne rozdielne usporiadanie a predmety. Render vstup + protismer, prejsť pôvodné dvere a úkryty. |
| C04 | P1 | Pivnica a podkrovie | Konštrukcia, uložený materiál, drevo, podlahy, vlhkosť a svetlo, bezpečne prejsť existujúce priechody a úkryty. |
| C05 | P0 | Mosty, mólo, ploty, smerové a mapové tabule | Stavebná logika (stĺp, spoj, klinec/skrutka, doska, hrana), sign readability z 3/12 m so svetlom. Pôvodný mapový obsah a umiestnenie nestratiť. |
| C06 | P0 | Vstupy Shadow Cave a Mine Cavern | Plynulý spoj so svahom namiesto položeného skalného portálu. Skutočná geologická vrstva, mokré pásy, koľaj, výdreva. Vstup/výstup a AI zachované. |
| C07 | P1 | Interiér bane a geologické detaily | Vrstvenie, praskliny, podlaha, výdrevné moduly, koľaje; ovládací kruh/kryštál rozpoznateľný. Všetky questové aktívne objekty a puzzle zachované. |
| C08 | P0 | Bunker/LUMEN exteriér a vnútorné technické moduly | Autentická výskumná architektúra, kov, poškodený betón, uskutočniteľné káblové trasy, štítky a dvere v zmysluplných zónach. Prehrať komplet LUMEN circuit, voľby a odchod. |
| C09 | P1 | Veža, servisný signál a plot | Kovové/drevené nosníky, prepojenia, schody/rebrík a reálne zábradlie; 2 exteriérové pohľady + výhľad z decku. Zachovať rebrík a návrat. |

## D — Postavy, animácie a detailné predmety
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| D01 | P0 | Viewmodel – rukavica, ruka, rukáv a baterka ako jeden kit | Reálna anatómia a úchop, vlhký textil, grip a správna optika. Pri státí, behu, skrčení, skoku, interakcii, liečení zachovať funkciu, reduced motion a kontrolu bez clippingu; bez zmeny vstupov. |
| D02 | P1 | Hero props story a bežné predmety | Radio/kazeta, notebook, batéria, first aid, kľúče, nástroj, západka, kryštál, modul, terminály, mechanická páka/koleso. Rovnaké item ID, collider/pozície; 0,8/1,5/4 m čitateľnosť so svetlom. |
| D03 | P1 | Spoluhráč – vlastný prirodzený model, skin váhy, textil | Opraviť rigidný dojem a kĺby pri blízkom Idle/Walk/Run/Crouch/Interact/Revive; silueta rozoznateľná od predátora aj bez baterky. Zachovať existujúce klipy/ID, protokol, polohu a svetlo partnera. |
| D04 | P0 | Predátor – zachovať dobrý originál | Žiadna výmena modelu, útokov, AI alebo animácií. Kontrola vzhľadu/LOD pri 3 a 12 m so svetlom aj bez; kontakt, útok, ústup v aktívnej hre. Prepal a clipping otestovať bez zmeny gameplay. |
| D05 | P2 | Prirodzený pohyb sveta | Jemný vietor, zvetraná látka a vegetačné reakcie iba vo výtvarnej vrstve; nerobiť novú simuláciu mechaník. Vypnutie/reduced motion podporené, žiadne prudké blikanie. |

## E — Svetelný dizajn, atmosféra a kvalita profilov
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| E01 | P0 | Svetlo podľa lokality, nie jeden závoj | Vlastné optické/scenárové farebné hodnoty les, tábor, voda, baňa, LUMEN; jedna konzistentná expozícia a jasná orientácia. Prejsť rovnaké kamery s baterkou aj vypnutou, bez plošného prepalovania. |
| E02 | P0 | Baterka a čitateľnosť kritických predmetov | 0,8/1,5/4/12 m kontrola na dreve, kove, štítku, papieri a partnerovi. Zachovať existujúci dosah gameplay svetla; povrch rozpoznateľný, rozlíšené hrany a text. Žiadne nové UI šípky. |
| E03 | P1 | Hmla, mokro a atmosférické vrstvy | Popredie/stred/pozadie, siluety orientačných bodov, jemná hmla so zmenou výšky a lokálnym charakterom. V tme nestratiť cestu alebo prechod. Žiadne nekontrolované drahé volumetrické efekty. |
| E04 | P0 | High/Balanced/Low rovnaký art smer | Tých istých 7 kamier v 3 profiloch: Low/Balanced dostanú ľahké, ale vizuálne zhodné novo navrhnuté siluety a materiály, High pridá detail/odraz/tieň. Auto mobile nevyzerá ako stará hra. |

## F — Výkon, testy a nasadenie
| ID | Priorita | Úloha | Overenie / hotovo |
|---|---|---|---|
| F01 | P0 | Shadow caster budget a lokálna viditeľnosť | Zmerať 16 otočiek a priame shadow ON/OFF; optimalizovať najmä baňu/Podhorie (max +65,6k tris/+76 calls). Zachovať kvalitný tieň pri blízkom objekte, bez prepadov pri zmene zóny. |
| F02 | P0 | Instancovanie po priestorových bunkách, LOD a culling | Selektívne aktualizovať viditeľné instance/caster pooly, nerenderovať celý objem pri otočke. Zmerať 0/90/180/270°, bez pop-in. Kontrolovať rast pamäte počas návratu do tej istej zóny. |
| F03 | P0 | Texture/asset životný cyklus a kompresia | Overiť cold/warm Low/Auto/High: dekódované mapy, requesty, pamäť a uvoľnenie; experiment s KTX2/ASTC/ETC fallbackom iba ak zachová gamma/normal mapy. Nevymazať archivované zdroje, nepribaľovať ich do budúcej release distribúcie. |
| F04 | P0 | Reálna hrateľná trasa a regresia | Kompletný seed4 journey začiatok→ending, 12 dôkazov a existujúci damage/AI; prejsť cesty, mosty/mólo, všetky vstupy, úkryty, puzzle, save/reload/reconnect. Dvaja browser klienti a potom dva fyzické mobily. |
| F05 | P0 | Kvalitný fyzický mobilný test | POCO 10 minút rovnaká trasa, otočky, voda, dažďa, interiér a CO-OP (60 FPS cieľ/p95 ~20 ms, 1% low ≥45); slabší tablet Low 30 FPS cieľ. Uviesť reálne výsledky a limity; žiadne tvrdenie o FPS z softvérového WebGL. |
| F06 | P0 | Výstup po kontrole, nie počas nej | Jedna krátka ukážka pred/po, verifikačný log, konkrétne zmenené bloky, schválené vizuálne brány. Najskôr testy, potom ci/Pages, overiť verziu a súbory na živom odkaze. |
| F07 | P2 | Správa vizuálnej knižnice | Evidovať pôvod, licenciu, formát, rozmer, LOD, GPU pamäť a využitie každého nového assetu. Nepoužívať cudzí chránený asset a neukladať zbytočné zdvojené runtime súbory. |

## Poradie a zastavovacie brány

1. A01–A04: kritické obrazové referencie, presné kamery, renderové, fyzické a vizuálne zmluvy.
2. B01–B05 + C01/C02 + E01/E02 prototyp v jednom ucelenom prechode; B06 a C05 most ako test rovnakého art jazyka. F01–F03 sú paralelná súčasť tej istej etapy, nie záplata na konci.
3. Po prijatí porovnania: všetky lokality B06–B09/C03–C09/D01–D05/E03–E04, po ucelených scénach. Každý blok má unifikovaný art, funkčnosť a výkon. D04 konzervatívne zachovať originál.
4. F04–F06: kampaň, CO-OP, fyzický Android, opravy zistených prekážok. Žiadny obchodný release, kým vizuál, výkon a ovládanie nie sú schválené.
5. Ovládanie je osobitná designová etapa po vizuálnom schválení. Neprepájať tento backlog s kapitolou 2.

Stop pravidlo: ak sa nový render nepodobá požadovanej kvalite, nepublikovať ho ako úspech na základe zelených testov. Nezvyšovať náhodne množstvo geometrií; vrátiť sa k vizuálnemu zloženiu scény a overiť fyzický render, až potom pokračovať.
