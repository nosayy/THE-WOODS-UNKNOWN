# LUMEN ART PASS 08 – bunker, archív a laboratórium

## Zmeny
- Pôvodný pôdorys, interakčné ID, prístupová karta, brána, záznamy, núdzový rozvádzač, terminál a výstup zostávajú na pôvodných miestach. Žiadne nové povinné kroky kampane.
- Vlhký betón, znečistená podlaha, hrdzavejúce kovové plochy: vlastné deterministické bezšvové textúry, UV v reálnej mierke. Priechod má škáry, odvodňovacie drážky, káblové vedenie, kryty svietidiel a orientačné označenia.
- Archív a kancelária dostali skutočné pracovné plochy, zásuvky, čitateľné slovenské štítky a dokumenty s existujúcim príbehom. Brána má vedenia a pohyblivé výstuhy na pôvodnom pivote.
- Laboratórium má pracovné stoly s prístrojmi, dve podopreté pozorovacie komory (jedna poškodená), rozvádzač a stojan terminálu. Skutočná posledná správa sa stále odomyká až po obnovení napájania.
- Päť svietidiel sa mení z tlmeného núdzového svetla 2,1 na chladnejšie svetlo 9,2. Existujúci mobilný light pool nevyžaduje ďalšie aktívne shaderové sloty. Príbehový výpadok tlmí aj reálne svetlo a potom ho obnoví. Terminál pred napájaním nemá svietiaci text; po napájaní ukazuje originálnu obrazovku archívu.
- Baterka v bunkri reguluje iba vykresľovaný kužeľ podľa zásahu najbližšieho nepriehľadného povrchu (do 2,65 m); vzdialené objekty zostávajú rovnako osvetlené. Nabíjanie, spotreba aj logika detekcie entity sa nemenia. Textúry a grafika sú procedurálne originálne, bez externých assetov.
- Debug: tri nové mobilné náhľady (vstup, archív, laboratórium), bez zmeny postupu.

## Overenie
- 254/254 Node testov a JS syntax.
- Reálny Chromium/WebGL touch 640 × 360: 20 záberov, všetky <= 60 000 trojuholníkov / 140 draw calls. Príklady: vstup 7 018/94, kancelária 6 966/88, výskumná sála 6 804/72, zažatý terminál 4 846/21. Blízky kužeľ terminálu klesol z približne 138 na 9; vzdialený 137–139. Vizuálne porovnané screenshoty pred a po (bez tvrdenia FPS na telefóne).
- Kompletná kampaň prešla 1 125 m, 26 interakciami, 8 dôkazmi, 4 príbehovými cue a oboma koncami; 146 744 dosiahnuteľných buniek, žiadna chýbajúca lokalita/blokujúca brána alebo spotrebný predmet. Test kontroluje aj skutočné svietidlá a terminal map pred/po napájanie a po výpadku. Fullscreen dotykové debug tlačidlá prešli.

## Ďalej
Vizuál stále nie je finálny komerčný art. Zlepšiť detaily a fyzické kolízie pri zvyšných pôvodných nekolíznych dekoráciách, vodné lokality, kontrast baterky aj v ostatných zónach, optimalizovať GLB entity bez poškodenia jej piatich animácií. Overiť dlhodobý výkon a priamy CO-OP na dvoch Androidoch.
