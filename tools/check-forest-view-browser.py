"""Real mobile-sized software WebGL: paired full vs directed vegetation submission."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import sys,json,base64,io
repo,three,chrome,out=map(lambda x:Path(x).resolve(),sys.argv[1:5]);out.mkdir(exist_ok=True,parents=True)
helper=r'''
window.forestViewCheck=()=>{
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const rows=[],positions=[[216,34],[0,11]];
 const submitted=()=>{let n=0;scene.traverse(o=>{if(o.isInstancedMesh&&o.visible&&o.material.customProgramCacheKey()?.startsWith('forest-continuous-lod-'))n+=o.count;});return n;};
 for(const [x,z] of positions){
  const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
  for(const heading of [0,5,9,13,35,90,145,180,215,270,325,355,359]){
   const pitch=heading===145?.6:heading===215?-.5:0,a=heading*Math.PI/180;
   camera.position.set(x,y,z);camera.lookAt(x+Math.sin(a)*10,y+Math.tan(pitch)*10,z+Math.cos(a)*10);
   window.renderOnce();
   const start=performance.now();valley.update(x,z,4,false,1,null);const baseUpdate=performance.now()-start;
   renderer.render(scene,camera);const base={...renderer.info.render,instances:submitted(),image:renderer.domElement.toDataURL('image/png')};
   const now=performance.now();valley.update(x,z,4,false,1,camera);const cullUpdate=performance.now()-now;
   renderer.render(scene,camera);const cull={...renderer.info.render,instances:submitted(),image:renderer.domElement.toDataURL('image/png')};
   rows.push({x,z,heading,pitch,baseUpdate,cullUpdate,base,cull});
  }
 }
 // Sequential fast turn, no baseline reset between cull refreshes. Compare
 // cached incremental culling to a forced full redraw at each heading.
 const [x,z]=positions[0],y=floorAt(x,z)+PLAYER_EYE_HEIGHT,rapid=[];
 valley.update(x,z,4,false,1,null);
 for(let angle=0;angle<=360;angle+=5){
   const a=angle*Math.PI/180;camera.position.set(x,y,z);camera.lookAt(x+Math.sin(a)*10,y,z+Math.cos(a)*10);
   const started=performance.now();valley.update(x,z,4,false,1,camera);
   rapid.push({angle,updateMs:performance.now()-started,instances:submitted()});
 }
 return {rows,rapid};
}
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('typeof forestViewCheck==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 result=p.evaluate('forestViewCheck()')
 for i,r in enumerate(result['rows']):
  ims=[]
  for key in ['base','cull']:
   data=base64.b64decode(r[key].pop('image').split(',')[1]);ims.append(Image.open(io.BytesIO(data)).convert('RGB'))
   if r['heading'] in [0,90,180,270]: (out/f"{i:02}-{key}.png").write_bytes(data)
  diff=ImageChops.difference(*ims)
  # Image identity means moving the submission cone did not remove a pixel.
  r['pixelDiff']=sum(x for x in diff.histogram()[1:256])+sum(diff.histogram()[257:512])+sum(diff.histogram()[513:])
 result['errors']=errors;(out/'results.json').write_text(json.dumps(result,indent=2))
 assert not errors,errors
 assert all(r['pixelDiff']==0 for r in result['rows']),[r['pixelDiff'] for r in result['rows']]
 assert all(r['cull']['instances']<=r['base']['instances'] for r in result['rows'])
 print(json.dumps({'views':len(result['rows']),'rapid':len(result['rapid']),'sumBaseTris':sum(r['base']['triangles'] for r in result['rows']),'sumCullTris':sum(r['cull']['triangles'] for r in result['rows']),'sumBaseInstances':sum(r['base']['instances'] for r in result['rows']),'sumCullInstances':sum(r['cull']['instances'] for r in result['rows']),'maxCullUpdateMs':max(r['cullUpdate'] for r in result['rows']),'rapidMaxMs':max(r['updateMs'] for r in result['rapid']),'errors':errors},indent=2))
 b.close()
