/* Bus central de volumen. Cada módulo de audio (cinemática, final, intro, nivel) crea su
   propio AudioContext; aquí sólo se registran sus nodos de salida para que los ajustes del
   jugador se apliquen a todos a la vez, sin tocar sus mezclas internas.

     registerGain(nodo, 'master', 0.9)   el nodo queda en 0.9 × volumen general
     registerGain(nodo, 'music', 0.62)   0.62 × volumen de música (el general ya va en su padre)

   Un módulo con una sola salida se registra como 'master'; sólo los que separan música y
   efectos en buses distintos pueden responder a esos dos controles por separado. */

import { settings } from './settings.js';

const nodes = new Map();   // nodo -> { kind, base }

/** Multiplicador para un tipo de bus con los ajustes actuales. */
export function level(kind, config = settings.get()) {
  if (config.muted) return 0;
  if (kind === 'music') return config.music;
  if (kind === 'sfx') return config.sfx;
  return config.master;
}

function applyTo(node, { kind, base }, config) {
  const value = base * level(kind, config);
  try {
    // Rampa corta: evita el chasquido de un cambio instantáneo mientras suena algo.
    if (node.gain.setTargetAtTime && node.context) node.gain.setTargetAtTime(value, node.context.currentTime, 0.02);
    else node.gain.value = value;
  } catch { nodes.delete(node); }   // contexto cerrado: el nodo ya no sirve
}

/**
 * Registra un nodo de ganancia. Devuelve la función para darlo de baja.
 * @param {GainNode} node
 * @param {'master'|'music'|'sfx'} kind
 * @param {number} base  valor que el módulo usaría sin ajustes
 */
export function registerGain(node, kind = 'master', base = 1) {
  if (!node || !node.gain) return () => {};
  const entry = { kind, base };
  nodes.set(node, entry);
  applyTo(node, entry, settings.get());
  return () => nodes.delete(node);
}

/** Vuelve a aplicar los ajustes a todo lo registrado. */
export function refresh(config = settings.get()) {
  for (const [node, entry] of [...nodes]) applyTo(node, entry, config);
}

settings.subscribe(refresh);
