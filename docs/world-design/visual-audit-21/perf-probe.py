from pathlib import Path
from urllib.parse import urlparse
import json,base64,time,sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
fixture=Path(__file__).resolve().parent
helper=(fixture/'catalog-fixture.js').read_text()+'\n'+(fixture/'perf-fixture.js').read_text()
rows=[];errors=[];issues=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 page=b.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1.6)
 page.add_init_script("localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:'high',brightness:1}));")
 page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'THREE' in m.text else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper)
  r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 page.route('**/*',serve);page.goto('http://localhost/?debug=perf',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function('typeof auditCatalogPrepare==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 prep=page.evaluate('auditCatalogPrepare()');print('READY',prep,flush=True)

 probes=[]
 for name,x,z in [('spawn',0,11),('forest',216,34),('cabin',-56.5,-66),('mine',-32.2,487.4)]:
  for yaw in [0,90,180,270]:
   row=page.evaluate('p=>auditPerfProbe(p)',{'name':name,'x':x,'z':z,'yaw':yaw,'time':40});probes.append(row);print(name,yaw,row['full'],row['shadowDelta'],flush=True)
 (out/'results.json').write_text(json.dumps({'assetReady':prep,'probes':probes,'errors':errors},indent=2));b.close()
