# HUNT & HUD PASS 07 — nebezpečná entita, čitateľný úvod, mobilný HUD

Dávid hlásil 30.12.: entita sa pri priblížení správala pasívne, úvodné nálezy boli prehliadnuteľné a HUD zakrýval bežný pohľad. Bunker/LUMEN je odložený na ďalší výtvarný blok.

## AI: čo ukázali profesionálne prístupy
- [Creative Assembly: Building Fear in Alien: Isolation (GDC)](https://www.gdcvault.com/play/1021852/contactUs) a [Creative Assembly o animácii a AI](https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation): jedna entita musí byť zmysluplná, dynamické zmysly, fyzická navigácia a pohybovo riadená prezentácia.
- [Rozhovor s lead AI programátorom](https://www.avpgalaxy.net/website/interviews/alien-isolation-developers/): dôležitosť navigácie a kontextových akcií. [Frictional: Amnesia The Bunker 1.1](https://frictionalgames.com/2023-06-amnesia-the-bunker-updated-1-1/) dokumentuje zablokované dvere; [Halloween update](https://frictionalgames.com/2023-10-amnesia-the-bunker-halloween-update-launch/) dopĺňa nepredvídateľnosť, ale opravuje chybné správanie Stalkera.
- Naša aplikácia: oddeliť pokojový interval od povinného ústupu pri provokácii; zmysly rešpektujú prekážky; pohyb a animácia sa nefalšujú.

## Implementácia
- Reprodukcia pôvodného problému: 8,5s hráč fyzicky sledoval ustupujúcu entitu, dostal sa až 1,55 m, bez varovania či poškodenia (100 HP). AI bola vynútene pasívna počas celého 30s okna. Nové pravidlo: prvých 2,5s ústupu chránených, následne pri úmyselnom priblížení do 2,8 m a nezakrytej trase zareaguje; pri skrčení len 1,65 m, v kúte na dotyk môže zaútočiť. Bez magickej detekcie cez kryt, žiadna teleportácia. Pokoj pri normálnom odchode a po útoku zachovaný.
- Hliadka sama reaguje na svetlo, zrak a hluk; po strate stôp pokračuje v hliadke. Na dotyk reaguje aj z periférie. Baterka už nespomaľuje prenasledovanie na neškodný potulný krok: reálny beh 4,05–5,65 m/s oproti chôdzi 3,65 a šprintu 6,1 m/s. Obchádzanie prekážok, bočný ústup v úzkom priestore, hustejšie vzorkovanie prekážok a watchdog opätovného plánovania pri zablokovaní.
- CO-OP guest počuje varovanie pri blízkom útoku a zvuk vlastného zásahu; autorita hosta, cieľ útoku a protokol nezmenené. DEBUG „Priblíženie k ustupujúcej entite“.
- Úvodné dva osvetlené stojany pre zápisník a kazetu, prirodzená trasa, pôvodné ID, ochrana starých checkpointov. Podrobnosti INTRO-STATIONS.md.
- HUD: kompaktné vitálne ukazovatele, výdrž len keď treba, prioritná úloha a rozbaliteľný vedľajší cieľ, dočasný status, dva kontextové sloty na interakciu/oživenie, vycentrovaný joystick, rozloženie dotykových tlačidiel bez prekrývania stredu. Pôvodné ID, funkcie a dizajn zachované.
- Dozvuk: Chromium 131 pri krátkom zastavenom zdroji opakovane orezal odraz; efektový zdroj zostáva na nepočuteľnej úrovni počas 340ms dozvuku. Test reálneho oneskoreného impulzu, nie náhodnej amplitúdy kvapky.

## Dôkazy
- 251/251 Node, syntax. Reálny GLB model: všetkých 5 klipov Idle/Walk/Run/Attack/Death animuje; v rovnakom scenári provokácie po oprave varovanie a jeden legitímny zásah (65 HP). Pri baterke reálny max 5,02 m/s a varovanie pri 1,71 m. Zatvorené dvere chránia; otvorené dvere umožnia útok, úskok úspešný, bez teleportu a behu na mieste, pokoj po zásahu stále bez následného damage, obnova checkpointu, telesný odstup a journal pause prešli. Výkon záberu s plným GLB ~89 872 tri/129 calls; je to známy drahší záber, nie meranie FPS na Androide.
- HUD Chromium 640×360 a 844×390: nula prekrývaní 16 testovaných prvkov aj pri simulovanom súbehu kritického zdravia, výdrže, baterky, hrozby, interakcie, oživenia a liečenia. Dotykové interakcie, pauza, CIELE, DEBUG, hlasitosť fungujú. Reálny vizuálny prehliadač; kombinácia co-op stavov je test prezentácie, nie live multiplayer.
- Celá kampaň prešla 1 125 m, 26 interakcií, 8 dôkazov, 4 príbehové udalosti, oba konce; 146 744 dostupných buniek, žiadne blokované predmety ani chýbajúce lokality. Staré uloženia obnovené. 13 mobilných statických záberov bez entity pod 60k/140. Audio PCM, priestorový zvuk, mute, pause/resume, echo .073; skrčenie a kameň prešli.
- Dvojica reálnych Chromium kontextov cez lokálny relay: synchronizácia, predmety, fyzická hádanka, tlakové dosky, 35 HP guest zásah, oživenie a obnova spojenia. Skutočná P2P konektivita dvoch Androidov a subjektívny pocit/performancia na mobiloch ešte neoverené.

Ďalej: bunker/LUMEN, zjemnenie blízkeho svetla a ďalší playtest so skutočnou spätnou väzbou; optimalizovať plný model entity na mobil bez pokazenej kostry.
