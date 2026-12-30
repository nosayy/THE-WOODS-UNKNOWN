"""Run from repo root with Python Playwright, Chromium and a local three@0.182.0 directory."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
assert (root / "build/three.module.js").exists()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
    page = browser.new_page(has_touch=True, viewport={"width": 640, "height": 360})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    def serve(route):
        url = route.request.url
        if url.startswith("https://cdn.jsdelivr.net/npm/three@0.182.0/"):
            folder, relative = root, url.split("0.182.0/")[1]
        elif url.startswith("http://localhost/"):
            folder, relative = Path.cwd(), url.split("localhost/")[1] or "index.html"
        else:
            return route.abort()
        path = (folder / relative).resolve()
        if not path.is_relative_to(folder) or not path.is_file():
            return route.abort()
        if path == Path("src/main.js").resolve():
            # Step the actual frame callback manually on software WebGL.
            code = path.read_text().replace("renderer.setAnimationLoop(", "window.renderOnce=(")
            return route.fulfill(content_type="application/javascript",body=code+"\n"+Path("tools/check-valley-browser.js").read_text())
        route.fulfill(path=path,headers={"Access-Control-Allow-Origin":"*"})

    page.route("**/*",serve)
    page.goto("http://localhost/")
    assert not errors, errors
    result = page.evaluate("window.checkValley()")
    print(result)
    assert not errors, errors
    assert result["valid"] and result["restore"] and result["sight"] == [True, False]
    assert not result["blockedGates"] and not result["missed"] and not result["blockedItems"]
    assert result["tracks"] and result["draws"] > 0
    assert len({pose[1] for pose in result["poses"]}) == 4
    print(page.evaluate("window.checkCampaign()"))
    page.evaluate("window.checkRoofs()")
    print(page.evaluate("window.checkSounds().then(result => result.peaks)"))
    assert not errors, errors
    browser.close()
