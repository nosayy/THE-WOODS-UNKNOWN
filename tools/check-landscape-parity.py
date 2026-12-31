"""Compare the baseline and candidate real world/collision queries, same seeded world."""
from pathlib import Path
from urllib.parse import urlparse
import sys,json
from playwright.sync_api import sync_playwright
base,candidate,three,chrome=map(lambda s:Path(s).resolve(),sys.argv[1:5])
helper=r'''
window.landscapeParity=async()=>{
 const {bridges,wet}=await import('./world/valley.js');
 const {bridgePoint,FISHER_PIER}=await import('./world/water-layout.js');
 const points=[];
 for(let z=-330;z<=390;z+=2)for(let x=-540;x<=540;x+=2)points.push([x,z]);
 for(const b of bridges)for(let u=-14;u<=14;u+=.25)for(let v=-3;v<=3;v+=.25){
 const p=bridgePoint(b,u,v);points.push([p.x,p.z]);}
 const p=FISHER_PIER;
 for(let x=p.minX-2;x<=p.maxX+2;x+=.25)for(let z=p.z-3;z<=p.z+3;z+=.25)points.push([x,z]);
 let hash=2166136261;
 const add=n=>{hash=Math.imul(hash^(n|0),16777619)>>>0;};
 const counts=[0,0,0];
 for(const [x,z] of points){
 const obs=valley.obstacles.contains(x,z),b=isBlocked(x,z),w=wet(x,z);
 counts[0]+=+obs;counts[1]+=+b;counts[2]+=+w;
 add(+obs);add(+b);add(+w);add(Math.round(floorAt(x,z)*1e5));
 }
 const centerline=bridges.map(b=>Array.from({length:105},(_,i)=>bridgePoint(b,-13+i*.25,0)).every(p=>!isBlocked(p.x,p.z)));
 return {points:points.length,hash,counts,centerline,treeMounts:valley.treeMounts};
}
'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 def inspect(repo):
  p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=4;return a;}return random(a);};")
  def serve(r):
   u=urlparse(r.request.url)
   if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:root,rel=three,u.path.split('0.182.0/')[1]
   elif u.hostname=='localhost':root,rel=repo,u.path.lstrip('/') or 'index.html'
   else:return r.abort()
   f=(root/rel).resolve()
   if not f.is_file() or not f.is_relative_to(root):return r.abort()
   if f==repo/'src/main.js':return r.fulfill(body=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+helper,content_type='application/javascript')
   return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  p.route('**/*',serve);p.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('typeof landscapeParity==="function"&&!document.querySelector("#enter-button").disabled',timeout=120000)
  result=p.evaluate('landscapeParity()');assert not errors,errors;p.close();return result
 old,new=inspect(base),inspect(candidate)
 assert old==new,{k:(old[k],new[k]) for k in old if old[k]!=new[k] and k!='treeMounts'}
 assert all(new['centerline']),new['centerline']
 print(json.dumps({**{k:v for k,v in new.items() if k!='treeMounts'},'treeMountCount':len(new['treeMounts']),'exactParity':True}),flush=True)
 b.close()
