import {CONTROL_SETTINGS_CONFIG} from '../core/game-config.js';

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const number=(v,fallback,min,max)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):fallback;
export const CONTROL_DEFAULTS=Object.freeze({
  ...CONTROL_SETTINGS_CONFIG.defaultValues,
  touchScale:1,touchOpacity:1,touchInset:0,touchLift:0,
  leftHanded:false,sprintMode:'hold',crouchMode:'toggle',
  textScale:1,reducedFlashes:false,highContrast:false,gamepadDeadzone:.16,trainingTips:true,
});
export function normalizeControlPreferences(raw={}){
  if(!raw||typeof raw!=='object')raw={};
  return {
    lookSensitivity:number(raw.lookSensitivity,1,.5,2),
    joystickDeadzone:number(raw.joystickDeadzone,.08,0,.25),
    invertLookY:raw.invertLookY===true,
    touchScale:number(raw.touchScale,1,.8,1.2),
    touchOpacity:number(raw.touchOpacity,1,.55,1),
    touchInset:number(raw.touchInset,0,0,16),
    touchLift:number(raw.touchLift,0,0,20),
    leftHanded:raw.leftHanded===true,
    sprintMode:raw.sprintMode==='toggle'?'toggle':'hold',
    crouchMode:raw.crouchMode==='hold'?'hold':'toggle',
    textScale:number(raw.textScale,1,1,1.25),
    reducedFlashes:raw.reducedFlashes===true,
    highContrast:raw.highContrast===true,
    gamepadDeadzone:number(raw.gamepadDeadzone,.16,.08,.32),
    trainingTips:raw.trainingTips!==false,
  };
}

// Reserve a centre window for contextual prompts, even with max-sized controls.
// Given the exact same viewport/safe area, the preview and live layout agree.
export function controlLayout({width,height,safe={}},p){
  p=normalizeControlPreferences(p);
  const left=Math.max(10,(safe.left||0)+6);
  const right=Math.max(10,(safe.right||0)+6);
  const bottom=Math.max(10,(safe.bottom||0)+6);
  const inset=Math.min(p.touchInset,Math.max(0,(width-left-right-44*3-72-12-138)/2));
  const usableWidth=width-left-right-inset*2;
  const joy=Math.max(72,Math.min(clamp(height*.29,92,118)*p.touchScale,usableWidth*.26));
  const action=Math.max(44,Math.min(clamp(height*.138,46,55)*p.touchScale,(usableWidth-joy-138-12)/3));
  const thumb=clamp(height*.12,34,46)*(joy/clamp(height*.29,92,118));
  const gap=6;
  const clusterWidth=action*3+gap*2;
  const clusterHeight=action*2+gap;
  const lift=Math.min(p.touchLift,Math.max(0,height*.42-Math.max(joy,clusterHeight)-bottom));
  const y=height-bottom-lift;
  const joyLeft=p.leftHanded?width-right-inset-joy:left+inset;
  const actionLeft=p.leftHanded?left+inset:width-right-inset-clusterWidth;
  const cx=p.leftHanded?actionLeft+clusterWidth+9:joyLeft+joy+9;
  const cr=p.leftHanded?joyLeft-9:actionLeft-9;
  return {
    joystick:{x:joyLeft,y:y-joy,width:joy,height:joy},
    actions:{x:actionLeft,y:y-clusterHeight,width:clusterWidth,height:clusterHeight},
    context:{x:cx,width:Math.max(0,cr-cx)},action,thumb,gap,bottom:bottom+lift,
    look:{x:p.leftHanded?0:width*.37,width:width*.63},left,right,
  };
}

export function radialInput(x,y,deadzone=0){
  if(!Number.isFinite(x)||!Number.isFinite(y))return{x:0,y:0};
  const magnitude=Math.hypot(x,y);
  const dz=number(deadzone,0,0,.95);
  if(magnitude<=dz)return{x:0,y:0};
  const scale=(Math.min(1,magnitude)-dz)/(1-dz)/magnitude;
  return{x:x*scale,y:y*scale};
}

// Each control owns its pointer ID. Releasing another finger cannot release a
// held action; toggle mode cannot accidentally retrigger during pointercancel.
export function createTouchAction(){
  let pointer=null, mode='hold', active=false;
  return {
    press(id,nextMode='hold'){
      if(pointer!==null)return false;
      pointer=id;mode=nextMode==='toggle'?'toggle':'hold';
      active=mode==='toggle'?!active:true;return true;
    },
    release(id,cancelled=false){
      if(pointer!==id)return false;
      pointer=null;
      if(mode==='hold'||cancelled)active=false;
      return true;
    },
    reset(){pointer=null;active=false;},
    get active(){return active;},
    get pointer(){return pointer;},
  };
}

export function controlPresentation({lowBattery=0,elapsed=0,reducedFlashes=false}){
  lowBattery=number(lowBattery,0,0,1);
  const normalFlicker=reducedFlashes?0:Math.sin(elapsed*17.3)*.55+Math.sin(elapsed*6.1)*.3;
  const weakFlicker=reducedFlashes?-24*lowBattery:Math.sin(elapsed*31)>.35?0:-48*lowBattery;
  return {beam:Math.max(8,138+normalFlicker+weakFlicker),fill:Math.max(.12,1.35-lowBattery*.85)};
}

// Optical presentation only: AI illumination range and battery drain remain unchanged.
export function batteryOptics(charge=100,elapsed=0,reducedFlashes=false){
 const low=Math.max(0,Math.min(1,(25-charge)/25));
 const critical=Math.max(0,Math.min(1,(10-charge)/10));
 const dip=reducedFlashes?0:critical*.13*Math.pow(Math.max(0,Math.sin(elapsed*1.41)*Math.sin(elapsed*.71+1.6)),4);
 return {warm:low*.54,brightness:1-low*.48-dip};
}
