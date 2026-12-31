"""Real mobile Web Audio and UI accessibility regression. Run from repository root.
python tools/check-sound-captions.py THREE CHROMIUM
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
helper='''window.captionFacts=()=>({active:audioEngine.active,muted:audioEngine.muted,cues:audioEngine.soundStats.cues,threat:audioEngine.soundStats.threat,context:audioEngine.context?.state,enabled:soundCaptionHud.canCaption()});
window.captionProbe=(kind)=>{const a=audioEngine,pan=a.entityPan,blocked=a.entityOccluded;a.entityPan=.8;a.entityOccluded=false;
  if(kind==='right')a.playEntityGrowl(.8,5);else if(kind==='door')a.playSpatialCue('door',4,0,0,-1,false,24);
  else if(kind==='blocked'){a.entityOccluded=true;a.playEntityAttackTell(5);}
  else if(kind==='far'){a.entityOccluded=true;a.playEntityGrowl(.2,23);}
  else if(kind==='self')a.playFootstep('forest');else if(kind==='radio')a.playInspectDevice('radio',-.8);
  a.entityPan=pan;a.entityOccluded=blocked;return captionFacts();};'''
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    context=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':640,'height':360},device_scale_factor=1)
    page=context.new_page();page.set_default_timeout(120000);errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR:',e,flush=True)))
    def serve(route):
        u=urlparse(route.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
        else:return route.abort()
        f=(root/rel).resolve()
        if not f.is_file() or not f.is_relative_to(root):return route.abort()
        # Real Web Audio and actual game entry/UI, manually frame only to avoid
        # software WebGL frames dominating timing in this deterministic sound test.
        if f==repo/'src/main.js':return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,headers={'Cache-Control':'no-store'})
        return route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
    page.route('**/*',serve)
    def enter():
        page.goto('http://localhost/?debug=entity',wait_until='domcontentloaded');page.wait_for_function('typeof captionFacts==="function" && !document.querySelector("#enter-button").disabled')
    def settings(language=None,enable=True,in_game=False):
        page.locator('#settings-button' if in_game else '#menu-settings-button').tap();page.locator('#interface-language').select_option(language or 'sk')
        panel=page.locator('details.control-options').filter(has=page.locator('#accessibility-sound-captions'))
        if panel.get_attribute('open') is None:panel.locator('summary').tap()
        page.locator('#accessibility-sound-captions').set_checked(enable)
        assert page.locator('#accessibility-sound-captions').is_checked()==enable
        if not in_game:page.locator('#main-menu-dialog-close').tap()
    def play():
        page.locator('#enter-button').tap();page.wait_for_function('captionFacts().active && captionFacts().context==="running" && document.body.classList.contains("is-playing")')
    hud=page.locator('#sound-captions');enter();print('Entry loaded',flush=True);assert not page.locator('#accessibility-sound-captions').is_checked();play()
    print('Initial game entered',flush=True);page.evaluate('captionProbe("door")');assert not hud.is_visible()
    # Opt-in and language are persistent across fresh page navigation.
    page.locator('#pause-button').tap();settings('en',in_game=True);enter();assert page.locator('#accessibility-sound-captions').is_checked();assert page.locator('label[for="accessibility-sound-captions"]').inner_text().strip()=='SOUND CAPTIONS'
    play();assert page.evaluate('captionFacts().enabled');print('Preference and locale survive reload',flush=True)
    page.evaluate('captionProbe("far")');page.evaluate('captionProbe("self")');assert not hud.is_visible()
    page.evaluate('captionProbe("right")');assert 'Growl · right' in hud.inner_text(),hud.inner_text()
    page.evaluate('captionProbe("blocked")');assert 'Muffled roar' in hud.inner_text() and 'Muffled roar ·' not in hud.inner_text(),hud.inner_text()
    # CDP cannot resize a native fullscreen window; exit fullscreen before changing viewport.
    page.evaluate('async()=>{if(document.fullscreenElement)await document.exitFullscreen();}')
    if page.locator('#resume-button').is_visible():page.locator('#resume-button').tap()
    page.wait_for_function('captionFacts().enabled')
    for size in [(640,360),(844,390),(1024,600)]:
        page.set_viewport_size(dict(width=size[0],height=size[1]));page.evaluate('captionProbe("blocked")')
        assert hud.is_visible();r=hud.bounding_box();assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=size[0]+1 and r['y']+r['height']<=size[1]+1,r
        assert page.evaluate('getComputedStyle(document.getElementById("sound-captions")).pointerEvents')=='none'
        for control in ('#joystick','.mobile-actions'):
            c=page.locator(control).bounding_box();assert c is not None
            assert min(r['x']+r['width'],c['x']+c['width'])-max(r['x'],c['x'])<=1 or min(r['y']+r['height'],c['y']+c['height'])-max(r['y'],c['y'])<=1,(size,control,r,c)
    page.wait_for_function('document.getElementById("sound-captions").hidden');print('Directional/muffled/range/layout proven',flush=True)
    # User's global audio mute: the actual audio cue path displays the same
    # would-be audible caption but must not play another audio sample.
    page.locator('#audio-toggle').tap();assert page.evaluate('captionFacts().muted')
    before=page.evaluate('captionFacts()');page.evaluate('captionProbe("door")');after=page.evaluate('captionFacts()');assert after['cues']==before['cues'] and 'Door · right' in hud.inner_text(),(before,after,hud.inner_text())
    page.evaluate('captionProbe("radio")');assert 'Radio · left' in hud.inner_text()
    page.locator('#pause-button').tap();assert not hud.is_visible()
    page.locator('#settings-button').tap();page.locator('#interface-language').select_option('sk')
    assert 'TITULKY ZVUKOV' in page.locator('label[for="accessibility-sound-captions"]').text_content(),page.locator('label[for="accessibility-sound-captions"]').text_content()
    page.locator('#resume-button').tap();page.wait_for_function('captionFacts().active && document.body.classList.contains("is-playing")')
    page.evaluate('captionProbe("right")');assert 'Vrčanie · vpravo' in hud.inner_text()
    page.get_by_role('button',name='DEBUG',exact=True).tap();page.get_by_role('button',name='Titulky: blízke kroky vľavo',exact=True).tap();assert 'Ťažké kroky · vľavo' in hud.inner_text(),hud.inner_text()
    page.get_by_role('button',name='DEBUG ×',exact=True).tap()
    assert not errors,errors
    print('Sound captions: actual Web Audio cue emissions, SK/EN, mute parity, cutoff/no self steps, opt-in and reload, priority, pause and 3 landscape viewports.',flush=True)
    browser.close()
