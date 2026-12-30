# FOREST FLOW PASS 09 — plynulejší les počas chôdze

Dávid hlásil, že stromy pri približovaní náhle menia vzhľad. Reprodukcia v skutočnom Three.js rendereri: pri zmene vzdialenosti o 5 cm cez pôvodné hranice 13 m, 29 m a 72 m sa náhle zmenilo 65,75 %, 47,35 % a 100 % pixelov siluety testovaného stromu. Príčina: tvrdé prepnutie troch geometrických úrovní a hranice vykresľovania, rozdielne generovanie konárov, aktualizácia CPU až po 2 m.

## Oprava
- Úrovne detailu sa prekrývajú: na mobile 9–17 m a 24–34 m, na desktope 18–30 m a 45–65 m. GPU počíta plynulý prechod podľa skutočnej polohy kamery každý snímok. Komplementárna maska zachováva depth write, nezavádza zoradenie priehľadných objektov.
- CPU fond inštancií má rezervu 2,01 m na každej strane prechodu, takže pri presune medzi jeho aktualizáciami nechýba žiadna potrebná úroveň. Vzdialený les plynule mizne v posledných 10 m vykresľovacieho dosahu namiesto skoku.
- Konáre sú podmnožiny rovnakej deterministickej koruny; stredná a vzdialená úroveň zdieľajú mierku siluety každého variantu. Pozície, rozmery, kolízie, príbeh a AI ostávajú bez zmeny.

## Overenie
- Rovnaký reprodukčný test po oprave na mobile: 3,71 % (13 m), 1,13 % (29 m), 0 % (72 m). Suchý strom: 7,68 %, 1,59 %, 0 %. Desktop: 3,55 %, 0,72 %, 0 %. Všetkých 9 prechodov pod 10 %; maska môže byť viditeľná ako jemný raster počas prechodu, ale neprepína celý model naraz.
- 256/256 Node testov; kompletná syntaktická kontrola. 20 reálnych WebGL mobilných záberov pod 60 000 trojuholníkov / 140 draw calls, úvodný chodník 54 868 / 127, les 36 010 / 55. Mierny nárast geometrie len počas prechodov. Nie meranie FPS na fyzickom Androide.
- Kompletná kampaň prešla 1 125 m, 26 interakciami, 8 dôkazmi, 4 príbehovými cue a oboma koncami; 146 744 dosiahnuteľných buniek, žiadna chýbajúca lokalita/blokujúca brána alebo spotrebný predmet. Audio a checkpoint prešli.
- Reprodukcia: python tools/check-valley.py <three-dir> <chromium> --forest-lod. Ďalej mobilný playtest, doladenie výkonu a vizuálu korún podľa spätnej väzby. Nasledujúce plánované bloky: vodné lokality, optimalizácia animovaného GLB entity.
