# 22.4 – GPU rozpočet a reálne meranie

Dôkaz z POCO pri 22.3: 66,05 FPS / P95 25,8 ms / W/R 1,2/5,4 ms a
60,07 FPS / P95 29,3 ms / W/R 1,3/5,3 ms, DPR 1,15× v oboch záberoch.
Používateľ hlási aj prepad na 30 FPS. CPU časy sú nízke, rozdiel
medzi CPU a intervalom snímky však ešte nie je priamym meraním GPU.

## Kontrola prekrývania

Hmla v hre je postupná súčasť shaderu povrchu, nie celoplošná
priehľadná vrstva. Dážď tvorí jedna dávka max 144 tenkých čiar;
mokré bahno, kaluže a vlnky sú súčasť terénneho shaderu.
Pôvodne sa drahší shader oblohy kreslil pred geometriou na celú
obrazovku, aj keď ho následne zakryl terén alebo domy.

- Obloha sa kreslí po ostatných nepriehľadných objektoch v najvzdialenejšej
  hĺbke. Depth test vylúči pokryté fragmenty; farby, hmla, oblaky a
  priehľadné objekty ostanú. Krátka menu kamera zachová pôvodné
  orezanie; rovnaké poradie má aj obloha vo vodnom odraze.
- Ochrana manuálneho mobilného profilu teraz sleduje 48 posledných
  intervalov. Nezostane na 1,15× pri opakovanom chvení, keď priemer
  vyzerá dobre. Pri preťažení môže prejsť na 0,96× (približne 30 %
  menej pixelov), pri zdravej rezerve sa kvalita obnoví; jednorazový
  zásek sám zníženie nespustí.
- Až v najhlbšom adaptačnom stupni sa znížia nákladnejšie vzorky
  dažďa/krúžkov v kalužiach a mrakov o jeden detail, nie intenzita
  počasia, mokrosť ani hmla.
- Debug režim so stages=1 meria neblokujúcou WebGL2 GPU timer query
  každú ôsmu snímku, ak to GPU/prehladač povolí. G je GPU P95 v ms;
  nedostupnosť sa zobrazuje pomlčkou. AA zobrazuje vzorky MSAA.
  Táto diagnostika nespraví gl.finish ani nečaká na výsledok.
- Experimentálny ?debug=perf&stages=1&aa=off vypína natívne MSAA
  iba v danom testovacom odkaze. Normálna hra a predvolený High
  naďalej používajú vyhladzovanie; úspešnosť tejto alternatívy
  je vec fyzického merania, nie odhadu.

Nezmenená hra, geometria/obsah, paleta, zóny, kolízie, príbeh a sieť.

## Dôkazový A/B
Reálna WebGL emulácia na SwiftShader síce deklarovala GPU timer query,
no v obmedzenom čase neposkytla platné meranie.
oddelene porovnané natívne MSAA a single-sample, DPR 1,15 a 0,96,
s/bez čiar dažďa, so suchým terénom a bez hmly iba pre diagnostiku.
GPU nanosekundy nie sú k dispozícii, preto z časov odosielania
renderu neodvodzujeme FPS telefónu. Native antialias zostáva zapnutý.
Pri rovnakých kamerách tábor / zem / koruny stromov boli po zmene poradia
oblohy všetky RGB pixely 970 × 448 identické (MAE 0, maximum 0);
žiadna zmena vzhľadu oproti skoršiemu kresleniu oblohy.

Single-sample A/B odhalilo, že alpha-to-coverage nesmie byť aktívna bez
skutočného multisamplingu (jinak svetlé bodové artefakty na listoch).
Podmienka je teraz odvodená zo skutočného WebGL kontextu a počtu vzoriek.
Opravená alternatíva bez MSAA už nemala svetlé artefakty v záberoch.
Porovnanie nového/old poradia oblohy aj bez MSAA bolo pixelovo zhodné
vo všetkých troch uhloch. Testovaná emulácia hlásila 4 vzorky pri MSAA
a 0 pri single-sample. Predvolenú voľbu nemeníme bez fyzického dôkazu.

## Regresie
622 jednotkových testov prešlo. Skutočná herná relácia testovala
GPU diagnostiku, pauzu, lokálnu kópiu reportu, obnovenie a návrat do menu;
neboli zistené JS chyby. Úplná trasa Survival seed 4 skončila s
12 dôkazmi, 65 HP a 1 102,52 m bez JS chýb. Fyzické P95 ani GPU
nanosekundy nie sú potvrdené softvérovou emuláciou.
GPU query pokrýva aj prípadný samostatný plánárny odraz vody pred
finálnym renderom. CPU odraz má oddelenú P95/max metriku v kopírovateľnom
reporte aj stav a počet obnov plánárneho odrazu. Pri DPR 1,15× je
mobilný High v 2. záchrannom stupni, kde je tento odraz normálne
vypnutý; nejde o potvrdenú príčinu prepadov.
Finálny skutočný WebGL smoke potvrdil 22.4, štart High 1,15×,
striedavé 27/16,5 ms vstupy vyvolali skutočné DPR 0,96× a detail
počasia 1, pričom zvolený High ostal. V reportovanom zábere
planárny odraz nebol aktívny, CPU metrika odrazu bola prítomná,
MSAA 4, GPU timer podporovaný, zatiaľ 0 platných vzoriek (G null).
Bez JS/WebGL chýb.
