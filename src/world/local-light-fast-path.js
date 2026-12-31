// Pinned r182 Three.js shader: local light slots remain fixed, avoiding
// recompiles as lamps come/go. Skip zero-contribution per-fragment work instead.
const localCall='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const directional='#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
const marker='woodsLocalLightFast';
export function patchLocalLightFastPath(chunks){
 const pars=chunks?.lights_pars_begin,fragment=chunks?.lights_fragment_begin;
 if(typeof pars!=='string'||typeof fragment!=='string')return null;
 if(pars.includes(marker)&&fragment.includes(marker))return {lights_pars_begin:pars,lights_fragment_begin:fragment};
 if(pars.includes(marker)||fragment.includes(marker))return null;
 let next=pars;
 for(const light of ['pointLight','spotLight']){
  const anchor=`vec3 lVector = ${light}.position - geometryPosition;`;
  if(next.split(anchor).length!==2)return null;
  next=next.replace(anchor,anchor+`
    // woodsLocalLightFast: the original positive cutoff is exactly zero here.
    if ( ${light}.color == vec3( 0.0 ) ||
         ( ${light}.distance > 0.0 && dot( lVector, lVector ) >= ${light}.distance * ${light}.distance ) ) {
      light.direction = vec3( 0.0, 0.0, 1.0 );
      light.color = vec3( 0.0 );
      light.visible = false;
      return;
    }
  `);
 }
 const sections=fragment.split(directional);
 if(sections.length!==2||sections[0].split(localCall).length!==3)return null;
 const local=sections[0].replaceAll(localCall,`// woodsLocalLightFast: BRDF contributes zero for invisible local lamps.
    if ( directLight.visible ) { ${localCall} }`);
 return {lights_pars_begin:next,lights_fragment_begin:local+directional+sections[1]};
}
export function installLocalLightFastPath(chunks){
 const next=patchLocalLightFastPath(chunks);
 if(!next)return false;
 const base={lights_pars_begin:chunks.lights_pars_begin,lights_fragment_begin:chunks.lights_fragment_begin};
 try{Object.assign(chunks,next);return chunks.lights_pars_begin===next.lights_pars_begin&&chunks.lights_fragment_begin===next.lights_fragment_begin;}
 catch{try{Object.assign(chunks,base);}catch{}return false;}
}
