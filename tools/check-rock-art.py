"""Paired actual 20.0 browser screenshots and render cost for CC0 rock scans.
python tools/check-rock-art.py BASE CANDIDATE THREE CHROMIUM OUTPUT
"""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64,shutil
from playwright.sync_api import sync_playwright
base,candidate,three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:6]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.rockMapsReady=()=>{
 const scan=[];scene.traverse(o=>{if(o.userData.rockLevels||o.name==='cc0-geological-face')scan.push(o);});
 return scan.length>0&&scan.every(o=>o.material?.map?.image?.width>0&&o.material?.normalMap?.image?.width>0&&o.material?.roughnessMap?.image?.width>0);
};
window.rockPoses=()=>{
 const candidates=[],m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();
 scene.traverse(o=>{if(!o.userData.rockLevels||o.userData.rockSmall)return;
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,scale);if(scale.x<.9||scale.x>2.25||p.z>395||p.y<0||Math.min(...sites.map(s=>Math.hypot(s.x-p.x,s.z-p.z)))<17)continue;
     candidates.push({x:p.x,y:p.y,z:p.z,r:Math.max(scale.x,scale.z),h:scale.y,trail:trailDistance(p.x,p.z)});
   }
 });
 candidates.sort((a,b)=>(Math.hypot(a.x,a.z)*.35+a.trail)-(Math.hypot(b.x,b.z)*.35+b.trail));
 const poses=[],used=[];
 const pos=(t,r)=>{for(let a=0;a<Math.PI*2;a+=.29){
   const x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
   if(isBlocked(x,z)||Math.abs(floorAt(x,z)-floorAt(t.x,t.z))>1.3)continue;
   return [x,z];
 }return null;};
 for(const t of candidates){
  if(used.some(p=>Math.hypot(t.x-p.x,t.z-p.z)<15))continue;
  const near=pos(t,t.r+2.25),far=pos(t,25);if(!near||!far)continue;
  used.push(t);poses.push(['boulder-'+used.length+'-near',near[0],near[1],t.x,t.z,t.y+t.h*.38,false]);
  poses.push(['boulder-'+used.length+'-far',far[0],far[1],t.x,t.z,t.y+t.h*.38,false]);
  if(used.length===2)break;
 }
 for(const id of ['shadow-cave','mine-cavern']){
  const s=sites.find(p=>p.id===id);
  for(const d of [5,17])poses.push([id+'-'+d,s.x,s.z+d,s.x,s.z,2.4,false]);
 }
 poses.push(['underground-gallery',-21,UNDERGROUND_Z-34.2,-28,UNDERGROUND_Z-34.2,1.55,true]);
 poses.push(['underground-wall',-22,UNDERGROUND_Z-33.8,-22,UNDERGROUND_Z-37.1,1.7,true]);
 return poses;
};
window.rockFrames=(poses,tier)=>{
 const select=document.querySelector('#graphics-quality');select.value=tier;select.dispatchEvent(new Event('change'));
 const rows=[];sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;
 clock.getDelta=()=>1/60;clock.elapsedTime=4;setFlashlightEnabled(true);
 for(const [id,x,z,tx,tz,ty,below] of poses){
  const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);hasPreviousSnapshotPosition=false;
  window.renderOnce();window.renderOnce();
  const r=renderer.info.render,scan=[];
  scene.traverse(o=>{if(o.visible&&o.userData.rockLevels)scan.push({l:o.userData.rockLevel,n:o.count,tri:o.geometry.index.count/3});});
  rows.push({id,tier,calls:r.calls,triangles:r.triangles,scan,position:[x,y,z],target:[tx,ty,tz],image:renderer.domElement.toDataURL('image/jpeg',.91)});
 }
 return rows;
};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 def page_for(repo):
  p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);err=[]
  p.on('pageerror',lambda e:(err.append(str(e)),print('PAGE ERROR',str(e),flush=True)));p.on('console',lambda m:(err.append(m.text),print('GL ERROR',m.text,flush=True)) if m.type=='error' and 'THREE' in m.text else None)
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
  print('DOM loaded',repo,flush=True);p.wait_for_function('typeof rockFrames==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000);print('ready',repo,flush=True)
  p.locator('#enter-button').tap();p.wait_for_function("document.body.classList.contains('is-touch-playing')")
  return p,err
 p,err=page_for(candidate);print('entered',flush=True);p.wait_for_function('rockMapsReady()',timeout=60000);print('scan maps ready',flush=True)
 prior=json.loads(Path(sys.argv[6]).read_text()) if len(sys.argv)>6 else None
 poses=prior['poses'] if prior else p.evaluate('rockPoses()');assert len(poses)>=10,poses
 def capture(p,err,label):
  results=[]
  for tier in ['high','low']:
   # High covers the whole candidate set. Low compares same primary boulder
   # and portal to verify fallback within the visual budget.
   subset=poses if tier=='high' else [poses[0],poses[1],poses[-4],poses[-2]]
   for pose in subset:
    row=p.evaluate('([a,b])=>rockFrames([a],b)[0]',[pose,tier]);name=label+'-'+tier+'-'+row['id']+'.jpg'
    (out/name).write_bytes(base64.b64decode(row.pop('image').split(',')[1]));row['file']=name;results.append(row)
    print(label,tier,row['id'],row['calls'],row['triangles'],flush=True)
  assert not err,err;return results
 after=capture(p,err,'after');p.close()
 if prior:
  before=prior['before'];origin=Path(sys.argv[6]).parent
  for row in before:shutil.copy2(origin/row['file'],out/row['file'])
 else:
  p,err=page_for(base);before=capture(p,err,'before');p.close()
 (out/'results.json').write_text(json.dumps({'poses':poses,'before':before,'after':after},indent=2))
 b.close()
