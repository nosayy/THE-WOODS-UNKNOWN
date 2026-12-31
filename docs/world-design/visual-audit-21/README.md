# Reprodukcia auditu 21.0

Všetky obrázky sú z runtime Three.js commitu c9d4282dbe043a79da64e620fda55625d0210ea3. Fixtúry sú určené výhradne na lokálne QA, nič v hre neukladajú ani nenasadzujú. Katalóg nastavuje kameru priamo a inscenuje aktérov; nie je to herná trasa. Aktívna trasa naproti tomu používa skutočné frame callbacky, navigáciu, vstupy, interakcie, zdravie a AI a kreslí vybrané intervaly. Simulačný čas a softvérový WebGL sa nesmú interpretovať ako FPS/dĺžka hry na mobile.

Spúšťať z koreňového priečinka repozitára. Python Playwright, Chromium s funkčným WebGL2/SwiftShader, Three.js npm distribúcia presne r182. Výstupy ukladať mimo repozitára. Napríklad:

    python docs/world-design/visual-audit-21/catalog.py /path/to/three /path/to/chromium /tmp/woods-catalog
    python docs/world-design/visual-audit-21/active-route.py /path/to/three /path/to/chromium /tmp/woods-route adaptive 4 survival
    python docs/world-design/visual-audit-21/perf-probe.py /path/to/three /path/to/chromium /tmp/woods-perf
    node docs/world-design/visual-audit-21/terrain-audit.mjs /tmp/terrain-metrics.json

Aktívny route harness vychádza z existujúceho tools/audit-live-route.js a len zachová vybrané GPU rendery. Viaceré aktérske sondy vykonajú doplnkový render po frame callbacku; ich count je preto kumulatívny a nepatrí do výkonovej tabuľky hlavných framov. CATALOG.json označuje blokovanú staged kameru tower-deck, nie potvrdený gameplay bug. Ostatné dôkazy sú v štyroch JPEG atlasoch a JSON telemetrii. Raw screenshoty 87 nových renderov sme nahradili výberom; opätovný beh fixtúr ich vytvorí.
