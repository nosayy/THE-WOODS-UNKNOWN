const wetValues={stone:[.58,.79],bark:[.72,.83],root:[.68,.81],timber:[.64,.81],deck:[.49,.74]};
export const naturalWeatherSurface=category=>Object.hasOwn(wetValues,category);
export function wetSurfaceResponse(category,wet){
 const [rough,dark]=wetValues[category]??[.92,1],w=Math.max(0,Math.min(1,Number(wet)||0));
 return {roughness:.92+(rough-.92)*w,darken:1+(dark-1)*w};
}
export function attachNaturalRain(material,rain,category){
 const old=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){old.call(this,shader,renderer);rain.applyNatural(shader,category);};
 material.customProgramCacheKey=()=>key+'-wet-'+category;
 return material;
}
