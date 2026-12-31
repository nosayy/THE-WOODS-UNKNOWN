// Predator decisions receive sensory evidence only. They never own positions,
// damage, save IDs or portal transitions. A pause is a single brief animation beat.
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp01=n=>Math.max(0,Math.min(1,n));
export const PREDATOR_STRIKE_FRAME=35.5;
export const PREDATOR_FPS=30;
export const PREDATOR_ATTACK_DURATION=84/30;
export function attackClipTime(attack,timing={windup:.9,active:.18,recovery:1.05},clip='Attack'){
 if(!attack||!Number.isFinite(attack.phaseTime)||!['windup','strike','recovery'].includes(attack.phase))return null;
 const duration=clip==='Pounce'?2:PREDATOR_ATTACK_DURATION;
 const contact=clip==='Pounce'?30/30:PREDATOR_STRIKE_FRAME/PREDATOR_FPS;
 const activeEnd=contact+timing.active*(duration/(timing.windup+timing.active+timing.recovery));
 if(attack.phase==='windup')return contact*clamp01(attack.phaseTime/timing.windup);
 if(attack.phase==='strike')return contact+(activeEnd-contact)*clamp01(attack.phaseTime/timing.active);
 return activeEnd+(duration-activeEnd)*clamp01(attack.phaseTime/timing.recovery);
}

// Authored short leap winds up and peaks at frame 30 (both paws forward).
// Use it only with genuine approach momentum on clear open ground. The same
// authoritative hit arc, damage, windup and recovery apply as to the main bite.
export function choosePredatorAttackClip({entity,target,approachSpeed=0,indoor=false,isBlocked=()=>false,floorAt=()=>0}={}){
 if(!validPoint(entity)||!validPoint(target)||indoor||entity.z>400||target.z>400||approachSpeed<3.1)return 'Attack';
 const d=distance(entity,target);
 if(d<1.48||d>1.85)return 'Attack';
 const fx=(target.x-entity.x)/d,fz=(target.z-entity.z)/d;
 const base=floorAt(entity.x,entity.z);
 for(const u of [-.65,0,.65])for(const v of [-1.0,0,.8,1.52]){
   const x=entity.x+fx*v-fz*u,z=entity.z+fz*v+fx*u;
   if(isBlocked(x,z)||Math.abs(floorAt(x,z)-base)>.45)return 'Attack';
 }
 return 'Pounce';
}
// Select a same-level, nearby home only if a real path reaches it.
// Directional approach waypoints remain subject to the normal path planner.
export function chooseTerritoryAnchor({entity,homes=[],isBlocked=()=>false,hasClearPath=()=>true,maxDistance=38}={}){
 if(!validPoint(entity))return null;
 for(const p of homes.filter(p=>validPoint(p)&&(p.z>400)===(entity.z>400)&&distance(p,entity)<=maxDistance)
   .sort((a,b)=>distance(entity,a)-distance(entity,b))){
  if(!isBlocked(p.x,p.z)&&hasClearPath(entity.x,entity.z,p.x,p.z))return Object.freeze({...p});
 }
 return null;
}
export function chooseTerritoryPatrol({entity,home,heading=0,direction=1,isBlocked=()=>false,hasClearPath=()=>true}={}){
 if(!validPoint(entity)||!validPoint(home)||!Number.isFinite(heading)||distance(entity,home)>12)return null;
 const radial=distance(entity,home)>.9?Math.atan2(entity.x-home.x,entity.z-home.z):heading;
 for(const angle of [.85,-.85,1.35,-1.35,2.1,-2.1]){
   const x=home.x+Math.sin(radial+angle*(direction===-1?-1:1))*7.5,z=home.z+Math.cos(radial+angle*(direction===-1?-1:1))*7.5;
   if(distance(entity,{x,z})>2&&!isBlocked(x,z)&&hasClearPath(entity.x,entity.z,x,z))return {x,z};
 }
 return null;
}
export function chooseMemoryApproach({memory,entity,buildings=[],isBlocked=()=>false,hasClearPath=()=>true}={}){
 if(!validPoint(memory)||!validPoint(entity))return null;
 const house=buildings.find(b=>validPoint(b)&&Number.isFinite(b.half)&&Number.isFinite(b.depth)
  &&Math.abs(memory.x-b.x)<b.half&&Math.abs(memory.z-b.z)<b.depth);
 if(!house||Math.abs(entity.x-house.x)<house.half&&Math.abs(entity.z-house.z)<house.depth)return null;
 // Two front-side windows flank the doorway. Their approach is outside the
 // collision wall; no ability to see through the wall or damage an occupant.
 const xs=[house.x-house.half*.62,house.x+house.half*.62];
 const options=[.9,1.4,2.1,2.8].flatMap(d=>xs.map(x=>({x,z:house.z+house.depth+d,phase:'perimeter',margin:d})))
  .filter(q=>!isBlocked(q.x,q.z)&&hasClearPath(entity.x,entity.z,q.x,q.z))
  .sort((a,b)=>distance(entity,a)+a.margin*.65-distance(entity,b)-b.margin*.65);
 return options.length?Object.freeze({x:options[0].x,z:options[0].z,phase:options[0].phase}):null;
}

const STORY_PROFILES=Object.freeze({
 early:Object.freeze({stage:'early',searchBeat:.95,mimicCooldown:58}),
 facility:Object.freeze({stage:'facility',searchBeat:1.15,mimicCooldown:46}),
 transmission:Object.freeze({stage:'transmission',searchBeat:1.4,mimicCooldown:38}),
});
// Learn only from actual shared story milestones. This changes presentation
// and bounded investigation duration, never damage, visibility or protection.
export function predatorStoryProfile(milestones=[]){
 if(!Array.isArray(milestones))return STORY_PROFILES.early;
 if(milestones.includes('story-last-transmission'))return STORY_PROFILES.transmission;
 if(milestones.includes('story-lab-report'))return STORY_PROFILES.facility;
 return STORY_PROFILES.early;
}

export function createPredatorBehavior(){
 let lightCooldown=0,lightHeld=false,voiceCooldown=0,searchTime=0,searchConsumed=false,remembered=null,lastState='dormant',flinchTime=0,warningTime=0,roarTime=0,startleCooldown=0;
 function reset({preserveCueCooldowns=false}={}){if(!preserveCueCooldowns){lightCooldown=0;lightHeld=false;voiceCooldown=0;startleCooldown=0;}searchTime=0;searchConsumed=false;remembered=null;lastState='dormant';flinchTime=0;warningTime=0;roarTime=0;}
 function update(delta,{active=false,state='roaming',position,memory,visible=false,flashlight=false,distance:targetDistance=Infinity,occluded=false,withdraw=false,startled=false,profile=STORY_PROFILES.facility}={}){
  const dt=active&&Number.isFinite(delta)?Math.min(.1,Math.max(0,delta)):0;
  if(!active)return {pause:null,cue:null,warning:false};
  lightCooldown=Math.max(0,lightCooldown-dt);voiceCooldown=Math.max(0,voiceCooldown-dt);
  flinchTime=Math.max(0,flinchTime-dt);warningTime=Math.max(0,warningTime-dt);roarTime=Math.max(0,roarTime-dt);startleCooldown=Math.max(0,startleCooldown-dt);
  let cue=null,pause=null;
  if(!validPoint(memory)){remembered=null;searchConsumed=false;searchTime=0;}
  else if(!remembered||distance(remembered,memory)>1.4){
   remembered={x:memory.x,z:memory.z};searchConsumed=false;searchTime=0;
  }
  if(state==='attacking'||state==='chasing'||visible||withdraw){
    searchTime=0;flinchTime=0;
  }else if(state==='investigating'&&remembered&&!searchConsumed&&validPoint(position)&&distance(position,remembered)<=1.25){
    searchTime=STORY_PROFILES[profile?.stage]?.searchBeat??1.15;searchConsumed=true;
  }
  if(searchTime>0&&!visible&&!withdraw&&state==='investigating'){searchTime=Math.max(0,searchTime-dt);pause='search';}
  if(flashlight&&!lightHeld&&lightCooldown===0&&targetDistance>3.5&&targetDistance<18&&state!=='attacking'&&!withdraw){
   lightCooldown=13;cue='light-warning';warningTime=.85;
   // Light can make the creature flinch briefly ONLY when it was not already
   // in a pursuit; players cannot repeatedly interrupt the attack/chase.
   if(state!=='chasing'&&!visible&&targetDistance>5){flinchTime=.45;}
  }
  lightHeld=flashlight;
  if(startled&&!visible&&!withdraw&&state==='investigating'&&startleCooldown===0){
    flinchTime=.45;startleCooldown=12;
  }
  if(flinchTime>0&&!visible&&!withdraw&&state!=='attacking'&&state!=='chasing')pause='stagger';
  if(state==='chasing'&&lastState!=='chasing'&&!withdraw&&targetDistance>4&&targetDistance<16&&!cue&&voiceCooldown===0){
   cue='growl';voiceCooldown=8;if(visible&&targetDistance>7)roarTime=.52;
  }
  // An unsettling, rare call comes from the creature's actual blocked
  // position. It is not a fake new target, does not alter perception/health.
  if(!cue&&state==='investigating'&&occluded&&!withdraw&&targetDistance>5&&targetDistance<16&&voiceCooldown===0&&pause==='search'){
   cue='mimic';voiceCooldown=STORY_PROFILES[profile?.stage]?.mimicCooldown??46;
  }
  if(roarTime>0&&state==='chasing'&&targetDistance>6&&!withdraw)pause='roar';
  lastState=state;
  return {pause,cue,warning:warningTime>0||pause==='roar'};
 }
 return Object.freeze({update,reset});
}
export function predatorVisualPhase({state,speed=0,waiting=null,backpedal=false,careful=false,turnDelta=0,warning=false}={}){
 if(state==='attacking')return 'attacking';
 if(state==='defeated')return 'watching'; // this state describes player defeat, NOT creature death.
 if(speed>=2.1)return 'chasing';
 if(speed>=.12){
   if(backpedal&&state==='retreating')return 'retreating';
   if(careful&&state==='investigating'&&speed<=.9)return 'crawling';
   return 'stalking';
 }
 if(waiting==='stagger')return 'staggering';
 if((warning||waiting==='roar')&&state!=='attacking')return 'roaring';
 if(waiting==='search')return 'searching';
 if(turnDelta<-.055)return 'turn-left';
 if(turnDelta>.055)return 'turn-right';
 if(state==='investigating')return 'searching';
 if(state==='listening')return 'listening';
 return 'watching';
}

// A connected host owns the shared world even if its own controls are paused
// or its player is downed; an offline solo player can pause the threat.
export function predatorSimulationActive({sceneStarted,documentHidden,localPlaying,menuOpen,coopConnected,sessionSuspended}={}){
 return Boolean(sceneStarted&&!documentHidden&&!sessionSuspended&&(coopConnected||(localPlaying&&!menuOpen)));
}
