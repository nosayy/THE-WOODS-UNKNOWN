# THE WOODS: UNKNOWN

Kooperatívny first-person survival horror pre dvoch hráčov.
Hra je postavená na JavaScripte a Three.js; online spojenie dvoch hráčov
bude doplnené cez PeerJS v ďalšej etape.

## Aktuálny stav

- [x] Blok 1 — technický základ a prvá 3D lesná scéna
- [ ] Blok 2 — FPS pohyb, kamera a základné kolízie (implementované, čaká na test v prehliadači)
- [x] Blok 3 — rozšírený les, podrasť a atmosféra (implementované, čaká na test v prehliadači)
- [ ] Bloky 4–20 — podľa vývojového plánu

## Spustenie prototypu

Projekt používa ES moduly a import mapu. Nespúšťaj `index.html`
priamo cez `file://`; otvor ho cez lokálny HTTP server.

### Python

V koreňovom priečinku projektu spusti:

```bash
python -m http.server 8000
```

Potom otvor v prehliadači:

```text
http://localhost:8000
```

Na načítanie Three.js z CDN je potrebné internetové pripojenie.

## Technológie

- Three.js 0.182.0 — 3D scéna a WebGL renderer
- ES Modules a natívna import map
- PeerJS — plánované pre online CO-OP (zatiaľ nie je implementované)

## Poznámky k vývoju

- Three.js a jeho prípadné addony musia používať rovnakú verziu a CDN.
- Renderer používa `setAnimationLoop()`.
- Blok 2 používa oficiálny addon `PointerLockControls` z rovnakej verzie Three.js.
- Ovládanie: WASD pohyb, myš rozhliadanie, Shift beh, Space skok, Escape pauza.
- Kolízie sú v tejto fáze jednoduché kruhové prekážky pre stromy/kamene a oblasť chaty.
- Multiplayer sa pridáva v samostatnej etape; zatiaľ ide o lokálny single-player prototyp.


## Ovládanie (Blok 2 — runtime test čaká)



- Klikni na **ZOBRAZIŤ PROTOTYP** a povoľ zachytenie kurzora.
- `W A S D` — pohyb
- Myš — rozhliadanie
- `Shift` — beh
- `Space` — skok
- `Escape` — pauza / uvoľnenie kurzora


## Blok 3 — lesné prostredie

- Procedurálna textúra lesnej pôdy bez externých assetov.
- Hustejšie rozmiestnenie stromov a kameňov.
- 520 inštancií trávy/podrastu a 9 popadaných kmeňov; inštancovanie znižuje počet draw callov.
- Zachovaná cesta k opustenej chate a pôvodné kolízie hráča.
- Blok 3 je implementovaný; vizuálny a výkonový test v prehliadači ešte čaká.
