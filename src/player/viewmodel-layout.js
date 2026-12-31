export const VIEWMODEL_SURFACES=Object.freeze(Object.fromEntries(['sleeve','cuff','glove','pad','body','bezel','rubber','glass'].map((k,i)=>[k,i])));
export function viewmodelUV(surface,u,v){
 if(!Object.hasOwn(VIEWMODEL_SURFACES,surface))throw RangeError('Unknown viewmodel surface '+surface);
 const i=VIEWMODEL_SURFACES[surface],clamp=x=>Math.max(0,Math.min(1,x));
 return [((i%4)*256+8+clamp(u)*240)/1024,1-(Math.floor(i/4)*256+8+(1-clamp(v))*240)/512];
}
// Limit only self-illumination from the camera's near flashlight; local PBR
// normals, roughness, indirect light and ambient texture remain intact.
export function patchViewmodelLight(source){
 const diffuse='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
 const specular='vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
 if(!source.includes(diffuse)||!source.includes(specular))return source;
 return source.replace(diffuse,`float kitIrradiance = dot(reflectedLight.directDiffuse,vec3(.2126,.7152,.0722))/max(dot(material.diffuseColor,vec3(.2126,.7152,.0722)),.025);
 vec3 totalDiffuse = reflectedLight.directDiffuse*vec3(.73,.82,1.0)*min(1.0,.62/max(kitIrradiance,.001)) + reflectedLight.indirectDiffuse;`)
 .replace(specular,`float kitSpec = dot(reflectedLight.directSpecular,vec3(.2126,.7152,.0722));
 vec3 totalSpecular = reflectedLight.directSpecular*min(1.0,.042/max(kitSpec,.001)) + reflectedLight.indirectSpecular;`);
}
