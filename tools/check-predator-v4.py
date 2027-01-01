"""Mobile Chromium regression for the production predator plus isolated review entry and legacy fallback."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,os
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
checks=[]; errors=[]
extra=r'''
window.predatorLoaded=()=>!!importedEntity;
window.predatorDenFacts=()=>predatorDens.map(p=>({id:p.id,x:p.x,z:p.z,blocked:isBlocked(p.x,p.z),trail:trailDistance(p.x,p.z)}));
window.originalFacts=()=>{let m=importedEntity,skin; m.root.traverse(o=>{if(o.isSkinnedMesh)skin=o});return {variant:m.holder.userData.variant??'original',bones:skin.skeleton.bones.length,clips:m.clips.map(c=>c.name)}};
window.testSaveWrite=async()=>{await saveSystem.save({world:{testVariant:'predator'},player:{testVariant:'predator'}});return await saveSystem.load();};
window.testSaveRead=()=>saveSystem.load();
window.predatorFacts=()=>{
 const model=importedEntity;const list=[];model.root.traverse(n=>{if(n.isSkinnedMesh)list.push(n)});
 const skin=list[0],rootBone=skin.skeleton.bones.find(b=>b.name==='Root');
 const pbr=skin.material;
 const phaseFacts=[];
 for(const phase of ['watching','stalking','chasing','attacking','dead','listening','searching','roaring','staggering','retreating','crawling','turn-left','turn-right','pounce']){
  const viewPhase=phase==='pounce'?'attacking':phase;
  const args={phase:viewPhase,elapsed:0,delta:.05,speed:phase==='chasing'?3.2:1.15,attackClip:phase==='pounce'?'Pounce':'Attack'};
  const startMode=updateEntityVisual(args);
  const state=()=>skin.skeleton.bones.flatMap(b=>[...b.quaternion.toArray(),...b.position.toArray()]);
  const before=state();
  for(let i=0;i<8;i++)updateEntityVisual({...args,elapsed:i*.05});
  const after=state();
  phaseFacts.push({phase,mode:startMode,clip:model.controller.activeName,animated:before.some((v,i)=>Math.abs(v-after[i])>1e-5),root:rootBone.position.toArray()});
 }
 const bounds=new THREE.Box3().setFromObject(model.holder,true);
 return {variant:model.holder.userData.variant??'original',pbr:!!pbr.map&&!!pbr.normalMap&&!!pbr.roughnessMap&&!!pbr.aoMap&&!!pbr.emissiveMap,bones:skin.skeleton.bones.length,clips:model.clips.map(c=>[c.name,c.duration]),geometry:skin.geometry.index.count/3,skinWeights:skin.geometry.attributes.skinWeight.itemSize,fit:model.fit?{scale:model.fit.scale,offset:model.fit.offset.toArray(),size:model.fit.size.toArray()}:null,phaseFacts};
};
window.predatorShowcase=()=>{
 sceneStarted=true;touchPlaying=true;entityGroup.position.set(0,floorAt(0,7),7);entityGroup.visible=true;entityGroup.lookAt(0,entityGroup.position.y,11);camera.position.set(0,PLAYER_EYE_HEIGHT,11);camera.lookAt(0,1.05,7);
 for(let i=0;i<5;i++)updateEntityVisual({phase:'watching',delta:.05,elapsed:i*.05});
 renderer.render(scene,camera);return {visible:importedEntity.holder.visible,triangles:renderer.info.render.triangles};
};
window.predatorFitTest=()=>{
 entityGroup.position.set(0,0,0);entityGroup.rotation.set(0,0,0);const m=importedEntity;const samples=[];for(const name of m.clips.map(c=>c.name)){
  const clip=m.clips.find(a=>a.name===name);m.controller.play(name,{loop:false,clampWhenFinished:true,fadeDuration:0,timeScale:1});
  // Use the canonical fitted static appearance and evaluate direct mixer clip times.
  const act=m.mixer.clipAction(clip);act.setEffectiveTimeScale(1);
  let minW=Infinity,maxW=0,maxY=0,maxReach=0;
  for(let i=0;i<=12;i++){
   act.time=clip.duration*i/12;m.mixer.update(0);m.holder.updateMatrixWorld(true);
   const b=new THREE.Box3().setFromObject(m.holder,true);const sz=b.getSize(new THREE.Vector3());
   minW=Math.min(minW,sz.x);maxW=Math.max(maxW,sz.x);maxY=Math.max(maxY,sz.y);
   maxReach=Math.max(maxReach,Math.abs(b.max.z-entityGroup.position.z));
  }
  samples.push({name,minW,maxW,maxY,maxReach});
 }
 return samples;
};
'''
# Use existing battle scenarios, actual real game prototype code and renderer.
combat_script=(repo/'tools/check-entity-combat.js').read_text()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 def config(page,instrument=False,fallback=False):
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' and not fallback else None)
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:folder,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':folder,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   if fallback and rel=='assets/entities/forest-predator-v4.glb':return r.abort()
   p=(folder/rel).resolve()
   if not p.is_relative_to(folder) or not p.is_file():return r.abort()
   if instrument and p==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=p.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+extra+'\n'+combat_script)
   return r.fulfill(path=p,headers={'Access-Control-Allow-Origin':'*'})
  page.route('**/*',serve)
 if '--skip-viewer' not in sys.argv:
  page=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':390,'height':844},device_scale_factor=1)
  config(page);page.goto('http://localhost/predator-viewer.html')
  page.wait_for_function('!!window.predatorViewer',timeout=40000)
  viewer=page.evaluate("""()=>{const v=window.predatorViewer;let skin;v.model.traverse(o=>{if(o.isSkinnedMesh)skin=o});return {names:v.clips.map(c=>c.name),bones:skin.skeleton.bones.length,triangles:skin.geometry.index.count/3,maps:[skin.material.map,skin.material.normalMap,skin.material.roughnessMap,skin.material.aoMap,skin.material.emissiveMap].every(Boolean),weights:skin.geometry.attributes.skinWeight.itemSize,overflow:document.documentElement.scrollWidth>innerWidth}}""")
  assert len(viewer['names'])==14 and viewer['bones']==51 and viewer['triangles']==49300 and viewer['maps'] and viewer['weights']==4 and not viewer['overflow'],viewer
  for name in viewer['names']:
   page.locator('#clip').select_option(name);page.wait_for_function('(name)=>window.predatorViewer.active.getClip().name===name',arg=name)
  page.locator('#clip').select_option('Attack')
  page.locator('#scrub').evaluate("(el)=>{el.value=1.2;el.dispatchEvent(new Event('input',{bubbles:true}))}")
  page.wait_for_function("document.getElementById('contact').textContent.includes('f36')")
  if '--skip-screenshots' not in sys.argv:page.screenshot(path=str(out/'viewer-attack-mobile.png'),timeout=90000)
  page.locator('#bones').tap();assert page.locator('#bones').get_attribute('aria-pressed')=='true'
  page.locator('#bones').tap();page.locator('#reset').tap()
  print('VIEWER',viewer,flush=True);checks.append({'viewer':viewer})
  page.close()
 context=browser.new_context(has_touch=True,viewport={'width':844,'height':390});game=context.new_page()
 config(game,True);game.goto('http://localhost/predator-test.html?debug=entity')
 game.wait_for_function('window.predatorLoaded?.()',timeout=40000)
 data=game.evaluate('predatorFacts()');print('TEST MODEL',data,flush=True)
 assert data['variant']=='forest-predator-v4' and data['bones']==51 and data['geometry']==49300 and data['pbr'] and len(data['clips'])==14,data
 assert [x['clip'] for x in data['phaseFacts']]==['Idle','Walk','Run','Attack','Death','Listen','Search','Roar','Stagger','Retreat','Crawl','TurnLeft','TurnRight','Pounce'] and all(x['mode']=='rig' and x['animated'] for x in data['phaseFacts']),data
 assert abs(data['fit']['size'][0]-1.00)<.02 and data['fit']['size'][1]<2.08,data
 checks.append({'game_model':data})
 if '--skip-fit' not in sys.argv:
  fit_samples=game.evaluate('predatorFitTest()');print('FIT SAMPLES',fit_samples,flush=True);checks.append({'fit_samples':fit_samples});assert all(r['maxW']<=1.12 and r['maxY']<=2.08 for r in fit_samples if r['name'] in ['Idle','Walk','Run','Attack']),fit_samples
 # Call the same real collision/AI/hunt integration checks used for the old creature.
 combat=game.evaluate('window.checkCombat()');print('COMBAT',combat,flush=True)
 by={r['scenario']:r for r in combat}
 assert by['no stimulus']['moved']>.001 and by['no stimulus']['clip']=='Walk',combat
 assert by['closed cabin']['hp']==100 and by['closed cabin']['z']>2.45,combat
 opened=by['opened cabin'];assert opened['firstAttack']['clip']=='Attack' and 35<=opened['hit']['frame']<=36 and opened['hit']['hp']==65 and opened['recovery']['clip']=='Attack' and opened['hp']==65,combat
 assert by['dodge']['windup'] and by['dodge']['hp']==100 and by['dodge']['maxDistance']>2,combat
 follow=by['follow after first reveal'];release=by['release after attack']
 assert follow['revealed'] and follow['flips']==0 and follow['maxJump']<.4 and follow['distanceMoved']>3 and follow['runInPlace']==0 and follow['hp']==100,combat
 assert release['attacked'] and release['released'] and release['postJump']<.4 and release['postFlips']==0 and release['postDamage']==0 and release['postMoved']>6 and release['hp']==65,combat
 assert by['flashlight pursuit']['lightWindup'] and by['flashlight pursuit']['maxChaseSpeed']>3.65,combat
 assert by['provoked during retreat']['provokedWindup'] and by['provoked during retreat']['provokedDamage'],combat
 assert by['release checkpoint']['restored'] and by['journal pause']['positionUnchanged'],combat
 assert by['body clearance']['bodyDistance']>=.7,combat
 p=by['open momentum pounce'];assert p['windup']['clip']=='Pounce' and p['hit']['clip']=='Pounce' and abs(p['hit']['frame']-30)<.01 and p['hp']==65 and p['maxStep']<.4,p
 w=by['closed window investigation'];assert w['windowPoint'] and w['hp']==100,w
 assert by['witnessed passage']['witnessed'] and by['witnessed passage']['crossedAt'] is not None,combat
 assert by['occupied closing door']['refused'] and not by['occupied closing door']['entityBlocked'],combat
 assert by['close door during windup']['windup'] and by['close door during windup']['closed'] and by['close door during windup']['hp']==100,combat
 checks.append({'combat':combat})
 assert game.evaluate('testSaveWrite()')['world']['testVariant']=='predator'
 game.close()
 # Verify production now uses predator, retains original save DB, and falls back if its GLB cannot be fetched.
 original=context.new_page();config(original,True)
 original.goto('http://localhost/')
 original.wait_for_function('window.predatorLoaded?.()',timeout=30000)
 old=original.evaluate("originalFacts()")
 assert old['variant']=='forest-predator-v4' and old['bones']==51 and len(old['clips'])==14,old
 assert original.evaluate('testSaveRead()') is None
 print('PRODUCTION',old,'isolated test save confirmed',flush=True);checks.append({'production':old,'isolated_save':True});original.close()
 fallback=context.new_page();config(fallback,True,fallback=True);fallback.goto('http://localhost/');fallback.wait_for_function('window.predatorLoaded?.()',timeout=40000)
 legacy=fallback.evaluate('originalFacts()'); assert legacy['variant']=='legacy-entity' and legacy['bones']==52 and len(legacy['clips'])==5,legacy
 print('LEGACY FALLBACK',legacy,flush=True);checks.append({'legacy_fallback':legacy});fallback.close()
 # Real, running mobile game start, without injected simulation.
 live=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1)
 config(live,True);live.goto('http://localhost/?debug=entity')
 live.wait_for_function('window.predatorLoaded?.()&&!document.querySelector("#enter-button").disabled',timeout=120000)
 live.locator('#enter-button').tap();live.wait_for_function('window.predatorLoaded?.()',timeout=40000);live.evaluate('window.renderOnce()')
 assert live.locator('canvas').count()>0
 if '--skip-screenshots' not in sys.argv:live.screenshot(path=str(out/'predator-game-mobile.png'),timeout=90000)
 live.get_by_role('button',name='DEBUG',exact=True).tap();live.get_by_role('button',name='Prirodzená hliadka',exact=True).tap();live.get_by_role('button',name='DEBUG ×',exact=True).tap();live.evaluate('window.renderOnce()')
 if '--skip-screenshots' not in sys.argv:live.screenshot(path=str(out/'predator-game-patrol-mobile.png'),timeout=90000)
 live.get_by_role('button',name='DEBUG',exact=True).tap();live.get_by_role('button',name='Útok spredu',exact=True).tap();live.get_by_role('button',name='DEBUG ×',exact=True).tap();live.evaluate('window.renderOnce()')
 if '--skip-screenshots' not in sys.argv:live.screenshot(path=str(out/'predator-game-attack-mobile.png'),timeout=90000)
 for name in ['Predátor: výpad skokom','Predátor: reakcia na baterku','Predátor: čuchanie a stopa','Predátor: brloh a ústup','Predátor: pri okne chaty']:
  live.get_by_role('button',name='DEBUG',exact=True).tap();live.get_by_role('button',name=name,exact=True).tap();live.get_by_role('button',name='DEBUG ×',exact=True).tap()
  live.evaluate('window.renderOnce()')
 den=live.evaluate('window.predatorDenFacts()'); assert den and all(not p['blocked'] and p['trail']>=3.8 for p in den),den; print('DENS',den,flush=True); checks.append({'dens':den})
 # Module bindings are not global. Export via the injected inspection helper below.
 print('LIVE: mobile entry and canvas OK',flush=True)
 live.close();browser.close()
 print('ERRORS',errors,flush=True);assert not errors,errors
(out/'predator-checks.json').write_text(json.dumps(checks,indent=2))
