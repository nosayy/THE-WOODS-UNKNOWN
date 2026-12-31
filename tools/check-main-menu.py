"""Real mobile menu interactions in an isolated Chromium profile.
Usage: python tools/check-main-menu.py THREE CHROMIUM [SCREENSHOT_DIR]
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
shots=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
helper=(repo/'tools/check-main-menu-browser.js').read_text()
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    def config(page):
        page.set_default_timeout(120000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        # No mocked game assets; only use the exact pinned local CDN dependency.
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
    def enter(page,url='http://localhost/'):
        page.goto(url,wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('typeof menuFacts==="function" && !document.querySelector("#enter-button").disabled')
        page.evaluate('window.renderOnce()')
    def assert_menu_fits(page):
        rects=page.evaluate("""() => [...document.querySelectorAll('.menu-action:not([hidden]),.menu-logo,.menu-audio-button')].map(e=>{const r=e.getBoundingClientRect();return {id:e.id||'logo',x:r.x,y:r.y,right:r.right,bottom:r.bottom}})""")
        dims=page.viewport_size
        assert all(r['x']>=-1 and r['y']>=-1 and r['right']<=dims['width']+1 and r['bottom']<=dims['height']+1 for r in rects),rects
    def screenshot(page,name):
        if shots:page.screenshot(path=str(shots/name),timeout=120000)
    def click(page,id):
        page.locator(id).tap()
    ctx=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
    page=ctx.new_page();config(page);enter(page)
    initial=page.evaluate('menuFacts()')
    assert not initial['started'] and initial['entity']=='dormant' and initial['hp']==100 and initial['triangles']>0 and initial['triangles']<80000,initial
    assert page.locator('#continue-button').is_hidden()
    assert_menu_fits(page);screenshot(page,'menu-844.png')
    page.wait_for_function('!!window.menuFacts && !!document.querySelector("canvas")')
    # Wait for the real model when checking the short apparition.
    # This advanced menu time, not gameplay. Verify it doesn't move the actor.
    page.wait_for_function("menuFacts().modelReady")
    glimpse=page.evaluate('menuSkipToGlimpse()')
    base=lambda row:{k:row[k] for k in ('started','player','hp','quest','entity','entityPosition')}
    assert base(initial)==base(glimpse),glimpse
    assert glimpse['menu']['position']!=initial['menu']['position'] and glimpse['menu']['apparitionVisible'],glimpse
    print('Menu camera, real model apparition and untouched gameplay',glimpse,flush=True)
    screenshot(page,'menu-glimpse.png')
    page.set_viewport_size({'width':640,'height':360});page.evaluate('window.renderOnce()')
    assert_menu_fits(page);screenshot(page,'menu-640.png')
    click(page,'#menu-settings-button')
    assert page.locator('#control-settings').is_visible() and page.evaluate('menuFacts().settingsInMenu')
    assert page.evaluate("document.querySelector('#invert-look').getBoundingClientRect().bottom<=innerHeight"), "All settings should fit the landscape menu"
    page.locator('#graphics-quality').select_option('low')
    page.locator('#master-volume').evaluate("(e)=>{e.value='65';e.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.locator('#look-sensitivity').evaluate("(e)=>{e.value='1.5';e.dispatchEvent(new Event('input',{bubbles:true}))}")
    assert page.evaluate('menuFacts().quality.quality')=='low' and abs(page.evaluate('menuFacts().volume')-.65)<.001
    screenshot(page,'menu-settings.png')
    click(page,'#main-menu-dialog-close')
    assert page.evaluate('menuFacts().settingsInPause')
    click(page,'#menu-credits-button');assert page.locator('#menu-credits').is_visible();click(page,'#main-menu-dialog-close')
    click(page,'#coop-open-button');assert page.locator('#coop-overlay').is_visible();screenshot(page,'menu-coop.png');click(page,'#coop-close-button')
    click(page,'#menu-audio-button');page.wait_for_function('menuFacts().sound')
    click(page,'#menu-audio-button');page.wait_for_function('!menuFacts().sound')
    page.locator('#solo-difficulty').select_option('story')
    click(page,'#enter-button');page.wait_for_function('menuFacts().started && menuFacts().playing')
    fresh=page.evaluate('menuFacts()');assert fresh['profile']['difficulty']=='story' and fresh['profile']['seed']>0 and fresh['tuning']['batteryDrain']<1
    assert fresh['player']==initial['player'] and fresh['menu']['ended'],fresh
    saved=page.evaluate('menuStoreTestCheckpoint()')
    print('Actual solo launch and checkpoint created',saved,flush=True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('typeof menuFacts==="function" && !document.querySelector("#enter-button").disabled')
    assert page.locator('#continue-button').is_visible()
    assert 'Tábor 04' in page.locator('#checkpoint-details').inner_text()
    assert page.evaluate('menuFacts().quality.quality')=='low' and abs(page.evaluate('menuFacts().volume')-.65)<.001
    page.evaluate('window.renderOnce()');assert_menu_fits(page);screenshot(page,'menu-continue.png')
    click(page,'#enter-button')
    assert page.locator('#menu-new-confirm').is_visible() and not page.evaluate('menuFacts().started')
    click(page,'#cancel-new-game-button')
    assert page.evaluate('menuReadTestCheckpoint()')['savedAt']==saved['savedAt']
    click(page,'#continue-button');page.wait_for_function('menuFacts().started && menuFacts().playing')
    assert page.evaluate('menuFacts().player')==saved['position'],page.evaluate('menuFacts()')
    assert page.evaluate('menuFacts().profile')==saved['profile']
    click(page,'#pause-button');click(page,'#settings-button')
    assert page.locator('#control-settings').is_visible() and page.evaluate('menuFacts().settingsInPause')
    assert page.locator('#look-sensitivity').input_value()=='1.5'
    click(page,'#settings-button');click(page,'#return-menu-button')
    assert page.locator('#menu-return-confirm').is_visible();click(page,'#cancel-return-menu-button')
    assert page.locator('#pause-menu').is_visible()
    # Confirm the real navigation back to the title and deliberate new-game launch.
    click(page,'#return-menu-button');click(page,'#confirm-return-menu-button')
    page.wait_for_function('typeof menuFacts==="function" && !document.querySelector("#enter-button").disabled && !menuFacts().started')
    assert page.locator('#continue-button').is_visible()
    click(page,'#enter-button');assert page.locator('#menu-new-confirm').is_visible()
    click(page,'#confirm-new-game-button')
    page.wait_for_function('menuFacts().started && menuFacts().playing')
    assert page.evaluate('menuFacts().player')==initial['player']
    assert page.evaluate('menuReadTestCheckpoint()')['savedAt']==saved['savedAt']
    assert page.evaluate('menuFacts().profile')['difficulty']=='survival' and page.evaluate('menuFacts().profile')['seed']!=saved['profile']['seed']
    page.evaluate('menuStoreLegacyCheckpoint()')
    # Reload as an actual old checkpoint, not a local UI selection.
    page.reload(wait_until='domcontentloaded');page.wait_for_function('typeof menuFacts==="function" && !document.querySelector("#enter-button").disabled')
    assert 'Survival' in page.locator('#checkpoint-details').inner_text()
    page.locator('#solo-difficulty').select_option('hardcore')
    click(page,'#continue-button');page.wait_for_function('menuFacts().started && menuFacts().playing')
    assert page.evaluate('menuFacts().profile')=={'difficulty':'survival','seed':0}
    print('Checkpoint preserved, profile/seed restored, legacy defaults, shared settings, real return/new game passed',flush=True)
    ctx.close()
    # Desktop layout and reduced-motion behavior in a fresh profile.
    desktop=browser.new_page(viewport={'width':1280,'height':720},reduced_motion='reduce')
    config(desktop);enter(desktop);assert_menu_fits(desktop)
    before=desktop.evaluate('menuFacts()')
    desktop.evaluate('window.renderOnce()')
    after=desktop.evaluate('menuFacts()')
    assert before['menu']['frames']==after['menu']['frames'] and after['menu']['reducedMotion'],after
    screenshot(desktop,'menu-desktop.png')
    assert not errors,errors
    print('Desktop reduced motion, mobile layouts and zero page errors',flush=True)
    browser.close()
