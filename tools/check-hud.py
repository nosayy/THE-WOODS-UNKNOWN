"""Measure and capture the actual mobile HUD with WebGL and Playwright touch.
Run: python tools/check-hud.py <three-package> <chromium> [screenshots-dir]
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve()
screens=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
if screens: screens.mkdir(parents=True,exist_ok=True)
helper="""
window.hudFixture=(kind)=>{
  if(kind==="notebook"){
    const x=2.35,z=-25.35;
    camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
    camera.lookAt(x,0,z-2.7);hasPreviousSnapshotPosition=false;
    const target=interactionSystem.update(camera.position,true);
    window.renderOnce();
    return target?.id;
  }
  window.renderOnce();
  if(kind==="stress"){
    // Exercise simultaneous legal presentation states without forging network
    // transitions: runtime health/stamina/battery functions, then the context
    // visibility/state classes the respective systems would drive.
    updateHealthHud({current:26,ratio:.26,condition:"critical",incapacitated:false});
    flashlightCharge=9;updateBatteryHud();
    updateStaminaHud({current:19,max:100,ratio:.19,exhausted:false});
    revivePrompt.hidden=false;
    reviveHint.textContent="PREBIEHA OŽIVOVANIE SPOLUHRÁČA";
    reviveButton.textContent="ZRUŠIŤ OŽIVOVANIE";
    reviveProgressFill.style.width="56%";
    healingOverlay.hidden=false;
    healingStatus.textContent="OŠETRUJEŠ SA · ZOSTAŇ NA MIESTE";
    healingFill.style.width="55%";
    statusLabel.textContent="ENTITA SA NAPRIAHLA / UHNI!";
    interactionPrompt.hidden=false;
    interactionPrompt.querySelector("span").textContent="STARÝ POĽNÝ ZÁPISNÍK";
    interactionButton.textContent="OTVORIŤ ZÁPISNÍK";
  }
  return true;
};
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2],args=["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    for w,h in [(640,360),(844,390)]:
        page=browser.new_page(has_touch=True,viewport={"width":w,"height":h},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
        def serve(route):
            url=route.request.url
            if url.startswith("https://cdn.jsdelivr.net/npm/three@0.182.0/"):
                folder,relative=three,url.split("0.182.0/")[1]
            elif url.startswith("http://localhost/"):
                folder,relative=repo,urlparse(url).path.lstrip("/") or "index.html"
            else: return route.abort()
            path=(folder/relative).resolve()
            if not path.is_relative_to(folder) or not path.is_file(): return route.abort()
            if path==repo/"src/main.js":
                source=path.read_text().replace("renderer.setAnimationLoop(","window.renderOnce=(")
                return route.fulfill(content_type="application/javascript",body=source+"\n"+helper)
            route.fulfill(path=path,headers={"Access-Control-Allow-Origin":"*"})
        page.route("**/*",serve)
        page.goto("http://localhost/")
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game' && document.body.classList.contains('is-touch-playing')")
        page.evaluate("window.hudFixture('normal')")
        assert page.locator("#objective-text").inner_text()=="Preskúmať opustený tábor"
        assert not page.locator("#objective-hint").is_visible()
        page.locator("#objective-details-toggle").tap()
        assert page.locator("#objective-hint").is_visible()
        assert "poľný zápisník" in page.locator("#objective-hint").inner_text().lower()
        page.locator("#objective-details-toggle").tap()
        assert not page.locator("#objective-hint").is_visible()
        if screens: page.screenshot(path=str(screens/f"{w}x{h}-explore.png"))
        actual=page.evaluate("window.hudFixture('notebook')")
        assert actual=="field-notebook",actual
        page.locator("#interaction-button").tap()
        assert page.locator("#journal-overlay").is_visible()
        page.locator("#journal-close-button").tap()
        assert not page.locator("#journal-overlay").is_visible()
        assert page.locator("#objective-text").inner_text()=="Zistiť, kam vedú stopy"
        assert not page.locator("#objective-hint").is_visible()
        page.evaluate("window.hudFixture('stress')")
        page.wait_for_function("document.querySelector('#scene-status').classList.contains('is-urgent')")
        page.locator("#objective-details-toggle").tap()
        assert page.locator("#side-objective-text").is_visible()
        assert page.locator("#objective-hint").is_visible()
        assert "záznamník" in page.locator("#objective-hint").inner_text().lower()
        # Check actual DOM rectangles and pointer targets, not screenshot OCR.
        result=page.evaluate("""()=>{
          const ids=['health-hud','battery-hud','stamina-hud','objective-hud','scene-status','audio-toggle','pause-button','joystick','stone-button','flashlight-button','jump-button','crouch-button','sprint-button','interaction-prompt','revive-prompt','healing-overlay'];
          const rects=Object.fromEntries(ids.map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}];}));
          const issues=[];const pairs=[];
          for(let i=0;i<ids.length;i++){
            const id=ids[i],r=rects[id];
            if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.w<1||r.h<1)issues.push('out:'+id);
            for(let j=i+1;j<ids.length;j++){
              const other=ids[j],o=rects[other];
              if(Math.min(r.right,o.right)-Math.max(r.x,o.x)>.5 && Math.min(r.bottom,o.bottom)-Math.max(r.y,o.y)>.5)pairs.push(id+' x '+other);
            }
          }
          const targets=['audio-toggle','pause-button','joystick','stone-button','flashlight-button','jump-button','crouch-button','sprint-button','objective-details-toggle','interaction-button','revive-button'];
          for(const id of targets){
            const el=document.getElementById(id),r=el.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            if(!at||!(el===at||el.contains(at)))issues.push('not tappable:'+id+' by '+at?.id);
            if(id!=='objective-details-toggle'&&(r.width<44||r.height<44))issues.push('too small:'+id);
          }
          const central={x:innerWidth*.5,y:innerHeight*.5};
          for(const [id,r] of Object.entries(rects))if(r.x<central.x&&r.right>central.x&&r.y<central.y&&r.bottom>central.y)issues.push('crosshair:'+id);
          return {viewport:[innerWidth,innerHeight],rects,issues,pairs};
        }""")
        print(result,flush=True)
        assert not result["issues"] and not result["pairs"],result
        if screens: page.screenshot(path=str(screens/f"{w}x{h}-stress.png"))
        page.locator("#objective-details-toggle").tap()
        assert not page.locator("#side-objective-text").is_visible()
        page.locator("#pause-button").tap()
        assert page.locator("#pause-menu").is_visible()
        page.locator("#resume-button").tap()
        assert not page.locator("#pause-menu").is_visible()
        assert not errors,errors
        page.close()
    desktop=browser.new_page(has_touch=False,viewport={"width":1024,"height":640})
    desktop.route("**/*",serve)
    desktop.goto("http://localhost/")
    desktop.locator("#enter-button").click()
    desktop.wait_for_function("document.pointerLockElement && document.body.classList.contains('is-playing')",timeout=6000)
    assert not desktop.locator("#objective-hint").is_visible()
    desktop.keyboard.press("h")
    assert desktop.locator("#objective-hint").is_visible()
    desktop.keyboard.press("h")
    assert not desktop.locator("#objective-hint").is_visible()
    print("Desktop H toggles the optional clue in pointer lock",flush=True)
    desktop.close()
    browser.close()
