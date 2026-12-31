import * as T from "three";
import {makePracticalGlowTexture} from "./cinematic-finish.js";
import {practicalGlow} from "./cinematic-finish-policy.js";

// Keep the shader's point-light count stable. Gameplay still updates the
// original lights, including lights beneath items removed from the scene.
export function mobileLighting(scene, flashlightFill) {
  const sources = [];
  scene.traverse((light) => {
    if (!light.isPointLight || light === flashlightFill || light.userData.opticalSlot) return;
    light.layers.disable(0);
    sources.push({ light, position: new T.Vector3(), score: 0 });
  });
  const glowTexture=makePracticalGlowTexture(),ember=new T.Color(0xffa45f);
  const slots = Array.from({ length: 5 }, () => {
    const lamp = new T.PointLight(0xffffff, 0);
    scene.add(lamp);
    const halo=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xffae76,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false,fog:false}));
    halo.visible=false;halo.scale.setScalar(.60);halo.renderOrder=30;scene.add(halo);
    return {lamp,halo};
  });
  const selected=slots.map(({lamp})=>lamp);
  return (listener, maxLights=4) => {
    const budget = Math.max(2,Math.min(slots.length,Math.floor(maxLights)||4));
    for (const entry of sources) {
      const { light, position } = entry;
      entry.score = 0;
      let root = light;
      while (root && root !== scene && root.visible) root = root.parent;
      if (root !== scene || !light.intensity) continue;
      light.getWorldPosition(position);
      const distance = position.distanceTo(listener);
      // Include light sources on surfaces ahead of the listener.
      if (distance > light.distance + 24) continue;
      entry.score = light.intensity / (1 + Math.max(0, distance - light.distance * 0.5) ** 2);
    }
    sources.sort((a, b) => b.score - a.score);
    for (let i = 0; i < slots.length; i++) {
      const {lamp,halo} = slots[i],
        entry = sources[i];
      // All five slots remain present in the shader. Varying point-light count
      // would compile new shaders on the first camera turn after every preset.
      lamp.visible=true;
      if (i>=budget || !entry?.score) {
        lamp.intensity = 0;halo.visible=false;
        continue;
      }
      const { light, position } = entry;
      lamp.position.copy(position);
      lamp.color.copy(light.color);
      // Preserve the authored, flicker/power-controlled source and raise
      // its practical contribution, not global ambient wash.
      const warm=light.color.r>light.color.b*1.45&&light.color.r>light.color.g*1.10;
      const small=light.distance<15;
      // Source-local orange islands at actual notebook/path/camp lamps;
      // cool atmospheric fill remains neutral, never neon or globally amber.
      lamp.intensity = light.intensity*(small?(warm?(light.intensity<4?2.10:1.72):1.24):1);
      if(warm&&small)lamp.color.lerp(ember,.38);
      const distance=position.distanceTo(listener);
      const glow=practicalGlow({intensity:lamp.intensity,range:light.distance,distance,visible:true,warm});
      halo.visible=glow>0;
      if(halo.visible){halo.position.copy(position);halo.material.color.copy(lamp.color);halo.material.opacity=glow;halo.scale.setScalar(warm?.66:.43);}
      lamp.decay = light.decay;
      lamp.distance = light.distance;
    }
    return selected;
  };
}
