import * as T from 'three';
import {waterReflectionGLSL} from './water-reflection.js';
import {waterNormalTexel} from './water-surface.js';
import { WATER_Y, bridgePoint } from './water-layout.js';
import {createShoreField,shoreMeshCells,shoreWaterHeight,SHORE_MIN_X,SHORE_MIN_Z,SHORE_STEP,SHORE_WIDTH,SHORE_HEIGHT,SHORE_WET_LIMIT} from './shore-render.js';

// One exact signed field shared by the land and water renderers. Land and
// water use the complementary fragment test: no rectangular spill over the
// physical wet envelope or opaque coarse ground in the wet channel.
const SHOREFIELD=`uniform sampler2D woodsShoreMap;
  float woodsShoreDistance(vec2 xz){
    vec2 uv=((xz-vec2(${SHORE_MIN_X.toFixed(1)},${SHORE_MIN_Z.toFixed(1)}))/${SHORE_STEP.toFixed(2)}+vec2(.5))/vec2(${SHORE_WIDTH.toFixed(1)},${SHORE_HEIGHT.toFixed(1)});
    return (texture2D(woodsShoreMap,uv).r-.5)*4.0;
  }`;
function attachGroundShoreMask(ground,texture){
  // Compose existing shader hooks rather than replacing the rain/material kit.
  const previous=ground.onBeforeCompile,key=ground.customProgramCacheKey.bind(ground);
  ground.customProgramCacheKey=()=>key()+'-wet-contour-v2';
  ground.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.woodsShoreMap={value:texture};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWoodsTerrainXZ;').replace('#include <project_vertex>','#include <project_vertex>\nvWoodsTerrainXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWoodsTerrainXZ;\n'+SHOREFIELD).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(woodsShoreDistance(vWoodsTerrainXZ)<${SHORE_WET_LIMIT.toFixed(2)}) discard;`).replace('#include <color_fragment>',`#include <color_fragment>
      // Irregular deposit layers on the actual dry-side bank, independent
      // of the physical mask. Flecks and dark damp margins blend into land.
      float bankDist=woodsShoreDistance(vWoodsTerrainXZ);
      vec2 bankXZ=vWoodsTerrainXZ;
      float bankBreak=.42*sin(bankXZ.x*.88+bankXZ.y*.44)+.26*sin(bankXZ.y*1.63-bankXZ.x*.79);
      float bankBand=(1.0-smoothstep(.22,1.55,bankDist+bankBreak));
      float gravel=pow(max(0.0,sin(bankXZ.x*16.3+bankXZ.y*13.9)*sin(bankXZ.y*17.4-bankXZ.x*9.5)),2.0);
      float silt=(1.0-smoothstep(.04,.81,bankDist+bankBreak*.4));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.76,.65,.51)+vec3(.024,.020,.013)+gravel*vec3(.041,.036,.027),bankBand*.68);
      diffuseColor.rgb*=1.0-silt*.20;
    `);
  };
}
function supportFlowField(bridges){
  const supports=[];
  for(const bridge of bridges)for(const u of [-5,0,5])for(const v of [-1.48,1.48])supports.push(bridgePoint(bridge,u,v));
  return (x,z,flow)=>{
    const speed=Math.hypot(flow.x,flow.z);if(speed<.15)return 0;let foam=0;
    for(const p of supports){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz>25)continue;
      const forward=(dx*flow.x+dz*flow.z)/speed,side=(dx*flow.z-dz*flow.x)/speed;
      const wake=Math.max(0,1-Math.abs(side)/1.8)*Math.max(0,1-Math.abs(forward-1.0)/3.2);
      foam=Math.max(foam,wake*speed);}
    return Math.min(1,foam);
  };
}

// Organic visual channel with its own narrow tessellated shallows. Collision,
// bridges, floor, water audio and map trace remain owned by valley.js.
export function createWaterArt(scene,terrain,flowAt,shoreDistance,ground,bridges=[],reflection=null){
  const field=createShoreField(shoreDistance);
  const shoreTexture=new T.DataTexture(field.data,field.width,field.height,T.RedFormat,T.UnsignedByteType);
  shoreTexture.name='woods-wet-contour';shoreTexture.minFilter=shoreTexture.magFilter=T.LinearFilter;shoreTexture.unpackAlignment=1;shoreTexture.needsUpdate=true;
  attachGroundShoreMask(ground,shoreTexture);
  const width=577,height=385,depthData=new Uint8Array(width*height*4),wakeAt=supportFlowField(bridges);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=i*2-576,z=j*2-384,d=shoreDistance(x,z),f=d<2?flowAt(x,z):{x:0,z:0};
    depthData.set([Math.round(Math.max(0,Math.min(1,-d/2))*255),Math.round((f.x*.5+.5)*255),Math.round((f.z*.5+.5)*255),Math.round(wakeAt(x,z,f)*255)],(j*width+i)*4);
  }
  const depth=new T.DataTexture(depthData,width,height);depth.name='woods-current-physical-wakes';depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true;
  const data=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++)data.set(waterNormalTexel((i%128)/128,Math.floor(i/128)/128),i*4);
  const normals=new T.DataTexture(data,128,128);normals.wrapS=normals.wrapT=T.RepeatWrapping;
  normals.repeat.set(90,60);normals.magFilter=T.LinearFilter;normals.minFilter=T.LinearMipmapLinearFilter;normals.generateMipmaps=true;normals.needsUpdate=true;
  const time={value:0};
  const material=new T.MeshStandardMaterial({color:0xffffff,normalMap:normals,normalScale:new T.Vector2(.31,.31),roughness:.26,metalness:0,emissive:0x010101});
  material.name='woods-watershed-flow';material.customProgramCacheKey=()=> 'woods-water-contour-flow-v7';
  const reflectUniforms=reflection?.uniforms??{localWaterReflection:{value:depth},localWaterReflectionMatrix:{value:new T.Matrix4()},localWaterReflectionInfo:{value:new T.Vector4()}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,reflectUniforms);
    shader.uniforms.woodsShoreMap={value:shoreTexture};shader.uniforms.waterDepthMap={value:depth};shader.uniforms.waterTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWaterWorld;\nvarying vec2 vWaterXZ;').replace('#include <project_vertex>','#include <project_vertex>\nvWaterWorld=(modelMatrix*vec4(transformed,1.0)).xyz; vWaterXZ=vWaterWorld.xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D waterDepthMap;\nuniform float waterTime;\nvarying vec3 vWaterWorld;\nvarying vec2 vWaterXZ;\n'+SHOREFIELD+waterReflectionGLSL).replace('#include <color_fragment>',`#include <color_fragment>
      float shore=woodsShoreDistance(vWaterXZ);
      if(shore>=${SHORE_WET_LIMIT.toFixed(2)}) discard;
      float d=clamp(-shore/2.0,0.0,1.0);
      float slopePatch=.38*sin(vWaterXZ.x*.56+vWaterXZ.y*.39)+.31*sin(vWaterXZ.y*.17-vWaterXZ.x*.71);
      float shelfD=clamp(d+slopePatch*(1.0-d)*.31,0.0,1.0);
      vec2 uvDepth=(vWaterXZ+vec2(576.0,384.0)+vec2(1.0))/vec2(1154.0,770.0);
      vec4 field=texture2D(waterDepthMap,uvDepth);
      vec2 flow=field.gb*2.0-1.0;float current=length(flow);
      float shallow=1.0-smoothstep(.04,.92,shelfD);
      // Coarse wind on the still lake, faster directional bands in the river.
      vec2 detail=vWaterXZ-flow*waterTime*.95-vec2(.04,-.055)*waterTime;
      float wave=sin(detail.x*2.5+detail.y*1.25+1.6*sin(detail.y*.83+detail.x*.43-waterTime*.12)+.60*sin(detail.x*.31-detail.y*.56));
      float crossWave=sin(detail.x*.75-detail.y*4.25+.75*sin(detail.x*1.17+detail.y*.65)+waterTime*.30);
      float silver=pow(max(0.0,wave*.68+crossWave*.32),9.0);
      vec2 along=normalize(flow+vec2(.0001,.00004));
      vec2 crossFlow=vec2(-along.y,along.x);
      float slip=sin(dot(detail,crossFlow)*6.8+2.7*sin(dot(detail,along)*.83)+1.4*sin(detail.x*1.71+detail.y*.65)+waterTime*.27);
      float streakBreak=smoothstep(.24,.91,sin(dot(detail,along)*1.71+sin(detail.x*.39-detail.y*.73))*.5+.5);
      float streamRibbon=smoothstep(.88,.99,slip)*streakBreak*smoothstep(.10,.47,current)*smoothstep(.04,.50,d);

      // Sediment at the lip merges into the darker channel. No uniform white
      // line or foam sheet: short broken wake only near actual bridge piles.
      float shingle=sin(vWaterXZ.x*13.7+vWaterXZ.y*4.5+2.2*sin(vWaterXZ.y*9.1))*sin(vWaterXZ.y*12.3-vWaterXZ.x*5.7+1.5*sin(vWaterXZ.x*7.4));
      float grit=smoothstep(.32,.82,shingle)*shallow;
      float wetLip=(1.0-smoothstep(.06,.33,d));
      float foam=field.a*smoothstep(.70,.96,wave)*(.35+silver*.65);
      // View-dependent reflectance belongs to dielectric specular, not a
      // permanent blue colour in diffuse/albedo. At the banks real sediment
      // remains visible; the deep channel is neutral, dark forest water.
      vec3 deep=vec3(.009,.020,.023),mud=mix(vec3(.068,.056,.037),vec3(.105,.087,.055),clamp(.5+slopePatch,0.0,1.0)),damp=vec3(.047,.040,.026);
      diffuseColor.rgb=mix(deep,mud,shallow)+grit*vec3(.010,.008,.005);
      diffuseColor.rgb=mix(diffuseColor.rgb,damp,wetLip*.55);
      diffuseColor.rgb+=foam*vec3(.15,.16,.15)+streamRibbon*vec3(.012,.017,.019)+silver*vec3(.012,.018,.021);
      vec2 warp=vec2(sin(detail.x*.43+detail.y*.27),sin(detail.y*.31-detail.x*.25))*.09;
      vec2 waterNormalUV=vWaterXZ*vec2(.078125,.078125)+warp-flow*waterTime*.072-vec2(.003,-.004)*waterTime;
      vec2 waterCrossUV=mat2(.71,-.71,.71,.71)*waterNormalUV*1.73+vec2(.13,.41)-warp*.75;
    `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','waterNormalUV').replace('vec3 mapN = texture2D( normalMap, waterNormalUV ).xyz * 2.0 - 1.0;','vec3 mapN = mix(texture2D(normalMap,waterNormalUV).xyz,texture2D(normalMap,waterCrossUV).xyz,.43)*2.0-1.0;')).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(mix(.16,.29,current),.84,wetLip*.78+shallow*.15);
    `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float fresnel=waterDielectricFresnel(dot(normal,normalize(vViewPosition)));
      vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
      float planarWeight;
      vec3 local=waterProjectedReflection(vWaterWorld,worldNormal,roughnessFactor,2.0,planarWeight);
      vec3 reflectedDir=reflect(-inverseTransformDirection(normalize(vViewPosition),viewMatrix),worldNormal);
      vec3 stormLight=mix(vec3(.060,.074,.079),vec3(.034,.043,.039),clamp(reflectedDir.y,0.0,1.0));
      // Broad moonlit streaks break up long, oblique river views. Reuse
      // the world flow and ripple normals even when planar probes sleep.
      float ribbonLight=pow(max(0.,dot(reflectedDir,normalize(vec3(-.43,.30,-.83)))),19.);
      stormLight+=vec3(.115,.155,.19)*ribbonLight*(.40+.60*silver);
      local=max(local,stormLight*.72);
      float waterCoverage=1.0-.59*wetLip;
      reflectedLight.indirectSpecular+=stormLight*fresnel*(1.0-planarWeight*.65)*.75*waterCoverage;
      reflectedLight.directSpecular*=1.0-.65*wetLip;
      #ifndef USE_ENVMAP
        reflectedLight.indirectSpecular+=vec3(.065,.075,.069)*fresnel*waterCoverage;
      #endif
      reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,local*fresnel,planarWeight*waterCoverage*.72);
      reflectedLight.directDiffuse*=1.0-fresnel*waterCoverage*.87;
      reflectedLight.indirectDiffuse*=1.0-fresnel*waterCoverage*.87;
    `);
  };
  const meshes=[];
  for(const patch of field.patches){
    const positions=[],uv=[],indices=[],norm=[];
    for(const tile of patch.tiles)for(const {x,z,size} of shoreMeshCells(tile,shoreDistance)){
      const k=positions.length/3;
      for(const [a,b] of [[x,z],[x,z+size],[x+size,z+size],[x+size,z]]){
        const distance=shoreDistance(a,b),y=shoreWaterHeight(distance,terrain(a,b));
        positions.push(a-patch.x,y-WATER_Y,b-patch.z);uv.push((a+576)/1152,(b+384)/768);norm.push(0,1,0);
      }
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    if(!indices.length)continue;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setIndex(indices);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);mesh.name='watershed-contour';mesh.position.set(patch.x,WATER_Y,patch.z);scene.add(mesh);meshes.push(mesh);
  }
  return {meshes,update(x,z,elapsed,range){
    time.value=elapsed;
    for(const m of meshes){const dx=Math.max(0,Math.abs(m.position.x-x)-48),dz=Math.max(0,Math.abs(m.position.z-z)-48);m.visible=z<400&&dx*dx+dz*dz<range*range;}
  }};
}

// Organic sedges: curved tapered ribbons in a small tuft rather than cones.
export function reedGeometry(){
  const vertices=[];
  for(let i=0;i<6;i++){
    const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),tx=-dz,tz=dx,h=.62+.37*Math.sin(i*17)**2;
    const center=t=>[dx*(.06+.32*t*t),h*t,dz*(.06+.32*t*t)];
    const edge=(t,s)=>{const [x,y,z]=center(t),w=.022*Math.sin(Math.PI*t)+.012*(1-t);return [x+tx*w*s,y,z+tz*w*s];};
    for(let j=0;j<3;j++){const a=j/3,b=(j+1)/3;vertices.push(...edge(a,-1),...edge(b,-1),...edge(b,1),...edge(a,-1),...edge(b,1),...edge(a,1));}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();return geo;
}
