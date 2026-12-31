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
const camera=new THREE.PerspectiveCamera(42,640/450,.1,80);camera.position.set(2.2,1.52,-3.3);camera.lookAt(0,.92,0);
const model=await loadResearcherModel();scene.add(model.holder);
window.facts=()=>{model.holder.updateMatrixWorld(true);renderer.render(scene,camera);const box=new THREE.Box3().setFromObject(model.root,true);
return {clip:model.controller.activeName,min:box.min.toArray(),max:box.max.toArray(),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,bones:model.root.getObjectByName('Head')?.getWorldPosition(new THREE.Vector3()).toArray()};};
window.preview=(state,hp,slot,frames=18)=>{for(let i=0;i<frames;i++)model.update(state,hp,slot,1/30);return window.facts();};
window.lodFrame=(distance,select=true,options={})=>{
 // Exact distance from the detail anchor, real perspective projection.
 camera.position.set(0,.9,-distance);camera.lookAt(0,.9,0);
 if(select)model.updateRenderDetail(camera,options);
 const facts=window.facts();
 const light=model.spot.getWorldPosition(new THREE.Vector3());
 const target=model.spot.target.getWorldPosition(new THREE.Vector3());
 return {...facts,detail:model.renderDetail,spot:model.spot.intensity,light:light.toArray(),target:target.toArray()};
};
window.prepareTorch=()=>window.preview({grounded:true,moving:false,rotation:[0,.3],flashlightOn:true},100,'player-2',30);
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
 p.evaluate('prepareTorch()')
 def frame(name,d,select=True,options={}):
    f=p.evaluate('([d,s,o])=>lodFrame(d,s,o)',[d,select,options])
    print(name,json.dumps(f),flush=True)
    if shots:p.screenshot(path=str(shots/f'{name}.png'))
    return f
 near=frame('12-full',12)
 assert near['detail']=='full' and near['triangles']==9790,near
 mid=frame('18-full',18)
 assert mid['detail']=='full' and mid['triangles']==9790,mid
 before=frame('24-before-full',24,False)
 after=frame('24-after-far',24)
 assert before['detail']=='full' and after['detail']=='far', (before,after)
 assert after['triangles']==3578 and after['calls']==before['calls'],after
 assert before['spot']==after['spot']>0 and before['light']==after['light'] and before['target']==after['target'],(before,after)
 assert before['clip']==after['clip']=='Idle'
 hysteresis=frame('20-hysteresis-far',20)
 assert hysteresis['detail']=='far'
 restored=frame('18-restored-full',18)
 assert restored['detail']=='full' and restored['triangles']==near['triangles']
 rain=frame('20-rain-far',20,True,{'limitedVisibility':True})
 assert rain['detail']=='far' and rain['triangles']==3578
 low=frame('16-low-full',16,True,{'low':True})
 assert low['detail']=='full'
 assert not errors,errors
 b.close()
