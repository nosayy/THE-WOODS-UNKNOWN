from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import json,sys
repo=Path(__file__).resolve().parents[2];three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome), args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 for mode in ('js','blood','fallback'):
  p=b.new_page(viewport={'width':794,'height':375},has_touch=True,is_mobile=True,device_scale_factor=3);errors=[];wasm=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f.suffix=='.wasm' and f.name=='terrain.wasm':
    wasm.append(str(f.name))
    if mode=='fallback':return r.fulfill(status=404,body='missing')
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve)
  p.goto('http://localhost/?debug=perf&fps=60'+('&blood=1' if mode!='js' else ''),wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function("!document.querySelector('#enter-button').disabled",timeout=120000)
  p.locator('#enter-button').tap(timeout=120000)
  p.wait_for_function("document.body.classList.contains('is-touch-playing')",timeout=120000)
  p.wait_for_timeout(1200)
  print(json.dumps({'mode':mode,'wasmRequests':wasm,'state':p.evaluate('globalThis.woodsBloodTerrain?.()??null'),'errors':errors}),flush=True)
  assert not errors
  if mode=='js':assert not wasm
  elif mode=='blood':assert p.evaluate('woodsBloodTerrain().backend')=='blood-wasm' and p.evaluate('woodsBloodTerrain().calls')>400000
  else:assert p.evaluate('woodsBloodTerrain().backend')=='js'
  p.close()
 b.close()
