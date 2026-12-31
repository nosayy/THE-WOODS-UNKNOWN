"""Paired real-game AA rendering from identical camera/scene state in WebGL."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64,io
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.edgeTest=()=>{
 const rows=[],original=edgeAA.render;
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 let capture=null;
 edgeAA.render=()=>{const before=renderer.domElement.toDataURL('image/png');original();capture={before,after:renderer.domElement.toDataURL('image/png')};};
 try{
 for(const [id,x,z,tx,tz,dy] of [['camp',1,-19.8,5.5,-28.6,-.4],['woods',13,24,17,3,-.25],['mine',-32.2,487.4,-32.2,489,-.45]]){
  const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
  camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
  window.renderOnce();rows.push({id,...capture,glError:renderer.getContext().getError()});
 }
 }finally{edgeAA.render=original;}
 return rows;
};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'THREE' in m.text else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/?debug=perf&aa=edge',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof edgeTest==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 rows=p.evaluate('edgeTest()')
 for r in rows:
  ims=[]
  for key in ['before','after']:
   data=base64.b64decode(r.pop(key).split(',')[1]);(out/(r['id']+'-'+key+'.png')).write_bytes(data);ims.append(Image.open(io.BytesIO(data)).convert('RGB'))
  diff=ImageChops.difference(*ims)
  r['meanAbs']=ImageStat.Stat(diff).mean
  assert max(r['meanAbs'])<4 and max(r['meanAbs'])>0 and r['glError']==0,r
 print(json.dumps({'rows':rows,'errors':errors},indent=2));assert not errors,errors
 b.close()
