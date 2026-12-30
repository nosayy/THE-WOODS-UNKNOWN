# CAVE ART PASS 05 — jaskyne a baňa

Nadväzuje na HORROR-QUALITY-AUDIT.md a PUZZLE-PASS-04.md. Nejde o nový návrh mapy: zachovaná geografia, vstupy, zámky, príbehové pozície a funkcia minerálneho nebezpečenstva.

- Spoločné autorské, deterministické dlaždicové 256×256 albedo a normálová mapa vápenca; vrstvy, pukliny a zašpinenie bez externých assetov. Klenba má UV podľa metrov, nepravidelný profil a plynulé normály.
- Vstup do Jaskyne tieňov: vrstvené skalné plecia, nepravidelný obrubník, paprade a kvaple. Baňa: drevené podpery, staré pražce, oceľové koľajnice, ošúchaný preklad.
- Podzemie: textúrované mokré skaly, drobná sutina a mláky, zriedkavejšie kvaple, zelené ložiská a modrastá odoberateľná vzorka namiesto vznášajúcich sa diamantov. Tlmené priestorové svetlo.
- Ťažobný záznam má fyzickú podložku, vlastnú textúru denníka a kolíziu; záznam aj ovládacie koleso ostali na pôvodných súradniciach. Kamenná brána dostala kovové pásy. Staré uloženia v stojane sa premiestnia o necelý meter na voľnú stranu bez resetu príbehu.
- Debug sólo: Vstup: Jaskyňa tieňov, Vstup: Banská jaskyňa, Podzemie: minerálna žila. Nezapisujú postup do checkpointu.

## Overenie
- 242/242 Node testov; kompletná syntaktická kontrola. Nové testy: periodická geologická textúra, deterministické dáta, hranice a rôznorodosť minerálnych ložísk.
- Mobilný Chromium, 640×360 / SwiftShader, porovnanie reálnych renderov pred a po: chodník 50 072/135, les 30 904/53, Podhorie 36 506/108, veža 39 742/50, podzemie 32 972/76, žila 31 840/74, vzorka 27 356/58, záznam 25 816/13, Jaskyňa tieňov 41 860/32, Baňa 52 750/41 (trojuholníky/draw calls). Pod limitom 60 000/140; FPS na fyzickom Androide neoverené.
- Browser campaign audit: 146 746 dostupných buniek, žiadna chýbajúca lokalita ani zablokované predmety; 26 interakcií, 8 dôkazov, oba konce a všetky štyri zvukové udalosti. Starý checkpoint uprostred nového stojana bezpečne premiestnený. Dotykový debug overený aj pre tri nové náhľady bez zmeny príbehu.
- Vizuál je citeľne vrstvenejší, stále procedurálny; intenzívny kužeľ baterky zblízka naďalej prepaluje niektoré objekty.

## Ďalej
Samostatný výtvarný blok bunkra a laboratória: zatečený betón, priemyselné dvere, staré rozvody, výskumné stoly, dokumenty a LUMEN; odlíšiť od prírodnej jaskyne. Zjemniť svetlo zblízka bez zmeny logiky viditeľnosti nepriateľa. Potom zlepšiť povrchové budovy a príbehové rekvizity podľa auditu.
