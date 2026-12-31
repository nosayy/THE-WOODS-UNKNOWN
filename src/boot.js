import {bootRuntime} from './core/runtime-recovery.js';
import {showRecoveryPanel} from './ui/recovery-panel.js';
import {createLocaleStore} from './ui/locale.js';
void bootRuntime({
  loadGame:()=>import('./main.js'),
  loadHud:()=>import('./ui/hud-layout.js'),
  onError:error=>{
    console.error('THE WOODS startup failed:',error);
    const status=document.querySelector('#scene-status');
    const unsupported=status?.textContent==='3D GRAFIKA NIE JE DOSTUPNÁ';
    let store;try{store=globalThis.localStorage;}catch{}
    const locale=createLocaleStore(store);
    if(status)status.textContent=locale.translate(unsupported?'3D GRAFIKA NIE JE DOSTUPNÁ':'NAČÍTANIE HRY ZLYHALO');
    showRecoveryPanel(unsupported?'unsupported':'startup');
  }
});
