"""Two mobile browser contexts exercising investigation authority via local relay.
Usage: python tools/check-investigation-coop.py THREE_DIR CHROMIUM .
Requires Playwright and aiohttp; no Internet WebRTC assertion.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys, subprocess, time, socket
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve(); chrome=sys.argv[2]; deps=Path(sys.argv[3]).resolve()
port=9791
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
                source=f.read_text().replace("peerOptions: { config: { iceServers } },",f"peerOptions: {{host:'127.0.0.1',port:{port},path:'/signal/test',secure:false,config:{{iceServers:[]}} }},").replace("renderer.setAnimationLoop(","window.renderOnce=(")
                source+="\n"+(repo/"tools/check-coop-browser.js").read_text()+"\n"+(repo/"tools/check-investigation-coop.js").read_text()
                if "--ending-audio" in sys.argv:source+="\n"+(repo/"tools/check-ending-audio-browser.js").read_text()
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
        print("Bidirectional player snapshots",flush=True)

        records=["investigation-roster","investigation-cave-tag","investigation-lumen-trace","investigation-tower-log"]
        def facts(page):return page.evaluate("netInvestigationFacts()")
        def sync_actor(actor):
            step()
            if actor==guest:
                until(lambda:hs()["latest"] and all(abs(a-b)<.35 for a,b in zip(hs()["latest"]["position"],gs()["local"])))
        def read(actor,id):
            actor.evaluate("id=>netInvestigationPlace(id)",id)
            sync_actor(actor)
            assert facts(actor)["selected"]==id,facts(actor)
            actor.locator("#interaction-button").tap()
            actor.locator("#journal-close-button").tap()
            until(lambda:id in facts(host)["records"] and facts(host)["records"]==facts(guest)["records"] and facts(host)["visible"]==facts(guest)["visible"])
            assert not facts(host)["visible"][id]
        # Reject forged pickup from the forest; no pending deadlock or clue gain.
        assert guest.evaluate("id=>netInvestigationAttempt(id)",records[0])
        until(lambda:not gs()["pending"])
        assert facts(host)["records"]==[] and facts(guest)["records"]==[]
        read(guest,records[0]);read(host,records[1])
        assert guest.evaluate("id=>netInvestigationAttempt(id)",records[0])
        until(lambda:not gs()["pending"])
        assert len(facts(host)["records"])==2
        # The lab record remains unavailable without the actual lab-access flag.
        guest.evaluate("id=>netInvestigationPlace(id)",records[2]);sync_actor(guest)
        assert guest.evaluate("id=>netInvestigationAttempt(id)",records[2])
        until(lambda:not gs()["pending"])
        assert len(facts(host)["records"])==2
        assert host.evaluate("netStageLumen()")
        until(lambda:guest.evaluate("netCircuit().report"))
        read(guest,records[2]);read(host,records[3])
        assert facts(host)["records"]==records and facts(guest)["records"]==records
        assert not facts(host)["filed"] and not facts(guest)["filed"]
        # Host-only validated LUMEN interactions put the campaign at the radio.
        for location in ["lumen-module","lumen-module-socket","lumen-route-quiet","bunker-power-console"]:
            host.evaluate("id=>netPlace(id)",location);host.evaluate("id=>netUse(id)",location);step()
        until(lambda:host.evaluate("netCircuit().powered") and guest.evaluate("netCircuit().powered"))
        assert host.evaluate("netPrepareEnding()")
        until(lambda:"story-cabin-response" in gs()["world"]["unlockedAreas"])
        for p in (host,guest):
            p.evaluate("netPlace('radio')");assert p.evaluate("netOpenEndingVote()")
        host.locator("#radio-choice-answer").tap()
        until(lambda:"story-radio-vote-player-1-answer" in gs()["world"]["unlockedAreas"])
        guest.locator("#radio-choice-silence").tap()
        until(lambda:hs()["world"]==gs()["world"] and "story-radio-decision" in gs()["world"]["unlockedAreas"])
        for p in (host,guest):
            result=facts(p)
            assert result["filed"] and "Marta" in result["endingDetail"] and result["post"][-1]=="Overený záchranný protokol",result
            ending=p.evaluate("netEnding()")
            assert ending["outcome"]=="discord" and ending["meter"]["lit"] and ending["meter"]["color"]==0xd9a0bb,ending
        if "--ending-audio" in sys.argv:
            for p in (host,guest):
                p.wait_for_function("endingAudioFacts().log.length===1",timeout=15000)
                assert p.evaluate('endingAudioFacts().log')==[{'id':'ending-radio-discord','ok':True,'state':'running'}]
                assert 'Dva prekryté hlasy' in p.locator('#journal-overlay').inner_text()
                p.wait_for_function("endingAudioFacts().state===null",timeout=15000)
                p.locator('#journal-close-button').tap()
            guest.evaluate('netBreak()');guest.wait_for_function('!netState().connected && netState().paused',timeout=8000)
            until(lambda:hs()['connected'] and gs()['connected'] and hs()['world']==gs()['world'],timeout=20)
            for p in (host,guest):p.locator('#resume-button').tap()
            step(6)
            assert all(len(p.evaluate('endingAudioFacts().log'))==1 for p in (host,guest))
            print('Both peers heard actual overlapping radio excerpt exactly once; real reconnect did not replay it',flush=True)
        assert not errors,errors
        print("Investigation: 4 shared records; far, duplicate and locked lab commands rejected; both see the filed discord ending, physical purple radio meter and post-ending records.",flush=True)
        browser.close()
finally:
    signaling.terminate()
    signaling.wait(timeout=10)
