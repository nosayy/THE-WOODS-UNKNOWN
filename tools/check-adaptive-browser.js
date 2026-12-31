// Exercise actual renderer and controls with synthetic elapsed frame samples.
window.checkAdaptiveResolution=()=>{
 const select=document.querySelector('#graphics-quality'),quality=select.value;
 function set(value){select.value=value;select.dispatchEvent(new Event('change'));}
 set('auto');
 const baseline=renderer.getPixelRatio(),initialWidth=renderer.domElement.width;
 let time=0;graphicsSettings.frame(time,false);
 for(let i=0;i<80;i++)graphicsSettings.frame(time+=33,true);
 const slower=renderer.getPixelRatio(),lowerWidth=renderer.domElement.width;
 for(let i=0;i<500;i++)graphicsSettings.frame(time+=12,true);
 const recovered=renderer.getPixelRatio();
 set('high');const manual=renderer.getPixelRatio();
 for(let i=0;i<300;i++)graphicsSettings.frame(time+=40,true);
 const manualAfter=renderer.getPixelRatio();
 set(quality);graphicsSettings.frame(time,false);
 return {baseline,slower,recovered,initialWidth,lowerWidth,manual,manualAfter,countsNested:!renderer.info.autoReset};
};
