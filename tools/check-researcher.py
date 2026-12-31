"""Render original researcher rig through production loader and verify all poses.
Usage: python tools/check-researcher.py THREE CHROMIUM [SCREENSHOT_DIR]
"""
import sys,json
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve(); chrome=sys.argv[2]
shots=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
html='''<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.182.0/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';
import {loadResearcherModel} from '/src/player/researcher-model.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(640,450);document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x151e20);
scene.add(new THREE.HemisphereLight(0xdfe9d6,0x293025,2.1));const sun=new THREE.DirectionalLight(0xffdfbb,2.2);sun.position.set(3,5,-4);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshStandardMaterial({color:0x243127}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const camera=new THREE.PerspectiveCamera(42,640/450,.1,20);camera.position.set(2.2,1.52,-3.3);camera.lookAt(0,.92,0);
const model=await loadResearcherModel();scene.add(model.holder);
window.facts=()=>{model.holder.updateMatrixWorld(true);renderer.render(scene,camera);const box=new THREE.Box3().setFromObject(model.root,true);
return {clip:model.controller.activeName,min:box.min.toArray(),max:box.max.toArray(),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,bones:model.root.getObjectByName('Head')?.getWorldPosition(new THREE.Vector3()).toArray()};};
window.preview=(state,hp,slot,frames=18)=>{for(let i=0;i<frames;i++)model.update(state,hp,slot,1/30);return window.facts();};
window.ready=true;
</script>'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':640,'height':450});p.set_default_timeout(120000);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def serve(r):
    u=urlparse(r.request.url)
    if u.hostname=='localhost' and u.path=='/':return r.fulfill(content_type='text/html',body=html)
    if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
    elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/')
    else:return r.abort()
    f=(root/rel).resolve()
    if not f.is_file() or not f.is_relative_to(root):return r.abort()
    return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/')
 p.wait_for_function('window.ready')
 checks=[
 ('Idle',{'grounded':True},100),
 ('Walk',{'grounded':True,'moving':True,'velocity':[3.65,0,0]},100),
 ('Run',{'grounded':True,'moving':True,'sprinting':True,'velocity':[6.1,0,0]},100),
 ('CrouchIdle',{'grounded':True,'crouching':True},100),
 ('CrouchWalk',{'grounded':True,'moving':True,'crouching':True,'velocity':[1.65,0,0]},100),
 ('Airborne',{'grounded':False,'moving':True},100),
 ('Interact',{'grounded':True,'interacting':True},100),
 ('Revive',{'grounded':True,'reviving':True},100),
 ('Downed',{'grounded':True},0),
 ('Idle',{'grounded':True},100)
 ]
 for idx,(name,state,hp) in enumerate(checks):
    frames=36 if name=='Downed' else 24
    f=p.evaluate('([s,h,n])=>preview(s,h,"player-2",n)',[state,hp,frames])
    print(name,json.dumps(f),flush=True)
    assert f['clip']==name and f['triangles']<10000 and f['calls']<=12 and f['bones']
    assert f['min'][1]>-.035, f
    if name.startswith('Crouch'):assert 1.0<f['max'][1]<1.25, f
    if name=='Downed':assert f['max'][1]<.82 and abs((f['min'][2]+f['max'][2])/2)<.3, f
    if name=='Idle':assert abs((f['min'][2]+f['max'][2])/2)<.28, f
    if shots:p.screenshot(path=str(shots/f'{idx:02d}-{name}.png'))
 assert not errors,errors
 b.close()
