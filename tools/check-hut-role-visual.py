"""Same-camera proof of static hut dressing change; no injected lights or artwork.
Run from candidate root: python tools/check-hut-role-visual.py THREE CHROMIUM BASELINE OUT.
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import base64, json, sys
three, chrome, baseline, target=map(lambda p: Path(p).resolve(),sys.argv[1:5]); target.mkdir(parents=True,exist_ok=True)
candidate=Path.cwd()
inject="""
window.captureRoleHuts=()=>{
 const captures=[];
 const ids=['fishers-camp','hut201','hut187','hut1200','village-0','village-1','village-2'];
 for(const id of ids){
  const r=atmosphericRooms.find(room=>room.id===id);
  const x=r.x-.20,z=r.z+1.85;
  if(isBlocked(x,z))throw Error('capture outside free lane: '+id);
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
  camera.lookAt(r.x-1.70,1.30,r.z-1.75);
  entityGroup.visible=false;touchPlaying=false;sceneStarted=true;
  window.renderOnce();
  const {calls,triangles}=renderer.info.render;
  const footprint=Array.from({length:29},(_,i)=>Array.from({length:25},(_,j)=>isBlocked(r.x+(i-14)*.25,r.z+(j-12)*.25)?1:0).join('')).join('');
  captures.push({id,calls,triangles,footprint,image:renderer.domElement.toDataURL('image/jpeg',.92)});
 }
 return captures;
};
"""
results={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox'])
    for tag,root in [('before',baseline),('after',candidate)]:
        page=browser.new_page(has_touch=True,viewport={'width':844,'height':390})
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        def serve(route):
            u=route.request.url
            if u.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'): folder,rel=three,u.split('0.182.0/')[1]
            elif u.startswith('http://localhost/'):folder,rel=root,urlparse(u).path.lstrip('/') or 'index.html'
            else:return route.abort()
            path=(folder/rel).resolve()
            if not path.is_relative_to(folder) or not path.is_file():return route.abort()
            if path==root/'src/main.js':return route.fulfill(content_type='application/javascript',body=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+inject)
            return route.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
        page.route('**/*',serve)
        page.goto('http://localhost/?debug=entity',timeout=120000)
        page.wait_for_function('typeof window.captureRoleHuts==="function"',timeout=120000)
        page.locator('#enter-button').tap()
        rows=page.evaluate('captureRoleHuts')
        for row in rows:
            (target/(tag+'-'+row['id']+'.jpg')).write_bytes(base64.b64decode(row.pop('image').split(',')[1]))
            print(tag,row['id'],row['calls'],row['triangles'],flush=True)
        assert not errors,errors
        results[tag]=rows;page.close()
    browser.close()
for a,b in zip(results['before'],results['after']):
    assert a['id']==b['id'] and a['footprint']==b['footprint'],b['id']
    assert b['calls']<=a['calls'] and b['triangles']<=a['triangles'],(a['id'],a['calls'],b['calls'],a['triangles'],b['triangles'])
(target/'report.json').write_text(json.dumps(results,indent=2))
