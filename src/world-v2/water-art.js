import * as T from 'three';
import { WATER_Y, WATER_TILE, waterDepth, waterTilePatches } from './water-layout.js';

// Physically grounded water surface with a depth tint baked from the exact
// rendered terrain lattice. The normal texture and flowing specular ripples
// remain lightweight on phones. No reflection render pass or extra lights.
export function createWaterArt(scene,terrain,flowAt){
  const width=577,height=385,depthData=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const d=Math.round(waterDepth(terrain(i*2-576,j*2-384))*255);
    const f=d?flowAt(i*2-576,j*2-384):{x:0,z:0};
    depthData.set([d,Math.round((f.x*.5+.5)*255),Math.round((f.z*.5+.5)*255),255],(j*width+i)*4);
  }
  const depth=new T.DataTexture(depthData,width,height);depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true;
  const data=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++){
    const u=(i%128)*Math.PI/64,v=Math.floor(i/128)*Math.PI/64;
    const a=6*u+3*Math.sin(v*2)+v*11,b=v*17+2*Math.cos(u*2);
    data.set([128+19*Math.sin(a)+8*Math.cos(b),128+25*Math.sin(b)+13*Math.cos(a),247,255],i*4);
  }
  const normals=new T.DataTexture(data,128,128);normals.wrapS=normals.wrapT=T.RepeatWrapping;
  normals.repeat.set(90,60);normals.minFilter=normals.magFilter=T.LinearFilter;normals.needsUpdate=true;
  const time={value:0};
  const material=new T.MeshStandardMaterial({color:0xffffff,normalMap:normals,normalScale:new T.Vector2(.58,.58),roughness:.44,metalness:.10,emissive:0x041011});
  material.customProgramCacheKey=()=> 'woods-water-depth-flow-v2';
  material.onBeforeCompile=shader=>{
    shader.uniforms.waterDepthMap={value:depth};shader.uniforms.waterTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWaterXZ;').replace('#include <project_vertex>','#include <project_vertex>\nvWaterXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D waterDepthMap;\nuniform float waterTime;\nvarying vec2 vWaterXZ;').replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uvDepth=(vWaterXZ+vec2(576.0,384.0)+vec2(1.0))/vec2(1154.0,770.0);
      vec3 field=texture2D(waterDepthMap,uvDepth).rgb;
      float d=field.r; vec2 flow=field.gb*2.0-1.0;
      vec2 detail=vWaterXZ-flow*waterTime*.9-vec2(.045,-.065)*waterTime;
      float shallow=1.0-smoothstep(0.0,0.65,d);
      float wave=sin(detail.x*4.4+detail.y*1.6+0.65*sin(detail.y*2.7-waterTime*.22)+.4*sin(detail.x*.47+detail.y*.32));
      float crossWave=sin(detail.x*1.1-detail.y*5.7+waterTime*.42);
      float silver=pow(max(0.0,wave*.68+crossWave*.32),12.0);
      float lip=(1.0-smoothstep(0.03,.22,d))*smoothstep(.0,.04,d);
      float rippledLip=lip*(.32+.68*smoothstep(.15,.83,wave));
      float grazing=pow(1.0-abs(normalize(vec3(cameraPosition.x-vWaterXZ.x,cameraPosition.y+.25,cameraPosition.z-vWaterXZ.y)).y),3.0);
      vec3 deep=vec3(.008,.024,.027),mud=vec3(.044,.051,.035);
      diffuseColor.rgb=mix(deep,mud,shallow)+vec3(.020,.032,.035)*grazing+silver*vec3(.036,.054,.057)*(.25+.75*grazing)+rippledLip*vec3(.12,.15,.14);
    `);
  };
  const meshes=[];
  for(const patch of waterTilePatches(terrain)){
    const positions=[],uv=[],norm=[],indices=[];
    for(const {x,z} of patch.tiles){
      const k=positions.length/3;
      for(const [a,b] of [[x,z],[x,z+WATER_TILE],[x+WATER_TILE,z+WATER_TILE],[x+WATER_TILE,z]]){
        positions.push(a-patch.x,0,b-patch.z);uv.push((a+576)/1152,(b+384)/768);norm.push(0,1,0);
      }
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setIndex(indices);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);mesh.name='watershed-tile';mesh.position.set(patch.x,WATER_Y,patch.z);scene.add(mesh);meshes.push(mesh);
  }
  return {meshes,update(x,z,elapsed,range){
    time.value=elapsed;normals.offset.set(elapsed*.011,-elapsed*.026);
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
