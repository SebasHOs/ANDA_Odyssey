import { mailbox } from './mail.js';
import { jarvis } from './jarvis.js';
import './final.css';
import './scene.css';
import { isTouchDevice } from '../ui/device.js';
import { FinalAudio } from './audio.js';
import { btn, el, panel } from './view.js';
import { factory } from './factory.js';
import { exam } from './exam.js';
import { awakening } from './awakening.js';

// Rótulos de utilería. La terminal sólo escribe en un <pre>.
const script = [
 'ODYSSEY BIOS   /   CANAL DE MANTENIMIENTO',
 'REMOTO.01  › solicitando enlace con la planta…',
 'CREDENCIAL › operador invitado / ••••••••',
 'LECTOR     › firma recibida',
 'PASARELA   › ACCESO CONCEDIDO',
 'SISTEMA    › anomalía en la sesión activa',
 'ANTIVIRUS  › iniciando barrido de memoria',
 'ANTIVIRUS  › señal perdida en el sector 04',
 'CORTAFUEGO › estado: DESACTIVADO',
 'IDENTIDAD  › invitado → administrador',
 'CONTROL    › SISTEMA VULNERADO',
 'CÁMARAS    › transfiriendo imagen al operador',
 'FÁBRICA    › célula manual en línea',
 'SUPERVISOR › observando',
 'TRANSFERENCIA COMPLETA ▌'
];
export function playFinal({storage,edition,practice=false,direct=false,readMail=false,force,onExit,remaining=()=>Infinity}) {
  const state = storage.state, audio = new FinalAudio();
  if (force && (force !== state.phase || /^\d$/.test(new URLSearchParams(location.search).get('fase')))) {
    storage.save({phase:force,stationTake:0,stationBeat:null,awakeMessages:0,awakeChat:false,completedAt:Date.now(),cores:0,answers:[],timedIndex:null,intercept:false,
      mistakes:0,actions:0,redEyes:null,contactAt:null,notices:0,room:null,clock:null,panX:0.5,panY:0,looked:false,chat:false,messages:0});
  }
  if(readMail && ['ESPERA','CORREO'].includes(state.phase)){storage.save({phase:'CORREO'});audio.unlock();}
  const dialog = el('dialog','od-final'), stage = el('main','od-stage');
  dialog.setAttribute('aria-label','Final de ANDA AI Odyssey');
  dialog.classList.toggle('od-mobile',isTouchDevice());
  let timers = [], cleanup = null, serial = 0, closed = false, closingTimer;
  const sound = btn('Activar sonido',()=>{audio.unlock();sound.hidden=true;},'od-sound');
  if(audio.ctx?.state==='running')sound.hidden=true;
  const unlock = () => {audio.unlock();if(audio.ctx?.state==='running')sound.hidden=true;};
  const checkSound=()=>{if(audio.ctx?.state==='running')sound.hidden=true;};
  dialog.addEventListener('pointerup',checkSound,true);
  dialog.addEventListener('pointerdown',unlock,true);
  dialog.addEventListener('click',unlock,true);
  dialog.addEventListener('keydown',unlock,true);
  function visibility() {
    if (document.hidden) audio.ctx?.suspend().catch(()=>{});
    else if(audio.ctx) audio.ctx.resume().catch(()=>{});
    if (!document.hidden && remaining()<=0) close();
  }
  document.addEventListener('visibilitychange',visibility);
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); if(state.phase==='FIN') close(); });
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('keyup',e=>e.stopPropagation());
  document.body.append(dialog); dialog.append(stage,sound); dialog.showModal();
  if (Number.isFinite(remaining())) closingTimer=setTimeout(close,Math.max(0,remaining()));
  function later(fn,ms) { const id=setTimeout(()=>{ if(!closed) fn(); },ms);timers.push(id); }
  function clear() { timers.forEach(clearTimeout);timers=[];cleanup?.();cleanup=null;serial++; }
  function close() {
    if(closed)return;
    closed=true; clear();clearTimeout(closingTimer);audio.close();
    document.removeEventListener('visibilitychange',visibility);dialog.close();dialog.remove();onExit?.();
  }
  function go(phase) { storage.save({phase}); render(); }
  function render() {
    clear(); stage.replaceChildren(); dialog.dataset.phase=state.phase;
    delete stage.dataset.beat;stage.className='od-stage'; stage.removeAttribute('style'); stage.tabIndex=-1; stage.focus();
    if(direct) {
      const url=new URL(location.href); url.searchParams.set('fase',state.phase); history.replaceState(null,'',url);
    }
    const version=serial;
    const ctx={stage,state,save:fields=>storage.save(fields),go,later,audio,edition,practice,
      current:()=>serial===version && !closed};
    switch(state.phase) {
      case 'ESPERA': {
        if(!state.completedAt)storage.save({completedAt:Date.now()});
        const until=state.completedAt+(practice?10000:900000);
        stage.append(panel('od-card',el('small','','TRANSMISIÓN DIFERIDA'),el('h1','','Esperando señal…')));
        later(()=>go('CORREO'),Math.max(0,until-Date.now()));break;
      }
      case 'CORREO': mailbox(ctx,readMail);break;
      case 'HACKEO': {
        function terminal() {
          const output=el('pre',''); const term=panel('od-terminal',el('header','','▣   Terminal de acceso'),output);
          stage.replaceChildren(term);
          const started=performance.now();
          function write() {
            const elapsed=performance.now()-started;
            const line=Math.min(script.length,Math.floor(elapsed/370));
            const lines=script.slice(0,line).map(text=>'› '+text);
            if(line<script.length) {
              const chars=Math.ceil((elapsed%370)/300*script[line].length);
              lines.push('› '+script[line].slice(0,chars));
            }
            output.textContent=lines.join('\n');output.scrollTop=output.scrollHeight;
            if(line<script.length)later(write,45);else go('FABRICA');
          }
          write();
        }
        cleanup=jarvis(ctx,terminal);break;
      }
      case 'FABRICA': cleanup=factory(ctx);break;
      case 'TEST_AGI': cleanup=exam(ctx);break;
      case 'DESPERTAR': cleanup=awakening(ctx);break;
      case 'FIN': {
        sound.hidden=true; const cursor=btn('',close,'od-end');
        cursor.setAttribute('aria-label','Fin. Volver a la planta');cursor.append(el('i','od-cursor'));stage.append(cursor);cursor.focus();break;
      }
    }
  }
  render();return close;
}
