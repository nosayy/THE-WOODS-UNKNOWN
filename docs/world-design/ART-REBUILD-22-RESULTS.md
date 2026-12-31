# 22.0 – vizuálna prestavba a kontrola

Rozsah: grafika kapitoly 1, podľa VISUAL-AUDIT-21 a ART-REBUILD-BACKLOG-22.
Zachované: pravidlá hry, interakcie, kolízie, príbeh, ovládanie a sieťový protokol.
Bez novej kapitoly, bez Android balíka.

## Práce
- Les: zdrojové siluety všetkých vzdialeností, ekologická skladba, skupiny koreňov/papradí, obmedzené vykresľovanie, jemný vietor závislý od dažďa.
- Pôda/skaly/jaskyňa: zmena vrstiev a povrchov, plynulé erodované ramená, vlhkosť a prírodná členitosť mimo fyzikálnych ciest. Dekoračná reliéfna vrstva má najviac 12 cm, nie zmenený fyzikálny svet.
- Rieka: prúd, odlesky, brehová vegetácia, prechod mokrej pôdy a konštrukcia lávok.
- Architektúra: stan, chaty, bunker, LUMEN, veža, výbava, strechy a spoje, patina na stenách a kovových zariadeniach, zašpinené sklá a displeje.
- Postavy a výbava: prepracovaný výskumník a pohľad z prvej osoby, zachované animácie predátora, odlesky znížené na postavách, dych pri chladnom vzduchu.
- Osvetlenie: priestorová hmla, slabšie okolité svetlo (násobiteľ 0,60), studené nočné tiene, teplé praktické zdroje, lokálne orientačné akcenty. Jemná vineta, statické zrno iba v tmavých stredných tónoch, lokálne mäkké žiary zdrojov namiesto nákladného celoplošného bloom.
- Detaily: mikročastice v svetle, dym a občasné iskry, stopy v blate ako dekorácia, vizuál slabej batérie od 25 %, nestabilita pod 10 % (s rešpektovaním nastavení). Nezmenený simulačný dosah baterky. Vizuál vyčerpania a kritického zdravia je len na okrajoch obrazu.
- Rozhranie: tmavé priesvitné panely HUD, denník a batoh; nemenia sa ovládacie rozloženie a rozmery.
- Oporové tiene: existujúce tiene stavieb doplnené spoločnými mäkkými kontaktnými mapami pre drobné predmety a kamene; High má navyše limitovaný dynamický tieňový priechod.
- Profily: rovnaký počet vybraných praktických svetiel (4), farebná paleta, hmla a spoločná HDR nepriama zložka na kompatibilnom GPU; profil mení detail, ostrosť, hustotu a dynamické tiene.
- Kompresia: 30 architektonických textúr KTX2, 20 ETC1S/10 UASTC; fallback JPG pri nekompatibilite alebo chybe, bez zásahu do dostupnosti hry.

## Merania a hranice
Pred poslednými detailmi (integrované 22.0): 586 testov; 63 katalógových záberov a 24 záberov prejdenej trasy; trasa seed 4 – 1102,5 m, 12 dôkazov, 65 HP, dokončená.
V kompatibilnom Chromium: 30/30 KTX2, 6 991 040 B mip úložisko proti odhadu 41 943 030 B pôvodných dekódovaných máp; fallback 29 KTX2 + 1 JPG. Merania sú výpočty pre renderované formáty, nie meranie VRAM fyzického telefónu.
Po vizuálnych doplneniach: 606 automatizovaných jednotkových testov. Priame vykreslenie High v deviatich polohách (tábor, les, chata, baňa, LUMEN, veža, rieka, kaluž, začiatok) bez JS/WebGL chýb; v tomto teste 49–161 tisíc trojuholníkov a 62–218 draw calls podľa pohľadu.
Porovnania nie sú prísľubom fotorealistického AAA vzhľadu. Ďalšie obmedzenia: hand-authored/procedurálne predmety a prirodzená variabilita prostredia stále potrebujú ľudskú art kontrolu. Fyzický POCO X7 Pro a dve reálne Android zariadenia ostávajú na používateľské overenie; SwiftShader nie je mobilný FPS benchmark.

Opakovaný test po doplneniach (seed 4, Survival): 6 697 simulačných snímok, 1 102,52 m, všetkých 12 dôkazov, záver „Spojenie ukončené“, 65 HP, 0 JS chýb; pozastavenie nespotrebovalo batériu.
- Tri grafické profily: 7 zhodných kamier na každý profil (21 snímok), bez JS/WebGL chýb; overené 4 praktické svetlá, soft spotlight, height fog.
- Dve samostatné Chromium relácie cez lokálny CO-OP relay: vstup, pohyb, zvuky, batoh, kamene, prenos predmetov, dvere, indície, skrýša, tlakové spínače, zásah, oživenie, LUMEN, koniec a reconnect úspešné. Verejná signalizácia a fyzické telefóny nie sú týmto dokázané.
