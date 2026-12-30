# THE WOODS: UNKNOWN — návrh mapy sveta

**Stav:** prvý koncepčný návrh, nie schválený finálny level.  
**Rozmer:** 600 × 600 m (0,36 km²).  
**Súradnice:** IluMap v metroch; sever je záporné Y. V Three.js sa mapové Y mapuje na svetové Z.  
**Mierka:** 1 jednotka = 1 meter.

## Zámer

Hustý lesný survival horor pre dvoch hráčov. Mapa má byť čitateľná na veľkej mierke, ale pri pohybe má vytvárať neistotu: obmedzené výhľady, zalomené chodníky, zvukové orientačné body, prirodzené bariéry a niekoľko miest, ktoré hráč vidí skôr, než sa k nim dostane.

Nie je cieľom vyplniť 600 × 600 m rovnomerne objektmi. Hlavná trasa má byť zrozumiteľná, bočné lokality majú odmeňovať prieskum a medzi nimi majú byť úseky lesa, ktoré vytvárajú napätie.

## Existujúce kotvy z aktuálnej scény

Tieto súradnice sú prevzaté zo súčasného `src/main.js`, nie vymyslené:
- **Chata:** (0, -37), podľa `cabin.position`.
- **Jaskyňa:** približne (-24.4, -34.2), podľa polohy podlahy a komory.
- **Bunker/Laboratórium Lumen:** (-61, -34.2), podľa stredu podlahy bunkra.
- **Signálna veža:** (0, -85), podľa `signalMast.position`.
- **Východisková kamera:** (0, 1.68, 11); nie je to potvrdený finálny spawn bod.

Tieto body sú označené `slice`. Ich okolie sa môže pri redizajne meniť; samotné príbehové väzby a identita lokalít sa nesmú stratiť bez osobitného rozhodnutia.

## Prvý návrh geografických oblastí

1. **Severný hrebeň** – vyvýšený skalnatý chrbát, ktorý uzatvára severný horizont a poskytuje čiastočné výhľady na les.
2. **Západný hustý les** – najneprehľadnejšia časť, stará ťažobná trasa, jaskyňa a opustený drevorubačský tábor.
3. **Východný starý les** – hustý, členitý les s pozorovateľňou a alternatívnymi trasami.
4. **Stredná kotlina** – hlavný orientačný priestor okolo existujúcej chaty a signálnej veže.
5. **Južné rašelinisko** – nízky, vlhký terén, voda, úzke prechody a vzdialená chatrč.
6. **Západný lom** – otvorená, nebezpečne exponovaná lokalita s vysokými stenami a zatopenou časťou.

## Voda a pohyb

- Čierne jazero je výrazná západná vodná dominanta.
- Čierny potok odteká od jazera cez strednú kotlinu smerom na juhovýchod.
- Východný prítok tvorí ďalšiu prirodzenú bariéru.
- Prechody cez vodu musia byť zámerné: brod, lávka alebo obchádzka. Cesty sa nesmú náhodne križovať s riekou bez riešenia prechodu.
- Vodné línie a brehy sú zatiaľ koncepčné; presné koryto sa doladí až po výškovom návrhu terénu.

## Návrhová herná štruktúra

- **Hlavný vstup → chata:** úvodná trasa s postupným odhaľovaním lesa.
- **Chata → jaskyňa → bunker:** zachovaná existujúca príbehová os.
- **Chata → jazero:** bočná prieskumná trasa s výhľadom na vodnú dominantu.
- **Chata → východný les → pozorovateľňa:** dlhšia alternatívna trasa a vzdialený orientačný bod.
- **Chata → rašelinisko → chatrč:** neskoršia bočná oblasť s lávkou.
- **Zasypaná šachta, tábor a pamätník:** kandidáti na vedľajšie príbehy, dôkazy alebo zdroje.

## Poradie výstavby — záväzné

1. Dokončiť a schváliť celkový layout mapy.
2. Terén: výškový profil, hrebeň, kotlina, svahy, lom a mokraď.
3. Voda: jazero, potoky, riečne korytá, mláky, brehy a prechody.
4. Budovy a jaskyne: chata, vstupy, tábor, pozorovateľňa, šachta a podzemné priestory.
5. Stromy a vegetácia: úplne nový lesný ekosystém podľa biomov, terénu a viditeľnosti.
6. Kamene, korene, popadané kmene a drobné detaily.

**Žiadna etapa sa nesmie preskočiť ani obrátiť.** Stromy a dekorácie sa nezačnú prerábať pred schválením mapy, terénu, vody a architektúry.

## Stav značiek

- `slice` – lokalita už existuje v aktuálnom prototype.
- `idea` – nový návrh, ktorý ešte nie je schválený ani implementovaný.
- Súradnice nových bodov sú pracovné návrhové umiestnenia, nie existujúce herné objekty.

## Technické pravidlá

- `map-layout.json` je zdroj pravdy pre polohu oblastí a trás.
- `map-preview.svg` je odvodený vizuálny náhľad; neupravovať ho ručne bez zmeny JSON.
- ID lokalít sú stabilné a používajú sa aj v questoch a dokumentácii.
- Pred každou úpravou znovu načítať aktuálny JSON z GitHubu, aby sa neprepísali medzičasom vykonané zmeny.
- Návrh používa formát IluMap v1; editor: https://ilumetric.github.io/IluMap/


## SVG varianty mapy

- `map-preview-technical.svg` — technický vektorový plán odvodený z `map-layout.json`.
- `map-preview-illustrated.svg` — ilustrovaný vektorový koncept s terénnymi oblasťami, lesnými masívmi, vodou, cestami, lokalitami a legendou.

Oba sú pracovné vizuálne návrhy. Presné súradnice a herné prepojenia sú naďalej definované v `map-layout.json`; pred stavbou terénu sa musia návrhy zosúladiť.
