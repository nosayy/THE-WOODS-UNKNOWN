// Test instrumentation only: record real audio calls and their success, not
// replacement audio. The production engine fetches/decodes original assets.
const endingAudioLog=[];
const originalEndingNarration=audioEngine.playNarration.bind(audioEngine);
audioEngine.playNarration=async(id,options)=>{
 const ok=await originalEndingNarration(id,options);
 if(id.startsWith('ending-radio-'))endingAudioLog.push({id,ok,state:audioEngine.context?.state??null});
 return ok;
};
const originalEndingCue=audioEngine.playStoryCue.bind(audioEngine);
audioEngine.playStoryCue=(id,...args)=>{
 const ok=originalEndingCue(id,...args);
 if(journalKind==='ending'&&id==='mast-static')endingAudioLog.push({id,ok,state:audioEngine.context?.state??null});
 return ok;
};
window.endingAudioFacts=()=>({log:structuredClone(endingAudioLog),state:audioEngine.narrationState,context:audioEngine.context?.state??null});
