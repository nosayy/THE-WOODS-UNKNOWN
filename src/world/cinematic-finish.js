import * as T from 'three';
import {patchFilmGrain,localFxWeight,electricalSparkPhase} from './cinematic-finish-policy.js';
export function installFilmGrain(shaderChunks){
 const next=patchFilmGrain(shaderChunks?.colorspace_fragment);
 if(!next)return false;
 try{shaderChunks.colorspace_fragment=next;return shaderChunks.colorspace_fragment===next;}catch{return false;}
}
// A two-triangle overlay, not a second render target or frame post-pass.
// Only the gameplay renderer temporarily makes it visible; reflections and
// title cameras never see it. No grain animation, UI tint or input effects.
export function createCinematicVignette(scene){
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 woodsUv;void main(){woodsUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
  fragmentShader:`varying vec2 woodsUv;void main(){
    vec2 d=(woodsUv-.5)*vec2(1.48,1.0);
    float edge=smoothstep(.27,.89,length(d));
    gl_FragColor=vec4(.008,.010,.015,.15*edge*edge);
  }`});
 const overlay=new T.Mesh(new T.PlaneGeometry(2,2),material);
 overlay.name='woods-cinematic-vignette';overlay.renderOrder=99999;overlay.frustumCulled=false;overlay.visible=false;scene.add(overlay);
 return {render(renderer,view){overlay.visible=true;try{return renderer.render(scene,view);}finally{overlay.visible=false;}}};
}
// One tiny shared texture for occlusion-tested glow close to a real lamp.
// Sprite blending is source-local: no whole-frame blur, no glow on rock/skin.
export function makePracticalGlowTexture(){
 const size=48,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
  const a=Math.max(0,1-r);
  const i=(y*size+x)*4;
  data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*a*a*a);
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

// A small periodic world-space dust field. Particles are not attached to
// the camera; positions repeat only beyond the visible fade radius. One
// point draw for the whole field, no simulation or physics objects.
export function createBeamMotes(scene){
 const count=140,positions=new Float32Array(count*3),sizes=new Float32Array(count);
 let seed=945831;
 const next=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){
  positions[i*3]=next()*20;positions[i*3+1]=next()*7;positions[i*3+2]=next()*20;sizes[i]=.55+next()*.85;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));
 g.setAttribute('moteSize',new T.BufferAttribute(sizes,1));
 const uniforms={listener:{value:new T.Vector3()},forward:{value:new T.Vector3()},beam:{value:0},elapsed:{value:0},publishedSize:{value:1},practicals:{value:Array.from({length:5},()=>new T.Vector4())}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   attribute float moteSize;uniform vec3 listener,forward;uniform float beam,elapsed,publishedSize;uniform vec4 practicals[5];
   varying float opacity;varying vec3 tint;
   void main(){
    vec3 drift=vec3(sin(elapsed*.21+position.z),sin(elapsed*.27+position.x),cos(elapsed*.17+position.y))*.055;
    vec3 period=vec3(20.,7.,20.);
    vec3 p=listener+mod(position+drift-listener+period*.5,period)-period*.5;
    vec3 toMote=p-listener;float d=length(toMote);
    float cone=smoothstep(.84,.94,dot(normalize(toMote),forward));
    float b=beam*cone*smoothstep(.6,1.3,d)*(1.-smoothstep(6.5,9.,d));
    float lamp=0.;
    for(int i=0;i<5;i++){
      float r=distance(p,practicals[i].xyz);
      lamp=max(lamp,practicals[i].w*(1.-smoothstep(.7,3.8,r)));
    }
    lamp*=1.-smoothstep(6.,9.,d);
    opacity=(max(b,lamp))*.19;
    tint=mix(vec3(.63,.70,.78),vec3(.91,.67,.40),clamp(lamp-b*.35,0.,1.));
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(moteSize*publishedSize*5.5/max(1.,-mv.z),1.,3.4);
   }`,
  fragmentShader:`varying float opacity;varying vec3 tint;void main(){
    if(opacity<.003)discard;
    float circle=1.-smoothstep(.08,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(tint,opacity*circle*circle);
    #include <colorspace_fragment>
  }`});
 const points=new T.Points(g,material);points.name='woods-beam-motes';points.frustumCulled=false;points.renderOrder=31;points.visible=false;scene.add(points);
 return {
  update(camera,{torch=false,practicals=[],elapsed=0,reducedMotion=false,pixelRatio=1}={}){
    uniforms.listener.value.copy(camera.position);camera.getWorldDirection(uniforms.forward.value);
    uniforms.beam.value=torch?1:0;uniforms.elapsed.value=reducedMotion?0:elapsed;
    uniforms.publishedSize.value=pixelRatio;
    for(let i=0;i<5;i++){const source=practicals[i],v=uniforms.practicals.value[i];
      if(source&&source.intensity>3&&source.distance<15)v.set(source.position.x,source.position.y,source.position.z,Math.min(.75,source.intensity/14));
      else v.set(0,0,0,0);
    }
    points.visible=torch||uniforms.practicals.value.some(v=>v.w>0);
  },
  hide(){points.visible=false;}
 };
}

// Cold ash, not a new fire/light/interaction. Existing hearth coordinates
// and actual luminous tube socket ends are passed by the caller.
export function createLocalScenicFx(scene,{hearth,sockets=[]}={}){
 const positions=new Float32Array(24*3);
 for(let i=0;i<24;i++)positions.set([(i*.61803398875)%1,(i*.41421356)%1,(i*.75487766)%1],i*3);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));
 const u={anchor:{value:new T.Vector3()},t:{value:0},weight:{value:0},mode:{value:0},pulse:{value:-1},pixelRatio:{value:1}};
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   uniform vec3 anchor;uniform float t,weight,mode,pulse,pixelRatio;
   varying float opacity,kind;varying vec3 tint;
   void main(){
    vec3 p=anchor;float size=1.;opacity=0.;kind=mode;
    if(mode<.5){
      float age=fract(position.x+t*.14);float fade=smoothstep(.02,.14,age)*(1.-smoothstep(.72,1.,age));
      float a=position.y*6.283+age*2.7;
      float w=.035+age*.12;
      p+=vec3(cos(a)*w+age*age*.19,age*1.72,sin(a)*w);
      size=.11+age*.20;opacity=weight*fade*.095;
      tint=vec3(.31,.33,.36);
      // A few barely glowing hot specks on the cold ash itself. Static.
      if(position.x>.86){
        p=anchor+vec3((position.y-.5)*.24,-.03,(position.z-.5)*.20);
        size=.021;opacity=.28*weight;kind=2.;tint=vec3(.70,.20,.045);
      }
    }else{
      float q=clamp(pulse-position.z*.22,0.,1.);float angle=position.x*6.283;
      float r=.08+.27*q*position.y;
      p+=vec3(cos(angle)*r,-q*.44-q*q*.31,sin(angle)*r);
      opacity=weight*.50*smoothstep(0.,.11,q)*(1.-smoothstep(.24,.94,q));
      size=.019;kind=1.;tint=vec3(.93,.65,.25);
      if(position.x>.43||pulse<position.z*.22)opacity=0.;
    }
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(size*250.*pixelRatio/max(.45,-mv.z),1.,48.);
   }`,
  fragmentShader:`varying float opacity,kind;varying vec3 tint;void main(){
    if(opacity<.004)discard;
    vec2 d=(gl_PointCoord-.5)*(kind<.5?vec2(1.7,1.):vec2(1.));
    float a=1.-smoothstep(.01,.5,length(d));
    if(kind<.5)a*=a;
    gl_FragColor=vec4(tint,opacity*a);
    #include <colorspace_fragment>
  }`});
 const points=new T.Points(g,mat);points.name='woods-local-scenic-fx';points.frustumCulled=false;points.renderOrder=33;points.visible=false;scene.add(points);
 const h=hearth?new T.Vector3(...hearth):null;
 const sourcePoints=sockets.map((p,i)=>({point:new T.Vector3(...p),offset:i+1}));
 return {
  update(camera,{elapsed=0,reducedMotion=false,reducedFlashes=false,pixelRatio=1}={}){
   const cp=camera.position;points.visible=false;u.pixelRatio.value=pixelRatio;
   if(h&&cp.distanceToSquared(h)<196){
    const w=localFxWeight(cp.distanceTo(h),5,14);if(!w)return;
    u.anchor.value.copy(h);u.weight.value=w;u.mode.value=0;u.t.value=reducedMotion?1:elapsed;points.visible=true;return;
   }
   for(const {point,offset} of sourcePoints){
    if(cp.distanceToSquared(point)>=100)continue;
    const pulse=electricalSparkPhase(elapsed,offset,reducedMotion||reducedFlashes);
    if(pulse<0)continue;
    u.anchor.value.copy(point);u.weight.value=localFxWeight(cp.distanceTo(point),4,10);u.mode.value=1;u.pulse.value=pulse;points.visible=true;break;
   }
  },
  hide(){points.visible=false;}
 };
}
