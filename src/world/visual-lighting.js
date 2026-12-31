// The pinned Three.js r182 spotlight currently treats a handheld bulb as a
// mathematical point source. Give it a finite optical source radius without
// touching gameplay range/cone, battery, directional or point lighting.
const OPTICAL_RADIUS2=9.61;
const original='light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );';
export function softTorchAttenuation(distance){
  if(distance===Infinity)return 1;
  if(!Number.isFinite(distance)||distance<=0)return 0;
  const d2=distance*distance;
  return d2/(d2+OPTICAL_RADIUS2);
}
export function patchSpotlightChunk(source){
  if(typeof source!=='string')return null;
  if(source.includes('woodsSoftTorch'))return source;
  if(source.split(original).length!==2)return null;
  return source.replace(original,`float woodsSoftTorch = lightDistance * lightDistance;
            // Keep the near-field irradiance bounded, fading back to physical inverse-square light.
            light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay ) * (woodsSoftTorch / (woodsSoftTorch + ${OPTICAL_RADIUS2.toFixed(2)}));`);
}
export function installSoftSpotlight(shaderChunks){
  const next=patchSpotlightChunk(shaderChunks?.lights_pars_begin);
  if(!next)return false;
  try {shaderChunks.lights_pars_begin=next;return shaderChunks.lights_pars_begin===next;}catch{return false;}
}
export function contactShadowOpacity({enabled=false,visible=false,distance=Infinity,height=Infinity}={}){
 if(!enabled||!visible||!Number.isFinite(distance)||!Number.isFinite(height)||distance<0||height<-.1||height>.8||distance>=16)return 0;
 return .32*Math.min(1,Math.max(0,(16-distance)/12))*Math.max(0,1-height/.8);
}
export function heightFogWeight(cameraY,worldY){
 const relativeHeight=Math.max(-2.2,worldY-cameraY);
 return .58+.94*Math.exp(-Math.max(0,relativeHeight+1.6)*.72);
}
// Continuous height-aware atmosphere at the cost of one varying and a
// single scalar exp. No fog sprites, overdraw volumes or second render pass.
// The pinned shader chunks are verified together before any is changed.
export function patchHeightFog(chunks){
 const keys=['fog_pars_vertex','fog_vertex','fog_pars_fragment','fog_fragment'];
 const anchors=['varying float vFogDepth;','vFogDepth = - mvPosition.z;','varying float vFogDepth;','float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );'];
 const values=keys.map(k=>chunks?.[k]);
 if(values.every(x=>typeof x==='string'&&x.includes('woodsFogHeight')))return Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
 if(values.some((v,i)=>typeof v!=='string'||v.split(anchors[i]).length!==2))return null;
 const replacement=[
  anchors[0]+'\n varying float woodsFogHeight;',
  anchors[1]+'\n woodsFogHeight = cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz);',
  anchors[2]+'\n varying float woodsFogHeight;',
  'float woodsFogWeight = .58 + .94 * exp(-max(0.0, woodsFogHeight-cameraPosition.y+1.6) * .72);\n float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth * woodsFogWeight );'
 ];
 return Object.fromEntries(keys.map((k,i)=>[k,values[i].replace(anchors[i],replacement[i])]));
}
export function installHeightFog(shaderChunks){
 const next=patchHeightFog(shaderChunks);if(!next)return false;
 const base=Object.fromEntries(Object.keys(next).map(k=>[k,shaderChunks[k]]));
 try{Object.assign(shaderChunks,next);return true;}catch{
  try{Object.assign(shaderChunks,base);}catch{}return false;
 }
}
const unit=x=>Math.max(0,Math.min(1,x));
const gradual=(a,b,x)=>{const t=unit((x-a)/(b-a));return t*t*(3-2*t);};
export function zoneAtmosphere({shore=Infinity,cave=Infinity,darkwood=0,rain=0,belowGround=false}={}){
 if(belowGround)return {fogScale:.72,shoreMix:0,caveMix:1,ambientScale:.55};
 const shoreMix=1-gradual(0,22,Number.isFinite(shore)?Math.max(0,shore):22);
 const caveMix=1-gradual(0,18,Number.isFinite(cave)?Math.max(0,cave):18);
 const weather=Number.isFinite(rain)?unit(rain):0;
 return {fogScale:1+.38*unit(darkwood)+.13*shoreMix+.09*weather+.04*caveMix,shoreMix,caveMix,
   ambientScale:1.6-.13*caveMix};
}
