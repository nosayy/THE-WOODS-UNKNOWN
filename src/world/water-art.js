import * as T from 'three';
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
  ground.customProgramCacheKey=()=>key()+'-wet-contour-v1';
  ground.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.woodsShoreMap={value:texture};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWoodsTerrainXZ;').replace('#include <project_vertex>','#include <project_vertex>\nvWoodsTerrainXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWoodsTerrainXZ;\n'+SHOREFIELD).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(woodsShoreDistance(vWoodsTerrainXZ)<${SHORE_WET_LIMIT.toFixed(2)}) discard;`);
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
export function createWaterArt(scene,terrain,flowAt,shoreDistance,ground,bridges=[]){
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
  const material=new T.MeshStandardMaterial({color:0xffffff,normalMap:normals,normalScale:new T.Vector2(.34,.34),roughness:.48,metalness:.065,emissive:0x030907});
  material.name='woods-watershed-flow';material.customProgramCacheKey=()=> 'woods-water-contour-flow-v5';
  material.onBeforeCompile=shader=>{
    shader.uniforms.woodsShoreMap={value:shoreTexture};shader.uniforms.waterDepthMap={value:depth};shader.uniforms.waterTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWaterXZ;').replace('#include <project_vertex>','#include <project_vertex>\nvWaterXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D waterDepthMap;\nuniform float waterTime;\nvarying vec2 vWaterXZ;\n'+SHOREFIELD).replace('#include <color_fragment>',`#include <color_fragment>
      float shore=woodsShoreDistance(vWaterXZ);
      if(shore>=${SHORE_WET_LIMIT.toFixed(2)}) discard;
      float d=clamp(-shore/2.0,0.0,1.0);
      vec2 uvDepth=(vWaterXZ+vec2(576.0,384.0)+vec2(1.0))/vec2(1154.0,770.0);
      vec4 field=texture2D(waterDepthMap,uvDepth);
      vec2 flow=field.gb*2.0-1.0;float current=length(flow);
      float shallow=1.0-smoothstep(.06,.77,d);
      // Coarse wind on the still lake, faster directional bands in the river.
      vec2 detail=vWaterXZ-flow*waterTime*.95-vec2(.04,-.055)*waterTime;
      float wave=sin(detail.x*2.5+detail.y*1.25+1.6*sin(detail.y*.83+detail.x*.43-waterTime*.12)+.60*sin(detail.x*.31-detail.y*.56));
      float crossWave=sin(detail.x*.75-detail.y*4.25+.75*sin(detail.x*1.17+detail.y*.65)+waterTime*.30);
      float silver=pow(max(0.0,wave*.68+crossWave*.32),9.0);
      // Sediment at the lip merges into the darker channel. No uniform white
      // line or foam sheet: short broken wake only near actual bridge piles.
      float shingle=sin(vWaterXZ.x*13.7+vWaterXZ.y*4.5+2.2*sin(vWaterXZ.y*9.1))*sin(vWaterXZ.y*12.3-vWaterXZ.x*5.7+1.5*sin(vWaterXZ.x*7.4));
      float grit=smoothstep(.32,.82,shingle)*shallow;
      float wetLip=(1.0-smoothstep(.06,.33,d));
      float foam=field.a*smoothstep(.70,.96,wave)*(.35+silver*.65);
      float grazing=pow(1.0-abs(normalize(vec3(cameraPosition.x-vWaterXZ.x,cameraPosition.y+.25,cameraPosition.z-vWaterXZ.y)).y),3.0);
      vec3 deep=vec3(.010,.022,.021),mud=vec3(.071,.061,.042),damp=vec3(.036,.039,.025);
      diffuseColor.rgb=mix(deep,mud,shallow)+grit*vec3(.032,.030,.023);
      diffuseColor.rgb=mix(diffuseColor.rgb,damp,wetLip*.55);
      diffuseColor.rgb+=vec3(.022,.035,.038)*grazing*(1.0-wetLip*.6)+silver*vec3(.024,.033,.036)*(.15+.65*grazing+.12*current)+foam*vec3(.12,.14,.12);
      vec2 warp=vec2(sin(detail.x*.43+detail.y*.27),sin(detail.y*.31-detail.x*.25))*.09;
      vec2 waterNormalUV=vWaterXZ*vec2(.078125,.078125)+warp-flow*waterTime*.072-vec2(.003,-.004)*waterTime;
      vec2 waterCrossUV=mat2(.71,-.71,.71,.71)*waterNormalUV*1.73+vec2(.13,.41)-warp*.75;
    `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','waterNormalUV').replace('vec3 mapN = texture2D( normalMap, waterNormalUV ).xyz * 2.0 - 1.0;','vec3 mapN = mix(texture2D(normalMap,waterNormalUV).xyz,texture2D(normalMap,waterCrossUV).xyz,.43)*2.0-1.0;')).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.88,wetLip*.75+shallow*.18);`);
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
