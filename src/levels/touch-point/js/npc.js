/* ============================================================================
   PERSONAJES NO JUGABLES
   - 'png': los dos personajes nuevos (Valeria y Diego), dibujados desde las
     imagenes de assets/characters/. Solo tienen vista de frente, asi que la
     animacion es por partes: respiracion, parpadeo, boca al hablar, pasos
     (piernas alternas) y levantarse de la silla.
   - 'base': los personajes del juego base (con sus 8 direcciones y animaciones
     idle, desk, interact, celebrate y wave) como asistentes y trabajadores.
   Sentarse: se dibuja la parte de arriba del personaje sobre el asiento y la
   silla o la mesa tapan el resto.
   ========================================================================== */

import { CFG, ANIMS, byId } from './base.js';
import { R } from './art/pix.js';
import { chairFront, chairBack, chairSide, bubble } from './art/office.js';
import { andaPortrait } from './art/anda.js';

/* medidas de las imagenes PNG (1 px de imagen = 1 px del mundo) */
export const PNG_META = {
  valeria: { file: 'characters/valeria.png', w: 34, h: 118, cx: 17, hip: 64, leg: 86, eyes: [[11, 14, 4, 3], [19, 14, 4, 3]], lids: [[12, 16, 3], [19, 16, 3]], mouth: [16, 19, 3], skin: '#F8B57C' },
  diego: { file: 'characters/diego.png', w: 39, h: 118, cx: 19, hip: 64, leg: 86, eyes: [[14, 12, 4, 3], [21, 12, 4, 3]], lids: [[15, 14, 3], [22, 14, 3]], mouth: [18, 17, 4], skin: '#FDBB7E' }
};
const BASE_HIP = 73;                // fila de la cadera en los sprites del juego base (96x128, pies en 125)

/** carga las imagenes; si alguna falla, ese personaje se dibuja con uno del juego base */
export function loadCastImages(base) {
  const out = {};
  return Promise.all(Object.entries(PNG_META).map(([k, m]) => new Promise(res => {
    const img = new Image();
    img.onload = () => { out[k] = img; res(); };
    img.onerror = () => { out[k] = null; res(); };
    img.src = base + m.file;
  }))).then(() => out);
}

/** parpadeo y boca de un personaje PNG dibujado en (ox, oy) con escala s */
function pngFace(c, m, ox, oy, s, t, talking, phase) {
  const blink = ((t + phase) % 3.9) > 3.76;
  if (blink) {
    for (const [x, y, w, h] of m.eyes) R(c, ox + x * s, oy + y * s, w * s, h * s, m.skin);
    for (const [x, y, w] of m.lids) R(c, ox + x * s, oy + y * s, w * s, s, '#3A2418');
  }
  if (talking) {
    const [x, y, w] = m.mouth, open = Math.floor((t + phase) * 9) % 3;
    if (open) R(c, ox + x * s, oy + y * s, w * s, (open === 2 ? 2 : 1) * s, '#6A2C2C');
  }
}

export class Npc {
  /**
   * o: { kind: 'png'|'base', key, name, x, y (pies), dir, seat: { type: 'front'|'back'|'side', face, cx, cy } }
   */
  constructor(o) {
    Object.assign(this, {
      kind: 'base', key: 'iris', name: '', x: 0, y: 0, dir: 0, anim: 'idle', seat: null, standing: 1,
      talking: false, emote: null, target: null, speed: 74, moving: false, walkT: 0, phase: Math.random() * 4,
      img: null, solid: true, sortBias: 0, visible: true
    }, o);
    this.t = this.phase;
    if (this.seat) this.standing = 0;
  }
  get seated() { return !!this.seat && this.standing < 1; }
  /** ordenacion en profundidad */
  get sortY() { return (this.seat && this.standing < 1 ? this.seat.cy : this.y) + this.sortBias; }
  /** altura de la cabeza (para bocadillos) */
  headY() { return this.seated ? this.seat.cy - 18 - (this.kind === 'png' ? 64 : BASE_HIP - 9) : this.y - 122; }
  walkTo(x, y, speed) { this.target = { x, y }; if (speed) this.speed = speed; }
  arrived() { return !this.target; }
  standUp() { if (this.seat) { this.standFrom = 0; this.standingUp = true; } }

  update(dt) {
    this.t += dt;
    if (this.standingUp) { this.standing = Math.min(1, this.standing + dt / 0.35); if (this.standing >= 1) this.standingUp = false; }
    if (this.emote && this.emote.until && this.t > this.emote.until) this.emote = null;
    this.moving = false;
    if (this.target) {
      const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy);
      if (d < 1.5) { this.x = this.target.x; this.y = this.target.y; this.target = null; }
      else {
        const v = Math.min(d, this.speed * dt);
        this.x += dx / d * v; this.y += dy / d * v; this.moving = true; this.walkT += dt;
        if (this.kind === 'base') this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 6) : dy > 0 ? 0 : 4;
      }
    }
  }
  say(icon, ms, col, bg) { this.emote = { icon, col, bg, until: ms ? this.t + ms / 1000 : 0 }; }

  draw(c, game) {
    if (!this.visible) return;
    if (this.kind === 'png' && this.img) this.drawPng(c, game);
    else this.drawBase(c, game);
    // se levanto pero la silla sigue ahi (queda delante de la persona)
    if (this.seat && this.standing >= 1 && this.seat.type === 'front') chairFront(c, this.seat.cx, this.seat.cy);
  }
  drawBase(c, game) {
    const key = this.kind === 'png' ? (this.key === 'diego' ? 'atlas' : 'lyra') : this.key;
    let anim = this.moving ? 'walk' : this.anim;
    if (!ANIMS[anim]) anim = 'idle';
    const fps = anim === 'desk' ? 6 : 8;
    const frame = Math.floor(this.t * fps) % ANIMS[anim].frames;
    const spr = game.chars.getFor(byId(key).id, this.dir, anim, frame);
    const s = this.seat;
    if (this.seated) {
      const top = s.cy - 16 - BASE_HIP;
      this.chairBehind(c);
      c.save(); c.beginPath(); c.rect(this.x - 60, top - 10, 120, BASE_HIP + 14 + 10); c.clip();
      c.drawImage(spr, Math.round(this.x - CFG.SPR_W / 2), Math.round(top));
      c.restore();
      this.chairFrontPart(c);
      return;
    }
    game.renderer.shadow(c, Math.round(this.x), Math.round(this.y), 13, 0.26);
    c.drawImage(spr, Math.round(this.x - CFG.SPR_W / 2), Math.round(this.y - CFG.FOOT));
  }
  drawPng(c, game) {
    const m = PNG_META[this.key], img = this.img, t = this.t;
    const x0 = Math.round(this.x - m.cx);
    const breathe = Math.floor((t + this.phase) / 1.3) % 2;                    // el torso sube y baja 1 px
    if (this.seated || (this.seat && this.standing < 1)) {
      const s = this.seat, k = this.standing;
      const seatTop = s.cy - 16, top = Math.round(seatTop - m.hip - k * 22);
      this.chairBehind(c);
      c.save(); c.beginPath(); c.rect(x0 - 4, top - 4, m.w + 8, m.hip + 12 + k * 18 + 4); c.clip();
      c.drawImage(img, 0, 0, m.w, m.hip, x0, top + breathe, m.w, m.hip);
      c.drawImage(img, 0, m.hip, m.w, m.h - m.hip, x0, top + m.hip, m.w, m.h - m.hip);
      pngFace(c, m, x0, top + breathe, 1, t, this.talking, this.phase);
      c.restore();
      this.chairFrontPart(c);
      return;
    }
    const y0 = Math.round(this.y - m.h);
    game.renderer.shadow(c, Math.round(this.x), Math.round(this.y), 13, 0.26);
    if (this.moving) {
      // pasos: el cuerpo rebota y las piernas se alternan
      const st = Math.floor(this.walkT * 7) % 4, bob = st % 2, lift = st === 0 ? 3 : st === 2 ? -3 : 0;
      const half = Math.floor(m.w / 2);
      c.drawImage(img, 0, 0, m.w, m.leg, x0, y0 - bob, m.w, m.leg);
      c.drawImage(img, 0, m.leg, half, m.h - m.leg, x0, y0 + m.leg - Math.max(0, lift), half, m.h - m.leg);
      c.drawImage(img, half, m.leg, m.w - half, m.h - m.leg, x0 + half, y0 + m.leg - Math.max(0, -lift), m.w - half, m.h - m.leg);
      pngFace(c, m, x0, y0 - bob, 1, t, this.talking, this.phase);
      return;
    }
    // de pie: respiracion (solo el torso) y, al hablar, un leve asentir de cabeza
    const nod = this.talking && Math.floor((t + this.phase) * 3) % 4 === 0 ? 1 : 0;
    c.drawImage(img, 0, m.hip, m.w, m.h - m.hip, x0, y0 + m.hip, m.w, m.h - m.hip);
    c.drawImage(img, 0, 30, m.w, m.hip - 30, x0, y0 + 30 + breathe, m.w, m.hip - 30);
    c.drawImage(img, 0, 0, m.w, 30, x0, y0 + breathe + nod, m.w, 30);
    pngFace(c, m, x0, y0 + breathe + nod, 1, t, this.talking, this.phase);
  }
  chairBehind(c) {
    const s = this.seat; if (!s) return;
    if (s.type === 'front') chairFront(c, s.cx, s.cy, 'back');
    else if (s.type === 'side') chairSide(c, s.cx, s.cy, s.face, 'back');
  }
  chairFrontPart(c) {
    const s = this.seat; if (!s) return;
    if (s.type === 'front') chairFront(c, s.cx, s.cy, 'seat');
    else if (s.type === 'side') chairSide(c, s.cx, s.cy, s.face, 'front');
    else if (s.type === 'back') chairBack(c, s.cx, s.cy);
  }
  /** bocadillo sobre la cabeza y marca de quien habla */
  drawOver(c, t, speaking) {
    if (!this.visible) return;
    const hy = this.headY();
    if (this.emote) bubble(c, this.x, hy - 4, this.emote.icon, this.emote.col || '#FFFFFF', this.emote.bg || '#16263C', Math.abs(Math.sin(t * 4)) * 2);
    else if (speaking) {
      const y = Math.round(hy - 8 + Math.sin(t * 6) * 1.5);
      for (let i = 0; i < 5; i++) R(c, this.x - 4 + i, y + i, 9 - i * 2, 1, '#FF8A24');
    }
  }
}

/* ------------------------------------------------------------ retratos */
/** pinta el retrato del que habla en un lienzo cuadrado de `size` px */
export function drawPortrait(c, size, who, t, talking, game) {
  const g = c.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#2B6CB0'); g.addColorStop(1, '#153E73');
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  for (let i = 1; i < size; i += 4) R(c, 0, i, size, 1, 'rgba(255,255,255,.05)');
  if (who === 'anda') { andaPortrait(c, size, size, t, talking); return; }
  const npc = game && game.cast && game.cast[who];
  const png = (who === 'valeria' || who === 'diego') && game && game.images && game.images[who];
  const sc = Math.floor(size / 26);
  if (png) {
    const m = PNG_META[who], sx = m.cx - 13;
    c.drawImage(png, sx, 2, 26, 26, 0, 4, 26 * sc, 26 * sc);
    pngFace(c, m, -sx * sc, 4 - 2 * sc, sc, t, talking, npc ? npc.phase : 0);
    return;
  }
  const key = npc ? (npc.kind === 'png' ? (who === 'diego' ? 'atlas' : 'lyra') : npc.key) : who;
  if (!game || !byId(key)) return;
  const spr = game.chars.getFor(byId(key).id, 0, 'idle', 0);
  c.drawImage(spr, 35, 6, 26, 26, 0, 4, 26 * sc, 26 * sc);
}
