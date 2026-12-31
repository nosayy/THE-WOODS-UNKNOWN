// Fictional LUMEN emergency subsystem. Existing shared world booleans carry
// physical mechanical state so pre-upgrade saves and protocol v6 stay valid.
export const LUMEN_FLAGS=Object.freeze({
  recovered:"lumen-module-recovered",mounted:"lumen-module-mounted",bright:"lumen-route-bright"
});
export const LUMEN_ACTIONS=Object.freeze({
  "lumen-module":{x:-68.7,z:-32.35,y:1.04,radius:1.8,flag:LUMEN_FLAGS.recovered,value:true},
  "lumen-module-socket":{x:-74.7,z:-35.85,y:1.18,radius:1.8,flag:LUMEN_FLAGS.mounted,value:true},
  "lumen-route-quiet":{x:-71.6,z:-36.35,y:1.25,radius:1.8,flag:LUMEN_FLAGS.bright,value:false},
  "lumen-route-bright":{x:-71.6,z:-32.05,y:1.25,radius:1.8,flag:LUMEN_FLAGS.bright,value:true},
  "bunker-power-console":{x:-75.45,z:-35.85,y:1.15,radius:2.35,flag:"bunker-power",value:true}
});
export const lumenRoomLayout=Object.freeze([-66.25,-70.25].flatMap(x=>
  [-31.05,-37.35].map(z=>Object.freeze({x,z,w:.26,h:3.55,d:2.1}))));
export function circuitFrom(bunker,doors={}){
 const powered=bunker.powerRestored===true;
 const moduleRecovered=powered||doors[LUMEN_FLAGS.recovered]===true;
 const moduleMounted=powered||moduleRecovered&&doors[LUMEN_FLAGS.mounted]===true;
 const route=moduleRecovered&&typeof doors[LUMEN_FLAGS.bright]==="boolean"?doors[LUMEN_FLAGS.bright]?"bright":"quiet":powered?"legacy":null;
 return Object.freeze({access:bunker.labDoorOpen===true,report:bunker.reportRead===true,powered,moduleRecovered,moduleMounted,route});
}
export function canOperateCircuit(id,state,position,undergroundZ,clear){
 const p=LUMEN_ACTIONS[id];
 if(!p||!state.access||!state.report||state.powered||!position||
    Math.hypot(position.x-p.x,position.z-p.z-undergroundZ)>p.radius||
    !clear(position.x,position.z,p.x,p.z+undergroundZ))return false;
 if(id==="lumen-module")return !state.moduleRecovered;
 if(id==="lumen-module-socket")return state.moduleRecovered&&!state.moduleMounted;
 if(id==="lumen-route-quiet"||id==="lumen-route-bright")return state.moduleRecovered&&state.route!==(id.endsWith("bright")?"bright":"quiet");
 return state.moduleMounted&&["quiet","bright"].includes(state.route);
}
export function circuitEffects(route){
 return route==="quiet"?{lighting:.58,noise:.18,hum:.019,hz:74}:route==="bright"?{lighting:1.28,noise:1.0,hum:.039,hz:112}:{lighting:1,noise:.5,hum:.034,hz:52};
}
export function circuitGuidance(s){
 if(!s.access||!s.report||s.powered)return null;
 return {location:"LUMEN",objective:"Obnoviť núdzové napájanie",hint:!s.moduleRecovered?"Na servisnom stole zostal náhradný modul."
  :!s.moduleMounted&&!s.route?"Pripoj modul do zásuvky. Zvoľ tichý alebo svetelný okruh."
  :!s.moduleMounted?"Modul ešte nie je v zásuvke rozvádzača."
  :!s.route?"Vyber prevádzkový režim: tichý archív alebo plné osvetlenie."
  :"Spusti núdzový rozvádzač. Zvolený režim ovplyvní svetlo a hluk."};
}
