/* Escena interior: carga la imagen base, recorta puertas y plantas, y resuelve
   zonas, puertas automaticas, el acceso al desafio y la salida al exterior. */

import { GROUND } from '../../characters/index.js';
import { makeCanvas } from '../../graphics/canvas.js';
import { drawText, textW } from '../../graphics/pixelFont.js';
import { clamp } from '../../utils/math.js';
import { S, PT, IW, IH, WX, WY, R, FLOORS, SOLIDS, PLANTS, DCROP, DOORS, ENTRY } from './interiorMap.js';

export class InteriorScene {
  constructor() {
    this.W = IW * S; this.H = (IH + PT) * S;
    this.ready = false;
    this.floors = FLOORS.map(f => Object.assign(R(f.slice(1)), { name: f[0] }));
    this.solids = SOLIDS.map(R);
    this.doors = DOORS.map(d => Object.assign({}, d, {
      open: 0, target: 0, hold: 0, away: 0,
      zoneW: R(d.zone), blockW: d.block ? R(d.block) : null,
      baseY: d.kind === 'front2' ? WY(d.at[1] + DCROP[3]) : 0
    }));
    this.plants = [];
    this.active = null; this.seq = null; this.challenge = false;
    this.particles = []; this.t = 0;
    this.entry = { x: WX(ENTRY[0]), y: WY(ENTRY[1]) };
  }
  door(id) { return this.doors.find(d => d.id === id); }
  get locked() { return !!this.seq || this.challenge; }

  /* ------------------------------------------------------ carga */
  load(url) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => { try { this.build(img); res(); } catch (e) { rej(e); } };
      img.onerror = () => rej(new Error('No se pudo decodificar el escenario interior'));
      img.src = url;
    });
  }
  build(img) {
    const src = makeCanvas(IW, IH); src.x.drawImage(img, 0, 0);
    this.src = src.c;
    const base = makeCanvas(IW, IH + PT), b = base.x;
    this.base = base.c;
    b.fillStyle = '#050912'; b.fillRect(0, 0, IW, PT);
    b.drawImage(src.c, 0, PT);
    const cp = (sx, sy, w, h, dx, dy) => b.drawImage(src.c, sx, sy, w, h, dx, dy + PT, w, h);
    const fill = (c, x, y, w, h) => { b.fillStyle = c; b.fillRect(x, y + PT, w, h); };
    const sill = (x, y, w, h) => {                     // umbral metalico de una puerta
      fill('#2A3246', x, y, w, h); fill('#8E97AD', x + 1, y + 1, w - 2, h - 2);
      fill('#C9D2E0', x + 1, y + 1, w - 2, 1); fill('#5B657E', x + 1, y + h - 2, w - 2, 1);
      for (let i = x + 4; i < x + w - 3; i += 4) fill('rgba(40,50,74,0.35)', i, y + 2, 1, h - 4);
    };
    /* --- puerta de la tienda: lo que se ve tras las hojas y umbral hacia el comedor --- */
    cp(1153, 157, 79, 60, 1153, 225);
    fill('rgba(20,6,30,0.20)', 1153, 225, 79, 60);
    cp(1075, 292, 86, 18, 1163, 292);                 // la lampara del comedor quedaba justo debajo:
    cp(1163, 292, 90, 18, 1255, 292);                 // se desplaza 92 px a la derecha, intacta
    sill(1157, 291, 72, 19);
    /* --- puerta de la linea de servicio: piso bajo la hoja --- */
    cp(1376, 400, 40, 80, 1376, 490);
    cp(1370, 497, 6, 20, 1370, 521);
    /* --- puertas grises (baños y oficinas): interior oscuro tras la hoja --- */
    for (const d of DOORS) if (d.kind === 'gray') {
      const [x0, y0, x1, y1] = d.leaf, g = b.createLinearGradient(0, y0 + PT, 0, y1 + PT);
      g.addColorStop(0, '#080B14'); g.addColorStop(1, '#1D2334');
      b.fillStyle = g; b.fillRect(x0, y0 + PT, x1 - x0, y1 - y0);
    }
    /* --- puerta 01: interior luminoso --- */
    {
      const g = b.createLinearGradient(0, 745 + PT, 0, 816 + PT);
      g.addColorStop(0, '#06101F'); g.addColorStop(1, '#0B2A44');
      b.fillStyle = g; b.fillRect(28, 745 + PT, 72, 71);
      for (let i = 0; i < 6; i++) fill('rgba(78,201,240,' + (0.10 + i * 0.05) + ')', 31 + i * 5, 750, 2, 64), fill('rgba(78,201,240,' + (0.10 + i * 0.05) + ')', 95 - i * 5, 750, 2, 64);
      fill('rgba(143,228,255,0.55)', 61, 748, 6, 68);
    }
    /* --- acceso a oficinas: hueco en el muro sur (el dibujo original no tiene abertura) --- */
    cp(323, 610, 54, 30, 323, 648);
    fill('rgba(8,14,34,0.30)', 323, 648, 2, 30); fill('rgba(8,14,34,0.30)', 375, 648, 2, 30);
    sill(323, 672, 54, 7);
    /* --- acceso al comedor: hueco en el muro sur --- */
    cp(1272, 787, 76, 32, 1272, 819);
    fill('rgba(8,14,34,0.30)', 1272, 819, 2, 32); fill('rgba(8,14,34,0.30)', 1346, 819, 2, 32);
    sill(1272, 845, 76, 7);
    /* --- accesos a los baños en el muro del pasillo --- */
    for (const d of DOORS) if (d.kind === 'wall') {
      fill('#0E1220', 913, d.y0, 22, 40);
      fill('#232A40', 915, d.y0 + 2, 18, 36);
      fill('#0E1220', 934, d.y0 + 5, 5, 30);           // placa de color hacia el pasillo
      fill(d.color, 935, d.y0 + 7, 3, 26);
      fill('rgba(255,255,255,0.55)', 935, d.y0 + 7, 1, 26);
    }
    /* --- plantas: recorte con transparencia para poder pasar por detras --- */
    for (const [crop, foot] of PLANTS) {
      this.plants.push({ spr: this.keyed(src.x, crop), x: crop[0], y: crop[1], baseY: WY(foot[3]) });
      this.solids.push(R(foot));
    }
    this.ready = true;
  }
  /* separa un objeto del piso: el fondo se propaga desde el borde del recorte */
  keyed(sx, [x, y, w, h]) {
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const tx = t.getContext('2d', { willReadFrequently: true });
    tx.drawImage(sx.canvas, x, y, w, h, 0, 0, w, h);
    const id = tx.getImageData(0, 0, w, h), d = id.data, bg = new Uint8Array(w * h), st = [];
    const push = i => { if (!bg[i]) { bg[i] = 1; st.push(i); } };
    for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
    for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
    while (st.length) {
      const i = st.pop(), px = i % w, py = (i / w) | 0, a = i * 4;
      const nb = [px > 0 ? i - 1 : -1, px < w - 1 ? i + 1 : -1, py > 0 ? i - w : -1, py < h - 1 ? i + w : -1];
      for (const j of nb) {
        if (j < 0 || bg[j]) continue;
        const q = j * 4;
        const df = Math.abs(d[a] - d[q]) + Math.abs(d[a + 1] - d[q + 1]) + Math.abs(d[a + 2] - d[q + 2]);
        if (df < 32 && d[q] + d[q + 1] + d[q + 2] > 150) push(j);
      }
    }
    for (let i = 0; i < w * h; i++) if (bg[i]) d[i * 4 + 3] = 0;
    const m = makeCanvas(w, h); m.x.putImageData(id, 0, 0);
    return m.c;
  }

  /* ------------------------------------------------ colisiones */
  inFloor(x, y) {
    const f = this.floors;
    for (let i = 0; i < f.length; i++) if (x >= f[i].x0 && x <= f[i].x1 && y >= f[i].y0 && y <= f[i].y1) return f[i];
    return null;
  }
  zoneAt(x, y) { const f = this.inFloor(x, y); return f ? f.name : '—'; }
  /* caja de los pies: 16 x 6 px */
  free(x, y) {
    const x0 = x - 8, x1 = x + 8, y0 = y - 4, y1 = y + 2;
    if (!this.inFloor(x0, y0) || !this.inFloor(x1, y0) || !this.inFloor(x0, y1) || !this.inFloor(x1, y1)) return false;
    const s = this.solids;
    for (let i = 0; i < s.length; i++) if (x0 < s[i].x1 && x1 > s[i].x0 && y0 < s[i].y1 && y1 > s[i].y0) return false;
    for (const d of this.doors) {
      const k = d.blockW;
      if (k && d.open < 0.92 && x0 < k.x1 && x1 > k.x0 && y0 < k.y1 && y1 > k.y0) return false;
    }
    return true;
  }
  inZone(d, p, pad) { const z = d.zoneW; pad = pad || 0; return p.x >= z.x0 - pad && p.x <= z.x1 + pad && p.y >= z.y0 - pad && p.y <= z.y1 + pad; }
  spawnParticles(x, y, n, color, spread, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spread * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 14, t: 0, life: life * (0.6 + Math.random() * 0.4), c: '#DDE6F6' });
    }
  }
  arrive(p) { p.x = this.entry.x; p.y = this.entry.y; p.dir = 4; p.vx = p.vy = p.z = p.vz = 0; p.actionLock = false; p.state = 'IDLE'; }

  /* --------------------------------------------------- logica */
  update(dt, game) {
    this.t += dt;
    const p = game.player;
    if (this.seq) { this.seq.t -= dt; if (this.seq.t <= 0) { const fn = this.seq.fn; this.seq = null; fn(); } }
    for (const d of this.doors) {
      if (d.hold > 0) d.hold -= dt;
      else if (d.auto && d.target === 1) {              // se cierra sola al alejarse
        const k = d.blockW, inside = p.x + 8 > k.x0 && p.x - 8 < k.x1 && p.y + 2 > k.y0 && p.y - 4 < k.y1;
        if (this.inZone(d, p, 8) || inside) d.away = 0;
        else { d.away += dt; if (d.away > 0.9) d.target = 0; }
      } else if (!d.auto && d.target === 1 && d.kind === 'gray' && !d.warp) d.target = 0;
      d.open = clamp(d.open + clamp(d.target - d.open, -dt / 0.42, dt / 0.42), 0, 1);
    }
    for (const q of this.particles) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; }
    this.particles = this.particles.filter(q => q.t < q.life);
    // puerta o zona con la que se puede interactuar
    this.active = null;
    if (!this.locked) for (const d of this.doors) if (this.inZone(d, p)) { this.active = d; break; }
    game.ui.hint(this.active ? (this.active.prompt || 'Presiona <kbd>E</kbd> para interactuar') : '');
  }
  interact(game) {
    if (this.locked) return;
    const d = this.active, p = game.player;
    if (!d) { game.ui.toast('Acércate a una puerta para interactuar'); return; }
    const z = d.zoneW, tx = WX(d.tip[0]), ty = d.kind === 'exit' ? z.y1 + 40 : WY(d.tip[1]) + 40;
    const dx = tx - p.x, dy = ty - p.y;
    if (d.kind === 'wall') p.dir = 6;
    else if (d.kind === 'lane') p.dir = p.x < WX(1374) ? 2 : (p.y < WY(530) ? 0 : 4);
    else p.dir = Math.abs(dx) > Math.abs(dy) * 1.6 ? (dx > 0 ? 2 : 6) : (dy > 0 ? 0 : 4);
    p.vx = p.vy = 0;
    p.startAction('interact');
    if (d.kind === 'exit') { this.seq = { t: 0.25, fn: () => game.exitInterior() }; return; }
    d.target = 1; d.away = 0;
    if (d.kind === 'd01') {
      d.hold = 1e9;
      this.seq = { t: 0.75, fn: () => { this.challenge = true; game.ui.openChallenge(); } };
    } else if (d.warp) {
      d.hold = 1e9;
      this.seq = { t: 0.6, fn: () => {
        game.fade(true);
        this.seq = { t: 0.46, fn: () => {
          const o = this.door(d.warp.via);
          p.x = WX(d.warp.to[0]); p.y = WY(d.warp.to[1]); p.dir = d.warp.dir; p.vx = p.vy = 0;
          d.open = 0; d.target = 0; d.hold = 0;
          o.open = 1; o.target = 0; o.hold = 0.55;     // la puerta del otro lado se cierra tras el jugador
          game.centerCamera(); game.fade(false);
          this.seq = { t: 0.25, fn: () => {} };
        } };
      } };
    } else if (d.msg) {
      d.hold = 2.0;
      this.seq = { t: 0.5, fn: () => game.ui.toast(d.msg) };
    } else d.hold = 0.6;
  }
  closeChallenge() { this.challenge = false; const d = this.door('d01'); d.target = 0; d.hold = 0; }

  /* --------------------------------------------------- dibujo */
  draw(ctx, cam, game) {
    const r = game.renderer, vw = r.vw, vh = r.vh, ox = cam.ox, oy = cam.oy, P = game.player, src = this.src;
    ctx.fillStyle = '#050912'; ctx.fillRect(0, 0, vw, vh);
    /* base: solo la parte visible, ampliada x2 sin suavizado */
    const sx = clamp(Math.floor(ox / S), 0, IW - 1), sy = clamp(Math.floor(oy / S), 0, IH + PT - 1);
    const sw = Math.min(IW - sx, Math.ceil(vw / S) + 1), sh = Math.min(IH + PT - sy, Math.ceil(vh / S) + 1);
    ctx.drawImage(this.base, sx, sy, sw, sh, sx * S - ox, sy * S - oy, sw * S, sh * S);
    const blit = (bx, by, w, h, ix, iy) => ctx.drawImage(src, bx, by, w, h, WX(ix) - ox, WY(iy) - oy, w * S, h * S);
    const clip = (x, y, w, h) => { ctx.save(); ctx.beginPath(); ctx.rect(WX(x) - ox, WY(y) - oy, w * S, h * S); ctx.clip(); };
    const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(WX(x) - ox), Math.round(WY(y) - oy), Math.round(w * S), Math.round(h * S)); };
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 4);

    /* ---- marcas en el piso ---- */
    this.exitMark(ctx, ox, oy, pulse);
    for (const d of this.doors) if (d.kind === 'wall') {          // flechas de acceso a los baños
      ctx.globalAlpha = 0.55 + pulse * 0.4;
      for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) {
        const a = Math.abs(i - 3);
        box(d.color, 944 + k * 9 + a + ((this.t * 3 | 0) % 2 ? 0 : -1), d.y0 + 11 + i * 2.6, 3, 2.6);
      }
      ctx.globalAlpha = 1;
    }
    /* ---- puertas a ras de piso / de pared (siempre detras del jugador) ---- */
    for (const d of this.doors) {
      const t = d.open;
      if (d.kind === 'gray') {
        const [x0, y0, x1, y1] = d.leaf, w = x1 - x0, h = y1 - y0;
        clip(x0, y0, w, h); blit(x0, y0, w, h, x0 + Math.round(t * (w - 3)), y0); ctx.restore();
      } else if (d.kind === 'd01') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = t * (0.35 + pulse * 0.25);
        box('#4EC9F0', 28, 745, 72, 71); ctx.restore();
        const sh = Math.round(t * 35);
        clip(28, 745, 72, 71); blit(28, 745, 36, 71, 28 - sh, 745); blit(64, 745, 36, 71, 64 + sh, 745); ctx.restore();
      } else if (d.kind === 'lane') {
        const sh = Math.round(t * 80);
        clip(1370, 490, 48, 80); blit(1376, 490, 40, 80, 1376, 490 - sh); blit(1370, 521, 6, 20, 1370, 521 - sh); ctx.restore();
      } else if (d.kind === 'wall') {
        const sh = Math.round(t * 31);
        clip(915, d.y0 + 2, 18, 36);
        box('#0E1220', 919, d.y0 + 3 - sh, 10, 34); box('#9FB2D6', 920, d.y0 + 4 - sh, 8, 32);
        box('#DCE6F8', 920, d.y0 + 4 - sh, 2, 32); box('#5E7096', 926, d.y0 + 4 - sh, 2, 32);
        box('#0E1220', 920, d.y0 + 19 - sh, 8, 1);
        ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + pulse * 0.3;
        box(d.color, 934, d.y0 + 5, 7, 30); ctx.restore();
      }
    }
    /* ---- lista ordenada por profundidad: puertas de vidrio, plantas y jugador ---- */
    const list = [{ y: P.y, kind: 0 }];
    for (const d of this.doors) if (d.kind === 'front2') list.push({ y: d.baseY, kind: 1, d });
    for (const pl of this.plants) list.push({ y: pl.baseY, kind: 2, pl });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.kind === 0) {
        const sprite = game.chars.get(P.dir, P.anim.name, P.anim.frame);
        r.shadow(ctx, Math.round(P.x - ox), Math.round(P.y - oy), Math.max(3, 13 - P.z * 0.05), Math.max(0.05, 0.34 - P.z * 0.0022));
        ctx.drawImage(sprite, Math.round(P.x - ox - 48), Math.round(P.y - oy - GROUND - P.z));
      } else if (o.kind === 1) {
        const d = o.d, [cx, cy, , ch] = DCROP, ax = d.at[0], ay = d.at[1], sh = Math.round(d.open * 39);
        clip(ax + 8, ay + 9, 79, 60);
        blit(cx + 8, cy + 9, 40, 60, ax + 8 - sh, ay + 9); blit(cx + 48, cy + 9, 39, 60, ax + 48 + sh, ay + 9);
        ctx.restore();
        blit(cx, cy, 8, ch, ax, ay); blit(cx + 87, cy, 7, ch, ax + 87, ay);       // jambas
        blit(cx + 8, cy, 79, 9, ax + 8, ay); blit(cx + 8, cy + 69, 79, 6, ax + 8, ay + 69); // dintel y riel
      } else {
        const pl = o.pl;
        ctx.drawImage(pl.spr, WX(pl.x) - ox, WY(pl.y) - oy, pl.spr.width * S, pl.spr.height * S);
      }
    }
    for (const q of this.particles) {
      ctx.globalAlpha = 1 - q.t / q.life; ctx.fillStyle = q.c;
      ctx.fillRect(Math.round(q.x - ox), Math.round(q.y - oy), 2, 2);
    }
    ctx.globalAlpha = 1;
    /* ---- indicador sobre la puerta activa ---- */
    if (this.active) {
      const a = this.active;
      const bob = Math.sin(this.t * 5) * 2;
      if (a.kind === 'exit') game.drawPrompt(ctx, Math.round(P.x - ox), Math.round(P.y - oy - 134 + bob));   // sobre la cabeza
      else {                                             // sobre la puerta, o sobre el avatar si la tapa
        const over = Math.abs(P.x - WX(a.tip[0])) < 30 && P.y - 130 < WY(a.tip[1]);
        game.drawPrompt(ctx, Math.round(WX(a.tip[0]) - ox), Math.round((over ? P.y - 134 : WY(a.tip[1])) - oy + bob));
      }
    }
    /* ---- viñeta suave: profundidad ---- */
    const g = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.42, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
    g.addColorStop(0, 'rgba(4,8,20,0)'); g.addColorStop(1, 'rgba(4,8,20,0.34)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
  }
  /* zona de salida: franja, flechas y rotulo sobre el piso */
  exitMark(ctx, ox, oy, pulse) {
    const x0 = WX(500) - ox, x1 = WX(660) - ox, y0 = WY(886) - oy, y1 = WY(945) - oy, cx = (x0 + x1) >> 1, col = '#5CF2A0';
    ctx.save();
    ctx.globalAlpha = 0.14 + pulse * 0.10; ctx.fillStyle = col;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x0, y0, x1 - x0, 1); ctx.fillRect(x0, y0, 1, y1 - y0); ctx.fillRect(x1 - 1, y0, 1, y1 - y0);
    for (let i = 0; i < 4; i++) { ctx.fillRect(x0 + i * 3, y0 + 3, 2, 2); ctx.fillRect(x1 - 2 - i * 3, y0 + 3, 2, 2); }
    drawText(ctx, 'SALIDA', cx - (textW('SALIDA', 2) >> 1), y0 + 6, 2, '#EAFFF3');
    const ph = (this.t * 1.6) % 1;
    for (let k = 0; k < 3; k++) {                       // tres flechas que avanzan hacia la salida
      const yy = Math.round(y0 + 25 + k * 9 + ph * 3);
      ctx.globalAlpha = 0.35 + 0.65 * ((k / 3 + ph) % 1);
      for (let i = 0; i <= 7; i++) { ctx.fillRect(cx - 15 + i * 2, yy + i, 3, 3); ctx.fillRect(cx + 12 - i * 2, yy + i, 3, 3); }
    }
    ctx.restore();
  }
}
