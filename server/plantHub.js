import { SIZE } from '../src/scenes/interior/interiorMap.js';

const avatars=new Set(['iris','nova','atlas','dante','lyra','magnus']);
const animations=new Set(['idle','walk','run','jump','wave','celebrate','interact','seated']);
const inRange=(n,max)=>Number.isInteger(n) && n>=0 && n<=max;

function poseOf(data) {
  if(!data || !avatars.has(data.avatar) || !animations.has(data.anim) || !inRange(data.dir,7) ||
    !inRange(data.x,SIZE.w) || !inRange(data.y,SIZE.h) || !inRange(data.z,64)) return null;
  return {x:data.x,y:data.y,z:data.z,dir:data.dir,avatar:data.avatar,anim:data.anim};
}

export class PlantHub {
  constructor(schedule) {
    this.schedule=schedule;
    this.members=new Map();
    this.changed=new Set();
    this.removed=new Set();
    this.nextPrune=0;
  }
  restore(socket,data) {
    this.members.set(data.id,{socket,data,credits:8,updated:Date.now()});
  }
  visible(data) {
    return {id:data.id,name:data.name,...data.pose};
  }
  send(member,text) {
    try {
      if(member.socket.bufferedAmount>128*1024) throw new Error('Slow peer');
      member.socket.send(text);
    } catch { this.drop(member,1013,'Reconecta para recibir la planta.'); }
  }
  join(socket,identity) {
    this.prune(Date.now());
    const data={...identity,seen:Date.now(),pose:null};
    const previous=this.members.get(data.id);
    if(previous) this.drop(previous,4001,'Tu registro abrió otra pestaña.');
    this.restore(socket,data);
    socket.serializeAttachment?.(data);
    const peers=[];
    for(const {data:other} of this.members.values()) if(other.pose) peers.push(this.visible(other));
    this.send(this.members.get(data.id),JSON.stringify({type:'welcome',self:data.id,peers}));
  }
  prune(now) {
    if(now<this.nextPrune) return;
    this.nextPrune=now+15000;
    for(const member of this.members.values()) {
      if(member.data.expires<=now) this.drop(member,4002,'La sesión ha vencido.');
      else if(now-member.data.seen>120000) this.drop(member,4003,'Vuelve a conectar con la planta.');
    }
  }
  message(socket,id,text) {
    const member=this.members.get(id);
    if(!member || member.socket!==socket) return;
    const now=Date.now();
    if(member.data.expires<=now) { this.drop(member,4002,'La sesión ha vencido.'); return; }
    this.prune(now);
    if(!this.members.has(id)) return;
    if(typeof text!=='string' || text.length>512) { this.drop(member,1008,'Mensaje inválido.');return; }
    member.credits=Math.min(8,member.credits+(now-member.updated)/160);
    member.updated=now;
    if(member.credits<1) {this.drop(member,1008,'Demasiados mensajes.');return;}
    member.credits--;
    if(text==='ping') {
      member.data.seen=now;socket.serializeAttachment?.(member.data);this.send(member,'pong');return;
    }
    let pose;
    try{pose=poseOf(JSON.parse(text));}catch{ /* Invalid frame. */ }
    if(!pose) {this.drop(member,1008,'Movimiento inválido.');return;}
    Object.assign(member.data,{pose,seen:now});
    socket.serializeAttachment?.(member.data);
    this.changed.add(id);
    this.removed.delete(id);
    this.queue();
  }
  leave(socket,id) {
    if(this.members.get(id)?.socket!==socket) return;
    this.members.delete(id);this.changed.delete(id);this.removed.add(id);this.queue();
  }
  drop(member,code,reason) {
    this.leave(member.socket,member.data.id);
    try{member.socket.close(code,reason);}catch{ /* Already closed. */ }
  }
  queue() {
    if(this.scheduled) return;
    this.scheduled=true;
    this.schedule(()=>this.flush());
  }
  flush() {
    this.scheduled=false;
    const peers=[];
    for(const id of this.changed) {
      const data=this.members.get(id)?.data;
      if(data?.pose) peers.push(this.visible(data));
    }
    const text=JSON.stringify({type:'update',peers,left:[...this.removed]});
    this.changed.clear();this.removed.clear();
    for(const member of this.members.values()) this.send(member,text);
  }
}
