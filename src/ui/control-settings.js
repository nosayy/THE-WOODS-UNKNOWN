import { CONTROL_SETTINGS_CONFIG } from "../core/game-config.js";
import {CONTROL_DEFAULTS,normalizeControlPreferences,controlLayout} from "./touch-preferences.js";

// The existing storage key keeps every current user's camera preferences.
// The shared form is moved between menu and pause, never duplicated.
export function createControlSettings({controls, elements, gameRoot=document.getElementById("game"), onInputChange=()=>{}}) {
  const {
    sensitivityInput,sensitivityValue,deadzoneInput,deadzoneValue,invertLookInput,
  }=elements;
  const settings={...CONTROL_DEFAULTS};
  try {
    Object.assign(settings,normalizeControlPreferences(JSON.parse(window.localStorage.getItem(CONTROL_SETTINGS_CONFIG.storageKey)||"null")));
  } catch (error) {
    console.info("Nastavenia ovládania sa nepodarilo načítať; používam predvolené hodnoty.");
  }
  const field=(id)=>document.getElementById(id);
  const fields={
    lookSensitivity:sensitivityInput,joystickDeadzone:deadzoneInput,invertLookY:invertLookInput,
    touchScale:field('touch-scale'),touchOpacity:field('touch-opacity'),
    touchInset:field('touch-inset'),touchLift:field('touch-lift'),
    leftHanded:field('touch-left-handed'),sprintMode:field('touch-sprint-mode'),crouchMode:field('touch-crouch-mode'),
    textScale:field('accessibility-text-scale'),reducedFlashes:field('accessibility-reduced-flashes'),
    highContrast:field('accessibility-high-contrast'),gamepadDeadzone:field('gamepad-deadzone'),trainingTips:field('training-tips'),
  };
  function save() {
    try {window.localStorage.setItem(CONTROL_SETTINGS_CONFIG.storageKey,JSON.stringify(settings));}
    catch {console.info("Nastavenia ovládania sa nepodarilo uložiť.");}
  }
  const safeProbe=document.createElement('span');
  safeProbe.setAttribute('aria-hidden','true');
  safeProbe.className='touch-safe-probe';
  gameRoot.append(safeProbe);
  function layout(){
    const width=gameRoot.clientWidth||window.innerWidth;
    const height=gameRoot.clientHeight||window.innerHeight;
    const safeStyle=getComputedStyle(safeProbe);
    const safe={left:parseFloat(safeStyle.paddingLeft)||0,right:parseFloat(safeStyle.paddingRight)||0,bottom:parseFloat(safeStyle.paddingBottom)||0};
    const result=controlLayout({width,height,safe},settings);
    const vars={
      '--touch-joy':result.joystick.width,'--touch-thumb':result.thumb,'--touch-action':result.action,
      '--touch-joy-left':result.joystick.x,'--touch-actions-left':result.actions.x,
      '--touch-bottom':result.bottom,'--touch-context-left':result.context.x,
      '--touch-context-right':Math.max(0,width-result.context.x-result.context.width),
      '--touch-actions-width':result.actions.width,
      '--touch-actions-right':Math.max(0,width-result.actions.x-result.actions.width),
    };
    for(const [name,value] of Object.entries(vars))gameRoot.style.setProperty(name,value+'px');
    // Compact graphical preview, based on the real layout rather than mock controls.
    const preview=field('touch-preview');
    if(preview){
      const percent=(n,d)=>100*n/Math.max(1,d)+'%';
      const box=(node,r)=>{
        if(!node)return;
        Object.assign(node.style,{left:percent(r.x,width),width:percent(r.width,width),
          bottom:percent(height-r.y-r.height,height),height:percent(r.height,height)});
      };
      box(preview.querySelector('.touch-preview__joystick'),result.joystick);
      box(preview.querySelector('.touch-preview__actions'),result.actions);
    }
  }
  function syncUi() {
    for(const [key,element] of Object.entries(fields)){
      if(!element)continue;
      if(element.type==='checkbox')element.checked=settings[key];
      else element.value=String(settings[key]);
    }
    sensitivityValue.textContent=`${settings.lookSensitivity.toFixed(1)}×`;
    deadzoneValue.textContent=`${Math.round(settings.joystickDeadzone*100)} %`;
    for(const key of ['touchScale','touchOpacity','textScale','gamepadDeadzone']){
      const output=field(fields[key]?.id+'-value');
      if(output)output.textContent=Math.round(settings[key]*100)+' %';
    }
    for(const key of ['touchInset','touchLift']){
      const output=field(fields[key]?.id+'-value');
      if(output)output.textContent=settings[key]+' px';
    }
    controls.pointerSpeed=CONTROL_SETTINGS_CONFIG.desktopPointerSpeed*settings.lookSensitivity;
    gameRoot.dataset.touchHand=settings.leftHanded?'left':'right';
    gameRoot.dataset.reducedFlashes=String(settings.reducedFlashes);
    gameRoot.dataset.highContrast=String(settings.highContrast);
    gameRoot.style.setProperty('--touch-opacity',String(settings.touchOpacity));
    gameRoot.style.setProperty('--accessibility-text-scale',String(settings.textScale));
    layout();
  }
  let bound=false;
  function bind(){
    if(bound)return;bound=true;
    for(const [key,element] of Object.entries(fields)){
      if(!element)continue;
      const event=element.type==='range'?'input':'change';
      element.addEventListener(event,()=>{
        const value=element.type==='checkbox'?element.checked:element.type==='range'?Number(element.value):element.value;
        if(['leftHanded','touchScale','touchInset','touchLift','sprintMode','crouchMode'].includes(key))onInputChange();
        Object.assign(settings,normalizeControlPreferences({...settings,[key]:value}));
        syncUi();save();
      });
    }
    field('reset-control-preferences')?.addEventListener('click',()=>{
      onInputChange();Object.assign(settings,CONTROL_DEFAULTS);syncUi();save();
    });
    const relayout=()=>{onInputChange();layout();};
    window.addEventListener('resize',relayout);
    document.addEventListener('fullscreenchange',relayout);
  }
  syncUi();
  return {settings,bind,save,syncUi,layout};
}
