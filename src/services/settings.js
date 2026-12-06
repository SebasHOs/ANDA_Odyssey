/* Ajustes del jugador (volumen, silencio y animaciones), guardados en este navegador.
   Es la única fuente de verdad: el bus de audio y la interfaz se suscriben a los cambios.
   Si no hay almacenamiento disponible el juego sigue, solo que no recuerda la configuración. */

import { localStore } from './storage/localStore.js';

const KEY = 'settings';
export const DEFAULTS = { master: 0.8, music: 0.7, sfx: 0.9, muted: false, reduceMotion: false };

const clamp01 = (n) => Math.min(1, Math.max(0, Number(n)));
/** Descarta claves desconocidas y valores fuera de rango: lo guardado puede venir de una versión anterior. */
function sanitize(raw) {
  const out = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return out;
  for (const k of ['master', 'music', 'sfx']) if (Number.isFinite(Number(raw[k]))) out[k] = clamp01(raw[k]);
  for (const k of ['muted', 'reduceMotion']) if (typeof raw[k] === 'boolean') out[k] = raw[k];
  return out;
}

function load() {
  try { return sanitize(JSON.parse(localStore.get(KEY) || 'null')); }
  catch { return { ...DEFAULTS }; }
}

let current = load();
const listeners = new Set();

export const settings = {
  get() { return { ...current }; },
  /** Cambia una o varias claves y avisa a los suscriptores. */
  set(patch) {
    const next = sanitize({ ...current, ...patch });
    const changed = Object.keys(next).some((k) => next[k] !== current[k]);
    if (!changed) return current;
    current = next;
    localStore.set(KEY, JSON.stringify(current));
    for (const fn of listeners) fn(current);
    return current;
  },
  reset() { return settings.set({ ...DEFAULTS }); },
  /** Devuelve la función para cancelar la suscripción. Llama a `fn` de inmediato. */
  subscribe(fn) {
    listeners.add(fn);
    fn(current);
    return () => listeners.delete(fn);
  },
  /** true si hay que evitar animaciones: por ajuste del jugador o del sistema operativo. */
  get reduceMotion() {
    if (current.reduceMotion) return true;
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch { return false; }
  }
};
