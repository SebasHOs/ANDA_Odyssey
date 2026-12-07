import { makeCanvas } from '../graphics/canvas.js';
import { drawPeerSheet, releasePeerSheets } from '../graphics/peerSheets.js';
import { ANIMS } from '../characters/index.js';
import { CFG } from '../config/gameConfig.js';
import { GROUND_FLOOR } from '../scenes/interior/interiorMap.js';

const movementInterval=500;
function position(peer,now,out) {
  const t=Math.min(1,Math.max(0,(now-peer.received)/peer.duration));
  out.x=peer.from.x+(peer.x-peer.from.x)*t;
  out.y=peer.from.y+(peer.y-peer.from.y)*t;
  out.z=peer.from.z+(peer.z-peer.from.z)*t;
  return out;
}

export class PlantPresence {
  constructor(game) {
    this.game=game;
    this.peers=new Map();
    this.sprites=new Map();
    this.actors=[];
    this.retryAt=0;this.retryDelay=800;
    this.row=document.getElementById('plantPresence');
    this.label=this.row.querySelector('b');
    window.addEventListener('pagehide',()=>this.stop());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});
    window.addEventListener('online',()=>{this.retryAt=0;});
  }
  status(text) {
    if(this.label.textContent!==text) this.label.textContent=text;
  }
  stop() {
    const socket=this.socket;
    this.socket=null;this.self=null;this.last=null;
    if(this.game.touch) {
      releasePeerSheets();
      this.sprites.clear();
    }
    this.actors.length=0;
    this.peers.clear();this.suppressed=false;this.retryAt=0;this.retryDelay=800;
    if(socket) socket.close(1000,'Fuera de planta');
    this.row.hidden=true;
  }
  tick(now) {
    const g=this.game;
    const visible=g.mode==='interior' && g.interior.map===GROUND_FLOOR && !g.crossing && !g.levelOpen &&
      !g.ui.board.finale.active && !g.ui.selOpen && !(g.ui.challengeOpen && g.ui.board.selected) && !document.hidden;
    if(!visible || !g.registered) {
      if(this.socket || !this.row.hidden) this.stop();
      return;
    }
    this.row.hidden=false;
    if(!this.socket) {
      if(!this.suppressed && now>=this.retryAt) this.connect();
      return;
    }
    if(!this.self || this.socket.readyState!==WebSocket.OPEN) {
      if(now-this.connectedAt>12000) this.socket.close();
      return;
    }
    if(now-this.lastHeard>95000) {this.socket.close();return;}
    if(now-this.lastPing>40000) {this.socket.send('ping');this.lastPing=now;}
    if(now-this.sentAt<180 || this.socket.bufferedAmount>8192) return;
    const p=g.player,last=this.last,avatar=g.chars.charId,anim=p.anim.name;
    const change=!last || anim!==last.anim || avatar!==last.avatar || p.dir!==last.dir;
    if(!change && (now-this.sentAt<movementInterval ||
      (Math.round(p.x)===last.x && Math.round(p.y)===last.y && Math.round(p.z)===last.z))) return;
    this.last={x:Math.round(p.x),y:Math.round(p.y),z:Math.round(p.z),avatar,dir:p.dir,anim};
    this.socket.send(JSON.stringify(this.last));this.sentAt=now;
  }
  connect() {
    this.status('Conectando…');
    const url=new URL('/api/planta',location.href);
    url.protocol=url.protocol==='https:'?'wss:':'ws:';
    let socket;
    try{socket=new WebSocket(url);} catch{this.retry();return;}
    this.socket=socket;
    this.connectedAt=performance.now();
    socket.onmessage=event=>{
      if(this.socket!==socket) return;
      const now=performance.now();
      this.lastHeard=now;
      if(event.data==='pong') return;
      const data=JSON.parse(event.data);
      if(data.type==='welcome') {
        this.peers.clear();this.self=data.self;this.last=null;
        this.sentAt=-Infinity;this.lastPing=now;this.retryDelay=800;
      }
      for(const id of data.left || []) this.peers.delete(id);
      for(const pose of data.peers) {
        if(pose.id===this.self) continue;
        const previous=this.peers.get(pose.id);
        const snap=!previous || Math.hypot(pose.x-previous.x,pose.y-previous.y)>200;
        const peer=previous || {from:{},actor:{}};
        if(snap) Object.assign(peer.from,{x:pose.x,y:pose.y,z:pose.z});
        else position(peer,now,peer.from);
        peer.duration=snap?1:Math.min(movementInterval,Math.max(100,now-peer.received));
        if(peer.anim!==pose.anim) peer.animSince=now;
        if(peer.avatar!==pose.avatar) peer.sprite=null;
        if(peer.name!==pose.name) peer.label=null;
        Object.assign(peer,pose,{received:now});
        this.peers.set(pose.id,peer);
      }
      this.status((this.peers.size+1)+' en planta');
    };
    socket.onclose=event=>{
      if(this.socket!==socket) return;
      this.socket=null;this.self=null;this.peers.clear();
      if(event.code===4001 || event.code===4002) {
        this.suppressed=true;
        this.status(event.code===4001?'Activo en otra pestaña':'Sesión vencida');
      } else this.retry();
    };
  }
  retry() {
    this.status('Reconectando…');
    this.retryAt=performance.now()+this.retryDelay+Math.random()*400;
    this.retryDelay=Math.min(15000,this.retryDelay*2);
  }
  inView(cam,renderer) {
    const now=performance.now(), actors=this.actors;
    actors.length=0;
    this.newFrames=this.game.touch ? 1 : 2;
    for(const peer of this.peers.values()) {
      const at=position(peer,now,peer.actor);
      if(at.x<cam.ox-CFG.SPR_W || at.x>cam.ox+renderer.vw+CFG.SPR_W ||
        at.y<cam.oy-24 || at.y>cam.oy+renderer.vh+CFG.SPR_H+64) continue;
      at.peer=peer;at.now=now;
      actors.push(at);
    }
    return actors;
  }
  draw(ctx,actor) {
    const {peer,x,y,z,now}=actor, {chars,renderer,touch}=this.game;
    const anim=ANIMS[peer.anim];
    const age=Math.floor((now-peer.animSince)*anim.fps/1000);
    const frame=anim.loop?age%anim.frames:Math.min(anim.frames-1,age);
    const left=Math.round(x-CFG.SPR_W/2),top=Math.round(y-z-CFG.FOOT);
    if(!this.shadow) {
      const shadow=makeCanvas(26,14);
      renderer.shadow(shadow.x,13,7,12,0.28);
      this.shadow=shadow.c;
    }
    ctx.drawImage(this.shadow,Math.round(x)-13,Math.round(y)-7);
    if(!touch || !drawPeerSheet(ctx,peer,frame,left,top)) {
      const key=chars.key(peer.avatar,peer.dir,peer.anim,frame);
      let sprite=chars.cache.get(key) || this.sprites.get(key);
      if(!sprite && this.newFrames>0) {
        this.newFrames--;
        sprite=chars.build(peer.avatar,peer.dir,peer.anim,frame);
        if(this.sprites.size>=(touch?24:192)) this.sprites.delete(this.sprites.keys().next().value);
        this.sprites.set(key,sprite);
      }
      if(sprite) peer.sprite=sprite;
      if(!peer.sprite) return;
      ctx.drawImage(peer.sprite,left,top);
    }
    if(!peer.label) peer.label=this.nameTag(ctx,peer.name);
    ctx.drawImage(peer.label,Math.round(x-peer.label.width/2),top+6);
  }
  nameTag(ctx,name) {
    const text=name.length>19?name.slice(0,18)+'…':name;
    const font='bold 10px monospace';
    ctx.font=font;
    const {c,x}=makeCanvas(Math.ceil(ctx.measureText(text).width)+8,15);
    x.font=font;x.textAlign='center';x.textBaseline='middle';
    x.fillStyle='#0a1930';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#a2f6d6';x.fillText(text,c.width/2,8);
    return c;
  }
}
