# Art pass 01 — les a Podhorie
Nadväzuje na HORROR-QUALITY-AUDIT.md. Prvý implementačný blok: vizuál bez zmeny schválenej geometrie mapy, kolízií, ukladania alebo kampane.
- [x] Deterministické rôznorodé koruny, konáre a kôra, tri úrovne detailu a spoločná textúra; test limitov, reprodukovateľnosti a polohy.
- [x] Pri zemi jemné paprade, lesná podstielka, obrastené stromy; nezmeniť existujúci seed rozmiestnenia prekážok.
- [x] Podhorie: materiály stien, podlahy, dverí, rádio a dosky, stlmené nefunkčné okná; bez kolidujúcich dekorácií v dverách.
- [x] Nočná paleta a zjemnenie baterky bez zmeny kužeľa detekcie AI. Pôvodný mapový podklad ostáva zachovaný.
- [x] Node regresie a reálne zábery v Chromium pred/po. Pri zlom výsledku upraviť konkrétne materiály a geometriu.
- [x] Priamy commit s verziou a dokumentáciou. Až ďalší blok dopĺňa hrateľné skrývanie, odlákanie a príbeh.

## Overenie
- 224/224 Node testov; kompletná syntaktická kontrola.
- Mobilný Chromium/SwiftShader: chodník 50 180 trojuholníkov / 133 draw calls, les 30 528 / 53, Podhorie 35 636 / 88, veža 39 742 / 50, jaskyňa 16 744 / 70. Všetky zábery spĺňajú existujúci limit 60 000 / 140. Nejde o meranie FPS na Androide.
- Reálny browser campaign audit: 146 747 navštívených buniek, žiadna nedostupná lokalita ani zablokované predmety, 1 073 m trasy, 22 interakcií a 7 dôkazov vrátane oboch záverečných volieb; uloženie/obnova prešli. Dotykový fullscreen debug a scenáre takisto prešli.
- Renderované porovnanie: drevené steny a dvere v interiéri teraz majú špáry, kresbu, fľaky; les má nepravidelné textúrované vetvy, tri varianty, vzdialené koruny a tmavšiu, menej sýtu paletu. Fyzická mapa je vyblednutý poľný výtlačok bez zmeny originálu.
- Zmeny sú prvý výtvarný pass, nie finálna realistická grafika. Najbližší blok: dôveryhodné 3D príbehové vybavenie Podhoria a úvodné situácie (skrývanie, odlákanie, fyzická hádanka), následne originálne alebo riadne licencované kvalitnejšie modely a materiály. Overiť mobilný výkon na fyzickom zariadení.
