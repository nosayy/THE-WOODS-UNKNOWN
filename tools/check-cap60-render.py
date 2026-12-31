"""Actual gameplay loop: 120Hz synthetic callbacks only render 60Hz, full High art."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.capTest=()=>{
 const select=document.querySelector('#graphics-quality');select.value='high';select.dispatchEvent(new Event('change'));
 sceneStarted=true;touchPlaying=true;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const y=floorAt(13,24)+PLAYER_EYE_HEIGHT;
 camera.position.set(13,y,24);camera.lookAt(17,y-.25,3);
 frameCap.reset();
 const before=frameCap.snapshot();
 const pos=camera.position.clone();
 window.renderOnce(0);const first=frameCap.snapshot();const img=renderer.domElement.toDataURL('image/png');
 window.renderOnce(1000/120);const skip=frameCap.snapshot();
 window.renderOnce(1000/60);const second=frameCap.snapshot();
 return {before,first,skip,second,image:img,settings:graphicsSettings.get(),aa:renderer.getContext().getParameter(renderer.getContext().SAMPLES),edge:!!edgeAA,glError:renderer.getContext().getError(),movement:camera.position.distanceTo(pos)};
};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':640,'height':360},has_touch=True,is_mobile=True,device_scale_factor=3);errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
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
 p.route('**/*',serve);p.goto('http://localhost/?debug=perf&aa=sharp&fps=60',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof capTest==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 p.locator('#enter-button').tap()
 p.wait_for_function("document.body.classList.contains('is-touch-playing')")
 r=p.evaluate('capTest()')
 (out/'full-high.png').write_bytes(base64.b64decode(r.pop('image').split(',')[1]))
 print(json.dumps({'result':r,'errors':errors},indent=2))
 assert r['first']['rendered']==r['before']['rendered']+1 and r['skip']['rendered']==r['first']['rendered'] and r['skip']['skipped']==r['first']['skipped']+1 and r['second']['rendered']==r['first']['rendered']+1,r
 assert r['settings']['pixelRatio']==1.25 and r['settings']['vegetationDetail']==2 and r['settings']['weatherDetail']==2,r
 assert r['aa']==0 and not r['edge'] and r['glError']==0 and not errors,r
 b.close()
