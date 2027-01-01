"""Cross-version checkpoint migration against actual old and new game code.
Usage: python tools/check-upgrade-save.py THREE_DIR CHROMIUM BASE_CHECKOUT
Only synthetic IndexedDB in a fresh test browser; never touches player devices.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys,math
from playwright.sync_api import sync_playwright
candidate=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];baseline=Path(sys.argv[3]).resolve()
script=(candidate/'tools/check-touch-save-browser.js').read_text()+'''\nwindow.upgradeSaveNow=()=>saveSystem.save({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});'''
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    current_root=baseline;page=browser.new_page(has_touch=True,viewport={'width':640,'height':360},device_scale_factor=2);page.set_default_timeout(120000)
    errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    def serve(route):
        url=route.request.url
        if url.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'):
            root,rel=three,url.split('0.182.0/')[1]
        elif url.startswith('http://localhost/'):
            root,rel=current_root,urlparse(url).path.lstrip('/') or 'index.html'
        else:return route.abort()
        f=(root/rel).resolve()
        if not f.is_file() or not f.is_relative_to(root):return route.abort()
        if f==current_root/'src/main.js':
            return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+script,headers={'Cache-Control':'no-store'})
        route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
    page.route('**/*',serve)
    page.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('typeof window.auditCamp==="function" && !document.querySelector("#enter-button").disabled',timeout=120000)
    page.locator('#enter-button').tap()
    page.wait_for_function('document.fullscreenElement?.id==="game"')
    assert page.evaluate('auditCamp()')=='field-notebook'
    page.locator('#interaction-button').tap()
    page.locator('#journal-close-button').tap()
    page.evaluate('auditSavePoll()')
    page.wait_for_function("auditSaved().then(s=>s?.evidence.includes('field-notebook'))")
    old=page.evaluate('auditSaved()')
    before=page.evaluate('auditFacts()')
    print('Old real checkpoint',old,flush=True)
    current_root=candidate
    page.goto('http://localhost/?upgrade-test=1',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.querySelector('#continue-button').hidden")
    page.locator('#continue-button').tap()
    page.wait_for_function("auditFacts().evidence.includes('field-notebook')")
    restored=page.evaluate('auditFacts()')
    assert math.dist(old['pos'],restored['pos'])<.1,(old,restored)
    assert before['hp']==restored['hp'] and before['torch']==restored['torch']
    assert old['evidence']==restored['evidence']
    # Update under the new version, then reload again to verify forward persistence.
    page.evaluate('upgradeSaveNow()')
    page.wait_for_function('auditSaved().then(s=>s?.evidence.includes("field-notebook"))')
    page.reload(wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.querySelector('#continue-button').hidden")
    page.locator('#continue-button').tap()
    page.wait_for_function("auditFacts().evidence.includes('field-notebook')")
    print('Migration + new-version reload',page.evaluate('auditFacts()'),flush=True)
    assert not errors,errors
    browser.close()
