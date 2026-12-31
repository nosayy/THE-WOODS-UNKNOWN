// Final material-local response after Three's BRDF. Cap the incident direct
// diffuse energy relative to base pigment and the specular peak separately;
// this prevents white torch patches without crushing texture detail in shadows.
// The small grazing boost uses only existing indirect diffuse, never an added
// light or emissive outline. Fog, shadow tests and tone mapping are unchanged.
export function actorMaterialResponse(source,{matte=.55,diffuseCap=.72,specularCap=.065,ambientEdge=.16,beamGain=false}={}){
 const diffuse='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
 const specular='vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
 if(typeof source!=='string'||source.includes('woodsActorDirectIrradiance')||!source.includes(diffuse)||!source.includes(specular))return source;
 const finite=(v,min,max,fallback)=>(Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback).toFixed(3);
 const rough=finite(matte,0,1,.55),dc=finite(diffuseCap,.1,2,.72),sc=finite(specularCap,.01,.3,.065),edge=finite(ambientEdge,0,.25,.16);
 const beam=beamGain?' * mix(.72, 1.0, clamp(woodsActorBeamGain, 0.0, 1.0))':'';
 if(beamGain)source='uniform float woodsActorBeamGain;\n'+source;
 return source.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor = max(roughnessFactor, ${rough});`)
 .replace(diffuse,`float woodsActorDirectIrradiance = max(max(reflectedLight.directDiffuse.r, reflectedLight.directDiffuse.g), reflectedLight.directDiffuse.b) / max(max(max(material.diffuseColor.r, material.diffuseColor.g),material.diffuseColor.b),.025);
  float woodsActorDirectGain = 1.0 / (1.0 + max(0.0, woodsActorDirectIrradiance - ${dc})/${dc});
  float woodsActorFacing = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
  float woodsActorEdge = 1.0 + ${edge} * pow(1.0-woodsActorFacing,2.0);
  vec3 totalDiffuse = reflectedLight.directDiffuse * woodsActorDirectGain${beam} + reflectedLight.indirectDiffuse * woodsActorEdge;`)
 .replace(specular,`float woodsActorSpecPeak = max(max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g), reflectedLight.directSpecular.b);
  float woodsActorSpecGain = 1.0 / (1.0 + max(0.0, woodsActorSpecPeak - ${sc})/${sc});
  vec3 totalSpecular = reflectedLight.directSpecular * woodsActorSpecGain${beam} + reflectedLight.indirectSpecular;`);
}
