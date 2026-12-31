// A run owns its immutable pressure calibration and replay seed. Never accept
// caller-supplied multipliers, or randomize mandatory story or pickup IDs.
const TUNING=Object.freeze({
 story:Object.freeze({label:'Príbeh',sense:.79,batteryDrain:.72,pressure:.75,quiet:1.28}),
 survival:Object.freeze({label:'Survival',sense:1,batteryDrain:1,pressure:1,quiet:1}),
 hardcore:Object.freeze({label:'Hardcore',sense:1.2,batteryDrain:1.38,pressure:1.25,quiet:.78}),
});
export const LEGACY_RUN_PROFILE=Object.freeze({difficulty:'survival',seed:0});
export const difficultyTuning=id=>TUNING[Object.hasOwn(TUNING,id)?id:'survival'];
export function validRunProfile(p){return !!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===2&&Object.hasOwn(p,'difficulty')&&Object.hasOwn(p,'seed')&&typeof p.difficulty==='string'&&Object.hasOwn(TUNING,p.difficulty)&&Number.isInteger(p.seed)&&p.seed>=0&&p.seed<=0xffffffff;}
export function resolveRunProfile(p){return validRunProfile(p)?Object.freeze({difficulty:p.difficulty,seed:p.seed}):LEGACY_RUN_PROFILE;}
export function createRunProfile(difficulty='survival',seed){
 if(seed===undefined){const b=new Uint32Array(1);if(globalThis.crypto?.getRandomValues){crypto.getRandomValues(b);seed=b[0]||1;}else seed=(Math.random()*0xffffffff>>>0)||1;}
 const p={difficulty,seed};if(!validRunProfile(p))throw new TypeError('Invalid run profile');return Object.freeze(p);
}
export function sameRunProfile(a,b){return a?.difficulty===b?.difficulty&&a?.seed===b?.seed;}
// Stateless, keyed RNG eliminates accidental changes from unrelated call order.
export function seededUnit(seed,channel,index=0){
 let h=(seed^0x811c9dc5)>>>0;
 for(const c of String(channel))h=Math.imul(h^c.charCodeAt(0),0x01000193);
 h=Math.imul(h^index,0x85ebca6b);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export const seededCueDwell=(seed,cue)=>seed===0?1.6:1.2+seededUnit(seed,`cue:${cue}`)*2;
export const seededPatrolDirection=(seed,territory)=>seed===0||seededUnit(seed,`patrol:${territory}`)<.5?1:-1;
