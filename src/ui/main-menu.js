import {inCellar,inAttic} from "../world/cellar-layout.js";

// Menu state is independent of gameplay, network and persistence implementations.
export function createMenuLaunchState() {
  let save = 'pending', launching = false, confirming = false;
  function launch(){launching=true;confirming=false;return 'launch';}
  return {
    resolveSave(value){if(['available','protected','empty','unknown'].includes(value))save=value;},
    request(mode,coopActive=false){
      if(launching)return 'busy';
      if(mode==='coop')return coopActive?launch():'unavailable';
      if(coopActive)return 'coop';
      if(save==='pending')return 'wait';
      if(mode==='continue')return save==='available'?launch():'unavailable';
      if(mode!=='new')return 'unavailable';
      if(save!=='empty'){confirming=true;return 'confirm';}
      return launch();
    },
    confirmNew(coopActive=false){
      if(launching)return 'busy';
      if(coopActive){confirming=false;return 'coop';}
      return confirming?launch():'unavailable';
    },
    cancel(){confirming=false;},
    failed(){launching=false;confirming=false;},
    get state(){return {save,launching,confirming};}
  };
}

export function createMenuFrameClock({fps=24}={}){
  const interval=1000/fps;
  let previous=null,invalidated=true,lastReduced=false,elapsed=0;
  function frame(now,{hidden=false,reducedMotion=false}={}){
    if(hidden){previous=null;invalidated=true;return {draw:false,delta:0,elapsed};}
    if(reducedMotion!==lastReduced){invalidated=true;previous=null;lastReduced=reducedMotion;}
    if(!invalidated&&(reducedMotion||now-previous<interval-0.1))return {draw:false,delta:0,elapsed};
    const delta=previous===null||reducedMotion?0:Math.min(.1,Math.max(0,(now-previous)/1000));
    previous=now;invalidated=false;elapsed+=delta;
    return {draw:true,delta,elapsed};
  }
  return {frame,invalidate(){invalidated=true;}};
}
const siteNames=Object.freeze({
  'valley-outpost':'Podhorie','shadow-cave':'Jaskyňa tieňov','mine-cavern':'Stará baňa',
  'lumen-facility':'Komplex LUMEN','watchtower':'Strážna veža','fishers-camp':'Rybárska osada'
});
export function checkpointPreview(saved,sites=[]){
  const pos=saved?.player?.transform?.position;
  if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite)||!Number.isFinite(saved?.savedAt))return null;
  const [x,,z]=pos;
  let location='Údolie Smrčiny';
  if(inCellar(x,z))location='Pivnica dielne';
  else if(inAttic(x,z))location='Povala strážcu';
  else if(z>400)location=x<-64?'LUMEN':x<-45?'Bunker':x<-34?'Stará baňa':'Jaskyňa tieňov';
  else if(Math.hypot(x-4,z+29)<18)location='Tábor 04';
  else {
    let best=32;
    for(const site of sites){
      const distance=Math.hypot(site.x-x,site.z-z);
      if(distance<best){best=distance;location=siteNames[site.id]??(site.kind==='hut'?'Lesná chata':site.kind==='cave'?'Jaskyňa':'Údolie Smrčiny');}
    }
  }
  return {location,savedAt:saved.savedAt};
}
