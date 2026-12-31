# 22.1 – mobilný hotfix výkonu

Dôkaz z fyzického POCO X7 Pro pre 22.0: 19,85 FPS, p95 52,8 ms,
203 draw calls, 165 tisíc trojuholníkov, DPR 1,6; používateľ uviedol
rozsah 12–20 FPS. Toto je regresia proti jeho predchádzajúcim 116–120 FPS
(51–76 DC a 38–63k tri). Porovnanie nie je identická kamera.

Izolovaný A/B v softvérovo vykresľujúcom Chromium pri pevnej kamere
v lese: bez dynamických tieňov medián synchronizovaného renderu 3,3 ms
oproti 8,8 ms s tieňmi (tri vzorky, nie benchmark telefónneho GPU).
Dynamický tieňový priechod je preukázateľne drahý. HDR, textúry, modely,
materiály, farebnosť a hmla zostávajú zachované.

- Mobilné Vysoké: dynamické tieňové mapy vypnuté; kontaktné tiene,
  osvetlenie, geometria a HDR zostávajú. PC Vysoké má pôvodné tiene.
- Pomocný governor chráni aj manuálne mobilné profily pri dlhom
  prekročení 29 ms: rozlíšenie klesá po stupňoch s hysteréziou;
  kvalita sa po trvalej výkonovej rezerve vracia. Nezapisuje iný
  zvolený profil do úložiska. Pri druhom stupni sa zníži vzdialený
  geometrický detail a nákladný planárny odraz; základný vodný shader
  a lokálne odlesky zostávajú.
- Výstup debug zobrazuje skutočné dynamické DPR aj zvolený cieľ v dátach.
- Žiadne úpravy mapovej fyziky, predátora, postupu, siete, ovládania
  ani herného obsahu.

607 jednotkových testov prešlo. Fyzický mobilný výkon po hotfixe musí
overiť používateľ, neprezentujeme SwiftShader ako zariadenie POCO.

Kontrola rovnakej kamery pri tábore (reálna WebGL scéna, 12 snímok
v každej verzii, DPR 1,6): 218 → 198 draw calls (-9 %),
156 760 → 136 547 trojuholníkov (-13 %), rovnaká scéna a HDR,
bez JS/WebGL chýb. Medián softvérového renderu bol v oboch 6,3 ms;
nie je dôkazom zlepšenia FPS na telefóne. Mobilný governor sa aktivuje
až pri súvislom prekročení rozpočtu, ktoré tu nebolo reprodukované.
