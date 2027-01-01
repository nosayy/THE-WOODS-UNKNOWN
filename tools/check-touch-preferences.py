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
  jump:touchJump.active,grounded:isGrounded
});
window.layoutControls=()=>controlSettingsController.layout();
window.padFrame=(count=1)=>{for(let i=0;i<count;i++){updateGamepad(1/60);updateMovement(1/60);}return controlsFacts();};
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
    tap('#menu-settings-button')
    page.locator('#interface-language').select_option('en')
    assert page.locator('#main-menu-dialog-title').inner_text()=='SETTINGS'
    assert page.locator('label[for="graphics-quality"]').inner_text()=='GRAPHICS QUALITY'
    assert page.locator('#enter-button').inner_text().strip().startswith('NEW GAME')
    # Preserve the selected locale across a true reload.
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('typeof controlsFacts==="function" && !document.querySelector("#enter-button").disabled')
    assert page.locator('#enter-button').inner_text().strip().startswith('NEW GAME')
    tap('#menu-settings-button')
    assert page.locator('#interface-language').input_value()=='en'
    page.locator('#interface-language').select_option('sk')
    assert page.locator('#main-menu-dialog-title').inner_text()=='NASTAVENIA'
    assert page.locator('label[for="graphics-quality"]').inner_text()=='GRAFICKÁ KVALITA'
    custom_settings()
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
    for w,h in [(568,280),(794,259),(640,360),(844,390),(1280,800)]:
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
    ix,iy,_=center('#interaction-button')
    yaw=page.evaluate('controlsFacts().yaw')
    send('touchStart',[point(ix,iy,12)])
    send('touchMove',[point(ix+32,iy-29,12)])
    send('touchEnd',[])
    assert page.evaluate('controlsFacts().yaw')!=yaw and not page.locator('#journal-overlay').is_visible()
    assert page.evaluate('controlNotebook()')=='field-notebook'
    send('touchStart',[point(ix,iy,13)])
    send('touchCancel',[])
    assert not page.locator('#journal-overlay').is_visible()
    tap('#interaction-button');assert page.locator('#journal-overlay').is_visible()
    tap('#journal-close-button')
    tap('#pause-button');tap('#evidence-archive-button')
    page.locator('#exploration-map summary').tap()
    page.wait_for_function("document.querySelectorAll('#exploration-target option').length===3")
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
    # Two thumbs: steer by dragging the held sprint, including a slow
    # gesture. A small accidental motion must not rotate the camera.
    x,y,j=center('#joystick');sx,sy,_=center('#sprint-button')
    p1=point(x,y-j['width']*.33,8)
    start=page.evaluate('controlsFacts()')
    send('touchStart',[p1,point(sx,sy,9)])
    send('touchMove',[p1,point(sx-4,sy,9)])
    assert page.evaluate('controlsFacts().yaw')==start['yaw']
    send('touchMove',[p1,point(sx-35,sy-24,9)])
    turned=page.evaluate('stepControls(8)')
    assert turned['sprint'] and turned['yaw']!=start['yaw'] and turned['pos']!=start['pos'],turned
    page.set_viewport_size({'width':360,'height':640})
    page.wait_for_function('!document.querySelector("#orientation-overlay").hidden')
    assert not page.evaluate('controlsFacts().playing')
    send('touchCancel',[])
    page.set_viewport_size({'width':640,'height':360})
    page.wait_for_function('document.querySelector("#orientation-overlay").hidden')
    assert not page.evaluate('controlsFacts().playing')
    tap('#resume-button')
    assert page.evaluate('!controlsFacts().sprint && controlsFacts().move.every(n=>n===0)')
    assert not errors,errors
    # A complete tap between simulation frames must still jump once.
    tap('#jump-button')
    assert not page.evaluate('stepControls(1).grounded')
    assert page.evaluate('stepControls(65).grounded')
    jx,jy,_=center('#jump-button')
    send('touchStart',[point(jx,jy,10)])
    assert not page.evaluate('stepControls(1).grounded')
    assert page.evaluate('stepControls(65).grounded')
    send('touchEnd',[])
    send('touchStart',[point(jx,jy,11)])
    send('touchCancel',[])
    assert page.evaluate('stepControls(1).grounded')
    assert not errors,errors
    print('Touch UX: persisted left layout, 5 viewport layouts, 4 concurrent touch owners, toggle sprint/pause reset, hold crouch, context and reset passed.',flush=True)
    context.close()
    # Test the English runtime, not only the menu strings.
    english=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':844,'height':390})
    page=english.new_page();page.set_default_timeout(120000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    enter();tap('#enter-button');page.wait_for_function('controlsFacts().playing')
    assert page.locator('#objective-text').inner_text()=='Search the abandoned camp'
    assert page.evaluate('controlNotebook()')=='field-notebook'
    assert page.locator('#interaction-button').inner_text()=='OPEN NOTEBOOK'
    tap('#interaction-button')
    assert page.locator('#journal-title').inner_text()=='SOMETHING IS IN THE WOODS'
    assert page.locator('#journal-title').get_attribute('lang')=='en'
    tap('#journal-close-button')
    assert page.locator('#objective-text').inner_text()=='Find where the tracks lead'
    tap('#pause-button');tap('#evidence-archive-button');page.locator('#exploration-map summary').tap()
    page.wait_for_function("document.querySelectorAll('#exploration-target option').length===3")
    assert 'Camp 04' in page.locator('#exploration-target').inner_text()
    assert 'Field notebook' in page.locator('#evidence-archive-list').inner_text()
    assert page.locator('.evidence-archive-entry').count()==1
    assert page.locator('.evidence-archive-entry').get_attribute('data-evidence-id')=='field-notebook'
    assert page.locator('#evidence-archive-progress').inner_text()=='Recovered records · 1'
    assert page.locator('#evidence-archive-objective').is_hidden()
    print('English preview: live menu reload/reset, campaign goal, contextual interaction, authored core notebook, next objective and archive/map passed.',flush=True)
    english.close()
    # Synthetic standard device at the browser API, using production input,
    # focus management and movement (not a physical controller claim).
    desktop=browser.new_context(viewport={'width':1024,'height':640})
    page=desktop.new_page();page.set_default_timeout(120000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script('''window.testGamepad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}; navigator.getGamepads=()=>[window.testGamepad];''')
    enter()
    def pad(indices=[],axes=[0,0,0,0],steps=1):
        return page.evaluate('''([indices,axes,steps])=>{testGamepad.axes=axes;testGamepad.buttons.forEach((b,i)=>b.pressed=indices.includes(i));return window.padFrame(steps);}''',[indices,axes,steps])
    pad();pad([13]);pad()
    assert page.evaluate('document.activeElement.id')=='enter-button'
    pad([0]);pad();page.wait_for_function('controlsFacts().playing')
    start=page.evaluate('controlsFacts()');moved=pad([5],[0,-1,.6,0],45)
    assert moved['yaw']!=start['yaw'] and moved['pos']!=start['pos'],moved
    pad([3]);assert page.evaluate('controlsFacts().torch')!=start['torch']
    pad();pad([1]);assert page.evaluate('controlsFacts().crouch')
    pad();pad([9]);assert page.locator('#pause-menu').is_visible()
    pad();pad([13]);assert page.evaluate('document.activeElement.id')=='resume-button'
    pad();pad([0]);pad();assert page.evaluate('controlsFacts().playing')
    page.evaluate('testGamepad.connected=false');pad()
    assert page.locator('#pause-menu').is_visible()
    assert not errors,errors
    print('Browser standard gamepad fixture: menu focus, launch without pointer lock, move/look, flashlight/crouch, pause/resume and disconnect passed.',flush=True)
    browser.close()
