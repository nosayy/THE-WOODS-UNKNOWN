import * as T from 'three';
import { outdoorTexels } from './ground-detail.js';

// sRGB colour and linear alpha-height in one texture. Terrain needs precisely
// two samples; timber one. Each surface is a shared material with generated
// mipmaps, no additional meshes, lights, shadow maps or render pass.
function surface(kind,repeat=1){
  const size=256,t=new T.DataTexture(outdoorTexels(kind,size),size,size,T.RGBAFormat);
  t.name='woods-outdoor-'+kind;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.repeat.set(repeat,repeat);t.needsUpdate=true;
  // Packed CC0 scan: colour on the left, linear displacement on the right.
  // Upgrade the same texture once ready, retaining the procedural fallback.
  if(kind==='forest'){
    const scan=new Image();
    scan.onload=()=>{
      if(scan.naturalWidth!==1024||scan.naturalHeight!==512)return;
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
      const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(scan,0,0);
      const colour=g.getImageData(0,0,512,512).data,height=g.getImageData(512,0,512,512).data;
      const packed=new Uint8Array(colour);
      for(let i=3;i<packed.length;i+=4)packed[i]=height[i-3];
      t.image={data:packed,width:512,height:512};t.name='woods-outdoor-forest-scan';t.needsUpdate=true;
    };
    scan.src=new URL('../../assets/textures/cc0-forest-floor-colour-height.jpg',import.meta.url).href;
  }
  return t;
}
function addRelief(shader,scale){
  // Reconstruct shallow material relief from screen-space albedo-height
  // derivatives. This is purely shading; neither floor nor collider displaces.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 surfaceDx=dFdx(-vViewPosition),surfaceDy=dFdy(-vViewPosition);
    vec3 sideDx=cross(surfaceDy,normal),sideDy=cross(normal,surfaceDx);
    float reliefDet=dot(surfaceDx,sideDx)*faceDirection;
    vec2 heightGrad=vec2(dFdx(outdoorSample.a),dFdy(outdoorSample.a))*${scale.toFixed(4)};
    if(abs(reliefDet)>0.0000001){
      vec3 gradient=sign(reliefDet)*(heightGrad.x*sideDx+heightGrad.y*sideDy);
      normal=normalize(abs(reliefDet)*normal-gradient);
    }
  `);
}
export function createTerrainMaterial(rainVisual=null){
  // Integer repetitions over a 96 m terrain chunk preserve continuity at LOD
  // borders; 3.4 m texture tile gives centimetre-scale visible stones/litter.
  const soil=surface('forest',28),trail=surface('trail',28);
  const material=new T.MeshStandardMaterial({map:soil,vertexColors:true,roughness:.96});
  material.name='woods-ground-litter-gravel';material.customProgramCacheKey=()=> 'woods-ground-litter-gravel-v1'+(rainVisual?'-rain-v1':'');
  material.onBeforeCompile=shader=>{
    shader.uniforms.outdoorTrailMap={value:trail};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 outdoorLayers;varying vec2 vOutdoorLayers;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOutdoorLayers=outdoorLayers;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D outdoorTrailMap;varying vec2 vOutdoorLayers;').replace('#include <map_fragment>',`
      vec4 soilSample=texture2D(map,vMapUv),trailSample=texture2D(outdoorTrailMap,vMapUv);
      float trailWeight=clamp(vOutdoorLayers.x,0.0,1.0);
      // Small soil-litter variation softens the interpolated terrain border
      // without changing the route itself or causing a dithering silhouette.
      float pathBlend=clamp(trailWeight+(soilSample.a-.5)*.18*4.0*trailWeight*(1.0-trailWeight),0.0,1.0);
      vec4 outdoorSample=mix(soilSample,trailSample,pathBlend);
      diffuseColor.rgb*=outdoorSample.rgb;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      // Damp shoreline darkening is preserved in the vertex tint; the roughness
      // variation catches small highlights without reflective puddle geometry.
      roughnessFactor=mix(roughnessFactor,.73,clamp(vOutdoorLayers.y,0.0,1.0));
    `);
    addRelief(shader,.038);
    rainVisual?.applyTerrain(shader);
  };
  return material;
}
export function createWeatheredDeckMaterial(rainVisual=null){
  const material=new T.MeshStandardMaterial({map:surface('deck'),roughness:.86});
  material.name='woods-weathered-deck';material.customProgramCacheKey=()=> 'woods-weathered-deck-v1'+(rainVisual?'-rain-v1':'');
  material.onBeforeCompile=shader=>{
    // Real instanced beams have wildly different aspect ratios. Keep the grain
    // along the longest *physical* face axis (including the rotated pier deck),
    // and offset every plank by its stable world transform rather than adding
    // another geometry type or forcing the same knot into every board.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vec3 dimensions=vec3(1.0);
      vec3 deckPosition=vec3(0.0);
      #ifdef USE_INSTANCING
        dimensions=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        deckPosition=instanceMatrix[3].xyz;
      #endif
      vec2 facePosition=position.xy;vec2 faceDimensions=dimensions.xy;
      if(abs(normal.y)>.5){facePosition=position.xz;faceDimensions=dimensions.xz;}
      else if(abs(normal.x)>.5){facePosition=position.zy;faceDimensions=dimensions.zy;}
      if(faceDimensions.y>faceDimensions.x){facePosition=facePosition.yx;faceDimensions=faceDimensions.yx;}
      vec2 variation=fract(sin(vec2(dot(deckPosition.xz,vec2(17.37,43.53)),dot(deckPosition.xz,vec2(89.17,11.31))))*3459.21);
      vMapUv=(facePosition+vec2(.5))*faceDimensions*vec2(.72,2.7)+variation;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 outdoorSample=texture2D(map,vMapUv);diffuseColor.rgb*=outdoorSample.rgb;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(.75,.94,clamp(outdoorSample.a,0.0,1.0));
    `);
    addRelief(shader,.012);
    rainVisual?.applyDeck(shader);
  };
  return material;
}
