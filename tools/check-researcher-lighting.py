from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import base64,sys,json
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]);out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.actorReady=()=>!!remoteResearcher;
window.actorLoad=()=>ensureRemoteResearcher();
window.actorFrame=(distance,lit,slot)=>{
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const x=.8,z=-16.8,p=camera.position;
 p.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,p.y-.10,z+3);hasPreviousSnapshotPosition=false;isGrounded=true;
 setFlashlightEnabled(lit);window.renderOnce();entityGroup.visible=false;
 remotePlayerRoot.visible=true;remotePlayerRoot.position.set(x,floorAt(x,z+distance),z+distance);remotePlayerRoot.rotation.y=0;
 remoteResearcher.update({grounded:true,moving:false,crouching:false,velocity:[0,0,0]},100,slot,1/60);
 renderer.render(scene,camera);
 const top=new THREE.Vector3(x,remotePlayerRoot.position.y+1.79,z+distance).project(camera);const bottom=new THREE.Vector3(x,remotePlayerRoot.position.y,z+distance).project(camera);
 const {calls,triangles}=renderer.info.render;
 return {calls,triangles,top:top.toArray(),bottom:bottom.toArray(),image:renderer.domElement.toDataURL('image/png')};
};'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text) if m.type=='error' and 'shader' in m.text.lower() else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('typeof actorFrame!=="undefined"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 p.locator('#enter-button').tap();p.wait_for_function('document.body.classList.contains("is-touch-playing")');p.evaluate('actorLoad()');p.wait_for_function('actorReady()',timeout=60000)
 for distance in [3,7]:
  for lit in [True,False]:
   for slot in ['player-1','player-2']:
    name=f'{distance}-{int(lit)}-{slot}';row=p.evaluate('([d,l,s])=>actorFrame(d,l,s)',[distance,lit,slot]);(out/(name+'.png')).write_bytes(base64.b64decode(row.pop('image').split(',')[1]));print(name,row,flush=True)
 assert not err,err
 b.close()
