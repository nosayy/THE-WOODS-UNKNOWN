"""Actual in-game viewmodel and neutral close studio angle, same runtime mesh/material.
Run: python tools/check-viewmodel-art.py REPO THREE CHROMIUM OUTPUT
"""
from pathlib import Path
from urllib.parse import urlparse
import json,sys,base64
from playwright.sync_api import sync_playwright
repo=Path(sys.argv[1]).resolve();three=Path(sys.argv[2]).resolve();chrome=Path(sys.argv[3]).resolve()
out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.kitArtFacts=()=>{const mesh=firstPersonKit.group.children[0],m=mesh.material;
 return {triangles:firstPersonKit.triangles,draws:firstPersonKit.group.children.length,standard:m.isMeshStandardMaterial===true,maps:[m.map?.image?.width??0,m.normalMap?.image?.width??0,m.roughnessMap?.image?.width??0],uv:mesh.geometry.getAttribute('uv')?.count??0,position:mesh.geometry.getAttribute('position').count};};
window.captureKitArt=(kind)=>{
 if(kind.startsWith("game-")){
  const x=.8,z=-16.8;
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y-.10,z+3);hasPreviousSnapshotPosition=false;isGrounded=true;
  window.renderOnce();setFlashlightEnabled(kind!=="game-off");firstPersonKit.update(.05,{active:true,flashlight:kind!=="game-off",speed:0,aspect:camera.aspect,reducedMotion:true});
  entityGroup.visible=false;remotePlayerRoot.visible=false;renderer.render(scene,camera);
 }else{
  const kit=firstPersonKit.group.clone(true);kit.visible=true;kit.position.set(0,0,0);kit.rotation.set(0,0,0);
  const studio=new THREE.Scene();studio.background=new THREE.Color(0x161b1a);studio.add(kit);
  studio.add(new THREE.HemisphereLight(0xb6d4df,0x44483d,1.3));
  const key=new THREE.DirectionalLight(0xfff0d7,2.1);key.position.set(-.6,.8,.5);studio.add(key);
  const rim=new THREE.DirectionalLight(0xa6c9df,1.0);rim.position.set(.5,.2,-.4);studio.add(rim);
  const cam=new THREE.PerspectiveCamera(36,camera.aspect,.02,3);
  cam.position.set(...(kind==="studio-grip"?[-.31,.25,.52]:[.30,.26,-.48]));cam.lookAt(.035,-.01,.015);
  renderer.render(studio,cam);
 }
 const {calls,triangles}=renderer.info.render;
 return {kind,calls,triangles,kit:kitArtFacts(),image:renderer.domElement.toDataURL('image/png')};
};'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);p.set_default_timeout(120000)
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof captureKitArt==="function"&&!document.querySelector("#enter-button").disabled')
 p.wait_for_function('kitArtFacts().maps.every(n=>n===1024)')
 p.evaluate('window.renderOnce()');p.locator('#enter-button').tap();p.wait_for_function('document.body.classList.contains("is-touch-playing")')
 rows=[]
 for kind in ['game-on','game-off','studio-grip','studio-lens']:
  r=p.evaluate('captureKitArt',kind);img=r.pop('image');(out/(kind+'.png')).write_bytes(base64.b64decode(img.split(',')[1]));rows.append(r);print(r,flush=True)
 assert not errors,errors
 (out/'results.json').write_text(json.dumps({'samples':rows,'errors':errors},indent=2))
 b.close()
