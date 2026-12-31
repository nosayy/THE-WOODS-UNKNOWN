import {NARRATION} from './narration.js';
import {translateInterface} from '../ui/locale.js';
import {translateStory} from '../ui/story-locale.js';

// Playback is local presentation: only a clicked/locally opened record can
// start its speech. Snapshot restores never call this controller.
export function bindNarrationControls(audio,document,{getLanguage=()=>"sk"}={}){
 const t=text=>translateInterface(getLanguage(),text);
 function refresh(){
  for(const button of document.querySelectorAll('[data-narration-play]')){
   const state=audio.narrationState,id=button.dataset.narrationPlay;
   const active=state?.id===id;
   button.textContent=t(active?(state.loading?'ZRUŠIŤ NAČÍTANIE':'ZASTAVIŤ HLAS'):'PREHRAŤ HLASOVÚ STOPU');
   button.setAttribute('aria-pressed',String(Boolean(active)));
  }
 }
 audio.onNarrationState=refresh;
 function create(id,{previewOnly=false}={}){
  if(!Object.hasOwn(NARRATION,id))return null;
  const panel=document.createElement('div');panel.className='narration-controls';
  const button=document.createElement('button');button.type='button';button.className='settings-button';button.dataset.narrationPlay=id;
  button.textContent=t('PREHRAŤ HLASOVÚ STOPU');button.setAttribute('aria-pressed','false');
  const feedback=document.createElement('p');feedback.className='narration-feedback';feedback.setAttribute('aria-live','polite');
  const details=document.createElement('details');details.className='narration-transcript';details.open=getLanguage()==='en';const summary=document.createElement('summary');summary.textContent=t('PREPIS HLASOVEJ STOPY');
  const transcript=document.createElement('p');transcript.textContent=translateStory(getLanguage(),NARRATION[id].transcript);transcript.lang=getLanguage();details.append(summary,transcript);
  button.addEventListener('click',async()=>{
   feedback.textContent='';
   if(audio.narrationState?.id===id){audio.stopNarration();return;}
   const ok=await audio.playNarration(id,{previewOnly});
   if(!ok&&panel.isConnected&&audio.narrationState==null){feedback.textContent=t('Hlas momentálne nie je dostupný. Skontroluj zvuk alebo si prečítaj prepis.');}
  });
  panel.append(button,details,feedback);return panel;
 }
 return Object.freeze({create,refresh});
}
