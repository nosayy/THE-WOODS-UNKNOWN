"""Mobile browser physical station regression, from repository root.
Usage: python tools/check-field-stations.py THREE_DIR CHROMIUM [SCREENSHOT_DIR]
"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys
repo=Path.cwd();three=Path(sys.argv[1]).resolve();chrome=sys.argv[2];errors=[]
shots=next((Path(a).resolve() for a in sys.argv[3:] if not a.startswith('--')),None)
if shots: shots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    page=browser.new_page(has_touch=True,viewport={'width':844,'height':390})
    page.on('pageerror',lambda e: errors.append(str(e)))
    en='--english' in sys.argv
    if '--seeded' in sys.argv:page.add_init_script('const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=4;return a;}return random(a);};')
    if en:page.add_init_script("localStorage.setItem('the-woods-unknown-interface-language-v1','en')")
    def serve(route):
        u=urlparse(route.request.url)
        if u.hostname=='cdn.jsdelivr.net' and 'three@0.182.0/' in u.path: folder,rel=three,u.path.split('0.182.0/')[1]
        elif u.hostname=='localhost': folder,rel=repo,u.path.lstrip('/') or 'index.html'
        else: return route.abort()
        f=(folder/rel).resolve()
        if not f.is_file() or not f.is_relative_to(folder): return route.abort()
        if f==repo/'src/main.js':
            source=f.read_text().replace('renderer.setAnimationLoop(','window.renderOnce=(')+'\n'+(repo/'tools/check-field-stations-browser.js').read_text()
            if '--ending-audio' in sys.argv:source+='\n'+(repo/'tools/check-ending-audio-browser.js').read_text()
            return route.fulfill(content_type='application/javascript',body=source)
        return route.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve)
    page.goto('http://localhost/',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("typeof window.fieldStationRows==='function' && !document.querySelector('#enter-button').disabled",timeout=120000)
    page.locator('#enter-button').tap();page.wait_for_function("document.body.classList.contains('is-touch-playing')")
    rows=page.evaluate('fieldStationRows()');visited=[]
    assert all(r['mapped'] and abs(r['x']-r['expectedX'])<.001 for r in rows),rows
    if '--seeded' in sys.argv:assert all(r['seed']==4 and r['swapped'] for r in rows),rows
    original=page.evaluate('fieldStationFacts()'); assert original['found']==[]
    for i,row in enumerate(reversed(rows)):
        id=row['id'];page.evaluate('fieldStationStart',id)
        start=page.evaluate('fieldStationWalk',{'id':id,'target':row['inspect'],'first':True})
        assert start['selected']==row['inspect'] and start['walked']>9 and start['hp']==100,start
        page.locator('#interaction-button').tap()
        assert ('FIELD INSTRUMENT' if en else 'TERÉNNY PRÍSTROJ') in page.locator('#journal-overlay').inner_text()
        if en:
            assert page.locator('#journal-overlay h2').get_attribute('lang')=='en'
            assert 'Skontroluj' not in page.locator('#journal-overlay').inner_text()
        page.locator('#journal-close-button').tap()
        wrong=page.evaluate('fieldStationWalk',{'id':id,'target':row['wrong']})
        assert wrong['selected']==row['wrong'],wrong
        page.locator('#interaction-button').tap();assert page.locator('#journal-overlay').is_visible()
        assert page.evaluate('fieldStationFacts()')['found']==visited
        page.locator('#journal-close-button').tap()
        correct=page.evaluate('fieldStationWalk',{'id':id,'target':row['correct']})
        assert correct['selected']==row['correct'],correct
        if shots: page.evaluate('fieldStationFrame()');page.screenshot(path=str(shots/(id+'-before.png')),timeout=120000)
        page.locator('#interaction-button').tap();page.locator('#journal-close-button').tap();visited.append(id)
        after=page.evaluate('fieldStationFrame()');assert after['found']==visited,after
        assert after['visual'][id]['angle']>.5 and after['visual'][id]['visible'],after
        assert after['objective']==original['objective'],after
        if shots:page.screenshot(path=str(shots/(id+'-after.png')),timeout=120000)
        print(id,'approach walked m',round(start['walked'],2),'wrong rejected, correct recorded, physical lever latched',flush=True)
    saved=page.evaluate('fieldStationSaveRoundtrip()');assert saved['found']==visited and saved['diagnosis']['count']==3,saved
    assert page.evaluate('fieldStationRows()')==rows
    page.locator('#pause-button').tap();page.locator('#evidence-archive-button').tap()
    assert ('Field verification of the signal' if en else 'Terénne overenie signálu') in page.locator('#evidence-archive-list').inner_text()
    page.locator('#evidence-archive-close').tap()
    page.locator('#resume-button').tap();page.evaluate('fieldStationFrame()')
    print('All three optional field mechanisms: mobile taps, independent reverse order, original archive reward unchanged, checkpoint roundtrip passed',flush=True)
    if '--ending' in sys.argv:
        stage=page.evaluate('fieldEndingStage()');assert stage['selected']=='cabin-radio-choice',stage['selected']
        page.evaluate('fieldStationFrame()');page.locator('#interaction-button').tap();page.locator('#radio-choice-answer').tap()
        first=page.evaluate('fieldEndingFacts()');assert first['outcome']=='answer' and first['intensity']>0 and ('disconnected antenna' if en else 'Páska') in first['detail'],first
        if '--ending-audio' in sys.argv:
            page.wait_for_function("endingAudioFacts().log.length===1",timeout=15000)
            assert page.evaluate('endingAudioFacts().log')==[{'id':'ending-radio-answer','ok':True,'state':'running'}]
            assert ('I am still outside' if en else 'Ja som ešte vonku') in page.locator('#journal-overlay').inner_text()
            page.wait_for_function("endingAudioFacts().state===null",timeout=15000)
        page.locator('#journal-close-button').tap();assert page.evaluate('fieldEndingRestore',stage['save'])
        page.evaluate('fieldStationFrame()');page.locator('#interaction-button').tap();page.locator('#radio-choice-silence').tap()
        second=page.evaluate('fieldEndingFacts()');assert second['outcome']=='silence' and second['intensity']==0 and second['beacon']!=first['beacon'],second
        if '--ending-audio' in sys.argv:
            assert page.evaluate('endingAudioFacts().log')[-1]=={'id':'mast-static','ok':True,'state':'running'}
            assert ('The channel fell silent' if en else 'Kanál stíchol') in page.locator('#journal-overlay').inner_text()
        page.locator('#journal-close-button').tap();page.evaluate('fieldStationSaveRoundtrip()');assert page.evaluate('fieldEndingFacts()')['intensity']==0
        if '--ending-audio' in sys.argv:
            page.evaluate('fieldStationFrame()');assert len(page.evaluate('endingAudioFacts().log'))==2
            print('Actual local radio readback: original ending voice played to completion, distinct silence cue played, restored save did not replay either',flush=True)
        assert page.evaluate('fieldEndingMast()')=='signal-mast-aftermath';page.evaluate('fieldStationFrame()');page.locator('#interaction-button').tap()
        assert ('CHANNEL CLOSED' if en else 'KANÁL UZAVRETÝ') in page.locator('#journal-overlay').inner_text();page.locator('#journal-close-button').tap()
        print('Actual decision buttons: answer/silence produce different persistent mast values and physical post-ending inspection',flush=True)
        state=page.evaluate('fieldEmergencySetup()');assert state['charge']==0 and not state['on'] and state['hp']==25 and state['markers']>=10 and state['markersVisible'],state
        if shots:page.screenshot(path=str(shots/'empty-cave.png'),timeout=120000)
        escaped=page.evaluate('fieldEmergencyWalk()');assert escaped['walked']>10 and escaped['hp']==25 and escaped['stamina']>0 and escaped['charge']==0 and escaped['selected']=='shadow-cave-out',escaped
        page.locator('#interaction-button').tap();print('Zero charge, low HP and exhausted stamina: walked physical marked corridor to real exit',escaped,flush=True)
        legacy=page.evaluate('fieldLegacyGate()');assert legacy['blocked'] and legacy['available'] and legacy['releaseVisible'] and legacy['selected']=='cave-wheel-rear',legacy
        page.locator('#interaction-button').tap();gate=page.evaluate('fieldLegacyGateFacts()');assert gate['gate']['gateOpen'] and not gate['blocked'] and gate['mineExit'],gate
        print('Legacy player behind closed stone slab opened physical rear release and regained mine passage',flush=True)
    assert not errors,errors
    browser.close()
