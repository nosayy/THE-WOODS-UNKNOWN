"""Generate a private static QA kit. No deployment, no change to the live import map.
Usage: python tools/build-mobile-qa.py THREE_R182 MAIN_22_8_CHECKOUT AUDIT_23_0_CHECKOUT EMPTY_OUTPUT
"""
from pathlib import Path
import json, re, shutil, sys

repo=Path(__file__).resolve().parents[1]
three,base,v23,out=(Path(p).resolve() for p in sys.argv[1:])
assert json.loads((three/'package.json').read_text())['version']=='0.182.0'
assert '22.8' in (base/'src/ui/graphics-settings.js').read_text()
assert '23.0' in (v23/'src/ui/graphics-settings.js').read_text()
assert '24.0' in (repo/'src/ui/graphics-settings.js').read_text()
assert not out.exists() or (out.is_dir() and not any(out.iterdir())), 'Output directory must be empty'
out.mkdir(parents=True,exist_ok=True)
cdn='https://cdn.jsdelivr.net/npm/three@0.182.0/'

def replace_one(source,original,new):
    if source.count(original)!=1:
        raise ValueError(f'Check fixture compatibility for {original}')
    return source.replace(original,new)

def copy_source(root,folder):
    shutil.copytree(root/'src',out/folder,ignore=shutil.ignore_patterns('*.test.js','__pycache__'))

def vendor(rel):
    source=(three/rel).resolve()
    assert source.is_relative_to(three)
    target=out/'three'/source.relative_to(three)
    if target.exists():return
    target.parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(source,target)
    if source.suffix=='.js':
        for item in re.findall(r"""(?:from\s*|import\s*\(\s*)['"](\.[^'"]+\.js)['"]""",source.read_text()):
            vendor(source.parent/item)

copy_source(repo,'src')
shutil.copytree(repo/'assets',out/'assets',ignore=shutil.ignore_patterns('source'))
for name in ['index.html','predator-viewer.html','predator-test.html']:
    (out/name).write_text((repo/name).read_text().replace(cdn,'./three/'))
vendor('LICENSE')
vendor('build/three.module.js')
for file in (out/'src').rglob('*.js'):
    for path in re.findall(r"""['"]three/addons/([^'"]+\.js)['"]""",file.read_text()):
        vendor('examples/jsm/'+path)

# Separate copies of the game retain each original relative import graph.
# The static camera run never joins a session or opens campaign IndexedDB.
for root,folder in [(base,'route-a'),(v23,'route-b'),(repo,'route-c')]:
    copy_source(root,folder)
    html=(root/'index.html').read_text().replace(cdn,'./three/').replace('./src/',f'./{folder}/')
    html=replace_one(html,'</head>',"""<style>#game > :not(canvas){display:none!important}
    #qa{position:fixed;inset:auto 0 0;z-index:100000;background:#07110eee;color:#e8ebd9;padding:10px 14px;font:14px system-ui}
    #qa a{color:#dfc487;margin-left:12px}#qa textarea{display:block;width:100%;height:44vh;color:#c4e7ca;background:#081512}
    #qa button{padding:10px;color:#101610;background:#e6c982;border:0}</style>
    <script>
    const params=new URLSearchParams(location.search);
    const scale=params.get('dpr');
    window.qaScale=scale==='auto'?null:scale==='1.6'?1.6:scale==='1'?1:1.25;
    window.qaOff=params.get('off')||'none';
    let qaSeed=12345678;
    Math.random=()=>((qaSeed=Math.imul(qaSeed,1664525)+1013904223>>>0)/4294967296);
    </script></head>""")
    html=replace_one(html,'</body>','<div id="qa">Pripravujem scénu…</div></body>')
    (out/(folder+'.html')).write_text(html)
    settings=out/folder/'ui/graphics-settings.js'
    config=replace_one(settings.read_text(),"let saved={};try{saved=JSON.parse(localStorage.getItem('woods-graphics-v1')??'{}')??{};}catch{}","const saved={quality:'high',brightness:1};")
    config=replace_one(config,'const ratio=adaptive.sample(elapsed,active);','const ratio=window.qaScale??adaptive.sample(elapsed,active);')
    config=replace_one(config,'renderer.setPixelRatio(adaptive.current())','renderer.setPixelRatio(window.qaScale??adaptive.current())')
    config=config.replace('pixelRatio:adaptive.current()','pixelRatio:window.qaScale??adaptive.current()')
    settings.write_text(config)
    # Isolate a subsystem before submitting any work. No diagnostic patches
    # are used by the normal index, entity lab or any GitHub production file.
    valley=out/folder/'world/valley-scene.js'
    data=valley.read_text()
    for token,call in [('trees','updateForest(x, z, deck, range, vegetationDetail, camera);'),
                       ('plants','updateUnderstory(x,z,vegetationDetail,deck,camera);'),
                       ('reflection','return waterReflection.update(')]:
        data=replace_one(data,call,f'if(window.qaOff!=="{token}")'+call)
    if root==repo:
        data=replace_one(data,'updateFloor(x,z,vegetationDetail,deck,camera);','if(window.qaOff!=="floor")updateFloor(x,z,vegetationDetail,deck,camera);')
    valley.write_text(data)
    lights=out/folder/'world/mobile-lighting.js'
    lights.write_text(replace_one(lights.read_text(),'const budget =','if(window.qaOff==="lights"){for(const {halo,lamp} of slots){halo.visible=lamp.visible=false;lamp.intensity=0;}return [];}const budget ='))
    main=out/folder/'main.js'
    js=main.read_text()
    for old,new in [
        ('const saveSystem = entityLabMode?createLabSaveSystem():createSaveSystem();','const saveSystem=createLabSaveSystem();'),
        ('renderer.setAnimationLoop((frameTime) => {','const qaRender=((frameTime) => {'),
        ('frameCap.allow(frameTime,gameplayFrameActive())','frameCap.allow(frameTime,true)'),
        ('const measuringGameplay=gameplayFrameActive();','const measuringGameplay=true;'),
        ('if(measuringGameplay&&gameplayFrameActive()){','if(measuringGameplay){')]:
        js=replace_one(js,old,new)
    main.write_text(js+'\n'+(repo/'tools/mobile-route.js').read_text())
shutil.copyfile(repo/'tools/mobile-qa.html',out/'test.html')
print('Serve via localhost and open test.html')
