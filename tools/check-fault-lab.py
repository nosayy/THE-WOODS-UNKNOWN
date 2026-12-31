"""Exercise the mobile Debug Lab by its actual buttons in an isolated browser context.
Usage: python tools/check-fault-lab.py THREE_DIR CHROMIUM [SCREENSHOT_DIR]
The browser fixtures use manual game frames so low-rate software rendering has
no effect on AI timing. User-facing setup and actions still run actual game code.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];errors=[]
en='--english' in sys.argv
out=next((Path(a).resolve() for a in sys.argv[3:] if not a.startswith('--')),None)
if out: out.mkdir(parents=True,exist_ok=True)
helper=r'''
window.labFacts=()=>({quest:questManager.getSnapshot().main.stageId,notebook:notebookCollected,tracks:tracksFollowed,
 evidence:evidenceArchive.getSnapshot().discoveredEvidence,started:stalkStarted,hp:healthSystem.getSnapshot().current,
 state:entityAI.getSnapshot().state,phase:entityAttackSequence.getSnapshot().phase,player:[camera.position.x,camera.position.y,camera.position.z],
 entity:[entityGroup.position.x,entityGroup.position.z],visible:entityGroup.visible,safe:safePredatorRefuge(camera.position.x,camera.position.z),
 entitySafe:safePredatorRefuge(entityGroup.position.x,entityGroup.position.z),insideHide:activeHiding?.phase??null,
 lockedLumen:!createPassageLinks({sites,cave:caveState,bunker:bunkerState}).find(l=>l.id==='lumen-facility'&&l.inbound).unlocked(),
 pause:!pauseMenu.hidden,playing:touchPlaying});
window.labFrames=(n)=>{const render=renderer.render;renderer.render=()=>{};try{for(let i=0;i<n;i++){clock.getDelta=()=>{clock.elapsedTime+=.05;return .05};window.renderOnce()}}finally{renderer.render=render};return window.labFacts()};
window.labSeedProduction=()=>saveSystem.save({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
window.labReadSave=()=>saveSystem.load();
'''
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    context=browser.new_context(has_touch=True,is_mobile=True,viewport={'width':844,'height':390})
    if en:context.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    def serve(r):
        u=urlparse(r.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path:folder,rel=three,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost':folder,rel=repo,u.path.lstrip('/') or 'index.html'
        else:return r.abort()
        p=(folder/rel).resolve()
        if not p.is_relative_to(folder) or not p.is_file():return r.abort()
        if p==repo/'src/main.js':return r.fulfill(content_type='application/javascript',body=p.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+helper)
        return r.fulfill(path=p,headers={'Access-Control-Allow-Origin':'*'})
    def page_for(path):
        p=context.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.route('**/*',serve)
        p.goto('http://localhost/'+path,wait_until='domcontentloaded',timeout=120000);p.wait_for_function("typeof window.labFacts==='function'",timeout=120000)
        return p
    production=page_for('');seed=production.evaluate('labSeedProduction()');before=production.evaluate('labReadSave()')
    if en:
        production.locator('#coop-open-button').tap();production.locator('#coop-join-button').tap()
        assert production.locator('#coop-status').inner_text()=='PASTE THE FULL INVITE SENT BY THE HOST.'
        production.locator('#coop-close-button').tap()
    assert before['savedAt']==seed['savedAt'];production.close()
    page=page_for('?debug=entity');assert page.locator('#coop-open-button').is_disabled()
    assert page.evaluate('labReadSave()') is None
    page.locator('#enter-button').tap();page.wait_for_function('labFacts().playing');page.evaluate('labFrames(2)')
    toggle=page.locator('.entity-debug-toggle')
    def launch(id):
        if toggle.inner_text()=='DEBUG':toggle.tap()
        button=page.locator(f'[data-lab-scenario="{id}"]');button.tap()
        page.wait_for_function("id=>!document.querySelector('[data-lab-scenario=\"'+id+'\"]').disabled",arg=id)
        # Failure is explicitly visible, not inferred from a missing console error.
        assert page.get_by_text('SCENARIO UNAVAILABLE' if en else 'SCENÁR NEDOSTUPNÝ',exact=False).count()==0,(id,page.locator('body').inner_text()[-1000:])
        assert page.get_by_text('SCENARIO READY' if en else 'SCENÁR PRIPRAVENÝ',exact=False).count()==1,id
        toggle.tap();return page.evaluate('labFacts()')
    fresh=launch('fresh');r=page.evaluate('labFrames(50)');assert r['started'] and r['visible'] and not r['notebook'] and not r['tracks'] and r['quest']=='find_notebook',r
    village=launch('village');assert not village['notebook'] and village['quest']=='find_notebook' and village['player']!=fresh['player'],village
    launch('save');saved=page.evaluate('labReadSave()');assert saved['player']['transform']['position']==village['player']
    locked=launch('lumen');assert locked['lockedLumen'] and not locked['notebook'],locked
    restored=launch('restore');assert restored['player']==village['player'] and restored['evidence']==village['evidence'],restored
    tower=launch('refuge');assert tower['safe'] and not tower['entitySafe'],tower
    after=page.evaluate('labFrames(50)');assert after['hp']==100 and after['visible'] and not after['entitySafe'] and tower['entity']!=after['entity'],(tower,after)
    hide=launch('hide');state=page.evaluate('labFrames(2)');assert page.locator('#interaction-button').is_visible(),state
    page.locator('#interaction-button').tap();hidden=page.evaluate('labFrames(25)');assert hidden['insideHide']=='hidden' and hidden['hp']==100,hidden
    if en: assert page.locator('#scene-status').inner_text()=='HIDING / LISTEN'
    interrupted=launch('interrupted');assert interrupted['state']=='retreating' and interrupted['phase']=='idle' and interrupted['hp']==100,interrupted
    before_pause=launch('pause');after_pause=page.evaluate('labFrames(40)');assert after_pause['pause'] and before_pause['entity']==after_pause['entity'] and after_pause['hp']==before_pause['hp'],after_pause
    page.locator('#resume-button').tap();assert page.evaluate('labFacts().playing')
    if out:
        toggle.tap();page.evaluate('window.renderOnce()');page.screenshot(path=str(out/'fault-lab-mobile.png'),timeout=120000)
    page.close()
    production=page_for('');after=production.evaluate('labReadSave()');assert before==after,'Debug changed production save'
    print('ALL 9 mobile lab buttons passed; protected tower patrol, hide, interrupted attack, pause, RAM checkpoint and sealed LUMEN; production save unchanged',flush=True)
    assert not errors,errors
    browser.close()
