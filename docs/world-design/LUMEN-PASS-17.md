# LUMEN 17 — servis, pozorovanie a rozvodňa
Dávid chce zmeniť zber záznamov na skutočnú hororovú hernú situáciu. Blok rozširuje existujúci bunker, zachováva príbehové rozuzlenie a mobilné ovládanie.

## Zmeny
- Dve fyzické priečky s rámovanými priechodmi rozdeľujú existujúce laboratórium na servis, pozorovanie a rozvodňu. Stredný koridor zostal priechodný aj pri úniku. Nové kolízie zodpovedajú priečkam, stolom, kapsulám a zariadeniam. Rozvádzač je v južnej servisnej zóne, nie uprostred únikovej cesty. Staršie uloženie v novom pevnom objekte sa lokálne premiestni do bezpečného priestoru.
- Náhradný modul M-07 je fyzicky na servisnom stole. Hráč ho zoberie, vloží do viditeľnej zásuvky a zvolí jednu z dvoch skutočných polôh okruhu. Výsledok vidí na animovaných pákach, indikátoroch a zasunutom module. Až potom sprístupní núdzový rozvádzač posledný záznam.
- **Tichý archív** (58 % intenzity pôvodnej napájanej svetelnej scény, nižší hluk a slabšie bzučanie) alebo **plné osvetlenie** (128 % intenzity, hlučnejší štart a vyššie bzučanie). Oba režimy odomknú príbeh; hlučná voľba je reálny zvukový stimul vnímania entity v dosahu, nie automatické neodvratné strašenie. Režim možno prepínať pred spustením.
- CO-OP: jedna spoločná autorita, účastníci môžu rozdeliť úlohy. Hostiteľ kontroluje typ príkazu, stav postupu, vzdialenosť a výhľad; opakovaný či vzdialený príkaz zamietne. Stav uložený v existujúcom snapshot formáte mechanizmov, checkpoint pokračuje aj pred vložením modulu. Staršie dokončené checkpointy zostávajú dokončené.
- Žiadne nové permanentné tlačidlá. DEBUG obsahuje „LUMEN: servisná hádanka“. Voľba je vysvetlená v správe projektu, nie umelou šípkou. Nová geometria využíva zdieľané materiály a zlúčené statické meshe.

## Overenie
- 293 modulových/regresných testov; kompletná kampaň prešla 1 149 m, 32 interakciami, ôsmimi dôkazmi, oboma okruhmi (obnovenie checkpointu po zbere modulu), oboma koncovkami a štyrmi príbehovými zvukovými udalosťami.
- Dotykový Chromium: predčasné spustenie/vloženie odmietnuté, modul získaný, tichý okruh zvolený, modul vložený, záznam dostupný.
- Dve prehliadačové relácie cez lokálny relay: odmietnutie vzdialeného príkazu, hosť získava modul a volí režim, hostiteľ osadzuje modul a spúšťa rozvádzač. Rovnaký výsledok na oboch, záverečné rozhodnutie aj reconnect. Internetový CO-OP na dvoch fyzických Androidoch nie je potvrdený.
- 35 WebGL mobilných pohľadov, najviac 137 draw calls, 59 606 trojuholníkov (statické pohľady, bez tvrdenia FPS na telefóne). Zvuková regresia v Chromium prešla.

## Referencie
[Frictional Games: Top Three Questions About SOMA](https://frictionalgames.com/2015-09-top-three-questions-about-soma/) — prepojiť príbehový cieľ, napájanie a rozhodnutie, nie vložiť umelú bariéru. [Capcom: Enter the Survival Horror](https://game.capcom.com/residentevil/uk/umbrella-20200821110000.html) — budova s konkrétnym účelom a hádankou. [Frictional: SOMA Behind The Sound](https://frictionalgames.com/2015-09-soma-behind-the-sound/) — charakter technológie vyjadrený priestorovým zvukom. Vlastné LUMEN, nie prevzatý obsah.
