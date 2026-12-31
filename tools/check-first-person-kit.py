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
        return r.fulfill(content_type='application/javascript',body=f.read_text()+'''\nwindow.kitFacts=()=>{scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(firstPersonKit.group,true);const c=new THREE.Vector3();box.getCenter(c);c.project(camera);const tip=new THREE.Vector3(0,.036,-.18).applyMatrix4(firstPersonKit.group.matrixWorld).project(camera);const glove=new THREE.Vector3(.038,.023,.042).applyMatrix4(firstPersonKit.group.matrixWorld).project(camera);return {visible:firstPersonKit.group.visible,triangles:firstPersonKit.triangles,children:firstPersonKit.group.children.length,screen:c.toArray(),tip:tip.toArray(),glove:glove.toArray(),flashlightOn,cameraOrder:camera.rotation.order,localY:firstPersonKit.group.position.y,usingItem:consumableSystem.isActive(),health:healthSystem.getSnapshot().current,medkits:inventory.getCount("first-aid-kit")};};window.kitMotion=()=>{const kit=firstPersonKit,g=kit.group,read=()=>[g.position.y,g.rotation.z];const results=[];for(const reducedMotion of [true,false]){kit.update(.08,{active:true,speed:5,reducedMotion,aspect:camera.aspect});const a=read();kit.update(.08,{active:true,speed:5,reducedMotion,aspect:camera.aspect});results.push([a,read()]);}return results;};window.kitSeedTreatment=()=>{healthSystem.restore({current:50,max:100});inventory.restore({slots:[{itemId:"first-aid-kit",quantity:2}]});};window.kitFinishTreatment=()=>consumableSystem.update(consumableSystem.getSnapshot().remaining);''')
    return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/')
 p.wait_for_function('typeof kitFacts==="function"&&!document.querySelector("#enter-button").disabled')
 assert p.evaluate('kitFacts().visible')==False
 p.locator('#enter-button').tap();p.wait_for_function('kitFacts().visible')
 f=p.evaluate('kitFacts()');print('active',f,flush=True)
 assert f['children']==1 and f['triangles']<3400 and .1<f['screen'][0]<1 and -1<f['screen'][1]<-.1 and f['cameraOrder']=='YXZ',f
 assert .05 < f['tip'][0] < .65 and -.85 < f['tip'][1] < -.25 and .1 < f['glove'][0] < .65 and -.95 < f['glove'][1] < -.25,f
 motion=p.evaluate('kitMotion()');assert motion[0][0]==motion[0][1] and motion[1][0]!=motion[1][1],motion
 if len(sys.argv)>3:
    p.wait_for_function('!document.querySelector("#menu-transition").classList.contains("is-entering")');p.screenshot(path=sys.argv[3])
 p.locator('#flashlight-button').tap();p.wait_for_function('!kitFacts().flashlightOn')
 p.wait_for_function('(position)=>kitFacts().screen[1]<position-.05',arg=f['screen'][1]);f2=p.evaluate('kitFacts()');assert f2['screen'][1]<f['screen'][1],(f,f2)
 p.locator('#flashlight-button').tap();p.wait_for_function('kitFacts().flashlightOn && Math.abs(kitFacts().localY+.213)<.009')
 # The real user-facing inventory starts and cancels existing treatment.
 p.evaluate('kitSeedTreatment()')
 def begin_treatment():
    p.locator('#inventory-button').tap()
    p.locator('.inventory-slot').filter(has_text='LEKÁRNIČKA').tap()
    p.locator('#inventory-use-button').tap()
    p.wait_for_function('kitFacts().usingItem && kitFacts().visible && kitFacts().localY<-.235')
    facts=p.evaluate('kitFacts()');assert facts['medkits']==2 and facts['health']==50,facts
 p.locator('#pause-button').tap();begin_treatment()
 p.locator('#pause-button').tap();p.wait_for_function('!kitFacts().usingItem && !kitFacts().visible')
 ended=p.evaluate('kitFacts()');assert ended['medkits']==2 and ended['health']==50,ended
 begin_treatment()
 # Advance only the existing consumable timer after a real UI-started use and
 # observed live motion; SwiftShader is not a physical 3-second timing meter.
 p.evaluate('kitFinishTreatment()')
 p.wait_for_function('!kitFacts().usingItem && Math.abs(kitFacts().localY+.213)<.009')
 ended=p.evaluate('kitFacts()');assert ended['medkits']==1 and ended['health']==95,ended
 print('Existing timed treatment grip dip, pause cancellation and successful use/return passed',flush=True)
 p.locator('#pause-button').tap();p.wait_for_function('!kitFacts().visible')
 p.locator('#resume-button').tap();p.wait_for_function('kitFacts().visible')
 assert not errors,errors
 print('Gameplay torch model, lowering/ready, reduced-motion and explicit pause/resume passed',flush=True)
 b.close()
