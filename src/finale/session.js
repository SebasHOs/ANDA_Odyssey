import { FINAL_WAIT } from './questions.js';
export const phases = ['ESPERA','CORREO','HACKEO','FABRICA','TEST_AGI','DESPERTAR','FIN'];
export const debug = new URLSearchParams(location.search).get('debug') === '1';
export function requestedPhase() {
  const raw = new URLSearchParams(location.search).get('fase')?.toUpperCase();
  const numbers = ['ESPERA','CORREO','FABRICA','TEST_AGI','DESPERTAR','HACKEO','FIN'];
  return debug && (phases.includes(raw) ? raw : numbers[raw]);
}
export function session(slot) {
  const key = 'anda.final.v1.' + (debug ? 'prueba.' : 'evento.') + slot;
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* Almacenamiento restringido. */ }
  if (!phases.includes(state.phase)) state = {phase:'ESPERA'};
  return {state, save(fields) {
    Object.assign(state, fields);
    try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* Se puede seguir en memoria. */ }
  }};
}
export function available(access, realNow) {
  if (!access) return false;
  return access.completedAt === null ? access.eligible : realNow >= access.completedAt + (debug ? 10000 : FINAL_WAIT);
}
