# Puzzle pass 04 – Nočná služba
Nadväzuje na DISTRACTION-PASS-03. Skutočná malá mechanická hádanka na existujúcej trase, nie náhodný PIN.
- [x] Správcova poznámka odkazuje na servisný nástroj na stene a zaseknutý kufrík pri rádiu.
- [x] Zobrať nástroj → uvoľniť mechanickú západku → odklopiť animované veko → zobrať pôvodný kľúč → otvoriť sklad → prečítať mapu trasy.
- [x] Stav je monotónny, nejde preskočiť kroky, host overuje polohu a predpoklady; starý save s kľúčom migruje bez straty postupu.
- [x] Fyzické predmety zasadené na stenový hák, existujúci stôl/policu, bez novej blokujúcej geometrie. Mapa je ďalší dôkaz, vedie k existujúcemu západnému mostu; žiadne umelé blokovanie prieskumu.
- [x] Kontextové výzvy, priestorová animácia/zvuk, test na mobile, debug scénka, kampaň a CO-OP.

## Overený výsledok
- Poznámka správcu pri rádiu odkazuje na plochý servisný nástroj na protiľahlej stene. Samostatný 3D nástroj sa zo stenového háku zoberie, jeho pomocou sa otočí kovová západka; veko kufríka sa následne plynulo odklopí. Kľúč je viditeľný až po otvorení veka. Nástroj, kovové časti, fľaky a kresba opotrebovania sú originálne procedurálne vizuály. Pridáva sa suchý kovový zvuk západky a zvuk pántu, miestny hluk pre entitu.
- Skladová polica obsahuje novú fyzickú mapu lesnej trasy. Je to 8. dôkaz; po prečítaní obnoví hlavné navádzanie cez západný most k Jaskyni tieňov. Bez umelého zamknutia voľného prieskumu. Starý save, ktorý už našiel kľúč, má kufrík otvorený; staré save s pokrokom v jaskyni nemusia hádanku opakovať.
- Test reálneho dotykového rozhrania: poznámka, nástroj, západka, veko, kľúč, dvere, mapa; animované uhly západky 1,10 rad, veka −1,42 rad; checkpoint uprostred hádanky obnovil otvorené veko a viditeľný kľúč. Na mobilnom DEBUG paneli ENTITY LAB / 07 je scenario Kufrík správcu / hádanka.
- 239/239 Node testov; kompletná kampaň prešla 1 081 m, 26 interakcií, 8 dôkazov, 4 atmosférické udalosti, oba závery a obnova checkpointu; 146 746 buniek bez nedostupnej lokality či predmetu.
- Dve izolované mobilné Chromium relácie cez lokálny testovací relay: hosť zoberie nástroj, host uvoľní západku a odklopí veko, hosť zoberie kľúč a prečíta mapu. Pokus preskočiť priamo na kľúč bol zamietnutý; stav prežil reconnect. Prešli aj staršie regresie (skrčenie, svetlo, kameň, dvere, platne, zásah, oživenie). Produkčný WebRTC a fyzické telefóny ešte neoverené.
- Mobilné renderovanie: chodník 50 072 tri / 135 draw calls, les 30 528 / 53, Podhorie 35 754 / 108, veža 39 742 / 50, jaskyňa 16 744 / 70; pod limitom 60 000 / 140. Nie meranie FPS na zariadení.
- Samostatný starší cave-reflection test na Chromium 131 zlyhal aj na predošlom commite (STEALTH-PASS-02); tento cyklus re-ran campaign-only, nie tvrdenie, že starý reverb test je opravený.

Ďalší blok: posilniť autentické interiéry a príbehové vybavenie; následne oddeliť atmosféru Jaskyne tieňov a bane, pripraviť fyzickú hádanku západného mosta/jaskyne. Mapa a hlavná story trasa zostávajú.
