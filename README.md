# THE WOODS: UNKNOWN

Kooperatívny first-person survival horror pre dvoch hráčov.
Hra je postavená na JavaScripte a Three.js; online spojenie dvoch hráčov
bude doplnené cez PeerJS v ďalšej etape.

## Aktuálny stav

- [x] Blok 1 — technický základ a prvá 3D lesná scéna
- [ ] Blok 2 — FPS pohyb, kamera a kolízie
- [ ] Bloky 3–20 — podľa vývojového plánu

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
- FPS ovládanie, kolízie a multiplayer sa pridávajú v samostatných blokoch.
