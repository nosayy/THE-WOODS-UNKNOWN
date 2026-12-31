"""Actual High-tier HDR/shadow comparisons at identical frozen cameras.
python tools/check-cinematic-lighting.py THREE CHROMIUM BASELINE OUT
"""
from pathlib import Path
from urllib.parse import urlparse
import base64,json,sys
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,base,out=map(lambda p:Path(p).resolve(),sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.artLightingReady=()=>typeof cinematicLighting==='undefined'||cinematicLighting.update({profile:graphicsSettings.get(),outside:true,torch:true}).hdrReady;
window.artScansReady=()=>{
 if(typeof cinematicLighting==='undefined')return true;
 const x=216,z=34; camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x+4,camera.position.y-1,z-12);
 valley.update(x,z,4,false,2,camera);
 let ground=false,forest=false,understory=false;
 scene.traverse(n=>{
  if(n.material?.name==='woods-ground-photogrammetry'&&n.material.map?.image?.width>=1024&&n.material.normalMap?.image?.width>=1024)ground=true;
  if(n.name==='forest-authored-source'&&n.visible)forest=true;
  if(n.name==='woods-authored-understory'&&n.visible)understory=true;
 });
 return ground&&forest&&understory;
};
window.artPrepare=async()=>{sceneStarted=true;touchPlaying=false;
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 if(typeof cinematicLighting!=='undefined'){
  const t=performance.now()+20000;
  while(performance.now()<t){if(artScansReady())return;await new Promise(r=>setTimeout(r,80));}
  throw Error('Terrain or forest scans did not load');
 }
};
window.artLightingShots=async(filter)=>{
 const rows=[],s=sites.find(p=>p.id==='valley-outpost');
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;clock.getDelta=()=>1/60;
 const poses=[
  ['spawn',0,11,0,-15,0],['camp',1,-19.8,5.5,-28.6,-.4],
  ['woods',216,34,220,22,-1],['cabin',village.x-1.85,village.z+1.25,village.x+1.9,village.z+1.15,-.48],
  ['mine',-32.2,487.4,-32.2,489,-.45],['LUMEN',-71.6,487.95,-71.6,486.4,-.1],
  ['tower',tower.x+11,tower.z+15,tower.x,tower.z,2],
  ['river',bridges[0].x,bridges[0].z,bridges[0].x-4,bridges[0].z-7,-.85],['puddle',2.1,-21,2.2,-23.25,-1.5],
 ];
 for(const [id,x,z,tx,tz,dy] of poses)for(const on of [true]){
  if(filter&&id!==filter)continue;
  clock.elapsedTime=['river','puddle','camp'].includes(id)?40:4;const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
  camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
  setFlashlightEnabled(on);hasPreviousSnapshotPosition=false;isGrounded=true;
  window.renderOnce();window.renderOnce();renderer.getContext().finish();
  console.log('ART SHOT '+id+' '+on);
  const r=renderer.info.render;
  rows.push({id,on,calls:r.calls,triangles:r.triangles,shadow:renderer.shadowMap.enabled,torchShadow:flashlight.castShadow,moonShadow:moonLight.castShadow,
   hdr:Boolean(scene.environment),environmentIntensity:scene.environmentIntensity,
   image:renderer.domElement.toDataURL('image/jpeg',.92)});
 }
 return rows;
};
'''
results={}
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 for tag,game in [('after',repo)]:
  target=out/tag;target.mkdir(exist_ok=True)
  page=br.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1.6)
  page.add_init_script("localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:'high',brightness:1}));")
  errors=[]
  page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
  page.on('console',lambda m:(errors.append(m.text),print('GL ERROR',m.text,flush=True)) if m.type=='error' and 'THREE' in m.text else (print(m.text,flush=True) if 'Optional source forest' in m.text or 'ART SHOT' in m.text else None))
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=game,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==game/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper)
   r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  page.route('**/*',serve);page.goto('http://localhost/?debug=perf',wait_until='domcontentloaded',timeout=120000)
  page.wait_for_function('typeof artLightingReady==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  page.wait_for_function('artLightingReady()',timeout=120000)
  print(tag,'HDR state ready',flush=True)
  page.evaluate('''async()=>{await artPrepare()}''')
  print(tag,'actual scans ready',flush=True)
  rows=[]
  for pose in ['spawn','camp','woods','cabin','mine','LUMEN','tower','river','puddle']:
   shots=page.evaluate('pose=>artLightingShots(pose)',pose)
   for shot in shots:
    (target/(shot['id']+'-torch-on.jpg')).write_bytes(base64.b64decode(shot['image'].split(',')[1]))
   rows.extend(shots)
  for row in rows:
   f=target/(row['id']+('-torch-on' if row['on'] else '-torch-off')+'.jpg')
   f.write_bytes(base64.b64decode(row.pop('image').split(',')[1]));row['file']=f.name
   print(tag,row,flush=True)
  results[tag]={'rows':rows,'errors':errors};(target/'results.json').write_text(json.dumps(results[tag],indent=2))
  assert not errors,errors
  if tag=='after':
   assert all(r['hdr'] for r in rows),rows
   assert all(r['torchShadow'] and not r['moonShadow'] for r in rows if r['on']),rows
  page.close()
 br.close()
(out/'results.json').write_text(json.dumps(results,indent=2))
