"""Paired actual 640x360 scene/circuit proof, no extra lights or fixtures except
 the game's own isolated Debug LUMEN setup. Run from candidate root:
 python tools/check-lumen-art-paired.py THREE CHROMIUM BASELINE OUT
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import base64,json,sys
three,chrome,baseline,target=map(lambda p:Path(p).resolve(),sys.argv[1:5]);target.mkdir(parents=True,exist_ok=True)
candidate=Path.cwd()
inject='''
window.lumenVisualSnapshot=(id)=>{
 const views={
  office:[-53.6,485.8,-4,2,-.3],
  evacuation:[-56.0,485.8,0,-3,-.25],
  service:[-66,485.8,-10,0,0],
  module:[-68.7,487.5,0,1.2,-.55],
  socket:[-74.7,484.5,0,-1.2,-.36],
  observation:[-68.7,484.5,0,-1.3,-.48],
  console:[-75.4,485.1,0,-2,-.2],
  screen:[-75.5,485.8,-1.5,0,.05],
 };
 const [x,z,dx,dz,dy]=views[id];
 const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
 camera.position.set(x,y,z);camera.lookAt(x+dx,y+dy,z+dz);
 clock.getDelta=()=>1/60;clock.elapsedTime=4;entityGroup.visible=false;touchPlaying=false;sceneStarted=true;
 setFlashlightEnabled(true);window.renderOnce();
 const {calls,triangles}=renderer.info.render;
 return {id,calls,triangles,state:lumenFacts().state,archive:lumenFacts().archive,image:renderer.domElement.toDataURL('image/jpeg',.92)};
};
window.lumenOccupancy=()=>Array.from({length:69},(_,i)=>Array.from({length:17},(_,j)=>isBlocked(-78+i*.5,481.8+j*.5)?1:0).join('')).join('');
'''
results={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    for tag,root in [('before',baseline),('after',candidate)]:
        page=browser.new_page(has_touch=True,viewport={'width':640,'height':360});errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def serve(route):
            u=route.request.url
            if u.startswith('https://cdn.jsdelivr.net/npm/three@0.182.0/'): folder,rel=three,u.split('0.182.0/')[1]
            elif u.startswith('http://localhost/'):folder,rel=root,urlparse(u).path.lstrip('/') or 'index.html'
            else:return route.abort()
            path=(folder/rel).resolve()
            if not path.is_relative_to(folder) or not path.is_file():return route.abort()
            if path==root/'src/main.js':return route.fulfill(content_type='application/javascript',body=path.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(root/'tools/check-lumen-browser.js').read_text()+'\n'+inject)
            return route.fulfill(path=path,headers={'Access-Control-Allow-Origin':'*'})
        page.route('**/*',serve)
        page.goto('http://localhost/?debug=entity',timeout=120000)
        page.wait_for_function('typeof window.lumenVisualSnapshot==="function"',timeout=120000)
        page.locator('#enter-button').tap()
        page.get_by_role('button',name='DEBUG',exact=True).tap()
        page.get_by_role('button',name='LUMEN: servisná hádanka',exact=True).tap()
        page.get_by_role('button',name='DEBUG ×',exact=True).tap()
        grid=page.evaluate('lumenOccupancy()');rows=[]
        def shot(view,desc=None):
            row=page.evaluate('lumenVisualSnapshot',view)
            label=desc or view
            (target/(tag+'-'+label+'.jpg')).write_bytes(base64.b64decode(row.pop('image').split(',')[1]))
            row['id']=label;rows.append(row);print(tag,label,row['calls'],row['triangles'],flush=True)
        def action(id,allowed=True):
            f=page.evaluate('lumenPlace',id)
            assert f['selected']==id and not f['blocked'] and f['disabled']!=allowed,f
            if allowed:page.locator('#interaction-button').tap()
            return page.evaluate('lumenFacts()')
        action('bunker-power-console',False)
        action('lumen-module-socket',False)
        for view in ['office','evacuation','service','module','socket','observation','screen']:shot(view)
        assert action('lumen-module')['state']['moduleRecovered']
        assert action('lumen-route-quiet')['state']['route']=='quiet'
        assert action('lumen-module-socket')['state']['moduleMounted']
        shot('socket','installed');shot('console','console-ready')
        powered=action('bunker-power-console');assert powered['state']['powered'] and powered['archive'],powered
        shot('service','powered');shot('screen','screen-powered')
        assert not errors,errors
        results[tag]={'rows':rows,'grid':grid,'powered':powered};page.close()
    browser.close()
assert results['before']['grid']==results['after']['grid']
(target/'report.json').write_text(json.dumps(results,indent=2))
for a,b in zip(results['before']['rows'],results['after']['rows']):
    assert a['id']==b['id'] and a['state']==b['state'] and a['archive']==b['archive'],(a,b)
    # Localized label/rail visibility can change frustum draw counts by a few
    # calls. Enforce the established absolute 140 / 60k dry scene budget,
    # a small per-view draw-count allowance, and no triangle regression.
    assert b['calls']<=140 and b['triangles']<=60000,(b['id'],b['calls'],b['triangles'])
    assert b['calls']<=a['calls']+5 and b['triangles']<=a['triangles'],(a['id'],a['calls'],b['calls'],a['triangles'],b['triangles'])
