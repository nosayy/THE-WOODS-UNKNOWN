import test from "node:test";
import assert from "node:assert/strict";
import { fetchTurnIceServers } from "./turn-config.js";

const endpoint = "https://game.example/api/ice";
const expected = [
  { urls: "stun:relay.example:80" },
  { urls: ["turn:relay.example:443?transport=tcp", "turns:relay.example:443"], username: "u", credential: "p" },
];
const response = (data=expected) => ({ ok: true, json: async () => data });
const options = { endpoint, timeoutMs: 40, retryDelayMs: 0 };

test("fetches complete configured ICE array, no API key or browser credentials", async () => {
  const result = await fetchTurnIceServers({
    ...options,
    fetchImpl: async (url, request) => {
      assert.equal(url, endpoint);
      assert.equal(request.method, "GET");
      assert.equal(request.credentials, "omit");
      assert.equal(request.cache, "no-store");
      assert.equal(request.redirect, "error");
      assert.equal(request.referrerPolicy, "no-referrer");
      assert.ok(request.signal instanceof AbortSignal);
      return response([...expected.map(server=>({...server,ignored:"not sent to RTC"}))]);
    },
  });
  assert.deepEqual(result, expected);
});

test("no endpoint does not fetch any provider credential", async () => {
  let calls=0;
  await assert.rejects(fetchTurnIceServers({endpoint:null,fetchImpl:async()=>{calls++;return response();}}), /turn_config_not_configured/);
  assert.equal(calls,0);
});

test("rejects unsafe endpoint protocols or query strings before network access", async () => {
  for (const url of ["http://game.example/api/ice","https://u:p@game.example/api/ice","https://game.example/api/ice?secret=fake"]) {
    let calls=0;
    await assert.rejects(fetchTurnIceServers({...options,endpoint:url,fetchImpl:async()=>{calls++;return response();}}), /turn_config_invalid_endpoint/);
    assert.equal(calls,0);
  }
});

test("transient 429 and 5xx retry once, then return a fresh configuration", async () => {
  for(const status of [429,503]){
    let calls=0;
    const result=await fetchTurnIceServers({...options,fetchImpl:async()=>++calls===1?{ok:false,status}:response()});
    assert.equal(calls,2);assert.deepEqual(result,expected);
  }
});

test("unavailable and expired responses do not leak body, endpoint or retry authentication failures", async () => {
  for (const status of [400,401,403,404,410]) {
    let calls=0,readBody=false;
    await assert.rejects(fetchTurnIceServers({...options,fetchImpl:async()=>{
      calls++;return {ok:false,status,json:async()=>{readBody=true;throw Error("fake sensitive details");}};
    }}), err=>err.message==="turn_config_http_"+status && !err.message.includes("fake"));
    assert.equal(calls,1);assert.equal(readBody,false);
  }
});

test("accepts only structurally valid ICE servers and TURN credentials", async()=>{
  for(const malformed of [
    [{urls:"stun:example:80"}],
    [...expected,{urls:"stun:example:3478?transport=udp"}],
    [...expected,{urls:"stuns:example:5349?transport=tcp"}],
    [{urls:"https://example"}],
    [{urls:"turn:host.example:443",username:"u"}],
    [{urls:"turn:host.example:443",username:"",credential:"p"}],
    [{urls:["turn:host.example:443","https://evil.example"],username:"u",credential:"p"}],
    [{urls:"turn:u:p@host.example:443",username:"u",credential:"p"}],
    [null],
    Array.from({length:33},()=>expected[1]),
  ]) {
    let calls=0;
    await assert.rejects(fetchTurnIceServers({...options,fetchImpl:async()=>{calls++;return response(malformed);}}), /turn_config_invalid_ice/);
    assert.equal(calls,1);
  }
});

test("timeout covers a hung fetch and JSON body, including a transport that ignores abort", async()=>{
  for(const phase of ["request","body"]){
    let calls=0,signals=[];
    const never=new Promise(()=>{});
    await assert.rejects(fetchTurnIceServers({...options,timeoutMs:10,fetchImpl:async(_url,{signal})=>{
      calls++;signals.push(signal);
      return phase==="request"?never:{ok:true,json:()=>never};
    }}), /turn_config_timeout/);
    assert.equal(calls,2);assert.ok(signals.every(signal=>signal.aborted));
  }
});

test("cancel aborts in-flight retrieval and prevents a retry",async()=>{
  const controller=new AbortController();let calls=0,requestSignal;
  const pending=fetchTurnIceServers({...options,signal:controller.signal,fetchImpl:async(_url,request)=>{
    calls++;requestSignal=request.signal;return new Promise(()=>{});
  }});
  controller.abort();
  await assert.rejects(pending,/lobby_cancelled/);
  assert.equal(calls,1);assert.equal(requestSignal.aborted,true);
});

test("relay unavailability degrades to direct ICE and a later attempt can restore relay",async()=>{
  const {resolveCoopIceConfiguration}=await import("./turn-config.js");
  let calls=0;
  const fallback=await resolveCoopIceConfiguration({...options,fetchImpl:async()=>{
    calls++;throw Error("private provider details");
  }});
  assert.equal(calls,2);assert.equal(fallback.mode,"direct");
  assert.equal(fallback.reason,"turn_config_network");
  assert.ok(fallback.iceServers.every(server=>server.urls.startsWith("stun:")&&!Object.hasOwn(server,"credential")));
  const restored=await resolveCoopIceConfiguration({...options,fetchImpl:async()=>response()});
  assert.equal(restored.mode,"relay");assert.deepEqual(restored.iceServers,expected);
});

test("cancel never becomes a direct lobby attempt",async()=>{
  const {resolveCoopIceConfiguration}=await import("./turn-config.js");
  const controller=new AbortController();controller.abort();
  await assert.rejects(resolveCoopIceConfiguration({...options,signal:controller.signal,fetchImpl:async()=>{throw Error("must not be called");}}),/lobby_cancelled/);
});
