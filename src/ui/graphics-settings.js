export const GRAPHICS_RUNTIME_REVISION="23.0";
const LEVELS=Object.freeze({low:.85,balanced:1.2,high:1.6});
const ART=Object.freeze({
 low:Object.freeze({weatherDetail:0,vegetationDetail:0,localLights:4,textureAnisotropy:1,contactShadows:false}),
 balanced:Object.freeze({weatherDetail:1,vegetationDetail:1,localLights:4,textureAnisotropy:2,contactShadows:true}),
 high:Object.freeze({weatherDetail:2,vegetationDetail:2,localLights:4,textureAnisotropy:8,contactShadows:true})
});
export function graphicsProfile(settings={},devicePixelRatio=1,mobile=true){
 const quality=Object.hasOwn(LEVELS,settings.quality)?settings.quality:'auto';
 const cap=quality==='auto'?(mobile?1.4:1.6):LEVELS[quality];
 const raw=Number(settings.brightness);
 const brightness=Number.isFinite(raw)?Math.max(.8,Math.min(1.25,raw)):1;
 const artKey=quality==='auto'?(mobile?'balanced':'high'):quality;
 return {quality,brightness,...ART[artKey],artKey,cinematicLighting:artKey==='high'&&!mobile,shadowMap:artKey==='high'&&!mobile,pixelRatio:Math.min(Math.max(.5,Number(devicePixelRatio)||1),cap),exposure:1.42*brightness};
}
export function textureFilterBudget(profile,deviceMax){
 return Math.max(1,Math.min(profile.textureAnisotropy||1,Math.floor(deviceMax)||1));
}
// Mobile presets remain visual targets, but a sustained severe GPU overload
// triggers emergency resolution protection. Desktop/manual art choices stay intact.
export function createAdaptiveResolution(profile,mobile=true,{sharp=false,frameCap=0}={}){
 const sharpHigh=()=>mobile&&sharp&&quality==="high";
 const cappedHigh=()=>sharpHigh()&&frameCap===60;
 const multipliers=()=>sharpHigh()?[1,.90,.78,.72,.60]:[1,.85,.72,.6];
 const initialLevel=q=>mobile&&q==="high"?2:0;
 let base=profile.pixelRatio,quality=profile.quality,level=initialLevel(quality),slow=0,fast=0,failedProbe=false;
 // A 48-frame rolling tail (96 in sharp High) detects repeated stutters even if the average
 // rate is close to 60 FPS. A single hitch cannot trigger a resize.
 const tail=new Uint8Array(96);let tailCount=0,tailIndex=0,tailSlow=0;
 const recordTail=ms=>{
   const capacity=sharpHigh()?96:48;
   if(tailCount===capacity)tailSlow-=tail[tailIndex];else tailCount++;
   const bit=ms>(cappedHigh()?25:sharpHigh()?22.5:20.5)?1:0;tail[tailIndex]=bit;tailSlow+=bit;tailIndex=(tailIndex+1)%capacity;
   return tailCount===capacity&&tailSlow>=(sharpHigh()?8:3);
 };
 const resetEvidence=()=>{slow=fast=0;tailCount=tailIndex=tailSlow=0;};
 const current=()=>Math.round(Math.max(Math.min(base,.6),base*multipliers()[level])*100)/100;
 function setProfile(next){
  if(next.quality!==quality||next.pixelRatio!==base){
    quality=next.quality;base=next.pixelRatio;level=initialLevel(quality);failedProbe=false;resetEvidence();
  }
  return current();
 }
 function sample(ms,active=true){
  if(!active||!mobile||!Number.isFinite(ms)||ms>250){resetEvidence();return current();}
  // Manual/debug frames and invalid clocks must not affect display quality.
  if(ms<4)return current();
  const automatic=quality==='auto';
  const tailOverBudget=!automatic&&recordTail(ms);
  if(automatic){
   if(ms>24){slow+=ms;fast=0;}else if(ms<17.5){fast+=ms;slow=0;}else resetEvidence();
  }else if(cappedHigh()){
   if(ms>30){slow+=ms;fast=0;}else if(ms<=19.5){fast+=ms;slow=Math.max(0,slow-ms*2);}
   else{slow=Math.max(0,slow-ms*.5);fast=Math.max(0,fast-ms*4);}
  }else if(ms>29){slow+=ms;fast=0;}
  else if(ms<14){fast+=ms;slow=Math.max(0,slow-ms*2);}
  else{slow=Math.max(0,slow-ms*.5);fast=0;}
  if((slow>=(automatic?2200:750)||tailOverBudget)&&level<multipliers().length-1){level++;if(cappedHigh())failedProbe=true;resetEvidence();}
  else if(fast>=(cappedHigh()?(failedProbe?30000:12000):automatic?5500:8000)&&level>0){level--;resetEvidence();}
  return current();
 }
 return {current,setProfile,sample,level:()=>level};
}
export function mobileRenderBudget(profile,level,mobile,{sharp=false,frameCap=0}={}){
 // Capped High keeps full close foliage/rain while the GPU has headroom.
 if(mobile&&sharp&&frameCap===60&&profile.quality==="high"){
  return {vegetationDetail:level<4?profile.vegetationDetail:1,weatherDetail:level<3?profile.weatherDetail:1,reflectionDetail:level<2?profile.weatherDetail:1};
 }
 // Keep the tested AA0 scenic budget stable; spend headroom on image clarity.
 if(mobile&&sharp&&profile.quality==="high")level=Math.max(3,level);
 const emergency=mobile&&level>=2;
 return {
  vegetationDetail:Math.max(0,profile.vegetationDetail-(emergency?1:0)),
  weatherDetail:mobile&&level>=3?Math.min(profile.weatherDetail,1):profile.weatherDetail,
  reflectionDetail:emergency?Math.min(1,profile.weatherDetail):profile.weatherDetail
 };
}
export function attachGraphicsSettings(renderer,mobile,{sharp=false,frameCap=0,previewHigh=false}={}){
 const quality=document.querySelector('#graphics-quality'),brightness=document.querySelector('#graphics-brightness'),output=document.querySelector('#graphics-brightness-value');
 let saved={};try{saved=JSON.parse(localStorage.getItem('woods-graphics-v1')??'{}')??{};}catch{}
 // Preview links start High without rewriting the existing saved choice.
 let settings=graphicsProfile(previewHigh?{...saved,quality:"high"}:saved,window.devicePixelRatio,mobile);
 const adaptive=createAdaptiveResolution(settings,mobile,{sharp,frameCap});
 let frameTimestamp=null;
 const apply=(persist=false)=>{
  settings=graphicsProfile(settings,window.devicePixelRatio,mobile);
  quality.value=settings.quality;brightness.value=String(settings.brightness);output.textContent=Math.round(settings.brightness*100)+' %';
  adaptive.setProfile(settings);renderer.setPixelRatio(adaptive.current());renderer.toneMappingExposure=settings.exposure;
  renderer.shadowMap.enabled=settings.shadowMap;
  frameTimestamp=null;
  if(persist)try{localStorage.setItem('woods-graphics-v1',JSON.stringify({quality:settings.quality,brightness:settings.brightness}));}catch{}
  return settings;
 };
 quality.addEventListener('change',()=>{settings.quality=quality.value;apply(true);});
 brightness.addEventListener('input',()=>{settings.brightness=Number(brightness.value);apply(true);});
 apply();
 function frame(now,active){
  const elapsed=frameTimestamp===null?0:now-frameTimestamp;
  frameTimestamp=active?now:null;
  const ratio=adaptive.sample(elapsed,active);
  if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio);
 }
 return {apply,frame,get:()=>({...settings,...mobileRenderBudget(settings,adaptive.level(),mobile,{sharp,frameCap}),sharp:mobile&&sharp&&settings.quality==="high",frameCap:frameCap||null,targetPixelRatio:settings.pixelRatio,pixelRatio:adaptive.current(),adaptiveLevel:adaptive.level(),runtimeRevision:GRAPHICS_RUNTIME_REVISION})};
}
