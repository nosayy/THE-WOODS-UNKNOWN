// Local PBR highlight shoulder for overlit paper, timber and cave stone.
// Only reflected direct illumination above the knee is compressed. Texture,
// normal/roughness maps, indirect light, emissive, scene exposure and geometry
// are retained; no additional light, texture, pass or draw call is introduced.
const KNEE=2.5,STRENGTH=.18;
export function matteDirectGain(value){
 return Number.isFinite(value)?1/(1+STRENGTH*Math.max(value-KNEE,0)):1;
}
const DIFFUSE='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
const SPECULAR='vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
export function patchMatteFragmentShader(source){
 if(!source.includes(DIFFUSE)||!source.includes(SPECULAR))return source;
 return source.replace(DIFFUSE,`vec3 matteLumaTF = vec3(.2126,.7152,.0722);
    // Normalize by the underlying albedo so a bright light does not flatten surface grain or ink.
    float matteIrradianceTF = dot(reflectedLight.directDiffuse,matteLumaTF) / max(dot(material.diffuseColor,matteLumaTF),.02);
    float matteDirectGainTF = 1.0 / (1.0 + ${STRENGTH} * max(matteIrradianceTF - ${KNEE},0.0));
    vec3 totalDiffuse = reflectedLight.directDiffuse * matteDirectGainTF + reflectedLight.indirectDiffuse;`)
 .replace(SPECULAR,'vec3 totalSpecular = reflectedLight.directSpecular * matteDirectGainTF + reflectedLight.indirectSpecular;');
}
const applied=new WeakSet();
export function applyMatteHighlights(material){
 if(applied.has(material))return material;
 const compile=material.onBeforeCompile,cacheKey=material.customProgramCacheKey;
 material.onBeforeCompile=function(shader,renderer){
  compile?.call(this,shader,renderer);
  shader.fragmentShader=patchMatteFragmentShader(shader.fragmentShader);
 };
 material.customProgramCacheKey=function(){return (cacheKey?.call(this)??'')+'|matte-highlight-v2';};
 material.userData.matteHighlights=true;
 applied.add(material);return material;
}
