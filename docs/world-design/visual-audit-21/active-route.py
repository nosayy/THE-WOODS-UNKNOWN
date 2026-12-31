from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,json,time,base64
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True);policy=sys.argv[4] if len(sys.argv)>4 else 'adaptive';seed=int(sys.argv[5]) if len(sys.argv)>5 else 4;difficulty=sys.argv[6] if len(sys.argv)>6 else 'survival'
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1.6);page.set_default_timeout(120000)
 page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'THREE' in m.text else None);page.add_init_script("localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:'high',brightness:1}));");page.on('console',lambda m:print(m.text,flush=True) if m.text.startswith('AUDIT ') else None)
 page.add_init_script(f"""const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{{if(a instanceof Uint32Array&&a.length===1){{a[0]={seed};return a;}}return random(a);}};""")
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:folder,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':folder,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(folder/rel).resolve()
  if not f.is_relative_to(folder) or not f.is_file():return r.abort()
  if f==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+Path(__file__).with_name('route-fixture.js').read_text())
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 page.route('**/*',serve);page.goto('http://localhost/?debug=perf',wait_until='domcontentloaded');page.wait_for_function("typeof auditLiveRoute==='function' && !document.querySelector('#enter-button').disabled")
 page.locator('#solo-difficulty').select_option(difficulty);page.locator('#enter-button').tap();page.wait_for_function("document.body.classList.contains('is-touch-playing')")
 page.evaluate('auditPrepare()');print('SCANS READY',flush=True)
 frames=[];t=time.monotonic();result=page.evaluate('policy=>auditLiveRoute(policy)',policy);result['wallSeconds']=time.monotonic()-t;result['pageErrors']=errors;
 for i,frame in enumerate(result.pop('frames')):
  name=f'{i:02d}-{frame["stage"].replace(" ","_").replace("/","-")}.jpg';(out/name).write_bytes(base64.b64decode(frame.pop('image').split(',')[1]));frame['file']=name; frames.append(frame)
 result['visualFrames']=frames;(out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('SUMMARY',json.dumps({k:v for k,v in result.items() if k not in ['events','trace','damage','visualFrames']},ensure_ascii=False),flush=True);browser.close()
