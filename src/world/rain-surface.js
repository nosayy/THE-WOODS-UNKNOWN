import * as T from "three";
import { INTRO_CAMP } from "./intro-camp-layout.js";
import { puddleSurfaceTexels, PUDDLE_TILE_METRES, rainSurfaceAmount, rainVisualDetail, nearestRainCovers } from "./rain-surface-data.js";

const MAX_COVERS=4;
const TENT_COVER=Object.freeze({
  x:INTRO_CAMP.tent.x,z:INTRO_CAMP.tent.z,halfX:INTRO_CAMP.tent.width/2,halfZ:INTRO_CAMP.tent.depth/2
});
const vertexVaryings=`
  varying vec2 vRainWorldXZ;
  varying float vRainUp;`;
const fragmentUniforms=`
  uniform float rainWet;
  uniform float rainPool;
  uniform float rainTime;
  uniform float rainRingLayers;
  uniform vec4 rainCover[4];
  varying vec2 vRainWorldXZ;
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
    float ring=(1.0-smoothstep(.011,.037,abs(diff)))*(1.0-phase)*(1.0-phase)*smoothstep(0.0,.07,phase);
    vec2 dir=delta/max(d,.01);
    return vec3(dir*ring*sign(diff),ring);
  }
`;

function attachShared(shader,uniforms,instanced=false,extra=""){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>"+vertexVaryings)
    .replace("#include <begin_vertex>",`#include <begin_vertex>
      vec4 rainWorld=vec4(transformed,1.0);
      vec3 rainWorldNormal=normal;
      ${instanced?'#ifdef USE_INSTANCING\n rainWorld=instanceMatrix*rainWorld; rainWorldNormal=mat3(instanceMatrix)*rainWorldNormal;\n #endif':''}
      vRainWorldXZ=(modelMatrix*rainWorld).xz;
      vRainUp=normalize(mat3(modelMatrix)*rainWorldNormal).y;
    `);
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>"+fragmentUniforms+extra);
}

// Lightweight visual state driven exclusively by the existing weatherAt result.
// The independent water/terrain collision and gameplay systems never read it.
export function createRainSurface(){
  const size=256,map=new T.DataTexture(puddleSurfaceTexels(size),size,size,T.RGBAFormat);
  map.name="woods-rain-micro-basins";
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
  const covers=Array.from({length:MAX_COVERS},()=>new T.Vector4(1e6,1e6,0,0));
  const uniforms={rainWet:{value:0},rainPool:{value:0},rainTime:{value:0},rainRingLayers:{value:1},rainCover:{value:covers}};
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
    attachShared(shader,{...uniforms,rainPuddleMap:{value:map}},false,ringFunctions);
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        float rainSoilWet=0.0,rainPuddle=0.0,rainHalo=0.0;
        vec3 rainRipple=vec3(0.0);
        // Uniform dry branch skips every extra data texture/ring operation.
        if(rainWet>.001){
          float exposed=rainExposed(vRainWorldXZ);
          vec3 micro=texture2D(rainPuddleMap,vRainWorldXZ/${PUDDLE_TILE_METRES.toFixed(1)}).rgb;
          float flatness=smoothstep(.94,.994,vRainUp);
          float path=clamp(vOutdoorLayers.x,0.0,1.0);
          float shore=clamp(vOutdoorLayers.y,0.0,1.0);
          // Pools grow only inside irregular micro-basins of flat terrain.
          // Steep banks and sheltered ground remain mud rather than water.
          float threshold=mix(.81,.51,path)-.035*micro.b;
          rainHalo=exposed*rainWet*micro.g*flatness;
          rainSoilWet=exposed*rainWet*(.62+.38*micro.g);
          rainPuddle=exposed*rainPool*flatness*(1.0-.70*shore)*
             smoothstep(threshold-.075,threshold+.045,micro.r);
          vec3 soaked=diffuseColor.rgb*mix(1.0,.62,rainSoilWet);
          float depthTint=smoothstep(threshold,1.0,micro.r);
          vec3 sediment=soaked*mix(.36,.14,depthTint)+vec3(.004,.008,.009);
          diffuseColor.rgb=mix(soaked,sediment,rainPuddle*.96);
          if(rainPuddle>.08&&rainRingLayers>.5){
            rainRipple=rainRing(vRainWorldXZ,1.14,0.0);
            if(rainRingLayers>1.5)rainRipple+=rainRing(vRainWorldXZ,1.63,9.24)*.67;
          }
        }
      `).replace("#include <metalnessmap_fragment>",`
        roughnessFactor=mix(roughnessFactor,.64,rainSoilWet*(.62+.38*rainHalo));
        roughnessFactor=mix(roughnessFactor,.19,rainPuddle);
        #include <metalnessmap_fragment>
      `).replace("#include <clearcoat_normal_fragment_begin>",`
        if(rainPuddle>.015){
          vec3 surfaceNormal=normalize(mat3(viewMatrix)*vec3(rainRipple.x*.21,1.0,rainRipple.y*.21));
          normal=normalize(mix(normal,surfaceNormal,rainPuddle*.95));
        }
        #include <clearcoat_normal_fragment_begin>
      `).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
        if(rainPuddle>.001){
          // Low diffuse sky approximation, stronger at glancing angle.
          // Existing flashlight/moon still supply genuine dynamic specular.
          float grazing=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
          vec3 sky=vec3(.010,.018,.022)*(.38+.62*grazing);
          float distanceFade=1.0-.52*smoothstep(12.0,38.0,length(vViewPosition));
          reflectedLight.indirectSpecular+=rainPuddle*(sky*distanceFade+rainRipple.z*vec3(.006,.011,.012));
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
  return {set,applyTerrain,applyDeck,debug:()=>({wet:uniforms.rainWet.value,pool:uniforms.rainPool.value,detail:detailLevel,ringLayers:uniforms.rainRingLayers.value,coverCount})};
}
