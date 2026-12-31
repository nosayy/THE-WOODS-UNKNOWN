import test from "node:test";
import assert from "node:assert/strict";
import { planStoneThrow, stonePositionAt, createStoneAuthority, validStoneSnapshot } from "./distraction.js";
const open={floorAt:()=>0,isBlocked:()=>false};
const origin={x:0,y:1.02,z:0};
const direction={x:0,z:-1};
test("stone follows visible bounded arc, with exact ground impact and no sound before landing",()=>{
  const flight=planStoneThrow(origin,direction,open);
  assert.ok(flight);
  assert.equal(flight.to[2],-9);
  assert.equal(flight.to[1],.09);
  assert.deepEqual(stonePositionAt(flight,0),flight.from);
  assert.deepEqual(stonePositionAt(flight,flight.duration),flight.to);
  assert.ok(stonePositionAt(flight,flight.duration/2)[1]>.8);
});
test("stone cannot travel through a wall or out of play range",()=>{
  const flight=planStoneThrow(origin,direction,{...open,isBlocked:(x,z)=>z<=-4});
  assert.ok(flight.to[2]>-4 && flight.to[2]<-3);
  assert.equal(planStoneThrow(origin,direction,{...open,isBlocked:(x,z)=>z<-.5}),null);
  assert.equal(planStoneThrow(origin,{x:NaN,z:0},open),null);
  assert.equal(planStoneThrow(origin,{x:0,z:0},open),null);
});
test("host consumes finite personal stock, rate-limits and rejects duplicate intent",()=>{
  const a=createStoneAuthority();
  const fire=(slot,id,time)=>a.throwStone(slot,id,time,origin,direction,open);
  assert.ok(fire("player-1","first",0).ok);
  assert.equal(fire("player-1","first",2000).ok,false);
  assert.equal(fire("player-1","fast",100).ok,false);
  assert.ok(fire("player-2","guest",100).ok);
  assert.ok(fire("player-1","second",2000).ok);
  assert.ok(fire("player-1","third",4000).ok);
  assert.equal(fire("player-1","empty",6000).ok,false);
  assert.deepEqual(a.snapshot(),{revision:4,remaining:[0,2]});
  const b=createStoneAuthority();
  assert.ok(b.restore(a.snapshot()));
  assert.equal(b.throwStone("player-1","again",9000,origin,direction,open).ok,false);
  assert.equal(validStoneSnapshot({revision:2,remaining:[4,0]}),false);
  assert.equal(validStoneSnapshot({revision:0,remaining:[1,1]}),false);
});
test("invalid blocked throws and guest requests without position never spend stock",()=>{
  const a=createStoneAuthority();
  assert.equal(a.throwStone("player-2","bad",0,null,direction,open).ok,false);
  assert.equal(a.throwStone("player-2","wall",0,origin,direction,{...open,isBlocked:()=>true}).ok,false);
  assert.deepEqual(a.snapshot(),{revision:0,remaining:[3,3]});
});

test("network accepts only an intent or bounded host state, no guest-supplied landing",async()=>{
  const {createNetworkMessage,validateNetworkMessage}=await import("../network/network-protocol.js");
  const metadata={sessionId:"0123456789abcdef0123456789abcdef",senderId:"peer-guest-123456",sequence:1};
  const request=createNetworkMessage({...metadata,type:"distraction_request",payload:{requestId:"req-1"}});
  assert.equal(validateNetworkMessage(request).ok,true);
  assert.equal(validateNetworkMessage({...request,payload:{requestId:"req-1",to:[100,0,100]}}).ok,false);
  const a=createStoneAuthority(),f=a.throwStone("player-2","req-1",1,origin,direction,open);
  const event=createNetworkMessage({...metadata,type:"distraction_state",payload:{state:f.state,flight:f.flight,requestId:"req-1",reason:null}});
  assert.equal(validateNetworkMessage(event).ok,true);
  assert.equal(validateNetworkMessage({...event,payload:{...event.payload,flight:{...f.flight,to:[0,0,-90]}}}).ok,false);
});
test("impact has a real destination, lasts while investigating, but cannot override fresh sight",async()=>{
  const {createEntityPerception}=await import("../entities/entity-perception.js");
  const {getEntitySearchTarget}=await import("../entities/entity-search.js");
  const {createEntityAI}=await import("../entities/entity-ai.js");
  const p=createEntityPerception();
  const inputs={entity:{x:0,z:0,facingX:0,facingZ:-1},player:{x:14,z:0},lineOfSight:()=>true};
  p.emitNoise({x:0,z:-5,loudness:1.15,kind:"impact"});
  p.update(.1,inputs);const heard=p.update(.1,inputs);
  assert.deepEqual(heard.lastKnownPosition,{x:0,z:-5});assert.equal(heard.lastKnownSource,"impact");
  const search=getEntitySearchTarget({entityX:0,entityZ:0,memoryX:0,memoryZ:-5,memoryAge:5,source:"impact"});
  assert.equal(search.z,-5);
  const ai=createEntityAI();ai.restore({state:"listening",stateTime:0,lostTargetTime:0});
  assert.equal(ai.update(.1,{enabled:true,heardNoise:true}).state,"investigating");
  for(let i=0;i<24;i++)ai.update(.25,{enabled:true,hasInvestigationTarget:true});
  assert.equal(ai.getSnapshot().state,"investigating");
  const visible={...inputs,player:{x:0,z:-2}};
  p.update(.1,visible);p.update(.1,visible);
  p.emitNoise({x:1,z:2,loudness:1.15,kind:"impact"});p.update(.1,inputs);const memory=p.update(.1,inputs);
  assert.equal(memory.lastKnownSource,"sight");assert.deepEqual(memory.lastKnownPosition,{x:0,z:-2});
});
