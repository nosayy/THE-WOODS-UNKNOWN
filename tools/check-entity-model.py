"""Exercise the actual game and combined entity model in isolated Chromium.
Usage: python tools/check-entity-model.py /path/to/three [chromium executable]
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve(); repo=Path.cwd(); errors=[]
extra='''
window.checkRig = () => {
  const checks=[];
  entityGroup.position.set(0,floorAt(0,7),7); entityGroup.visible=true;
  entityGroup.lookAt(0,entityGroup.position.y,11); camera.position.set(0,PLAYER_EYE_HEIGHT,11); camera.lookAt(0,1.25,7);
  for(const phase of ['watching','stalking','chasing','attacking','dead']) {
    const mode=updateEntityVisual({phase,elapsed:0,delta:.05});
    const bone=importedEntity.root.getObjectByName('mixamorigHips');
    const arm=importedEntity.root.getObjectByName('mixamorigLeftArm');
    const first=(arm||bone).quaternion.toArray();
    for(let i=0;i<8;i++)updateEntityVisual({phase,elapsed:i*.05,delta:.05});
    const final=(arm||bone).quaternion.toArray();
    checks.push({phase,mode,clip:importedEntity.controller.activeName,animated:first.some((x,i)=>Math.abs(x-final[i])>1e-5),visible:importedEntity.holder.visible,fallback:proceduralEntityParts.some(x=>x.visible),height:entityGroup.position.y});
  }
  updateEntityVisual({phase:'watching',delta:.05,elapsed:1}); window.renderOnce();
  return {checks,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};
};
window.modelLoaded = () => !!importedEntity;
window.checkFallback = () => {entityAnimationBridge.setController(null);const mode=updateEntityVisual({phase:'watching',elapsed:0,delta:.05});return {mode,rig:importedEntity?.holder.visible??false,procedural:proceduralEntityParts.every(p=>p.visible)};};
'''
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2] if len(sys.argv)>2 else '/usr/bin/chromium', args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(has_touch=True,viewport={'width':640,'height':360}); page.on('pageerror',lambda e:errors.append(str(e))); page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    def serve(r):
        u=urlparse(r.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path: folder,rel=root,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost': folder,rel=repo,u.path.lstrip('/') or 'index.html'
        else: return r.abort()
        p=(folder/rel).resolve()
        if not p.is_relative_to(folder) or not p.is_file(): return r.abort()
        if p==repo/'src/main.js': return r.fulfill(content_type='application/javascript',body=p.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+extra+'\n'+(repo/'tools/check-entity-combat.js').read_text())
        return r.fulfill(path=p,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve); page.goto('http://localhost/'); page.wait_for_function('window.modelLoaded?.()',timeout=25000)
    result=page.evaluate('window.checkRig()'); print(result,flush=True)
    assert [r['clip'] for r in result['checks']]==['Idle','Walk','Run','Attack','Death']
    assert all(r['mode']=='rig' and r['animated'] and r['visible'] and not r['fallback'] for r in result['checks'])
    assert result['draws']>0 and result['triangles']>0 and not errors,errors
    combat=page.evaluate('window.checkCombat()'); print('combat',combat,flush=True)
    by_name={r['scenario']:r for r in combat}
    assert by_name['no stimulus']['moved']>.001 and by_name['no stimulus']['clip']=='Walk',combat
    assert by_name['closed cabin']['hp']==100 and by_name['closed cabin']['z']>2.45,combat
    opened=by_name['opened cabin']
    assert opened['firstAttack']['clip']=='Attack' and opened['hit']['hp']==65 and opened['recovery']['clip']=='Attack' and opened['hp']==65,combat
    assert by_name['dodge']['windup'] and by_name['dodge']['hp']==100 and by_name['dodge']['maxDistance']>2,combat
    follow=by_name["follow after first reveal"]; release=by_name["release after attack"]
    assert follow["revealed"] and follow["flips"]==0 and follow["maxJump"]<.4 and follow["distanceMoved"]>3 and follow["runInPlace"]==0 and follow["hp"]==100,combat
    assert release["attacked"] and release["released"] and release["postJump"]<.4 and release["postFlips"]==0 and release["postDamage"]==0 and release["postMoved"]>6 and release["hp"]==65,combat
    light=by_name["flashlight pursuit"]
    assert light["lightWindup"] and light["maxChaseSpeed"]>3.65 and light["minChase"]<1.85,combat
    provoked=by_name["provoked during retreat"]
    assert provoked["provokedWindup"] and provoked["provokedDamage"] and provoked["hp"]==65,combat
    assert by_name["release checkpoint"]["restored"],combat
    assert by_name["journal pause"]["positionUnchanged"] and by_name["journal pause"]["pacingUnchanged"],combat
    assert by_name["body clearance"]["bodyDistance"]>=.7 and by_name["body clearance"]["playerZ"]>9.7,combat
    passage=by_name["witnessed passage"]
    assert passage["witnessed"] and passage["crossedAt"] is not None and passage["nearBeforeCross"]<.6 and passage["entryHP"]==100,combat
    fallback=page.evaluate('window.checkFallback()'); print('fallback',fallback,flush=True); assert fallback=={'mode':'fallback','rig':False,'procedural':True}
    browser.close()
