"""Normal mobile game start, skipped intro and alternate route, real game frames."""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=["--no-sandbox","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--autoplay-policy=no-user-gesture-required"])
    page=browser.new_page(has_touch=True,viewport={"width":640,"height":360})
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: print(m.text,flush=True) if m.text.startswith("NONLINEAR ") else None)
    def serve(r):
        u=urlparse(r.request.url)
        if u.hostname=="cdn.jsdelivr.net" and "three@0.182.0/" in u.path:folder,rel=three,u.path.split("0.182.0/")[1]
        elif u.hostname=="localhost":folder,rel=repo,u.path.lstrip("/") or "index.html"
        else:return r.abort()
        f=(folder/rel).resolve()
        if not f.is_relative_to(folder) or not f.is_file():return r.abort()
        if f==repo/"src/main.js":
            return r.fulfill(content_type="application/javascript",body=f.read_text().replace("renderer.setAnimationLoop(","window.renderOnce=(")+"\n"+(repo/"tools/check-open-exploration-browser.js").read_text()+"\n"+(repo/"tools/check-nonlinear-routes-browser.js").read_text())
        return r.fulfill(path=f,headers={"Access-Control-Allow-Origin":"*"})
    page.route("**/*",serve)
    page.goto("http://localhost/",wait_until="domcontentloaded",timeout=120000)
    page.wait_for_function("typeof window.openExploration==='function'",timeout=120000)
    page.locator("#enter-button").tap()
    page.wait_for_function("document.body.classList.contains('is-touch-playing')")
    if "--routes" in sys.argv:
        only=sys.argv[sys.argv.index("--only")+1] if "--only" in sys.argv else None
        rows=page.evaluate("name=>checkNonlinearRoutes(name)",only)
        assert len(rows)==(1 if only else 12) and all(row["pass"] for row in rows),rows
        print(f"ALL {len(rows)} physical routes passed",flush=True)
    else: print(page.evaluate("openExploration()"),flush=True)
    assert not errors,errors
    browser.close()
