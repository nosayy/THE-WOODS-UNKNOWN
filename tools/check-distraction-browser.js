// Exposed only by the mobile test harness.
window.stoneFacts=()=>({
  count:getStoneState().remaining[0],player:camera.position.toArray(),
  entity:entityGroup.position.toArray(),state:entityAI.getSnapshot().state,
  memory:entityPerception.getSnapshot().lastKnownPosition,
  source:entityPerception.getSnapshot().lastKnownSource,
  flight:stoneFlights[0].flight,elapsed:stoneFlights[0].elapsed,
  impacted:stoneFlights[0].impacted,mesh:stoneFlights[0].mesh.position.toArray(),
  visible:stoneFlights[0].mesh.visible,
  queued:entityPerception.getSnapshot().queuedNoises,
});
window.stoneFrames=(n)=>{
  // Real production update functions, deterministic timesteps and unchanged
  // camera inputs. Browser diagnostics inspect exact positions and AI memory.
  for(let i=0;i<n;i++){updateStoneFlights(.05);updateEntity(.05,clock.elapsedTime+i*.05);}
  return window.stoneFacts();
};
window.stoneRestore=()=>{
  const save={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
  const saved=save.world.story.stones;
  const ok=applyCheckpoint(save);
  return {ok,saved,restored:getStoneState(),visible:stoneFlights[0].mesh.visible};
};

window.stoneSound=async()=>{
  const {createValleyAudio}=await import("./audio/valley-audio.js");
  const rate=24000,ctx=new OfflineAudioContext(2,rate,rate);
  const buffer=ctx.createBuffer(1,rate*3,rate),data=buffer.getChannelData(0);
  let seed=82;for(let i=0;i<data.length;i++){seed=Math.imul(seed,1664525)+1013904223>>>0;data[i]=seed/2147483648-1;}
  const foley=createValleyAudio(ctx,ctx.destination,buffer);
  foley.update("forest",0,0,false);foley.effect("stone-impact",1);
  const out=await ctx.startRendering();let left=0,right=0;
  for(let i=0;i<out.length;i++){left=Math.max(left,Math.abs(out.getChannelData(0)[i]));right=Math.max(right,Math.abs(out.getChannelData(1)[i]));}
  return {left,right};
};
window.stoneGuestRestore=()=>{
  const save={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
  save.world.story.stones={revision:2,remaining:[3,1]};
  save.world.story.stoneOwnerSlot="player-2";
  return {ok:applyCheckpoint(save),restored:getStoneState()};
};
