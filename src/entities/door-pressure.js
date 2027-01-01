// The only vulnerable latch is the replaceable crosspiece at the workshop.
// No player coordinates, timeouts, saved timers, or authority on a client.
export function atServiceDoor(origin,body){
 return Math.abs(body.x-origin.x)<.77 && body.z<=origin.z-3.38 && body.z>=origin.z-4.58;
}
export function createDoorPressure(){
 let hold=0,rest=0;
 function reset(){hold=rest=0;}
 function update(dt,{origin,body,memory,enabled,closed,source,blocked}){
  const step=Math.min(.1,Math.max(0,dt));
  rest=Math.max(0,rest-step);
  const approach=enabled&&closed&&!rest&&memory&&
    ['sight','interaction','door','impact','sprint','landing'].includes(source)&&
    Math.abs(memory.x-origin.x)<2.57&&memory.z>=origin.z-2.99&&memory.z<origin.z+.35&&
    Math.abs(body.x-origin.x)<4&&body.z<origin.z-3.36&&body.z>=origin.z-8;
  if(!approach||!atServiceDoor(origin,body)||blocked){
   hold=0;
   return {aim:approach?{x:origin.x,z:origin.z-4.04}:null};
  }
  const start=hold===0,knock=hold<1.38 && hold+step>=1.38;
  hold+=step;
  const breakLatch=hold>=2.4;
  if(breakLatch){hold=0;rest=14;}
  return {warning:true,start,knock,breakLatch};
 }
 return {reset,update};
}
