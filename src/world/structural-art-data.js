// Original physical art contracts shared by the structural kit and its tests.
// Local shape dimensions are metres; instance scale never changes the grain size.
const family=(directional,repeat,size=256)=>Object.freeze({directional,repeat:Object.freeze(repeat),size});
export const STRUCTURAL_MATERIALS=Object.freeze({
 timber:family(true,[.52,.88],512),boards:family(true,[.50,.50],512),floor:family(true,[.66,.66],256),painted:family(true,[.42,.65],256),
 roof:family(false,[.7,.7]),roofMetal:family(false,[.85,.85]),steel:family(false,[.88,.88]),stone:family(false,[.85,.85]),concrete:family(false,[.6,.6]),
 plaster:family(false,[.82,.82]),moss:family(false,[2.1,2.1]),canvas:family(false,[1.6,1.6],512),linen:family(false,[2.0,2.0]),
});
export function metricSurfaceUV(position,normal,scale,directional=false){
 const q=position.map((p,i)=>p*scale[i]),[a,b,c]=normal.map(Math.abs);
 const axes=a>b&&a>c?[2,1]:b>c?[0,2]:[0,1];
 if(directional&&scale[axes[1]]>scale[axes[0]])axes.reverse();
 return axes.map(i=>q[i]);
}
export function patchMetricUvVertex(source,{directional=false,repeat=[1,1]}={}){
 if(!source.includes('#include <uv_vertex>'))return source;
 const scale=repeat.map(v=>Number(v).toFixed(3));
 return source.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 metricSizeTF=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
    vec3 metricOriginTF=modelMatrix[3].xyz;
    #ifdef USE_INSTANCING
      metricSizeTF*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      metricOriginTF+=instanceMatrix[3].xyz;
    #endif
    vec3 metricPositionTF=position*metricSizeTF;
    vec3 metricNormalTF=abs(normal);
    vec2 metricUvTF,metricExtentTF;
    if(metricNormalTF.x>metricNormalTF.y&&metricNormalTF.x>metricNormalTF.z){metricUvTF=metricPositionTF.zy;metricExtentTF=metricSizeTF.zy;}
    else if(metricNormalTF.y>metricNormalTF.z){metricUvTF=metricPositionTF.xz;metricExtentTF=metricSizeTF.xz;}
    else{metricUvTF=metricPositionTF.xy;metricExtentTF=metricSizeTF.xy;}
    ${directional?'if(metricExtentTF.y>metricExtentTF.x)metricUvTF=metricUvTF.yx;':''}
    // Shift complete tiles per member, not the physical direction of grain.
    metricUvTF=metricUvTF*vec2(${scale[0]},${scale[1]})+fract(metricOriginTF.xz*vec2(.127,.173)+metricOriginTF.y*.071);
    #ifdef USE_MAP
      vMapUv=(mapTransform*vec3(metricUvTF,1.)).xy;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv=(normalMapTransform*vec3(metricUvTF,1.)).xy;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=(roughnessMapTransform*vec3(metricUvTF,1.)).xy;
    #endif
    #ifdef USE_AOMAP
      vAoMapUv=(aoMapTransform*vec3(metricUvTF,1.)).xy;
    #endif`);
}
const signedPow=(x,p)=>Math.sign(x)*Math.abs(x)**p;
export function cushionRings(segments=16){
 return [[-.45,.85],[-.31,1],[.28,1],[.45,.84]].map(([y,r],j)=>Array.from({length:segments},(_,i)=>{
  const a=i/segments*Math.PI*2,fold=.018*Math.sin(a*5+j*.7)+.009*Math.sin(a*9-j);
  return [.5*r*signedPow(Math.cos(a),.44)*(1-Math.abs(fold)),y+fold,.5*r*signedPow(Math.sin(a),.49)*(1-Math.abs(fold*.7))];
 }));
}
// Bedding, stratified erosion and local fractures rather than regular spheres.
// y/width bounds are inherited from the authored tunnel; changes are visual.
export function geologicalSection(depth,a,radius,height,enclosed=false,style='cave'){
 const chamber=enclosed&&depth>21?.42:0;
 const ridge=Math.sin(a*12+Math.sin(depth*.43)*1.6+depth*.54)*.085;
 const fold=Math.sin(a*4.5-depth*.64)*.105+Math.cos(depth*2.7+a*7)*.065;
 const shape=style==='mine'?.42:.58;
 const extent=radius+chamber+ridge+fold+.12*Math.sin(depth*1.52);
 const x=Math.cos(a)*extent+.06*Math.sin(depth*.65)*Math.sin(a)**2;
 const y=-.38+Math.sin(a)**shape*(height+.48+ridge*1.6+fold*.9+.29*Math.cos(depth*.84)+chamber);
 return [x,y,-depth];
}
// Inner ring meets the tunnel mouth; apron extends outward, never across it.
export function portalApronPoint(a,t,mine=false){
 const si=Math.sin(a),co=Math.cos(a),broken=.10*Math.sin(a*13+t*7)+.065*Math.cos(a*21-t*4);
 const innerX=2.46,outerX=7.65;
 const x=co*(innerX+(outerX-innerX)*t+broken*t);
 const innerY=-.28+si**(mine?.42:.58)*4.37;
 // Rock bedding follows an asymmetric broad shoulder rather than a
 // symmetric round-shaped boulder. Centre tunnel opening is unchanged.
 const outerY=-.38+si**(mine?.38:.62)*(6.36+.55*Math.sin(a*3)+.29*Math.sin(a*7)+.40*Math.cos(a*2.7)+.22*Math.sin(a*17));
 const y=innerY*(1-t)+outerY*t+broken*si*Math.sin(Math.PI*t)*1.4;
 const z=.42-t*1.50+.34*Math.sin(a*7+t*9)*Math.sin(Math.PI*t);
 return [x,y,z];
}
