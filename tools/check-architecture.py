"""Test actual Three.js scene against the previous checkout, capture candidate photos."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import sys,json,base64
three,chrome,baseline,target=map(Path,sys.argv[1:5]);three=three.resolve();baseline=baseline.resolve();target.mkdir(parents=True,exist_ok=True)
candidate=Path.cwd()
inject=(candidate/'tools/check-navigation-browser.js').read_text()+'\n'+(candidate/'tools/check-architecture-browser.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox'])
    results=[]
    for root,capture in [(baseline,False),(candidate,True)]:
        page=browser.new_page(has_touch=True,viewport={'width':960,'height':540})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def serve(route):
            url=route.request.url
            if url.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'):
                folder,rel=three,url.split('0.182.0/')[1]
            elif url.startswith('http://localhost/'):
                folder,rel=root,urlparse(url).path.lstrip('/') or 'predator-test.html'
            else:return route.abort()
            path=(folder/rel).resolve()
            if not path.is_relative_to(folder) or not path.is_file():return route.abort()
            if path==root/'src/main.js':
                return route.fulfill(content_type='application/javascript',body=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(').replace('renderer.render(scene, camera);','if(window.architecturePhotoMode){scene.fog.density=.016;flashlight.intensity=Math.min(flashlight.intensity,38);}renderer.render(scene, camera);')+'\n'+inject)
            route.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
        page.route('**/*',serve)
        page.goto('http://localhost/predator-test.html?debug=entity',timeout=120000)
        page.wait_for_function('typeof window.architectureAudit==="function"',timeout=120000)
        print('loaded',root,flush=True)
        result=page.evaluate('architectureAudit',capture)
        for view in result['views']:
            img=view.pop('image')
            if img:(target/(view['id']+'-'+view['view']+'.jpg')).write_bytes(base64.b64decode(img.split(',')[1]))
        assert not errors,errors
        print('views',root,len(result['views']),flush=True)
        results.append(result)
        page.close()
    browser.close()
base,new=results
(target/'report.json').write_text(json.dumps({'base':base,'new':new},indent=2))
assert base['collision']==new['collision'],'collider list changed'
assert base['closed']==new['closed'],'closed occupancy changed'
assert base['opened']==new['opened'],'open occupancy changed'
assert base['paths']==new['paths'],'navigation changed'
print('Collider records, closed/open 0.5m grids, entity routes match baseline; navigation:',new['paths'])
for a,b in zip(base['views'],new['views']):print(b['id'],b['view'],'calls',a['calls'],b['calls'],'tris',a['triangles'],b['triangles'])
