import {MAP_LANDMARKS,MAP_BRIDGES} from '../world/map-layout.js';
import {MAP_REFERENCE,pixelToWorld,worldToPixel,isPixelInsideMapFrame} from '../world/map-projection.js';
import {INTRO_CAMP} from '../world/intro-camp-layout.js';
import {inCellar,inAttic} from '../world/cellar-layout.js';
import {translateInterface} from './locale.js';

const labels={
  'northern-ridges':'Severné vrchy','silent-lake':'Jazero ticha','valley-outpost':'Podhorie',
  'rocky-barrens':'Kamenné pustiny','shadow-cave':'Jaskyňa tieňov','mine-cavern':'Stará baňa',
  'lumen-facility':'Komplex LUMEN','watchtower':'Strážna veža','darkwood':'Temný hvozd',
  'fishers-camp':'Rybárska osada','twin-lakes-west':'Západné jazero','twin-lakes-east':'Východné jazero',
  'river-bridge-west':'Západný most','river-bridge-south':'Južný most',
};
const site=(item,radius=18)=>({id:item.id,label:labels[item.id],...pixelToWorld(item.anchor.x,item.anchor.y),radius});
export const knownMapSites=Object.freeze([
  {id:'camp',label:'Tábor 04',x:INTRO_CAMP.shelter.x,z:INTRO_CAMP.shelter.z,radius:20},
  ...MAP_LANDMARKS.map(item=>site(item,item.kind.endsWith('region')?55:item.kind==='lake'?38:20)),
  ...MAP_BRIDGES.map(item=>site(item,12)),
].map(Object.freeze));
const ids=new Set(knownMapSites.map(s=>s.id));
const normalize=(value)=>Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&ids.has(id)))].sort():[];

// Pure local state: the exploration journal may be stored in a player
// checkpoint, never in the shared world or host authority; unknown IDs ignored.
export function createExplorationJournal(){
  const visited=new Set();
  return {
    snapshot:()=>[...visited].sort(),
    restore(value){visited.clear();for(const id of normalize(value))visited.add(id);},
    observe(position){
      if(!position||![position.x,position.z].every(Number.isFinite))return false;
      const before=visited.size;
      if(inCellar(position.x,position.z)||inAttic(position.x,position.z))return false;
      if(position.z>400){
        // Underground rooms use the independent underground coordinate space.
        const id=position.x<-45?'lumen-facility':position.x<-34?'mine-cavern':'shadow-cave';
        visited.add(id);
      }else{
        for(const s of knownMapSites)if(Math.hypot(s.x-position.x,s.z-position.z)<=s.radius)visited.add(s.id);
      }
      return before!==visited.size;
    }
  };
}

export function mapKnowledge(visited=[],evidence=[],areas=[]){
  const found=new Set(normalize(visited));
  const lead=new Set();
  const clue=(key,values)=>{if(evidence.includes(key)||areas.includes(key))values.forEach(v=>lead.add(v));};
  clue('field-notebook',['camp','valley-outpost']);clue('field-recording-01',['camp']);
  clue('cabin-record',['valley-outpost','watchtower']);clue('story-cabin-record',['valley-outpost']);
  clue('cabin-route-map',['valley-outpost','river-bridge-west','shadow-cave']);
  clue('investigation-roster',['valley-outpost','river-bridge-west','shadow-cave','mine-cavern','lumen-facility']);
  clue('cave-record',['shadow-cave','mine-cavern']);clue('story-cave-record',['shadow-cave']);
  for(const key of ['bunker-record','lab-report','lumen-transmission','story-bunker-record','story-last-transmission','investigation-lumen-trace'])
    clue(key,['lumen-facility']);
  for(const key of ['investigation-cave-tag','investigation-tower-log','story-mast-return'])
    clue(key,key==='investigation-cave-tag'?['shadow-cave']:['watchtower']);
  return knownMapSites.filter(s=>found.has(s.id)||lead.has(s.id)).map(s=>({...s,visited:found.has(s.id)}));
}
const compassLabels=['sever','severovýchod','východ','juhovýchod','juh','juhozápad','západ','severozápad'];
export function compassDirection(from,target){
  const dx=target.x-from.x,dz=target.z-from.z;
  const distance=Math.round(Math.hypot(dx,dz));
  const bearing=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
  return {distance,direction:distance<=5?'v bezprostrednom okolí':compassLabels[Math.round(bearing/45)%8]};
}

const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},text){
  const node=document.createElementNS(NS,tag);
  for(const [key,val] of Object.entries(attrs))node.setAttribute(key,String(val));
  if(text!==undefined)node.textContent=text;
  return node;
}
export function attachExplorationMap({root,journal,getState}){
  const drawing=root.querySelector('svg'),dest=root.querySelector('select'),hint=root.querySelector('output'),count=root.querySelector('.exploration-map__count');
  let selection='',position=null,known=[],language='sk';
  const t=source=>translateInterface(language,source);
  function render(){
    const state=getState();position=state.position;language=state.language==="en"?"en":"sk";
    journal.observe(position);
    known=mapKnowledge(journal.snapshot(),state.evidence,state.areas);
    if(!known.some(s=>s.id===selection))selection='';
    const {left,top,right,bottom}=MAP_REFERENCE.frame;
    drawing.setAttribute('viewBox',`${left} ${top} ${right-left} ${bottom-top}`);
    drawing.replaceChildren(svg('rect',{x:left,y:top,width:right-left,height:bottom-top,fill:'#17271e',stroke:'#9ba88f','stroke-width':3}));
    // A restrained field sketch: no unseen landmarks, full map reference, or predator indicators.
    drawing.append(svg('path',{d:`M${right-72} ${top+102} v-62 m-15 17 15-17 15 17`,fill:'none',stroke:'#dccaa6','stroke-width':4}));
    drawing.append(svg('text',{x:right-72,y:top+132,fill:'#dccaa6','text-anchor':'middle','font-size':30},language==='en'?'N':'S'));
    for(const s of known){
      const p=worldToPixel(s.x,s.z);
      drawing.append(svg('circle',{cx:p.x,cy:p.y,r:12,fill:s.visited?'#c3d6a1':'none',stroke:s.visited?'#c3d6a1':'#d9b66f','stroke-width':4}));
      drawing.append(svg('title',{},t(s.label)));
      drawing.append(svg('text',{x:p.x,y:p.y-20,fill:'#f0ebd9','font-size':30,'text-anchor':'middle'},t(s.label)));
    }
    if(position.z<=400){
      const p=worldToPixel(position.x,position.z);
      if(isPixelInsideMapFrame(p.x,p.y)){
        drawing.append(svg('circle',{cx:p.x,cy:p.y,r:9,fill:'#9fcad8',stroke:'#fff','stroke-width':3}));
        drawing.append(svg('text',{x:p.x,y:p.y+29,fill:'#b9e8f4','font-size':29,'text-anchor':'middle'},language==='en'?'ME':'JA'));
      }
    }
    dest.replaceChildren(new Option(t('Vyber známe miesto'),''),...known.map(s=>new Option(t(s.label)+(language==='en'?(s.visited?' · visited':' · known clue'):(s.visited?' · navštívené':' · známa stopa')),s.id)));
    dest.value=selection;
    const visited=known.filter(s=>s.visited).length,clues=known.length-visited;
    count.textContent=language==='en'?`Visited: ${visited} · Known clues: ${clues}`:`Navštívené: ${visited} · Známe stopy: ${clues}`;
    updateHint();
  }
  function updateHint(){
    selection=dest.value;
    const target=known.find(s=>s.id===selection);
    if(position?.z>400){hint.textContent=language==='en'?'You are underground. The surface compass returns when you exit.':'Si pod zemou. Kompas na povrchu sa obnoví po návrate.';return;}
    if(!target){hint.textContent=language==='en'?(known.length?'Solid points mark visited places; hollow symbols are leads from recovered clues.':'Places appear only after arrival or finding a clue.'):known.length?'Plný bod označuje navštívené miesto; prázdny symbol pochádza zo získanej stopy.':'Miesta sa zaznačia až po príchode alebo nájdení stopy.';return;}
    const direction=compassDirection(position,target);
    hint.textContent=language==='en'?`${t(target.label)}: ${t(direction.direction)}, about ${direction.distance} m as the crow flies. Find your way through the terrain.`:`${target.label}: ${direction.direction}, približne ${direction.distance} m vzdušnou čiarou. Cestu hľadaj podľa terénu.`;
  }
  dest.addEventListener('change',updateHint);
  root.addEventListener('toggle',()=>{if(root.open)render();});
  return {render};
}
