import {createLocaleStore} from "./locale.js";
const messages=Object.freeze({
  startup:{title:'LES SA NEPODARILO NAČÍTAŤ',detail:'Skontroluj internetové pripojenie a dostupnosť 3D grafiky. Uložený checkpoint zostáva nedotknutý; môžeš načítať hru znova.'},
  unsupported:{title:'3D GRAFIKA NIE JE DOSTUPNÁ',detail:'Aktualizuj prehliadač alebo Android System WebView a skontroluj hardvérovú akceleráciu. Uložená hra sa nemaže.'},
  lost:{title:'3D GRAFIKA BOLA PRERUŠENÁ',detail:'Hra aj vstupy sú pozastavené. Čakáme na obnovu grafiky. Ak sa neobnoví, načítaj posledný uložený checkpoint.'},
  restored:{title:'GRAFIKA JE ZNOVU DOSTUPNÁ',detail:'Herný stav zostal v pamäti. Zvoľ návrat do menu alebo pauzy; hra sa sama nespustí.'}
});
const backgroundState=new WeakMap();
export function showRecoveryPanel(kind,{onAcknowledge,root=document, reload=()=>location.reload()}={}){
  const panel=root.querySelector('#error-message');
  if(!panel||!messages[kind])return;
  if(!backgroundState.has(panel)){
    const siblings=new Map();
    for(const element of panel.parentElement?.children??[]){
      if(element===panel)continue;
      siblings.set(element,Boolean(element.inert));element.inert=true;
    }
    backgroundState.set(panel,siblings);
  }
  const {title,detail}=messages[kind];
  let storage;try{storage=globalThis.localStorage;}catch{}
  const locale=createLocaleStore(storage),t=locale.translate;
  panel.querySelector('#recovery-title').textContent=t(title);
  panel.querySelector('#recovery-detail').textContent=t(detail);
  const retry=panel.querySelector('#recovery-retry'),ack=panel.querySelector('#recovery-acknowledge');
  retry.textContent=t('NAČÍTAŤ ZNOVA');ack.textContent=t('VRÁTIŤ SA DO HRY');
  panel.lang=locale.language;
  retry.onclick=reload;
  ack.hidden=kind!=='restored';
  ack.onclick=onAcknowledge??null;
  panel.hidden=false;
  (ack.hidden?retry:ack).focus();
}
export function hideRecoveryPanel(root=document){
  const panel=root.querySelector('#error-message');
  if(!panel)return;
  panel.hidden=true;
  const siblings=backgroundState.get(panel);
  if(siblings){for(const [element,wasInert] of siblings)element.inert=wasInert;backgroundState.delete(panel);}
}
