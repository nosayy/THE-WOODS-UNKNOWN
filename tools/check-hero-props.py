"""Actual WebGL closeup art/perf sample; staged camera only, not quest completion.
Usage: python tools/check-hero-props.py REPO THREE CHROMIUM OUTPUT
"""
from pathlib import Path
from urllib.parse import urlparse
import json,sys,base64
from playwright.sync_api import sync_playwright
repo=Path(sys.argv[1]).resolve();three=Path(sys.argv[2]).resolve();chrome=Path(sys.argv[3]).resolve()
out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.heroFacts=()=>{const mesh=firstPersonKit.group.children[0],m=mesh.material;
 return {triangles:firstPersonKit.triangles,draws:firstPersonKit.group.children.length,standard:m.isMeshStandardMaterial===true,maps:[m.map?.image?.width??0,m.normalMap?.image?.width??0,m.roughnessMap?.image?.width??0],uv:mesh.geometry.getAttribute('uv')?.count??0,position:mesh.geometry.getAttribute('position').count};};
window.captureHero=(kind)=>{
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;remotePlayerRoot.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;setCabinDoorVisual('entry',true);setCabinDoorVisual('storeroom',true);setBunkerLabDoorVisual(true);
 let module=null;bunker.traverse(o=>{if(o.isGroup&&Math.abs(o.position.x+68.7)<.001&&Math.abs(o.position.y-1.12)<.001&&Math.abs(o.position.z+31.3)<.001)module=o;});
 const objects={notebook:[notebook,[0,.82,.59],[0,0,0]],recorder:[fieldRecording,[.04,.45,.46],[0,-.015,0]],
 radio:[radio,[.08,.64,.65],[0,.18,0]],tool:[cabinPuzzleArt.tool,[.61,.14,.00],[0,.0,0]],case:[cabinPuzzleArt.latch.parent,[-.62,.65,.15],[0,.11,0]],
 battery:[batteryPickups[0].group,[.05,.40,.48],[0,-.02,0]],medkit:[firstAidPickups[0].group,[.05,.46,.54],[0,-.02,0]],
 wheel:[caveWheel,[.10,.06,-1.23],[0,0,0]],keycard:[bunkerKeycard,[.04,.29,.34],[0,-.02,0]],
 caveNote:[caveRecord,[.04,.42,.49],[0,0,0]],module:[module,[.09,.45,.53],[0,0,0]],
 power:[bunkerPowerConsole,[1.22,.22,.0],[0,.25,0]],terminal:[lumenTerminal,[1.28,.25,0],[0,.21,0]]};
 let root=null;
 if(kind.startsWith("fp-")){
   const x=.8,z=-16.8;
   camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y-.10,z+3);hasPreviousSnapshotPosition=false;isGrounded=true;
   window.renderOnce();setFlashlightEnabled(kind!=="fp-off");firstPersonKit.update(.05,{active:true,flashlight:kind!=="fp-off",speed:0,aspect:camera.aspect,reducedMotion:true});
 }else{
   const [obj,offset,target]=objects[kind];root=obj;if(!obj)throw Error('Missing target '+kind);
   scene.updateMatrixWorld(true);const p=obj.localToWorld(new THREE.Vector3(...offset)),t=obj.localToWorld(new THREE.Vector3(...target));
   // Offset of pickup group has a real gameplay scale; camera distances stay
   // identical in baseline and final, not zoomed to flatter a smaller prop.
   camera.position.copy(p);camera.lookAt(t);hasPreviousSnapshotPosition=false;isGrounded=true;
   window.renderOnce();let parent=obj;while(parent&&parent!==scene){parent.visible=true;parent=parent.parent;}
   firstPersonKit.group.visible=false;
   camera.position.copy(p);camera.lookAt(t);camera.updateMatrixWorld(true);
 }
 entityGroup.visible=false;remotePlayerRoot.visible=false;renderer.render(scene,camera);
 const {calls,triangles}=renderer.info.render;const meshes=[];
 if(root)root.traverse(o=>{if(o.isMesh)meshes.push({name:o.name,triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3,pbr:o.material?.isMeshStandardMaterial===true,maps:[o.material?.map?.image?.width??0,o.material?.normalMap?.image?.width??0,o.material?.roughnessMap?.image?.width??0]})});
 return {kind,calls,triangles,textures:renderer.info.memory.textures,meshes,kit:heroFacts(),image:renderer.domElement.toDataURL('image/jpeg',.92)};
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
 p.wait_for_function('typeof captureHero==="function"&&!document.querySelector("#enter-button").disabled')
 if p.evaluate('heroFacts().standard'):
  p.wait_for_function('heroFacts().maps.every(n=>n===1024)')
 assert not errors,errors
 rows=[]
 for kind in ['fp-on','fp-off','notebook','recorder','radio','tool','case','battery','medkit','wheel','keycard','caveNote','module','power','terminal']:
  result=p.evaluate('captureHero',kind);img=result.pop('image');(out/(kind+'.jpg')).write_bytes(base64.b64decode(img.split(',')[1]));rows.append(result)
  print(kind,result['calls'],result['triangles'],result['kit'],flush=True)
 assert not errors,errors
 (out/'results.json').write_text(json.dumps({'samples':rows,'errors':errors},indent=2))
 b.close()
