# OBJECTIVE PASS 11 — ciele, ktoré dôverujú hráčovi

Dávidovi pôsobili pôvodné úlohy ako neustále detské príkazy. Cieľom je zrozumiteľný psychologický horor, nie výukový zoznam pokynov.

## Prieskum primárnych zdrojov
- [Frictional Games: The Five Foundational Design Pillars of SOMA](https://frictionalgames.com/2013-12-the-five-foundational-design-pillars-of-soma/) — hráč má premýšľať nad situáciou a orientovať sa vo svete, nielen nasledovať neustále pokyny. Prispôsobenie: stručný zámer na HUD, indície v prostredí a podľa potreby v detailoch.
- [Frictional Games: 4-Layers, A Narrative Design Approach](https://frictionalgames.com/2014-04-4-layers-a-narrative-design-approach/) — bezprostredný cieľ patrí do kontextu príbehu a má vysvetľovať, prečo hráč koná. Prispôsobenie: kapitola/lokalita a zámer, nie mechanická postupnosť.
- [Alien: Isolation, oficiálny manuál Feral Interactive](https://feralinteractive.com/en/manuals/alienisolation/1.0.1/mas/) — aktuálny cieľ a jeho lokalita sú dostupné cez mapu, osobitne od bežného pohľadu. [Feral mobilná verzia](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/) kladie dôraz na prispôsobené dotykové rozhranie.
- [PlayStation: Resident Evil 2 – tipy pre hráča](https://blog.playstation.com/archive/2019/01/25/14-expert-tips-to-help-you-survive-your-first-few-hours-with-resident-evil-2-out-today-on-ps4/) — pomoc s orientáciou a zamknutými prístupmi je dostupná na mape. Naše detaily sú obdobná vrstva dobrovoľnej pomoci, nie kópia cudzieho textu ani používateľského rozhrania.

## Implementované
- Všetkých šesť stavov úvodu a desať míľnikov príbehu dostalo stručný cieľ v prirodzenej slovenčine, názov lokality a samostatnú stopu. Príklady: „Preskúmať opustený tábor“, „Zistiť, kam vedú stopy“, „Objasniť výskum projektu LUMEN“.
- Hádanka v chate má pevný zámer „Dostať sa do skladu“ až po otvorenie skladu; voliteľná stopa sa aktualizuje podľa kufríka a kľúča, nie automatický návod po každom kroku. Správcov zápis znie ako osobná poznámka. Archív a voliteľný cieľ batérií sú stručnejšie.
- HUD zobrazuje bežne len lokalitu a cieľ. Tlačidlo Detaily (na PC H) odhalí stopu a voliteľné zásoby. Pri zmene cieľa sa opäť zavrie. Na úzkom mobile panel končí pred stredom obrazovky. Doterajšie výstrahy a interakčné tlačidlá bez zmeny.
- Žiadne nové podmienky postupu, žiadna zmena ID, poradia, inventára ani sieťového protokolu. Starý uložený text sa obnoví podľa ID na nové znenie.

## Overenie
- 261/261 Node testov a kompletná syntaktická kontrola. Regresia pre stručné texty, skryté podrobnosti, stav hádanky a staré uloženia.
- Dve dotykové rozlíšenia 640 × 360 a 844 × 390: skutočné otvorenie a zatvorenie detailov, zmena po prečítaní zápisníka, stresová kombinácia 16 HUD prvkov bez prekrytia, blokovania zameriavača a nedostupných tlačidiel. Desktop H funguje pri skutočnom pointer lock.
- Kompletná kampaň prešla 1 127 m, 26 interakciami, 8 dôkazmi, 4 príbehovými cue a oboma koncami, vrátane kontroly všetkých zmenených hlavných cieľov. 146 737 priechodných buniek bez blokujúcich brán alebo predmetov. Dotyková hádanka a obnova checkpointu fungujú.
- CO-OP v dvoch Chromium reláciách cez lokálne relé: host aj hosť zhodne zobrazili cieľ a stopu po nájdení záznamu aj po sklade; po opätovnom pripojení sa zachoval zdieľaný stav. Regresie súvisiace s inventárom, entitou a oživením prešli. Dva fyzické Androidy cez internet naďalej neoverené.

Ďalší blok: fyzicky umiestnené spotrebné predmety, potom voda a optimalizácia animovaného modelu entity.
