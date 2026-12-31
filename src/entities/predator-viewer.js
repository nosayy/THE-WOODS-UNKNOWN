import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const root=$('stage'),status=$('loading'),select=$('clip'),play=$('play'),loop=$('loop'),bones=$('bones'),scrub=$('scrub'),desc=$('desc');
const descriptions={
 Idle:'Pokojné dýchanie a pohyb chvosta.',Walk:'Štvornohý opatrný krok.',Run:'Asymetrický šprint po štyroch.',Attack:'Náprah, zaklapnutie čeľuste a švih laby. Kontakt na snímke 36.',Death:'Pád a zotrvanie na zemi.',
 Listen:'Zastavenie a reakcia na zvuk.',Search:'Hľadanie stopy, obzeranie a čuchanie.',Roar:'Varovný rev s rozštiepenou čeľusťou.',Stagger:'Strata rovnováhy pri náraze.',Retreat:'Cúvanie otočený k hráčovi.',Crawl:'Nízke plíženie.',TurnLeft:'Prešľapovanie a otočenie doľava.',TurnRight:'Prešľapovanie a otočenie doprava.',Pounce:'Výpad skokom, let a dopad.'
};
const canonical=['Idle','Walk','Run','Attack','Death','Listen','Search','Roar','Stagger','Retreat','Crawl','TurnLeft','TurnRight','Pounce'];
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
catch(e){status.textContent='WebGL nie je dostupné. Skús aktualizovaný Chrome.';throw e;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
root.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101915);scene.fog=new THREE.Fog(0x101915,7,18);
const camera=new THREE.PerspectiveCamera(42,1,.04,35);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=2;controls.maxDistance=8;controls.maxPolarAngle=Math.PI*.84;
const ambient=new THREE.HemisphereLight(0xbcd9c8,0x423626,2.1);scene.add(ambient);
function light(c,i,x,y,z){const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);}
light(0xffdfae,3.8,3,5,4);light(0x75b9dd,3.1,-3,3,-4);light(0xb3e5b3,1.0,0,1,6);
const plane=new THREE.Mesh(new THREE.CircleGeometry(5,64),new THREE.MeshStandardMaterial({color:0x17241c,roughness:.92}));plane.rotation.x=-Math.PI/2;plane.position.y=-.018;scene.add(plane);
const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');const grad=ctx.createRadialGradient(64,64,5,64,64,63);grad.addColorStop(0,'rgba(0,0,0,.68)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
const shadowTex=new THREE.CanvasTexture(canvas);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.4,4.0),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.009;scene.add(shadow);
const ring=new THREE.Mesh(new THREE.RingGeometry(1.82,1.84,96),new THREE.MeshBasicMaterial({color:0x556b51,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.005;scene.add(ring);
let mixer,action,helper,clips=[],playing=true,looping=true,loaded=false;
function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(root);resize();
function resetView(){controls.target.set(0,.92,0);const k=Math.max(1,1.06/camera.aspect);camera.position.set(3.55*k,.92+(2.12-.92)*k,3.2*k);controls.update();}
resetView();
function choose(name){if(!mixer)return;const clip=clips.find(c=>c.name===name);if(!clip)return;if(action)action.stop();mixer.stopAllAction();action=mixer.clipAction(clip);action.reset();action.setLoop(looping?THREE.LoopRepeat:THREE.LoopOnce,looping?Infinity:1);action.clampWhenFinished=!looping;action.play();action.paused=!playing;desc.textContent=descriptions[name]||name;scrub.max=clip.duration;scrub.value=0;$('duration').textContent=clip.duration.toFixed(3)+' s';$('contact').textContent='';mixer.update(0);}
select.addEventListener('change',()=>choose(select.value));
play.addEventListener('click',()=>{playing=!playing;if(action){if(playing&&action.time>=action.getClip().duration){action.reset();action.play();}action.paused=!playing;}play.textContent=playing?'❚❚ Pauza':'▶ Prehrať';});
loop.addEventListener('click',()=>{looping=!looping;loop.setAttribute('aria-pressed',String(looping));if(action){action.setLoop(looping?THREE.LoopRepeat:THREE.LoopOnce,looping?Infinity:1);action.clampWhenFinished=!looping;}});
bones.addEventListener('click',()=>{if(helper){helper.visible=!helper.visible;bones.setAttribute('aria-pressed',String(helper.visible));}});
$('reset').addEventListener('click',resetView);
scrub.addEventListener('input',()=>{if(!action)return;playing=false;action.paused=true;action.time=Number(scrub.value);mixer.update(0);play.textContent='▶ Prehrať';});
const loader=new GLTFLoader();
loader.load(new URL('../../assets/entities/forest-predator-v4.glb',import.meta.url).href,gltf=>{
  const model=gltf.scene;model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model,true);
  const center=box.getCenter(new THREE.Vector3());const holder=new THREE.Group();holder.add(model);holder.position.set(-center.x,-box.min.y,-center.z);scene.add(holder);
  model.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
  helper=new THREE.SkeletonHelper(model);helper.visible=false;scene.add(helper);mixer=new THREE.AnimationMixer(model);clips=gltf.animations;
  const list=[...canonical.filter(n=>clips.some(c=>c.name===n)),...clips.map(c=>c.name).filter(n=>!canonical.includes(n))];
  for(const name of list){const opt=document.createElement('option');opt.value=name;opt.textContent=name;select.append(opt);}
  select.value='Idle';choose('Idle');loaded=true;status.hidden=true;for(const e of [select,play,loop,bones,scrub,$('reset')])e.disabled=false;
  window.predatorViewer={model,clips,mixer,get active(){return action;},renderer,scene};
},ev=>{if(ev.total)status.textContent='Načítavam predátora… '+Math.round(ev.loaded/ev.total*100)+' %';},err=>{status.textContent='Model sa nepodarilo načítať. Skús obnoviť stránku.';console.error(err);});
let last=performance.now(),frames=0,stamp=last;
renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(mixer&&playing)mixer.update(dt);
 if(action){const time=action.time;scrub.value=time;$('time').textContent=time.toFixed(2)+' s / f'+Math.round(time*30);$('contact').textContent=select.value==='Attack'&&Math.abs(time-1.2)<.09?'KONTAKT f36':'';if(!looping&&time>=action.getClip().duration&&playing){playing=false;action.paused=true;play.textContent='▶ Prehrať';}}
 controls.update();renderer.render(scene,camera);frames++;if(now-stamp>1000){$('fps').textContent=loaded?Math.round(frames*1000/(now-stamp))+' FPS':'';frames=0;stamp=now;}
});
