"""Normal-clock actual game: viewmodel visibility, projection, pause and 1 draw call.
Usage: python tools/check-first-person-kit.py THREE CHROMIUM [SCREENSHOT]
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
 p.set_default_timeout(120000);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def serve(r):
    u=urlparse(r.request.url)
    if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
    elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
    else:return r.abort()
    f=(root/rel).resolve()
    if not f.is_file() or not f.is_relative_to(root):return r.abort()
    if f==repo/'src/main.js':
        return r.fulfill(content_type='application/javascript',body=f.read_text()+'''\nwindow.kitFacts=()=>{scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(firstPersonKit.group,true);const c=new THREE.Vector3();box.getCenter(c);c.project(camera);return {visible:firstPersonKit.group.visible,triangles:firstPersonKit.triangles,children:firstPersonKit.group.children.length,screen:c.toArray(),flashlightOn,cameraOrder:camera.rotation.order};};''')
    return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/')
 p.wait_for_function('typeof kitFacts==="function"&&!document.querySelector("#enter-button").disabled')
 assert p.evaluate('kitFacts().visible')==False
 p.locator('#enter-button').tap();p.wait_for_function('kitFacts().visible')
 f=p.evaluate('kitFacts()');print('active',f,flush=True)
 assert f['children']==1 and f['triangles']<2500 and .1<f['screen'][0]<1 and -1<f['screen'][1]<-.1 and f['cameraOrder']=='YXZ',f
 if len(sys.argv)>3:
    p.wait_for_function('!document.querySelector("#menu-transition").classList.contains("is-entering")');p.screenshot(path=sys.argv[3])
 p.locator('#flashlight-button').tap();p.wait_for_function('!kitFacts().flashlightOn')
 p.wait_for_function('(position)=>kitFacts().screen[1]<position-.05',arg=f['screen'][1]);f2=p.evaluate('kitFacts()');assert f2['screen'][1]<f['screen'][1],(f,f2)
 p.locator('#pause-button').tap();p.wait_for_function('!kitFacts().visible')
 p.locator('#resume-button').tap();p.wait_for_function('kitFacts().visible')
 assert not errors,errors
 print('Gameplay torch model, toggle and explicit pause/resume passed',flush=True)
 b.close()
