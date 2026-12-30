// Test-only PeerJS-shaped transport across independent browser contexts.
// A local WebSocket server relays messages; the production protocol and game
// controllers are unchanged. This is not a WebRTC/NAT test.
class Events{
  constructor(){this.handlers=new Map();}
  on(name,fn){const list=this.handlers.get(name)||[];list.push(fn);this.handlers.set(name,list);return this;}
  off(name,fn){this.handlers.set(name,(this.handlers.get(name)||[]).filter(f=>f!==fn));}
  emit(name,arg){for(const fn of [...(this.handlers.get(name)||[])])fn(arg);}
}
class Connection extends Events{
  constructor(peer,owner,id,options){super();this.peer=peer;this.owner=owner;this.id=id;this.label=options.label;this.metadata=options.metadata;this.open=false;}
  send(payload){if(!this.open)throw Error("channel closed");this.owner.relay(this.peer,{kind:"data",id:this.id,payload});}
  ready(){this.open=true;this.emit("open");}
  close(){if(!this.open&&this.closed)return;this.open=false;this.closed=true;this.owner.relay(this.peer,{kind:"close",id:this.id});this.emit("close");}
}
export class Peer extends Events{
  constructor(){super();window.testPeer=this;this.id=crypto.randomUUID();this.connections={};this.open=false;this.disconnected=false;this.destroyed=false;
    this.ws=new WebSocket("ws://"+location.host+"/relay");
    this.ws.onopen=()=>{this.ws.send(JSON.stringify({kind:"register",id:this.id}));this.open=true;this.emit("open",this.id);};
    this.ws.onmessage=e=>this.receive(JSON.parse(e.data));
    this.ws.onclose=()=>{this.open=false;this.disconnected=true;this.emit("disconnected");};
  }
  relay(to,message){if(this.ws.readyState===1)this.ws.send(JSON.stringify({...message,to,from:this.id}));}
  add(c){(this.connections[c.peer]??=[]).push(c);return c;}
  connect(to,options){const id=crypto.randomUUID(),c=this.add(new Connection(to,this,id,options));this.relay(to,{kind:"connect",id,options});return c;}
  receive(m){
    if(m.kind==="connect"){const c=this.add(new Connection(m.from,this,m.id,m.options));this.emit("connection",c);if(c.closed)return;this.relay(m.from,{kind:"open",id:m.id});c.ready();return;}
    const c=this.connections[m.from]?.find(c=>c.id===m.id);if(!c)return;
    if(m.kind==="open")c.ready();
    else if(m.kind==="data"&&c.open)c.emit("data",m.payload);
    else if(m.kind==="close"&&!c.closed){c.open=false;c.closed=true;c.emit("close");}
  }
  destroy(){this.destroyed=true;for(const list of Object.values(this.connections))for(const c of list)c.close();this.ws.close();}
}
