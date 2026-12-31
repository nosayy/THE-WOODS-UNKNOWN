"""Verify automatic resolution via the actual mobile Three.js renderer, no network."""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(has_touch=True,viewport={'width':640,'height':360},device_scale_factor=3)
    errors=[];page.on('pageerror',lambda error: errors.append(str(error)))
    def serve(route):
        url=route.request.url
        if url.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'):
            root,rel=three,url.split('0.182.0/')[1]
        elif url.startswith('http://localhost/'):
            root,rel=repo,urlparse(url).path.lstrip('/') or 'index.html'
        else:return route.abort()
        f=(root/rel).resolve()
        if not f.is_file() or not f.is_relative_to(root):return route.abort()
        if f==repo/'src/main.js':
            return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(repo/'tools/check-adaptive-browser.js').read_text())
        route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve);page.goto('http://localhost/?debug=perf')
    page.wait_for_function('typeof window.checkAdaptiveResolution === "function"')
    assert page.locator('#performance-overlay').count()==1
    assert page.locator('#performance-overlay').evaluate('(e)=>getComputedStyle(e).pointerEvents')=='none'
    result=page.evaluate('window.checkAdaptiveResolution()')
    print(result,flush=True)
    assert result['baseline']==result['recovered']==1.4
    assert result['slower']==1.19 and result['initialWidth']>result['lowerWidth']
    assert result['manual']==result['manualAfter']==1.6
    assert result['countsNested'], result
    assert not errors,errors
    browser.close()
