"""Actual WebGL render and fallback proof for architecture KTX2 adaptive path.
Run from repo: python tools/check-architecture-ktx2.py THREE CHROMIUM OUT
Uses unchanged gameplay and same deterministic camera. Software GPU timings
are NOT Android performance or VRAM claims.
"""
from pathlib import Path
from urllib.parse import urlparse
import base64, json, sys
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,out=map(lambda s:Path(s).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.textureProofReady=()=>scannedArchitectureStats();
window.textureProof=async()=>{
 const rows=[],q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;clock.getDelta=()=>1/60;
 const poses=[['cabin',village.x-1.85,village.z+1.25,village.x+1.9,village.z+1.15,-.48],['village',village.x,village.z+7,village.x,village.z,0],['mine',-32.2,487.4,-32.2,489,-.45],['LUMEN',-71.6,487.95,-71.6,486.4,-.1]];
 for(const [id,x,z,tx,tz,dy] of poses){
  clock.elapsedTime=4;const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
  setFlashlightEnabled(true);isGrounded=true;hasPreviousSnapshotPosition=false;
  window.renderOnce();window.renderOnce();renderer.getContext().finish();const r=renderer.info.render;
  rows.push({id,calls:r.calls,triangles:r.triangles,image:renderer.domElement.toDataURL('image/png')});
 }
 // Isolate map orientation and compression precision via a real renderer, not
 // an image-only claim. Same source material on a freely oriented neutral quad.
 const {scannedArchitectureSurface}=await import('./world/scanned-architecture.js');
 const map=scannedArchitectureSurface('timber').map, studio=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
 cam.position.z=3;studio.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map,toneMapped:false})));
 renderer.render(studio,cam);renderer.getContext().finish();
 rows.push({id:'UV-map',format:map.format,compressed:!!map.isCompressedTexture,width:map.image.width,height:map.image.height,image:renderer.domElement.toDataURL('image/png')});
 return rows;
};
'''
def decode(s):return base64.b64decode(s.split(',')[1])
results={}
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 for mode in ['compressed','original','fallback']:
  p=br.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1.6);err=[];requests=[]
  p.add_init_script("localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:'high',brightness:1}));")
  p.on('pageerror',lambda e:err.append(str(e)))
  p.on('console',lambda m:err.append(m.text) if m.type=='error' and 'THREE' in m.text else None)
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html';requests.append(rel)
   else:return r.abort()
   if mode=='fallback' and rel.endswith('timber-normal.ktx2'):return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==repo/'src/main.js':
    code=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper
    if mode=='original':code=code.replace('await prepareScannedArchitecture(renderer);','await prepareScannedArchitecture(renderer,{allowCompressed:false});')
    return r.fulfill(content_type='application/javascript',body=code)
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve);p.goto('http://localhost/?debug=perf',wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('typeof textureProofReady==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  stats=p.evaluate('textureProofReady()');print(mode,stats,flush=True)
  assert stats['surfaces']==10,stats
  assert stats['compressed']+stats['original']==30,stats
  if mode=='compressed':assert stats['compressed']==30 and stats['original']==0,stats
  elif mode=='original':assert stats['original']==30 and stats['compressed']==0,stats
  else:assert stats['original']>=1 and stats['compressed']>=1 and stats['failed']>=1,stats
  if mode!='fallback':
   rows=p.evaluate('textureProof()')
   for row in rows:
    file=out/(mode+'-'+row['id']+'.png');file.write_bytes(decode(row.pop('image')));row['file']=file.name
  else:rows=[]
  assert not err,err
  results[mode]={'stats':stats,'rows':rows,'errors':err,'requests':sorted(set(r for r in requests if r.startswith('assets/materials/architecture/')))}
  p.close()
 br.close()
# Match direct UV orientation (a vertical flip yields an obviously different
# grain). Lossy encoding may differ slightly; do not require bit identity.
def mae(a,b):
 x=Image.open(a).convert('RGB');y=Image.open(b).convert('RGB')
 return sum(ImageStat.Stat(ImageChops.difference(x,y)).mean)/3
for id in ['UV-map','cabin','village','mine','LUMEN']:
 d=mae(out/('compressed-'+id+'.png'),out/('original-'+id+'.png'));results.setdefault('compare',{})[id]=d
 print('MAE',id,round(d,3),flush=True)
 if id=='UV-map':assert d<12,d
assert results['compressed']['stats']['sourceBytes']<results['original']['stats']['decodedEstimateBytes']*.5
(out/'results.json').write_text(json.dumps(results,indent=2))
