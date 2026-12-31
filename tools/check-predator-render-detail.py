"""Actual Chromium WebGL render-only LOD and asset readiness regression.
Usage: python tools/check-predator-render-detail.py THREE CHROMIUM [SCREENSHOT_DIR]
"""
import base64,json,sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve()
out=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
if out:out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.predatorReadyFacts=()=>({gate:predatorAssetGate.state,ready:!!importedEntity,variant:importedEntity?.holder.userData.variant,
 started:sceneStarted,loadingText:checkpointStatus.textContent,menuFrames:menuCinematic.snapshot().frames,
 enterDisabled:enterButton.disabled,continueDisabled:continueButton.disabled,model:importedEntity?.controller.activeName??null});
window.predatorDetailShot=({distance,behind=false,forceFull=false})=>{
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const x=.8,z=-16.8,y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
 camera.position.set(x,y,z);camera.lookAt(x,y,behind?z-10:z+10);
 hasPreviousSnapshotPosition=false;isGrounded=true;window.renderOnce();
 entityGroup.position.set(x,floorAt(x,z+distance),z+distance);entityGroup.rotation.y=Math.PI;entityGroup.visible=true;
 updateEntityVisual({phase:'watching',delta:1/60,elapsed:4,swayTime:4,speed:0});
 // The effect under test is only mesh render topology, not authoritative actor.
 const before={position:entityGroup.position.toArray(),visible:entityGroup.visible,ai:entityAI.getSnapshot()};
 const detail=importedEntity.updateRenderDetail(camera,entityGroup);
 let skin;importedEntity.root.traverse(n=>{if(n.isSkinnedMesh)skin=n});
 if(forceFull){skin.geometry=importedEntity.fullGeometry;skin.visible=true;}
 renderer.render(scene,camera);
 const after={position:entityGroup.position.toArray(),visible:entityGroup.visible,ai:entityAI.getSnapshot()};
 return {detail,drawn:skin.visible,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
  meshTriangles:skin.geometry.index.count/3,kitTriangles:firstPersonKit.triangles,before,after,image:renderer.domElement.toDataURL('image/jpeg',.92)};
};'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 def configure(mode,path=''):
  p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
  held=[];errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
   if rel=='assets/entities/forest-predator-v4.glb':
    if mode=='held':held.append((r,f));return
    if mode in ('legacy','procedural'):return r.abort('failed')
   if rel=='assets/entities/forest-entity.glb' and mode=='procedural':return r.abort('failed')
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve)
  p.goto('http://localhost/'+path,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('typeof predatorReadyFacts==="function"',timeout=120000)
  return p,held,errors
 p,held,errors=configure('held')
 p.wait_for_function('predatorReadyFacts().gate==="loading"&&predatorReadyFacts().enterDisabled')
 p.wait_for_timeout(250)
 assert held, 'GLB request must actually be intercepted'
 facts=p.evaluate('predatorReadyFacts()');assert facts['gate']=='loading' and not facts['ready'] and not facts['started'] and facts['continueDisabled'],facts
 # The real title camera continues and settings stay available while the GLB is pending.
 p.evaluate('window.renderOnce()');assert p.evaluate('predatorReadyFacts().menuFrames')>0
 p.locator('#menu-settings-button').tap();assert p.locator('#main-menu-dialog').is_visible();p.locator('#main-menu-dialog-close').tap()
 assert p.locator('#enter-button').is_disabled()
 for r,f in held:r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.wait_for_function('predatorReadyFacts().gate==="ready"&&predatorReadyFacts().ready&&!predatorReadyFacts().enterDisabled',timeout=90000)
 assert p.evaluate('predatorReadyFacts().variant')=='forest-predator-v4'
 p.locator('#enter-button').tap();p.wait_for_function('predatorReadyFacts().started')
 def shot(name,distance,behind=False,force=False):
  row=p.evaluate('predatorDetailShot',{'distance':distance,'behind':behind,'forceFull':force})
  assert row['before']==row['after'],row['before']
  data=row.pop('image')
  if out:(out/(name+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
  row.pop('before');row.pop('after');print(name,row,flush=True)
  return row
 near=shot('near-full',9);assert near['detail']=='full' and near['meshTriangles']==49300 and near['drawn'],near
 distant=shot('far-optimized',43);assert distant['detail']=='far' and distant['meshTriangles']==13562 and distant['drawn'],distant
 baseline=shot('far-full-baseline',43,force=True);assert baseline['meshTriangles']==49300 and baseline['triangles']-distant['triangles']==35738,(baseline,distant)
 middle=shot('hysteresis',29);assert middle['detail']=='far',middle
 restored=shot('near-restored',9);assert restored['detail']=='full' and restored['meshTriangles']==49300,restored
 hidden=shot('behind-camera',43,behind=True);assert hidden['detail']=='culled' and not hidden['drawn'],hidden
 hidden_baseline=shot('behind-camera-full-baseline',43,behind=True,force=True);assert hidden_baseline['triangles']-hidden['triangles']==49300,(hidden_baseline,hidden)
 assert not errors,errors;p.close()
 print('Delayed production GLB: title renders; settings accessible; both launch actions locked until actual rig; LOD/interpolation and full/culled triangles measured.',flush=True)
 for mode,expected in [('legacy','legacy-entity'),('procedural',None)]:
  p,_,errors=configure(mode)
  p.wait_for_function('predatorReadyFacts().gate!=="loading"&&!predatorReadyFacts().enterDisabled',timeout=90000)
  facts=p.evaluate('predatorReadyFacts()');assert facts['variant']==expected,facts
  assert facts['gate']==('ready' if mode=='legacy' else 'fallback'),facts
  p.locator('#enter-button').tap();p.wait_for_function('predatorReadyFacts().started')
  p.evaluate('window.renderOnce()');assert not errors,errors
  print('Asset failure fallback',mode,facts,flush=True);p.close()
 b.close()
