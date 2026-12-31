"""Browser fixtures for real optional room interactions, reflection and rain.
Run from project root, pointing at local three@0.182 and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import sys,base64,json
three,chrome=map(Path,sys.argv[1:3])
three=three.resolve(); root=Path.cwd()
target=Path(sys.argv[3]) if len(sys.argv)>3 else None
if target:target.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(has_touch=True,viewport={'width':640,'height':360})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    def serve(route):
        u=route.request.url
        if u.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'): folder,rel=three,u.split('0.182.0/')[1]
        elif u.startswith('http://localhost/'):folder,rel=root,urlparse(u).path.lstrip('/') or 'index.html'
        else:return route.abort()
        path=(folder/rel).resolve()
        if not path.is_relative_to(folder) or not path.is_file():return route.abort()
        if path==root/'src/main.js':return route.fulfill(content_type='application/javascript',body=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(root/'tools/check-interior-atmosphere-browser.js').read_text())
        route.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve)
    page.goto('http://localhost/?debug=entity',timeout=120000)
    page.wait_for_function('typeof window.atmosphereProof==="function"',timeout=120000)
    page.locator('#enter-button').tap()
    before=page.evaluate('atmosphereProgress()')
    vals=[]
    for id in ['hut1200','hut187','fishers-camp','village-0','hut201','village-1','village-2']:
        result=page.evaluate('atmosphereProof',id)
        print(id,result,flush=True)
        assert not result['blocked'],result
        assert result['selected']=='ambient-inspect-'+id,result
        assert result['p']['rain']==1 and result['p']['coveredDrops']>0
        assert result['audio']['roofTarget']>0
        page.locator('#interaction-button').tap()
        if id in ['hut1200','hut187']:
            activated=page.evaluate('atmosphereProgress()')
            assert not activated['overlay'],activated
            active=page.evaluate('atmosphereProof',id)
            assert id in active['p']['devices'],active
            page.locator('#interaction-button').tap()
        opened=page.evaluate('atmosphereProgress()')
        assert opened['overlay'] and opened['kind']=='ambient-inspect-'+id,opened
        page.locator('#journal-close-button').tap()
        after=page.evaluate('atmosphereProgress()')
        assert not after['overlay'] and after['notebookCollected']==before['notebookCollected'] and after['evidence']==before['evidence'] and after['quest']==before['quest'],after
        vals.append(result['audio'])
    assert len({p['profile'] for p in vals})==7
    proof=page.evaluate('atmosphereDamage()');assert 'hut1200' not in proof['before']['damaged'] and 'hut1200' in proof['after']['damaged'],proof
    rain=page.evaluate('atmosphereRain()');assert rain['state']['rainVisible'] and rain['audio']['roofTarget']==0 and rain['audio']['airTarget']>0,rain
    for id in ['village-0','hut1200','hut187']:
        r=page.evaluate('atmosphereRender',id)
        data=r.pop('image')
        if target:(target/(id+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
        print('RENDER',id,r,flush=True)
        assert r['triangles']<80000 and r['calls']<180,r
    print('RAIN',rain,'DAMAGE',proof,flush=True)
    assert not errors,errors
    browser.close()
