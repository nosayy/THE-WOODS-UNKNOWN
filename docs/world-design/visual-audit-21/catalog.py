from pathlib import Path
from urllib.parse import urlparse
import json,base64,time,sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
fixture=Path(__file__).resolve().parent
helper=(fixture/'catalog-fixture.js').read_text()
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
 poses=page.evaluate('auditCatalogPoses()');(out/'poses.json').write_text(json.dumps(poses,indent=2))
 def save(row,name):
  f=out/(name+'.jpg');f.write_bytes(base64.b64decode(row.pop('image').split(',')[1]));row['file']=f.name;rows.append(row)
  (out/'results-partial.json').write_text(json.dumps({'assetReady':prep,'rows':rows,'errors':errors,'issues':issues},indent=2))
  print(name,row.get('calls'),row.get('triangles'),row.get('forestInstances'),row.get('understoryInstances'),flush=True)
 for pose in poses:
  try:
   if pose['blocked']:issues.append({'id':pose['id'],'issue':'staged camera in blocked position; visual only'})
   save(page.evaluate('p=>auditCatalogShot({pose:p})',pose),pose['id']+'-high')
  except Exception as e: issues.append({'id':pose['id'],'issue':str(e)});print('ISSUE',pose['id'],str(e),flush=True)
 # Same-camera presets, recent fixes vs fallback.
 for id in ['spawn','forest-route','camp-rain','room-story','bridge-1','mine-wheel','lumen-main']:
  pose=next(x for x in poses if x['id']==id)
  for tier in ['low','balanced']:
   try:save(page.evaluate('a=>auditCatalogShot(a)',{'pose':pose,'tier':tier}),id+'-'+tier)
   except Exception as e:issues.append({'id':id,'tier':tier,'issue':str(e)})
 # Darkness and actor fixtures are staged only, not a network or AI test.
 for id in ['spawn','camp-rain','room-story','mine-wheel','lumen-main']:
  pose=next(x for x in poses if x['id']==id)
  try:save(page.evaluate('a=>auditCatalogShot(a)',{'pose':pose,'tier':'high','torch':False}),id+'-dark')
  except Exception as e:issues.append({'id':id,'issue':str(e)})
 for actor in ['predator','partner']:
  for d,on in [(3,True),(12,True),(3,False)]:
   try:save(page.evaluate('p=>auditActorShot(p)',{'actor':actor,'distance':d,'torch':on}),f'actor-{actor}-{d}m-'+('on' if on else 'off'))
   except Exception as e:issues.append({'id':actor,'issue':str(e)})
 (out/'results.json').write_text(json.dumps({'assetReady':prep,'rows':rows,'errors':errors,'issues':issues},indent=2));b.close()
