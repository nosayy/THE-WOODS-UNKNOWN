"""Real WebGL turn-stage diagnostic. Run from repository: python tools/check-frame-pacing.py THREE CHROMIUM OUT.
The SwiftShader CPU/submit numbers and requestAnimationFrame cadence are diagnostic; not Android FPS.
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,json,time,statistics
root=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];out=Path(sys.argv[3]);out.mkdir(exist_ok=True)
helper=r'''
window.turnProbe=async()=>{
 const rows=[],q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 const realFrame=graphicsSettings.frame;graphicsSettings.frame=()=>{};
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;clock.getDelta=()=>1/60;
 setFlashlightEnabled(true);
 const gl=renderer.getContext();let programKeys=new Set();
 const setup=(x,z)=>{camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y-0.1,z-15);};
 setup(216,34);
 for(let i=0;i<100;i++){valley.update(216,34,4,false,graphicsSettings.get().vegetationDetail,camera);let ready=false;scene.traverse(n=>{if(n.name==='forest-authored-source'&&n.visible)ready=true});if(ready)break;await new Promise(r=>setTimeout(r,80));}
 let stat=null;
 function wrap(obj,key,label){
 const old=obj[key];obj[key]=function(...args){const t=performance.now();try{return old.apply(this,args);}finally{if(stat)stat[label]=(stat[label]||0)+performance.now()-t;}};
 }
 wrap(valley,'update','valley');wrap(valley,'setRainVisual','rain');wrap(valley,'updateWaterReflection','reflection');wrap(renderer,'render','submit');
 window.__sceneRecord=(name,fn)=>{const t=performance.now();try{return fn();}finally{if(stat)stat[name]=(stat[name]||0)+performance.now()-t;}};
 for(const [loc,x,z] of [['forest',216,34],['camp',0,-7],['village',village.x+5,village.z+12]]){
  setup(x,z);clock.elapsedTime=4;window.renderOnce();window.renderOnce();gl.finish();
  programKeys=new Set((renderer.info.programs??[]).map(p=>p.id));
  for(const mode of ['turn']){
   const frames=[];
   let lastTime=performance.now();
   for(let i=0;i<24;i++){
    await new Promise(r=>requestAnimationFrame(r));
    const angle=mode==='turn'?i*.105:0;
    const dx=mode==='walk'?i*.19:0;const dz=mode==='walk'?i*.08:0;
    const xx=x+dx,zz=z+dz,y=floorAt(xx,zz)+PLAYER_EYE_HEIGHT;
    camera.position.set(xx,y,zz);camera.lookAt(xx+Math.sin(angle)*15,y-.1,zz-Math.cos(angle)*15);
    clock.elapsedTime=4+i/60;stat={};const t=performance.now();stat.interval=t-lastTime;lastTime=t;window.renderOnce();stat.cpu=performance.now()-t;gl.finish();stat.total=performance.now()-t;stat.programs=renderer.info.programs?.length??0;const nowPrograms=renderer.info.programs??[];stat.newPrograms=nowPrograms.filter(p=>!programKeys.has(p.id)).map(p=>({name:p.name,type:p.type,key:String(p.cacheKey).slice(-180)}));programKeys=new Set(nowPrograms.map(p=>p.id));
    stat.dc=renderer.info.render.calls;stat.tris=renderer.info.render.triangles;frames.push(stat);stat=null;
   }
   rows.push({loc,mode,frames});console.log('PROBE '+loc+' '+mode+' '+Math.round(Math.max(...frames.map(f=>f.cpu))));
  }
 }
 graphicsSettings.frame=realFrame;return {rows,profile:graphicsSettings.get()};
};'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(has_touch=True,is_mobile=True,viewport={'width':844,'height':390},device_scale_factor=1.6);errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: (errors.append(m.text),print(m.text,flush=True)) if m.type=='error' and 'THREE' in m.text else (print(m.text,flush=True) if m.text.startswith('PROBE ') else None))
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path: d,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':d,rel=root,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(d/rel).resolve()
  if not f.is_file() or not f.is_relative_to(d):return r.abort()
  if f==root/'src/main.js':return r.fulfill(content_type='application/javascript',body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper)
  if f==root/'src/world/valley-scene.js':
   s=f.read_text()
   for call,name in [('updateForest(x, z, deck, range, vegetationDetail, camera);','forest'),('updateUnderstory(x,z,vegetationDetail,deck,camera);','understory'),('shoreScene.update(x,z,vegetationDetail,deck);','shore')]:
    s=s.replace(call,f'if(window.__sceneRecord)window.__sceneRecord("{name}",()=>{call[:-1]});else {call}')
   return r.fulfill(content_type='application/javascript',body=s)
  r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/?debug=perf',wait_until='domcontentloaded')
 t0=time.monotonic();p.wait_for_function('typeof turnProbe==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 print('ready',round(time.monotonic()-t0,2),flush=True)
 result=p.evaluate('turnProbe()');result['errors']=errors;(out/'results.json').write_text(json.dumps(result,indent=2))
 def p95(v):return sorted(v)[int(len(v)*.95)-1]
 for row in result['rows']:
  frames=row['frames'];keys=['interval','programs','cpu','total','valley','forest','understory','shore','rain','reflection','submit','dc','tris']
  print(row['loc'],row['mode'],json.dumps({k:[round(statistics.median([f.get(k,0) for f in frames]),2),round(p95([f.get(k,0) for f in frames]),2),round(max([f.get(k,0) for f in frames]),2)] for k in keys}),flush=True)
 assert not errors,errors
 b.close()
