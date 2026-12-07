/* ============================================================================
   MODELO DEL FLUJO (logica pura, sin DOM)
   Siete huecos fijos: desencadenador -> obtener datos -> condicion, una rama SI
   (urgentes) con dos acciones, una rama NO (normales) con una y el final.
   Cada hueco acepta un solo bloque: si el jugador suelta el correcto, encaja y
   queda fijo; si no, rebota (y eso cuenta como error en la puntuacion).
   ========================================================================== */

import { BLOCKS, FLOW } from '../texts.js';

export const SLOTS = ['trigger', 'get', 'cond', 'Y1', 'Y2', 'N1', 'end'];
export const ANSWER = { trigger: 'mail', get: 'get', cond: 'cond', Y1: 'lists', Y2: 'teams', N1: 'lists', end: 'end' };
export const SLOT_KIND = { trigger: 'trigger', get: 'action', cond: 'condition', Y1: 'action', Y2: 'action', N1: 'action', end: 'end' };
export const block = id => BLOCKS.find(b => b.id === id) || null;

/** por que un bloque no va en un hueco (texto corto para el jugador) */
export function whyNot(slot, id) {
  const b = block(id);
  if (!b) return '';
  if (!b.good) return b.why;
  if (slot === 'Y1' && id === 'teams') return 'Primero se registra; el aviso va justo después.';
  if (slot === 'Y2' && id === 'lists') return 'Ya se registró arriba: aquí toca avisar al responsable.';
  if (slot === 'N1' && id === 'teams') return 'Las normales no necesitan aviso: solo se registran.';
  return FLOW.wrongSlot[slot];
}

export class FlowModel {
  constructor() { this.reset(); }
  reset() { this.slots = Object.fromEntries(SLOTS.map(s => [s, null])); }
  snapshot() { return { ...this.slots }; }
  /** intenta colocar un bloque. Devuelve { ok, reason }; si ok, el bloque queda fijo */
  place(slot, id) {
    if (!(slot in this.slots) || this.slots[slot]) return { ok: false, reason: '', taken: true };
    if (ANSWER[slot] !== id) return { ok: false, reason: whyNot(slot, id) };
    this.slots[slot] = id;
    return { ok: true };
  }
  filled() { return SLOTS.filter(s => this.slots[s]).length; }
  complete() { return SLOTS.every(s => this.slots[s]); }
  /** primer hueco vacio en el orden del flujo (para las pistas) */
  nextEmpty() { return SLOTS.find(s => !this.slots[s]) || null; }
  /** recorrido de una solicitud de prueba (solo se anima con el flujo completo) */
  trace(urgent) {
    const out = ['trigger', 'get', 'cond'].map(node => ({ node, ok: true }));
    out.push({ node: urgent ? 'yes' : 'no', ok: true });
    if (urgent) out.push({ node: 'Y1', ok: true, effect: 'list' }, { node: 'Y2', ok: true, effect: 'team' });
    else out.push({ node: 'N1', ok: true, effect: 'list' });
    out.push({ node: 'end', ok: true });
    return out;
  }
}
