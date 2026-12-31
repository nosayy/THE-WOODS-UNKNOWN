// One 1024² PBR atlas, five columns/four rows. Gutter edges are extruded by
// the offline authoring script. Layout is shared by all authored mesh UVs.
export const HERO_ATLAS_TILES=Object.freeze(Object.fromEntries([
 'nylon','cuff','leather','pad','anodized',
 'steel','rubber','glass','paper','bakelite',
 'enamel','brass','battery-label','medkit-label','card-label',
 'module-label','recorder-label','radio-label','paper-note','rust'
].map((name,index)=>[name,index])));
export function heroUV(kind,u,v){
 if(!Object.hasOwn(HERO_ATLAS_TILES,kind))throw RangeError('Unknown hero atlas surface '+kind);
 const i=HERO_ATLAS_TILES[kind],col=i%5,row=Math.floor(i/5),cw=204,ch=256,pad=8;
 return [(col*cw+pad+Math.max(0,Math.min(1,u))*(cw-2*pad))/1024,1-(row*ch+pad+(1-Math.max(0,Math.min(1,v)))*(ch-2*pad))/1024];
}
const envelope=(width,height,depth,scale,anchorBottom)=>Object.freeze({width,height,depth,scale,anchorBottom,centerY:anchorBottom+height/2});
export const PROP_ENVELOPES=Object.freeze({
 battery:envelope(.34,.14,.18,.57,-.19),medkit:envelope(.44,.16,.29,.75,-.19),
 recorder:envelope(.30,.075,.19,1,-.085),keycard:envelope(.106,.008,.069,1,-.05),
});

// Near camera/flashlight the unshadowed WebGL point fill can deliver hundreds
// of irradiance units to its own handle. Retain directional PBR response while
// limiting only the material's extreme direct lobe (scene light is unchanged).
export function patchHeroIrradiance(fragment,viewmodel=false){
 const diffuse='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
 const specular='vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
 if(!fragment.includes(diffuse)||!fragment.includes(specular))return fragment;
 const cap=viewmodel?0.24:1.05,shine=viewmodel?0.018:0.065;
 return fragment.replace(diffuse,`float heroIrradiance = dot(reflectedLight.directDiffuse, vec3(.2126,.7152,.0722)) / max(dot(material.diffuseColor, vec3(.2126,.7152,.0722)),.035);
    float heroDiffuseGain = min(1.0, ${cap.toFixed(2)} / max(heroIrradiance,.001));
    vec3 totalDiffuse = reflectedLight.directDiffuse * heroDiffuseGain + reflectedLight.indirectDiffuse;`)
 .replace(specular,`float heroSpecularLuma = dot(reflectedLight.directSpecular, vec3(.2126,.7152,.0722));
    float heroSpecularGain = min(1.0, ${shine.toFixed(3)} / max(heroSpecularLuma,.001));
    vec3 totalSpecular = reflectedLight.directSpecular * heroSpecularGain + reflectedLight.indirectSpecular;`);
}
