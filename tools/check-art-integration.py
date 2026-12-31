"""Integration evidence: exact baseline/candidate zone transitions and rapid
camera turns using real WebGL, fixed cameras and low/high tier. Browser software
render timings + approximate data allocations are not physical Android FPS/VRAM.
Run: python tools/check-art-integration.py THREE CHROMIUM BASELINE OUT
"""
from pathlib import Path
from urllib.parse import urlparse
import base64,json,statistics,sys
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,baseline,out=map(lambda p:Path(p).resolve(),sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.runArtIntegration=()=>{
 const select=document.querySelector('#graphics-quality'),rows=[],turns=[],resources=[];
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=60;
 function at(x,z,tx,tz,dy=-.15){
   const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
   camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
   isGrounded=true;hasPreviousSnapshotPosition=false;
 }
 function snapshot(group,id,x,z,tx,tz,dy=-.15,shot=true){
   at(x,z,tx,tz,dy);window.renderOnce();
   const r=renderer.info.render;
   rows.push({group,id,x,z,blocked:isBlocked(x,z),fogDensity:scene.fog.density,fogColor:scene.fog.color.getHexString(),ambient:ambientLight.intensity,
      rain:typeof valley.rainVisualState==='function'?valley.rainVisualState():null,calls:r.calls,triangles:r.triangles,
      image:shot?renderer.domElement.toDataURL('image/jpeg',.91):null});
 }
 function memory(){
  const geometries=new Set(),buffers=new Set(),textures=new Set(),materials=new Set();
  let attributeBytes=0,textureBytes=0;
  function tex(t){
   if(!t?.isTexture||textures.has(t))return; textures.add(t);
   const img=t.image;if(!img)return;
   for(const a of Array.isArray(img)?img:[img]){
    const bytes=a.data?.byteLength??(Number(a.width||a.videoWidth||0)*Number(a.height||a.videoHeight||0)*4);
    if(Number.isFinite(bytes))textureBytes+=bytes*(t.generateMipmaps?4/3:1);
   }
  }
  function attr(a){
   const array=a?.array??a?.data?.array;
   if(!array||buffers.has(array.buffer))return;buffers.add(array.buffer);attributeBytes+=array.buffer.byteLength;
  }
  scene.traverse(o=>{
   if(o.geometry&&!geometries.has(o.geometry)){
    geometries.add(o.geometry);attr(o.geometry.index);
    for(const a of Object.values(o.geometry.attributes))attr(a);
   }
   if(o.isInstancedMesh){attr(o.instanceMatrix);attr(o.instanceColor);}
   for(const m of Array.isArray(o.material)?o.material:(o.material?[o.material]:[])){
    if(materials.has(m))continue;materials.add(m);
    for(const v of Object.values(m))tex(v);
    if(m.uniforms)for(const u of Object.values(m.uniforms))tex(u?.value);
   }
  });
  return {renderer:{...renderer.info.memory},programs:renderer.info.programs?.length??null,
    sceneGeometryObjects:geometries.size,sceneTextures:textures.size,attributeBytes,approxDecodedTextureBytes:Math.round(textureBytes),
    jsHeap:globalThis.performance?.memory?.usedJSHeapSize??null,
    caveat:'attribute and texture estimates include scene source buffers, not measured GPU VRAM'};
 }
 const river=bridges[0],cave=sites.find(s=>s.id==='shadow-cave');
 select.value='balanced';select.dispatchEvent(new Event('change'));
 for(let u=-16;u<=16;u+=2){
  const p=bridgePoint(river,u,0),q=bridgePoint(river,u+2,0);
  snapshot('river','u'+u,p.x,p.z,q.x,q.z,-.25,u%4===0);
 }
 for(let z=12;z>=-8;z-=2){
  snapshot('cave-approach','z'+z,cave.x,cave.z+z,cave.x,cave.z-10,-.1,z%4===0);
 }
 snapshot('cave-interior','entry',-17,485.8,-27,485.8,-.25);
 snapshot('cave-interior','mine',-32.2,487.4,-32.2,489,-.45);
 resources.push({stage:'after-zone-warmup',...memory()});
 const positions=[['river',river.x,river.z],['cabin',village.x-1.6,village.z+1.25],['cave',-25,485.8],['camp',1,-19.8]];
 for(const tier of ['low','high']){
  select.value=tier;select.dispatchEvent(new Event('change'));
  for(const [id,x,z] of positions){
   at(x,z,x+1,z);window.renderOnce();renderer.getContext().finish();
   for(let i=0;i<8;i++){
    const a=2*Math.PI*i/8;at(x,z,x+Math.sin(a),z+Math.cos(a),-.14);
    const start=performance.now();window.renderOnce();renderer.getContext().finish();
    const ms=performance.now()-start, r=renderer.info.render;
    turns.push({tier,id,turn:i,ms,calls:r.calls,triangles:r.triangles});
   }
  }
  resources.push({stage:tier+'-turns',...memory()});
 }
 return {rows,turns,resources};
};
'''
result={}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 for label,game in [('before',baseline),('after',repo)]:
  dest=out/label;dest.mkdir(exist_ok=True)
  if label=='before' and '--reuse-baseline' in sys.argv:
   result[label]=json.loads((dest/'results.json').read_text());print('Using exact prior baseline',flush=True);continue
  page=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':640,'height':360},device_scale_factor=2)
  errors=[]
  page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
  page.on('console',lambda m:(errors.append(m.text),print('GL ERROR',m.text,flush=True)) if m.type=='error' and 'THREE' in m.text else None)
  def serve(route):
   u=urlparse(route.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=game,u.path.lstrip('/') or 'index.html'
   else:return route.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return route.abort()
   if f==game/'src/main.js':return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper)
   route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  page.route('**/*',serve);page.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
  page.wait_for_function('typeof runArtIntegration==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  page.locator('#enter-button').tap();page.wait_for_function("document.body.classList.contains('is-touch-playing')")
  print(label,'initialized',flush=True)
  r=page.evaluate('runArtIntegration()')
  for row in r['rows']:
   encoded=row.pop('image')
   if encoded:
    f=dest/(row['group']+'-'+row['id']+'.jpg');f.write_bytes(base64.b64decode(encoded.split(',')[1]));row['file']=f.name
  r['errors']=errors;result[label]=r
  (dest/'results.json').write_text(json.dumps(r,indent=2))
  for tier in ['low','high']:
   t=[x for x in r['turns'] if x['tier']==tier]
   print(label,tier,'max calls',max(x['calls'] for x in t),'tris',max(x['triangles'] for x in t),'median/p95 ms',round(statistics.median(x['ms'] for x in t),1),round(sorted(x['ms'] for x in t)[int((len(t)-1)*.95)],1),flush=True)
  print(label,'memory',r['resources'][-1],flush=True)
  assert not errors,errors
  page.close()
 browser.close()
assert [r['blocked'] for r in result['before']['rows']]==[r['blocked'] for r in result['after']['rows']]
for group in ['river','cave-approach']:
 seq=[r for r in result['after']['rows'] if r['group']==group]
 # Neither fog/color nor weather should jump sharply between adjacent samples.
 max_jump=max(abs(a['fogDensity']-b['fogDensity']) for a,b in zip(seq,seq[1:]))
 print(group,'max fog-density step',max_jump)
 assert max_jump<.007,(group,max_jump)
(out/'results.json').write_text(json.dumps(result,indent=2))
