"""Staged real-render regression for dielectric water and bounded local reflection.
Usage: python tools/check-water-reflection.py REPO THREE CHROMIUM OUTPUT [--baseline]
The baseline option captures the old build without new visual assertions.
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys,base64,json
repo,three,chrome,out=(Path(arg).resolve() for arg in sys.argv[1:5]);out.mkdir(exist_ok=True,parents=True)
helper=r'''
window.waterArtReady=()=>scene.children.some(o=>(o.material?.name==='woods-ground-litter-gravel'&&o.material.map?.name==='woods-outdoor-forest-scan')||(o.material?.name==='woods-ground-photogrammetry'&&o.material.map?.image?.width>=1024&&o.material.normalMap?.image?.width>=1024));
window.rainArtProof=()=>{
  sceneStarted=true;touchPlaying=false;clock.getDelta=()=>1/60;
  const cases=[["trail",0,11,0,-12,-1.7],["arrival",.8,-16.8,3.2,-11.2,-1.9],
    ["puddle-close",2.1,-21.0,.1,-2.25,-1.5],["camp-clearing",5.6,-29.8,2.9,-5.7,-1.7],["bridge-deck",bridges[0].x,bridges[0].z,-4,-7,-.85],["village",village.x,village.z+12,0,-11,-1.8],
    ["forest",216,34,4,-12,-1.7],["shelter",3.42,-27.5,0,-3.1,-1.1],
    ["cave",-18,485.8,-12,0,-.8]];
  const rows=[];
  for(const [name,x,z,dx,dz,dy] of cases){
    for(const [mode,detail,t] of [["dry",1,4],["low",0,40],["high",2,40]]){
      const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
      camera.position.set(x,y,z);camera.lookAt(x+dx,y+dy,z+dz);
      setFlashlightEnabled(true);clock.elapsedTime=t;
      window.renderOnce();
      const automatic=valley.rainVisualState?.()??null;
      // Test-only visual tier override through actual production methods,
      // and the exact existing weather clock, not a second render pipeline.
      const state=interiorAtmosphere.update(camera,t,null,{detail});
      valley.setRainVisual?.({intensity:state.rain,elapsed:t,cameraX:x,cameraZ:z,rooms:atmosphericRooms,detail});
      const probeBefore=valley.waterReflectionState?.()??null;
      valley.updateWaterReflection?.(renderer,scene,camera,t,detail);
      const probe=valley.waterReflectionState?.()??null;
      renderer.render(scene,camera);
      const {triangles,calls}=renderer.info.render;
      const image=renderer.domElement.toDataURL("image/png");
      let imageOff=null;
      if(mode==="high"&&probe?.active){
        valley.updateWaterReflection(renderer,scene,camera,t,0);
        renderer.render(scene,camera);
        imageOff=renderer.domElement.toDataURL("image/png");
      }
      rows.push({name,mode,detail,t,rain:state.rain,debug:interiorAtmosphere.debug(),triangles,calls,
        automatic,puddles:valley.rainVisualState?.()??null,probeBefore,probe,image,imageOff,probeImage:probe?.active?window.__lastWaterProbe??null:null});
    }
  }
  return rows;
};
window.rainMotionProof=()=>{
  const x=.8,z=-16.8;
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x+3,camera.position.y-1.6,z-10);
  clock.elapsedTime=40;window.renderOnce();
  const rain=interiorAtmosphere.update(camera,40,null,{detail:2,reducedMotion:true});
  valley.setRainVisual({intensity:rain.rain,elapsed:40,cameraX:x,cameraZ:z,rooms:atmosphericRooms,detail:2,reducedMotion:true});
  renderer.render(scene,camera);
  const reduced=valley.rainVisualState();
  clock.elapsedTime=130;window.renderOnce();
  return {reduced,dry:valley.rainVisualState(),rainVisible:interiorAtmosphere.debug().rainVisible};
};
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':640,'height':360},has_touch=True,device_scale_factor=1)
 err=[];p.on('pageerror',lambda e:(err.append(str(e)),print('Page error:',e,flush=True)))
 p.on('console',lambda m:(err.append(m.text),print('Console error:',m.text,flush=True)) if m.type=='error' else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
  elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
  else:return r.abort()
  f=(root/rel).resolve()
  if not f.is_file() or not f.is_relative_to(root):return r.abort()
  if f==(repo/'src/main.js').resolve():
   return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
  if f==(repo/'src/world/water-reflection.js').resolve():
   # Read-only test instrumentation. Save the actual bounded scene target
   # (converted from its linear colour values for a human-readable image).
   code=f.read_text().replace('renderer.render(probe,mirror);', '''renderer.render(probe,mirror);
   {
    const bytes=new Uint8Array(L.width*L.height*4);
    renderer.readRenderTargetPixels(target,0,0,L.width,L.height,bytes);
    const c=document.createElement("canvas");c.width=L.width;c.height=L.height;
    const g=c.getContext("2d"),im=g.createImageData(L.width,L.height);
    for(let y=0;y<L.height;y++)for(let x=0;x<L.width;x++){
     const a=((L.height-y-1)*L.width+x)*4,b=(y*L.width+x)*4;
     for(let k=0;k<3;k++)im.data[b+k]=Math.round(255*Math.pow(bytes[a+k]/255,1/2.2));
     im.data[b+3]=255;
    }
    g.putImageData(im,0,0);window.__lastWaterProbe=c.toDataURL("image/png");
   }''')
   return r.fulfill(body=code,content_type='application/javascript')
  return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve);p.goto('http://localhost/');p.wait_for_function('typeof rainArtProof==="function" && waterArtReady()',timeout=120000)
 rows=p.evaluate('rainArtProof()')
 for row in rows:
  data=row.pop('image');(out/f'{row["name"]}-{row["mode"]}.png').write_bytes(base64.b64decode(data.split(',')[1]))
  off=row.pop('imageOff')
  if off:(out/f'{row["name"]}-{row["mode"]}-probe-off.png').write_bytes(base64.b64decode(off.split(',')[1]))
  tex=row.pop('probeImage')
  if tex:(out/f'{row["name"]}-reflection-target.png').write_bytes(base64.b64decode(tex.split(',')[1]))
  print(row,flush=True)
 motion=None
 if '--baseline' not in sys.argv:
  for row in rows:
   state,automatic=row['puddles'],row['automatic']
   dry=row['mode']=='dry' or row['name']=='cave'
   # 21.0 includes additional authored rocks, buildings and props in the
   # base render; separate reflection pass budget stays unchanged.
   assert row['calls']<=200 and row['triangles']<=120000,row
   probe=row['probe'];previous=row['probeBefore']
   if row['detail']<2 or row['name']=='cave':
    assert not probe['active'] and probe['frames']==previous['frames'],row
   if probe['active']:
    assert probe['width']==256 and probe['height']==144 and probe['triangles']<=15000 and probe['calls']<=23,row
   if row['mode']=='high' and row['name'] in ['puddle-close','bridge-deck']:
    assert probe['active'] and probe['kind']==('water' if row['name']=='bridge-deck' else 'puddle'),row
   assert state['wet']==state['pool']==automatic['wet']==automatic['pool']==(0 if dry else 1),row
   assert row['debug']['rainVisible']==(not dry),row
   if dry:assert row['debug']['rainDrops']==0,row
   else:
    assert row['debug']['rainDrops']==(54 if row['mode']=='low' else 144),row
    assert state['ringLayers']==(1 if row['mode']=='low' else 2),row
    if row['name']=='shelter':assert row['debug']['coveredDrops']>0,row
  for name in set(row['name'] for row in rows):
   same=[row for row in rows if row['name']==name]
   assert len(set(row['triangles'] for row in same))==1,same
  motion=p.evaluate('rainMotionProof()');print('Reduced motion / dry return:',motion,flush=True)
  assert motion['reduced']['wet']==1 and motion['reduced']['ringLayers']==0,motion
  assert motion['dry']['wet']==motion['dry']['pool']==0 and not motion['rainVisible'],motion
 (out/'results.json').write_text(json.dumps({'views':rows,'motion':motion,'errors':err},indent=2))
 assert not err,err
 b.close()
