"""Matched WebGL screenshots of close wood, cave stone and recoverable records.
Usage: python tools/check-matte-material.py THREE CHROMIUM SCREENSHOT_DIR
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
from io import BytesIO
import sys,base64,json
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.matteReady=()=>!!importedEntity&&!enterButton.disabled;
window.matteProof=({view,on=true})=>{
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const pos=(x,z)=>{camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);hasPreviousSnapshotPosition=false;isGrounded=true;};
 const aim=(group)=>{const world=group.getWorldPosition(new THREE.Vector3());camera.lookAt(world.x,world.y,world.z);};
 if(view==="wood-wall"){const r=atmosphericRooms.find(r=>r.id==="village-0");pos(r.x-1.25,r.z+.3);camera.lookAt(r.x-3.1,1.55,r.z+.3);}
 else if(view==="cabin-door"){pos(village.x,village.z+1.23);camera.lookAt(village.x,camera.position.y,village.z+.23);setCabinDoorVisual("entry",true);setCabinDoorVisual("storeroom",true);}
 else if(view==="miner-record"){pos(-17.2,UNDERGROUND_Z-34);aim(caveRecord);}
 else if(view==="camp-notebook"){pos(2.35,-25.15);aim(notebook);}
 else if(view==="bunker-record"){pos(-56.3,UNDERGROUND_Z-35.85);aim(bunkerRecord);}
 else if(view==="lab-report"){pos(-68.7,UNDERGROUND_Z-35.75);aim(labReport);}
 else throw Error(view);
 setFlashlightEnabled(on);window.renderOnce();
 const reflectors=[];scene.traverse(o=>{if(o.isReflector){reflectors.push([o,o.onBeforeRender]);o.onBeforeRender=()=>{};}});
 // Freeze at one true frame, swap only marked materials for baseline clones.
 // No geometry, textures, global light or camera changes between images.
 renderer.render(scene,camera);
 const after=renderer.domElement.toDataURL("image/png");
 const state=()=>({camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),spot:flashlight.intensity,light:flashlight.visible,exposure:renderer.toneMappingExposure,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
 const afterState=state();
 const clones=new Map(),swapped=[];
 const baselineMaterial=mat=>{
   if(!mat?.userData.matteHighlights)return mat;
   if(!clones.has(mat)){
     const clone=mat.clone();clone.onBeforeCompile=()=>{};clone.customProgramCacheKey=()=>"matte-baseline";
     clones.set(mat,clone);
   }
   return clones.get(mat);
 };
 scene.traverse(o=>{
  if(!o.isMesh||!o.material)return;
  const old=o.material,temporary=Array.isArray(old)?old.map(baselineMaterial):baselineMaterial(old);
  if(Array.isArray(old)?old.some((m,i)=>m!==temporary[i]):old!==temporary){swapped.push([o,old]);o.material=temporary;}
 });
 renderer.render(scene,camera);
 const before=renderer.domElement.toDataURL("image/png"),beforeState=state();
 for(const [mesh,mat] of swapped)mesh.material=mat;
 for(const mat of clones.values())mat.dispose();
 for(const [mirror,render] of reflectors)mirror.onBeforeRender=render;
 return {view,on,before,after,beforeState,afterState,materials:clones.size,recordTarget:["miner-record","bunker-record","lab-report","camp-notebook"].includes(view)?interactionSystem.update(camera.position,true)?.id??null:null};
};'''
def stats(img,roi):
 vals=sorted(sum(p)/3 for p in img.crop(roi).getdata())
 return {'p50':round(vals[len(vals)//2],1),'p95':round(vals[int(len(vals)*.95)],1),'p99':round(vals[int(len(vals)*.99)],1),'brightPixels':sum(v>230 for v in vals)}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
 err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text) if m.type=='error' and 'WebGL' in m.text else None)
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
 p.wait_for_function('typeof matteReady==="function"&&matteReady()',timeout=90000)
 p.locator('#enter-button').tap();p.wait_for_function('document.body.classList.contains("is-touch-playing")')
 for view,on in [('wood-wall',True),('wood-wall',False),('cabin-door',True),('miner-record',True),('camp-notebook',True),('bunker-record',True),('lab-report',True)]:
  row=p.evaluate('matteProof',{'view':view,'on':on});assert row['beforeState']==row['afterState'],(row['beforeState'],row['afterState'])
  name=view+('-on' if on else '-off');ims=[]
  for key in ('before','after'):
   data=base64.b64decode(row.pop(key).split(',')[1]);(out/(name+'-'+key+'.png')).write_bytes(data);ims.append(Image.open(BytesIO(data)).convert('RGB'))
  roi=(302,95,542,295) # beam center and document at camera aim
  row['beforeROI'],row['afterROI']=[stats(im,roi) for im in ims]
  diff=ImageChops.difference(*ims);row['changedPixels']=sum(1 for v in diff.getdata() if v!=(0,0,0))
  print(name,row,flush=True)
 assert not err,err;b.close()
