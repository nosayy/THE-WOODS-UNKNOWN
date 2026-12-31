# SUPPLY PASS 12 — fyzické zásoby

## Zmena
- Desať náhradných batérií a osem lekárničiek má konkrétne miesto: zásobovacie debny lesnej hliadky, tábor, sklad v Podhorí, truhlica správcu, servis pri veži, vstupy do bane a LUMEN. Zostalo pôvodné poradie identifikátorov `battery-N` a `first-aid-N`; presne tri batérie naďalej prispievajú k voliteľnej úlohe.
- Debny majú drevené veko, kovové pásy, štítky a pevné kolízie. Predmety sú zmenšené, stoja na povrchu bez levitácie, rotácie či vlastného bodového svetla. Lekárničky majú viditeľný kríž, okraj veka a rukoväť. Batéria odložená z inventára leží na zemi.
- Interakcia overuje vzdialenosť, podlažie, miestnosť a prekážky; neblokuje ju len vlastný držiak. Malé detaily majú obmedzený renderovací dosah, bez vypínania fyziky alebo zberu. Prehrávač, entita a staršie voľne odložené batérie v novom pevnom objekte sa pri obnovení posunú na najbližšiu voľnú stranu. Pôvodný stav zberu a inventár sa prenášajú podľa ID.
- Mobilný DEBUG → VIZUÁL PROSTREDIA → Tábor 04: zásoby: priamy vizuálny náhľad, bez zmeny príbehu.

## Overenie
- 263/263 Node testov a kontrola syntaxe. Nové testy pokrývajú stabilné ID, výšku podložky, voľné prístupy a migráciu fixných/dynamických pozícií.
- Chromium: všetky zásoby majú dosiahnuteľný prístup, skutočný zber batérie a lekárničky, zákaz dvojitého zberu, stav úlohy a obnovenie checkpointu. Celá kampaň prešla 1 126 m, 26 interakciami, 8 dokladmi, 4 atmosférickými udalosťami a oboma koncami; 146 721 priechodných buniek.
- 26 reálnych mobilných scén vrátane dvoch nových detailov: maximum 57 016 trojuholníkov a 125 draw calls pri softvérovom WebGL. Limit 60 000 / 140 zachovaný. Overené dotykové DEBUG a vizuálne snímky nových zásob. Nie je to meranie FPS na fyzickom telefóne.
- CO-OP cez lokálne relé: dva klienty, pohyb, interakcie, spoločné hádanky, entita, oživenie a návrat do hry prešli. Priame spojenie dvoch fyzických Androidov cez internet stále neoverené.

Ďalší blok: vody, brehy a prístupové cesty; potom optimalizácia animovaného modelu entity.
