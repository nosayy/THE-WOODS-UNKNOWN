"""Actual 1.6x software Chromium paired High forest views and Low budget."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,json,base64,time
repo,three,chrome,out=map(lambda s:Path(s).resolve(),sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True)
candidate='--source' in sys.argv[5:];quick='--quick' in sys.argv[5:];single='--single' in sys.argv[5:]
helper=r'''
window.sourceForestFrames=async({candidate,quick,single})=>{
 const {forestVariant}=await import('./world/forest-art.js');
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const quality=document.querySelector('#graphics-quality');quality.value='high';quality.dispatchEvent(new Event('change'));
 camera.position.set(216,floorAt(216,34)+PLAYER_EYE_HEIGHT,34);camera.lookAt(220,camera.position.y-1,22);
 valley.update(camera.position.x,camera.position.z,4,false,2,camera);
 if(candidate){
  const expires=performance.now()+15000;
  while(performance.now()<expires){
    await new Promise(r=>setTimeout(r,80));valley.update(camera.position.x,camera.position.z,4,false,2,camera);
    if(scene.children.some(o=>o.name==='forest-authored-source'&&o.visible)&&scene.children.some(o=>o.name==='woods-authored-understory'&&o.visible))break;
  }
  if(!scene.children.some(o=>o.name==='forest-authored-source'&&o.visible)||!scene.children.some(o=>o.name==='woods-authored-understory'&&o.visible))throw Error('Source asset did not load');
 }
 const rows=[];
 function capture(id,x,z,lookX,lookY,lookZ,y=floorAt(x,z)+PLAYER_EYE_HEIGHT){
  if(single&&!["forest-route","low-forest"].includes(id))return;
  if(quick&&!["species-2-base","forest-route","trail","camp","north-woods","low-forest"].includes(id))return;
  camera.position.set(x,y,z);camera.lookAt(lookX,lookY,lookZ);window.renderOnce();
  const {calls,triangles}=renderer.info.render;
  const sourceMeshes=scene.children.filter(o=>o.name==='forest-authored-source'&&o.visible);
  rows.push({id,calls,triangles,sourceMeshes:sourceMeshes.length,understoryInstances:scene.children.filter(o=>o.name==='woods-authored-understory'&&o.visible).reduce((n,o)=>n+o.count,0),
   sourceInstances:sourceMeshes.reduce((n,o)=>n+o.count,0),ratio:renderer.getPixelRatio(),
   camera:camera.position.toArray(),image:renderer.domElement.toDataURL('image/jpeg',.92)});
 }
 const opts=valley.treeMounts.filter(t=>!t.dead&&Math.hypot(t.x-216,t.z-34)<65);
 for(let v=0;v<3;v++){
  const choices=opts.filter(t=>forestVariant(t.x,t.z)===v);let count=0;
  for(const t of choices){
   let pos=null;for(let a=0;a<Math.PI*2;a+=.4){const x=t.x+Math.cos(a)*5.4,z=t.z+Math.sin(a)*5.4;
    if(!isBlocked(x,z)&&Math.abs(floorAt(x,z)-floorAt(t.x,t.z))<1){pos=[x,z];break;}}
   if(!pos)continue;
   capture('species-'+v+'-crown-'+count,...pos,t.x,t.y+t.h*.51,t.z);
   if(count===0)capture('species-'+v+'-base',...pos,t.x,t.y+1.6,t.z);
   if(++count===2)break;
  }
 }
 for(const [id,x,z,dx,dz,dy] of [['forest-route',216,34,4,-12,-1],['forest-up',216,34,4,-12,5],['trail',0,11,0,-12,-1],['camp',.8,-16.8,3.2,-11.2,.15],['north-woods',180,60,8,-14,0]]){
   const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;capture(id,x,z,x+dx,y+dy,z+dz);
 }
 quality.value='low';quality.dispatchEvent(new Event('change'));
 const y=floorAt(216,34)+PLAYER_EYE_HEIGHT;capture('low-forest',216,34,220,y-1,22);
 return rows;
}
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1.6);err=[]
 p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('typeof sourceForestFrames==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 rows=p.evaluate('sourceForestFrames',{'candidate':candidate,'quick':quick,'single':single})
 for r in rows:
  f=out/(r['id']+'.jpg');f.write_bytes(base64.b64decode(r.pop('image').split(',')[1]));r['imagePath']=f.name
 (out/'results.json').write_text(json.dumps({'rows':rows,'errors':err},indent=2))
 assert not err,err
 if candidate:
  assert all(r['sourceMeshes']>0 for r in rows[:-1])
  assert rows[-1]['sourceMeshes']==0 and rows[-1]['understoryInstances']==0
  assert all(r['understoryInstances']>0 for r in rows[:-1])
 print(json.dumps({'views':len(rows),'callsMax':max(r['calls'] for r in rows),'trisMax':max(r['triangles'] for r in rows),'errors':err,'low':rows[-1]},indent=2),flush=True)
 b.close()
