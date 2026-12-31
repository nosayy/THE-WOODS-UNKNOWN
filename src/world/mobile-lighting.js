import * as T from "three";

// Keep the shader's point-light count stable. Gameplay still updates the
// original lights, including lights beneath items removed from the scene.
export function mobileLighting(scene, flashlightFill) {
  const sources = [];
  scene.traverse((light) => {
    if (!light.isPointLight || light === flashlightFill || light.userData.opticalSlot) return;
    light.layers.disable(0);
    sources.push({ light, position: new T.Vector3(), score: 0 });
  });
  const slots = Array.from({ length: 5 }, () => {
    const lamp = new T.PointLight(0xffffff, 0);
    scene.add(lamp);
    return lamp;
  });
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
      const lamp = slots[i],
        entry = sources[i];
      // All five slots remain present in the shader. Varying point-light count
      // would compile new shaders on the first camera turn after every preset.
      lamp.visible=true;
      if (i>=budget || !entry?.score) {
        lamp.intensity = 0;
        continue;
      }
      const { light, position } = entry;
      lamp.position.copy(position);
      lamp.color.copy(light.color);
      lamp.intensity = light.intensity;
      lamp.decay = light.decay;
      lamp.distance = light.distance;
    }
  };
}
