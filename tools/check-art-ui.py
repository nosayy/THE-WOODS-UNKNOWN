"""Real mobile WebGL UI screenshots and pause accessibility/layout contracts.
Usage: python tools/check-art-ui.py THREE CHROMIUM SHOTS [--english] [--baseline]
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve();shots=Path(sys.argv[3]).resolve()
shots.mkdir(parents=True,exist_ok=True)
baseline='--baseline' in sys.argv
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    context=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
    if '--english' in sys.argv:context.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    if '--max' in sys.argv:context.add_init_script('''localStorage.setItem("the-woods-unknown-controls-v1",JSON.stringify({
      leftHanded:true,touchScale:1.2,touchOpacity:.55,touchInset:16,touchLift:20,textScale:1.25,highContrast:true,reducedFlashes:true
    }))''')
    page=context.new_page();page.set_default_timeout(120000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=urlparse(r.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
        else:return r.abort()
        f=(root/rel).resolve()
        if not f.is_file() or not f.is_relative_to(root):return r.abort()
        if f==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'''
          window.uiFixture=(kind)=>{
            if(kind==='inventory'){inventory.restore({slots:[{itemId:'first-aid-kit',quantity:1},{itemId:'flashlight-battery',quantity:2}]});}
            if(kind==='notebook'){camera.position.set(2.35,floorAt(2.35,-25.35)+PLAYER_EYE_HEIGHT,-25.35);camera.lookAt(2.35,0,-28.05);hasPreviousSnapshotPosition=false;interactionSystem.update(camera.position,true);window.renderOnce();}
            if(kind==='coop-pause'){coopLeaveGameButton.hidden=false;returnMenuButton.hidden=true;}
            if(kind==='solo-pause'){coopLeaveGameButton.hidden=true;returnMenuButton.hidden=false;}
          };''',headers={'Cache-Control':'no-store'})
        return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
    page.route('**/*',route);page.goto('http://localhost/',wait_until='domcontentloaded')
    page.wait_for_function('typeof uiFixture==="function"&&!document.querySelector("#enter-button").disabled')
    page.evaluate('window.renderOnce()')
    page.screenshot(path=str(shots/'menu.png'))
    page.locator('#coop-open-button').tap();page.screenshot(path=str(shots/'lobby.png'));page.locator('#coop-close-button').tap()
    page.locator('#enter-button').tap();page.wait_for_function('document.body.classList.contains("is-touch-playing")')
    failures=[]
    def capture(name):page.screenshot(path=str(shots/(name+'.png')))
    def facts():
        return page.evaluate("""() => {
            const panel=document.querySelector('.pause-menu__panel'),r=panel.getBoundingClientRect();
            const ids=['resume-button','inventory-button','evidence-archive-button','save-checkpoint-button','settings-button','return-menu-button','coop-leave-game-button'];
            return {panel:{height:r.height,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight},actions:ids.map(id=>{
              const e=document.getElementById(id),b=e.getBoundingClientRect();
              return {id,hidden:e.hidden,display:getComputedStyle(e).display,w:b.width,h:b.height,x:b.x,y:b.y,bottom:b.bottom,right:b.right}
            })};
          }""")
    def check_pause(w,h,mode):
        row=facts();print(w,h,mode,row,flush=True)
        for action in row['actions']:
            if action['hidden']:
                if action['display']!='none' or action['w']!=0 or action['h']!=0:failures.append((mode,'hidden button rendered',action))
            elif action['x']<0 or action['y']<0 or action['right']>w+1 or action['bottom']>h+1 or action['h']<44:failures.append((mode,'action outside safe viewport or too small',action))
        if row['panel']['scrollHeight']>row['panel']['clientHeight']+1:failures.append((mode,'pause main actions require scroll',row['panel']))
    for w,h in [(640,360),(844,390),(1024,600)]:
        page.set_viewport_size({'width':w,'height':h})
        # A browser resize schedules renderer.setSize asynchronously; draw after it settles.
        page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        page.evaluate('window.renderOnce()');capture(f'{w}-hud')
        page.locator('#pause-button').tap();capture(f'{w}-pause');check_pause(w,h,'solo')
        if not baseline:
            page.locator('#settings-button').tap();assert page.locator('#control-settings').is_visible()
            assert page.locator('#control-settings').evaluate("(e)=>e.scrollHeight>e.clientHeight||e.getBoundingClientRect().bottom<=innerHeight")

            capture(f'{w}-settings')
            page.locator('#interface-language').scroll_into_view_if_needed()
            # Settings remain individually reachable, the primary resume control stays in the viewport.
            assert page.locator('#resume-button').bounding_box()['y']>=0
            assert page.locator('#settings-button').get_attribute('aria-expanded')=='true'
            page.locator('#settings-button').tap();assert page.locator('#control-settings').is_hidden()
            page.evaluate("uiFixture('coop-pause')");capture(f'{w}-coop-pause');check_pause(w,h,'coop presentation')
            assert page.locator('.pause-menu__description--coop').is_visible()

            page.evaluate("uiFixture('solo-pause')")
            page.evaluate("uiFixture('inventory')");page.locator('#inventory-button').tap();assert page.locator('#inventory-overlay').is_visible();capture(f'{w}-inventory')
            assert page.locator('.inventory-slot:not(:disabled)').count()==2
            page.locator('.inventory-slot:not(:disabled)').first.tap()
            page.locator('#inventory-close-button').tap()
            page.locator('#evidence-archive-button').tap();assert page.locator('#evidence-archive-overlay').is_visible();capture(f'{w}-archive')
            page.locator('#exploration-map summary').tap();capture(f'{w}-map')
            page.locator('#evidence-archive-close').tap()
        page.locator('#resume-button').tap();assert page.locator('#pause-menu').is_hidden()
    if not baseline:
        page.evaluate("uiFixture('notebook')")
        page.locator('#interaction-button').tap()
        assert page.locator('#journal-overlay').is_visible();capture('journal')
        page.locator('#journal-close-button').tap()
        page.locator('#pause-button').tap()
        page.locator('#save-checkpoint-button').tap()
        page.wait_for_function('document.querySelector("#checkpoint-status-pause").textContent.length>0&& !document.querySelector("#save-checkpoint-button").disabled')
        page.locator('#return-menu-button').tap();assert page.locator('#menu-return-confirm').is_visible()
        page.locator('#cancel-return-menu-button').tap();assert page.locator('#pause-menu').is_visible()
        page.locator('#resume-button').tap()
    assert not errors,errors
    browser.close()
    assert not failures,failures
