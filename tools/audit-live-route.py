from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,json,time
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];out=Path(sys.argv[3]);policy=sys.argv[4] if len(sys.argv)>4 else 'adaptive';seed=int(sys.argv[5]) if len(sys.argv)>5 else 4;difficulty=sys.argv[6] if len(sys.argv)>6 else 'survival'
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page(has_touch=True,viewport={'width':844,'height':390});page.set_default_timeout(120000)
 page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda m:print(m.text,flush=True) if m.text.startswith('AUDIT ') else None)
 page.add_init_script(f"""const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{{if(a instanceof Uint32Array&&a.length===1){{a[0]={seed};return a;}}return random(a);}};""")
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:folder,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':folder,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(folder/rel).resolve()
  if not f.is_relative_to(folder) or not f.is_file():return r.abort()
  if f==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(repo/'tools/audit-live-route.js').read_text())
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 page.route('**/*',serve);page.goto('http://localhost/',wait_until='domcontentloaded');page.wait_for_function("typeof auditLiveRoute==='function' && !document.querySelector('#enter-button').disabled")
 page.locator('#solo-difficulty').select_option(difficulty);page.locator('#enter-button').tap();page.wait_for_function("document.body.classList.contains('is-touch-playing')")
 t=time.monotonic();result=page.evaluate('policy=>auditLiveRoute(policy)',policy);result['wallSeconds']=time.monotonic()-t;result['pageErrors']=errors;out.write_text(json.dumps(result,ensure_ascii=False,indent=2));print('SUMMARY',json.dumps({k:v for k,v in result.items() if k not in ['events','trace','damage']},ensure_ascii=False),flush=True);browser.close()
