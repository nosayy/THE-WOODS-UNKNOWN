"""Matched real-game furnishing visuals, high quality mobile viewport, no quest progress.
Usage: python tools/check-environmental-props.py REPO THREE CHROMIUM OUTPUT
"""
from pathlib import Path
from urllib.parse import urlparse
import json,sys,base64
from playwright.sync_api import sync_playwright
repo=Path(sys.argv[1]).resolve();three=Path(sys.argv[2]).resolve();chrome=Path(sys.argv[3]).resolve()
out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
import {environmentalPropStatus} from './world/environmental-props.js';
window.propArtReady=()=>typeof environmentalPropStatus!=='function'||environmentalPropStatus().pending===0;
window.captureFurnishing=(kind,torch=true)=>{
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;remotePlayerRoot.visible=false;
 clock.getDelta=()=>1/60;clock.elapsedTime=4;setFlashlightEnabled(torch);
 const floor=(x,z)=>floorAt(x,z);
 const positions={
  arrival:[[3.45,-23.9,1.68],[3.45,-29.3,1.16]],
  tables:[[3.6,-25.1,1.68],[2.65,-27.1,.94]],
  notebook:[[2.24,-25.33,1.49],[2.35,-26.5,1.02]],
  recorder:[[4.20,-30.42,1.55],[4.65,-31.4,.95]],
  stool:[[4.15,-25.12,1.25],[3.60,-26.43,.30]],
  cargo:[[7.35,-31.96,1.36],[8.15,-33.45,.40]],
  hearth:[[7.44,-29.87,1.40],[8.20,-31.25,.25]],
  hangingLamp:[[3.45,-27.25,1.76],[3.45,-29.02,2.44]],
  battery:[[10.78,-31.65,1.50],[10.5,-32.8,.61]],
  medkit:[[15.35,-26.75,1.50],[15,-28,.60]],
  sign3:[[-5,-18,1.65],[-5,-21,1.85]],
  sign12:[[-5,-9,1.65],[-5,-21,1.85]]
 };
 const [from,target]=positions[kind];camera.position.set(from[0],floor(from[0],from[1])+from[2],from[1]);camera.lookAt(target[0],floor(target[0],target[1])+target[2],target[1]);
 hasPreviousSnapshotPosition=false;isGrounded=true;window.renderOnce();
 setFlashlightEnabled(torch);entityGroup.visible=false;remotePlayerRoot.visible=false;firstPersonKit.group.visible=false;
 introCampArt.update(camera.position.x,camera.position.z);
 for(const art of introStationArt)art.visible=true;
 renderer.render(scene,camera);
 const propMeshes=[];scene.traverse(o=>{if(o.isMesh&&o.userData.environmentalProp)propMeshes.push({id:o.userData.environmentalProp,loaded:o.userData.environmentalLoaded===true,visible:o.visible,triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3})});
 const {calls,triangles}=renderer.info.render;
 return {kind,torch,calls,triangles,textures:renderer.info.memory.textures,graphics:graphicsSettings.get(),props:propMeshes,image:renderer.domElement.toDataURL('image/jpeg',.92)};
};'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);p.set_default_timeout(120000)
 p.add_init_script("localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:'high',brightness:1}))")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(helper if (repo/'src/world/environmental-props.js').is_file() else helper.replace("import {environmentalPropStatus} from './world/environmental-props.js';",'')),content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
 print('DOM loaded',flush=True)
 p.wait_for_function('typeof captureFurnishing==="function"&&!document.querySelector("#enter-button").disabled')
 print('game ready',flush=True)
 p.wait_for_function('propArtReady()')
 print('assets settled',flush=True)
 rows=[]
 for kind in ['arrival','tables','notebook','recorder','stool','cargo','hearth','hangingLamp','battery','medkit','sign3','sign12']:
  for light in ([True,False] if kind in ['arrival','tables','cargo'] else [True]):
   row=p.evaluate('args=>captureFurnishing(...args)',[kind,light]);img=row.pop('image');name=kind+('-on' if light else '-off')
   (out/(name+'.jpg')).write_bytes(base64.b64decode(img.split(',')[1]));rows.append(row)
   print(name,row['calls'],row['triangles'],row['textures'],len(row['props']),flush=True)
 assert not errors,errors
 (out/'results.json').write_text(json.dumps({'samples':rows,'errors':errors},indent=2))
 b.close()
