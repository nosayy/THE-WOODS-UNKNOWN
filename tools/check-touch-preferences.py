"""Live HTML settings and physical Chromium touch-pointer regression.
Usage: python tools/check-touch-preferences.py THREE CHROMIUM [SCREENSHOT_DIR]
"""
import sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
shots=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
if shots: shots.mkdir(parents=True,exist_ok=True)
helper="""
window.controlsFacts=()=>({
  playing:touchPlaying,settings:{...controlSettings},pos:camera.position.toArray(),yaw:camera.rotation.y,
  move:[joystickX,joystickY],sprint:touchSprint.active,crouch:crouching,torch:flashlightOn,
  jump:touchJump.active
});
window.layoutControls=()=>controlSettingsController.layout();
window.stepControls=(n)=>{for(let i=0;i<n;i++)updateMovement(1/60);return window.controlsFacts();};
window.controlNotebook=()=>{
 const x=2.35,z=-25.35;
 camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,0,z-2.7);
 hasPreviousSnapshotPosition=false;
 window.renderOnce();
 return interactionSystem.update(camera.position,true)?.id;
};
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    context=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':640,'height':360},device_scale_factor=1)
    page=context.new_page();page.set_default_timeout(120000)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    def serve(route):
        u=urlparse(route.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
        else:return route.abort()
        f=(root/rel).resolve()
        if not f.is_file() or not f.is_relative_to(root):return route.abort()
        if f==repo/'src/main.js':return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,headers={'Cache-Control':'no-store'})
        return route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
    page.route('**/*',serve)
    def enter():
        page.goto('http://localhost/',wait_until='domcontentloaded')
        page.wait_for_function('typeof controlsFacts==="function" && !document.querySelector("#enter-button").disabled')
    def assert_layout(left_handed):
        rects=page.evaluate("""()=>{
          const ids=['joystick','stone-button','flashlight-button','jump-button','crouch-button','sprint-button','pause-button'];
          return Object.fromEntries(ids.map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect();
            const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return [id,{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,usable:el===top||el.contains(top)}];}));
        }""")
        dims=page.viewport_size
        assert all(r['w']>=44 and r['h']>=44 and r['x']>=-1 and r['y']>=-1 and r['right']<=dims['width']+1 and r['bottom']<=dims['height']+1 and r['usable'] for r in rects.values()),rects
        assert (rects['joystick']['x']>rects['stone-button']['x'])==left_handed,rects
        ids=list(rects)
        for i,k in enumerate(ids):
          for other in ids[i+1:]:
            a,b=rects[k],rects[other]
            assert min(a['right'],b['right'])-max(a['x'],b['x'])<=.5 or min(a['bottom'],b['bottom'])-max(a['y'],b['y'])<=.5,(k,other,rects)
    def set_range(id,value):
        page.locator(id).evaluate('(e,v)=>{e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}));}',value)
    def center(id):
        r=page.locator(id).bounding_box();return (r['x']+r['width']/2,r['y']+r['height']/2,r)
    def tap(id):page.locator(id).tap()
    def custom_settings():
        page.locator('.control-options summary').first.tap()
        page.locator('#touch-left-handed').check()
        set_range('#touch-scale',1.2);set_range('#touch-opacity',.65);set_range('#touch-lift',20);set_range('#touch-inset',16)
        page.locator('#touch-sprint-mode').select_option('toggle')
        page.locator('#touch-crouch-mode').select_option('hold')
        page.locator('.control-options summary').nth(1).tap()
        set_range('#accessibility-text-scale',1.15)
        page.locator('#accessibility-reduced-flashes').check()
        page.locator('#accessibility-high-contrast').check()
        assert page.locator('#touch-preview').is_visible()
        assert page.locator('#game').get_attribute('data-touch-hand')=='left'
    enter()
    tap('#menu-settings-button');custom_settings()
    settings=page.evaluate('controlsFacts().settings')
    assert settings['leftHanded'] and settings['touchScale']==1.2 and settings['touchOpacity']==.65 and settings['sprintMode']=='toggle' and settings['crouchMode']=='hold'
    if shots: page.screenshot(path=str(shots/'settings.png'))
    # Fresh load must restore choices in both menu and actual controls.
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('typeof controlsFacts==="function" && !document.querySelector("#enter-button").disabled')
    assert page.evaluate('controlsFacts().settings')==settings
    tap('#enter-button');page.wait_for_function('controlsFacts().playing')
    page.evaluate('window.renderOnce()')
    page.evaluate('document.fullscreenElement&&document.exitFullscreen()')
    for w,h in [(640,360),(844,390),(1280,800)]:
        page.set_viewport_size({'width':w,'height':h});page.evaluate('layoutControls()')
        assert_layout(True)
        if shots:page.screenshot(path=str(shots/f'left-{w}x{h}.png'))
    page.set_viewport_size({'width':640,'height':360});page.evaluate('layoutControls()')
    cdp=context.new_cdp_session(page)
    def point(x,y,i):return {'x':x,'y':y,'id':i}
    def send(kind,points):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    x,y,j=center('#joystick');a,b=160,180
    sx,sy,_=center('#sprint-button');fx,fy,_=center('#flashlight-button')
    initial=page.evaluate('controlsFacts()')
    p1=point(x,y,1);p2=point(a,b,2)
    send('touchStart',[p1,p2]);p1=point(x,y-j['width']*.33,1);p2=point(a-55,b,2)
    send('touchMove',[p1,p2])
    moved=page.evaluate('stepControls(30)')
    assert moved['yaw']!=initial['yaw'] and moved['pos']!=initial['pos'] and moved['move'][1]<-.6,moved
    # Third finger toggles sprint, fourth flashlight while joystick and
    # camera remain held. CDP touchEnd ends the entire gesture.
    send('touchStart',[p1,p2,point(sx,sy,3)])
    assert page.evaluate('controlsFacts().sprint')
    send('touchStart',[p1,p2,point(sx,sy,3),point(fx,fy,4)])
    assert page.evaluate('controlsFacts().torch')!=initial['torch']
    still=page.evaluate('controlsFacts()')
    assert still['sprint'] and still['move'][1]<-.6,still
    send('touchEnd',[])
    assert page.evaluate('controlsFacts().move')==[0,0]
    # A toggle remains until fresh control press; pause resets it.
    assert page.evaluate('controlsFacts().sprint')
    tap('#pause-button');assert not page.evaluate('controlsFacts().sprint')
    tap('#resume-button')
    cx,cy,_=center('#crouch-button')
    send('touchStart',[point(cx,cy,5)])
    assert page.evaluate('controlsFacts().crouch')
    send('touchEnd',[])
    assert not page.evaluate('controlsFacts().crouch')
    # Real contextual interaction after selecting by gameplay camera/range.
    assert page.evaluate('controlNotebook()')=='field-notebook'
    tap('#interaction-button');assert page.locator('#journal-overlay').is_visible()
    tap('#journal-close-button')
    tap('#pause-button');tap('#evidence-archive-button')
    page.locator('#exploration-map summary').tap()
    assert page.locator('#exploration-target option').count()==3
    assert 'Podhorie' in page.locator('#exploration-target').inner_text()
    assert 'Strážna veža' not in page.locator('#exploration-target').inner_text()
    page.locator('#exploration-target').select_option('valley-outpost')
    assert 'vzdušnou čiarou' in page.locator('.exploration-map__hint').inner_text(),page.locator('.exploration-map__hint').inner_text()
    tap('#evidence-archive-close')
    tap('#settings-button')
    assert page.locator('#touch-left-handed').is_checked()
    tap('#reset-control-preferences')
    assert not page.locator('#touch-left-handed').is_checked()
    tap('#resume-button')
    assert_layout(False)
    assert page.evaluate('controlsFacts().settings.touchScale')==1
    assert not errors,errors
    print('Touch UX: persisted left layout, 3 viewport layouts, 4 concurrent touch owners, toggle sprint/pause reset, hold crouch, context and reset passed.',flush=True)
    browser.close()
