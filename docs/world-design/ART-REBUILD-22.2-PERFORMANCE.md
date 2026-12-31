# 22.2 – mobilný výkonový režim a verziovanie

Reálne POCO snímky po 22.1 odkaze: 16,95 / 20,67 / 30,27 / 34,03 / 32,13 FPS,
všetky 1,6×. 43–218 draw calls, 71–169k tri. Nie je isté, že prehliadač
spustil nový JS: GitHub Pages vrátil Cache-Control: max-age=600 na
src/ui/graphics-settings.js, pričom URL predchádzajúcich modulov boli rovnaké.
Zároveň algoritmus 22.1 resetoval meranie pri každej stredne rýchlej snímke,
čo sa reprodukovalo s cyklom 18/55/55 ms.

- Generovaný importmap používa 12-znakové SHA-256 revízie jednotlivých JS
  modulov, samostatne aj URL boot skriptu a CSS. Zmena zdroja znamená
  inú URL bez potreby ručného čistenia cache. Testovacia stránka si zachováva
  oddelené ukladanie a loader.
- Vysoký mobilný profil začne na 1,15×, cieľ ostáva 1,6×. Pri pomalej
  snímke sa už dôkaz záťaže nestratí okamžite pri ďalšej strednej snímke;
  pri preukázanej rezerve sa rozlíšenie aj detaily vracajú.
- Wetness shader nepočíta strešnú expozíciu pre suché alebo listové fragmenty;
  filmové zrno používa lacnejší aritmetický hash. Materiály, farby, hmla,
  herný stav, ovládanie a príbeh zostávajú.
- FPS pás zobrazuje skutočnú verziu grafického modulu (22.2), nie iba HTML.
  Mobilná verifikácia po nasadení je stále potrebná.

609 jednotkových testov prešlo. Kontrola generovania hashov aj oddelenej
testovacej stránky prešla. Fyzické FPS neodhadujeme zo SwiftShader.

Prehliadačový smoke: 198 zaznamenaných JS požiadaviek, všetky src moduly
s revíziou URL; skutočná herná relácia na emulovanom dotykovom prehliadači.
Vysoký štartoval 1,15×, syntetický prúd 50 ms snímok prepol DPR na 0,96×
a zhodoval sa s renderer.getPixelRatio(); dynamický tieňový priechod
vypnutý. Bez JS/WebGL chýb.
