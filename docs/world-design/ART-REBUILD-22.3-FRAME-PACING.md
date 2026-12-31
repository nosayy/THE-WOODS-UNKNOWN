# 22.3 – plynulé otáčanie a príprava shaderov

**Fyzické meranie 22.2 (POCO X7 Pro):** 52,49–61,72 FPS, P95 27–32,4 ms,
75–157 draw calls, 56–114k tris, DPR 1,15×. Používateľ potvrdil trhanie pri
otáčaní. Cieľ je P95 16–18 ms na jeho telefóne, nie iba priemer FPS.

## Diagnostika
V identických otočkách v softvérovom WebGL sme oddelili CPU aktualizáciu
sveta, les, podrast a odosielanie renderu. Pri 22.2 program count rástol
pri prvom náhľade na nevidené materiály: veľké špičky vykreslenia sa
zhodovali s novým programom. Kandidát s odstránenými duplicitnými
shader variantmi potvrdil názvy ďalších problémových programov:
woods-watershed-flow a woods-weathered-deck, plus jeden štandardný
materiál v osade. Čas kompilácie v softvérovom Chromium nie je
meraním hardvérového POCO GPU.

## Zmeny bez zmeny obsahu
- Konzervatívny rozsah obnovy vegetácie na mobile teraz 15° vodorovne
  a 9° vertikálne s rovnako rozšíreným ochranným kužeľom. Pohybový
  prah ostáva približne 2 m. Blízke stromy sa nikdy nestrácajú pri otočke.
- Viditeľné inštancie zachovávajú nemenné sloty; zapíšu iba zmenené
  matice a farby. Neodoslané rozsahy sa zlúčia, aby nedošlo k strate
  údajov pri neviditeľnej dávke. Bounds sa prepočítajú iba keď sa zmení
  obsadenie alebo počet. Podrast znovu používa statické transformy a
  farby bez tvorby dočasných objektov pri každom výbere.
- Všetky založené LOD úrovne zdieľajú materiál, rozdiel je iba geometria.
  Nevytvárajú sa tri identické shader varianty.
- Pri státí a otáčaní sa nepreberajú všetky statické stavebné a
  terénne dávky. Animované efekty, svetlo a živé objekty ďalej aktualizujú.
- Pri načítaní sa najskôr pripraví lokálny les/podrast a HDR a až potom
  skutočné shader varianty pre herné svetlo. Následný krátky
  jednorazový prewarm skutočným vykreslením blízkych scén prejde aj vodu
  a drevené stavby; počas prípravy je viditeľný nepriehľadný loading
  panel a beží bez hernej simulácie. Znížené rozlíšenie platí iba
  počas tejto prípravy; normálny zvolený profil sa obnoví.
- Debug ?debug=perf&stages=1 zobrazí W/R P95 CPU sveta a odoslania
  renderu. Nie sú to priamo časy GPU. Poskytuje dôkaz pri ďalšom meraní
  na fyzickom zariadení.

Nemení sa grafická paleta, textúry, trvalé grafické profily, fyzika,
príbeh, sieť ani dotykové ovládanie.

## Porovnanie CPU aktualizácie sveta pri otočke (pred teplým kreslením)
| zóna | 22.2 P95 ms | kandidát P95 ms |
|---|---:|---:|
| Les | 6,6 | 2,4 |
| Tábor | 1,7 | 1,1 |
| Osada | 1,2 | 0,9 |

Všetky druhy viditeľných stromov a stálych objektov zachované.
Počet shader programov po prejdení všetkých 3 zón klesol zo 124 na 121
už pred prípravou správnych programových variánt. To nepreukazuje
samostatne P95 na telefóne.

## Overenie jednorazového teplého vykreslenia
Meranie 24 snímok otočky pri každej zóne, rovnaké kamery a DPR 1,15×.
Pri 22.2 prvé zobrazenie vody a drevených materiálov vytváralo nové
programy. Samotné predkompilovanie zjednotilo programy (86 vo všetkých
zónach), ale ojedinelé oneskorenie prvého **draw** stále existovalo.
Teplé vykreslenie reálnych scén presunulo túto prácu do načítania.

| zóna | P95 CPU sveta 22.2 → 22.3 | P95 CPU celej snímky 22.2 → 22.3 |
|---|---:|---:|
| Les | 6,6 → 1,6 ms | 12,8 → 6,4 ms |
| Tábor | 1,7 → 1,1 ms | 10,5 → 13,6 ms |
| Osada | 1,2 → 1,0 ms | 18,6 → 17,4 ms |

V lese maximálny CPU čas otočky klesol z 1736,6 ms (prvá kompilácia
v softvérovom rendereri) na 7,4 ms. Tábor nebol rýchlejší vo všetkých
metrikách. V osade ostala ojedinelá špička prvého kreslenia aj s
pripravenými programami, preto sa rozšíril štartovací výhľad.
Tieto hodnoty nie sú hardvérové FPS ani potvrdenie P95 na POCO;
reálnu plynulosť musí potvrdiť telefón.

Po doplnení širšieho krytia osady: opakovaná 24-snímková otočka
P95 CPU 11,2 ms, maximum 12,4 ms; žiadny novo vytvorený shader program.
Všetky WebGL skúšky prebehli bez JS/WebGL chýb. Diskrétny softvérový
benchmark je dôkazom presunu prvotnej práce do prípravy, nie FPS na POCO.
Pri 22.3 zostáva najvyšší profil a jeho dynamický rozpočet rozlíšenia
rovnaký ako pri 22.2.

## Regresie pred nasadením
- 615 jednotkových testov prešlo, syntax a importmap/predator entry voči
  zdrojom sú aktuálne.
- Opakovaná skutočná herná trasa seed 4, Survival: 6 697 simulačných
  snímok, 1 102,52 m, všetkých 12 dôkazov, 65 HP, koniec „Spojenie
  ukončené“, bez JS chýb.
- Dve samostatné Chromium relácie, lokálny CO-OP relay: pohyb,
  inventár, rádio, zvuky, dvere, indície, skrýše, pasce, útok,
  oživenie, LUMEN, koniec a reconnect úspešné. Verejná signalizácia
  a fyzické telefóny sú naďalej samostatné overenie.
