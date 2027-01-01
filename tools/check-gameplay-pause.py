"""Real mobile viewport + actual game frame regression, deterministic 50 ms steps.
Usage: python tools/check-gameplay-pause.py THREE CHROMIUM
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
helper=r'''
window.qaState=()=>({playing:touchPlaying,portrait:!orientationOverlay.hidden,pause:!pauseMenu.hidden,journal:journalOpen,notebookCollected,health:healthSystem.getSnapshot().current,battery:+flashlightCharge.toFixed(5),player:camera.position.toArray(),predator:entityGroup.position.toArray(),ai:entityAI.getSnapshot().state,phase:entityAttackSequence.getSnapshot().phase,active:gameplayFrameActive()});
window.qaStep=(n)=>{const render=renderer.render;clock.getDelta=()=>{clock.elapsedTime+=.05;return .05;};try{renderer.render=()=>{};for(let i=0;i<n;i++)window.qaFrame();}finally{renderer.render=render;}return qaState();};
window.qaStage=()=>{const x=0,z=11,ex=0,ez=9.7;
  encounterPacing.reset();roamWaypoint=null;roamRetry=0;resetPredatorBehavior();
  entityPerception.reset();entityDirector.reset();entityAttackSequence.cancel();entityAttackCue.visible=false;
  entityAI.restore({state:'chasing',stateTime:0,lostTargetTime:0});
  stalkStarted=stalkSpawned=true;stalkFinished=entityCaught=false;entityGroup.visible=true;
  healthSystem.restore({current:100,max:100});flashlightCharge=100;setFlashlightEnabled(true);
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y,z-1);
  hasPreviousSnapshotPosition=false;isGrounded=true;
  entityGroup.position.set(ex,floorAt(ex,ez),ez);entityGroup.lookAt(x,entityGroup.position.y,z);
  return qaState();
};
window.qaJournal=()=>{camera.position.set(2.35,floorAt(2.35,-25.35)+PLAYER_EYE_HEIGHT,-25.35);camera.lookAt(2.35,camera.position.y,-26.35);return openJournal();};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.qaFrame=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('typeof qaState==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 p.set_viewport_size({'width':390,'height':844})
 p.wait_for_function('qaState().portrait')
 p.evaluate('document.querySelector("#enter-button").click()')
 assert not p.evaluate('qaState().playing') and p.locator('#orientation-overlay').is_visible()
 p.set_viewport_size({'width':844,'height':390})
 p.wait_for_function('!qaState().portrait')
 p.locator('#enter-button').tap(timeout=30000)
 p.wait_for_function('qaState().playing')
 p.evaluate('document.fullscreenElement&&document.exitFullscreen()')
 # Real exposed, stationary player is damaged in landscape: positive control.
 p.evaluate('qaStage();qaStep(1)');control=p.evaluate('qaStep(40)')
 assert control['health']<100,control
 # Open the actual journal and read for one full minute; no resource loss.
 p.evaluate('qaStage();qaJournal()');before=p.evaluate('qaState()')
 assert before['journal'],before
 after=p.evaluate('qaStep(1200)')
 failures=[]
 if after['battery']!=before['battery']:failures.append(('journal drain',before['battery'],after['battery']))
 if after['health']!=before['health'] or after['predator']!=before['predator']:failures.append(('journal threat',before,after))
 # A rotation while reading must keep the actual journal and its progress open.
 p.set_viewport_size({'width':390,'height':844});p.wait_for_function('qaState().portrait')
 modal=p.evaluate('qaStep(160)')
 if not modal['journal'] or modal['battery']!=before['battery']:failures.append(('portrait journal',modal))
 p.set_viewport_size({'width':844,'height':390});p.wait_for_function('!qaState().portrait')
 assert p.evaluate('qaState().journal')
 # Browser interruption while a note is open must not mark the clue read.
 # Exercise the actual app blur listener; native Android lifecycle is separate.
 p.evaluate("window.dispatchEvent(new Event('blur'))")
 interrupted=p.evaluate('qaState()')
 if not interrupted['journal'] or interrupted['notebookCollected'] or interrupted['playing'] or not interrupted['pause']:
  failures.append(('blur auto-reads journal / UI state',interrupted))
 if interrupted['journal']:p.locator('#journal-close-button').click()
 assert p.evaluate('qaState().notebookCollected')
 # Existing pause and inventory remain frozen.
 if not p.evaluate('qaState().pause'):p.locator('#pause-button').tap()
 paused=p.evaluate('qaState()')
 assert p.evaluate('qaStep(1200)')['battery']==paused['battery']
 p.locator('#inventory-button').tap();assert p.evaluate('qaStep(1200)')['battery']==paused['battery']
 p.locator('#inventory-close-button').tap();p.locator('#resume-button').tap()
 # Actual viewport rotation: freeze world and clear controls until user taps resume.
 p.evaluate('qaStage();qaStep(1)');p.set_viewport_size({'width':390,'height':844})
 p.wait_for_function('qaState().portrait')
 if not p.locator('[data-orientation-solo]').is_visible() or p.locator('[data-orientation-coop]').is_visible():failures.append(('orientation message',p.locator('#orientation-overlay').inner_text()))
 portrait=p.evaluate('qaState()');after=p.evaluate('qaStep(160)')
 if after['health']!=portrait['health'] or after['battery']!=portrait['battery'] or after['predator']!=portrait['predator']:failures.append(('portrait threat/resource',portrait,after))
 p.set_viewport_size({'width':844,'height':390});p.wait_for_function('!qaState().portrait')
 resumed=p.evaluate('qaState()')
 if resumed['playing'] or not resumed['pause']:failures.append(('unsafe auto resume',resumed))
 if not failures:
  p.locator('#resume-button').tap();assert p.evaluate('qaState().playing')
  after_resume=p.evaluate('qaStep(40)');assert after_resume['health']<100,after_resume
 assert not errors,errors
 print('Failures:',failures,flush=True)
 assert not failures,failures
 print('PASS: active damage control, solo journal 60 seconds, portrait 8 seconds, explicit resume and resumed damage',flush=True)
 b.close()
