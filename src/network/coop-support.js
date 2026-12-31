import {createInventory,ITEM_DEFINITIONS} from "../player/inventory-system.js";

// Shared item movement is a two-phase transaction. The host alone decides
// commit/reject, the guest escrows one item before confirming, and both keep
// their decision until acknowledged across control-channel reconnects.
export const SUPPLY_ITEMS=Object.freeze(["flashlight-battery","first-aid-kit"]);
export const SUPPLY_RANGE=2.65;
export const RADIO_CODES=Object.freeze({
  follow:"Poď za mnou.",
  distract:"Odlákam predátora. Rieš mechanizmus.",
  danger:"Predátor je nablízku. Pozor!",
  hide:"Schovaj sa a zostaň ticho.",
  supplies:"Potrebujem zásoby.",
  ready:"Pripravený. Môžeme pokračovať.",
});
export const SUPPORT_REASONS=Object.freeze(["ready","unavailable","too_far","busy","empty","full","expired","invalid","limit"]);
const REQUEST_ID=/^[A-Za-z0-9_-]{1,64}$/;
const validSlot=slot=>slot==="player-1"||slot==="player-2";
const validId=id=>typeof id==="string"&&REQUEST_ID.test(id);
const validItem=id=>SUPPLY_ITEMS.includes(id);
const validCode=code=>typeof code==="string"&&Object.hasOwn(RADIO_CODES,code);
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
function exact(v, keys){return record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));}
function validSlots(slots){
 return Array.isArray(slots)&&slots.length===8&&slots.every(slot=>slot===null||(exact(slot,["itemId","quantity"])&&validItem(slot.itemId)&&Number.isInteger(slot.quantity)&&slot.quantity>=1&&slot.quantity<=ITEM_DEFINITIONS[slot.itemId].maxStack));
}
const validPosition=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000);
export function validSupportPayload(type,p){
 switch(type){
  case "supply_request":return exact(p,["id","itemId"])&&validId(p.id)&&validItem(p.itemId);
  case "supply_prepare":return exact(p,["id","itemId","donor"])&&validId(p.id)&&validItem(p.itemId)&&validSlot(p.donor);
  case "supply_ready":return exact(p,["id","accepted","slots","reason"])&&validId(p.id)&&typeof p.accepted==="boolean"&&(p.accepted?validSlots(p.slots)&&p.reason==="ready":p.slots===null&&p.reason!=="ready"&&SUPPORT_REASONS.includes(p.reason));
  case "supply_result":return exact(p,["id","itemId","donor","committed","reason"])&&validId(p.id)&&validItem(p.itemId)&&validSlot(p.donor)&&typeof p.committed==="boolean"&&(p.committed?p.reason==="ready":p.reason!=="ready"&&SUPPORT_REASONS.includes(p.reason));
  case "supply_ack":return exact(p,["id"])&&validId(p.id);
  case "radio_request":return exact(p,["id","code"])&&validId(p.id)&&validCode(p.code);
  case "radio_event":return exact(p,["id","code","slot","position"])&&validId(p.id)&&validCode(p.code)&&validSlot(p.slot)&&validPosition(p.position);
  default:return false;
 }
}
const TIMEOUT=8000, RETRY=900, MAX_TRANSACTIONS=256, RADIO_INTERVAL=1000;
const cloneSlots=inventory=>inventory.getSnapshot().slots.map(s=>s?{...s}:null);
function canReceive(slots,itemId){
 const inventory=createInventory();
 return inventory.restore({slots})&&inventory.canAddItem(itemId);
}
function hasItem(slots,itemId){return slots.some(s=>s?.itemId===itemId&&s.quantity>0);}

export function createCoopSupport({role,inventory,send,eligible=()=>true,position=()=>[0,0,0],remotePosition=position,mayRadio=()=>true,now=()=>Date.now(),onNotice=()=>{},onChange=()=>{}}={}){
 if(!["host","guest"].includes(role)||typeof send!=="function"||!inventory)throw TypeError("Invalid CO-OP support configuration");
 const local=role==="host"?"player-1":"player-2";
 let transaction=null,sequence=0,lastSentAt=-Infinity,radioSentAt=-Infinity;
 const terminal=new Map(), stopped=new Set(),radioSeen=new Set(),radioLast=new Map();
 function id(prefix){return `${local}-${prefix}-${Math.trunc(now()).toString(36)}-${(++sequence).toString(36)}`;}
 function changed(){onChange({locked:!!transaction,id:transaction?.id??null});}
 function notice(kind,detail){onNotice({kind,...detail});}
 function transmit(type,p){lastSentAt=now();return send(type,p);}
 function localCheck(donor,itemId){
  if(!eligible())return "too_far";
  if(donor===local&&!inventory.getCount(itemId))return "empty";
  if(donor!==local&&!inventory.canAddItem(itemId))return "full";
  return "ready";
 }
 function result(tx,committed,reason){
  const payload={id:tx.id,itemId:tx.itemId,donor:tx.donor,committed,reason};
  terminal.set(tx.id,payload);
  return payload;
 }
 function settleHost(committed,reason){
  const tx=transaction;if(!tx)return false;
  const payload=result(tx,committed,reason);
  tx.phase="result";tx.result=payload;
  if(!committed)transaction=null; // No host stock was changed; the retained reply refunds escrow on reconnect.
  notice("transfer-result",payload);
  changed();transmit("supply_result",payload);
  return committed;
 }
 function rejectRequest(p,reason){
  const payload={id:p.id,itemId:p.itemId,donor:"player-2",committed:false,reason};
  // Every received ID has exactly one terminal decision until this session ends.
  if(terminal.size<MAX_TRANSACTIONS)terminal.set(p.id,payload);
  transmit("supply_result",payload);
 }
 function hostBegin(tx){
  if(transaction)return false;
  if(terminal.size>=MAX_TRANSACTIONS)return false;
  const check=localCheck(tx.donor,tx.itemId);
  if(check!=="ready")return false;
  transaction={...tx,phase:"prepare",since:now()};
  changed();transmit("supply_prepare",{id:tx.id,itemId:tx.itemId,donor:tx.donor});return true;
 }
 function request(itemId){
  if(!validItem(itemId)||transaction||localCheck(local,itemId)!=="ready"||terminal.size+stopped.size>=MAX_TRANSACTIONS)return false;
  const tx={id:id("supply"),itemId,donor:local};
  if(role==="host")return hostBegin(tx);
  transaction={...tx,phase:"request",since:now()};changed();
  if(!transmit("supply_request",{id:tx.id,itemId})){transaction=null;changed();return false;}
  return true;
 }
 function guestPrepare(p){
  if(stopped.has(p.id))return transmit("supply_ready",{id:p.id,accepted:false,slots:null,reason:"expired"});
  if(terminal.has(p.id))return transmit("supply_ack",{id:p.id});
  if(transaction&&transaction.id!==p.id)return transmit("supply_ready",{id:p.id,accepted:false,slots:null,reason:"busy"});
  if(transaction?.ready)return transmit("supply_ready",transaction.ready);
  // A guest may donate only if it previously initiated this transfer.
  if(p.donor===local&&(!transaction||transaction.itemId!==p.itemId))return transmit("supply_ready",{id:p.id,accepted:false,slots:null,reason:"invalid"});
  const reason=localCheck(p.donor,p.itemId);
  if(reason!=="ready"){
   // Hold our decision until host's rejection so retry cannot change a vote.
   transaction={...p,phase:"ready",since:now(),ready:{id:p.id,accepted:false,slots:null,reason},escrow:false};
   changed();return transmit("supply_ready",transaction.ready);
  }
  const slots=cloneSlots(inventory), donor=p.donor===local;
  // Set lock *before* inventory callback triggers an evidence reward or render.
  transaction={...p,phase:"ready",since:now(),ready:null,escrow:false};changed();
  const escrow=donor&&inventory.removeItem(p.itemId,1)===1;
  transaction.escrow=escrow;
  transaction.ready=donor&&!escrow?{id:p.id,accepted:false,slots:null,reason:"empty"}:{id:p.id,accepted:true,slots,reason:"ready"};
  return transmit("supply_ready",transaction.ready);
 }
 function hostReady(p){
  if(terminal.has(p.id))return transmit("supply_result",terminal.get(p.id));
  const tx=transaction;if(!tx||tx.id!==p.id||tx.phase!=="prepare")return false;
  if(!p.accepted)return settleHost(false,p.reason);
  const localReason=localCheck(tx.donor,tx.itemId);
  if(localReason!=="ready")return settleHost(false,localReason);
  const guestDonor=tx.donor!==local;
  if(guestDonor?!hasItem(p.slots,tx.itemId):!canReceive(p.slots,tx.itemId))return settleHost(false,guestDonor?"empty":"full");
  // Receiver was locked while its capacity was reserved. The donor's one item
  // is now committed, either by consuming host stock or crediting host stock.
  const applied=guestDonor?inventory.addItem(tx.itemId,1).added===1:inventory.removeItem(tx.itemId,1)===1;
  return settleHost(applied,applied?"ready":"invalid");
 }
 function guestResult(p){
  if(terminal.has(p.id)){transmit("supply_ack",{id:p.id});return true;}
  const tx=transaction;
  if(!tx||tx.id!==p.id){
   // A negative response can be acknowledged even if we timed out locally.
   if(!p.committed){transmit("supply_ack",{id:p.id});return true;}
   return false;
  }
  if(p.itemId!==tx.itemId||p.donor!==tx.donor)return false;
  if(p.committed){
   if(!tx.ready?.accepted)return false;
   if(p.donor===local&&!tx.escrow)return false;
   if(p.donor!==local&&inventory.addItem(p.itemId,1).added!==1){notice("transfer-error",{reason:"full"});return false;}
  }else if(tx.escrow&&inventory.addItem(p.itemId,1).added!==1){notice("transfer-error",{reason:"full"});return false;}
  terminal.set(p.id,p);transaction=null;changed();notice("transfer-result",p);
  transmit("supply_ack",{id:p.id});return true;
 }
 function presentRadio(payload){
  if(radioSeen.has(payload.id))return false;
  radioSeen.add(payload.id);
  while(radioSeen.size>256)radioSeen.delete(radioSeen.values().next().value);
  notice("radio",payload);return true;
 }
 function hostRadio(p,slot){
  if(!mayRadio(slot)||radioSeen.has(p.id)||now()-(radioLast.get(slot)??-Infinity)<RADIO_INTERVAL)return false;
  const pos=slot===local?position():remotePosition();if(!validPosition(pos))return false;
  radioLast.set(slot,now());const event={...p,slot,position:[...pos]};presentRadio(event);
  return send("radio_event",event);
 }
 function radio(code){
  if(!validCode(code)||!mayRadio(local)||now()-radioSentAt<RADIO_INTERVAL)return false;
  radioSentAt=now();const p={id:id("radio"),code};
  return role==="host"?hostRadio(p,local):send("radio_request",p);
 }
 function receive(type,p){
  if(!validSupportPayload(type,p))return false;
  if(role==="host"){
   if(type==="supply_request"){
    if(!p.id.startsWith("player-2-supply-"))return false;
    if(terminal.has(p.id)){transmit("supply_result",terminal.get(p.id));return true;}
    if(transaction?.id===p.id){reconnect();return true;}
    if(transaction){rejectRequest(p,"busy");return false;}
    if(terminal.size>=MAX_TRANSACTIONS){rejectRequest(p,"limit");return false;}
    const reason=localCheck("player-2",p.itemId);
    if(reason!=="ready"){rejectRequest(p,reason);return false;}
    return hostBegin({...p,donor:"player-2"});
   }
   if(type==="supply_ready")return hostReady(p);
   if(type==="supply_ack"){
    if(transaction?.phase==="result"&&transaction.id===p.id){transaction=null;changed();return true;}
    return terminal.has(p.id);
   }
   if(type==="radio_request")return p.id.startsWith("player-2-radio-")&&hostRadio(p,"player-2");
  }else{
   if(type==="supply_prepare")return guestPrepare(p);
   if(type==="supply_result")return guestResult(p);
   if(type==="radio_event")return presentRadio(p);
  }
  return false;
 }
 function reconnect(){
  const tx=transaction;if(!tx)return false;
  if(role==="host")return tx.phase==="prepare"?transmit("supply_prepare",{id:tx.id,itemId:tx.itemId,donor:tx.donor}):transmit("supply_result",tx.result);
  return tx.phase==="request"?transmit("supply_request",{id:tx.id,itemId:tx.itemId}):transmit("supply_ready",tx.ready);
 }
 function tick(){
  if(!transaction)return;
  const tx=transaction;
  if(now()-tx.since>=TIMEOUT){
   if(role==="host"&&tx.phase==="prepare"){settleHost(false,"expired");return;}
   if(role==="guest"&&tx.phase==="request"){
    // No escrow was taken. An older client can safely ignore the new protocol.
    stopped.add(tx.id);transaction=null;changed();notice("transfer-result",{...tx,committed:false,reason:"expired"});return;
   }
  }
  if(now()-lastSentAt>=RETRY)reconnect();
 }
 return Object.freeze({request,receive,tick,reconnect,radio,locked:()=>!!transaction,snapshot:()=>({locked:!!transaction,phase:transaction?.phase??null,id:transaction?.id??null,terminal:terminal.size})});
}
