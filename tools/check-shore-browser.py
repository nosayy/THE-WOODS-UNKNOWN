"""Inspect river generation and original rendered bank shapes; visual fixtures only."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,json,base64
repo=Path(sys.argv[1]).resolve();three=Path(sys.argv[2]).resolve();chrome=Path(sys.argv[3]).resolve()
out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.inspectRiver=async()=>{
 const {MAP_ROUTES}=await import('./world/map-layout.js');
 const {pixelToWorld}=await import('./world/map-projection.js');
 const {wet,terrain,waterFlowAt,shoreDistance}=await import('./world/valley.js');
 const {WATER_Y}=await import('./world/water-layout.js');
 const {createShoreField,visualWaterAt,shoreWaterHeight}=await import('./world/shore-render.js');
 const field=createShoreField(shoreDistance);
 const rows=[],samples=[];
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;
 const main=MAP_ROUTES.find(x=>x.id==='main-river').centerline.map(p=>pixelToWorld(p.x,p.y));
 for(let i=0;i<main.length-1;i++){
  const a=main[i],b=main[i+1],len=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/len,tz=(b.z-a.z)/len,nx=-tz,nz=tx,x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
  let wetN=0,renderedN=0,wetOnly=0,renderedOnly=0;
  for(let d=-10;d<=10;d+=.25){const px=x+nx*d,pz=z+nz*d,w=wet(px,pz),r=visualWaterAt(field,px,pz);wetN+=+w;renderedN+=+r;wetOnly+=+(w&&!r);renderedOnly+=+(r&&!w);}
  samples.push({segment:i+1,x,z,len,wetApproxWidth:wetN*.25,renderedApproxWidth:renderedN*.25,wetOnlySamples:wetOnly,renderedOnlySamples:renderedOnly,centerDepth:WATER_Y-terrain(x,z),visualCenterY:shoreWaterHeight(shoreDistance(x,z),terrain(x,z)),flow:waterFlowAt(x,z)});
  for(const kind of ['bank','elevated']){
   const cx=x+nx*(kind==='bank'?9:14),cz=z+nz*(kind==='bank'?9:14);
   const cy=kind==='bank'?floorAt(cx,cz)+PLAYER_EYE_HEIGHT:22;
   camera.position.set(cx,cy,cz);camera.lookAt(x+tx*8,kind==='bank'?.1:0,z+tz*8);window.renderOnce();
   const {calls,triangles}=renderer.info.render;rows.push({id:'river-'+(i+1)+'-'+kind,calls,triangles,camera:camera.position.toArray(),image:renderer.domElement.toDataURL('image/jpeg',.91)});
  }
 }
 return {rows,samples};
};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1);err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('typeof inspectRiver==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
 result=p.evaluate('inspectRiver()')
 for x in result['rows']:
  img=x.pop('image');name=x['id']+'.jpg';(out/name).write_bytes(base64.b64decode(img.split(',')[1]));x['imagePath']=name
 result['errors']=err;(out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps({'views':len(result['rows']),'samples':result['samples'],'errors':err},ensure_ascii=False),flush=True);assert not err,err;assert sum(s['renderedOnlySamples'] for s in result['samples'])==0;assert all(r['calls']<=140 and r['triangles']<=60000 for r in result['rows'])
 b.close()
