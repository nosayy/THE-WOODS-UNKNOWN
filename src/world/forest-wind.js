// Shared visual-only uniforms. Rain and reduced motion already come from the
// local atmospheric system; no new animation loop or gameplay state is needed.
export function forestWindStrength(rain=0,reducedMotion=false){
 return reducedMotion?0:.45+.35*Math.max(0,Math.min(1,Number.isFinite(rain)?rain:0));
}
export function createForestWind(){
 return {woodsWindTime:{value:0},woodsWindStrength:{value:forestWindStrength()}};
}
export function updateForestWind(wind,elapsed,rain,reducedMotion){
 wind.woodsWindTime.value=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 wind.woodsWindStrength.value=forestWindStrength(rain,reducedMotion);
}
export function applyForestWindShader(shader,wind,profile){
 Object.assign(shader.uniforms,wind);
 const tree=profile==='tree';
 shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
 uniform float woodsWindTime;
 uniform float woodsWindStrength;`).replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
  // Coherent breeze travels across the stand. World positions are stable
  // between culling refreshes and quality changes, so motion never restarts.
  float woodsPhase=dot(instanceMatrix[3].xz,vec2(.31,.17));
  float woodsGust=sin(woodsWindTime*.83+woodsPhase)*.75
    +sin(woodsWindTime*1.49+woodsPhase*.73)*.25;
  float woodsAnchor=smoothstep(${tree?'.12,.95':'.025,.48'},max(0.,position.y));
  // Root/trunk base fixed; amplitudes in local size units keep the deflection
  // proportionate to plant age. Convert common wind heading to instance axes.
  vec2 woodsDirection=vec2(dot(normalize(instanceMatrix[0].xz),vec2(.86,.51)),
    dot(normalize(instanceMatrix[2].xz),vec2(.86,.51)));
  transformed.xz+=woodsDirection*(woodsAnchor*woodsAnchor*woodsGust*woodsWindStrength*${tree?'.026':'.065'});
 #endif
 `);
}
