import * as T from 'three';
import { outdoorTexels } from './ground-detail.js';
import {scannedStrataTextures} from './rock-scan.js';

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
// Two real CC0 photogrammetric material layers. Keep the 20.0 procedural
// material as a resilient loading/failure fallback; switch all maps atomically.
function loadTerrainScan(label){
  const loader=new T.TextureLoader();
  const url=part=>new URL('../../assets/textures/terrain/'+label+'-'+part,import.meta.url).href;
  return Promise.all([loader.loadAsync(url('albedo.jpg')),loader.loadAsync(url('normal-rough-ao.webp'))]).then(([color,detail])=>{
    for(const map of [color,detail]){
      map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(48,48);
      map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
      map.anisotropy=4;map.needsUpdate=true;
    }
    color.colorSpace=T.SRGBColorSpace;detail.colorSpace=T.NoColorSpace;
    return {color,detail};
  });
}
export function createTerrainMaterial(rainVisual=null){
  // Physically-scaled ~2 m scans, seamless across the original 96 m chunks.
  const soil=surface('forest',48),trail=surface('trail',48);
  const placeholder=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1,T.RGBAFormat);
  placeholder.repeat.set(48,48);placeholder.wrapS=placeholder.wrapT=T.RepeatWrapping;placeholder.needsUpdate=true;
  const material=new T.MeshStandardMaterial({map:soil,normalMap:placeholder,vertexColors:true,color:0xd7d8cb,roughness:.96});
  const ready={value:0},trailMap={value:trail},trailDetail={value:placeholder},litterMap={value:soil};
  const strata=scannedStrataTextures(),strataMap={value:strata.map},strataNormal={value:strata.normalMap};
  material.name='woods-ground-photogrammetry';material.customProgramCacheKey=()=> 'woods-ground-strata-v24'+(rainVisual?'-rain-v2':'');
  Promise.all([loadTerrainScan('soil'),loadTerrainScan('trail')]).then(([a,b])=>{
    material.map=a.color;material.normalMap=a.detail;trailMap.value=b.color;trailDetail.value=b.detail;
    ready.value=1;material.needsUpdate=true;
    trail.dispose();placeholder.dispose(); // retained forest-floor scan supplies the litter stratum
  }).catch(error=>console.warn('Optional terrain scans unavailable; using older surface',error));
  material.onBeforeCompile=shader=>{
    shader.uniforms.outdoorTrailMap=trailMap;
    shader.uniforms.outdoorTrailDetail=trailDetail;
    shader.uniforms.outdoorScanReady=ready;
    shader.uniforms.outdoorLitterMap=litterMap;
    shader.uniforms.outdoorStrataMap=strataMap;
    shader.uniforms.outdoorStrataNormal=strataNormal;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 outdoorLayers; attribute vec4 outdoorBiome; varying vec2 vOutdoorLayers; varying vec4 vOutdoorBiome; varying vec2 vScenicWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOutdoorLayers=outdoorLayers; vOutdoorBiome=outdoorBiome; vScenicWorld=(modelMatrix*vec4(position,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D outdoorTrailMap;uniform sampler2D outdoorTrailDetail;uniform float outdoorScanReady; uniform sampler2D outdoorLitterMap; uniform sampler2D outdoorStrataMap; uniform sampler2D outdoorStrataNormal; varying vec2 vOutdoorLayers; varying vec4 vOutdoorBiome; varying vec2 vScenicWorld;').replace('#include <map_fragment>',`
      vec4 soilSample=texture2D(map,vMapUv),trailSample=texture2D(outdoorTrailMap,vMapUv);
      float trailWeight=clamp(vOutdoorLayers.x,0.0,1.0);
      vec4 soilDetail=vec4(.5,.5,.96,1.),pathDetail=soilDetail;
      if(outdoorScanReady>.5){
        soilDetail=texture2D(normalMap,vNormalMapUv);
        pathDetail=texture2D(outdoorTrailDetail,vMapUv);
      }
      float edgeVariation=outdoorScanReady>.5?(soilDetail.a-.75)*.22:(soilSample.a-.5)*.18;
      float brokenEdge=(.48-soilDetail.b)*.38+edgeVariation*1.9;
      float pathBlend=smoothstep(.04,.94,trailWeight+brokenEdge*4.0*trailWeight*(1.0-trailWeight));
      // Ground is a succession of decomposing litter, mineral soil and
      // exposed rock. A broad non-repeating field is broken at leaf/stone scale.
      float leafEdge=clamp(vOutdoorBiome.x+(.50-soilDetail.a)*.38,0.,1.);
      float exposedRock=clamp(vOutdoorBiome.y*1.24,0.,.86)*(1.-pathBlend);
      vec2 litterUV=vScenicWorld*.58+vec2(.31,.77);
      vec4 litter=texture2D(outdoorLitterMap,litterUV);
      // Flat forest paths have exactly zero rock weight. Gradients are
      // evaluated in uniform control flow, ahead of the optional fetches.
      vec2 stoneUV=vScenicWorld*.42;
      vec2 stoneDx=dFdx(stoneUV),stoneDy=dFdy(stoneUV);
      vec4 strata=vec4(0.);
      vec2 rockXY=soilDetail.rg;
      if(exposedRock>0.0){
        strata=textureGrad(outdoorStrataMap,stoneUV,stoneDx,stoneDy);
        rockXY=textureGrad(outdoorStrataNormal,stoneUV,stoneDx,stoneDy).rg;
      }
      vec3 forestColour=mix(soilSample.rgb,litter.rgb*vec3(1.05,.97,.86),leafEdge*.78);
      forestColour*=mix(vec3(.82,.93,.79),vec3(1.13,1.05,.93),vOutdoorBiome.z);
      // Cooler, mossy hollows separated from warmer trampled shoulders.
      // Albedo breakup uses existing forest-height and large biome fields.
      float moss=smoothstep(.22,.86,vOutdoorBiome.x+.56*(litter.a-.45));
      forestColour*=mix(vec3(.84,.90,.91),vec3(.49,.81,.62),moss);
      forestColour*=.84+.60*litter.a;
      // Use the two scanned surfaces out of phase to reveal wet packed
      // tracks and rust-coloured leaf veins without another texture read.
      float loam=smoothstep(.20,.84,litter.a*.52+.48*soilDetail.a);
      forestColour*=mix(vec3(.48,.60,.59),vec3(1.32,1.15,.88),loam);
      float leafSpeck=smoothstep(.32,.68,litter.r*1.42+soilDetail.r*.36);
      trailSample.rgb*=mix(vec3(.66,.69,.68),vec3(1.40,1.23,.94),loam);
      trailSample.rgb=mix(trailSample.rgb,litter.rgb*vec3(1.34,.88,.40),leafSpeck*.38);
      trailSample.rgb*=mix(vec3(.74,.80,.85),vec3(1.09,1.04,.98),vOutdoorBiome.z);
      forestColour=mix(forestColour,strata.rgb*vec3(.83,.86,.82),exposedRock);
      vec4 outdoorSample=mix(vec4(forestColour,soilSample.a),trailSample,pathBlend);
      vec4 baseDetail=mix(soilDetail,vec4(rockXY,.88,.82),exposedRock);
      vec4 outdoorDetail=mix(baseDetail,pathDetail,pathBlend);
      diffuseColor.rgb*=outdoorSample.rgb;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(outdoorScanReady>.5)roughnessFactor=clamp(outdoorDetail.b,.58,.98);
      roughnessFactor=mix(roughnessFactor,.59,clamp(vOutdoorLayers.y,0.0,1.0));
    `).replace('#include <normal_fragment_maps>',`
      if(outdoorScanReady>.5){
        vec2 scannedXY=(outdoorDetail.rg*2.0-1.0)*.96;
        normal=normalize(tbn*vec3(scannedXY,sqrt(max(.05,1.0-dot(scannedXY,scannedXY)))));
      }else{
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 sideDx=cross(dy,normal),sideDy=cross(normal,dx);
        float det=dot(dx,sideDx)*faceDirection;
        vec2 grad=vec2(dFdx(outdoorSample.a),dFdy(outdoorSample.a))*.010;
        if(abs(det)>0.0000001)normal=normalize(abs(det)*normal-sign(det)*(grad.x*sideDx+grad.y*sideDy));
      }
    `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      if(outdoorScanReady>.5)reflectedLight.indirectDiffuse*=mix(1.0,outdoorDetail.a,.65);
    `);
    rainVisual?.applyTerrain(shader);
  };
  return material;
}
export function createWeatheredDeckMaterial(rainVisual=null){
  const material=new T.MeshStandardMaterial({map:surface('deck'),roughness:.86});
  material.name='woods-weathered-deck';material.customProgramCacheKey=()=> 'woods-weathered-deck-v1'+(rainVisual?'-rain-v2':'');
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
