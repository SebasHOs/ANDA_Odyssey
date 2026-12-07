/* Máquina de estados del final: ESPERA → CORREO → HACKEO → FABRICA → TEST_AGI → DESPERTAR → FIN.
   Cada fase recibe el mismo contexto y devuelve, si lo necesita, una función de limpieza. */
import './final.css';
import { finalDevice } from '../ui/device.js';
import { localStore } from '../services/storage/localStore.js';
import { FinalAudio } from './audio.js';
import { awakening, pickRoom, preloadAwakening } from './awakening.js';
import { mailbox } from './desktop.js';
import { ending, preloadEnding } from './ending.js';
import { exam } from './exam.js';
import { factory, preloadFactory } from './factory.js';
import { hack, preloadHack } from './hack.js';
import { preloadExam } from './horde.js';
import { freshStart, wait } from './session.js';
import { btn, el, panel } from './view.js';

/* Lo que se borra al repetir una escena con ?debug=1&fase=N. */
const blank = () => ({ chips: 0, trap: false, answers: [], timedIndex: null, misses: 0, clock: null, mask: null, room: pickRoom(), chat: false, messages: 0 });
const needsSound = ['HACKEO', 'FABRICA', 'TEST_AGI', 'DESPERTAR', 'FIN'];

export function playFinal({ storage, edition, practice = false, direct = false, readMail = false, force, onExit, remaining = () => Infinity }) {
  const { state } = storage, audio = new FinalAudio();
  if (force && (force !== state.phase || freshStart())) storage.save({ phase: force, completedAt: Date.now(), ...blank() });
  if (readMail && ['ESPERA', 'CORREO'].includes(state.phase)) { storage.save({ phase: 'CORREO' }); audio.unlock(); }

  const device = finalDevice(), dialog = el('dialog', 'fin is-' + device), stage = el('main', 'fin-stage');
  dialog.setAttribute('aria-label', 'Final de ANDA AI Odyssey');
  let timers = [], cleanup = null, serial = 0, closed = false;

  const unlock = () => audio.unlock();
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) dialog.addEventListener(type, unlock, true);
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.addEventListener('keyup', e => e.stopPropagation());
  dialog.addEventListener('contextmenu', e => e.preventDefault());
  dialog.addEventListener('cancel', e => { e.preventDefault(); if (state.phase === 'FIN') close(); });
  const scale = () => dialog.style.setProperty('--px', (device === 'movil' ? 2 : Math.max(2, Math.round(Math.min(window.innerWidth / 640, window.innerHeight / 360)))) + 'px');
  const visibility = () => {
    if (document.hidden) { audio.sleep(); return; }
    if (remaining() <= 0) close(); else if (audio.activated) audio.wake();
  };
  scale();
  window.addEventListener('resize', scale);
  document.addEventListener('visibilitychange', visibility);
  document.body.append(dialog); dialog.append(stage); dialog.showModal();
  const deadline = Number.isFinite(remaining()) ? setTimeout(() => close(), Math.max(0, remaining())) : 0;

  function later(fn, ms) { timers.push(setTimeout(() => { if (!closed) fn(); }, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; cleanup?.(); cleanup = null; serial++; }
  function close() {
    if (closed) return;
    clear(); closed = true; clearTimeout(deadline); audio.close();
    window.removeEventListener('resize', scale); document.removeEventListener('visibilitychange', visibility);
    dialog.close(); dialog.remove(); onExit?.();
  }
  function go(phase) { storage.save({ phase }); render(); }

  /* Tras recargar no hay permiso de audio. Un toque lo recupera y reanuda la escena donde iba. */
  function gate() {
    const enter = btn('', () => { audio.unlock(); render(); }, 'fin-gate');
    enter.append(el('b', '', 'SEÑAL RECUPERADA'), el('span', '', device === 'movil' ? 'Toca para continuar' : 'Haz clic para continuar'), el('small', '', 'Se disfruta con audífonos. Contiene sustos y tensión.'));
    stage.append(enter); enter.focus();
  }
  function render() {
    clear();
    stage.replaceChildren(); stage.className = 'fin-stage'; stage.removeAttribute('style'); stage.tabIndex = -1; stage.focus();
    dialog.dataset.phase = state.phase;
    if (direct) { const url = new URL(location.href); url.searchParams.set('fase', state.phase); history.replaceState(null, '', url); }
    if (needsSound.includes(state.phase) && !audio.activated) { gate(); return; }
    const mine = serial;
    const ctx = { stage, state, save: f => storage.save(f), go, later, audio, edition, practice, device, close,
      alias: localStore.get('alias') || localStore.get('player') || 'Participante', character: localStore.get('char') || '', current: () => serial === mine && !closed };
    switch (state.phase) {
      case 'ESPERA': {
        if (!state.completedAt) storage.save({ completedAt: Date.now() });
        const left = el('b', ''), until = state.completedAt + wait;
        stage.append(panel('fin-wait', el('small', '', 'TRANSMISIÓN DIFERIDA'), el('h1', '', 'Esperando señal'), left));
        (function tick() {
          const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
          left.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
          if (s) later(tick, 250); else go('CORREO');
        })();
        break;
      }
      case 'CORREO': preloadHack(); mailbox(ctx, readMail); break;
      case 'HACKEO': preloadFactory(); cleanup = hack(ctx); break;
      case 'FABRICA': preloadExam(); cleanup = factory(ctx); break;
      case 'TEST_AGI': if (!state.room) storage.save({ room: pickRoom() }); preloadAwakening(state); cleanup = exam(ctx); break;
      case 'DESPERTAR': preloadEnding(); cleanup = awakening(ctx); break;
      case 'FIN': cleanup = ending(ctx); break;
    }
  }
  render();
  return close;
}
