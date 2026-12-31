const LEVELS=Object.freeze({low:.85,balanced:1.2,high:1.6});
export function graphicsProfile(settings={},devicePixelRatio=1,mobile=true){
 const quality=Object.hasOwn(LEVELS,settings.quality)?settings.quality:'auto';
 const cap=quality==='auto'?(mobile?1.4:1.6):LEVELS[quality];
 const raw=Number(settings.brightness);
 const brightness=Number.isFinite(raw)?Math.max(.8,Math.min(1.25,raw)):1;
 return {quality,brightness,pixelRatio:Math.min(Math.max(.5,Number(devicePixelRatio)||1),cap),exposure:1.42*brightness};
}
export function attachGraphicsSettings(renderer,mobile){
 const quality=document.querySelector('#graphics-quality'),brightness=document.querySelector('#graphics-brightness'),output=document.querySelector('#graphics-brightness-value');
 let saved={};try{saved=JSON.parse(localStorage.getItem('woods-graphics-v1')??'{}')??{};}catch{}
 let settings=graphicsProfile(saved,window.devicePixelRatio,mobile);
 const apply=(persist=false)=>{
  settings=graphicsProfile(settings,window.devicePixelRatio,mobile);
  quality.value=settings.quality;brightness.value=String(settings.brightness);output.textContent=Math.round(settings.brightness*100)+' %';
  renderer.setPixelRatio(settings.pixelRatio);renderer.toneMappingExposure=settings.exposure;
  if(persist)try{localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:settings.quality,brightness:settings.brightness}));}catch{}
  return settings;
 };
 quality.addEventListener('change',()=>{settings.quality=quality.value;apply(true);});
 brightness.addEventListener('input',()=>{settings.brightness=Number(brightness.value);apply(true);});
 apply();return {apply,get:()=>({...settings})};
}
