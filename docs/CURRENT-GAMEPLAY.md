# Current gameplay and regression contract

This is the consolidated maintenance specification for the playable chapter, not a new feature proposal or a claim that the game is commercially finished. Superseded implementation-pass reports and their exact historical results remain recoverable in Git history. See [the integrated upgrade](2027-HORROR-UPGRADE.md), [architecture](../ARCHITECTURE.md) and [map decisions](world-design/MAP-DESIGN.md) for current scope.

## Záväzné porovnávacie referencie od 31.12.2026 (Dávidovo rozhodnutie)

Pred každým väčším auditom alebo úpravou THE WOODS: UNKNOWN najprv skontroluj aktuálny herný stav a **týchto šesť hier podľa relevantnosti konkrétnej mechaniky**. Granny nie je hlavná referencia a nemá byť automatickým východiskom ďalších auditov. Môže poslúžiť iba ako sekundárne porovnanie konkrétneho úkrytu/hlukovej mechaniky, ak je to potrebné. Alien: Isolation a Amnesia zostávajú sekundárnymi technickými referenciami pre tvorbu napätia, zmysly a zvuk; nie sú našou hlavnou konkurenciou.

| Priorita | Hra / oficiálny zdroj | Čo aktuálne porovnávame s THE WOODS 19.1 |
|---|---|---|
| 1 — hlavná Android konkurencia | [Death Forest: Horror Online](https://play.google.com/store/apps/details?id=com.ReoGames.DeathForest.HorrorOnline), ReoGames | Lesný online CO-OP, spoločná postupnosť fyzických prekážok, únik, zvukové riziko a potreba spolupracovať. Naša hra už má spoločný svet, dvojhráčové overenia, záchranu a záverečné rozhodnutie. Priorita: spoľahlivosť vstupu, reálne sieťové pripojenie, čitateľnosť spolupráce bez ďalších tlačidiel; nekopíruj ich autá, prekážky ani príbeh. |
| 2 — lesný Android sólo horor | [Shadows of the Forest: Horror](https://play.google.com/store/apps/details?id=com.gaetanoconsiglio.shadowsoftheforest), Rabbit Bay Games | Temný les z prvej osoby, obmedzené svetlo, fyzické indície, úkryty a hádanky. Overuj čitateľnosť trasy, význam baterky, zásob a skutočné napätie. Naša unikátna výhoda je príbeh výskumnej hliadky a voliteľný dvojhráčový režim, nie zbieranie ďalších fragmentov. Offline funkčnosť webu po prvotnom načítaní netvrď bez testu. |
| 3 — mobilná atmosféra/príbeh | [Slender: The Arrival](https://play.google.com/store/apps/details?id=com.BlueIsleStudios.Slender) / [oficiálny press kit](https://press.blueislestudios.com/sheet.php?p=slender) | Dávkovanie desu, atmosférický prieskum a príbeh spojený s prostredím. Kontroluj, či prvé minúty majú silný hororový tón bez zbytočných hlásení, či lokality a zvuk rozprávajú príbeh a či po objavení predátora ostáva čas na vyšetrovanie. Nepreberať Slender Mana ani jeho konkrétne scény. |
| 4 — mobilná kooperácia a UI | [Eyes: The Horror Game](https://play.google.com/store/apps/details?id=com.eyesthegame.eyes) | Dvaja spoluhráči, jednoduchá slučka prieskumu a úniku, praktická mapa. Naša mapa má ukazovať iba známe lokality; kontroluj prehľadnosť navigácie, dotykov, zásob a návrat po odpojení. Žiadny detektor nepriateľa ani ďalšia herná mena len preto, že ich má konkurent. |
| 5 — hlavný kvalitatívny PC vzor | [Blair Witch](https://www.blooberteam.com/blair-witch-game), Bloober Team | Vyšetrovanie nezvestnej osoby prerastá do psychologického lesného hororu. Najbližší cieľ atmosféry: autentické stopy, zvuk, neistota, tempo, zmysluplný les a vlastný príbeh LUMEN. Nie povinný nový spoločník, systém sanity ani kopírovanie príbehu. |
| 6 — rozsiahlejší PC vzor | [The Forest](https://store.steampowered.com/app/242760/The_Forest/) | Lesná topografia, prepojené jaskyne, prieskum v CO-OP a krytie v teréne. Kontroluj orientáciu a priechodnosť, ale nepremeň hru na crafting/building survival sandbox. |

**Pracovné pravidlá:** Najbližšia obchodná konkurencia je Death Forest, atmosférická identita najbližšie k Blair Witch. Overuj oficiálne popisy, aktuálne ukážky/skutočnú hrateľnosť a relevantné hráčske sťažnosti tam, kde sú dostupné. Zapisuj dátum a odkazy, odlíš deklarované vlastnosti od reálne zahraných/testovaných vlastností. Porovnaj vždy rovnakú hernú situáciu a súčasný build; nehodnoť iba počet mechaník. Každú existujúcu funkciu zaradiť do **ponechať / zjednodušiť / odstrániť / opraviť**. Novú funkciu navrhovať iba ak preukázateľne chýba pre jadro hororu, nie na predlžovanie alebo zahlcovanie.

**Aktuálne priority 19.1:** (1) reálny Android test a CO-OP na rovnakej Wi-Fi i rozdielnych sieťach, (2) napätie a prirodzená reakcia predátora, (3) zrozumiteľná fyzická navigácia od tábora cez Podhorie, jaskyne a LUMEN po návrat, (4) výdrž svetla, zvuk a férovosť bez prázdnych počítadiel, (5) plynulosť a stabilita. Existujúci audit [19.1](HORROR-RESTRAINT-AUDIT.md) dokladá 491/491 automatických testov a lokálne browser testy, nie fyzické porovnávacie hranie konkurenčných Android aplikácií. Kapitola 2 nebude súčasť tejto hry; Google Play balenie až po schválení dokončenej prvej hry.

## Player, story and exploration

- Android-first, landscape. Let players learn through physical evidence, distinctive locations and short adult Slovak objectives. The HUD shows location and immediate intention; optional details (H on desktop) reveal a hint and optional control coaching, not a permanent step-by-step tutorial or legacy battery checklist. On objective change, collapse details. Keep readable touch targets and a clear centre at 640×360 and 844×390, including overlapping critical-health, stamina, flashlight, interaction, revival and healing states. No new permanent button for every feature.
- The opening notebook and field recording belong to the same abandoned patrol camp; preserve their story and network IDs, original horizontal locations and accessible approach. Main radio remains in Podhorie. Exploration and the predator's patrol must not depend on first picking up the opening evidence.
- Podhorie: caretaker note → wall-mounted tool → physical latch → hinged case → original storage key → storage → route map. Do not reveal the key early or require repeating a solved puzzle on an older checkpoint. The map explains the western bridge/cave route without inventing barriers to exploration.
- LUMEN: physical service module M-07, visible socket, emergency circuit and final report. Quiet archive (dim/quiet) or full illumination (brighter/noisier) both progress the story; noise is a real sensory stimulus, not guaranteed attack. Prevent premature/remote/duplicate operation. Preserve solo route, optional two-player relay, saved intermediate state and completed older checkpoints. See [interiors](INTERACTIVE-INTERIORS.md) and [investigation](INVESTIGATION.md) for subsequent additions and ending rules.
- Original ten replacement batteries and eight first-aid kits keep their stable IDs; three batteries count toward the optional supplies objective. Physical supplies sit on their support, not floating, spinning or emitting light. Check distance, room, level and obstacles; a supply's own holder must not block retrieval. Extra workshop supplies are persistent one-time flags. Dropped batteries must restore without duplication.
- Safe-room furniture, doors, escape route, cellar and attic follow the [interactive-interior rules](INTERACTIVE-INTERIORS.md). Geometry and collision must agree; storage cart cannot block the only exit. Older positions inside added solid geometry migrate to the nearest free side without resetting progress. Preserve save schema, stable IDs and compatible host-authoritative shared state.

## Threat, resource decisions and physical stealth

- The predator has real senses, continuous navigation and fair attack warning/recovery. Prioritise observed players over thrown-object noises; react to deliberate close provocation only when physical line and timing permit. Walls and closed doors protect; an opened door can permit attack. No teleports to player, damage through solid cover, passive corner lock or running in place. See [predator integration](PREDATOR-INTEGRATION.md) for live 14-clip model and previous-model fallback; former five-clip-only measurements no longer describe production.
- Crouching lowers the camera, movement speed and step noise, prevents running/jumping and reduces detection; it never grants invisibility. An AI can see a standing player over a low obstacle, lose sight of a crouched player and regain it after walking around. Flashlight/intensity changes in rendering must not silently alter battery use or predator perception.
- Stones: three starting per player, finite inventory, authoritatively validated intent, cooldown, physical trajectory up to 9 m and exact impact noise once; no damage or noise before impact. Invalid/blocked/duplicate actions spend nothing. Preserve own inventory across old checkpoints and reconnects. Additional replenishment was proposed but is not a requirement implemented by this record.
- Hiding under furniture or inside a cabinet uses actual cover and camera position; movement is held while concealed, flashlight off on entering, crouched on leaving. Do not allow entry when the visible nearby pursuer sees the player, multiple occupants, exit into a blocked position, or checkpoint inside solid geometry. Creature searches and retreats are not magical detection. Under-bench hiding, additional shelters and alternate exits extend these rules.
- Host validates the world actions against actual player position, visibility, level and prerequisites; guests send intent. Preserve state across reconnect and do not replay old one-shot effects. Two-player revival, shared puzzles, voting and supply transactions follow [CO-OP support](COOP-SUPPORT.md). This is peer-hosted, not a persistent dedicated server.

## Environment and render constraints

- Existing map projection, terrain seed, story positions and navigation clearance are intentional. The actual cave and mine entrances lead to distinct underground coordinates; two rubble-ended caves remain sealed. Watchtower ladder is player traversal, not new predator climbing AI. Preserve bridge orientation and approach, walkable 16 m pier, and physical floor matching visual geometry. Deep water remains impassable; there is no swimming mechanic.
- Vegetation uses deterministic variants, coherent silhouettes and overlapping LODs, complementary depth-writing GPU fades and CPU allocation margin. Do not bring back hard model swaps at distance thresholds. Geometric culling must not remove physics, interactivity or the backing roof/building silhouette.
- Generated base-colour, normal and roughness tile maps are deterministic; share materials and geometry, instance repeated details and batch static room props. Prefer authentic weathered regional architecture, damp cave stone and separate industrial LUMEN materials. Portal-aware interior culling and local light pools avoid new per-room active shader slots. Boarded sight gaps permit looking, not physical passage. Keep the centre corridor/entrances open.
- Water follows actual terrain depth and river direction, tiled only over submerged terrain; lakes use calmer ripples. One PBR shader, depth/flow texture and normal atlas; no second full-world planar water render or fluid solver on mobile. Bridge/shore cues remain readable at night. A single mobile-capped mirror is an intentional exception with fallback.
- Static dry mobile render gate: 35 standard views at 640×360, each ≤60,000 triangles and ≤140 draw calls. A visible rigged predator adds geometry: report its own combat cost separately. These are geometry budgets, not measured physical Android FPS. Preserve manual quality presets, automatic resolution regulation, no gameplay changes from render quality.

## Audio and credits

- Five surface footsteps, crouch/sprint and breathing, spatial movement/props, water/room ambience, door and puzzle sounds, warning/attack/growl and co-op movement. Audible danger must stand out without drowning quiet exploration. Attenuate through walls and distance; one-shot shared interactions play once, not when receiving a state snapshot. Use separate world, threat and atmosphere groups, touch-unlocked audio, persisted volume, independent mute, pause/resume and procedural fallback. Offline PCM tests compare spatial channels, near/far/obstructed/crouched sounds, peak below 0.88, mute exactly zero; approximate phone band 220–6000 Hz does not measure real acoustic loudness. Preserve the cave reflection tail rather than stopping the effect source prematurely.
- 46 clips from 19 CC0 sources assembled into the local Ogg Opus bank (see [source credits and exact edits](../assets/audio/SOURCES.md)), bounded voice concurrency with threat priority; original procedural fallback. No commercial game recordings or music. Radio distress and story text do not constitute full spoken dialogue.
- Photographic wood derivatives: Poly Haven CC0, see [texture credits](../assets/textures/SOURCES.md). Other procedural building, cave and material artwork is original. Keep [model asset sources and rig pipeline](../ASSET_PIPELINE.md); a new external asset needs an origin/license and runtime budget. No paid asset/service without approval.

## Regression commands

Run from the repository root with Node 22+, Python/Playwright and local Three.js 0.182.0. THREE is the Three.js package directory, CHROMIUM its executable; BASE is a distinct older checkout and OUT a writable output directory. Commands below document harness entrypoints, not a new claim that every test ran in this documentation-only cleanup.

```sh
find src -name '*.js' -print0 | xargs -0 -n1 node --check
node --test $(find src -name '*.test.js')
python tools/check-valley.py THREE CHROMIUM --campaign-only --investigation
python tools/check-valley.py THREE CHROMIUM --mobile --screenshots OUT
python tools/check-valley.py THREE CHROMIUM --forest-lod
python tools/check-valley.py THREE CHROMIUM --interiors
python tools/check-valley.py THREE CHROMIUM --navigation
python tools/check-valley.py THREE CHROMIUM --stealth
python tools/check-valley.py THREE CHROMIUM --distraction
python tools/check-valley.py THREE CHROMIUM --cabin-puzzle
python tools/check-valley.py THREE CHROMIUM --hiding --screenshots OUT
python tools/check-valley.py THREE CHROMIUM --lumen
python tools/check-valley.py THREE CHROMIUM --sound-design
python tools/check-valley.py THREE CHROMIUM --audio-mix
python tools/check-valley.py THREE CHROMIUM --touch-save
python tools/check-hud.py THREE CHROMIUM
python tools/check-adaptive.py THREE CHROMIUM
python tools/check-workshop.py THREE CHROMIUM
python tools/check-interior-atmosphere.py THREE CHROMIUM
python tools/check-open-exploration.py THREE CHROMIUM
python tools/check-coop-browser.py THREE CHROMIUM . --relay
python tools/check-investigation-coop.py THREE CHROMIUM .
python tools/check-upgrade-save.py THREE CHROMIUM BASE
python tools/check-save-recovery.py CHROMIUM
CHROMIUM_PATH=CHROMIUM python tools/check-predator-v4.py THREE OUT
python tools/check-architecture.py THREE CHROMIUM BASE OUT
```

Campaign navigation harness reconstructs the route with real in-game movement/interactions, flood-fill and controlled threat; it is not human playtime. Run full route and both outcomes, actual touch/pointer controls, save/reload/migration, denied wrong-order actions and visual/budget checks before publication. The local relay tests game-level protocol, authority and reconnect, not public NAT connectivity. Architectural comparison against BASE is suitable for changes meant to preserve old colliders; use the relevant pre-change checkout rather than requiring identical colliders after intentional gameplay geometry updates.

## Remaining work / release gates

- Real POCO/tablet playtest: subjective fear, discoverability, controls, sound, FPS/95th-percentile frame time, RAM and heat over 30–60 minutes; no physical performance guarantee from SwiftShader. Real two-phone PeerJS/WebRTC on same Wi-Fi and separate internet connections, reconnect, shared puzzles, hidden/visible attack, revival, different votes with identical outcome. Record exact lobby error if no data channel. Historical public signalisation reached lobby but data channel timed out in cloud; cause on Android unconfirmed. For broader public use, review TURN quota and short-lived credentials.
- Continue original visual/animation polish, more consequential environmental actions and discoveries (not extra walking or collecting pages), a useful optional map/journal of explored sites and shortcuts. Evaluate remaining predator reactions at doors/cover using the current 14-clip model; do not assume the previous five-clip gaps remain unchanged. Preserve open exploration. Original voice interpretation, adjustable/remappable touch layout and gamepad coverage still need verification/implementation as appropriate. Never treat a single playable chapter as finished commercial content.
- Further scope and priorities: [original horror quality audit](world-design/HORROR-QUALITY-AUDIT.md), [map build plan](world-design/NEW-WORLD-BUILD-PLAN.md), [upgrade scope](2027-HORROR-UPGRADE.md). Historical audits are evidence of decisions, not a queue of already-completed fixes.

## Design references retained from implementation passes

Original design, not copied commercial content: [Creative Assembly: Building Fear](https://www.gdcvault.com/play/1021852/contactUs), [Amnesia: The Bunker 1.1](https://frictionalgames.com/2023-06-amnesia-the-bunker-updated-1-1/), [HPL3 developer material](https://wiki.frictionalgames.com/page/HPL3/Amnesia%3A_The_Bunker), [SOMA principles](https://frictionalgames.com/2013-12-the-five-foundational-design-pillars-of-soma/), [SOMA narrative layers](https://frictionalgames.com/2014-04-4-layers-a-narrative-design-approach/), [SOMA sound](https://frictionalgames.com/2015-09-soma-behind-the-sound/), [Alien: Isolation mobile](https://www.feralinteractive.com/en/news/run-hide-survive-alien-isolation-out-now-on-ios-android/), [Capcom survival horror](https://game.capcom.com/residentevil/uk/umbrella-20200821110000.html), [Naughty Dog water SIGGRAPH](https://advances.realtimerendering.com/s2016/), [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html), [Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/) and [audio autoplay](https://developer.chrome.com/blog/web-audio-autoplay/). Revisit the primary sources when modifying the relevant mechanic.

## Main menu (18.3)

- Cinematic camera renders the authored camp and forest independently from the player's spawn and save transform. The menu has limited 24/30 FPS rendering, pauses rendering while hidden, honors reduced motion, and releases its presentation-only fog and cloned rig on entry. The preview never changes story, health, pickups, or predator AI.
- Continue leads when a valid checkpoint exists and shows its saved location and local timestamp. New game asks for confirmation before replacing prior progress; it does not delete the checkpoint on click. An active CO-OP session cannot accidentally be continued as a solo checkpoint.
- One set of graphics, sound and control preferences is shared between title and pause menus; credits link to asset licenses. Ambient sound is opt-in before entering (browser autoplay restrictions). Solo return to menu asks about unsaved progress.
- Browser regression: `python tools/check-main-menu.py THREE CHROMIUM [SCREENSHOT_DIR]`. The regular visual probes explicitly render the gameplay camera rather than the title camera.

## Horror Update 19.0 — herný základ

- Zachované schválené menu, bezpečný checkpoint a fyzická kampaň. Nové izolované recovery moduly zabezpečujú vedomý návrat po strate WebGL. Bootstrap zachytí nedostupný modul/CDN a ponúkne opakovanie bez mazania checkpointu.
- Nový hráč vyberá Príbeh/Survival/Hardcore; legacy v1 checkpoint je Survival seed 0. Hostiteľ v8 určuje nemenný profile, guest ho použije po synchronizácii. Seed ovplyvňuje optional ambience, patrol direction a polohy dvojice existujúcich pivničných zásob a rozloženie A/B pák na troch nepovinných terénnych prístrojoch bez zmeny ID či povinných predmetov.
- Tri fyzické optional terrain investigations a dve paired evidence varianty, nezávislé poradie a sólo cesta existujú; oba pôvodné konce sú dostupné, nový dôsledok mení fyzický svet. Brána v jaskyni sa po otvorení nezatvára, legacy uzavretá brána má zadné mechanické uvoľnenie. Núdzové phosphor značky sa ukážu v tme, bez nového side quest gate.
- Input nastavenia, voliteľná mapa objavených miest, tréning, gamepad, accessibility a SK/EN texty vrátane pôvodných slovenských nahovorených stôp s EN transcriptom. Zachovať pôvodné slovenské dekoratívne tabule (nie herné nápovedy).
- 17-bone original researcher GLB, 9 pose clips a lokálny model rúk/baterky; animácie nie sú kolízne ani sieťová autorita. V aktívnej hre pripočítaj 1 viewmodel draw call a 1 516 tris, pri viditeľnom spoluhráčovi 10 draw calls a 8 068 tris. Standard dry 35 pohľadov bez aktívneho viewmodelu/remote/viditeľného predátora zostáva samostatná kontrolná báza.
- CO-OP v8 má explicitné hlásenie odlišnej verzie; na host/guest musí byť rovnaký build. Lokálny relay nie je potvrdený verejný TURN. Kandidát bez pevného poverenia vyžaduje konfiguráciu bezpečného relay a test na skutočných sieťach pred verejným multiplayerom.
- Hlavný vývojový stav a presné výsledky sú v [RELEASE-19-STATUS](RELEASE-19-STATUS.md). Kapitola 2 sa nezačína. Android APK/AAB a Google Play práce zámerne odložené do dokončenia prvej hry.

## Horror Update 19.1 — zjednodušenie

- Aktuálny [audit a zoznam odstránených prvkov](HORROR-RESTRAINT-AUDIT.md). Bez nových mechaník, kapitoly 2 a Android balenia. Ukladanie, CO-OP v8 a fyzické interakcie zostávajú kompatibilné.

- **Aktuálny vykonateľný zoznam priorít:** [AAA audit 19.1 vrátane reálnych záberov a úloh AAA-01 až AAA-15](world-design/AAA-QUALITY-AUDIT-19-1.md). Audit je plán kvality, nie už implementované funkcie; nemeniť kapitolu ani balenie.

- **Hĺbkový produkčný QA audit 19.1:** [výsledky a priority](world-design/DEEP-QA-AUDIT-19-1.md), [matica 64 kontrol](world-design/QA-TEST-MATRIX-19-1.csv) a [reprodukčné dôkazy](world-design/AAA-DEEP-QA-EVIDENCE-19-1.zip). Pred vizuálnym rozširovaním majú prednosť S1 chyby portrait a modálneho režimu, následne tempo predátora, render a zvuk; nálezy nie sú implementované opravy.


## Horror Update 19.2 — QA fixes

- **Aktuálny stav:** [QA-FIXES-19-2](world-design/QA-FIXES-19-2.md) obsahuje potvrdené opravy, dynamické testy, porovnania a zostávajúce release brány. Predátor fyzicky hliadkuje aj v podzemí, sólo modal/portrait sú férové, culling je presentation-only, CO-OP start je viazaný na hosta; žiadna kapitola 2, APK/AAB ani zmena save schema alebo v8 wire.

### AAA-10 LUMEN environmental presentation

The existing bunker dispatch desk, access/evacuation records, diagnostics bench, acoustic experiment bench, containment chambers and archive have purpose-specific institutional signage and equipment. Worn low wall strips distinguish the access, service and observation zones without adding traversable boundaries. The matching M-07 cartridge and receiving slot share a visual language: a teal/ochre label and keyed cartridge, shallow guides, a dark recess and an indicator that changes only when the authoritative module state is mounted. The archive is blank until power is restored; its self-lit display is no longer washed out by the flashlight. The quiet/bright route selector logic, module and evidence IDs, collision layouts, interaction ranges, light pool, audio and power choices are unchanged. No new pickups, lights, material batches, map areas or textures were introduced; existing sign textures were redrawn and repeated drain bars reduced to offset decorative hardware geometry.

The paired test `python tools/check-lumen-art-paired.py THREE CHROMIUM BASELINE OUT` captures identical real game views and exercises the actual mobile debug lab's denied premature actions, module retrieval, quiet selection, insertion, and activation. It compares collision occupancy and scene draw counts/triangles with the prior build. This is software Chromium evidence, not physical Android certification.

Paired 640×360 debug-lab verification: all eleven same-camera views reduced triangles (82–204 fewer per view), maximum 11,646 triangles and 119 calls, with some close views +1–3 calls from localized visibility. The absolute dry-scene 140/60k budget passes in this isolated lab; normal full-game actor and physical-phone budgets require separate evidence. Collision grid (0.5 m) and state transitions match the baseline. The first strict zero-draw-growth comparison flagged the local call deltas; the final acceptance enforces the explicit 140/60k budget, bounded ≤5 per-view call delta, and no triangle regression. Inspection also found two inherited wall signs behind cladding; both were positioned in front of it and away from the support ribs. No scene/gameplay object repositioning besides these decorative signs.
