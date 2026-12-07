/* Fase actual del final, guardada en localStorage para reanudar al recargar.

   ESPERA → CORREO → HACKEO → FABRICA → TEST_AGI → DESPERTAR → FIN

   Con ?debug=1 la espera baja a 10 s. Con ?debug=1&fase=N se abre una escena directa:
   0 espera · 1 correo · 2 fábrica · 3 test · 4 despertar · 5 hackeo · 6 fin (o el nombre de la fase). */
import { FINAL_WAIT } from './questions.js';

export const phases = ['ESPERA', 'CORREO', 'HACKEO', 'FABRICA', 'TEST_AGI', 'DESPERTAR', 'FIN'];
const numbers = ['ESPERA', 'CORREO', 'FABRICA', 'TEST_AGI', 'DESPERTAR', 'HACKEO', 'FIN'];
const params = new URLSearchParams(location.search);

export const debug = params.get('debug') === '1';
export const wait = debug ? 10_000 : FINAL_WAIT;

export function requestedPhase() {
  const raw = params.get('fase')?.toUpperCase();
  return debug && (phases.includes(raw) ? raw : numbers[raw]);
}

/** Un número reinicia la escena; un nombre la reanuda si ya estaba en curso. */
export const freshStart = () => /^\d$/.test(params.get('fase') || '');

export function session(slot) {
  const key = 'anda.final.v2.' + (debug ? 'prueba.' : 'evento.') + slot;
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* Almacenamiento restringido. */ }
  if (!phases.includes(state.phase)) state = { phase: 'ESPERA' };
  return { state, save(fields) {
    Object.assign(state, fields);
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Se puede seguir en memoria. */ }
  } };
}

export function available(access, realNow) {
  if (!access) return false;
  return access.completedAt === null ? access.eligible : realNow >= access.completedAt + wait;
}
