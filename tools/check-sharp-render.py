"""Sharp AA0 profile, real renderer governor and paired scene capture."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.sharpTest=()=>{
 const select=document.querySelector('#graphics-quality');select.value='high';select.dispatchEvent(new Event('change'));
 let time=0;graphicsSettings.frame(time,false);graphicsSettings.frame(time,true);
 const sample=()=>({ratio:renderer.getPixelRatio(),width:renderer.domElement.width,height:renderer.domElement.height,settings:graphicsSettings.get()});
 const initial=sample();
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const y=floorAt(13,24)+PLAYER_EYE_HEIGHT;
 camera.position.set(13,y,24);camera.lookAt(17,y-.25,3);
 window.renderOnce();const before=renderer.domElement.toDataURL('image/png');
 graphicsSettings.frame(time,false);graphicsSettings.frame(time,true);
 for(let i=0;i<96;i++)graphicsSettings.frame(time+=i%8===0?26:14,true);
 const middle=sample();
 for(let i=0;i<96;i++)graphicsSettings.frame(time+=i%8===0?26:14,true);
 const rescue=sample();window.renderOnce();
 const after=renderer.domElement.toDataURL('image/png');
 return {initial,middle,rescue,before,after,aa:renderer.getContext().getParameter(renderer.getContext().SAMPLES),edge:!!edgeAA,glError:renderer.getContext().getError()};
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
 p.route('**/*',serve);p.goto('http://localhost/?debug=perf&aa=sharp',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof sharpTest==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 r=p.evaluate('sharpTest()')
 for key in ['before','after']:(out/(key+'.png')).write_bytes(base64.b64decode(r.pop(key).split(',')[1]))
 print(json.dumps({'result':r,'errors':errors},indent=2))
 assert [r[k]['ratio'] for k in ['initial','middle','rescue']]==[1.25,1.15,.96],r
 assert r['initial']['width']>r['middle']['width']>r['rescue']['width'],r
 assert all(r[k]['settings']['vegetationDetail']==1 and r[k]['settings']['weatherDetail']==1 and r[k]['settings']['reflectionDetail']==1 for k in ['initial','middle','rescue']),r
 assert r['aa']==0 and not r['edge'] and r['glError']==0 and not errors,r
 b.close()
