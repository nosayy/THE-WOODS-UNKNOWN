// Exposed by the test harness only; all UI paths use the real production HTML.
window.menuFacts=()=>({
  profile:runProfile,tuning:runTuning,started:sceneStarted,playing:touchPlaying,menu:menuCinematic.snapshot(),
  player:camera.position.toArray(),hp:healthSystem.getSnapshot().current,quest:questManager.getSnapshot().main.stageId,
  entity:entityAI.getSnapshot().state,entityPosition:entityGroup.position.toArray(),
  triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
  modelReady:Boolean(importedEntity),settingsInMenu:settingsPanel.parentElement===menuSettingsHost,
  settingsInPause:settingsPanel.parentElement===settingsHome,
  quality:graphicsSettings.get(),volume:audioEngine.volume,sound:audioEngine.active,
});
window.menuSkipToGlimpse=()=>{
  // Advance only the presentation clock, suppress software-rasterized draws
  // except the final frame. The gameplay clock and actor remain untouched.
  const begin=performance.now(),render=renderer.render;
  renderer.render=()=>{};
  try{for(let i=0;i<201;i++)menuCinematic.frame(begin+i*100);}
  finally{renderer.render=render;}
  menuCinematic.invalidate();menuCinematic.frame(begin+20100);
  return window.menuFacts();
};
window.menuStoreTestCheckpoint=async()=>{
  camera.position.set(2.35,floorAt(2.35,-25.35)+PLAYER_EYE_HEIGHT,-25.35);
  camera.lookAt(2.35,camera.position.y,-27.5);
  const result=await saveSystem.save({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
  return {savedAt:result.savedAt,position:camera.position.toArray(),profile:runProfile};
};
window.menuReadTestCheckpoint=()=>saveSystem.load();

window.menuStoreLegacyCheckpoint=async()=>{const world=createWorldSaveSnapshot(),player=createPlayerSaveSnapshot();delete world.profile;if(world.story.coopWorldSnapshot)delete world.story.coopWorldSnapshot.profile;delete player.misdirection;return saveSystem.save({world,player});};
