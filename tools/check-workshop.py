"""Actual mobile browser interaction, route walking, hide and checkpoint."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import sys
three=Path(sys.argv[1]).resolve();project=Path.cwd();errors=[]
prefix='interior-workshop-'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2],args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(has_touch=True,viewport={'width':640,'height':360})
 p.on('pageerror',lambda e: errors.append(str(e)))
 def serve(r):
  url=r.request.url
  if url.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'): folder,rel=three,url.split('0.182.0/')[1]
  elif url.startswith('http://localhost/'): folder,rel=project,urlparse(url).path.lstrip('/') or 'index.html'
  else:return r.abort()
  path=(folder/rel).resolve()
  if not path.is_relative_to(folder) or not path.is_file():return r.abort()
  if path==project/'src/main.js':
   code=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')
   code+='\n'+(project/'tools/check-workshop-browser.js').read_text()+'\n'+(project/'tools/check-hiding-browser.js').read_text()
   return r.fulfill(content_type='application/javascript',body=code)
  return r.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve)
 if "--seed-only" in sys.argv:
  p.add_init_script("""const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=4;return a;}return random(a);};""")
 p.goto('http://localhost/?debug=entity' if '--lab24' in sys.argv else 'http://localhost/')
 p.wait_for_function('typeof window.workshopPlace==="function"',timeout=120000)
 p.wait_for_function('!document.querySelector("#enter-button").disabled',timeout=120000)
 p.locator('#enter-button').tap()
 if "--lab24" in sys.argv:
  p.wait_for_function('document.body.classList.contains("is-touch-playing")')
  for title in ['Páska 01 · hodiť na veko','Dielňa · skúška závory']:
   p.get_by_role('button',name='DEBUG',exact=True).tap()
   p.get_by_role('button',name=title,exact=True).tap()
   assert p.get_by_role('button',name='DEBUG',exact=True).is_visible()
   if title.startswith('Páska'):p.locator('#stone-button').tap()
   facts=p.evaluate('lab24Result',title.startswith('Páska'));print(title,facts,flush=True)
   if title.startswith('Páska'):assert facts['ring']>0 and facts['spent']==1
   else:assert facts['warning'] and not facts['closed']
  assert not errors,errors
  b.close();sys.exit(0)
 if "--reels" in sys.argv:
  for round in range(2):
   for i in [3,0,2,1]:
    row=p.evaluate("reelCheck",i);print(row,flush=True)
    assert row['id'] and row['visible'] and row['sideB']==bool(round)
    p.locator('#interaction-button').tap()
    assert p.locator('#journal-overlay').is_visible()
    p.locator('#journal-close-button').tap()
    assert not p.evaluate('workshopFacts().notebook')
   if round==0:p.evaluate('reelReturn()')
  result=p.evaluate('reelThrow()');print(result,flush=True)
  assert result.get('started',0)>2 and result['tail']==0 and result['spent']==1 and result['queued']==1 and result['final']==2 and not errors,errors
  b.close();sys.exit(0)
 if "--latch" in sys.argv:
  assert p.evaluate("refugePatrol()")==dict(waiting=True,route=None,phase="listening")
  frames=p.evaluate("testLatch()");print(frames,flush=True)
  assert all(f["warning"] and f["closed"] for f in frames[1:3]) and not frames[-1]["closed"] and frames[-1]["bar"]<.1 and not errors,errors
  b.close();sys.exit(0)
 def use(name,enabled=True,exact=False):
  id=name if exact else prefix+name
  at=p.evaluate('workshopPlace',{'id':id,'enabled':enabled})
  assert at['id']==id and at['disabled']!=enabled,at
  if enabled:p.locator('#interaction-button').tap()
  facts=p.evaluate('workshopRefresh()')
  print(name,at,facts,flush=True)
  return facts
 if "--seed-only" in sys.argv:
  assert use('floorboard')['note'];assert use('note')['journal'];p.locator('#journal-close-button').tap()
  assert use('workshop-cellar-in',exact=True)['cellar']
  first=p.evaluate('workshopCellarFacts()')
  assert first['profile']['seed']==4 and first['batteryTarget']['x']>first['medkitTarget']['x'],first
  for kind in ['battery','medkit']:
   assert first[kind]['visible'] and abs(first[kind]['x']-first[kind+'Target']['x'])<1e-8 and abs(first[kind]['z']-first[kind+'Target']['z'])<1e-8,first
  for kind in ['battery','medkit']:assert use('interior-cellar-'+kind,exact=True)['state']['interior-cellar-'+kind]
  collected=p.evaluate('workshopCellarFacts()');assert not collected['battery']['visible'] and not collected['medkit']['visible'] and collected['inventory']!=first['inventory'],collected
  assert not use('workshop-cellar-out',exact=True)['cellar'];assert use('workshop-cellar-in',exact=True)['cellar']
  reentered=p.evaluate('workshopCellarFacts()');assert reentered==collected,(collected,reentered)
  p.evaluate('workshopSaveSeed()');p.reload(wait_until='domcontentloaded');p.wait_for_function('typeof window.workshopCellarFacts==="function" && !document.querySelector("#enter-button").disabled',timeout=120000)
  p.locator('#continue-button').tap();p.wait_for_function('workshopFacts().cellar',timeout=120000)
  restored=p.evaluate('workshopCellarFacts()');assert restored==collected,(restored,collected)
  print('Seed 4 swapped visible supplies and exact targets, both collected once, backtracking and actual IndexedDB Continue preserved profile/flags/inventory',flush=True)
  assert not errors,errors;b.close();sys.exit(0)
 assert use('power',False)['lamp']==0
 assert use('barricade',False)['rear']
 assert use('cupboard')['cupboard']>.2
 assert use('cupboard')['cupboard']<-.2
 assert use('drawer')['state'][prefix+'drawer']
 assert use('fuse')['state'][prefix+'fuse']
 assert use('power')['lamp']>0
 assert use('floorboard')['note']
 assert use('note')['journal']
 p.locator('#journal-close-button').tap()
 assert not p.evaluate('workshopFacts()')['notebook'] and p.evaluate('workshopFacts()')['quest']=='find_notebook'
 assert use('floorboard')['note']==False
 assert use('exit')['rear']==False
 assert use('barricade')['front']
 # Collision actively blocks normal movement at the closed front; open rear
 # alternative is walked through in normal movement.
 front=p.evaluate("workshopWalk('front')");rear=p.evaluate("workshopWalk('rear')")
 print('physical walk',front,rear,flush=True)
 assert front['offset']<2.2 and rear['offset']<-3.3,(front,rear)
 result=p.evaluate('workshopRestore()')
 assert result['ok'] and result['before']==result['after'] and result['facts']['front'] and not result['facts']['rear'],result
 assert use('barricade')['front']==False
 assert use('exit')['rear']
 assert use('workshop-cellar-in',exact=True)['cellar']
 walk=p.evaluate('shelterWalk','cellar');assert walk['inside'] and walk['offset']>2.3 and not walk['blocked'],walk
 before=p.evaluate('workshopFacts()')['items']
 assert use('interior-cellar-battery',exact=True)['state']['interior-cellar-battery']
 assert use('interior-cellar-medkit',exact=True)['state']['interior-cellar-medkit']
 after=p.evaluate('workshopFacts()')['items'];assert before!=after
 assert p.evaluate('workshopRestore()')['facts']['cellar']
 assert not use('workshop-cellar-out',exact=True)['cellar']
 assert use('ranger-attic-in',exact=True)['attic']
 walk=p.evaluate('shelterWalk','attic');assert walk['inside'] and walk['offset']>1.3 and not walk['blocked'],walk
 assert use('interior-attic-note',exact=True)['journal']
 p.locator('#journal-close-button').tap()
 assert not p.evaluate('workshopFacts()')['notebook']
 assert p.evaluate('workshopRestore()')['facts']['attic']
 assert not use('ranger-attic-out',exact=True)['attic']
 assert p.evaluate('hidePlace','hide-workshop-bench')=='hide-workshop-bench'
 p.locator('#interaction-button').tap();hidden=p.evaluate('hideFrames(18)')
 assert hidden['state']=='hidden' and hidden['spot']=='hide-workshop-bench' and not hidden['torch'],hidden
 p.locator('#interaction-button').tap();left=p.evaluate('hideFrames(18)')
 assert left['state']==None,left
 print('Workshop hiding and exit',hidden,left,flush=True)
 windows=p.evaluate('workshopWindowFacts()');print('Window rays',windows,flush=True)
 assert all(w['collision'] and w['visible'] for w in windows),windows
 safety=p.evaluate('workshopShelterSafety()');print('Shelter safety',safety,flush=True)
 assert all(safety.values()),safety
 jump=p.evaluate('workshopShelterJump()'); assert jump['grounded'] and jump['peak']<1.70,jump
 if len(sys.argv)>3:
  import base64
  photos=Path(sys.argv[3]);photos.mkdir(parents=True,exist_ok=True)
  for scene in ['workshop','cellar','attic']:
   result=p.evaluate('workshopPhoto',scene)
   print('Render',scene,result['metrics'],flush=True)
   assert 0<result['metrics']['calls']<=140 and 0<result['metrics']['triangles']<=60000,result['metrics']
   (photos/(scene+'.jpg')).write_bytes(base64.b64decode(result['image'].split(',')[1]))
 assert not errors,errors
 b.close()
