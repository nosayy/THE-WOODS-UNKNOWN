// The renderer can lose its GPU surface independently of game/save/network state.
// No automatic gameplay resume: the player explicitly acknowledges restoration.
export function bindRendererRecovery(canvas,{onChange=()=>{}}={}){
  let state='ready',disposed=false;
  const change=next=>{if(state!==next){state=next;onChange(state);}};
  const lost=event=>{event.preventDefault();change('lost');};
  const restored=()=>{if(state==='lost')change('restored');};
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  return {
    get state(){return state;},
    canAdvance:()=>state==='ready'&&!disposed,
    acknowledge(){
      if(disposed||state!=='restored')return false;
      change('ready');return true;
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',restored);
    }
  };
}

// A dynamic import boundary catches both module-fetch and initialization errors,
// including a failed CDN dependency before any of the gameplay module executes.
export async function bootRuntime({loadGame,loadHud,onError}){
  try{await loadGame();await loadHud();return true;}
  catch(error){onError(error);return false;}
}
