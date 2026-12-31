import {wetSurfaceResponse} from "./natural-surface-wetness.js";
import * as T from "three";
import { waterReflectionGLSL } from "./water-reflection.js";
import { INTRO_CAMP } from "./intro-camp-layout.js";
import { puddleSurfaceTexels, PUDDLE_TILE_METRES, rainSurfaceAmount, rainVisualDetail, nearestRainCovers } from "./rain-surface-data.js";

const MAX_COVERS=4;
const TENT_COVER=Object.freeze({
  x:INTRO_CAMP.tent.x,z:INTRO_CAMP.tent.z,halfX:INTRO_CAMP.tent.width/2,halfZ:INTRO_CAMP.tent.depth/2
});
const vertexVaryings=`
  varying vec2 vRainWorldXZ;
  varying float vRainWorldY;
  varying float vRainUp;`;
const fragmentUniforms=`
  uniform float rainWet;
  uniform float rainPool;
  uniform float rainTime;
  uniform float rainRingLayers;
  uniform vec4 rainCover[4];
  varying vec2 vRainWorldXZ;
  varying float vRainWorldY;
  varying float vRainUp;
  float rainExposed(vec2 p){
    float exposure=1.0;
    for(int i=0;i<4;i++){
      vec4 roof=rainCover[i];
      vec2 edge=abs(p-roof.xy)-roof.zw;
      exposure=min(exposure,smoothstep(-.12,.34,max(edge.x,edge.y)));
    }
    return exposure;
  }
`;
const ringFunctions=`
  uniform sampler2D rainPuddleMap;
  // A different drop centre and cycle per cell; expanding transient rings,
  // not a static concentric graphic and not a reflection render pass.
  float rainHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 rainRing(vec2 world,float scale,float salt){
    vec2 p=world*scale+vec2(salt,-salt*.73),cell=floor(p);
    vec2 centre=vec2(.24)+.52*vec2(rainHash(cell+7.13),rainHash(cell+24.31));
    vec2 delta=fract(p)-centre;float d=length(delta);
    float phase=fract(rainTime*.84+rainHash(cell+51.27));
    float radius=.035+.39*phase;
    float diff=d-radius;
    // The local normal tilts either side of the expanding wave crest.
    float ring=(1.0-smoothstep(.010,.036,abs(diff)))*(1.0-phase)*smoothstep(0.0,.08,phase);
    vec2 dir=delta/max(d,.01);
    return vec3(dir*ring*sin(clamp(diff/.027,-1.0,1.0)*3.14159265),ring);
  }
`;

function attachShared(shader,uniforms,instanced=false,extra=""){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>"+vertexVaryings)
    .replace("#include <begin_vertex>",`#include <begin_vertex>
      vec4 rainWorld=vec4(transformed,1.0);
      vec3 rainWorldNormal=normal;
      ${instanced?'#ifdef USE_INSTANCING\n rainWorld=instanceMatrix*rainWorld; rainWorldNormal=mat3(instanceMatrix)*rainWorldNormal;\n #endif':''}
      vec3 rainWorldPos=(modelMatrix*rainWorld).xyz;
      vRainWorldXZ=rainWorldPos.xz;
      vRainWorldY=rainWorldPos.y;
      vRainUp=normalize(mat3(modelMatrix)*rainWorldNormal).y;
    `);
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>"+fragmentUniforms+extra);
}

// Lightweight visual state driven exclusively by the existing weatherAt result.
// The independent water/terrain collision and gameplay systems never read it.
export function createRainSurface(reflection=null){
  const size=256,map=new T.DataTexture(puddleSurfaceTexels(size),size,size,T.RGBAFormat);
  map.name="woods-rain-micro-basins";
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
  const covers=Array.from({length:MAX_COVERS},()=>new T.Vector4(1e6,1e6,0,0));
  const uniforms={rainWet:{value:0},rainPool:{value:0},rainTime:{value:0},rainRingLayers:{value:1},rainCover:{value:covers}};
  const reflectUniforms=reflection?.uniforms??{localWaterReflection:{value:map},localWaterReflectionMatrix:{value:new T.Matrix4()},localWaterReflectionInfo:{value:new T.Vector4()}};
  let lastX=Infinity,lastZ=Infinity,lastRooms=null,coverCount=0,detailLevel=1;

  function set({intensity=0,elapsed=0,cameraX=0,cameraZ=0,rooms=[],detail=1,reducedMotion=false}={}){
    const outdoor=Number.isFinite(cameraX)&&Number.isFinite(cameraZ)&&cameraZ<400;
    const weather=rainSurfaceAmount(outdoor?intensity:0);
    const profile=rainVisualDetail(detail,reducedMotion);detailLevel=profile.level;
    uniforms.rainWet.value=weather.wet;uniforms.rainPool.value=weather.pool;
    uniforms.rainTime.value=Number.isFinite(elapsed)?elapsed:0;
    uniforms.rainRingLayers.value=profile.ringLayers;
    if(weather.wet>0&&(rooms!==lastRooms||Math.hypot(cameraX-lastX,cameraZ-lastZ)>2)){
      const selected=nearestRainCovers([...rooms,TENT_COVER],cameraX,cameraZ,MAX_COVERS);
      for(let i=0;i<MAX_COVERS;i++){
        const roof=selected[i];covers[i].set(roof?.x??1e6,roof?.z??1e6,roof?.halfX??0,roof?.halfZ??0);
      }
      lastX=cameraX;lastZ=cameraZ;lastRooms=rooms;coverCount=selected.length;
    }
  }

  function applyTerrain(shader){
    attachShared(shader,{...uniforms,...reflectUniforms,rainPuddleMap:{value:map}},false,ringFunctions+waterReflectionGLSL);
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        float rainSoilWet=0.0,rainPuddle=0.0,rainHalo=0.0,rainDepth=0.0;
        vec3 rainRipple=vec3(0.0);
        // Uniform dry branch skips every extra data texture/ring operation.
        if(rainWet>.001){
          float exposed=rainExposed(vRainWorldXZ);
          vec2 puddleUV=vRainWorldXZ/${PUDDLE_TILE_METRES.toFixed(1)};
          // Warp the authored microbasin field over noncommensurate world
          // wavelengths; separate nearby wet depressions instead of repeats.
          puddleUV+=vec2(sin(vRainWorldXZ.x*.083+vRainWorldXZ.y*.113)+.37*sin(vRainWorldXZ.y*.229),sin(vRainWorldXZ.y*.094-vRainWorldXZ.x*.131)+.41*sin(vRainWorldXZ.x*.173))*.11;
          vec3 micro=texture2D(rainPuddleMap,puddleUV).rgb;
          float flatness=smoothstep(.94,.994,vRainUp);
          float path=clamp(vOutdoorLayers.x,0.0,1.0);
          float shore=clamp(vOutdoorLayers.y,0.0,1.0);
          // Pools grow only inside irregular micro-basins of flat terrain.
          // Steep banks and sheltered ground remain mud rather than water.
          // Retain the established irregular mask, but let small gravel tops
          // emerge at the banks. Wider, continuously filtered coverage
          // removes bright cutout rims and grazing-angle stipple.
          float drainage=.023*sin(vRainWorldXZ.x*.31+vRainWorldXZ.y*.213)+.014*sin(vRainWorldXZ.y*.49-vRainWorldXZ.x*.27);
          float threshold=mix(.81,.51,path)-.035*micro.b+.055*(outdoorSample.a-.5)+drainage;
          rainHalo=exposed*rainWet*micro.g*flatness;
          rainSoilWet=exposed*rainWet*(.34+.42*micro.g+.24*(1.0-outdoorSample.a));
          float edgeWidth=clamp(1.3*fwidth(micro.r),.085,.14);
          rainPuddle=exposed*rainPool*flatness*(1.0-.70*shore)*
             smoothstep(threshold-edgeWidth,threshold+edgeWidth*.74,micro.r);
          rainDepth=smoothstep(threshold-.035,1.0,micro.r)*rainPuddle;
          vec3 soaked=diffuseColor.rgb*mix(1.0,.67,rainSoilWet);
          // Shallow rainwater reveals the actual underlying sediment; deeper
          // centres attenuate that same colour, never paint a uniform blue.
          vec3 sediment=soaked*exp(-rainDepth*vec3(.71,.64,.58));
          diffuseColor.rgb=mix(soaked,sediment,rainPuddle);
          if(rainPuddle>.08&&rainRingLayers>.5){
            rainRipple=rainRing(vRainWorldXZ,1.14,0.0);
            if(rainRingLayers>1.5)rainRipple+=rainRing(vRainWorldXZ,1.63,9.24)*.67;
          }
        }
      `).replace("#include <metalnessmap_fragment>",`
        float mudRoughness=mix(.51,.83,clamp(outdoorSample.a,0.0,1.0));
        roughnessFactor=mix(roughnessFactor,mudRoughness,rainSoilWet);
        // Keep feathered edges rougher to suppress the old specular
        // stipple and preserve small gravel. Only the water centre is smooth.
        float waterCore=smoothstep(.025,.40,rainPuddle);
        float poolRoughness=.19;
        // The entire contiguous water film uses one dielectric lobe, then
        // coverage blends it into mud. Avoid roughness bands that outline
        // every basin with a manufactured bright/dark ring.
        roughnessFactor=mix(roughnessFactor,poolRoughness,waterCore);
        #include <metalnessmap_fragment>
      `).replace("#include <clearcoat_normal_fragment_begin>",`
        if(rainSoilWet>.001)normal=normalize(mix(normal,nonPerturbedNormal,rainHalo*.48));
        if(rainPuddle>.015){
          vec2 ripple=rainRipple.xy*.12;
          vec3 surfaceNormal=normalize(mat3(viewMatrix)*vec3(ripple.x,1.0,ripple.y));
          normal=normalize(mix(normal,surfaceNormal,waterCore*.98));
        }
        #include <clearcoat_normal_fragment_begin>
      `).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
        if(rainPuddle>.001){
          float ndv=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
          float fresnel=waterDielectricFresnel(ndv);
          vec3 world=vec3(vRainWorldXZ.x,vRainWorldY,vRainWorldXZ.y);
          vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
          float planarWeight;
          vec3 local=waterProjectedReflection(world,worldNormal,poolRoughness,1.0,planarWeight);
          // The cloudy horizon is a broad, neutral dielectric lobe. It
          // remains visible even when the small planar probe is dominated
          // by a black nearby silhouette. No diffuse tint to "paint" water.
          vec3 reflectedDir=reflect(-inverseTransformDirection(normalize(vViewPosition),viewMatrix),worldNormal);
          vec3 stormLight=mix(vec3(.065,.074,.076),vec3(.040,.049,.048),clamp(reflectedDir.y,0.0,1.0));
          local=max(local,stormLight*.68);
          reflectedLight.indirectSpecular+=stormLight*fresnel*rainPuddle*.72*(1.0-planarWeight*.65);
          // Coverage-weight the water lobe; avoid contrast mouldings at
          // banks rather than introducing a second outline/suppression band.
          reflectedLight.directSpecular*=mix(1.0,rainPuddle,waterCore);
          // Neutral reflected sky in true dielectric proportion. Existing
          // environment PBR and local lights continue to supply highlights.
          #ifndef USE_ENVMAP
            reflectedLight.indirectSpecular+=rainPuddle*vec3(.075,.083,.074)*fresnel;
          #endif
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,local*fresnel,rainPuddle*planarWeight*.74);
          // Water loses diffuse light at glancing angle as reflection grows.
          reflectedLight.directDiffuse*=1.0-rainPuddle*fresnel*.87;
          reflectedLight.indirectDiffuse*=1.0-rainPuddle*fresnel*.87;
        }
      `);
  }

  function applyDeck(shader){
    attachShared(shader,uniforms,true);
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float deckWet=0.0;
      if(rainWet>.001)deckWet=rainWet*smoothstep(.54,.92,vRainUp)*rainExposed(vRainWorldXZ);
      diffuseColor.rgb*=1.0-.26*deckWet;
    `).replace("#include <metalnessmap_fragment>",`
      roughnessFactor=mix(roughnessFactor,.49,deckWet);
      #include <metalnessmap_fragment>
    `);
  }
  function applyNatural(shader,category,{mask='1.0'}={}){
    const target=wetSurfaceResponse(category,1);
    attachShared(shader,uniforms,true);
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float naturalWet=0.0;
      if(rainWet>.001 && (${mask})>.5) naturalWet=rainWet*rainExposed(vRainWorldXZ)*(0.35+0.65*smoothstep(.15,.95,abs(vRainUp)));
      diffuseColor.rgb*=mix(1.0,${target.darken.toFixed(3)},naturalWet);
    `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,${target.roughness.toFixed(3)},naturalWet);`);
  }
  return {set,applyTerrain,applyDeck,applyNatural,debug:()=>({wet:uniforms.rainWet.value,pool:uniforms.rainPool.value,detail:detailLevel,ringLayers:uniforms.rainRingLayers.value,coverCount})};
}
