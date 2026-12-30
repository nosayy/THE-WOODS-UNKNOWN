# Distraction pass 03
Nadväzuje na STEALTH-PASS-02. Jeden uzavretý blok, žiadna zmena príbehovej trasy.
- [x] Tri kamene na hráča, dotyk KAMEŇ a desktop G. Spotreba a cooldown sú autoritatívne, po vyčerpaní bez hodu; uložiť a obnoviť počítadlo.
- [x] Deterministický oblúk a kontrola prekážok počas plánovania. Kameň dopadne na zem, vydá priestorový zvuk len raz, nespôsobuje zranenia.
- [x] Hluk má presnú polohu dopadu a pamäť. Entita preveruje dopad, ale hráča, ktorého vidí, neprestane prenasledovať.
- [x] CO-OP: hosť pošle iba zámer, host počíta dráhu zo svojho najnovšieho prijatého stavu; stav zásoby a dráha synchronizované. Reconnect neposiela staré efekty znovu.
- [x] Mobilný debug s konkrétnou situáciou, regresie, uloženie, dva browser kontexty, CI/Pages.

## Overený výsledok
- KAMEŇ 3 / kláves G. Tri úvodné kamene na každý slot, bez nekonečného spamu, 1,3 s cooldown. Odmietnutie pri stene, neplatnom smere, duplikáte alebo vyčerpaní nespotrebuje kameň. Zatiaľ bez dopĺňania zásoby; zber ďalších kameňov môže byť súčasťou neskoršieho dizajnu lokality.
- Fyzická simulácia je deterministický let malého 3D predmetu s konzervatívnou kontrolou priechodnosti, nie plný rigidbody solver; maximálne 9 m. V testovanej scéne dopad po 0,875 s z (0, 0,9, 11) do (0, 0,09, 2). Pred dopadom nulový hluk; po dopade jediný priestorový efekt a hluk na presnej pozícii. Bez poškodzovania entity ani hráča.
- Skutočná AI: pred hodom listening, po dopade investigating, posledný podnet (0,2). Po 2 s sa presunula približne z (1,57, 5,42) na (0,23, 2,50), 0,55 m od dopadu, bez odhalenia skrčeného nehybného hráča za ňou. Čerstvá vizuálna stopa má prednosť pred zvukom; ak ťa entita uvidí, odlákanie nefunguje ako kúzlo.
- Debug ENTITY LAB / 06, tlačidlo Odlákanie kameňom nastaví situáciu; hráč následne stlačí KAMEŇ. Save v debug režime je blokovaný.
- Checkpoint obnoví [2,3] po jednom hode, starý checkpoint bez nového stavu dostane [3,3]. Osobný checkpoint hosťa pri pokračovaní sólo zachová jeho vlastnú zásobu.
- Stereo OfflineAudioContext: stone-impact pravý kanál peak 0,177, ľavý približne 0,000005. Nový zvuk reálne overený v prehliadači; predchádzajúci problém testu jaskynnej ozveny na Chromium 131 je samostatný (viď STEALTH-PASS-02).
- 236/236 Node testov; kompletná kampaň prešla 1 074 m, 22 interakcií, 7 dôkazov, oba závery, 146 746 buniek bez nedostupnej lokality či predmetu.
- Mobilný render: 50 240 tri / 138 draw calls chodník, 30 528 / 53 les, 35 696 / 93 Podhorie, 39 742 / 50 veža a 16 744 / 70 jaskyňa. Bez aktívneho letu; každý aktívny hod pridáva jeden mesh. Fyzický Android FPS zatiaľ nezmeraný.
- Dve izolované mobilné Chromium relácie cez lokálny testovací relay: hosť požiadal o hod, host odpočítal jediný kameň [3,2], obe relácie dostali totožnú dráhu a po reconnecte zachovali zásobu. Staršie regresné scenáre dvere, príbeh, platne, zásah, oživenie a reconnect prešli. Produkčný WebRTC a fyzické telefóny ešte vyžadujú overenie.

Ďalší blok: prvá logická fyzická hádanka pri Podhorí a príbehové vybavenie miestnosti, prípadne zmysluplné obmedzené miesta na doplnenie kameňov. Žiadne nové rozsiahle mapy.
