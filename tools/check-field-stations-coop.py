"""Two mobile local relay contexts with real shared field mechanisms.
Usage: python tools/check-field-stations-coop.py THREE_DIR CHROMIUM .
Requires Playwright and aiohttp; no Internet WebRTC assertion.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys, subprocess, time, socket
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve(); chrome=sys.argv[2]; deps=Path(sys.argv[3]).resolve()
port=9795
relay=True
signaling=subprocess.Popen(
    [sys.executable,str(repo/"tools/coop-relay-server.py"),str(repo),str(port)],
    stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
try:
    for _ in range(60):
        try:
            with socket.create_connection(("127.0.0.1",port),.15): break
        except OSError: time.sleep(.1)
    else: raise RuntimeError("Local signaling failed: "+str(signaling.poll()))
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--disable-features=WebRtcHideLocalIpsWithMdns","--allow-loopback-in-peer-connection"])
        def serve(route):
            url=urlparse(route.request.url)
            if url.port==port and url.path!="/src/main.js": return route.continue_()
            if url.hostname=="cdn.jsdelivr.net" and "peerjs@1.5.5" in url.path:
                return route.fulfill(content_type="application/javascript",body=(repo/"tools/coop-test-relay.js").read_text())
            if url.hostname=="cdn.jsdelivr.net" and "three@0.182.0/" in url.path:
                folder,rel=three,url.path.split("0.182.0/")[1]
            elif url.hostname=="127.0.0.1" and url.port==port:
                folder,rel=repo,url.path.lstrip("/") or "index.html"
            else: return route.abort()
            f=(folder/rel).resolve()
            if not f.is_relative_to(folder) or not f.is_file(): return route.abort()
            if f==repo/"src/main.js":
                source=f.read_text().replace("iceServers = await fetchTurnIceServers();","iceServers = [];").replace("peerOptions: { config: { iceServers } },",f"peerOptions: {{host:'127.0.0.1',port:{port},path:'/signal/test',secure:false,config:{{iceServers}} }},").replace("renderer.setAnimationLoop(","window.renderOnce=(")
                source+="\n"+(repo/"tools/check-coop-browser.js").read_text()+"\n"+(repo/"tools/check-field-stations-coop.js").read_text()
                return route.fulfill(content_type="application/javascript",body=source)
            return route.fulfill(path=f,headers={"Access-Control-Allow-Origin":"*"})
        def newpage():
            p=browser.new_page(has_touch=True,viewport={"width":640,"height":360})
            p.on("pageerror",lambda e: errors.append(str(e)))
            p.on("console",lambda m: print("console",m.type,m.text[:350],flush=True) if m.type in ["warning","error"] else None)
            p.on("requestfailed",lambda req: print("network failure",urlparse(req.url).hostname,urlparse(req.url).path,req.failure,flush=True))
            p.route("**/*",serve);p.goto(f"http://127.0.0.1:{port}/",wait_until="domcontentloaded",timeout=120000)
            p.wait_for_function("typeof window.netState==='function'",timeout=120000)
            p.evaluate("window.renderOnce();window.netFastFrames()")
            return p
        host,guest=newpage(),newpage()
        for p in (host,guest):
            p.locator("#coop-open-button").click()
        host.evaluate("""() => {const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=4;return a;}return random(a);};}""")
        host.locator("#coop-host-button").click()
        try: host.wait_for_function("!document.querySelector('#coop-code-panel').hidden",timeout=20000)
        except Exception:
            print("Host status",host.locator("#coop-status").inner_text(),errors,flush=True)
            raise
        code=host.locator("#coop-code-value").inner_text()
        guest.locator("#coop-code-input").fill(code)
        guest.locator("#coop-join-button").click()
        try:
            for p in (host,guest): p.wait_for_function("window.netState().connected",timeout=24000)
        except Exception:
            for p in (host,guest):
                print("Lobby",p.locator("#coop-status").inner_text(),p.evaluate("netState()"),p.evaluate("Object.values(window.testPeer?.connections??{}).flat().map(c=>({label:c.label,open:c.open,ice:c.peerConnection?.iceConnectionState,gathering:c.peerConnection?.iceGatheringState,state:c.peerConnection?.connectionState}))"),flush=True)
            raise
        print("Local relay connected",host.evaluate("netState().role"),guest.evaluate("netState().role"),flush=True)
        host.locator("#coop-close-button").click()
        assert host.evaluate("netState().connected")
        host.locator("#coop-open-button").click()
        assert host.locator("#coop-start-button").is_visible() and guest.locator("#coop-start-button").is_visible()
        assert guest.locator("#coop-start-button").is_disabled(),"Guest must wait for actual host gameplay"
        host.locator("#coop-start-button").click(timeout=120000)
        host.wait_for_function("netState().started && netState().connected")
        deadline=time.monotonic()+30
        while guest.locator("#coop-start-button").is_disabled() and time.monotonic()<deadline:
            host.evaluate("netStep(4)");time.sleep(.12)
        assert not guest.locator("#coop-start-button").is_disabled(),"Guest never received host's active snapshot"
        guest.locator("#coop-start-button").click()
        guest.wait_for_function("netState().started && netState().connected")
        def step(n=3):
            host.evaluate(f"netStep({n})");guest.evaluate(f"netStep({n})");time.sleep(.12)
        def until(predicate,timeout=8):
            end=time.monotonic()+timeout
            while time.monotonic()<end:
                step()
                if predicate(): return
            raise AssertionError((host.evaluate("netState()"),guest.evaluate("netState()"),errors))
        def hs(): return host.evaluate("netState()")
        def gs(): return guest.evaluate("netState()")
        until(lambda:hs()["remote"] is not None and gs()["remote"] is not None)
        variants=host.evaluate("netFieldVariants()");assert all(x["swapped"] and x["seed"]==4 for x in variants),variants
        assert guest.evaluate("netFieldVariants()")==variants
        print("Bidirectional player snapshots; authoritative seeded plate layouts match",flush=True)

        stations=['field-lake-tape','field-darkwood-counter']
        def facts(page,id):return page.evaluate('netFieldFacts',id)
        def place(page,id,role,torch=True):return page.evaluate('netFieldPlace',{'id':id,'role':role,'torch':torch})
        for i,id in enumerate(stations):
            actor,partner=(guest,host) if i==0 else (host,guest)
            place(actor,id,'lever');place(partner,id,'light',False)
            until(lambda:all(p.evaluate('netState().latest') for p in (host,guest)) and facts(actor,id)['selected']==id)
            actor.locator('#interaction-button').tap()
            until(lambda:all(id in facts(p,id)['found'] for p in (host,guest)))
            pair=id+'-paired'
            # Partner is present but unlit. Malicious raw command cannot grant a pair.
            assert not facts(actor,id)['ready']
            actor.evaluate('netFieldRequest',pair)
            until(lambda:not actor.evaluate('netState().pending'))
            assert all(pair not in facts(p,id)['found'] for p in (host,guest))
            place(partner,id,'light',True)
            until(lambda:facts(actor,id)['ready'] and facts(actor,id)['selected']==pair and not facts(actor,id)['disabled'])
            actor.locator('#interaction-button').tap()
            until(lambda:all(pair in facts(p,id)['found'] for p in (host,guest)))
            assert facts(host,id)['lens']==facts(guest,id)['lens']==0x83aebc
            print(id,'solo route shared, unlit partner rejected, real simultaneous lamp and lever accepted',flush=True)
        # The old host accepted remote false commands and a far open after
        # finding the record. Check real authoritative rejection and rear release.
        assert host.evaluate('netCaveGateStage()')
        until(lambda:'cave-record' in gs()['world']['collectedPickups'])
        assert guest.evaluate('netCaveGateRequest',True)
        until(lambda:not gs()['pending'])
        assert not host.evaluate('netCaveGateFacts()')['gate']
        host.evaluate('netCaveGatePlace',False);guest.evaluate('netCaveGatePlace',True)
        until(lambda:hs()['latest'] is not None and abs(hs()['latest']['position'][0]+36.1)<.25 and guest.evaluate('netCaveGateFacts()')['selected']=='cave-wheel-rear')
        guest.locator('#interaction-button').tap()
        until(lambda:all(p.evaluate('netCaveGateFacts()')['gate'] for p in (host,guest)))
        assert guest.evaluate('netCaveGateRequest',False)
        until(lambda:not gs()['pending'])
        assert all(p.evaluate('netCaveGateFacts()')['gate'] and not p.evaluate('netCaveGateFacts()')['blocked'] for p in (host,guest))
        print('Far gate command and closure rejected; physical rear release shared',flush=True)
        # End-to-end reconnect: accepted field state and slab remain, no duplicate pickup.
        guest.evaluate('netBreak()')
        until(lambda:hs()['connected'] and gs()['connected'] and all(id+'-paired' in facts(guest,id)['found'] for id in stations),timeout=30)
        assert all(id+'-paired' in facts(host,id)['found'] for id in stations)
        assert host.evaluate("netFieldVariants()")==guest.evaluate("netFieldVariants()")==variants
        assert all(p.evaluate('netCaveGateFacts()')['gate'] for p in (host,guest))
        assert not errors,errors
        print('Two independent cooperative field stations + restored evidence over local relay',flush=True)
        browser.close()
finally:
    signaling.terminate()
    signaling.wait(timeout=10)
