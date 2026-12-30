# AUDIO PASS 06 — mobilný zvukový mix

Používateľ hlásil, že monštrum aj ostatné zvuky sú príliš tiché. Pôvodný 0.72 master, nízko filtrovaný náhodný šum a slabé obálky efektov produkovali veľmi slabý signál, najmä v pásme počuteľnom na malom reproduktore.

- Oddelený pôvodný tmavý šum vetra a nový jasnejší širokopásmový šum pre kroky, dvere, nárazy a dych.
- Basový high-pass 70 Hz, jemná prítomnosť okolo 1.25 kHz, dynamický kompresor a bezpečný mäkký strop. Hlasitosť 0–100 % v menu, predvolene 100 %, trvalo zapamätaná. Mute funguje nezávisle.
- Výraznejšie kroky hráča aj entity, skoky, dopady, dvere, štruktúra dreva, rádio, kvapky, brány a príbehové efekty. Tiché skrčenie a odstup zdroja zachované.
- Pôvodné tiché tóny útoku nahradené originálnym chrapľavým viacvrstvovým varovaním a úderom. Entita v blízkosti vie občas zavrčať aj bez pohybu; odstup medzi vrčaniami 5.5–12 sekúnd, mimo dosahu alebo neaktívna mlčí. Žiadne nové hudobné assety.
- Dotykový DEBUG obsahuje štyri zvukové náhľady: kroky, vrčanie, varovanie a dvere.

## Overenie
Deterministické offline PCM cez reálny Web Audio graf, 48 kHz; digitálne špičky pred → po: blízke monštrum .019 → .208, vzdialené .013 → .079, varovanie .038 → .514, náraz .025 → .282, lesný krok .015 → .069, jaskynný krok .012 → .039, dvere .027 → .184, brána .063 → .532. Vrčanie .438; súbeh útoku, dopadu, brány, kroku a klopania .512, mute nula; všetko pod stropom .88. Zvuk na mobilnom reproduktore musí používateľ ešte subjektívne overiť.
- 245/245 Node testov a syntaktická kontrola.
- Mobilný Chromium: reálny zvukový graf, smerovanie kameňa, reverb, pauza/mute/resume, všetkých 26 interakcií a osem dôkazov kampane, DEBUG zvuky a posuvník hlasitosti (55 % uložených). Žiadna zmena AI pravidiel pri mixe.
- Ďalšia priorita na výslovnú požiadavku používateľa: prirodzenejšia a nebezpečná entita, ktorá nezostane nečinne stáť pri priblížení hráča. Zdroje pre audit: [Creative Assembly: Building Fear](https://www.gdcvault.com/play/1021852/contactUs), [Creative Assembly o animácii a AI](https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation), [Frictional: Amnesia The Bunker 1.1](https://frictionalgames.com/2023-06-amnesia-the-bunker-updated-1-1/), [Frictional: variabilné správanie Stalkera](https://frictionalgames.com/2023-10-amnesia-the-bunker-halloween-update-launch/). Praktický smer: rozumné zmysly, reakcia na blízkosť, zrozumiteľné časovanie hrozby, priechodná navigácia a pohybovo riadená animácia.
