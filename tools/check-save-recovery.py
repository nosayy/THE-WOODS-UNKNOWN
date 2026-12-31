"""Native IndexedDB regression for semantically invalid current checkpoints.
Run from the repo root: python tools/check-save-recovery.py CHROMIUM
Uses a fresh Playwright browser context, never a real player's database.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys
from playwright.sync_api import sync_playwright

root = Path.cwd()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--no-sandbox'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def serve(route):
        url = urlparse(route.request.url)
        if url.hostname != 'localhost':
            return route.abort()
        if url.path == '/':
            return route.fulfill(content_type='text/html', body='<!doctype html><title>Save recovery test</title>')
        relative = url.path.lstrip('/')
        if relative not in {'src/persistence/save-system.js', 'src/persistence/save-system-predator-test.js', 'src/persistence/save-core.js'}:
            return route.abort()
        return route.fulfill(content_type='application/javascript', body=(root / relative).read_text())

    page.route('**/*', serve)
    page.goto('http://localhost/')
    result = page.evaluate('''async () => {
      const {createSaveSystem}=await import('/src/persistence/save-system.js');
      const {createSaveSystem:createReview}=await import('/src/persistence/save-system-predator-test.js');
      const live=createSaveSystem(),review=createReview();
      const validate=s=>s.world.valid===true;
      const empty=await review.load();
      await live.save({world:{valid:true},player:{health:75}});
      await live.save({world:{valid:false},player:{health:75}});
      const unchecked=await live.load(),fallback=await live.load({validate});
      await review.save({world:{review:true},player:{health:50}});
      await live.save({world:{valid:true,repaired:true},player:{health:80}});
      // Corrupt current checksum using a native IDB transaction; the prior
      // good backup must still survive a repaired save after fallback.
      await new Promise((resolve,reject)=>{
        const open=indexedDB.open('the-woods-unknown-saves',1);
        open.onerror=()=>reject(open.error);open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('saveRecords','readwrite');
          const store=tx.objectStore('saveRecords'),request=store.get('player:current');
          request.onsuccess=()=>store.put({...request.result,checksum:'corrupt'});
          tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error);
        };
      });
      const preserved=await live.load({validate}),reviewSave=await review.load();
      return {empty,unchecked,fallback,preserved,reviewSave};
    }''')
    assert result['empty'] is None, result
    assert result['unchecked']['world']['valid'] is False, result
    assert result['fallback']['recovered'] and result['fallback']['world'] == {'valid': True}, result
    assert result['preserved']['recovered'] and result['preserved']['world'] == {'valid': True}, result
    assert result['reviewSave']['world'] == {'review': True}, result
    assert not errors, errors
    print('Native IndexedDB recovery and isolated review database passed', result, flush=True)
    browser.close()
