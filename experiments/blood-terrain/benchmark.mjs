import {readFile} from 'node:fs/promises';
const bytes=await readFile(new URL('./terrain.wasm',import.meta.url));
const original=globalThis.fetch;
globalThis.fetch=async()=>new Response(bytes);
const timings={js:[],blood:[],jsQuery:[],bloodQuery:[]};
let baseline,blood;
for(let r=0;r<8;r++)for(const type of r%2?['blood','js']:['js','blood']){
 globalThis.location={search:type==='blood'?'?blood=1':''};
 const start=performance.now();
 const m=await import(`../../src/world/valley.js?bench=${r}-${type}`);
 timings[type].push(performance.now()-start);
 if(type==='blood')blood=m;else baseline=m;
}
function run(m){let sum=0;const start=performance.now();for(let j=0;j<80000;j++){const x=((j*317)%1152)-576+.37,z=((j*491)%768)-384+.21;sum+=m.trailDistance(x,z)+m.shoreDistance(x,z)+(m.blocked(x,z)?1:0);}return {ms:performance.now()-start,sum};}
for(let r=0;r<10;r++)for(const type of r%2?['blood','js']:['js','blood']){const result=run(type==='blood'?blood:baseline);timings[type+'Query'].push(result.ms);if(!Number.isFinite(result.sum))throw Error('invalid');}
const median=a=>{a=[...a].sort((a,b)=>a-b);return(a[a.length/2-1]+a[a.length/2])/2;};
console.log(JSON.stringify({timings,medians:Object.fromEntries(Object.entries(timings).map(([k,a])=>[k,median(a)])),status:globalThis.woodsBloodTerrain()},null,2));
delete globalThis.location;globalThis.fetch=original;
