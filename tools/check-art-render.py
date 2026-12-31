"""Actual renderer art profile/lighting smoke plus same-camera evidence.
Run from repo: python tools/check-art-render.py THREE CHROMIUM OUT
"""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.artSmoke=()=>{
 const rows=[];
 const poses=[
  ['spawn',0,11,0,-15,0],['camp',1,-19.8,5.5,-28.6,-.4],
  ['woods',13,24,17,3,-.25],['cabin',village.x-1.85,village.z+1.25,village.x+1.9,village.z+1.15,-.48],
  ['mine',-32.2,487.4,-32.2,489,-.45],['LUMEN',-71.6,487.95,-71.6,486.4,-.1],
  ['tower',tower.x+11,tower.z+15,tower.x,tower.z,2],
 ];
 const select=document.querySelector('#graphics-quality');
 entityGroup.visible=false;stalkFinished=true;stalkStarted=false;touchPlaying=false;sceneStarted=true;
 clock.getDelta=()=>1/60;clock.elapsedTime=4;setFlashlightEnabled(true);
 for(const tier of ['low','balanced','high']){
   select.value=tier;select.dispatchEvent(new Event('change'));
   for(const [id,x,z,tx,tz,dy] of poses){
    const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
    camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
    window.renderOnce();
    const p=graphicsSettings.get(), r=renderer.info.render;
    rows.push({tier,id,profile:p,softSpotlight,heightFog,dpr:renderer.getPixelRatio(),calls:r.calls,triangles:r.triangles,
      image:renderer.domElement.toDataURL('image/jpeg',.9)});
   }
 }
 return rows;
};
'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
 page.on('console',lambda m:(errors.append(m.text),print('GL ERROR',m.text,flush=True)) if m.type=='error' and 'THREE' in m.text else None)
 def serve(route):
  u=urlparse(route.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return route.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return route.abort()
  if f==repo/'src/main.js':return route.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper)
  route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 page.route('**/*',serve);page.goto('http://localhost/?debug=perf',wait_until='domcontentloaded',timeout=120000)
 print('DOM loaded',flush=True)
 page.wait_for_function('typeof artSmoke==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 print('initialized',flush=True)
 page.locator('#enter-button').tap();page.wait_for_function("document.body.classList.contains('is-touch-playing')")
 print('entered',flush=True)
 page.wait_for_timeout(1200)
 rows=page.evaluate('artSmoke()')
 for row in rows:
  f=out/(row['tier']+'-'+row['id']+'.jpg');f.write_bytes(base64.b64decode(row.pop('image').split(',')[1]));row['file']=f.name
  print(row['tier'],row['id'],row['calls'],row['triangles'],row['softSpotlight'],row['heightFog'],flush=True)
 (out/'results.json').write_text(json.dumps({'rows':rows,'errors':errors},indent=2))
 assert not errors,errors
 assert len(rows)==21 and all(r['softSpotlight'] and r['heightFog'] for r in rows),rows
 assert {r['profile']['localLights'] for r in rows}=={2,4,5}
 assert {r['profile']['textureAnisotropy'] for r in rows}=={1,2,8}
 browser.close()
