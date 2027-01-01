"""Reproduce the exact same predator pose/light before/after material-only rolloff.
Usage: python tools/check-predator-render-exposure.py THREE CHROMIUM SCREENSHOT_DIR
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
from io import BytesIO
import sys,base64,json
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.exposureReady=()=>predatorAssetGate.state==="ready"&&!!importedEntity&&!enterButton.disabled;
window.exposureProof=({distance,on})=>{
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const x=.8,z=-16.8,y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
 camera.position.set(x,y,z);camera.lookAt(x,y-.05,z+10);
 hasPreviousSnapshotPosition=false;isGrounded=true;setFlashlightEnabled(on);window.renderOnce();
 entityGroup.position.set(x,floorAt(x,z+distance),z+distance);entityGroup.rotation.y=Math.PI;entityGroup.visible=true;
 updateEntityVisual({phase:'watching',delta:1/60,elapsed:4,swayTime:4,speed:0});
 let skin;importedEntity.root.traverse(n=>{if(n.isSkinnedMesh)skin=n});
 // Baseline deliberately omits only the optional rendered torch input; all
 // actual material maps, pose, view, global lights and renderer stay identical.
 importedEntity.updateRenderDetail(camera,entityGroup);renderer.render(scene,camera);
 const before=renderer.domElement.toDataURL('image/png'),originalColor=skin.material.color.toArray();
 const state={actor:entityGroup.position.toArray(),visible:entityGroup.visible,ai:entityAI.getSnapshot(),spot:flashlight.intensity,light:flashlight.visible,exposure:renderer.toneMappingExposure,maps:[skin.material.map?.uuid,skin.material.normalMap?.uuid,skin.material.roughnessMap?.uuid,skin.material.emissiveMap?.uuid]};
 importedEntity.updateRenderDetail(camera,entityGroup,flashlight);renderer.render(scene,camera);
 const after=renderer.domElement.toDataURL('image/png');
 const stateAfter={actor:entityGroup.position.toArray(),visible:entityGroup.visible,ai:entityAI.getSnapshot(),spot:flashlight.intensity,light:flashlight.visible,exposure:renderer.toneMappingExposure,maps:[skin.material.map?.uuid,skin.material.normalMap?.uuid,skin.material.roughnessMap?.uuid,skin.material.emissiveMap?.uuid]};
 const gain=renderer.properties.get(skin.material).uniforms.woodsActorBeamGain.value;
 return {distance,on,gain,originalColor,tint:skin.material.color.toArray(),state,stateAfter,before,after,triangles:renderer.info.render.triangles};
};'''
def pixels(image,roi):
 vals=sorted(sum(p)/3 for p in image.crop(roi).getdata())
 return {'p95':round(vals[int(len(vals)*.95)],2),'bright':sum(v>230 for v in vals)}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
 err=[];p.on('pageerror',lambda e:err.append(str(e)))
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve)
 p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof exposureReady==="function"&&exposureReady()',timeout=90000)
 p.locator('#enter-button').tap();p.wait_for_function('document.body.classList.contains("is-touch-playing")')
 for d in (4,12):
  for on in (True,False):
   row=p.evaluate('exposureProof',{'distance':d,'on':on});assert row.pop('state')==row.pop('stateAfter')
   name=f'{d}m-{"on" if on else "off"}'
   im=[]
   for key in ('before','after'):
    data=base64.b64decode(row.pop(key).split(',')[1]);(out/(name+'-'+key+'.png')).write_bytes(data);im.append(Image.open(BytesIO(data)).convert('RGB'))
   # The r22 actor shader caps direct illumination. Original albedo and
   # maps must be unchanged, even for a nearby source. The direct gain
   # is mixed with .72 in GLSL, so a 15/255 absolute drop is not expected.
   assert row['tint']==row['originalColor'],row
   if d==4 and on:
    before,after=[pixels(pic,(398,235,447,306)) for pic in im]
    assert .50<=row['gain']<.65 and .85*before['p95']<after['p95']<.98*before['p95'],(row,before,after)
    assert after['bright']==0,(row,before,after)
    row.update({'beforeHighlightROI':before,'afterHighlightROI':after})
   else:
    assert row['gain']==1,row
    assert ImageChops.difference(*im).getbbox() is None, name
   print(name,row,flush=True)
 assert not err,err;b.close()
