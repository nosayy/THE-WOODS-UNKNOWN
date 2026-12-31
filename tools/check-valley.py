"""Run from repo root with Python Playwright, Chromium and a local three@0.182.0 directory."""
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
assert (root / "build/three.module.js").exists()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[2] if len(sys.argv)>2 and not sys.argv[2].startswith("--") else "/usr/bin/chromium", args=["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--no-sandbox","--autoplay-policy=no-user-gesture-required"] if "--sound-design" not in sys.argv else ["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--no-sandbox"])
    page = browser.new_page(has_touch=True, viewport={"width": 640, "height": 360},device_scale_factor=2 if "--touch-save" in sys.argv else 1)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    def serve(route):
        url = route.request.url
        if url.startswith("https://cdn.jsdelivr.net/npm/three@0.182.0/"):
            folder, relative = root, url.split("0.182.0/")[1]
        elif url.startswith("http://localhost/"):
            folder, relative = Path.cwd(), urlparse(url).path.lstrip("/") or "index.html"
        else:
            return route.abort()
        path = (folder / relative).resolve()
        if not path.is_relative_to(folder) or not path.is_file():
            return route.abort()
        if path == Path("src/main.js").resolve():
            # Step the actual frame callback manually on software WebGL.
            code = path.read_text().replace("renderer.setAnimationLoop(", "window.renderOnce=(")
            test_script=Path("tools/mobile-views.js" if "--mobile" in sys.argv else "tools/check-valley-browser.js").read_text()
            if "--lumen" in sys.argv:
                test_script+="\n"+Path("tools/check-lumen-browser.js").read_text()
            if "--hiding" in sys.argv:
                test_script+="\n"+Path("tools/check-hiding-browser.js").read_text()
            if "--touch-save" in sys.argv:
                test_script+="\n"+Path("tools/check-touch-save-browser.js").read_text()
            if "--navigation" in sys.argv:
                test_script+="\n"+Path("tools/check-navigation-browser.js").read_text()
            if "--interiors" in sys.argv:
                test_script+="\n"+Path("tools/check-interiors-browser.js").read_text()
            if "--forest-lod" in sys.argv:
                test_script+="\n"+Path("tools/check-forest-lod-browser.js").read_text()
            if "--sound-design" in sys.argv:
                test_script+="\n"+Path("tools/check-sound-design-browser.js").read_text()
            if "--audio-mix" in sys.argv:
                test_script+="\n"+Path("tools/check-audio-mix-browser.js").read_text()
            if "--stealth" in sys.argv:
                test_script+="\n"+Path("tools/check-stealth-browser.js").read_text()
            if "--distraction" in sys.argv:
                test_script+="\n"+Path("tools/check-distraction-browser.js").read_text()
            if "--cabin-puzzle" in sys.argv:
                test_script+="\n"+Path("tools/check-cabin-puzzle-browser.js").read_text()
            return route.fulfill(content_type="application/javascript",body=code+"\n"+test_script)
        route.fulfill(path=path,headers={"Access-Control-Allow-Origin":"*"})

    page.route("**/*",serve)
    page.goto("http://localhost/?debug=entity" if "--lumen" in sys.argv or "--sound-design" in sys.argv or "--debug" in sys.argv or "--investigation-debug" in sys.argv or "--stealth" in sys.argv or "--distraction" in sys.argv or "--cabin-puzzle" in sys.argv else "http://localhost/")
    page.wait_for_function("typeof window.checkValley === 'function' || typeof window.measureValley === 'function'",timeout=120000)
    if "--investigation-debug" in sys.argv:
        page.locator("#enter-button").tap()
        def choose(name):
            page.get_by_role("button",name="DEBUG",exact=True).tap()
            page.get_by_role("button",name=name,exact=True).tap()
            page.get_by_role("button",name="DEBUG ×",exact=True).tap()
            page.evaluate("window.renderOnce()")
        for _ in range(4):
            choose("Pátranie: ďalšia stopa")
            assert "PREČÍTAŤ STOPU" in page.locator("#interaction-button").inner_text()
            page.locator("#interaction-button").tap()
            page.locator("#journal-close-button").tap()
        choose("Pátranie: záverečná voľba")
        page.locator("#interaction-button").tap()
        page.locator("#radio-choice-silence").tap()
        assert "Marta" in page.locator("#journal-overlay").inner_text()
        page.locator("#journal-close-button").tap()
        page.locator("#pause-button").tap()
        page.locator("#evidence-archive-button").tap()
        assert page.locator('.evidence-archive-entry[data-evidence-id^="investigation-"]').count()==4
        assert "/" not in page.locator("#evidence-archive-progress").inner_text()
        assert "Overený záchranný protokol" in page.locator("#evidence-archive-list").inner_text()
        assert not errors,errors
        print("Android-style touch debug: 4 clue interactions, genuine choice and both post-ending archive records.",flush=True)
        browser.close();sys.exit(0)
    if "--lumen" in sys.argv:
        page.locator("#enter-button").tap()
        page.get_by_role("button",name="DEBUG",exact=True).tap()
        page.get_by_role("button",name="LUMEN: servisná hádanka",exact=True).tap()
        page.get_by_role("button",name="DEBUG ×",exact=True).tap()
        def action(id,allowed=True):
            f=page.evaluate("lumenPlace",id)
            assert f["selected"]==id and not f["blocked"] and f["disabled"]!=allowed,f
            if allowed:page.locator("#interaction-button").tap()
            return page.evaluate("lumenFacts()")
        action("bunker-power-console",False)
        action("lumen-module-socket",False)
        assert action("lumen-module")["state"]["moduleRecovered"]
        assert action("lumen-route-quiet")["state"]["route"]=="quiet"
        assert action("lumen-module-socket")["state"]["moduleMounted"]
        powered=action("bunker-power-console")
        assert powered["state"]["powered"] and powered["archive"],powered
        print("Actual touch interaction: rejected premature start and insertion, collected, selected quiet route, inserted, activated archive",powered,flush=True)
        assert not errors,errors
        browser.close();sys.exit(0)
    if "--hiding" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.body.classList.contains('is-touch-playing')",timeout=120000)
        for id in ["hide-podhorie-bed","hide-ranger-bed","hide-lumen-locker"]:
            assert page.evaluate("hidePlace",id)==id
            # A visible close enemy must not permit instant invisibility.
            threat=page.evaluate("hideThreat",id)
            assert threat["exitBlocked"] and threat["selected"]==id and threat["canSee"],threat
            page.evaluate("hidePlace",id)
            page.locator("#interaction-button").tap()
            entered=page.evaluate("hideFrames(18)")
            assert entered["state"]=="hidden" and entered["spot"]==id and not entered["torch"] and entered["blocked"],entered
            moved=page.evaluate("hideFrames(20,'KeyW')")
            assert entered["pos"]==moved["pos"],moved
            near=page.evaluate("(id)=>hideThreat(id,true)",id)
            assert not near["canSee"] and near["exitBlocked"],near
            hunt=page.evaluate("hideHunt()")
            assert hunt["hpBefore"]==hunt["hpAfter"] and hunt["attacks"]==0 and hunt["sameSpot"],hunt
            if "--screenshots" in sys.argv:
                import base64
                target=Path(sys.argv[sys.argv.index("--screenshots")+1]);target.mkdir(exist_ok=True,parents=True)
                (target/(id+".jpg")).write_bytes(base64.b64decode(page.evaluate("hideScreenshot()").split(",")[1]))
            page.evaluate("(id)=>hideThreat(id,false)",id)
            page.locator("#interaction-button").tap()
            left=page.evaluate("hideFrames(18)")
            assert left["state"] is None and not left["blocked"] and left["crouch"],left
            print({"spot":id,"inside":entered["pos"],"exit":left["pos"],"bodyOccluded":not near["canSee"],"movementLocked":moved["pos"]==entered["pos"],"hunt":hunt},flush=True)
        assert not errors,errors
        browser.close();sys.exit(0)
    if "--touch-save" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        cdp=page.context.new_cdp_session(page)
        j=page.locator("#joystick").bounding_box()
        x=j["x"]+j["width"]/2;y=j["y"]+j["height"]/2
        look=page.locator("#mobile-look").bounding_box()
        a=look["x"]+look["width"]*.64;b=look["y"]+look["height"]*.45
        before=page.evaluate("auditFacts()")
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":1},{"x":a,"y":b,"id":2}]})
        cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x,"y":y-j["width"]*.33,"id":1},{"x":a-55,"y":b,"id":2}]})
        during=page.evaluate("auditWalk(60)")
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        after=page.evaluate("auditWalk(20)")
        import math
        assert math.dist(before["pos"],during["pos"])>2 and abs(before["yaw"]-during["yaw"])>.08,(before,during)
        assert math.dist(during["pos"],after["pos"])<.05 and after["joystick"]==[0,0],(during,after)
        page.locator("#crouch-button").tap();assert page.evaluate("auditFacts().crouching")
        page.locator("#crouch-button").tap()
        page.locator("#flashlight-button").tap();assert page.evaluate("auditFacts().torch")!=before["torch"]
        assert page.evaluate("auditCamp()")=="field-notebook"
        page.locator("#interaction-button").tap()
        page.locator("#journal-close-button").tap()
        assert "field-notebook" in page.evaluate("auditFacts().evidence")
        page.evaluate("auditSavePoll()")
        page.wait_for_function("auditSaved().then(s=>s?.evidence.includes('field-notebook'))")
        saved=page.evaluate("auditSaved()")
        page.locator("#pause-button").tap()
        page.locator("#settings-button").tap()
        page.locator("#graphics-quality").select_option("low")
        page.locator("#graphics-brightness").fill("1.2")
        facts=page.evaluate("auditGraphics()")
        assert facts["pixelRatio"]==.85 and facts["rendererRatio"]==.85 and facts["brightness"]==1.2,facts
        page.reload();page.wait_for_function("!document.querySelector('#continue-button').hidden")
        page.locator("#continue-button").tap()
        page.wait_for_function("auditFacts().evidence.includes('field-notebook')")
        restored=page.evaluate("auditFacts()")
        assert page.evaluate("auditGraphics()")["rendererRatio"]==.85
        assert math.dist(saved["pos"],restored["pos"])<.1,(saved,restored)
        print({"touchMotion":round(math.dist(before["pos"],during["pos"]),2),"yaw":round(during["yaw"]-before["yaw"],3),"released":after["joystick"],"saved":saved,"restored":restored},flush=True)
        assert not errors,errors
        browser.close();sys.exit(0)
    if "--navigation" in sys.argv:
        rows=page.evaluate("window.checkNavigation()")
        print(rows,flush=True)
        assert not errors,errors
        assert all(r.get("valid") for r in rows if not r.get("blocked")),rows
        browser.close();sys.exit(0)
    if "--interiors" in sys.argv:
        import base64
        page.locator("#enter-button").tap()
        page.wait_for_timeout(450)
        rows=page.evaluate("window.checkInteriors", "--screenshots" in sys.argv)
        for row in rows:
            for view in row["views"]:
                data=view.pop("image")
                if data:
                    target=Path(sys.argv[sys.argv.index("--screenshots")+1]);target.mkdir(exist_ok=True,parents=True)
                    (target/(row["id"]+"-"+view["name"]+".jpg")).write_bytes(base64.b64decode(data.split(",")[1]))
            print(row,flush=True)
        assert not errors,errors
        assert all(r["entered"] and r["exited"] for r in rows),rows
        browser.close();sys.exit(0)
    if "--sound-design" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        facts=page.evaluate("window.checkSoundDesign()")
        print(facts,flush=True)
        page.get_by_role("button",name="DEBUG",exact=True).tap(timeout=5000)
        before=page.evaluate("window.soundDesignFacts()")
        for label in ["Kroky: les","Kroky: kov","Zvuk: zápisník","Zvuk: baterka","Zvuk: ošetrenie","Priestor: spoluhráč vpravo"]:
            page.get_by_role("button",name=label,exact=True).tap(timeout=5000)
            page.wait_for_timeout(180)
        after=page.evaluate("window.soundDesignFacts()")
        assert after["plays"]>before["plays"] and after["cues"]>=before["cues"]+3 and after["footsteps"]>=before["footsteps"]+3,(before,after)
        page.get_by_role("button",name="DEBUG ×",exact=True).tap()
        page.locator("#flashlight-button").tap(); assert page.evaluate("window.soundDesignFacts()")["cues"]>after["cues"]
        assert page.evaluate("window.soundPlaceAtBattery()") == "battery-0"
        before=page.evaluate("window.soundDesignFacts()")
        page.locator("#interaction-button").tap(); after=page.evaluate("window.soundDesignFacts()")
        assert after["cues"]==before["cues"]+1 and after["kinds"].get("pickup-battery",0)>before["kinds"].get("pickup-battery",0),(before,after)
        print("Mobile sample playback, DEBUG, flashlight and physical pickup passed",after,flush=True)
        assert not errors,errors
        browser.close();sys.exit(0)
    if "--forest-lod" in sys.argv:
        rows=page.evaluate("window.checkForestLod()")
        print(rows,flush=True)
        assert not errors,errors
        assert all(row["ratio"]<.10 for row in rows),rows
        browser.close()
        sys.exit(0)
    if "--audio-mix" in sys.argv:
        result=page.evaluate("window.checkAudioMix()")
        print(result,flush=True)
        assert not errors,errors
        browser.close()
        sys.exit(0)
    if "--cabin-puzzle" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        page.get_by_role("button",name="DEBUG",exact=True).tap()
        page.get_by_role("button",name="Kufrík správcu / hádanka",exact=True).tap()
        page.get_by_role("button",name="DEBUG ×",exact=True).tap()
        def use(id):
            selected=page.evaluate("window.cabinPuzzlePlace",id)
            assert selected==id,(id,selected,page.evaluate("window.cabinPuzzleFacts()"))
            page.locator("#interaction-button").tap()
            if id in ["cabin-record","cabin-route-map"]:
                page.locator("#journal-close-button").tap()
            return page.evaluate("window.cabinPuzzleFacts()")
        record=use("cabin-record")
        assert record["objective"]=="Dostať sa do skladu" and not record["keyVisible"] and record["toolVisible"],record
        tool=use("cabin-tool")
        assert tool["state"]["toolFound"] and not tool["toolVisible"] and not tool["keyVisible"],tool
        latch=use("cabin-case-latch");assert latch["state"]["caseUnlatched"] and not latch["state"]["caseOpen"],latch
        lid=use("cabin-case-lid");assert lid["state"]["caseOpen"],lid
        assert page.evaluate("window.cabinPuzzlePlace","cabin-key")=="cabin-key"
        visual=page.evaluate("window.cabinPuzzleFacts()")
        assert visual["keyVisible"] and visual["angles"]["lid"]<-1.1 and visual["angles"]["latch"]>1,visual
        if "--screenshots" in sys.argv:
            target=Path(sys.argv[sys.argv.index("--screenshots")+1]);target.mkdir(exist_ok=True,parents=True)
            page.screenshot(path=str(target/"case-open.png"))
        restore=page.evaluate("window.cabinPuzzleCheckpoint()");assert restore["ok"] and restore["state"]["caseOpen"] and restore["keyVisible"],restore
        key=use("cabin-key");assert key["state"]["storeroomKeyFound"] and not key["keyVisible"],key
        door=use("cabin-storeroom-door");assert door["state"]["storeroomDoorOpen"],door
        route=use("cabin-route-map");assert route["state"]["routeRead"] and not route["mapVisible"] and "cabin-route-map" in route["evidence"] and route["objective"]=="Preskúmať Jaskyňu tieňov",route
        print("Full touch case puzzle and mid-puzzle checkpoint passed",route,flush=True)
        assert not errors,errors
        browser.close()
        sys.exit(0)
    if "--distraction" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        page.get_by_role("button",name="DEBUG",exact=True).tap()
        page.get_by_role("button",name="Odlákanie kameňom",exact=True).tap()
        page.get_by_role("button",name="DEBUG ×",exact=True).tap()
        before=page.evaluate("window.stoneFacts()")
        assert before["count"]==3 and before["state"]=="listening",before
        page.locator("#stone-button").tap()
        thrown=page.evaluate("window.stoneFacts()")
        print("Throw accepted",thrown,flush=True)
        assert thrown["count"]==2 and thrown["flight"] and not thrown["impacted"],thrown
        early=page.evaluate("window.stoneFrames(4)")
        assert early["visible"] and not early["impacted"] and early["mesh"]!=thrown["mesh"] and early["source"]!="impact",early
        landed=page.evaluate("window.stoneFrames(16)")
        print("Landed + entity",landed,flush=True)
        assert landed["impacted"] and landed["source"]=="impact" and landed["state"]=="investigating",landed
        target=thrown["flight"]["to"]
        assert abs(landed["memory"]["x"]-target[0])<.01 and abs(landed["memory"]["z"]-target[2])<.01,landed
        later=page.evaluate("window.stoneFrames(40)")
        print("Investigation movement",later,flush=True)
        assert (later["entity"][0]-target[0])**2+(later["entity"][2]-target[2])**2 < (landed["entity"][0]-target[0])**2+(landed["entity"][2]-target[2])**2,later
        assert later["source"]=="impact" and later["state"]=="investigating", later
        restored=page.evaluate("window.stoneRestore()")
        assert restored["ok"] and restored["saved"]==restored["restored"] and restored["restored"]["remaining"]==[2,3] and not restored["visible"],restored
        print("Stone stock survives checkpoint",restored,flush=True)
        guest=page.evaluate("window.stoneGuestRestore()")
        assert guest["ok"] and guest["restored"]["remaining"]==[1,3],guest
        sound=page.evaluate("window.stoneSound()")
        print("Spatial stone sound",sound,flush=True)
        assert .001<sound["right"]<1 and sound["left"]<sound["right"]*.1,sound
        assert not errors,errors
        browser.close()
        sys.exit(0)
    if "--stealth" in sys.argv:
        page.locator("#enter-button").tap()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        page.locator("#crouch-button").tap()
        state=page.evaluate("window.checkStanceMovement()")
        print("Touch crouch",state,flush=True)
        assert state["crouching"] and state["grounded"] and abs(state["eye"]-1.02)<.03
        assert .56<state["distance"]<.70, state
        page.locator("#crouch-button").tap()
        rise=page.evaluate("window.checkStanceRise()")
        print("Rise",rise,flush=True)
        assert not rise["crouching"] and abs(rise["eye"]-1.68)<.03
        page.get_by_role("button",name="DEBUG",exact=True).tap()
        for label,seen in [("Krytie: stoj",True),("Krytie: skrčenie",False)]:
            page.get_by_role("button",name=label,exact=True).tap()
            result=page.evaluate("window.checkCoverScenario()")
            print(label,result,flush=True)
            assert result["atCover"] and result["solid"] and result["standing"] and result["hidden"] and result["canSeeAfterFlank"],result
            assert result["perceived"]==seen,result
        restored=page.evaluate("window.checkCoverRestore()")
        print("Old checkpoint at new chest",restored,flush=True)
        assert restored["ok"] and not restored["blocked"] and restored["distance"]<2,restored
        assert not errors,errors
        browser.close()
        sys.exit(0)
    if "--debug" in sys.argv:
        page.locator("#enter-button").click()
        page.wait_for_function("document.fullscreenElement?.id === 'game'")
        page.get_by_role("button", name="DEBUG", exact=True).tap(timeout=5000)
        for name in ["Zvuk: kroky monštra","Zvuk: vrčanie monštra","Zvuk: varovanie pred útokom","Zvuk: dvere"]:
            page.get_by_role("button",name=name,exact=True).tap(timeout=5000)
        page.get_by_role("button",name="DEBUG ×",exact=True).tap()
        page.locator("#pause-button").tap()
        page.locator("#settings-button").tap()
        page.locator("#master-volume").fill("55")
        assert page.locator("#master-volume-value").inner_text()=="55 %"
        assert page.evaluate("localStorage.getItem('woods-audio-volume-v1')")=="0.55"
        page.locator("#master-volume").fill("100")
        page.locator("#resume-button").tap()
        page.get_by_role("button",name="DEBUG",exact=True).tap()
        assert page.get_by_role("button", name="Útok zozadu").is_visible()
        page.get_by_role("button", name="Chata: zatvorené dvere", exact=True).tap(timeout=5000)
        assert page.evaluate("window.debugCabinState()") == {"inCabin":True,"open":False,"entityOutside":True}
        page.get_by_role("button", name="Chata: otvorené dvere", exact=True).tap(timeout=5000)
        assert page.evaluate("window.debugCabinState()") == {"inCabin":True,"open":True,"entityOutside":True}
        page.get_by_role("button", name="Prirodzená hliadka", exact=True).tap(timeout=5000)
        assert page.evaluate("window.debugNaturalPatrol()"),"Patrol preview did not start"
        for label, cue in [("Klopanie v chate","cabin-knock"),("Kroky v jaskyni","cave-steps"),("Výpadok LUMEN","lumen-sag"),("Rádiový šum pri veži","mast-static")]:
            page.get_by_role("button", name=label, exact=True).tap(timeout=5000)
            result=page.evaluate("window.debugStoryPreview()")
            assert result["id"]==cue and result["started"] and result["restored"] and result["unchanged"],result
        before=page.evaluate("window.debugCaveArt()")
        page.get_by_role("button",name="Tábor 04: príchod",exact=True).tap(timeout=5000)
        after=page.evaluate("window.debugCaveArt()")
        assert abs(after["x"]-.8)<.01 and abs(after["z"]+16.8)<.01 and not after["blocked"] and all(after[k]==before[k] for k in ["cave","bunker","areas"]),after
        page.get_by_role("button",name="Tábor 04: zásoby",exact=True).tap(timeout=5000)
        supplies=page.evaluate("window.debugCaveArt()")
        assert abs(supplies["x"]-10.5)<.01 and abs(supplies["z"]+30.8)<.01 and not supplies["blocked"] and all(supplies[k]==before[k] for k in ["cave","bunker","areas"]),supplies
        for label,x,z in [("Západný most → Jaskyňa tieňov",-123.2,-22.2),("Južný most → Banská jaskyňa",-75.17,36.82),("Rybárska osada → mólo",124,159.15)]:
            page.get_by_role("button",name=label,exact=True).tap(timeout=5000)
            result=page.evaluate("window.debugCaveArt()")
            assert abs(result["x"]-x)<.35 and abs(result["z"]-z)<.35 and not result["blocked"] and all(result[k]==before[k] for k in ["cave","bunker","areas"]),result
        for label in ["Vstup: Jaskyňa tieňov","Vstup: Banská jaskyňa","Podzemie: minerálna žila"]:
            page.get_by_role("button",name=label,exact=True).tap(timeout=5000)
            after=page.evaluate("window.debugCaveArt()")
            assert not after["blocked"] and after["flashlight"] and (after["x"],after["z"])!=(before["x"],before["z"]), after
            assert all(after[k]==before[k] for k in ["cave","bunker","areas"]),after
            before=after
        assert abs(after["x"]+21)<.01 and abs(after["z"]-485.8)<.01,after
        for label,x in [("Bunker: vstup",-46),("Bunker: archív",-54),("LUMEN: laboratórium",-66)]:
            page.get_by_role("button",name=label,exact=True).tap(timeout=5000)
            after=page.evaluate("window.debugCaveArt()")
            assert abs(after["x"]-x)<.01 and not after["blocked"] and all(after[k]==before[k] for k in ["cave","bunker","areas"]),after
        page.get_by_role("button", name="DEBUG ×", exact=True).tap()
        assert not page.get_by_role("button", name="Útok zozadu").is_visible()
        print("Fullscreen mobile debug tap passed")
        assert not errors, errors
        browser.close()
        sys.exit(0)
    assert not errors, errors
    if "--mobile" in sys.argv:
        # Keep each view in the real renderer and capture before WebGL clears the frame.
        import base64
        views=page.evaluate("window.measureValley", "--screenshots" in sys.argv)
        if "--return-signal-views" in sys.argv:
            views+=page.evaluate("window.measureReturnSignals", "--screenshots" in sys.argv)
        for row in views:
            data = row.pop("image")
            print(row)
            assert 0 < row["triangles"] <= 60000 and 0 < row["calls"] <= 140
            if row["view"]=="lumen-screen": assert row["torch"]<35,row
            if row["view"]=="lumen-powered": assert row["torch"]>120,row
            if "--screenshots" in sys.argv:
                target = Path(sys.argv[sys.argv.index("--screenshots")+1])
                target.mkdir(exist_ok=True,parents=True)
                (target / (row["view"]+".jpg")).write_bytes(base64.b64decode(data.split(",")[1]))
        assert not errors, errors
        browser.close()
        sys.exit(0)
    result = page.evaluate("window.checkValley()")
    print(result)
    assert not errors, errors
    assert result["valid"] and result["restore"] and result["sight"] == [True, False]
    assert not result["blockedGates"] and not result["missed"] and not result["blockedItems"]
    assert result["tracks"] and result["draws"] > 0
    assert len({pose[1] for pose in result["poses"]}) == 4
    print(page.evaluate("window.checkCampaign("+("true" if "--investigation" in sys.argv else "false")+")"))
    page.evaluate("window.checkRoofs()")
    if "--campaign-only" not in sys.argv:
        print(page.evaluate("window.checkSounds().then(result => result.peaks)"))
    assert not errors, errors
    browser.close()
