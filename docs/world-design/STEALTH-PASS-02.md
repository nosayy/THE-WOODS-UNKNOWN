# Stealth pass 02 – Podhorie
Nadväzuje na HORROR-QUALITY-AUDIT a ART-PASS-01.
- [x] Skrčenie na dotyk a klávesu C: výška oka 1,02 m, pohyb 1,65 m/s, zablokovať skok/beh počas skrčenia, plynulá zmena výšky.
- [x] Skrčenie redukuje hluk, pri vypnutej baterke aj dosah výhľadu entity; nikdy nedáva neviditeľnosť. Nízke krytie má výšku a fyzickú kolíziu, entita vidí ponad prekážku stojaceho hráča a môže ju obísť.
- [x] Debna pri Podhorí ako príbehové vybavenie, bez zablokovania cesty, dverí či predmetov.
- [x] CO-OP pozícia/skrčenie/svetlo v protokole a interpolácii; host používa skutočnú udalosť hluku oboch hráčov. Staré správy sú prijaté s bezpečnými predvolenými hodnotami.
- [x] Debug scénka krytie (normálna hra bez zásahu do progresu); test zníženia kamery, hluku, výhľadu, návratu na stoj a CO-OP protokolu.
- [x] Pôvodná kampaň, checkpoint, mobilné limity, CI, Pages.

## Výsledok overenia
- Dotykové tlačidlo SKRČ SA/VSTAŇ a kláves C. Reálny browser: výška 1,02 m vs. 1,68 m, 0,66 m za 0,4 s pri stlačenom behu/skoku, bez skoku. Hluk klesol z 0,42 na 0,13 a interval sa predĺžil z 0,52 na 0,82 s; tichá chôdza v dosahu je stále počuteľná.
- Podhorie: drevená debna s kovovými pásmi, výška 1,28 m, fyzická kolízia; standing ray viditeľný, crouched ray zakrytý, obídenie krytia obnoví výhľad. Skutočná AI pri stojacom cieli prešla na chasing, pri skrčenom ostala listening. Starší checkpoint na mieste novej debny obnoví hráča 1 m vedľa na voľnom mieste.
- Na dotykovom debug paneli ENTITY LAB / 05 fungujú Krytie: stoj a Krytie: skrčenie. Staršie scenáre prešli.
- 230/230 Node testov; celá kampaň prešla 1 074 m, 22 interakcií, 7 dôkazov, oba závery, 146 746 buniek bez nedostupnej lokality či predmetu.
- Mobilné renderovanie: chodník 50 240 tri / 138 draw calls, les 30 528 / 53, Podhorie 35 696 / 93, veža 39 742 / 50, jaskyňa 16 744 / 70 (všetko pod limitom 60 000 / 140). Nie meranie FPS na reálnom Androide.
- Dve izolované mobilné Chromium relácie cez testovací lokálny WebSocket relay: vzdialené skrčenie a svetlo, dvere, príbeh, zamietnutie neplatnej akcie, dve tlakové platne, zamknutý cieľ útoku, 35 HP zásah, oživenie a opätovné pripojenie. Produkčné WebRTC/NAT na dvoch fyzických zariadeniach neoverené; obaja hráči musia načítať aktuálnu verziu.
- Offline audio subtest cave reflections zlyhal na Chromium 131 aj na **nezmenenom** predchádzajúcom commite 13243db. Kampaň, checkpointy a ostatné uvedené testy prešli; nejde o potvrdenú regresiu nového skrčenia. Reálny zvuk na telefóne a reverb ostávajú na overenie.

Ďalší blok: obmedzené odlákavacie predmety s fyzickým dopadom a zvukom, host autoritatívne spracovanie, logická úvodná hádanka a príbehové vybavenie interiéru. Nie je implementovaný v tomto bloku.
