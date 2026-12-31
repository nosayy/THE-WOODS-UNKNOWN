"""Normal-clock mobile browser tests: module failure, real WebGL context loss/restore.
Usage: python tools/check-runtime-recovery.py THREE CHROMIUM
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys
repo=Path.cwd()
three=Path(sys.argv[1]).resolve()
chrome=sys.argv[2]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=[
        '--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'
    ])
    def configure(page, missing=False):
        page.set_default_timeout(120_000)
        def serve(route):
            u=urlparse(route.request.url)
            if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:
                root,rel=three,u.path.split('0.182.0/')[1]
                if missing:return route.abort('failed')
            elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
            else:return route.abort()
            f=(root/rel).resolve()
            if not f.is_file() or not f.is_relative_to(root):return route.abort()
            return route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
        page.route('**/*',serve)

    context=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
    en='--english' in sys.argv
    if en:context.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    failed=context.new_page()
    configure(failed,missing=True)
    failed.goto('http://localhost/',wait_until='domcontentloaded')
    failed.locator('#error-message').wait_for(state='visible')
    assert failed.locator('#recovery-retry').is_visible()
    assert ('FAILED TO LOAD' if en else 'NAČÍTAŤ') in failed.locator('#recovery-title').inner_text()
    assert failed.locator('#enter-button').is_disabled()
    print('Blocked dependency produces recoverable retry, no stuck boot',flush=True)
    failed.close()

    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda error:(errors.append(error.stack),print('PAGE ERROR STACK',error.stack,flush=True)))
    # Capture actual native audio contexts without changing the autoplay policy.
    page.add_init_script('''window.nullShaderDuringLoss=0;
    const nativeShaderSource=WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource=function(shader,...args){
      if(shader===null&&this.isContextLost())window.nullShaderDuringLoss++;
      return nativeShaderSource.call(this,shader,...args);
    };
    window.audioContexts=[];for(const k of ['AudioContext','webkitAudioContext']) {
      const C=window[k];if(C)window[k]=class extends C{constructor(...a){super(...a);window.audioContexts.push(this);}};
    }''')
    configure(page)
    page.goto('http://localhost/',wait_until='domcontentloaded')
    page.wait_for_function('!document.querySelector("#enter-button").disabled')
    assert page.locator('#error-message').is_hidden()
    assert page.evaluate('audioContexts.every(c=>c.state!=="running")')
    page.locator('#menu-audio-button').tap()
    page.wait_for_function('audioContexts.some(c=>c.state==="running")')
    assert page.evaluate('''() => {
        const c=document.querySelector('canvas'), gl=c.getContext('webgl2');
        window.testLose=gl.getExtension('WEBGL_lose_context');
        if(!window.testLose)return false;
        window.testLose.loseContext();return true;
    }'''),'WEBGL_lose_context is required for this real context-loss test'
    page.locator('#error-message').wait_for(state='visible')
    page.wait_for_function('document.querySelector("#recovery-title").textContent.includes('+repr('INTERRUPTED' if en else 'PRERUŠENÁ')+')')
    page.wait_for_function('audioContexts.every(c=>c.state!=="running")')
    page.evaluate('window.testLose.restoreContext()')
    page.locator('#recovery-acknowledge').wait_for(state='visible')
    assert page.locator('#error-message').is_visible()
    page.locator('#recovery-acknowledge').tap()
    page.locator('#error-message').wait_for(state='hidden')
    assert page.locator('#menu-audio-button').get_attribute('aria-pressed')=='false'
    assert page.evaluate('audioContexts.every(c=>c.state!=="running")')
    page.locator('#enter-button').tap()
    page.locator('#pause-button').wait_for(state='visible')
    page.evaluate('window.testLose=document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context");window.testLose.loseContext()')
    page.locator('#error-message').wait_for(state='visible')
    page.evaluate('window.testLose.restoreContext()')
    page.locator('#recovery-acknowledge').wait_for(state='visible')
    page.locator('#recovery-acknowledge').tap()
    page.locator('#error-message').wait_for(state='hidden')
    assert page.locator('#pause-menu').is_visible()
    assert not page.locator('#mobile-controls').evaluate('(e)=>e.classList.contains("is-visible")')
    page.locator('#resume-button').tap()
    assert page.locator('#pause-menu').is_hidden()
    assert not errors,errors
    print('Native autoplay, real menu/game context loss, explicit recovery + pause/resume passed; null shader handles observed while native context lost:',page.evaluate('window.nullShaderDuringLoss'),flush=True)
    browser.close()
