# CAMP ART PASS 10 — Tábor 04

Dávidovi pôsobili pôvodné dva osvetlené stojany so zápisníkom a kazetou ako náhodné rekvizity. Úvod teraz spája oba predmety do jedného opusteného tábora lesnej hliadky; existujúce predmety a trasa sa nemenia na inú kampaň.

- Plachtový prístrešok 5,7 × 7,7 m má prehnutú látku, švy, podpery, napínacie laná, osvetlený vstupný štít a závesný lampáš. Vedľa stojí ošúchaný uzatvorený spacákový stan, studené ohnisko s nepravidelnými kameňmi, debny, zrolovaná prikrývka, kanvica a skladacia stolička. Všetka grafika je originálna procedurálna a nízkopolygónová.
- Zápisník je na naklonenej pracovnej doske, kazetový záznamník na stole spojenia. Oba zachovávajú pôvodné x/z, CO-OP ID, evidenciu a interakčné polomery. Kontextové úlohy navigujú najprv do tábora, potom k nahrávke a po stopách do Podhoria. Texty príbehu a archív používajú rovnakú lokalitu. Hlavné rádio zostáva v Podhorí.
- Fyzické kolízie pri stĺpikoch, uzavretom stane, ohnisku, debnách a stoličke; existujúce stopy a prístup k obom stolom sú voľné. Starý checkpoint uprostred nového pevného predmetu sa presunie na najbližšiu bezpečnú stranu. Žiadne premiestnenie existujúcich batérií a lekárničiek.
- Tvar tábora vidno pred drobnými rekvizitami, svetlo hráča reguluje iba vykresľovaný kužeľ pri blízkych plochách a stolných rekvizitách, bez zmeny batérie alebo AI. Debug „Tábor 04: príchod“ neprepisuje postup.

## Overenie
- 258/258 Node testov a JavaScript syntax.
- 24 reálnych mobilných screenshotov Chromium/WebGL 640 × 360 spĺňa 60 000 trojuholníkov / 140 draw calls. Príchod do tábora 42 814 / 73, celok 38 132 / 72, stan 34 578 / 54, ohnisko 34 398 / 53, zápisník 40 604 / 84, štart 57 422 / 133. Porovnanie pred a po skontrolované vizuálne, nejde o meranie FPS na fyzickom Androide.
- Reálny browser prechod kampane 1 127 m, 26 interakcií, 8 dôkazov, 4 príbehové cue a obe rozhodnutia. Všetky ciele prístupné, 146 737 priechodných buniek, nový checkpoint vrátane starých pozícií pri tábore obnoviteľný. Úvodné texty, záznamy, stopy, podzemie, zvuk aj dotykový fullscreen debug prešli.
- Dve Chromium relácie cez lokálne relé: synchronizácia hráčov, predmetov, poškodenia, oživenia a návratu do hry prešli. Priamy internetový CO-OP na dvoch Androidoch stále vyžaduje hráčsky test.

## Ďalej
Prírodzene zakomponovať aj pôvodné vznášajúce sa lekárničky a batérie do fyzických úložných miest (zachovať ID checkpointov a progres), potom vodné lokality a GLB optimalizácia entity. Vizuál nie je finálny komerčný art.
