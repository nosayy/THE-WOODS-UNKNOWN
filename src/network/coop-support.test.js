import test from "node:test";
import assert from "node:assert/strict";
import {createInventory} from "../player/inventory-system.js";
import {createCoopSupport} from "./coop-support.js";

const battery="flashlight-battery", medkit="first-aid-kit";
function pair(){
 let time=1000,connected=true,near=true,guestReady=true,hostReady=true;
 const hi=createInventory(),gi=createInventory(),queue=[],notices=[];
 const host=createCoopSupport({role:"host",inventory:hi,now:()=>time,eligible:()=>near&&hostReady,position:()=>[0,1.7,-9],send:(type,payload)=>{if(!connected)return false;queue.push([guest,type,payload]);return true;},onNotice:n=>notices.push(["host",n])});
 const guest=createCoopSupport({role:"guest",inventory:gi,now:()=>time,eligible:()=>near&&guestReady,position:()=>[1,1.7,-9],send:(type,payload)=>{if(!connected)return false;queue.push([host,type,payload]);return true;},onNotice:n=>notices.push(["guest",n])});
 const step=()=>{const item=queue.shift();if(item)item[0].receive(item[1],item[2]);return item;};
 const flush=()=>{let n=0;while(queue.length){step();if(++n>50)throw Error("message loop");}};
 return {host,guest,hi,gi,queue,notices,step,flush,near:v=>near=v,guestReady:v=>guestReady=v,hostReady:v=>hostReady=v,disconnect:()=>{connected=false;queue.length=0;},reconnect:()=>{connected=true;host.reconnect();guest.reconnect();flush();},advance:ms=>{time+=ms;host.tick();guest.tick();flush();}};
}

test("host and guest transfer one item in either direction, exactly once",()=>{
 const p=pair();p.hi.addItem(battery,2);p.gi.addItem(medkit,2);
 assert.equal(p.host.request(battery),true);p.flush();
 assert.equal(p.hi.getCount(battery),1);assert.equal(p.gi.getCount(battery),1);
 assert.equal(p.guest.request(medkit),true);p.flush();
 assert.equal(p.gi.getCount(medkit),1);assert.equal(p.hi.getCount(medkit),1);
 assert.equal(p.host.locked(),false);assert.equal(p.guest.locked(),false);
});
test("rejects out of reach, unavailable, and a full recipient inventory",()=>{
 const p=pair();p.hi.addItem(battery,1);p.near(false);assert.equal(p.host.request(battery),false);p.near(true);
 p.gi.addItem(medkit,16);assert.equal(p.host.request(battery),true);p.flush();
 assert.equal(p.hi.getCount(battery),1);assert.equal(p.gi.getCount(battery),0);
 assert.equal(p.guest.request(battery),false);
 p.guestReady(false);assert.equal(p.host.request(battery),true);p.flush();
 assert.equal(p.hi.getCount(battery),1);assert.equal(p.host.locked(),false);
});
test("guest donor escrow survives disconnect before and after the authoritative result",()=>{
 for(const afterReady of [false,true]){
  const p=pair();p.gi.addItem(medkit,1);
  p.guest.request(medkit);p.step();p.step(); // guest deducted in prepare
  assert.equal(p.gi.getCount(medkit),0);assert.equal(p.guest.locked(),true);
  if(afterReady)p.step(); // host credited, result still in transit
  p.disconnect();p.reconnect();
  assert.equal(p.gi.getCount(medkit),0);assert.equal(p.hi.getCount(medkit),1);
  assert.equal(p.guest.locked(),false);assert.equal(p.host.locked(),false);
 }
});
test("duplicate requests, ready and results are harmless",()=>{
 const p=pair();p.gi.addItem(battery,2);p.guest.request(battery);
 const request=p.step();p.host.receive(request[1],request[2]);p.flush();
 assert.equal(p.gi.getCount(battery),1);assert.equal(p.hi.getCount(battery),1);
 p.host.receive(request[1],request[2]);p.flush();
 assert.equal(p.gi.getCount(battery),1);assert.equal(p.hi.getCount(battery),1);
});
test("guest donor gets escrow back if proximity changes before commit",()=>{
 const p=pair();p.gi.addItem(medkit,1);
 p.guest.request(medkit);p.step();p.step();assert.equal(p.gi.getCount(medkit),0);
 p.near(false);p.flush();
 assert.equal(p.gi.getCount(medkit),1);assert.equal(p.hi.getCount(medkit),0);
});
test("quick radio messages are host-authorized, deduplicated and rate limited",()=>{
 const p=pair();
 assert.equal(p.guest.radio("distract"),true);p.flush();
 assert.equal(p.notices.filter(([,n])=>n.kind==="radio"&&n.code==="distract").length,2);
 assert.equal(p.guest.radio("hide"),false);p.advance(1250);
 assert.equal(p.guest.radio("hide"),true);p.flush();
 assert.equal(p.host.radio("arbitrary text"),false);
 assert.equal(p.notices.filter(([,n])=>n.kind==="radio").length,4);
});
test("an older peer which ignores prepare cannot leave host locked indefinitely",()=>{
 const inventory=createInventory();inventory.addItem(battery);
 let time=0;
 const host=createCoopSupport({role:"host",inventory,now:()=>time,send:()=>true});
 assert.equal(host.request(battery),true);time=9000;host.tick();
 assert.equal(host.locked(),false);assert.equal(inventory.getCount(battery),1);
});
test("guest request to an older host expires before any escrow is taken",()=>{
 const inventory=createInventory();inventory.addItem(medkit);
 let time=0;
 const guest=createCoopSupport({role:"guest",inventory,now:()=>time,send:()=>true});
 assert.equal(guest.request(medkit),true);time=9000;guest.tick();
 assert.equal(guest.locked(),false);assert.equal(inventory.getCount(medkit),1);
});

test("lost acknowledgement after recipient applied transfer cannot duplicate stock on reconnect",()=>{
 const p=pair();p.hi.addItem(battery,2);
 assert.equal(p.host.request(battery),true);
 p.step(); // prepare guest
 p.step(); // host commits
 p.step(); // guest receives committed result and enqueues ACK
 assert.equal(p.hi.getCount(battery),1);assert.equal(p.gi.getCount(battery),1);
 assert.equal(p.host.locked(),true);assert.equal(p.guest.locked(),false);
 p.disconnect();p.reconnect();
 for(let i=0;i<3;i++){p.disconnect();p.reconnect();}
 assert.equal(p.host.locked(),false);assert.equal(p.guest.locked(),false);
 assert.equal(p.hi.getCount(battery),1);assert.equal(p.gi.getCount(battery),1);
});

test("guest donor gets escrow back if disconnected prepare expires before host commit",()=>{
 const p=pair();p.gi.addItem(medkit,2);
 assert.equal(p.guest.request(medkit),true);
 p.step();p.step(); // escrow now removed, READY not delivered yet
 assert.equal(p.gi.getCount(medkit),1);assert.equal(p.guest.locked(),true);
 p.disconnect();
 p.advance(9000); // host definitively rejects the unconfirmed transfer
 assert.equal(p.host.locked(),false);assert.equal(p.hi.getCount(medkit),0);
 p.reconnect(); // guest retransmits its READY; receives retained rejection
 assert.equal(p.gi.getCount(medkit),2);assert.equal(p.hi.getCount(medkit),0);
 assert.equal(p.guest.locked(),false);
});
