// The renderer can lose its GPU surface independently of game/save/network state.
// No automatic gameplay resume: the player explicitly acknowledges restoration.
export function bindRendererRecovery(canvas,{onChange=()=>{},isContextLost=()=>false}={}){
  let state='ready',disposed=false;
  const change=next=>{if(state!==next){state=next;onChange(state);}};
  const lost=event=>{event.preventDefault();change('lost');};
  const restored=()=>{if(state==='lost')change('restored');};
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  // A native GL loss can precede the queued webglcontextlost event. Three's
  // own loss flag is event-driven too, so entering a render in that gap can
  // attempt to compile from null GL handles. Keep lifecycle event-driven but
  // consult the actual context before and during each draw.
  const canAdvance=()=>state==='ready'&&!disposed&&!isContextLost();
  return {
    get state(){return state;},
    canAdvance,
    render(draw){
      if(!canAdvance())return false;
      try{draw();}
      catch(error){
        if(!isContextLost())throw error;
        return false;
      }
      return !isContextLost();
    },
    acknowledge(){
      if(disposed||state!=='restored'||isContextLost())return false;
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
