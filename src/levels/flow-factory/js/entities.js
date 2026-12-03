/* ============================================================================
   PIEZAS DE JUEGO compartidas por todos los desafios:
     Belt  banda transportadora (camino por el que viajan los paquetes)
     Item  objeto que el jugador recoge, lleva y coloca (modulo, chip, paquete)
     Slot  zocalo donde encaja un Item
   ========================================================================== */

import { PAL } from './config.js';
import { R, rgba } from './art/pix.js';
import * as P from './art/props.js';

export class Belt {
  /** points: vertices en mundo, tramos horizontales o verticales */
  constructor(points, on = false) {
    this.pts = points; this.on = on; this.segs = []; this.length = 0; this.scroll = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1], len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      this.segs.push({ a, b, len, d0: this.length, dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) });
      this.length += len;
    }
  }
  posAt(d) {
    d = Math.max(0, Math.min(this.length, d));
    for (const s of this.segs) if (d <= s.d0 + s.len) return { x: s.a.x + s.dx * (d - s.d0), y: s.a.y + s.dy * (d - s.d0) };
    const l = this.pts[this.pts.length - 1]; return { x: l.x, y: l.y };
  }
  update(dt, speed) { if (this.on) this.scroll = (this.scroll + speed * dt) % 12; }
  draw(c) {
    const W = 26, lit = this.on;
    for (const s of this.segs) {
      const x0 = Math.min(s.a.x, s.b.x), y0 = Math.min(s.a.y, s.b.y);
      if (s.dx) {
        R(c, x0 - W / 2, y0 - W / 2, s.len + W, W, '#243654');
        R(c, x0 - W / 2, y0 - W / 2, s.len + W, 2, '#6F92C4'); R(c, x0 - W / 2, y0 + W / 2 - 2, s.len + W, 2, '#33497A');
      } else {
        R(c, x0 - W / 2, y0 - W / 2, W, s.len + W, '#243654');
        R(c, x0 - W / 2, y0 - W / 2, 2, s.len + W, '#6F92C4'); R(c, x0 + W / 2 - 2, y0 - W / 2, 2, s.len + W, '#33497A');
      }
    }
    // listones que avanzan con la banda
    c.fillStyle = lit ? '#7096C8' : '#3A4F74';
    for (const s of this.segs) {
      for (let d = this.scroll; d < s.len; d += 12) {
        const x = s.a.x + s.dx * d, y = s.a.y + s.dy * d;
        if (s.dx) c.fillRect(Math.round(x) - 1, s.a.y - 10, 2, 20); else c.fillRect(s.a.x - 10, Math.round(y) - 1, 20, 2);
      }
    }
    if (lit) {                                         // flechas de sentido
      c.fillStyle = rgba(PAL.cyan, 0.55);
      for (const s of this.segs) for (let d = 20 + this.scroll * 4 % 48; d < s.len - 6; d += 48) {
        const x = Math.round(s.a.x + s.dx * d), y = Math.round(s.a.y + s.dy * d);
        for (let i = 0; i < 4; i++) {
          if (s.dx) c.fillRect(x - s.dx * i, y - i, 1, i * 2 + 1); else c.fillRect(x - i, y - s.dy * i, i * 2 + 1, 1);
        }
      }
    }
  }
}

let nextId = 1;
export class Item {
  /** kind: 'crate' | 'chip' | 'packet' · data: lo que necesite el desafio (icono, color, tipo...) */
  constructor(kind, x, y, data = {}) {
    this.uid = nextId++; this.kind = kind; this.x = x; this.y = y; this.data = data;
    this.home = { x, y }; this.held = false; this.slot = null; this.hidden = false; this.locked = false;
  }
  get name() { return this.data.name || ''; }
  goHome() { if (this.slot) { this.slot.item = null; this.slot = null; } this.held = false; this.x = this.home.x; this.y = this.home.y; }
  draw(c, x, y, t, glow) {
    const d = this.data;
    if (this.kind === 'crate') P.crate(c, x, y, { icon: d.icon, color: d.color, glow, t });
    else if (this.kind === 'chip') P.chip(c, x, y, { color: d.color, code: d.code, glow, t });
    else P.packet(c, x, y, d.type, t, d.heat || 0);
  }
}

export class Slot {
  constructor(x, y, o = {}) {
    this.x = x; this.y = y; this.item = null; this.bad = 0;
    this.label = o.label || ''; this.name = o.name || o.label || 'zocalo'; this.color = o.color || PAL.cyan;
    this.w = o.w || 40; this.h = o.h || 24; this.key = o.key; this.hideWhenFilled = !!o.hideWhenFilled;
  }
  put(item) { this.item = item; item.slot = this; item.held = false; item.x = this.x; item.y = this.y; }
  clear() { const it = this.item; if (it) { it.slot = null; this.item = null; } return it; }
  draw(c, t, active) {
    P.socket(c, this.x, this.y, { w: this.w, h: this.h, color: this.color, filled: !!this.item, active, label: this.label, t, bad: this.bad > 0 });
  }
}

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
