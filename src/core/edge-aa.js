import * as T from "three";

// Experimental single-sample, contrast-adaptive spatial AA. Work on the
// already tone-mapped display pixels so scene lighting, fog and blend
// semantics stay identical. No CPU readback, depth target or temporal history.
export function createEdgeAA(renderer){
 const size=new T.Vector2(),quadScene=new T.Scene(),camera=new T.Camera();
 const uniform={image:{value:null},texel:{value:new T.Vector2(1,1)}};
 let buffer=null,frames=0;
 const material=new T.ShaderMaterial({
  uniforms:uniform,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   uniform sampler2D image;uniform vec2 texel;varying vec2 vUv;
   float luma(vec3 x){return dot(x,vec3(.299,.587,.114));}
   void main(){
    vec3 m=texture2D(image,vUv).rgb;
    float c=luma(m);
    float nw=luma(texture2D(image,vUv+texel*vec2(-1.,1.)).rgb);
    float ne=luma(texture2D(image,vUv+texel*vec2(1.,1.)).rgb);
    float sw=luma(texture2D(image,vUv+texel*vec2(-1.,-1.)).rgb);
    float se=luma(texture2D(image,vUv+texel*vec2(1.,-1.)).rgb);
    float lo=min(c,min(min(nw,ne),min(sw,se)));
    float hi=max(c,max(max(nw,ne),max(sw,se)));
    if(hi-lo<max(.025,hi*.14)){gl_FragColor=vec4(m,1.);return;}
    vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));
    float reduce=max((nw+ne+sw+se)*.025,.008);
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-3.),vec2(3.))*texel;
    vec3 a=.5*(texture2D(image,vUv+dir*(-1./6.)).rgb+texture2D(image,vUv+dir*(1./6.)).rgb);
    vec3 b=.5*a+.25*(texture2D(image,vUv+dir*(-.5)).rgb+texture2D(image,vUv+dir*.5).rgb);
    float lb=luma(b);
    gl_FragColor=vec4(mix(m,(lb<lo||lb>hi)?a:b,.85),1.);
   }`
 });
 const geometry=new T.PlaneGeometry(2,2);
 const quad=new T.Mesh(geometry,material);quad.frustumCulled=false;quadScene.add(quad);
 function reset(){buffer?.dispose();buffer=null;uniform.image.value=null;}
 function render(){
  if(renderer.getRenderTarget()!==null||renderer.getContext().isContextLost())return;
  renderer.getDrawingBufferSize(size);
  const w=Math.floor(size.x),h=Math.floor(size.y);
  if(w<1||h<1)return;
  if(!buffer||buffer.image.width!==w||buffer.image.height!==h){
   reset();buffer=new T.FramebufferTexture(w,h);
   buffer.minFilter=buffer.magFilter=T.LinearFilter;
   uniform.image.value=buffer;uniform.texel.value.set(1/w,1/h);
  }
  renderer.copyFramebufferToTexture(buffer);
  const clear=renderer.autoClear;renderer.autoClear=false;
  try{renderer.render(quadScene,camera);frames++;}
  finally{renderer.autoClear=clear;}
 }
 return {render,reset,snapshot:()=>({frames,width:buffer?.image.width??0,height:buffer?.image.height??0}),
  dispose(){reset();geometry.dispose();material.dispose();}};
}
