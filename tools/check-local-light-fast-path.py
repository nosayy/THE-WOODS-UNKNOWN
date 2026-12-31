"""Actual WebGL A/B: same illuminated materials, count executed local BRDF calls."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json
from playwright.sync_api import sync_playwright
repo=Path.cwd()
three=Path(sys.argv[1]).resolve();chrome=sys.argv[2]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page();errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'THREE' in m.text else None)
 def serve(r):
  u=urlparse(r.request.url)
  if u.path=='/':return r.fulfill(content_type='text/html',body='<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>')
  f=three/u.path.removeprefix('/three/') if u.path.startswith('/three/') else repo/u.path.lstrip('/')
  return r.fulfill(path=f) if f.is_file() else r.abort()
 p.route('**/*',serve);p.goto('http://localhost/')
 result=p.evaluate("""async()=>{
  const T=await import('three'),{installSoftSpotlight}=await import('/src/world/visual-lighting.js'),{installLocalLightFastPath}=await import('/src/world/local-light-fast-path.js');
  const chunks=T.ShaderChunk;installSoftSpotlight(chunks);
  const old={lights_pars_begin:chunks.lights_pars_begin,lights_fragment_begin:chunks.lights_fragment_begin};
  const W=256,H=128,call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const marker='#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
  function draw(fast,instrument){
   Object.assign(chunks,old);
   if(fast&&!installLocalLightFastPath(chunks))throw Error('pinned shader patch rejected');
   if(instrument){
    const s=chunks.lights_fragment_begin.split(marker);
    s[0]=s[0].replace('IncidentLight directLight;','IncidentLight directLight; float woodsCount=0.0;').replaceAll(call,'woodsCount += 1.0; '+call);
    chunks.lights_fragment_begin=s.join(marker);
   }
   const r=new T.WebGLRenderer({antialias:false});r.setSize(W,H);r.toneMapping=T.ACESFilmicToneMapping;r.outputColorSpace=T.SRGBColorSpace;
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,6,-6,.1,100);camera.position.set(0,0,20);camera.lookAt(0,0,0);
   scene.add(new T.HemisphereLight(0xccccff,0x998866,.3));
   const moon=new T.DirectionalLight(0xbbd8ff,.4);moon.position.set(5,3,7);scene.add(moon);
   const mats=[new T.MeshStandardMaterial({color:0x807566,roughness:.7,metalness:.1}),new T.MeshPhysicalMaterial({color:0x556b74,roughness:.6,clearcoat:.6,sheen:.5,sheenColor:0x987567}),new T.MeshStandardMaterial({color:0x779077,roughness:.35,metalness:.4})];
   for(let i=0;i<3;i++){const m=mats[i];if(instrument)m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\\n gl_FragColor=vec4(woodsCount/8.,0.,0.,1.);');};
    const panel=new T.Mesh(new T.PlaneGeometry(8,12),m);panel.position.x=(i-1)*8;scene.add(panel);
   }
   const points=[[-7,1,3,12,6],[4,-3,3,9,5],[-32,0,3,10,5],[0,0,3,0,12],[0,5,3,0,6],[10,4,3,8,4]];
   for(const [x,y,z,i,range] of points){const l=new T.PointLight(0xffc48a,i,range,2);l.position.set(x,y,z);scene.add(l);}
   const spot=new T.SpotLight(0xfff0d7,140,10,.48,.9,2);spot.position.set(-2,1,4);spot.target.position.set(-2,1,0);scene.add(spot,spot.target);
   const off=new T.SpotLight(0xffffff,0,10,.6,1,2);off.position.set(3,0,4);scene.add(off,off.target);
   r.render(scene,camera);const gl=r.getContext(),a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);
   const err=gl.getError();r.dispose();return {a,err};
  }
  const a=draw(false,false),b=draw(true,false),base=draw(false,true),fast=draw(true,true);
  let mae=0,max=0,baseCalls=0,fastCalls=0;
  for(let i=0;i<a.a.length;i+=4){for(let c=0;c<3;c++){const d=Math.abs(a.a[i+c]-b.a[i+c]);mae+=d;max=Math.max(max,d);}baseCalls+=Math.round(base.a[i]*8/255);fastCalls+=Math.round(fast.a[i]*8/255);}
  Object.assign(chunks,old);
  return {mae:mae/(W*H*3),max,baseCalls,fastCalls,removedPercent:100*(1-fastCalls/baseCalls),errors:[a.err,b.err,base.err,fast.err]};
 }""")
 print(json.dumps({'result':result,'browserErrors':errors},indent=2))
 assert result['max']<=1 and result['mae']<.01 and result['baseCalls']==256*128*8 and result['fastCalls']<result['baseCalls']*.30 and result['fastCalls']>0 and result['errors']==[0,0,0,0] and not errors,result
 b.close()
