import * as T from 'three';
import {nightSkyWeather,skyNoise} from './night-sky-data.js';
// Fixed angular gradient and a small original tileable cloud map. No
// volumetric rendering, post pass, external sky photo or shadow-map changes.
// Draw the far-depth sky after opaque geometry so early depth testing skips
// cloud/gradient fragment work behind terrain, buildings and foliage.
export function createNightSky(scene){
 const width=256,height=128,data=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data[y*width+x]=Math.round(255*skyNoise(x/width,y/height));
 const clouds=new T.DataTexture(data,width,height,T.RedFormat);
 clouds.magFilter=clouds.minFilter=T.LinearFilter;clouds.wrapS=clouds.wrapT=T.RepeatWrapping;clouds.needsUpdate=true;
 const uniforms={woodsSkyFarDepth:{value:1},cloudMap:{value:clouds},horizon:{value:new T.Color(0x1b262c)},zenith:{value:new T.Color(0x060d1b)},
  moonDirection:{value:new T.Vector3(-.5,.7,-.4).normalize()},rain:{value:0},
  cloudColor:{value:new T.Color(0x283c50)},cloudOpacity:{value:.14},offset:{value:0},detail:{value:1}};
 const material=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:`uniform float woodsSkyFarDepth;varying vec3 skyDirection;void main(){skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);if(woodsSkyFarDepth>.5)gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D cloudMap;uniform vec3 horizon,zenith,cloudColor;uniform float cloudOpacity,offset,detail,rain;uniform vec3 moonDirection;varying vec3 skyDirection;
  void main(){
    vec3 dir=normalize(skyDirection);
    float h=max(0.0,dir.y);
    // Taller ridgelines merge into a slate horizon while the upper sky
    // remains dark. The far side of the moon has a physically motivated glow.
    vec3 c=mix(horizon,zenith,smoothstep(.015,.66,h));
    float glow=pow(max(0.0,dot(dir,moonDirection)),9.0);
    c+=vec3(.011,.018,.029)*glow*(1.0-.65*rain);
    vec2 uv=vec2(atan(dir.z,dir.x)/6.2831853+.5+offset,asin(clamp(dir.y,-1.0,1.0))/3.14159265+.5);
    float cloud=texture2D(cloudMap,uv).r;
    if(detail>1.5)cloud=cloud*.77+texture2D(cloudMap,uv*vec2(1.7,1.25)+vec2(.13,-offset*.6)).r*.23;
    float density=smoothstep(.34,.68,cloud)*smoothstep(.015,.16,h)*min(1.,cloudOpacity*1.66);
    c+=vec3(.012,.022,.038)*smoothstep(.0,.11,h)*(1.-smoothstep(.12,.59,h))*(.8+.2*glow);
    // Layering and a directional rim distinguish rain bands from plain gray.
    vec3 silver=cloudColor*(.32+1.16*glow);
    c=mix(c,silver,density);
    gl_FragColor=vec4(c,1.0);
    #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.SphereGeometry(148,18,12),material);
 sky.name='woods-night-sky';sky.renderOrder=10000;sky.frustumCulled=false;
 // Preserve the shorter title-camera clipping contract.
 sky.onBeforeRender=(_renderer,_scene,camera)=>{uniforms.woodsSkyFarDepth.value=camera.far>=148?1:0;};
 scene.add(sky);
 const moonBase=new T.Color(0xcbd6d0);
 return {update({position,elapsed=0,rain=0,detail=1,reducedMotion=false,visible=true,fogColor,moon,stars}={}){
  sky.visible=visible;
  if(!visible)return;
  sky.position.copy(position);if(fogColor)uniforms.horizon.value.copy(fogColor);
  const state=nightSkyWeather(rain,detail,reducedMotion);
  uniforms.rain.value=rain;
  if(moon)uniforms.moonDirection.value.copy(moon.position).sub(position).normalize();
  uniforms.detail.value=state.detail;uniforms.cloudOpacity.value=state.cloudOpacity;uniforms.offset.value=elapsed*state.drift;
  if(moon)moon.material.color.copy(moonBase).multiplyScalar(state.moonVisibility);
  if(stars)stars.material.opacity=state.starOpacity;
 }};
}
