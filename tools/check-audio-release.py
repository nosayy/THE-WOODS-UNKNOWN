"""Mobile browser/audio-category and narrative replay checks, using actual input."""
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve();project=Path.cwd();errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2],args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox'])
    page=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
    page.set_default_timeout(120000)
    en="--english" in sys.argv
    if en:page.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    def pageerror(e):
        errors.append(str(e));print('Page error:',e,flush=True)
    page.on('pageerror',pageerror)
    def serve(route):
        url=route.request.url
        if url.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'):
            folder,relative=root,url.split('0.182.0/')[1]
        elif url.startswith('http://localhost/'):
            folder,relative=project,urlparse(url).path.lstrip('/') or 'index.html'
        else:return route.abort()
        path=(folder/relative).resolve()
        if not path.is_relative_to(folder) or not path.is_file():return route.abort()
        if path==project/'src/main.js':
            code=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')
            return route.fulfill(content_type='application/javascript',body=code+'\n'+(project/'tools/check-audio-release-browser.js').read_text())
        return route.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve)
    page.goto('http://localhost/')
    page.wait_for_function('typeof window.audioReleaseFacts === "function" && !document.querySelector("#enter-button").disabled')
    print('Menu loaded.',flush=True)
    # Deliberately use the real browser autoplay policy, fresh profile and tap.
    assert page.evaluate('audioReleaseFacts()')['state']=='not-created'
    page.locator('#menu-settings-button').tap()
    assert page.locator('.audio-mix-controls summary').inner_text()==('AUDIO MIX' if en else 'MIX ZVUKU')
    page.locator('.audio-mix-controls summary').tap()
    print('Audio details opened.',flush=True)
    for key,value in [('ambience',30),('effects',75),('voice',60)]:
        page.locator('#audio-'+key+'-volume').evaluate('(input,value)=>{input.value=String(value);input.dispatchEvent(new Event("input",{bubbles:true}));}',value)
    assert page.evaluate('audioReleaseFacts()')['levels']=={'ambience':.3,'effects':.75,'voice':.6}
    print('Audio preferences updated.',flush=True)
    page.reload();page.wait_for_function('typeof window.audioReleaseFacts === "function" && !document.querySelector("#enter-button").disabled')
    assert page.evaluate('audioReleaseFacts()')['levels']=={'ambience':.3,'effects':.75,'voice':.6}
    print('Audio preferences restored.',flush=True)
    page.locator('#enter-button').tap()
    page.wait_for_function('audioReleaseFacts().active && audioReleaseFacts().state==="running"')
    print('Gameplay audio running.',flush=True)
    assert page.evaluate('audioPlaceAtRecording()')=='field-recording-01'
    page.locator('#interaction-button').tap()
    page.wait_for_function('audioReleaseFacts().narration?.id==="field-recording-01" && audioReleaseFacts().narration.playing')
    assert page.locator('#journal-narration').is_visible()
    if en:
        assert page.locator('#journal-narration .narration-transcript').evaluate('(e)=>e.open')
        assert 'Check, can anyone hear me?' in page.locator('#journal-narration .narration-transcript').inner_text()
        assert 'READ ENGLISH TRANSCRIPT' in page.locator('#journal-narration .narration-transcript').inner_text()
    print('Field journal narration playing.',flush=True)
    page.locator('#journal-close-button').tap()
    assert page.evaluate('audioReleaseFacts()')['narration'] is None
    page.locator('#pause-button').tap();page.wait_for_function('audioReleaseFacts().state==="suspended"')
    print('Paused after closing journal.',flush=True)
    page.locator('#evidence-archive-button').tap()
    page.locator('#evidence-archive-list [data-narration-play="field-recording-01"]').tap()
    page.wait_for_function('audioReleaseFacts().narration?.playing && audioReleaseFacts().preview && !audioReleaseFacts().active')
    print('Archive narration playing.',flush=True)
    page.locator('#evidence-archive-close').tap();page.wait_for_function('audioReleaseFacts().state==="suspended" && !audioReleaseFacts().narration')
    page.locator('#resume-button').tap();page.wait_for_function('audioReleaseFacts().active && audioReleaseFacts().state==="running" && !audioReleaseFacts().preview')
    print('Mobile audio settings persisted and field/paused archive playback cancelled/resumed correctly.',flush=True)
    print(page.evaluate('window.checkReleaseMix()'),flush=True)
    assert not errors,errors
    browser.close()
