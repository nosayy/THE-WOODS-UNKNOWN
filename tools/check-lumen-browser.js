window.lumenFacts=()=>({
 state:getLumenCircuit(),light:bunker.children.filter(o=>o.isPointLight).map(o=>o.intensity),
 selected:interactionSystem.getCurrent()?.id??null,
 prompt:interactionButton.textContent,disabled:interactionButton.disabled,
 blocked:isBlocked(camera.position.x,camera.position.z),
 archive:!!lumenTerminalScreenMaterial.map
});
window.lumenPlace=id=>{
 const p=LUMEN_ACTIONS[id];
 camera.position.set(p.x,floorAt(p.x,p.z+UNDERGROUND_Z)+PLAYER_EYE_HEIGHT,p.z+UNDERGROUND_Z);
 camera.lookAt(p.x,camera.position.y,p.z+UNDERGROUND_Z+(id==="lumen-route-quiet"?-1:1));
 interactionSystem.update(camera.position,true);
 return lumenFacts();
};
