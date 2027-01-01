"""Actual gameplay paired baseline/fast lighting and static-prop batching from fixed camera poses."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json,base64,io
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
audit="--audit" in sys.argv
repo=Path.cwd()
three,chrome,out=map(lambda p:Path(p).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.lightTest=()=>{
 const select=document.querySelector('#graphics-quality');select.value='high';select.dispatchEvent(new Event('change'));
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const rows=[];
 for(const [id,x,z,tx,tz,dy] of [['spawn',0,11,0,-15,0],['camp',1,-19.8,5.5,-28.6,-.4],['woods',13,24,17,3,-.25],['cabin-out',village.x,village.z+6,village.x,village.z,0],['cabin',village.x-1.85,village.z+1.25,village.x+1.9,village.z+1.15,-.48],['cabin-open',village.x,village.z+4,village.x,village.z,0],['mine',-32.2,487.4,-32.2,489,-.45],['LUMEN',-71.6,487.95,-71.6,486.4,-.1]]){
  if(id==='cabin-open')setCabinDoorVisual('entry',true);
  const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
  camera.position.set(x,y,z);camera.lookAt(tx,y+dy,tz);
  window.renderOnce();
  rows.push({id,fast:localLightFastPath,batches:staticPropDrawsSaved,dc:renderer.info.render.calls,tris:renderer.info.render.triangles,glError:renderer.getContext().getError(),image:renderer.domElement.toDataURL('image/png')});
 }
 return rows;
};
'''
# Run this same script from each checkout for a fixed 13-view cross-build comparison.
if audit:
 helper=helper.replace("['spawn',", """['bank',124,159.15,136,159.15,-1],
 ['river',bridges[0].x,bridges[0].z,bridges[0].x-4,bridges[0].z-7,-.8],
 ['deep',216,34,220,22,-1],['trail',-.5,3,-2,-7,-2.5],
 ['door',village.x-.32,village.z+4.4,village.x-.1,village.z,0],['spawn',""")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 errors=[];results={}
 for mode in (['fast'] if audit else ['legacy','fast']):
  p=b.new_page(viewport={'width':640,'height':360},has_touch=True,is_mobile=True,device_scale_factor=3)
  p.add_init_script('let seed=12345678;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);')
  if '--trace-gl' in sys.argv:
   p.on('console',lambda m:errors.append(m.text[:950]) if 'GL: ' in m.text or 'WebGL: INVALID' in m.text else None)
   p.add_init_script('''{
  const P=WebGL2RenderingContext.prototype;
  const get=P.getError;
  for(const name of ["texImage2D","texSubImage2D","compressedTexImage2D","compressedTexSubImage2D","texStorage2D","bufferSubData","texParameteri","generateMipmap","renderbufferStorage","vertexAttribPointer","copyTexSubImage2D","viewport","pixelStorei"]){
    let original=P[name];
    P[name]=function(...args){
      let prior=get.call(this);
      if(prior)console.warn("GL: prior",prior,name);
      let result=original.apply(this,args);
      let code=get.call(this);
      if(code)console.warn("GL: during",code,name,args.map(v=>v?.width||String(v).slice(0,16)).join(' '),new Error().stack);
      return result;
    };
  }
  }''')
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'THREE' in m.text else None)
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==repo/'src/main.js':
    s=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')
    if mode=='legacy':
     s=s.replace('const localLightFastPath=isTouchDevice&&installLocalLightFastPath(THREE.ShaderChunk);','const localLightFastPath=false;')
     s=s.replace('import {mergeStaticProps} from "./world/static-prop-batch.js";','const mergeStaticProps=()=>0;')
    return r.fulfill(body=s+'\n'+helper,content_type='application/javascript')
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve);p.goto('http://localhost/?debug=perf&aa=sharp&fps=60',wait_until='domcontentloaded',timeout=240000)
  p.wait_for_function('typeof lightTest==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  rows=p.evaluate('lightTest()')
  for r in rows:
   data=base64.b64decode(r.pop('image').split(',')[1]);(out/(r['id']+'-'+mode+'.png')).write_bytes(data)
   assert r['fast']==(mode=='fast') and r['glError']==0,r
   if mode=='fast':assert r['batches']['cabin']>=14 and r['batches']['bunker']>=12,r
  results[mode]=rows;p.close()
 if audit:
  assert not errors,errors
  assert len(results['fast'])==13
  (out/'views.json').write_text(json.dumps(results,indent=2))
  print(json.dumps(results),flush=True)
  b.close()
  sys.exit(0)
 compare=[]
 for a,c in zip(results['legacy'],results['fast']):
  i=a['id'];assert i==c['id']
  diff=ImageChops.difference(Image.open(out/(i+'-legacy.png')).convert('RGB'),Image.open(out/(i+'-fast.png')).convert('RGB'))
  compare.append({'id':i,'meanAbs':ImageStat.Stat(diff).mean,'max':[x[1] for x in diff.getextrema()],'legacyDC':a['dc'],'fastDC':c['dc'],'legacyTris':a['tris'],'fastTris':c['tris']})
 print(json.dumps({'compare':compare,'errors':errors},indent=2))
 assert not errors,errors
 # Independently loaded scene timelines may differ by particles/streaming.
 # The synthetic shader test separately demands exact pixel equality.
 assert all(max(x['meanAbs'])<1.5 for x in compare),compare
 assert any(x['id']=='cabin' and x['legacyDC']-x['fastDC']>=10 for x in compare),compare
 assert any(x['id']=='LUMEN' and x['legacyDC']-x['fastDC']>=8 for x in compare),compare
 b.close()
