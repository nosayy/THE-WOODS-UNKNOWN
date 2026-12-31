import {bootRuntime} from './core/runtime-recovery.js';
import {showRecoveryPanel} from './ui/recovery-panel.js';
void bootRuntime({
  loadGame:()=>import('./main.js'),
  loadHud:()=>import('./ui/hud-layout.js'),
  onError:error=>{
    console.error('THE WOODS startup failed:',error);
    const status=document.querySelector('#scene-status');
    const unsupported=status?.textContent==='3D GRAFIKA NIE JE DOSTUPNÁ';
    if(status&&!unsupported)status.textContent='NAČÍTANIE HRY ZLYHALO';
    showRecoveryPanel(unsupported?'unsupported':'startup');
  }
});
