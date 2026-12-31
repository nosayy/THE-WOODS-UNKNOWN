// The deployment may provide an ICE credential endpoint through the
// woods-turn-endpoint meta tag. No provider API key, TURN username/password,
// or account secret belongs in static game source or browser logs.
const DIRECT_STUN = "stun:stun.l.google.com:19302";
const URI = /^(stun|stuns|turn|turns):(?:\[[0-9a-f:.]+\]|[a-z0-9][a-z0-9.-]*)(?::([0-9]{1,5}))?(?:\?transport=(udp|tcp))?$/i;

class TurnConfigError extends Error {
  constructor(code, retryable=false) {
    super(code);this.code=code;this.retryable=retryable;
  }
}
const cancelled=()=>new TurnConfigError("lobby_cancelled");

function deploymentEndpoint(){
  return globalThis.document?.querySelector('meta[name="woods-turn-endpoint"]')?.content?.trim() || null;
}
function checkedEndpoint(endpoint) {
  if(!endpoint)throw new TurnConfigError("turn_config_not_configured");
  let url;
  try { url=new URL(endpoint,globalThis.location?.href); }
  catch { throw new TurnConfigError("turn_config_invalid_endpoint"); }
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash)
    throw new TurnConfigError("turn_config_invalid_endpoint");
  return url.href;
}
function checkedIceServers(data) {
  if(!Array.isArray(data)||data.length<1||data.length>32)
    throw new TurnConfigError("turn_config_invalid_ice");
  let hasTurn=false;
  const servers=data.map(server=>{
    const urls=typeof server?.urls==="string"?[server.urls]:server?.urls;
    if(!Array.isArray(urls)||!urls.length||urls.length>16)
      throw new TurnConfigError("turn_config_invalid_ice");
    let isTurn=false;
    for(const url of urls){
      if(typeof url!=="string"||url.length>512)
        throw new TurnConfigError("turn_config_invalid_ice");
      const match=URI.exec(url);
      const scheme=match?.[1].toLowerCase();
      if(!match||(match[2]&&(Number(match[2])<1||Number(match[2])>65535))||
         (match[3]&&scheme.startsWith("stun")))
        throw new TurnConfigError("turn_config_invalid_ice");
      if(scheme.startsWith("turn"))isTurn=true;
    }
    const result={urls:typeof server.urls==="string"?urls[0]:[...urls]};
    if(isTurn){
      if(typeof server.username!=="string"||!server.username.trim()||server.username.length>1024||
         typeof server.credential!=="string"||!server.credential.trim()||server.credential.length>1024)
        throw new TurnConfigError("turn_config_invalid_ice");
      hasTurn=true;
      result.username=server.username;result.credential=server.credential;
    }
    return result;
  });
  if(!hasTurn)throw new TurnConfigError("turn_config_invalid_ice");
  return servers;
}

async function requestIceServers(endpoint,{fetchImpl,signal,timeoutMs}) {
  if(signal?.aborted)throw cancelled();
  const controller=new AbortController();
  let timer,onAbort;
  // Bound both the HTTP request and the body read. The race also protects
  // against clients/providers that fail to settle even when fetch is aborted.
  const interrupted=new Promise((_,reject)=>{
    onAbort=()=>{controller.abort();reject(cancelled());};
    signal?.addEventListener("abort",onAbort,{once:true});
    timer=setTimeout(()=>{
      controller.abort();
      reject(new TurnConfigError("turn_config_timeout",true));
    },timeoutMs);
  });
  const request=(async()=>{
    let response;
    try{
      response=await fetchImpl(endpoint,{
        method:"GET",headers:{Accept:"application/json"},signal:controller.signal,
        cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
      });
    }catch{throw new TurnConfigError("turn_config_network",true);}
    if(!response?.ok){
      const code=Number.isInteger(response?.status)&&response.status>=100&&response.status<=599?response.status:null;
      throw new TurnConfigError(code===null?"turn_config_invalid_response":"turn_config_http_"+code,
        code===408||code===429||code>=500);
    }
    let body;
    try{body=await response.json();}catch{throw new TurnConfigError("turn_config_invalid_ice");}
    return checkedIceServers(body);
  })();
  try{return await Promise.race([interrupted,request]);}
  finally{
    clearTimeout(timer);
    signal?.removeEventListener("abort",onAbort);
  }
}
function retryDelay(milliseconds,signal) {
  if(signal?.aborted)return Promise.reject(cancelled());
  if(!milliseconds)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const onAbort=()=>{clearTimeout(timer);signal?.removeEventListener("abort",onAbort);reject(cancelled());};
    const timer=setTimeout(()=>{signal?.removeEventListener("abort",onAbort);resolve();},milliseconds);
    signal?.addEventListener("abort",onAbort,{once:true});
  });
}

/** Fetch fresh ICE servers for one new lobby, with at most one retry.
 * Provider errors expose only a bounded code, never the URL/body/credentials. */
export async function fetchTurnIceServers({
  endpoint=deploymentEndpoint(),fetchImpl=globalThis.fetch,signal,
  timeoutMs=4000,retryDelayMs=250,
}={}) {
  if(signal?.aborted)throw cancelled();
  const url=checkedEndpoint(endpoint);
  if(typeof fetchImpl!=="function")throw new TurnConfigError("turn_config_no_fetch");
  const boundedTimeout=Number.isFinite(timeoutMs)?Math.max(1,Math.min(5000,timeoutMs)):4000;
  const boundedDelay=Number.isFinite(retryDelayMs)?Math.max(0,Math.min(500,retryDelayMs)):250;
  for(let attempt=0;;attempt++){
    try{return await requestIceServers(url,{fetchImpl,signal,timeoutMs:boundedTimeout});}
    catch(error){
      if(signal?.aborted)throw cancelled();
      if(attempt!==0||!error.retryable)throw error;
      await retryDelay(boundedDelay,signal);
    }
  }
}

/** Try the configured relay, then clearly offer direct ICE without a relay.
 * Same-network connections may work without TURN; cross-NAT is not guaranteed. */
export async function resolveCoopIceConfiguration(options={}) {
  try{return {mode:"relay",iceServers:await fetchTurnIceServers(options),reason:null};}
  catch(error){
    if(options.signal?.aborted||error?.code==="lobby_cancelled")throw cancelled();
    return {mode:"direct",iceServers:[{urls:DIRECT_STUN}],
      reason:error instanceof TurnConfigError?error.code:"turn_config_unavailable"};
  }
}
