"""Opt-in real-render mobile title/game/pause performance regression.
Usage: python tools/check-performance-profiler.py THREE CHROMIUM [CYCLES=5] [--gpu] [--edge] [--sharp] [--cap60]
Uses SwiftShader software WebGL. Numbers are diagnostic, NOT physical POCO FPS.
"""
from pathlib import Path
from urllib.parse import urlparse
import json
import sys
from playwright.sync_api import sync_playwright

root = Path.cwd()
three = Path(sys.argv[1]).resolve()
chrome = sys.argv[2]
cycles = int(sys.argv[3]) if len(sys.argv)>3 and sys.argv[3].isdigit() else 5
gpu_diagnostics="--gpu" in sys.argv
edge_aa="--edge" in sys.argv
cap60="--cap60" in sys.argv
sharp="--sharp" in sys.argv or cap60
errors=[]

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=[
        "--no-sandbox","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader",
        "--autoplay-policy=no-user-gesture-required"
    ])
    context=browser.new_context(has_touch=True,is_mobile=True,viewport={"width":640,"height":360},device_scale_factor=3 if sharp else 1)
    # Force only the clipboard permission fallback (the game, WebGL,
    # animation loop and performance clocks are all real browser behavior).
    context.add_init_script("""Object.defineProperty(navigator,'clipboard',{
      configurable:true,value:{writeText:()=>Promise.reject(new Error('clipboard denied by test fixture'))}
    });""")

    def serve(route):
        u=urlparse(route.request.url)
        if u.hostname=="localhost":
            folder,rel=root,u.path.lstrip("/") or "index.html"
        elif u.hostname=="cdn.jsdelivr.net" and "three@0.182.0/" in u.path:
            folder,rel=three,u.path.split("0.182.0/")[1]
        else:
            return route.abort()
        f=(folder/rel).resolve()
        if not f.is_file() or not f.is_relative_to(folder):
            return route.abort()
        return route.fulfill(path=f,headers={"Access-Control-Allow-Origin":"*","Cache-Control":"no-store"})

    if sharp: context.add_init_script("localStorage.setItem('woods-graphics-v1', JSON.stringify({quality:'high',brightness:1}))")
    page=context.new_page()
    page.set_default_timeout(120000)
    page.route("**/*",serve)
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto("http://localhost/?debug=perf"+("&stages=1" if gpu_diagnostics else "")+("&aa=sharp" if sharp else "&aa=edge" if edge_aa else "")+("&fps=60" if cap60 else ""),wait_until="domcontentloaded")
    rows=[]

    def idle_title():
        page.wait_for_function("document.querySelector('#enter-button') && !document.querySelector('#enter-button').disabled")
        assert page.locator("#performance-overlay").is_hidden()
        assert page.locator("#performance-copy").count()==1
        assert page.locator("#performance-copy").is_hidden()
        assert page.locator("#performance-overlay").evaluate("(e)=>getComputedStyle(e).pointerEvents")=="none"

    def pause_report():
        page.locator("#pause-button").tap()
        assert page.locator("#pause-menu").is_visible()
        page.locator("#performance-overlay").wait_for(state="hidden")
        page.locator("#performance-copy").tap()
        page.locator("#performance-report-text").wait_for(state="visible")
        assert page.locator("#performance-report-text").evaluate("(e)=>e.readOnly")
        result=json.loads(page.locator("#performance-report-text").input_value())
        assert result["sampleCount"]>0 and result["gameplayFrames"]>result["frameIntervals"]
        assert result["p95FrameMs"]>0 and result["sessionMaxFrameMs"]>0
        assert result["counters"]["latest"]["drawCalls"]>0 and result["counters"]["latest"]["triangles"]>0
        assert result["sampleCount"]<=result["sampleCapacity"]
        assert result["rendererBackend"]=="software",result
        assert result["deviceEvidence"]=="browser-automation",result
        assert result["touchProfile"] is True and result["localLightFastPath"] is True
        assert result["build"].startswith("HORROR-"),result
        assert "userAgent" not in result and "location" not in result
        if gpu_diagnostics:
            assert result["gpu"] is not None and 0<=result["gpu"]["samples"]<=120
            assert result["gpu"]["p95Ms"] is None or result["gpu"]["p95Ms"]>=0
            assert result["msaaSamples"]>=0
            assert result["stages"]["worldP95Ms"] is not None and result["stages"]["submitP95Ms"] is not None
        if cap60:
            assert result["staticPropDrawsSaved"]["cabin"]>=14 and result["staticPropDrawsSaved"]["bunker"]>=12,result
            assert result["frameCap"]["targetFps"]==60 and result["frameCap"]["rendered"]>0 and result["graphics"]["frameCap"]==60,result
        if sharp:
            assert result["msaaSamples"]==0 and result["edgeAA"] is None and result["graphics"]["sharp"] is True,result
        if edge_aa:
            assert result["msaaSamples"]==0 and result["edgeAA"]["frames"]>0 and result["edgeAA"]["width"]>0,result
        return result

    for cycle in range(cycles):
        idle_title()
        page.locator("#enter-button").tap()
        if page.locator("#menu-new-confirm").is_visible():
            page.locator("#confirm-new-game-button").tap()
        page.wait_for_function("!document.querySelector('#performance-overlay').hidden && /^\\d+(?:\\.\\d+)? FPS/.test(document.querySelector('#performance-overlay').textContent)")
        first=pause_report()
        page.wait_for_timeout(600)
        # Repeated export during pause must not accumulate paused frames or
        # clock time despite the renderer continuing to present a static view.
        page.locator("#performance-copy").tap()
        repeated=json.loads(page.locator("#performance-report-text").input_value())
        for key in ["gameplayFrames","frameIntervals","sessionActiveMs","counters"]:
            assert repeated[key]==first[key],(key,first,repeated)
        page.locator("#resume-button").tap()
        page.wait_for_function("!document.querySelector('#performance-overlay').hidden")
        page.wait_for_timeout(1200)
        second=pause_report()
        assert second["gameplayFrames"]>first["gameplayFrames"],(first,second)
        assert second["sessionActiveMs"]>first["sessionActiveMs"],(first,second)
        rows.append({
            "cycle":cycle+1,"windowP95Ms":second["p95FrameMs"],"sessionP95Ms":second["sessionP95FrameMs"],"sessionP95AboveMs":second["sessionP95AboveMs"],
            "frames":second["gameplayFrames"],"activeSeconds":round(second["sessionActiveMs"]/1000,2),
            "calls":second["counters"]["latest"]["drawCalls"],
            "triangles":second["counters"]["latest"]["triangles"],
            "geometries":second["counters"]["latest"]["geometries"],
            "textures":second["counters"]["latest"]["textures"],
            "heapMiB":second["counters"]["latest"]["jsHeapMiB"],
        })
        print("Software mobile cycle",rows[-1],flush=True)
        page.locator("#return-menu-button").tap()
        page.locator("#confirm-return-menu-button").tap()
        # Real return action reloads the document and destroys old resources.
        idle_title()

    assert not errors,errors
    # Compare like-for-like counts across fresh identical camp launches. A
    # bounded texture/geometry plateau is helpful; heap and software FPS are
    # reported but not asserted as physical device limits.
    geometries=[row["geometries"] for row in rows]
    textures=[row["textures"] for row in rows]
    assert all(v is not None for v in geometries+textures)
    assert max(geometries)-min(geometries)<=10,rows
    assert max(textures)-min(textures)<=10,rows
    print("Software browser: title/game/pause/return stress, bounded sample/counters and manual copy fallback passed",flush=True)
    context.close()
    browser.close()
