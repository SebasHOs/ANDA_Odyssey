import { eventApi } from '../services/eventApi.js';
import { available, debug, session } from './session.js';

export class FinalGate {
  constructor() { this.active=false; }
  update(data,edition) {
    this.data=data;this.edition=edition;this.offset=data.realNow-Date.now();
    if(this.slot!==data.slot){
      this.slot=data.slot;this.storage=session(edition+'.'+data.slot);
    }
    this.storage.save({completedAt:data.completedAt});
    if(data.completedAt!==null && this.storage.state.phase==='ESPERA'){
      try {localStorage.setItem('anda.final.resume',debug?'prueba':'evento');}catch{/* Modo privado. */}
    }
  }
  async sync(edition) {const data=await eventApi('final-access');this.update(data,edition);}
  ready() {return available(this.data,Date.now()+this.offset);}
  label() {
    if(!this.data)return 'Consultar disponibilidad';
    if(this.storage.state.phase==='FIN')return 'Final completado';
    if(this.ready())return 'Abrir transmisión';
    if(this.data.completedAt===null)return 'Completa el curso del jueves para recibir el correo.';
    const seconds=Math.max(1,Math.ceil((this.data.completedAt+(debug?10000:900000)-Date.now()-this.offset)/1000));
    return 'Transmisión en '+Math.floor(seconds/60)+' min '+seconds%60+' s';
  }
  prepare() {
    this.module ??= import('./play.js').catch(err=>{this.module=null;throw err;});
    return this.module;
  }
  async open(remaining,onExit,readMail=false) {
    if(this.active || !this.storage || !this.ready() || remaining()<=0){onExit?.();return;}
    this.active=true;
    try {
      const {playFinal}=await this.prepare();
      if(remaining()<=0){this.active=false;onExit?.();return;}
      if(this.storage.state.phase==='ESPERA')this.storage.save({phase:'CORREO'});
      try {localStorage.setItem('anda.final.resume',debug?'prueba':'evento');}catch{/* Modo privado. */}
      playFinal({readMail,storage:this.storage,edition:this.edition,practice:debug,remaining,onExit:()=>{
        this.active=false;
        try {localStorage.removeItem('anda.final.resume');}catch{/* Modo privado. */}
        onExit?.();
      }});
    }catch(err){this.active=false;onExit?.();throw err;}
  }
}

export async function resumeFinal() {
  try {
    if(localStorage.getItem('anda.final.resume')!==(debug?'prueba':'evento'))return;
    const calendar=await eventApi('events'),event=calendar.events.find(e=>e.id==='final');
    if(!event || calendar.now<event.opens || calendar.now>=event.closes)return;
    const gate=new FinalGate(), received=performance.now();
    await gate.sync(calendar.edition);
    if(!gate.ready() || ['ESPERA','CORREO'].includes(gate.storage.state.phase))return;
    await new Promise((resolve,reject)=>gate.open(()=>event.closes-calendar.now-(performance.now()-received),resolve).catch(reject));
  } catch { /* El mapa permite reintentar desde Agenda al recuperar conexión. */ }
}
