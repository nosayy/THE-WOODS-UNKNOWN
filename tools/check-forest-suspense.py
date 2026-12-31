"""Mobile Chromium regression for the post-discovery forest soundscape.
Usage: python tools/check-forest-suspense.py REPO THREE CHROMIUM OUTPUT
Only the browser test route receives instrumentation; production is untouched.
"""
from pathlib import Path
from urllib.parse import urlparse
import json,sys
from playwright.sync_api import sync_playwright
repo,three,chrome,out=(Path(arg).resolve() for arg in sys.argv[1:5])
out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.auditState=()=>({t:clock.elapsedTime,playing:touchPlaying,portrait:!orientationOverlay.hidden,pause:!pauseMenu.hidden,inventory:inventoryOpen,journal:journalOpen,archive:evidenceArchiveOpen,health:healthSystem.getSnapshot().current,battery:+flashlightCharge.toFixed(5),stamina:staminaSystem.getSnapshot().current,torch:flashlightOn,local:camera.position.toArray(),yaw:camera.rotation.y,entity:entityGroup.position.toArray(),entityVisible:entityGroup.visible,ai:entityAI.getSnapshot(),attack:entityAttackSequence.getSnapshot().phase,seen:entitySeen,misdirection:forestMisdirection.getSnapshot(),model:importedEntity?.holder?.userData?.variant??null,procedural:proceduralEntityParts.some(p=>p.visible),fpsActive:gameplayFrameActive(),audio:audioEngine.context?.state??null,sound:structuredClone(audioEngine.soundStats),input:[joystickX,joystickY,lookPointerId!==null,touchSprint.active],draw:renderer.info.render.calls,tri:renderer.info.render.triangles});
window.auditStep=(n=1,dt=.05,renderLast=true)=>{
 const orig=renderer.render;
 clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};
 try{if(n>1||!renderLast)renderer.render=()=>{};for(let i=0;i<n;i++){if(renderLast&&i===n-1)renderer.render=orig;window.renderOnce();}}
 finally{renderer.render=orig;}return auditState();
};
window.auditStage=(target)=>{
 let x=0,z=11,ex=0,ez=9.7;
 if(target==='calm'){x=.8;z=-16.8;ex=village.x;ez=village.z+5;}
 if(target==='far'){x=.8;z=-16.8;ex=.8;ez=-116.8;}
 if(isBlocked(x,z))throw Error('staged player blocked');
 encounterPacing.reset();roamWaypoint=null;roamRetry=0;resetPredatorBehavior();
 entityPerception.reset();entityDirector.reset();entityAttackSequence.cancel();entityAttackCue.visible=false;
 entityAI.restore({state:target==='near'?'chasing':'roaming',stateTime:0,lostTargetTime:0});
 stalkStarted=stalkSpawned=true;stalkFinished=entityCaught=false;entityGroup.visible=true;
 healthSystem.restore({current:100,max:100});flashlightCharge=100;setFlashlightEnabled(true);
 camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y,z-1);
 hasPreviousSnapshotPosition=false;isGrounded=true;
 entityGroup.position.set(ex,floorAt(ex,ez),ez);entityGroup.lookAt(x,entityGroup.position.y,z);
 return auditState();
};

window.auditSoundGate=()=>{
 const old=audioEngine.playDistantMisdirection.bind(audioEngine),records=[];
 audioEngine.playDistantMisdirection=kind=>{const result=old(kind);records.push({time:clock.elapsedTime,kind,played:result});return result;};
 const states={};
 try{
  auditStage('calm');entitySeen=entityGone=false;forestMisdirection.reset(4);
  states.before=auditState();auditStep(800,.05,false);states.unseen40s=auditState();
  entitySeen=entityGone=true;states.seenStart=auditState();auditStep(1200,.05,false);states.seenAfter60s=auditState();
  return {states,cues:records};
 }finally{audioEngine.playDistantMisdirection=old;}
};
window.foregroundGate=()=>{
 const old=audioEngine.playDistantMisdirection.bind(audioEngine),records=[];
 audioEngine.playDistantMisdirection=kind=>{const result=old(kind);records.push({kind,played:result});return result;};
 const snapshot=()=>forestMisdirection.getSnapshot();
 const tick=(n)=>{for(let i=0;i<n;i++)updateForestSuspense(.1,null);return snapshot();};
 try{
  forestMisdirection.restore({remaining:.1,eventCount:0});
  audioEngine.entityThreat=.8;
  const danger=tick(20);
  audioEngine.entityThreat=0;audioEngine.voiceDuckUntil=0;
  let quiet=tick(179);
  const resumed=tick(1);
  audioEngine.setMixLevels({ambience:0});forestMisdirection.restore({remaining:.1,eventCount:0});
  const muted=tick(20);
  audioEngine.setMixLevels({ambience:1});
  return {danger,quiet,resumed,muted,records};
 }finally{audioEngine.playDistantMisdirection=old;}
};
'''
result={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 def newpage():
  p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==(repo/'src/main.js').resolve():
    return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve)
  p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('typeof auditState==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  p.locator('#enter-button').tap(timeout=30000)
  p.wait_for_function('auditState().playing',timeout=30000)
  p.evaluate('document.fullscreenElement&&document.exitFullscreen()')
  return p,err

 p,err=newpage()
 p.wait_for_function('auditState().audio==="running"',timeout=30000)
 p.wait_for_function('auditState().model!==null',timeout=40000)
 result=p.evaluate('auditSoundGate()')
 states=result["states"]
 before=states["unseen40s"]["misdirection"]["eventCount"]
 after=states["seenAfter60s"]["misdirection"]["eventCount"]
 print("LIVE scene:",before,after,result["cues"],flush=True)
 assert before>=1 and after>before, result
 assert all(c["played"] for c in result["cues"])
 assert all(b["time"]-a["time"]>=17.95 for a,b in zip(result["cues"],result["cues"][1:]))
 p.evaluate("auditStage('calm');auditStep(1)")
 gate=p.evaluate('foregroundGate()')
 print("Foreground and ambience gate:",gate,flush=True)
 assert gate["danger"]["eventCount"]==gate["quiet"]["eventCount"]==0
 assert gate["danger"]["remaining"]>=18
 assert gate["resumed"]["eventCount"]==1 and gate["records"][0]["played"]
 assert gate["muted"]["eventCount"]==0 and gate["muted"]["remaining"]==.1
 assert not err,err
 (out/"sound-probe.json").write_text(json.dumps({"live":result,"foreground":gate},indent=2))
 p.close();b.close()
