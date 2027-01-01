"""Two independent mobile Chromium contexts, real PeerJS/WebRTC, local signaling only.
Usage: python tools/check-coop-browser.py THREE_DIR CHROMIUM NODE_MODULES_DIR
Install peer@1.0.2 and peerjs@1.5.5 in the test dependency directory.
--local-turn exercises real WebRTC via loopback only (also install node-turn@0.0.6).
--relay uses aiohttp instead (no Node dependencies; use . as dependency dir).
"""
from pathlib import Path
from urllib.parse import urlparse
import sys, subprocess, time, socket
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve(); chrome=sys.argv[2]; deps=Path(sys.argv[3]).resolve()
port=9789
relay="--relay" in sys.argv
server_code=f"""
const express=require({str(deps/'express')!r});
const {{ExpressPeerServer}}=require({str(deps/'peer')!r});
const app=express(); const server=app.listen({port},'127.0.0.1');
if(!{str(relay).lower()})app.use('/signal',ExpressPeerServer(server,{{path:'/test',key:'peerjs'}}));
app.use(express.static({str(repo)!r}));
const {{WebSocketServer}}=require({str(deps/'ws')!r});
const peers=new Map(),wss=new WebSocketServer({{noServer:true}});
server.on('upgrade',(req,socket,head)=>{{if(req.url==='/relay')wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));}});
wss.on('connection',ws=>{{let id;ws.on('message',raw=>{{const m=JSON.parse(raw.toString());if(m.kind==='register'){{id=m.id;peers.set(id,ws);return;}}if(m.from!==id)return;const target=peers.get(m.to);if(target?.readyState===1)target.send(JSON.stringify(m));}});ws.on('close',()=>peers.delete(id));}});
"""
ice="iceServers:[]"
if "--local-turn" in sys.argv:
    if relay: raise ValueError("Select exactly one transport")
    import secrets
    secret=secrets.token_hex(16)
    server_code+=f"""
    const Turn=require({str(deps/'node-turn')!r});
    new Turn({{authMech:'long-term',credentials:{{local:'{secret}'}},
        listeningIps:['127.0.0.1'],relayIps:['127.0.0.1'],realm:'localhost'}}).start();
    """
    ice=f"iceTransportPolicy:'relay',iceServers:[{{urls:'turn:127.0.0.1:3478',username:'local',credential:'{secret}'}}]"
signaling=subprocess.Popen(
    [sys.executable,str(repo/"tools/coop-relay-server.py"),str(repo),str(port)] if relay else ["node","-e",server_code],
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
                if relay: return route.fulfill(content_type="application/javascript",body=(repo/"tools/coop-test-relay.js").read_text())
                source=(deps/"peerjs/dist/peerjs.min.js").read_text()
                return route.fulfill(content_type="application/javascript",body=source+"\nexport class Peer extends window.Peer { constructor(...args){ super(...args); window.testPeer=this; } }")
            if url.hostname=="cdn.jsdelivr.net" and "three@0.182.0/" in url.path:
                folder,rel=three,url.path.split("0.182.0/")[1]
            elif url.hostname=="127.0.0.1" and url.port==port:
                folder,rel=repo,url.path.lstrip("/") or "index.html"
            else: return route.abort()
            f=(folder/rel).resolve()
            if not f.is_relative_to(folder) or not f.is_file(): return route.abort()
            if f==repo/"src/main.js":
                source=f.read_text().replace("peerOptions: { config: { iceServers } },",f"peerOptions: {{host:'127.0.0.1',port:{port},path:'/signal/test',secure:false,config:{{{ice}}} }},").replace("renderer.setAnimationLoop(","window.renderOnce=(")
                source+="\nwindow.stoneInfo=()=>({pending:pendingStoneRequest?.id,stock:getStoneState(),grounded:isGrounded,playing:touchPlaying,ready:!stoneButton.disabled,look:camera.rotation.y});\n"+(repo/"tools/check-workshop-browser.js").read_text()
                if "--stone-loss" in sys.argv:
                    source=source.replace('acceptStoneThrow("player-2",message.payload.requestId);',
                      'if(!window.lostRequest){window.lostRequest=true;return;}acceptStoneThrow("player-2",message.payload.requestId);')
                    source=source.replace('applyGuestStoneState(message.payload);',
                      'if(message.payload.flight&&!window.lostReply){window.lostReply=true;return;}applyGuestStoneState(message.payload);')
                if "--snapshot-ending" in sys.argv:
                    # Simulate the last two events being lost in transit.
                    source=source.replace("const result = coopWorldState.applyEvent(message.payload);",
                        "if(message.payload.targetId?.startsWith('story-radio-outcome-')||message.payload.targetId==='story-radio-decision'){window.droppedEnding=true;return;} const result = coopWorldState.applyEvent(message.payload);")
                    source+="\nwindow.replayWorld=()=>coopController.send('world_snapshot',coopWorldState.getSnapshot());"
                source+="\n"+(repo/"tools/check-coop-browser.js").read_text()
                if "--avatar-only" in sys.argv:source+="\n"+(repo/"tools/check-avatar-coop.js").read_text()
                return route.fulfill(content_type="application/javascript",body=source)
            return route.fulfill(path=f,headers={"Access-Control-Allow-Origin":"*"})
        def newpage():
            p=browser.new_page(has_touch=True,viewport={"width":844,"height":390} if "--avatar-only" in sys.argv else {"width":640,"height":360})
            p.on("pageerror",lambda e: errors.append(str(e)))
            p.on("console",lambda m: print("console",m.type,m.text[:350],flush=True) if m.type in ["warning","error"] else None)
            p.on("requestfailed",lambda req: print("network failure",urlparse(req.url).hostname,urlparse(req.url).path,req.failure,flush=True))
            p.route("**/*",serve);p.goto(f"http://127.0.0.1:{port}/",wait_until="domcontentloaded",timeout=120000)
            try: p.wait_for_function("typeof window.netState==='function'",timeout=120000)
            except Exception:
                print("Page boot error",errors,flush=True);raise
            p.evaluate("window.renderOnce();window.netFastFrames()")
            return p
        if "--lobby-config-only" in sys.argv:
            # Exercise real title-screen buttons and the production config
            # loader. The only injected fault is the optional ICE endpoint;
            # signaling remains the same local harness as the other checks.
            p=newpage()
            p.locator("#coop-open-button").click()
            p.locator("#coop-host-button").click()
            p.wait_for_function("!document.querySelector('#coop-code-panel').hidden")
            assert "TURN RELAY NIE JE NASTAVENÝ" in p.locator("#coop-status").inner_text()
            assert "SPOJENIE NIE JE ZARUČENÉ" in p.locator("#coop-status").inner_text()
            p.locator("#coop-cancel-button").click()
            p.wait_for_function("!document.querySelector('#coop-host-button').disabled")
            p.locator("#coop-close-button").click()
            p.evaluate("""() => {
                const meta=document.createElement('meta');
                meta.name='woods-turn-endpoint';
                meta.content='https://ice-fixture.invalid/credentials';
                document.head.append(meta);
                const fetchOriginal=window.fetch;
                window.iceFixture={mode:'hang',calls:0,aborted:0};
                window.fetch=(url,options)=>{
                    if(String(url)!==meta.content)return fetchOriginal(url,options);
                    const f=window.iceFixture;f.calls++;
                    options.signal?.addEventListener('abort',()=>f.aborted++,{once:true});
                    if(f.mode==='hang')return new Promise(()=>{});
                    if(f.mode==='expired')return Promise.resolve(new Response(null,{status:403}));
                    return Promise.resolve(new Response(JSON.stringify([
                        {urls:'stun:fixture.invalid'},
                        {urls:'turn:fixture.invalid:3478',username:'fixture-user',credential:'fixture-value'}
                    ]),{status:200,headers:{'Content-Type':'application/json'}}));
                };
            }""")
            p.locator("#coop-open-button").click()
            p.locator("#coop-host-button").click()
            p.wait_for_function("iceFixture.calls===1")
            p.locator("#coop-close-button").click()
            p.wait_for_function("iceFixture.aborted===1 && document.querySelector('#coop-overlay').hidden")
            p.wait_for_function("!document.querySelector('#coop-host-button').disabled")
            # No stale host is created even when we reopen the menu.
            p.locator("#coop-open-button").click()
            assert p.evaluate("iceFixture.calls===1 && !netState().role")
            p.evaluate("iceFixture.mode='expired'")
            p.locator("#coop-host-button").click()
            p.wait_for_function("!document.querySelector('#coop-code-panel').hidden")
            assert "TURN RELAY NEDOSTUPNÝ" in p.locator("#coop-status").inner_text()
            assert p.evaluate("iceFixture.calls===2")
            p.locator("#coop-cancel-button").click()
            p.wait_for_function("!document.querySelector('#coop-host-button').disabled")
            p.evaluate("iceFixture.mode='ready'")
            p.locator("#coop-host-button").click()
            p.wait_for_function("!document.querySelector('#coop-code-panel').hidden")
            assert "TURN KONFIGURÁCIA NAČÍTANÁ; SPOJENIE SA EŠTE OVERUJE" in p.locator("#coop-status").inner_text()
            assert p.evaluate("iceFixture.calls===3")
            p.locator("#coop-cancel-button").click()
            p.wait_for_function("!document.querySelector('#coop-host-button').disabled")
            assert not errors,errors
            print("Lobby UI: absent relay explicitly warned, hung request cancels, expired relay falls back, fresh configured relay not confused with proven connection",flush=True)
            browser.close()
            sys.exit(0)
        host,guest=newpage(),newpage()
        for p in (host,guest):
            p.locator("#coop-open-button").click()
        if "--profile-only" in sys.argv:
            host.locator("#host-difficulty").select_option("hardcore")
            host.evaluate("""() => {const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=4;return a;}return random(a);};}""")
            guest.locator("#host-difficulty").select_option("story")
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
        print("Local relay connected" if relay else "Real WebRTC connected",host.evaluate("netState().role"),guest.evaluate("netState().role"),flush=True)
        host.locator("#coop-close-button").click()
        assert host.evaluate("netState().connected")
        host.locator("#coop-open-button").click()
        assert host.locator("#coop-start-button").is_visible() and guest.locator("#coop-start-button").is_visible()
        assert guest.locator("#coop-start-button").is_disabled(),"Guest must wait for actual host gameplay"
        # A stale/malicious guest must not mutate the host lobby's world; the
        # old gate allowed the same request to collect the opening notebook.
        assert guest.evaluate("netProbeFarNotebook()")
        guest.wait_for_function("!netState().pending.length",timeout=120000)
        assert host.evaluate("netState().world.mainQuestStage")=='find_notebook'
        assert 'field-notebook' not in host.evaluate("netState().world.collectedPickups")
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
        def until(predicate,timeout=20):
            end=time.monotonic()+timeout
            while time.monotonic()<end:
                step()
                if predicate(): return
            raise AssertionError((host.evaluate("netState()"),guest.evaluate("netState()"),host.evaluate("netSupportFacts()"),guest.evaluate("netSupportFacts()"),errors))
        def hs(): return host.evaluate("netState()")
        def gs(): return guest.evaluate("netState()")
        if "--orientation-only" in sys.argv:
            # The actual host and guest transport stay live if one person
            # rotates. Never reactivate blocked local controls or pretend the
            # remote client and predator have paused together.
            until(lambda:hs()["remote"] is not None and gs()["remote"] is not None)
            for rotating,other in ((host,guest),(guest,host)):
                rotating.set_viewport_size({"width":360,"height":640})
                rotating.wait_for_function("!document.querySelector('#orientation-overlay').hidden")
                assert rotating.locator("[data-orientation-coop]").is_visible()
                assert not rotating.locator("[data-orientation-solo]").is_visible()
                origin=rotating.evaluate("netState().local")
                other_origin=other.evaluate("netState().local")
                before=gs()["entityRemote"]["position"]
                other.evaluate("netMove(true)")
                step(45)
                other.evaluate("netMove(false)")
                step(3)
                assert rotating.evaluate("netState().connected && !netState().playing && netState().paused")
                assert rotating.evaluate("netState().local")==origin
                assert other.evaluate("netState().playing")
                other_after=other.evaluate("netState().local")
                assert sum((a-b)**2 for a,b in zip(other_origin,other_after))>0.5
                after=gs()["entityRemote"]["position"]
                assert sum((a-b)**2 for a,b in zip(before,after))>0.01
                rotating.set_viewport_size({"width":640,"height":360})
                rotating.wait_for_function("document.querySelector('#orientation-overlay').hidden")
                assert rotating.evaluate("!netState().playing && netState().paused")
                rotating.locator("#resume-button").tap()
                step(3);assert rotating.evaluate("netState().playing && netState().connected")
            assert not errors,errors
            print("Host and guest portrait interrupt local controls; other peer and host predator keep moving, explicit resume; no errors",flush=True)
            browser.close();sys.exit(0)
        if "--modal-isolation-only" in sys.argv:
            for p in (host,guest):
                for open_id,overlay_id,close_id in (
                    ("evidence-archive-button","evidence-archive-overlay","evidence-archive-close"),
                    ("inventory-button","inventory-overlay","inventory-close-button"),
                ):
                    p.locator("#pause-button").tap()
                    p.locator("#"+open_id).tap()
                    assert p.locator("#"+overlay_id).is_visible()
                    if overlay_id=="evidence-archive-overlay":
                        assert "SVET POKRAČUJE" in p.locator("#evidence-archive-overlay .journal-page__eyebrow").inner_text()
                    step(12)
                    assert not p.evaluate("netState().playing"), "CO-OP frame re-enabled gameplay behind "+overlay_id
                    assert not p.locator("#mobile-controls").evaluate("(el)=>el.classList.contains('is-visible')")
                    p.locator("#"+close_id).tap()
                    assert p.locator("#pause-menu").is_visible()
                    p.locator("#resume-button").tap()
                    step(3)
                    assert p.evaluate("netState().playing")
            assert not errors,errors
            print("Two CO-OP peers: archive/inventory isolate mobile controls until explicit resume.",flush=True)
            browser.close();sys.exit(0)
        if "--prestart-only" in sys.argv:
            until(lambda:hs()["latest"] is not None and gs()["latest"] is not None)
            assert guest.evaluate("netProbeFarNotebook()")
            until(lambda:not gs()["pending"])
            assert hs()["world"]["mainQuestStage"]=='find_notebook' and 'field-notebook' not in gs()["world"]["collectedPickups"]
            guest.evaluate("netPlace('field-notebook')")
            until(lambda:hs()["latest"] is not None and abs(hs()["latest"]["position"][2]-gs()["local"][2])<.25)
            guest.evaluate("netUse('field-notebook')")
            until(lambda:hs()["world"]["mainQuestStage"]=='follow_tracks' and hs()["world"]==gs()["world"])
            assert 'field-notebook' in hs()["world"]["collectedPickups"] and not errors,errors
            print("Host must actually enter; prestart and far notebook commands rejected, physical guest pickup accepted",flush=True)
            browser.close();sys.exit(0)
        # Snapshots can expire between browser round trips. Capture once per
        # predicate so checking a recently expired snapshot cannot throw.
        if "--profile-only" in sys.argv:
            profile=hs()["profile"]
            assert profile["difficulty"]=="hardcore" and profile["seed"]==4
            cellar=hs()["cellarSupply"];assert cellar==gs()["cellarSupply"] and cellar["battery"]["x"]>cellar["medkit"]["x"] and cellar["art"]==[cellar["battery"]["x"],cellar["medkit"]["x"]]
            assert gs()["profile"]==profile and hs()["world"]["profile"]==gs()["world"]["profile"]==profile
            assert hs()["tuning"]==gs()["tuning"] and hs()["tuning"]["batteryDrain"]>1
            guest.evaluate("netBreak()")
            guest.wait_for_function("!netState().connected && netState().paused",timeout=5000)
            until(lambda:hs()["connected"] and gs()["connected"] and hs()["world"]==gs()["world"],timeout=20)
            assert hs()["profile"]==gs()["profile"]==profile
            assert hs()["cellarSupply"]==gs()["cellarSupply"]==cellar
            assert hs()["world"]["profile"]==gs()["world"]["profile"]==profile
            assert not errors,errors
            print("Host Hardcore overrides guest choice; swapped cellar visual/target positions, seed and calibration agree and survive relay reconnect",profile,flush=True)
            browser.close();sys.exit(0)
        def remote_matches(observer,other,field="latest",axes=(0,2)):
            remote=observer()[field]
            if remote is None:return False
            position=other()["local"]
            return all(abs(remote["position"][axis]-position[axis])<.2 for axis in axes)
        def remote_at_z(observer,z):
            remote=observer()["latest"]
            return remote is not None and abs(remote["position"][2]-z)<.2
        def predator_visible():
            remote=gs()["entityRemote"]
            return remote is not None and remote["visible"] and remote["state"]!="dormant"
        def predator_moved(start):
            remote=gs()["entityRemote"]
            return remote is not None and sum((a-b)**2 for a,b in zip(start,remote["position"]))>.25

        until(lambda:hs()["remote"] is not None and gs()["remote"] is not None)
        print("Bidirectional player snapshots",flush=True)
        if "--avatar-only" in sys.argv:
            def avatar(p):return p.evaluate("netAvatarFacts()")
            expected={"Idle","Walk","Run","CrouchIdle","CrouchWalk","Airborne","Downed","Interact","Revive"}
            until(lambda:all(avatar(p)["loaded"] and avatar(p)["visible"] for p in (host,guest)),timeout=30)
            step(3) # Lazy asset completion is asynchronous; apply the next peer frame.
            for p in (host,guest):
                f=avatar(p);assert f["skins"]>=1 and f["bones"]==17 and set(f["clips"])==expected and not f["fallback"],f
            assert avatar(host)["jacket"]==0x75634d and avatar(guest)["jacket"]==0x536d58,(avatar(host),avatar(guest))
            print("Two real loaded skinned rigs, nine clips each and distinct jackets",flush=True)
            # Real UI flashlight toggle and replicated local camera angle;
            # inspect rendered remote light, not only network Boolean.
            for p in (host,guest):p.evaluate("netPlace('revive')")
            until(lambda:remote_matches(hs,gs,axes=(2,)) and remote_matches(gs,hs,axes=(2,)))
            for actor,observer in ((host,guest),(guest,host)):
                if not avatar(observer)["remote"]["flashlightOn"]:actor.locator("#flashlight-button").tap()
                actor.evaluate("netTorchCameraPitch(.55)")
                until(lambda:avatar(observer)["torch"]["intensity"]>0 and avatar(observer)["torch"]["direction"][1]>.40)
                actor.evaluate("netTorchCameraPitch(-.55)")
                until(lambda:avatar(observer)["torch"]["intensity"]>0 and avatar(observer)["torch"]["direction"][1]<-.40)
                actor.locator("#flashlight-button").tap()
                until(lambda:not avatar(observer)["remote"]["flashlightOn"] and avatar(observer)["torch"]["intensity"]==0)
                actor.locator("#flashlight-button").tap()
                actor.evaluate("netTorchCameraPitch(0)")
                until(lambda:avatar(observer)["torch"]["intensity"]>0 and abs(avatar(observer)["torch"]["direction"][1])<.15)
            print("Both peers: genuine flashlight toggle, aimed down/up and restored on/off visual light",flush=True)

            def move(actor,observer,pose,sprint=False):
                # Actual Android-style joystick and simultaneous held sprint;
                # no direct mutation of motion or network presentation state.
                cdp=actor.context.new_cdp_session(actor)
                if actor.locator("#resume-button").is_visible():actor.locator("#resume-button").tap()
                j=actor.locator("#joystick").bounding_box();assert j,actor.evaluate("netAvatarInputFacts()")
                sx=j["x"]+j["width"]/2;sy=j["y"]+j["height"]/2
                points=[{"x":sx,"y":sy,"id":1}]
                if sprint:
                    b=actor.locator("#sprint-button").bounding_box();points.append({"x":b["x"]+b["width"]/2,"y":b["y"]+b["height"]/2,"id":2})
                before=avatar(actor)["local"]
                cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":points})
                points[0]["y"]-=j["width"]*.33
                cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":points})
                try:
                    for _ in range(10):
                        step(2)
                        f=avatar(observer)
                        if f["clip"]==pose and abs(avatar(actor)["local"][2]-before[2])>.25:break
                    else:raise AssertionError((pose,avatar(actor),avatar(observer)))
                    after=avatar(actor)["local"];assert abs(after[2]-before[2])>.25,(before,after)
                    print(actor.evaluate("netState().role"),pose,"moved",round(abs(after[2]-before[2]),2),"peer sprint",f["remote"]["sprinting"],flush=True)
                finally:
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});cdp.detach()
                return after
            for actor,observer in ((guest,host),(host,guest)):
                actor.evaluate("netPlace('revive')");until(lambda:remote_matches(hs,gs,axes=(2,)) if actor==guest else remote_matches(gs,hs,axes=(2,)))
                move(actor,observer,"Walk")
                until(lambda:avatar(observer)["clip"]=="Idle")
                move(actor,observer,"Run",True)
                until(lambda:avatar(observer)["clip"]=="Idle")
                actor.locator("#crouch-button").tap();until(lambda:avatar(observer)["clip"]=="CrouchIdle")
                move(actor,observer,"CrouchWalk")
                until(lambda:avatar(observer)["clip"]=="CrouchIdle")
                actor.locator("#crouch-button").tap();until(lambda:avatar(observer)["clip"]=="Idle")
            print("Both peers: genuine touch Walk, Run, CrouchIdle and CrouchWalk observed remotely",flush=True)
            # A rejected command is never allowed to trigger an interaction clip.
            assert guest.evaluate("netInvalid()")
            until(lambda:not gs()["pending"])
            assert "Interact" not in avatar(host)["trace"]
            for actor,observer,loc in ((host,guest,"cabin-out"),(guest,host,"field-notebook")):
                actor.evaluate("netPlace",loc);until(lambda:remote_matches(gs,hs) if actor==host else remote_matches(hs,gs))
                target="cabin-entry-door" if actor==host else "field-notebook"
                assert actor.evaluate("netAvatarApproach()") == target
                count=avatar(observer)["trace"].count("Interact")
                actor.locator("#interaction-button").tap()
                if actor.locator("#journal-overlay").is_visible():actor.locator("#journal-close-button").tap()
                until(lambda:avatar(observer)["trace"].count("Interact")==count+1)
                for _ in range(8):step()
                assert avatar(observer)["clip"]=="Idle" and avatar(observer)["trace"].count("Interact")==count+1,avatar(observer)
            print("Both peers: accepted physical door/pickup animated once; rejected command and repeated snapshots did not animate",flush=True)
            for target,reviver,slot in ((guest,host,"player-2"),(host,guest,"player-1")):
                for p in (host,guest):p.evaluate("netPlace('revive')")
                until(lambda:remote_matches(hs,gs,axes=(2,)) and remote_matches(gs,hs,axes=(2,)))
                # Use host damage authority as a repeatable downed fixture,
                # then actual touch revive; no forced avatar pose.
                host.evaluate("slot=>netDamage(slot,3)",slot)
                until(lambda:target.evaluate("netState().hp")==0 and avatar(reviver)["clip"]=="Downed")
                before=avatar(target)["trace"].count("Revive")
                reviver.locator("#revive-button").tap()
                until(lambda:avatar(target)["clip"]=="Revive",timeout=12)
                until(lambda:target.evaluate("netState().hp")>0 and avatar(target)["clip"]=="Idle" and avatar(reviver)["clip"]=="Idle",timeout=14)
                assert avatar(target)["trace"].count("Revive")==before+1
            print("Both peers: authoritative Downed and actual touch Revive, then restored Idle",flush=True)
            def one_shots(p):return tuple(avatar(p)["trace"].count(clip) for clip in ("Interact","Revive"))
            old=[one_shots(p) for p in (host,guest)]
            guest.evaluate("netBreak()");guest.wait_for_function("!netState().connected && netState().paused",timeout=5000)
            until(lambda:hs()["connected"] and gs()["connected"] and hs()["world"]==gs()["world"],timeout=20)
            for p in (host,guest):p.locator("#resume-button").tap()
            until(lambda:all(avatar(p)["clip"]=="Idle" and avatar(p)["visible"] for p in (host,guest)))
            assert old==[one_shots(p) for p in (host,guest)]
            for p,tint in ((host,0x75634d),(guest,0x536d58)):
                f=avatar(p);assert f["loaded"] and not f["fallback"] and f["jacket"]==tint,f
                assert p.evaluate("netAvatarRender().calls")>0
            assert not errors,errors
            print("Reconnect retained model/tints and rendered Idle; no old Interact or Revive replay",flush=True)
            browser.close();sys.exit(0)
        # Skip the entire intro on both clients. Host AI is active before the
        # first notebook/footprint, and the guest sees the same moving predator.
        until(predator_visible,timeout=20)
        start_entity=gs()["entityRemote"]["position"]
        until(lambda:predator_moved(start_entity),timeout=20)
        for state in (hs(),gs()):
            assert state["world"]["mainQuestStage"]=="find_notebook" and "field-notebook" not in state["world"]["collectedPickups"],state
        print("CO-OP predator patrols on both phones without intro evidence",flush=True)
        if "--door-order-only" in sys.argv:
            # Two actual independent peers, no artificial grants of evidence.
            # Locations are fixtures for the authority test, not a path benchmark.
            host.evaluate("netPlace('cabin-out')");host.evaluate("netUse('cabin-entry-door')")
            until(lambda:not hs()["doorBlocked"] and not gs()["doorBlocked"])
            host.evaluate("netPlace('cabin-jamb')");guest.evaluate("netPlace('cabin-out')")
            until(lambda:remote_matches(gs,hs) and remote_matches(hs,gs))
            assert guest.evaluate("netRequestCabinClose()")
            until(lambda:not gs()["pending"])
            assert not hs()["doorBlocked"] and not gs()["doorBlocked"],(hs(),gs())
            # Once the occupant leaves the jamb the ordinary guest action can
            # close/open it and both observers receive the same collision state.
            host.evaluate("netPlace('cabin-record')")
            until(lambda:remote_matches(gs,hs))
            guest.evaluate("netUse('cabin-entry-door')")
            until(lambda:hs()["doorBlocked"] and gs()["doorBlocked"])
            guest.evaluate("netUse('cabin-entry-door')")
            until(lambda:not hs()["doorBlocked"] and not gs()["doorBlocked"])
            guest.evaluate("netPlace('cabin-record')")
            until(lambda:remote_matches(hs,gs))
            guest.evaluate("netUse('cabin-record')")
            until(lambda:"cabin-record" in hs()["world"]["collectedPickups"] and hs()["world"]==gs()["world"])
            for st in (hs(),gs()):
                assert st["world"]["mainQuestStage"]=="find_notebook" and "field-notebook" not in st["world"]["collectedPickups"],st
            # Only actual host notebook interaction can now move the opening quest.
            host.evaluate("netPlace('field-notebook')")
            until(lambda:remote_matches(gs,hs))
            host.evaluate("netUse('field-notebook')")
            until(lambda:hs()["world"]["mainQuestStage"]=="follow_tracks" and hs()["world"]==gs()["world"])
            assert 'field-notebook' in hs()["world"]["collectedPickups"] and 'cabin-record' in hs()["world"]["collectedPickups"]
            print("Two real relay peers: occupied door close rejected, accepted when free, guest cabin note before host notebook, shared world and quest agree",flush=True)
            assert not errors,errors
            browser.close()
            sys.exit(0)
        if "--opening-only" in sys.argv:
            assert not errors,errors
            browser.close()
            sys.exit(0)
        for p in (host,guest): p.wait_for_function("netAudio().ready",timeout=15000)
        for p in (host,guest): p.evaluate("netPlace('revive')")
        until(lambda:remote_matches(hs,gs,axes=(2,)))
        # Exercise contextual inventory, both transfer directions, capacity,
        # and a real received radio message over the reliable control channel.
        energy="flashlight-battery"; medical="first-aid-kit"
        def sf(p): return p.evaluate("netSupportFacts()")
        def share(p):
            # The harness manually advances frames; slow UI automation can
            # otherwise let the proximity snapshot expire during a tap.
            # Refresh actual network state and activate the real enabled UI
            # control in one browser turn; never bypass the gameplay guard.
            button=p.locator("#inventory-share-button")
            assert button.is_visible()
            until(lambda:p.evaluate("""() => {
                const b=document.getElementById('inventory-share-button');
                if(b.hidden || b.disabled || !netSupportFacts().near) return false;
                b.click();
                return netSupportFacts().locked;
            }"""))

        until(lambda:sf(host)["near"] and sf(guest)["near"])
        host.evaluate("netSupportSeed('flashlight-battery',2)")
        guest.evaluate("netSupportSeed('first-aid-kit',2)")
        host.evaluate("netUse('coop-partner-supplies')")
        host.evaluate("netSupportSelect('flashlight-battery')")
        assert host.locator("#inventory-share-button").is_visible() and not sf(host)["shareDisabled"]
        share(host)
        until(lambda:sf(host)["counts"][energy]==1 and sf(guest)["counts"][energy]==1 and not sf(host)["locked"] and not sf(guest)["locked"])
        host.evaluate("netSupportResume()")
        guest.evaluate("netSupportOpen()")
        guest.evaluate("netSupportSelect('first-aid-kit')")
        share(guest)
        until(lambda:sf(host)["counts"][medical]==1 and sf(guest)["counts"][medical]==1 and not sf(host)["locked"] and not sf(guest)["locked"])
        guest.evaluate("netSupportResume()")
        step(2)
        assert guest.locator("#coop-radio-button").is_visible()
        guest.locator("#coop-radio-button").evaluate("(b)=>b.click()")
        assert guest.locator("#coop-radio-panel").is_visible()
        assert guest.locator("[data-radio-code=distract]").is_visible()
        guest.locator("[data-radio-code=distract]").evaluate("(b)=>b.click()")
        until(lambda:sf(host)["radio"]=="distract" and sf(host)["radioVisible"])
        assert "Odlákam predátora" in sf(host)["radioText"],sf(host)
        # Full guest cannot receive from host and donor retains item.
        guest.evaluate("netSupportClear();netSupportSeed('first-aid-kit',16)")
        host.evaluate("netSupportOpen();netSupportSelect('flashlight-battery')")
        share(host)
        until(lambda:not sf(host)["locked"] and "BATOH PRÍJEMCU JE PLNÝ" in sf(host)["shareLabel"])
        assert sf(host)["counts"][energy]==1 and sf(guest)["counts"][energy]==0
        host.evaluate("netSupportResume()")
        for p in (host,guest):p.evaluate("netSupportClear()")
        print("Contextual handoff both directions, no loss when recipient full; radio distraction received",flush=True)
        # Attempt an unknown and far supply ID; host must not consume them.
        for invalid in ("battery-999","battery-0"):
            assert guest.evaluate(f"netSupplyInvalid('{invalid}')")
            until(lambda:not gs()["pending"])
            assert invalid not in hs()["world"]["collectedPickups"]
        guest.evaluate("netSupplyPlace()")
        until(lambda:remote_matches(hs,gs))
        guest.evaluate("netUse('battery-0')")
        until(lambda:"battery-0" in gs()["world"]["collectedPickups"] and sf(guest)["counts"][energy]==1)
        assert sf(host)["counts"][energy]==0
        print("Host rejects unknown/far supply IDs, approves a real in-range pickup",flush=True)
        for p in (host,guest):p.evaluate("netPlace('revive')")
        until(lambda:sf(host)["near"] and sf(guest)["near"])
        host.evaluate("netBreakOnSupplyResult()")
        guest.evaluate("netSupportOpen();netSupportSelect('flashlight-battery')")
        share(guest)
        # Relay reconnect can finish between two polling ticks. Observe the
        # injected dropped packet and the actual suspended/resumed generation.
        until(lambda:host.evaluate("window.netSupplyResultDropped===true") and hs()["paused"] and gs()["paused"])
        until(lambda:hs()["connected"] and gs()["connected"] and not sf(host)["locked"] and not sf(guest)["locked"],timeout=25)
        assert sf(host)["counts"][energy]==1 and sf(guest)["counts"][energy]==0,(sf(host),sf(guest))
        print("Commit result lost during reconnect: escrow settled exactly once",flush=True)
        for p in (host,guest):p.locator("#resume-button").tap()
        for p in (host,guest):p.evaluate("netSupportClear()")
        until(lambda:hs()["playing"] and gs()["playing"])
        if "--support-only" in sys.argv:
            assert not errors,errors
            browser.close();sys.exit(0)
        old_steps=host.evaluate("netAudio().remoteSteps")
        guest.evaluate("netMove(true)")
        for _ in range(7):step(5)
        guest.evaluate("netMove(false)")
        until(lambda:hs()["remote"] and not hs()["remote"]["moving"])
        assert host.evaluate("netAudio().remoteSteps")>old_steps,"No remote footsteps from real movement snapshots"
        print("Remote player footsteps heard from synchronized movement",flush=True)

        guest.locator("#crouch-button").tap()
        guest.locator("#flashlight-button").tap()
        until(lambda:hs()["remote"] and hs()["remote"]["crouching"] and not hs()["remote"]["flashlightOn"])
        assert abs(gs()["local"][1]-1.02)<.05,gs()["local"]
        guest.locator("#crouch-button").tap()
        guest.locator("#flashlight-button").tap()
        until(lambda:hs()["remote"] and not hs()["remote"]["crouching"] and hs()["remote"]["flashlightOn"])
        print("Guest crouch and flashlight reach host via real snapshot protocol",flush=True)
        until(lambda:gs()["stoneSynced"] and hs()["stones"]["remaining"]==[3,3] and gs()["stones"]==hs()["stones"])

        print("Before throw",guest.evaluate("stoneInfo()"),flush=True)
        guest.locator("#stone-button").tap()
        if "--stone-loss" in sys.argv:
            until(lambda:host.evaluate("!!window.lostRequest") and guest.evaluate("!!window.lostReply") and not guest.evaluate("stoneInfo()").get("pending"))
            print("Dropped request and reply; retry acknowledged",flush=True)
        until(lambda:hs()["stones"]["remaining"]==[3,2] and gs()["stones"]==hs()["stones"])
        assert hs()["stoneGuestFlight"] and gs()["stoneGuestFlight"] and hs()["stoneGuestFlight"]==gs()["stoneGuestFlight"],(hs(),gs())
        print("Guest throws; host validates and spends one stone, both see same flight",flush=True)
        host.evaluate("netPlace('cabin-out')");old_door=host.evaluate("netAudio().kinds.door||0");far_door=guest.evaluate("netAudio().kinds.door||0");host.evaluate("netUse('cabin-entry-door')")
        until(lambda:not hs()["doorBlocked"] and not gs()["doorBlocked"])
        assert host.evaluate("netAudio().kinds.door||0")==old_door+1 and guest.evaluate("netAudio().kinds.door||0")==far_door,"Door cue duplicated or audible across valley"
        guest.evaluate("netPlace('cabin-record')");guest.evaluate("netUse('cabin-record')")
        until(lambda:"story-cabin-record" in hs()["world"]["unlockedAreas"] and hs()["world"]==gs()["world"])
        for p in (host,guest):
            assert p.locator("#objective-text").inner_text()=="Dostať sa do skladu"
            assert "servisný nástroj" in p.locator("#objective-hint").text_content()
        print("Door + guest story evidence and guidance synchronized",flush=True)
        assert guest.evaluate("netInvalidCase()")
        until(lambda:not gs()["pending"])
        assert "cabin-key" not in hs()["world"]["collectedPickups"],hs()["world"]
        def guest_at(where):
            guest.evaluate(f"netPlace('{where}')")
            until(lambda:remote_matches(hs,gs))
        guest_at("cabin-tool");guest.evaluate("netUse('cabin-tool')")
        until(lambda:hs()["cabin"]["toolFound"] and gs()["cabin"]["toolFound"])
        host.evaluate("netPlace('cabin-case')");host.evaluate("netUse('cabin-case-latch')")
        until(lambda:hs()["cabin"]["caseUnlatched"] and gs()["cabin"]["caseUnlatched"])
        host.evaluate("netUse('cabin-case-lid')")
        until(lambda:hs()["caseLidReady"] and gs()["caseLidReady"])
        guest_at("cabin-key");guest.evaluate("netUse('cabin-key')")
        until(lambda:hs()["cabin"]["storeroomKeyFound"] and gs()["cabin"]["storeroomKeyFound"])
        guest_at("cabin-store");guest.evaluate("netUse('cabin-storeroom-door')")
        until(lambda:hs()["cabin"]["storeroomDoorOpen"] and gs()["cabin"]["storeroomDoorOpen"])
        guest_at("cabin-route");guest.evaluate("netUse('cabin-route-map')")
        until(lambda:hs()["cabin"]["routeRead"] and gs()["cabin"]["routeRead"] and hs()["world"]==gs()["world"])
        for p in (host,guest):
            assert p.locator("#objective-text").inner_text()=="Preskúmať Jaskyňu tieňov"
            assert "západný most" in p.locator("#objective-hint").text_content()
        print("Guest tool, host latch/lid, guest key, map and guidance synchronized; premature key rejected",flush=True)
        host.evaluate("netPlace('hide-bed')");guest.evaluate("netPlace('hide-bed')")
        step(3)
        assert guest.evaluate("netHideFacts().selected")=="hide-podhorie-bed"
        guest.locator("#interaction-button").tap()
        until(lambda:guest.evaluate("netHideFacts().hidden") and host.evaluate("netHideFacts().occupant") and not host.evaluate("netHideFacts().remoteVisible"))
        assert not host.evaluate("netHideFacts().available"),"Host can occupy the same shelter"
        guest.evaluate("netHideFacts()")
        guest.locator("#interaction-button").tap()
        until(lambda:guest.evaluate("netHideFacts().phase") is None and not host.evaluate("netHideFacts().occupant") and host.evaluate("netHideFacts().remoteVisible"))
        guest.locator("#crouch-button").tap()
        guest.locator("#flashlight-button").tap()
        until(lambda:hs()["remote"] and not hs()["remote"]["crouching"] and hs()["remote"]["flashlightOn"])
        print("Guest physically hides; host sees occlusion and cannot occupy same bed; exit synchronizes",flush=True)
        assert guest.evaluate("netInvalid()")
        until(lambda:not gs()["pending"])
        assert not gs()["world"]["doors"]["bunker-lab-door"]
        print("Rejected command releases pending state",flush=True)
        for p in (host,guest): p.evaluate("netPlace('plate')")
        until(lambda:remote_matches(hs,gs))
        host.evaluate("netUse('coop-pressure-plate-player-1')")
        guest.evaluate("netUse('coop-pressure-plate-player-2')")
        until(lambda:hs()["puzzle"]["solved"] and gs()["puzzle"]["solved"] and not hs()["gateBlocked"] and not gs()["gateBlocked"])
        print("Two-player pressure plates and physical gate synchronized",flush=True)
        for p in (host,guest): p.evaluate("netPlace('combat')")
        until(lambda:remote_at_z(hs,11))
        host.evaluate("netCombat()")
        until(lambda:hs()["attack"]=="windup")
        for p in (host,guest): p.evaluate("netPlace('swap')")
        until(lambda:hs()["attack"]=="recovery")
        assert hs()["hp"]==100 and gs()["hp"]==100,("Attack switched mid-windup",hs(),gs())
        host.evaluate("netStopCombat()")
        for p in (host,guest): p.evaluate("netPlace('combat')")
        until(lambda:remote_at_z(hs,11))
        host.evaluate("netCombat()")
        until(lambda:gs()["hp"]==65)
        assert hs()["hp"]==100
        print("Entity's attack target locked; guest takes one real 35 HP strike",flush=True)
        host.evaluate("netStopCombat()")
        for p in (host,guest): p.evaluate("netPlace('revive')")
        until(lambda:remote_matches(hs,gs,field="remote",axes=(2,)))
        host.evaluate("netDamage()")
        until(lambda:gs()["hp"]==0 and not gs()["playing"])
        host.evaluate("netRevive()")
        until(lambda:gs()["hp"]>0 and gs()["revive"]["players"][1]["status"]=="active",timeout=12)
        print("Guest downed and revived",gs()["hp"],flush=True)
        # The host owns the shared AI; a downed host has no active controls,
        # but must not freeze the threat for the remaining player.
        for p in (host,guest): p.evaluate("netPlace('combat')")
        until(lambda:remote_at_z(hs,11))
        host.evaluate("netCombat();netDamage('player-1',3)")
        until(lambda:hs()["hp"]==0 and not hs()["playing"])
        until(lambda:hs()["attack"]=="windup")
        assert hs()["entityTargetSlot"]=="player-2",(hs(),gs())
        host.evaluate("netStopCombat()")
        for p in (host,guest): p.evaluate("netPlace('revive')")
        until(lambda:remote_matches(gs,hs,field="remote",axes=(2,)))
        guest.evaluate("netRevive()")
        until(lambda:hs()["hp"]>0 and hs()["revive"]["players"][0]["status"]=="active",timeout=12)
        print("Downed host keeps predator simulation active; guest revives host",hs()["hp"],flush=True)
        assert hs()["world"]==gs()["world"] and not errors,errors
        assert host.evaluate("netStageLumen()")
        until(lambda:guest.evaluate("netCircuit().report"))
        assert guest.evaluate("netCircuitInvalid()")
        until(lambda:not gs()["pending"])
        assert not host.evaluate("netCircuit().moduleRecovered")
        guest_at("lumen-module");guest.evaluate("netUse('lumen-module')")
        until(lambda:host.evaluate("netCircuit().moduleRecovered") and guest.evaluate("netCircuit().moduleRecovered"))
        host.evaluate("netPlace('lumen-module-socket')");host.evaluate("netUse('lumen-module-socket')")
        until(lambda:guest.evaluate("netCircuit().moduleMounted"))
        guest_at("lumen-route-quiet");guest.evaluate("netUse('lumen-route-quiet')")
        until(lambda:host.evaluate("netCircuit().route")=="quiet")
        host.evaluate("netPlace('lumen-route-bright')");host.evaluate("netUse('lumen-route-bright')")
        until(lambda:guest.evaluate("netCircuit().route")=="bright")
        host.evaluate("netPlace('bunker-power-console')");host.evaluate("netUse('bunker-power-console')")
        until(lambda:host.evaluate("netCircuit().powered") and guest.evaluate("netCircuit().powered"))
        print("LUMEN: far command rejected, guest collects/chooses, host installs and restores, both share route/light",flush=True)
        assert guest.evaluate("netInvalidRelay()")
        until(lambda:not gs()["pending"])
        assert not host.evaluate("netRelayFacts().world")
        for p in (host,guest):p.evaluate("netPlace('relay')")
        until(lambda:remote_matches(hs,gs))
        host.evaluate("netUse('coop-lumen-relay-player-1')")
        guest.evaluate("netUse('coop-lumen-relay-player-2')")
        # Network world commit can arrive between two sampled browser frames. Wait
        # for both the actual synchronized result AND the next local render-state update.
        until(lambda:host.evaluate("netRelayFacts().world && netRelayFacts().light") and guest.evaluate("netRelayFacts().world && netRelayFacts().light"))
        print("Optional LUMEN dual relay: bypass rejected, two separated stations hold and guide lights synchronize",flush=True)
        # A recovered phone intentionally remains paused until a real tap.
        for p in (host,guest):
            if p.evaluate("netState().paused"):
                print("Explicit resume before radio",p.evaluate("netState().role"),flush=True)
                p.locator("#resume-button").tap()
        until(lambda:hs()["playing"] and gs()["playing"])
        assert host.evaluate("netPrepareEnding()")
        until(lambda:"story-cabin-response" in gs()["world"]["unlockedAreas"])
        for p in (host,guest):
            p.evaluate("netPlace('radio')")
            assert p.evaluate("netOpenEndingVote()")
        host.locator("#radio-choice-answer").tap()
        until(lambda:"story-radio-vote-player-1-answer" in gs()["world"]["unlockedAreas"])
        if "--snapshot-ending" in sys.argv:
            # One context may already be paused by the other window taking
            # focus. Exercise a real app interruption if it has not happened.
            if not hs()["paused"]:host.evaluate("window.dispatchEvent(new Event('blur'))")
            assert hs()["paused"] and not host.evaluate("netEnding().open")
        guest.locator("#radio-choice-silence").tap()
        if "--snapshot-ending" in sys.argv:
            until(lambda:guest.evaluate("!!window.droppedEnding") and "story-radio-decision" in hs()["world"]["unlockedAreas"])
            assert hs()["paused"] and not host.evaluate("netEnding().open")
            assert not guest.evaluate("netEnding().open")
            host.evaluate("replayWorld()")
        until(lambda:hs()["world"]==gs()["world"] and "story-radio-decision" in gs()["world"]["unlockedAreas"])
        for p in (host,guest):
            if p.evaluate("netState().paused && !netEnding().open"):
                print("Resuming after interrupted vote",p.evaluate("netState().role"),flush=True)
                p.locator("#resume-button").tap()
        # Delivery of the outcome can precede the next frame that opens
        # the journal. Both peers must actually present the ending.
        until(lambda:all(p.evaluate("netEnding().open && netEnding().kind==='ending'") for p in (host,guest)))
        for p in (host,guest):
            ending=p.evaluate("netEnding()")
            assert ending["open"] and ending["kind"]=="ending" and ending["outcome"]=="discord",ending
            p.locator("#journal-close-button").tap()
        print("Different players vote separately; shared discord ending displayed on both",flush=True)
        if "--latch" in sys.argv:
            assert guest.evaluate("workshopFacts().rear")
            frames=host.evaluate("testLatch()")
            assert frames[1]["warning"] and not frames[-1]["closed"],frames
            until(lambda: not guest.evaluate("workshopFacts().rear") and hs()["world"]==gs()["world"])
            print("Workshop latch host breach, both colliders removed, world revisions equal",flush=True)
        guest.evaluate("netBreak()")
        guest.wait_for_function("!netState().connected && netState().paused",timeout=5000)
        assert not guest.evaluate("netState().playing")
        until(lambda:hs()["connected"] and gs()["connected"] and hs()["world"]==gs()["world"],timeout=20)
        assert hs()["paused"] and gs()["paused"] and not hs()["playing"] and not gs()["playing"]
        assert hs()["stones"]["remaining"]==[3,2] and gs()["stones"]==hs()["stones"]
        assert hs()["cabin"]["routeRead"] and gs()["cabin"]["routeRead"]
        assert not host.locator("#resume-button").is_disabled() and not guest.locator("#resume-button").is_disabled()
        print("Control channel reconnected, world retained; explicit resume available",flush=True)
        for p in (host,guest):p.locator("#resume-button").tap()
        step(4)
        assert not any(p.evaluate("netEnding().open") for p in (host,guest))
        assert not errors,errors
        print("No repeated ending after reconnect",flush=True)
        browser.close()
finally:
    signaling.terminate()
    signaling.wait(timeout=5)
