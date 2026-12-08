/* ============================================================================
   CINEMATICA DE INTRODUCCION (60 s)
   - Linea de tiempo determinista: todo es funcion de t (se puede saltar a
     cualquier segundo y el fotograma es siempre el mismo).
   - Reutiliza los sprites del personaje elegido y el escenario de entrada.
   - Audio 100 % sintetizado con Web Audio API. Sin voz: la narracion es
     texto en pantalla que se escribe letra a letra.
   ========================================================================== */

import { byId, registry, GROUND } from '../../characters/index.js';
import { makeCanvas } from '../../graphics/canvas.js';
import { textW, F57 } from '../../graphics/pixelFont.js';
import { clamp, lerp } from '../../utils/math.js';
import { ENTRANCE_SIZE, ENTRANCE_LAYOUT } from '../entrance/layout.js';
import { GW, GH, GG } from '../entrance/guard.js';
import { CineAudio } from './CineAudio.js';
import { sat, prog, ease, easeIn, easeOut, hash, TAU, px, bez, text } from './cineUtils.js';
import { OW, OH, FY, HX, DESKS, buildOffice, shards } from './officeSet.js';
import {
  DUR, OBJ_TIMES, CORE_T, CORE_COL, HERO_PULL, HERO_DUR, IMPACT, LAND, LOGO_HIT, TYPE, SYS
} from './timeline.js';
import { EXTENSION, HUD_BACK, VoicePlayer } from './extended.js';

export class Cinematic {
  constructor(game) {
    this.game = game;
    this.audio = new CineAudio();
    this.active = false; this.debugT = null; this.t = 0;
    this.set = null;
    this.fxA = makeCanvas(4, 4); this.fxB = makeCanvas(4, 4);
    this.$ = id => document.getElementById(id);
    const sk = this.$('cineSkip'), so = this.$('cineSound');
    if (sk) sk.onclick = () => this.finish(true);
    if (so) so.onclick = () => this.toggleSound();
    window.addEventListener('keydown', e => { if (this.active && e.key === 'Escape') this.finish(true); });
    // precarga: voces (si existen) y decorados de los actos nuevos, antes de que empiece
    this.voice = new VoicePlayer();
    this.voice.probe();
    setTimeout(() => { try { this.prepareExt(); } catch { /* se reintenta al arrancar */ } }, 600);
  }
  unlockAudio() { this.audio.unlock(); }
  toggleSound() {
    const m = !this.audio.muted;
    this.audio.setMuted(m);
    this.voice.setMuted(m);
    this.$('cineSound').textContent = m ? '♪ Sonido: OFF' : '♪ Sonido: ON';
  }

  /* ----------------------------------------------------------- arranque */
  start() {
    const g = this.game;
    if (!this.set) this.set = buildOffice();
    this.id = g.chars.charId;
    this.others = registry.map(c => c.id).filter(i => i !== this.id).slice(0, 3);
    this.rest = registry.map(c => c.id).filter(i => i !== this.id && this.others.indexOf(i) < 0);
    this.prepareExt();
    this.buildCues();
    this.legCol = {};
    this.objs = this.makeObjects();
    const tum = g.chars.getFor(this.id, 2, 'tumble', 2);
    this.heroShards = shards(tum, 3, 500);
    this.built = makeCanvas(ENTRANCE_SIZE.W, ENTRANCE_SIZE.H); this.builtT = -1; this.blockT = null;
    this.logo = null; this.subKey = ''; this.capKey = '';
    this.hudShown = false;
    this.active = true; this.ending = false;
    this.t = 0; this.lastPerf = performance.now(); this.synced = false;
    this.audio.start(this);
    this.voice.reset();
    // fotogramas que se van a necesitar: se generan poco a poco durante el negro inicial
    this.warm = [];
    for (let f = 0; f < 4; f++) { this.warm.push([this.id, 2, 'desk', f]); this.others.forEach(o => this.warm.push([o, 2, 'desk', f])); }
    for (let f = 0; f < 2; f++) { this.warm.push([this.id, 2, 'alert', f]); this.others.forEach(o => this.warm.push([o, 2, 'alert', f])); }
    for (let f = 0; f < 4; f++) this.warm.push([this.id, 2, 'brace', f]);
    for (let f = 0; f < 8; f++) { this.warm.push([this.id, 2, 'tumble', f]); this.warm.push([this.id, 0, 'tumble', f]); }
    this.warm = this.extWarm().concat(this.warm);          // los de los actos nuevos van primero
    const st = this.$('stage');
    st.classList.add('cine', 'cine-hud');
    this.$('cineUI').classList.add('show');
    this.$('cineSound').textContent = this.audio.muted ? '♪ Sonido: OFF' : '♪ Sonido: ON';
    this.setSub('', 0); this.setCap('');
  }
  finish(skipped) {
    if (!this.active || this.ending) return;
    this.audio.stop();
    this.voice.stopAll();
    if (skipped) {                                 // corte limpio: funde a negro y entrega el control
      this.ending = true;
      this.game.fade(true);
      setTimeout(() => this.close(true), 400);
    } else this.close(false);
  }
  close(skipped) {
    this.active = false; this.ending = false;
    const st = this.$('stage');
    st.classList.remove('cine', 'cine-hud');
    this.$('cineUI').classList.remove('show');
    this.setSub('', 0); this.setCap('');
    if (this.game.touch) {
      // La repetición reconstruye el set en start(). Libera los lienzos grandes al salir.
      this.fxA.c.width=1; this.fxB.c.width=1;
      this.built.c.width=1;
      this.set=null; this.built=null; this.blockT=null; this.logo=null;
      this.objs=[]; this.heroShards=[]; this.warm=[];
    }
    this.game.endIntro(!!skipped);
  }
  /* texto de ANDA: n caracteres visibles; el resto ocupa sitio (invisible) para que el panel no baile */
  setSub(line, n, who) {
    const key = line ? line + '|' + n + '|' + (who || '') : '';
    if (key === this.subKey) return;
    this.subKey = key;
    const el = this.$('cineSub');
    // Quien habla: ANDA por defecto, o un miembro del equipo con el rombo de su color.
    const tag = who ? '◆ ' : 'ANDA ▸ ';
    if (el.dataset.who !== tag) el.dataset.who = tag;
    if (who) el.style.setProperty('--who', byId(who).accent);
    else el.style.removeProperty('--who');
    this.$('cineSubA').textContent = line ? line.slice(0, n) : '';
    this.$('cineSubB').textContent = line ? line.slice(n) : '';
    el.classList.toggle('show', !!line);
  }
  setCap(s) { if (s !== this.capKey) { this.capKey = s; const e = this.$('cineCap'); if (s) e.textContent = s; e.classList.toggle('show', !!s); } }

  /* objetos del escritorio que el monitor va a tragarse */
  makeObjects() {
    const P = this.set.P, top = FY - 53, o = [];
    const add = (spr, x, y, i, spin, fromLeft) => {
      const [t0, dur] = OBJ_TIMES[i];
      o.push({ spr, x, y, t0, dur, spin, cx: x + (fromLeft ? 120 : 10) + hash(i) * 30, cy: y - 70 - hash(i * 3) * 50, sh: shards(spr, 2, i * 100), dir: i % 2 ? 1 : -1, float: -1, fromLeft });
      return o[o.length - 1];
    };
    // 0: primer documento flotante · 1: taza · 2-4: mas documentos
    add(P.doc, HX + 22, FY - 118, 0, 5).float = 0;
    add(P.mug, HX + 40, top - 9, 1, -7);
    add(P.doc, HX + 38, FY - 128, 2, 6).float = 1;
    add(P.doc, HX + 4, FY - 124, 3, -5).float = 2;
    add(P.doc, HX - 14, FY - 112, 4, 7).float = 3;
    add(P.keyboard, HX + 15, top - 5, 5, 4);
    add(P.cup, HX + 53, top - 11, 6, -6);
    add(P.stapler, HX + 66, top - 5, 7, 8);
    add(P.stickyA, HX + 49, FY - 95, 8, 9); add(P.stickyB, HX + 90, FY - 96, 9, -9);
    add(P.lamp, HX + 86, top - 24, 10, 5);
    add(P.chair, HX - 30, FY - 50, 11, -4);
    add(P.doc, HX - 220, FY - 70, 12, 9, true); add(P.plant, HX - 150, FY - 26, 13, -6, true);
    add(P.doc, HX - 260, FY - 120, 14, 8, true); add(P.clock, 868, 62, 15, 3); add(P.doc, HX - 190, FY - 150, 16, -8, true);
    return o;
  }

  /* ------------------------------------------------------- bucle/tiempo */
  clock() {
    const now = performance.now(), dt = Math.min(0.25, (now - this.lastPerf) / 1000);
    this.lastPerf = now;
    if (this.debugT !== null) return this.debugT;
    if (this.ending) return this.t;
    const A = this.audio;
    if (A.running) {                               // el reloj maestro es el del audio
      if (!this.synced) { A.sync(this.t); this.synced = true; }
      return Math.max(this.t, A.time());
    }
    this.synced = false;                           // sin audio: reloj de animacion
    return this.t + dt;
  }
  frame() {
    if (!this.active) return;
    const t = this.t = this.clock();
    if (t >= DUR) { this.finish(false); return; }
    if (this.debugT === null && !this.ending) { this.audio.pump(t); this.voiceTick(t); }
    const w0 = performance.now();                    // fotogramas pendientes: ~3 ms por cuadro como maximo
    for (let n = 0; n < 6 && this.warm.length && (n < 2 || performance.now() - w0 < 3); n++) { const w = this.warm.pop(); this.game.chars.getFor(w[0], w[1], w[2], w[3]); }
    if (!this.ending) this.narrate(t);
    const r = this.game.renderer, ctx = r.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    this.draw(ctx, r.vw, r.vh, t);
    ctx.restore();
    if (t > HUD_BACK && !this.hudShown) {             // la interfaz regresa suavemente
      this.hudShown = true;
      this.$('stage').classList.remove('cine-hud');
      this.game.ui.updateHUD();
    }
  }
  narrate(t) {                                     // t global (0-180 s)
    let sub = null, n = 0;
    for (const s of this.subs)                       // la transmision se escribe letra a letra
      if (t >= s.at && t < s.at + s.d) { sub = s; n = clamp(Math.floor((t - s.at) / TYPE), 1, s.line.length); }
    this.setSub(sub ? sub.line : '', n, sub ? sub.who : null);
    let cap = '';
    for (const c of this.caps) if (t >= c.a && t < c.b) cap = c.s;
    this.setCap(cap);
  }

  /* ---------------------------------------------------- funciones de FX */
  shakeAmp(t) {
    const beat = Math.exp(-((t * 2) % 1) * 5);
    let a = 0;
    if (t >= 10 && t < 10.7) a += 3 * (1 - prog(t, 10, 10.7));
    if (t >= 16 && t < 20) a += 1.6 * beat;
    if (t >= 20 && t < IMPACT) a += 0.4 + prog(t, 20, IMPACT) * 3.2 + beat * (1 + prog(t, 24, IMPACT) * 2);
    if (t >= IMPACT && t < 31.8) a += 11 * (1 - prog(t, IMPACT, 31.8));
    if (t >= 38.45 && t < 38.9) a += 4 * (1 - prog(t, 38.45, 38.9));
    for (let i = 0; i < 5; i++) { const c = CORE_T[i] + 0.6; if (t >= c && t < c + 0.25) a += 2 * (1 - prog(t, c, c + 0.25)); }
    if (t >= LAND && t < LAND + 0.6) a += 7 * (1 - prog(t, LAND, LAND + 0.6));
    if (t >= LOGO_HIT && t < LOGO_HIT + 0.45) a += 5 * (1 - prog(t, LOGO_HIT, LOGO_HIT + 0.45));
    return a;
  }
  glitchAmt(t) {
    const beat = Math.exp(-((t * 2) % 1) * 6);
    let g = 0;
    if (t >= 10 && t < 10.8) g = Math.max(g, 1 - prog(t, 10, 10.8) * 0.75);
    for (const [at] of SYS) if (t >= at - 0.12 && t < at + 0.16) g = Math.max(g, 0.7);
    if (t >= 15 && t < 20) g = Math.max(g, 0.08 + beat * 0.3 * prog(t, 15, 19));
    if (t >= 20 && t < 30.6) g = Math.max(g, beat * (0.15 + prog(t, 20, 30) * 0.4));
    if (t >= 38.4 && t < 38.8) g = Math.max(g, 0.6);
    if (t >= LOGO_HIT - 0.06 && t < LOGO_HIT + 0.2) g = Math.max(g, 0.55);
    if (t >= 57.6 && t < 57.85) g = Math.max(g, 0.4);
    return g;
  }
  flashAmt(t) {
    let f = 0;
    if (t >= 30.75 && t < IMPACT) f = Math.max(f, easeIn(prog(t, 30.75, IMPACT)));
    if (t >= IMPACT && t < 31.9) f = Math.max(f, Math.pow(1 - prog(t, IMPACT, 31.9), 2));
    if (t >= 38.45 && t < 39.0) f = Math.max(f, 0.75 * (1 - prog(t, 38.45, 39.0)));
    if (t >= 44.9 && t < 45.25) f = Math.max(f, 0.5 * (1 - Math.abs(prog(t, 44.9, 45.25) * 2 - 1)));
    if (t >= LAND && t < LAND + 0.3) f = Math.max(f, 0.4 * (1 - prog(t, LAND, LAND + 0.3)));
    if (t >= LOGO_HIT && t < LOGO_HIT + 0.4) f = Math.max(f, 0.6 * (1 - prog(t, LOGO_HIT, LOGO_HIT + 0.4)));
    return f;
  }
  postGlitch(ctx, vw, vh, g, t) {
    const A = this.fxA, B = this.fxB;
    if (A.c.width !== vw || A.c.height !== vh) { A.c.width = B.c.width = vw; A.c.height = B.c.height = vh; }
    A.x.globalCompositeOperation = 'copy'; A.x.drawImage(ctx.canvas, 0, 0);
    const d = Math.round(g * 5) + 1, fr = Math.floor(t * 30);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    for (const [col, dx] of [['#ff0000', -d], ['#00ff00', 0], ['#0000ff', d]]) {       // separacion RGB real
      B.x.globalCompositeOperation = 'copy'; B.x.drawImage(A.c, 0, 0);
      B.x.globalCompositeOperation = 'multiply'; B.x.fillStyle = col; B.x.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(B.c, dx, 0);
    }
    ctx.globalCompositeOperation = 'source-over';
    const n = 2 + Math.floor(g * 9);
    for (let i = 0; i < n; i++) {                                                      // franjas desplazadas
      const y = Math.floor(hash(fr * 7 + i) * vh), h = 2 + Math.floor(hash(fr * 3 + i * 5) * 16);
      const dx = Math.round((hash(fr + i * 11) - 0.5) * g * 70);
      ctx.drawImage(A.c, 0, y, vw, h, dx, y, vw, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,' + (0.10 * g).toFixed(3) + ')';
    for (let y = fr % 3; y < vh; y += 3) ctx.fillRect(0, y, vw, 1);
  }

  /* ============================================================ DIBUJO */
  /* La cinematica original, ahora una capa mas. `lt` es el tiempo del logo cuando el
     acto V lo sostiene para la revelacion. */
  drawLegacy(ctx, vw, vh, t, lt) {
    if (lt === undefined) lt = t;
    const ft = t < 54 ? t : lt;                      // sacudidas, glitch y destellos
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    const amp = this.shakeAmp(ft), fr = Math.floor(t * 60);
    const shx = Math.round((hash(fr) * 2 - 1) * amp), shy = Math.round((hash(fr + 31) * 2 - 1) * amp);
    ctx.save();
    ctx.translate(shx, shy);
    if (t < IMPACT) this.sceneOffice(ctx, vw, vh, t);
    else if (t < 33) this.sceneWarp(ctx, vw, vh, t);
    else if (t < 45) this.sceneDigital(ctx, vw, vh, t);
    else this.sceneArrival(ctx, vw, vh, t, lt);
    ctx.restore();
    const g = this.glitchAmt(ft);
    if (g > 0.03) this.postGlitch(ctx, vw, vh, g, ft);
    const f = this.flashAmt(ft);
    if (f > 0.005) { ctx.fillStyle = 'rgba(235,248,255,' + f.toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    if (t < 2.7) {                                           // revelado inicial por bloques
      ctx.fillStyle = '#000';
      const B = 16;
      for (let y = 0; y < vh; y += B) for (let x = 0; x < vw; x += B) {
        const a = 1 - prog(t, 1.0 + hash(x * 0.37 + y * 1.71) * 1.1, 1.5 + hash(x * 0.37 + y * 1.71) * 1.1);
        if (a > 0) { const s = Math.ceil(B * a); ctx.fillRect(x + ((B - s) >> 1), y + ((B - s) >> 1), s, s); }
      }
    }
  }

  /* ------------------------------------------------ personaje sentado */
  legColors(id) {
    if (!this.legCol[id]) {
      const s = this.game.chars.getFor(id, 2, 'idle', 0).getContext('2d');
      const p = s.getImageData(50, 96, 1, 1).data, b = s.getImageData(52, 119, 1, 1).data;
      this.legCol[id] = ['rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')', 'rgb(' + b[0] + ',' + b[1] + ',' + b[2] + ')'];
    }
    return this.legCol[id];
  }
  seated(ctx, id, X, anim, frame, noChair) {
    const P = this.set.P, spr = this.game.chars.getFor(id, 2, anim, frame);
    if (!noChair) ctx.drawImage(P.chair, 0, 0, 9, 36, X - 22, FY - 50, 9, 36);            // respaldo (detras)
    ctx.drawImage(spr, 0, 0, 96, 75, X - 48, FY - 103, 96, 75);                            // de cintura para arriba
    const [pc, bc] = this.legColors(id);
    px(ctx, '#231822', X - 4, FY - 30, 20, 9); px(ctx, pc, X - 3, FY - 29, 18, 7);         // muslo
    px(ctx, '#231822', X + 9, FY - 24, 8, 22); px(ctx, pc, X + 10, FY - 23, 6, 14);        // pantorrilla
    px(ctx, '#231822', X + 8, FY - 9, 13, 9); px(ctx, bc, X + 9, FY - 8, 11, 7);           // bota
    if (!noChair) ctx.drawImage(P.chair, 0, 30, 30, 20, X - 22, FY - 20, 30, 20);         // asiento y base
  }
  deskFront(ctx, X) {
    px(ctx, '#10141F', X + 10, FY - 48, 88, 46); px(ctx, '#4A5674', X + 11, FY - 48, 86, 44);
    px(ctx, '#5E6C8E', X + 11, FY - 48, 86, 2); px(ctx, '#3A4460', X + 16, FY - 40, 76, 30); px(ctx, '#10141F', X + 12, FY - 4, 6, 4); px(ctx, '#10141F', X + 90, FY - 4, 6, 4);
  }
  screen(ctx, m, t, i) {
    const hero = m.hero;
    const gl = t >= 10 ? (hero ? 1 : 0.8) : 0;
    if (t < 10 || (!hero && hash(Math.floor(t * 12) + i) > 0.5)) {
      const fl = 0.86 + hash(Math.floor(t * 14) + i * 9) * 0.14;
      px(ctx, hero ? '#DCE8FF' : '#B8C8EE', m.x, m.y, m.w, m.h);
      for (let k = 0; k < 6; k++) px(ctx, ['#4E7ACC', '#8E9AB8', '#7BE08A', '#8E9AB8', '#E2A64E', '#8E9AB8'][k], m.x + 3, m.y + 3 + k * 3.4, 8 + ((k * 7 + Math.floor(t * (hero ? 3 : 1.2)) * 3 + i * 5) % 22), 2);
      ctx.fillStyle = 'rgba(0,0,20,' + ((1 - fl) * 0.8).toFixed(3) + ')'; ctx.fillRect(m.x, m.y, m.w, m.h);
      if (hero && Math.floor(t * 2) % 2) px(ctx, '#27304A', m.x + 3 + ((Math.floor(t * 9) * 3) % 26), m.y + 20, 2, 2);
    }
    if (gl) {
      const fr = Math.floor(t * 20) + i * 13;
      px(ctx, '#0A1A3C', m.x, m.y, m.w, m.h);
      for (let k = 0; k < 7; k++) px(ctx, ['#4EC9F0', '#E86FB0', '#FFFFFF', '#2B4E8C'][Math.floor(hash(fr + k * 3) * 4)], m.x + hash(fr + k) * (m.w - 10), m.y + hash(fr * 3 + k) * (m.h - 3), 4 + hash(fr * 7 + k) * 18, 1 + hash(fr + k * 9) * 3);
      if (hero) { const pu = 0.5 + 0.5 * Math.sin(t * 9); px(ctx, 'rgba(200,240,255,' + (0.35 + pu * 0.5).toFixed(2) + ')', m.x + 4, m.y + 3, m.w - 8, m.h - 6); }
    }
  }
  /* objeto atraido: reposo -> vuelo curvo -> desintegracion en bloques */
  drawObj(ctx, o, t, Px, Py) {
    const w = o.spr.width, h = o.spr.height;
    let rx = o.x, ry = o.y;
    if (o.float >= 0) { ry += Math.sin(t * 1.6 + o.float * 1.7) * 4; rx += Math.cos(t * 1.1 + o.float) * 2; }
    if (o.fromLeft && t < o.t0 - 0.2) return;
    if (t < o.t0) {
      if (o.float >= 0 && t < 3.4 + o.float * 1.1) return;                  // los pendientes van apareciendo
      const j = prog(t, o.t0 - 1.4, o.t0) * 1.6, f = Math.floor(t * 40);
      ctx.drawImage(o.spr, Math.round(rx + (hash(f + o.t0) - 0.5) * 2 * j), Math.round(ry + (hash(f * 3 + o.t0) - 0.5) * 2 * j));
      if (o.float >= 0 && t > 3.4 && t < 10) px(ctx, '#E2574C', rx + 9, ry - 3 + Math.sin(t * 6 + o.float) * 1, 3, 3);
      return;
    }
    const u = (t - o.t0) / o.dur, cut = 0.6;
    const sx = rx + w / 2, sy = ry + h / 2;
    const at = e => [bez(sx, o.cx, Px, e * 0.72), bez(sy, o.cy, Py, e * 0.72)];
    if (u < cut) {
      const e = (u / cut) * (u / cut), [x, y] = at(e);
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(e * o.spin); ctx.drawImage(o.spr, -w / 2, -h / 2); ctx.restore();
      return;
    }
    const [bx, by] = at(1), cs = Math.cos(o.spin), sn = Math.sin(o.spin), tl = t - (o.t0 + o.dur * cut);
    for (const s of o.sh) {
      const v = (tl - s.dl) / 0.6;
      if (v >= 1) continue;
      const x0 = bx + s.dx * cs - s.dy * sn, y0 = by + s.dx * sn + s.dy * cs;
      if (v <= 0) { px(ctx, s.c, x0, y0, 2, 2); continue; }
      const dx = x0 - Px, dy = y0 - Py, r0 = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx);
      const r = r0 * Math.pow(1 - v, 1.7), a = a0 + v * v * (3 + s.k * 3) * o.dir;     // trayectoria en espiral
      px(ctx, v > 0.45 ? (s.k > 0.5 ? '#BFF2FF' : '#6FD0FF') : s.c, Px + Math.cos(a) * r, Py + Math.sin(a) * r * 0.9, v > 0.7 ? 1 : 2, v > 0.7 ? 1 : 2);
    }
  }
  vortex(ctx, Px, Py, t) {
    const pre = prog(t, 16.5, 20), g = ease(prog(t, 24.6, 29.5)), beat = Math.exp(-((t * 2) % 1) * 4);
    if (pre <= 0) return;
    const R = 10 + pre * 12 + g * 118 + beat * (3 + g * 10);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(Px, Py, 2, Px, Py, R * 1.5);
    gr.addColorStop(0, 'rgba(160,225,255,' + (0.5 + beat * 0.3).toFixed(2) + ')'); gr.addColorStop(0.4, 'rgba(60,130,255,0.22)'); gr.addColorStop(1, 'rgba(40,80,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(Px - R * 1.5, Py - R * 1.5, R * 3, R * 3);
    // anillos expansivos al ritmo
    for (let k = 0; k < 3; k++) {
      const ph = ((t * 2 + k / 3) % 1), rr = ph * R * 1.5, al = (1 - ph) * (0.35 + g * 0.45);
      ctx.fillStyle = 'rgba(140,220,255,' + al.toFixed(3) + ')';
      const n = Math.max(12, Math.floor(rr * 1.3));
      for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(Px + Math.cos(a) * rr), Math.round(Py + Math.sin(a) * rr * 0.86), 2, 2); }
    }
    // brazos en espiral
    const arms = g > 0 ? 4 : 2, N = 30 + Math.floor(g * 60);
    for (let ar = 0; ar < arms; ar++) for (let i = 2; i < N; i++) {
      const q = i / N, a = ar * TAU / arms + q * 5.2 - t * (3 + g * 5), r = R * Math.pow(q, 0.8);
      const s = q < 0.3 ? 3 : 2;
      ctx.fillStyle = q < 0.25 ? '#FFFFFF' : q < 0.6 ? '#7FDCFF' : '#3C78F0';
      ctx.fillRect(Math.round(Px + Math.cos(a) * r), Math.round(Py + Math.sin(a) * r * 0.86), s, s);
    }
    // particulas azules en orbita
    for (let i = 0; i < 40 + g * 60; i++) {
      const a = hash(i) * TAU + t * (1.5 + hash(i * 3) * 3), r = R * (0.5 + hash(i * 7) * 1.1) * (0.8 + 0.2 * Math.sin(t * 3 + i));
      ctx.fillStyle = i % 3 ? '#4EC9F0' : '#C8F4FF';
      ctx.fillRect(Math.round(Px + Math.cos(a) * r), Math.round(Py + Math.sin(a) * r * 0.8), 1 + (i % 2), 1 + (i % 2));
    }
    // lineas de energia quebradas
    if (g > 0.05) {
      const fr = Math.floor(t * 24);
      ctx.fillStyle = '#E8FAFF';
      for (let l = 0; l < 3 + g * 4; l++) {
        let a = hash(fr * 5 + l) * TAU, x = Px, y = Py;
        for (let s = 0; s < 9; s++) {
          a += (hash(fr + l * 7 + s) - 0.5) * 1.2;
          const nx = x + Math.cos(a) * R * 0.16, ny = y + Math.sin(a) * R * 0.14;
          for (let q = 0; q < 4; q++) ctx.fillRect(Math.round(lerp(x, nx, q / 4)), Math.round(lerp(y, ny, q / 4)), 1, 1);
          x = nx; y = ny;
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    if (g > 0) {                                     // ojo del vortice: disco oscuro con borde incandescente
      const r0 = R * 0.16;
      ctx.fillStyle = '#04060E'; ctx.beginPath(); ctx.arc(Px, Py, r0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const n = Math.max(16, Math.floor(r0 * 3));
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, w = 0.5 + 0.5 * Math.sin(a * 3 - t * 9);
        ctx.fillStyle = w > 0.55 ? '#FFFFFF' : '#6FD0FF';
        ctx.fillRect(Math.round(Px + Math.cos(a) * r0), Math.round(Py + Math.sin(a) * r0), 2, 2);
      }
      for (let ar = 0; ar < 3; ar++) for (let i = 1; i < 12; i++) {
        const q = i / 12, a = ar * TAU / 3 + q * 4 + t * 7;
        ctx.fillStyle = q < 0.4 ? '#FFFFFF' : '#3C78F0';
        ctx.fillRect(Math.round(Px + Math.cos(a) * r0 * q * 0.9), Math.round(Py + Math.sin(a) * r0 * q * 0.9), q < 0.4 ? 2 : 1, q < 0.4 ? 2 : 1);
      }
    }
    ctx.restore();
  }

  /* ============================ ESCENAS 1–3 : OFICINA (0 – 31 s) ====== */
  sceneOffice(ctx, vw, vh, t) {
    const S = this.set, G = this.game;
    const Px = HX + 72, Py = FY - 77;                                  // centro del monitor = portal
    // camara: travelling lateral, luego acercamiento rapido en el climax
    const z = 1 + 0.5 * ease(prog(t, 24.4, 26.2)) + 0.5 * easeIn(prog(t, 29.6, IMPACT));
    let cx = lerp(vw / 2 + 20, HX + 40, ease(prog(t, 1.4, 8.4)));
    let cy = 205;
    const zf = ease(prog(t, 24.4, 26.2));
    cx = lerp(cx, Px - 26, zf * 0.9); cy = lerp(cy, Py + 34, zf * 0.8);
    const k2 = easeIn(prog(t, 29.6, IMPACT)); cx = lerp(cx, Px, k2); cy = lerp(cy, Py, k2);
    cx = clamp(cx, vw / 2 / z, OW - vw / 2 / z);
    const left = cx - vw / 2 / z, top = cy - vh / 2 / z;
    ctx.save();
    if (z === 1) ctx.translate(-Math.round(left), -Math.round(top));
    else { ctx.translate(vw / 2, vh / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }
    px(ctx, '#27304A', left - 4, top - 4, vw + 8, 404); px(ctx, '#333B52', left - 4, OH - 2, vw + 8, vh);
    // exterior con parallax (se ve a traves de las ventanas)
    const fx = left * 0.62;
    for (let k = -1; k < 3; k++) ctx.drawImage(S.far, Math.round(fx + k * 720 - 100), 60);
    ctx.drawImage(S.mid, 0, 0);
    // reloj digital
    const colon = Math.floor(t * 2) % 2 ? ':' : ' ';
    let ck = t < 8 ? '08' + colon + '59' : '09' + colon + '00';
    if (t >= 10) ck = '' + Math.floor(hash(Math.floor(t * 9)) * 90 + 10) + ':' + Math.floor(hash(Math.floor(t * 9) + 5) * 90 + 10);
    // pantallas
    S.mons.forEach((m, i) => this.screen(ctx, m, t, i));
    // companeros de trabajo (los otros personajes del registro)
    DESKS.forEach((X, i) => {
      const id = this.others[i]; if (!id) return;
      const al = t >= 10.2 + i * 0.12;
      this.seated(ctx, id, X, al ? 'alert' : 'desk', al ? (Math.floor(t * 2 + i) % 2) : Math.floor(t * 9 + i * 1.7) % 4);
      ctx.drawImage(S.P.keyboard, X + 15, FY - 58);
      this.deskFront(ctx, X);
    });
    /* ---- protagonista ---- */
    const stand = t >= 23.4;
    const chair = this.objs[11];
    if (!stand) {
      const typing = t < 10.2;
      this.seated(ctx, this.id, HX, typing ? 'desk' : 'alert', typing ? Math.floor(t * 9) % 4 : (t < 11 || (t > 15.4 && t < 16.4) ? 1 : 0));
    } else {
      this.drawObj(ctx, chair, t, Px, Py);
      if (t < HERO_PULL) {
        const rise = ease(prog(t, 23.4, 23.9));
        const slip = prog(t, 27.5, HERO_PULL) * 5;
        const spr = G.chars.getFor(this.id, 2, 'brace', Math.floor(t * 10) % 4);
        ctx.drawImage(spr, Math.round(HX - 50 + slip), Math.round(FY - 125 + (1 - rise) * 20));
      }
    }
    // objetos sobre la mesa y pendientes flotantes
    for (let i = 0; i < this.objs.length; i++) if (i !== 11) this.drawObj(ctx, this.objs[i], t, Px, Py);
    if (t < this.objs[15].t0 - 1.4) text(ctx, ck, 873, 67, 2, t >= 10 ? '#4EC9F0' : '#FF6A5A');
    this.deskFront(ctx, HX);
    // notificaciones emergentes
    [4.6, 5.9, 7.1, 8.2, 9.0].forEach((at, i) => {
      if (t < at || t > Math.min(at + 3.2, 10.6)) return;
      const u = t - at, pop = easeOut(sat(u / 0.18)), al = t > 10 ? 1 - prog(t, 10, 10.6) : 1 - prog(u, 2.6, 3.2);
      const x = Px - 22 + (i % 2 ? 16 : -14), y = FY - 100 - u * 9 - pop * 4, w = Math.round(46 * pop);
      ctx.globalAlpha = sat(al);
      px(ctx, '#10141F', x - 1, y - 1, w + 2, 15); px(ctx, '#F4F6FB', x, y, w, 13);
      if (pop > 0.9) { px(ctx, ['#E2574C', '#F2A24E', '#4E7ACC'][i % 3], x + 3, y + 3, 7, 7); px(ctx, '#56628A', x + 13, y + 3, 26, 2); px(ctx, '#9AA6C0', x + 13, y + 8, 18, 2); }
      ctx.globalAlpha = 1;
    });
    /* ---- protagonista arrastrado al portal ---- */
    if (t >= HERO_PULL) {
      const u = (t - HERO_PULL) / HERO_DUR, cut = 0.6;
      const sx = HX + 3, sy = FY - 62, ctlx = HX + 26, ctly = FY - 170;
      const at = e => [bez(sx, ctlx, Px, e * 0.78), bez(sy, ctly, Py, e * 0.78)];
      if (u < cut) {
        const e = (u / cut) * (u / cut), [x, y] = at(e), sc = lerp(1, 0.5, e);
        const spr = G.chars.getFor(this.id, 2, 'tumble', Math.floor(t * 12) % 8);
        ctx.save(); ctx.translate(x, y); ctx.rotate(e * 5.2 + Math.sin(t * 9) * 0.1); ctx.scale(sc, sc); ctx.drawImage(spr, -48, -64); ctx.restore();
      } else {
        const [bx, by] = at(1), tl = t - (HERO_PULL + HERO_DUR * cut), cs = Math.cos(5.2), sn = Math.sin(5.2);
        for (const s of this.heroShards) {
          const v = (tl - s.dl) / 0.55;
          if (v >= 1) continue;
          const x0 = bx + (s.dx * cs - s.dy * sn) * 0.5, y0 = by + (s.dx * sn + s.dy * cs) * 0.5;
          if (v <= 0) { px(ctx, s.c, x0, y0, 2, 2); continue; }
          const dx = x0 - Px, dy = y0 - Py, r = Math.hypot(dx, dy) * Math.pow(1 - v, 1.6), a = Math.atan2(dy, dx) + v * v * (3 + s.k * 4);
          px(ctx, v > 0.4 ? '#D8F6FF' : s.c, Px + Math.cos(a) * r, Py + Math.sin(a) * r * 0.9, 2, 2);
        }
      }
    }
    this.vortex(ctx, Px, Py, t);
    // primer plano (parallax rapido)
    ctx.globalAlpha = 0.94;
    ctx.drawImage(S.fg, Math.round(left - left * 1.7), 0);
    ctx.globalAlpha = 1;
    ctx.restore();

    /* ---- luz azul pulsante de la anomalia ---- */
    if (t >= 10) {
      const beat = Math.exp(-((t * 2) % 1) * 4), k = sat(prog(t, 10, 10.5));
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgb(' + Math.round(lerp(255, 122 + beat * 26, k)) + ',' + Math.round(lerp(255, 158 + beat * 44, k)) + ',255)';
      ctx.fillRect(-20, -20, vw + 40, vh + 40);
      ctx.globalCompositeOperation = 'source-over';
    }
    /* ---- mensajes del sistema ---- */
    if (t >= SYS[0][0] - 0.1 && t < 20.2) {
      const sc = vw > 560 ? 2 : 1, lh = 9 * sc + 3;
      const wmax = textW('> HUMAN OPERATOR REQUIRED_', sc), bx = Math.round((vw - wmax) / 2), by = Math.round(vh * 0.14);
      const al = 1 - prog(t, 19.6, 20.2);
      ctx.globalAlpha = al;
      px(ctx, 'rgba(4,10,26,0.82)', bx - 10, by - 8, wmax + 20, lh * 3 + 14);
      px(ctx, '#4EC9F0', bx - 10, by - 8, wmax + 20, 1); px(ctx, '#4EC9F0', bx - 10, by + lh * 3 + 5, wmax + 20, 1);
      px(ctx, '#4EC9F0', bx - 10, by - 8, 1, 6); px(ctx, '#4EC9F0', bx + wmax + 9, by - 8, 1, 6);
      SYS.forEach(([at, s], i) => {
        if (t < at) return;
        const n = Math.min(s.length, Math.floor((t - at) / 0.035));
        const jit = t - at < 0.16 ? Math.round((hash(Math.floor(t * 60) + i) - 0.5) * 8) : 0;
        const cur = (n < s.length || (i === 2 && Math.floor(t * 3) % 2)) ? '_' : '';
        text(ctx, '> ' + s.slice(0, n) + cur, bx + jit, by + i * lh, sc, i === 2 ? '#FFFFFF' : '#8FE4FF');
      });
      ctx.globalAlpha = 1;
    }
  }

  /* ================= ESCENA 3b : SALTO AL INTERIOR (31 – 33 s) ======== */
  warpField(ctx, cxp, cyp, vw, vh, t, power) {
    const maxR = Math.hypot(vw, vh) * 0.62;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i++) {                         // lineas de energia en perspectiva
      const a = hash(i) * TAU + t * 0.25, sp = 0.5 + hash(i * 3) * 1.4;
      const q = (hash(i * 7) + t * sp) % 1, r = q * q * maxR, len = 4 + q * q * 46 * power;
      ctx.fillStyle = i % 5 === 0 ? '#FFFFFF' : i % 2 ? '#6FD0FF' : '#5A6CF0';
      const ca = Math.cos(a), sa = Math.sin(a), n = Math.max(2, Math.floor(len / 2));
      for (let k = 0; k < n; k++) ctx.fillRect(Math.round(cxp + ca * (r + k * 2)), Math.round(cyp + sa * (r + k * 2)), q > 0.5 ? 2 : 1, q > 0.5 ? 2 : 1);
    }
    for (let i = 0; i < 16; i++) {                          // fragmentos geometricos girando
      const a = hash(i * 13) * TAU, q = (hash(i * 5) + t * (0.35 + hash(i) * 0.4)) % 1, r = q * q * maxR * 0.9, s = 3 + q * 16, rot = t * (2 + hash(i * 3) * 4) * (i % 2 ? 1 : -1);
      const x = cxp + Math.cos(a) * r, y = cyp + Math.sin(a) * r, sides = 3 + (i % 3);
      ctx.fillStyle = ['#4EC9F0', '#E86FB0', '#F2C14E', '#7BE08A'][i % 4];
      for (let e = 0; e < sides; e++) {
        const a0 = rot + e / sides * TAU, a1 = rot + (e + 1) / sides * TAU, n = Math.max(2, Math.floor(s * 0.9));
        for (let k = 0; k < n; k++) ctx.fillRect(Math.round(x + lerp(Math.cos(a0), Math.cos(a1), k / n) * s), Math.round(y + lerp(Math.sin(a0), Math.sin(a1), k / n) * s), 2, 2);
      }
    }
    ctx.restore();
  }
  sceneWarp(ctx, vw, vh, t) {
    px(ctx, '#040612', -20, -20, vw + 40, vh + 40);
    const cxp = vw / 2, cyp = vh / 2, u = prog(t, IMPACT, 33);
    const gr = ctx.createRadialGradient(cxp, cyp, 4, cxp, cyp, vh * 0.8);
    gr.addColorStop(0, 'rgba(120,200,255,' + (0.7 * (1 - u * 0.6)).toFixed(2) + ')'); gr.addColorStop(0.5, 'rgba(50,60,200,0.18)'); gr.addColorStop(1, 'rgba(10,10,60,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, vw, vh);
    // ondas expansivas del impacto
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      const q = prog(t, IMPACT + k * 0.16, IMPACT + 1.1 + k * 0.16); if (q <= 0 || q >= 1) continue;
      const rr = easeOut(q) * Math.hypot(vw, vh) * 0.6, n = Math.floor(rr * 1.6);
      ctx.fillStyle = 'rgba(190,235,255,' + (1 - q).toFixed(3) + ')';
      for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(cxp + Math.cos(a) * rr), Math.round(cyp + Math.sin(a) * rr), 3, 3); }
    }
    ctx.restore();
    this.warpField(ctx, cxp, cyp, vw, vh, t * 2.2, 1.4);
    this.tunnel(ctx, cxp, cyp, vw, vh, t, prog(t, 32.2, 33));
  }

  /* tunel de datos: anillos, trazas de circuito y simbolos en profundidad */
  tunnel(ctx, cxp, cyp, vw, vh, t, alpha, open) {
    if (alpha <= 0) return;
    open = open || 0;
    ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter';
    const N = 15, base = Math.min(vw, vh) * 0.085 * (1 + open * 5), SP = 0.5;
    const proj = zz => base / (zz * 0.92 + 0.035);
    for (let i = 0; i < N; i++) {
      const zz = ((i / N - t * SP) % 1 + 1) % 1, r = proj(zz), rot = zz * 2.6 + t * 0.35, near = 1 - zz;
      if (r > Math.hypot(vw, vh)) continue;
      ctx.fillStyle = 'rgba(' + [Math.round(60 + near * 120), Math.round(120 + near * 110), 255].join(',') + ',' + (0.2 + near * 0.8).toFixed(2) + ')';
      const s = near > 0.75 ? 3 : 2;
      for (let e = 0; e < 8; e++) {
        const a0 = rot + e / 8 * TAU, a1 = rot + (e + 1) / 8 * TAU, n = Math.max(2, Math.floor(r * 0.42));
        for (let k = 0; k < n; k++) {
          if (i % 3 === 0 && (k + e) % 5 === 0) continue;         // huecos: aspecto de panel
          ctx.fillRect(Math.round(cxp + lerp(Math.cos(a0), Math.cos(a1), k / n) * r), Math.round(cyp + lerp(Math.sin(a0), Math.sin(a1), k / n) * r * 0.9), s, s);
        }
      }
    }
    for (let sp = 0; sp < 8; sp++) for (let k = 0; k < 34; k++) {     // trazas de circuito por las paredes
      const zz = ((k / 34 - t * SP) % 1 + 1) % 1, r = proj(zz), a = sp / 8 * TAU + zz * 2.6 + t * 0.35 + TAU / 16;
      if (r > Math.hypot(vw, vh) * 0.7) continue;
      ctx.fillStyle = (k + sp) % 7 === 0 ? '#FFFFFF' : sp % 2 ? '#3C78F0' : '#4EC9F0';
      const s = zz < 0.2 ? 3 : zz < 0.5 ? 2 : 1;
      ctx.fillRect(Math.round(cxp + Math.cos(a) * r), Math.round(cyp + Math.sin(a) * r * 0.9), s, s);
    }
    ctx.globalCompositeOperation = 'source-over';
    const WORDS = ['01', 'AI', '10', '</>', '{ }', 'ANDA', 'IF', '0X1F', '=>', '++', '110', 'RUN'];
    for (let i = 0; i < 16; i++) {                                    // simbolos, ventanas y codigo
      const zz = ((hash(i * 3.3) - t * (0.22 + hash(i) * 0.2)) % 1 + 1) % 1, r = proj(zz) * (0.45 + hash(i * 7) * 0.4);
      const a = hash(i * 11) * TAU + t * 0.2, x = cxp + Math.cos(a) * r, y = cyp + Math.sin(a) * r * 0.9;
      const sc = zz < 0.12 ? 3 : zz < 0.35 ? 2 : 1;
      ctx.globalAlpha = alpha * sat((1 - zz) * 1.4) * (zz < 0.05 ? zz / 0.05 : 1);
      if (i % 4 === 3) {
        const w = 14 * sc, h = 10 * sc;
        px(ctx, '#0A1838', x - w / 2, y - h / 2, w, h); px(ctx, '#4EC9F0', x - w / 2, y - h / 2, w, 2 * sc);
        px(ctx, '#8FE4FF', x - w / 2 + sc, y - h / 2 + 4 * sc, w * 0.6, sc); px(ctx, '#3C78F0', x - w / 2 + sc, y - h / 2 + 6 * sc, w * 0.4, sc);
      } else text(ctx, WORDS[i % WORDS.length], x, y, sc, i % 3 ? '#8FE4FF' : '#E86FB0');
    }
    ctx.restore();
  }

  /* ================= ESCENA 4 : MUNDO DIGITAL (33 – 45 s) ============= */
  core(ctx, x, y, i, t) {
    const tb = CORE_T[i], col = CORE_COL[i], R = 22;
    if (t < tb) return;
    const b = prog(t, tb, tb + 0.6), lit = t >= tb + 0.6, pulse = lit ? Math.exp(-(t - tb - 0.6) * 3) : 0;
    const all = t >= 44.5 ? Math.exp(-(t - 44.5) * 4) : 0;
    const bob = Math.sin(t * 1.7 + i) * 3; y += bob;
    if (!lit) {                                                   // se construye a partir de fragmentos
      for (let k = 0; k < 26; k++) {
        const ty = -R + (k / 25) * R * 2, hw = (R - Math.abs(ty)) * 0.62, tx = (hash(i * 50 + k) * 2 - 1) * hw;
        const a = hash(i * 31 + k * 7) * TAU, d = 50 + hash(k * 3 + i) * 80, e = easeOut(sat(b * 1.5 - hash(k * 5 + i) * 0.5));
        const fx = lerp(x + Math.cos(a) * d, x + tx, e), fy = lerp(y + Math.sin(a) * d, y + ty, e);
        px(ctx, e > 0.9 ? col : '#FFFFFF', fx - 1, fy - 1, 3, 3);
      }
      return;
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 2, x, y, 58 + pulse * 34 + all * 34);
    gr.addColorStop(0, col); gr.addColorStop(0.25, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + pulse * 0.5 + all * 0.4; ctx.fillStyle = gr; ctx.fillRect(x - 130, y - 130, 260, 260);
    for (const [pp, w] of [[pulse, 60], [all, 90]]) if (pp > 0.02) {      // pulso de energia
      const rr = (1 - pp) * w + 8, n = Math.floor(rr * 1.4);
      ctx.globalAlpha = pp; ctx.fillStyle = '#FFFFFF';
      for (let k = 0; k < n; k++) { const a = k / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.9), 2, 2); }
    }
    ctx.restore();
    const sc = 1 + pulse * 0.35, sh = Math.sin(t * 2.2 + i * 1.3);          // gema facetada que rota
    for (let yy = -R; yy <= R; yy++) {
      const hw = (R - Math.abs(yy)) * 0.62 * sc, split = hw * sh * 0.8;
      px(ctx, '#0E1430', x - hw - 1, y + yy * sc, hw * 2 + 2, 1);
      px(ctx, col, x - hw, y + yy * sc, hw * 2, 1);
      ctx.globalAlpha = 0.45; px(ctx, '#FFFFFF', x - hw, y + yy * sc, Math.max(1, hw + split), 1);
      ctx.globalAlpha = 0.35; px(ctx, '#0A0E2A', x + split + hw * 0.3, y + yy * sc, Math.max(1, hw * 0.7 - split), 1);
      ctx.globalAlpha = 1;
    }
    px(ctx, '#FFFFFF', x - 2, y - R * sc + 3, 2, 3);
    for (let k = 0; k < 2; k++) { const a = t * 2.4 + k * Math.PI + i; px(ctx, '#FFFFFF', x + Math.cos(a) * 30, y + Math.sin(a) * 9, 2, 2); }
    text(ctx, '0' + (i + 1), x - textW('01', 1) / 2, y + R + 8 - bob, 1, col);
  }
  sceneDigital(ctx, vw, vh, t) {
    const G = this.game;
    const uni = ease(prog(t, 38.4, 39.3)), dive = easeIn(prog(t, 44.55, 45));
    const cxp = vw / 2 + Math.sin(t * 0.9) * 16, cyp = vh / 2 + Math.cos(t * 0.7) * 10;
    px(ctx, '#040612', -20, -20, vw + 40, vh + 40);
    ctx.save();
    ctx.translate(0, Math.round(-dive * vh * 1.2));
    if (uni > 0) {                                                /* ---- universo digital ---- */
      ctx.globalAlpha = uni;
      const g = ctx.createLinearGradient(0, 0, 0, vh);
      g.addColorStop(0, '#0A0626'); g.addColorStop(0.55, '#141A5A'); g.addColorStop(1, '#3A1E6A');
      ctx.fillStyle = g; ctx.fillRect(-20, -20, vw + 40, vh * 2.4);
      for (let i = 0; i < 110; i++) {                             // estrellas de datos en tres capas (caemos)
        const L = i % 3, sp = [10, 26, 60][L], x = hash(i) * vw, y = ((hash(i * 7) * vh * 1.3 - (t - 38) * sp) % (vh * 1.3) + vh * 1.3) % (vh * 1.3) - 20;
        px(ctx, ['#5A6CF0', '#8FE4FF', '#FFFFFF'][L], x, y, 1 + (L === 2 ? 1 : 0), L === 2 ? 4 : 1 + (L === 1 ? 1 : 0));
      }
      // planeta anillado al fondo
      const pxp = vw * 0.84, pyp = vh * 0.2;
      ctx.fillStyle = '#241A66'; ctx.beginPath(); ctx.arc(pxp, pyp, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3A2E96'; ctx.beginPath(); ctx.arc(pxp - 6, pyp - 6, 26, 0, TAU); ctx.fill();
      for (let k = 0; k < 90; k++) { const a = k / 90 * TAU; px(ctx, k % 3 ? '#8FE4FF' : '#E86FB0', pxp + Math.cos(a) * 56, pyp + Math.sin(a) * 12, 2, 1); }
      // ciudad de datos y rejilla en perspectiva que suben desde abajo
      const rise = ease(prog(t, 39, 45)), hz = vh * (1.08 - rise * 0.34);
      for (let i = 0; i < 40; i++) {
        const bw = 10 + hash(i * 3) * 22, bh = 14 + hash(i * 5) * 70, bx = (i / 40) * (vw + 60) - 30;
        px(ctx, '#0C0A2E', bx, hz - bh, bw, bh + 4); px(ctx, '#1E1A5E', bx, hz - bh, 2, bh);
        for (let j = 0; j < bh / 7; j++) if (hash(i * 13 + j) > 0.55) px(ctx, hash(i + j) > 0.5 ? '#4EC9F0' : '#E86FB0', bx + 3 + (j % 2) * 4, hz - bh + 3 + j * 7, 2, 2);
      }
      px(ctx, '#0A0828', -20, hz, vw + 40, vh * 1.5);
      ctx.fillStyle = 'rgba(78,201,240,0.5)';
      for (let k = 0; k < 12; k++) { const q = ((k / 12 + t * 0.1) % 1), y = hz + q * q * vh * 0.7; ctx.fillRect(-20, Math.round(y), vw + 40, 1); }
      for (let k = -14; k <= 14; k++) for (let s = 0; s < 40; s++) { const q = s / 40; ctx.fillRect(Math.round(vw / 2 + k * (10 + q * q * 160)), Math.round(hz + q * q * vh * 0.7), 1, 1); }
      ctx.globalAlpha = 1;
      // cinco nucleos
      const pos = [];
      for (let i = 0; i < 5; i++) pos.push([vw * (0.34 + i * 0.135), vh * 0.42 + [20, -10, -28, -10, 20][i]]);
      // enlaces de energia entre nucleos
      for (let i = 0; i < 4; i++) {
        const q = prog(t, 43.3 + i * 0.3, 43.6 + i * 0.3); if (q <= 0) continue;
        const [x0, y0] = pos[i], [x1, y1] = pos[i + 1], n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 3);
        for (let k = 0; k < n * q; k++) {
          const u = k / n, w = Math.sin(u * Math.PI) * -8;
          px(ctx, (k + Math.floor(t * 30)) % 6 < 2 ? '#FFFFFF' : CORE_COL[i], lerp(x0, x1, u), lerp(y0, y1, u) + w + Math.sin(t * 1.7 + i) * 3, 2, 2);
        }
      }
      for (let i = 0; i < 5; i++) this.core(ctx, pos[i][0], pos[i][1], i, t);
    }
    // tunel (se abre y se disuelve al llegar al universo)
    const tun = 1 - prog(t, 38.4, 39.1);
    if (tun > 0) {
      if (uni <= 0) { const gr = ctx.createRadialGradient(cxp, cyp, 4, cxp, cyp, vh * 0.7); gr.addColorStop(0, 'rgba(90,150,255,0.35)'); gr.addColorStop(1, 'rgba(10,10,60,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, vw, vh); }
      this.warpField(ctx, cxp, cyp, vw, vh, t, 0.6 * tun);
      this.tunnel(ctx, cxp, cyp, vw, vh, t, tun, prog(t, 38.4, 39.1));
    }
    ctx.restore();
    /* ---- protagonista cayendo ---- */
    const arrive = easeOut(prog(t, 33, 34.3));
    const hx = lerp(cxp + Math.sin(t * 1.3) * 18, vw * 0.15, uni), hyBase = lerp(cyp + Math.cos(t * 1.1) * 12, vh * (0.2 + prog(t, 38.4, 44.6) * 0.3), uni);
    const hy = hyBase + dive * vh * 0.9;
    const rot = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 0.6) * 0.25, sc = lerp(0.25, 1, arrive);
    const spr = G.chars.getFor(this.id, 0, 'tumble', Math.floor(t * 10) % 8);
    for (let gk = 2; gk >= 0; gk--) {                             // estela de imagenes residuales
      ctx.save();
      ctx.globalAlpha = gk ? 0.22 / gk : 1;
      ctx.translate(Math.round(hx - Math.sin(t * 1.3 - gk * 0.1) * gk * 4), Math.round(hy - gk * (16 + dive * 30)));
      ctx.rotate(rot - gk * 0.08); ctx.scale(sc, sc);
      ctx.drawImage(spr, -48, -70);
      ctx.restore();
    }
  }

  /* ============ ESCENAS 5–6 : ATERRIZAJE, PLANTA Y LOGO (45 – 60 s) === */
  sceneArrival(ctx, vw, vh, t, lt) {
    if (lt === undefined) lt = t;
    const G = this.game, ent = G.entrance, L = ENTRANCE_LAYOUT, SW = ENTRANCE_SIZE.W, SH = ENTRANCE_SIZE.H, PXc = 600, PYc = 328;
    // camara final = la misma que usa el juego al empezar
    const camX = clamp(PXc - vw / 2, 0, Math.max(0, SW - vw));
    const camY = SH <= vh ? -Math.round((vh - SH) / 2) : clamp(PYc - vh * 0.78, 0, SH - vh);
    const back = ease(prog(t, 50.4, 54));
    const z = lerp(1.55, 1, back);
    const cx = lerp(PXc, camX + vw / 2, back), cy = lerp(PYc - 48, camY + vh / 2, back);
    ctx.save();
    if (z === 1) ctx.translate(-Math.round(camX), -Math.round(camY));
    else { ctx.translate(vw / 2, vh / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }
    const x0 = cx - vw / 2 / z - 30, x1 = cx + vw / 2 / z + 30, y0 = cy - vh / 2 / z - 30, y1 = cy + vh / 2 / z + 30;

    /* ---- suelo digital ---- */
    px(ctx, '#05071A', x0, y0, x1 - x0, y1 - y0);
    const gridA = 1 - prog(t, 49.5, 52.6);
    if (gridA > 0) {
      for (let i = 0; i < 70; i++) px(ctx, i % 3 ? '#3C4CB0' : '#8FE4FF', x0 + hash(i) * (x1 - x0), y0 + hash(i * 7) * (250 - y0), 1, 1);
      const hz = 250;
      ctx.globalAlpha = gridA;
      const gr = ctx.createLinearGradient(0, hz, 0, y1); gr.addColorStop(0, '#141A5A'); gr.addColorStop(1, '#0A0828');
      ctx.fillStyle = gr; ctx.fillRect(x0, hz, x1 - x0, y1 - hz);
      ctx.fillStyle = 'rgba(78,201,240,0.55)';
      for (let k = 0; k < 14; k++) { const q = k / 14, y = hz + q * q * 150; ctx.fillRect(x0, Math.round(y), x1 - x0, 1); }
      for (let k = -26; k <= 26; k++) for (let s = 0; s < 44; s++) { const q = s / 44; ctx.fillRect(Math.round(PXc + k * (12 + q * q * 130)), Math.round(hz + q * q * 150), 1, 1); }
      ctx.globalAlpha = 1;
    }
    /* ---- plano de la planta trazado en lineas ---- */
    const bpA = sat(prog(t, 46.9, 47.6)) * (1 - prog(t, 49.6, 52.2));
    if (bpA > 0) {
      ctx.globalAlpha = bpA * 0.8; ctx.fillStyle = '#4EC9F0';
      const dq = prog(t, 46.9, 48.8);
      const line = (ax, ay, bx, by) => { const n = Math.floor(Math.hypot(bx - ax, by - ay) / 3); for (let k = 0; k < n * dq; k += 1) if (k % 3 < 2) ctx.fillRect(Math.round(lerp(ax, bx, k / n)), Math.round(lerp(ay, by, k / n)), 2, 2); };
      const rect = (a, b, c, d) => { line(a, b, c, b); line(c, b, c, d); line(c, d, a, d); line(a, d, a, b); };
      rect(8, 6, SW - 8, L.wallBase); rect(L.doorX0, L.doorY0, L.doorX1, L.doorY1); rect(L.signX0, L.signY0, L.signX1, L.signY1);
      rect(L.winX0, L.winY0, L.winX1, L.winY1); line(L.stairX0, L.stairTop, L.stairX1, L.stairTop); line(L.stairX0, L.stairBot, L.stairX1, L.stairBot);
      line(L.stairX0, L.stairTop, L.stairX0, L.stairBot); line(L.stairX1, L.stairTop, L.stairX1, L.stairBot); line(0, L.road, SW, L.road);
      ctx.globalAlpha = 1;
    }
    /* ---- la entrada se construye bloque a bloque ---- */
    const B = 12, cols = Math.ceil(SW / B), rows = Math.ceil(SH / B);
    if (!this.blockT) {
      this.blockT = new Float32Array(cols * rows);
      for (let by = 0; by < rows; by++) for (let bx = 0; bx < cols; bx++)
        this.blockT[by * cols + bx] = 47.4 + (1 - by / rows) * 3.5 + hash(bx * 7.3 + by * 3.1) * 0.9 + Math.abs(bx * B - PXc) / 600 * 0.5;
    }
    if (t < this.builtT) { this.built.x.clearRect(0, 0, SW, SH); this.builtT = -1; }   // por si se retrocede
    const bx0 = Math.max(0, Math.floor(x0 / B)), bx1 = Math.min(cols - 1, Math.floor(x1 / B));
    for (let i = 0; i < this.blockT.length; i++) {                                      // estampa los ya asentados
      const a = this.blockT[i] + 0.36;
      if (a > this.builtT && a <= t) { const bx = i % cols, by = (i / cols) | 0; this.built.x.drawImage(ent.bg, bx * B, by * B, B, B, bx * B, by * B, B, B); }
    }
    this.builtT = t;
    ctx.drawImage(this.built.c, 0, 0);
    if (t < 52.6) for (let by = 0; by < rows; by++) for (let bx = bx0; bx <= bx1; bx++) {     // bloques cayendo
      const a = this.blockT[by * cols + bx], u = (t - a) / 0.36;
      if (u <= 0 || u >= 1) continue;
      const e = easeOut(u), yy = by * B - (1 - e) * 18;
      ctx.globalAlpha = e;
      ctx.drawImage(ent.bg, bx * B, by * B, B, B, bx * B, Math.round(yy), B, B);
      ctx.globalAlpha = (1 - e) * 0.9;
      px(ctx, '#BFF2FF', bx * B, yy, B, B);
      ctx.globalAlpha = 1;
    }
    /* ---- puertas y guardia se materializan ---- */
    const mat = prog(t, 52.3, 53.3);
    if (mat > 0) {
      const half = (L.doorX1 - L.doorX0) / 2, dh = L.doorY1 - L.doorY0, hh = Math.round(dh * mat);
      ctx.drawImage(ent.leafL, 0, 0, half, hh, L.doorX0, L.doorY0, half, hh);
      ctx.drawImage(ent.leafR, 0, 0, half, hh, L.doorX0 + half, L.doorY0, half, hh);
      const gs = ent.guard[Math.floor(t * 3) % 4], gh = Math.round(GH * mat);
      if (mat >= 1) G.renderer.shadow(ctx, L.guardX, L.guardY, 12, 0.3);
      ctx.drawImage(gs, 0, 0, GW, gh, Math.round(L.guardX - GW / 2), L.guardY - GG, GW, gh);
      if (mat < 1) { ctx.globalAlpha = 0.9; px(ctx, '#BFF2FF', L.doorX0, L.doorY0 + hh - 1, L.doorX1 - L.doorX0, 2); px(ctx, '#BFF2FF', L.guardX - 20, L.guardY - GG + gh - 1, 40, 2); ctx.globalAlpha = 1; }
    }
    /* ---- protagonista: cae, aterriza, se incorpora y mira alrededor ---- */
    const fall = prog(t, 45.1, LAND), zf = t < LAND ? 300 * (1 - fall * fall) : 0;
    let dir = 0, anim = 'idle', fr = Math.floor(t * 7) % 8;
    if (t < LAND) { anim = 'tumble'; fr = Math.floor(t * 12) % 8; }
    else if (t < 47.1) { anim = 'jump'; fr = 5; }
    else if (t < 47.7) { anim = 'jump'; fr = 0; }
    else if (t < 48.4) dir = 0;
    else if (t < 49.0) dir = 7;
    else if (t < 49.4) dir = 0;
    else if (t < 49.7) dir = 1;
    else if (t < 50.0) dir = 2;
    else if (t < 50.3) dir = 3;
    else dir = 4;
    // onda de energia y polvo de pixeles al aterrizar
    if (t >= LAND && t < LAND + 1.6) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const q = prog(t, LAND + k * 0.14, LAND + 1.0 + k * 0.14); if (q <= 0 || q >= 1) continue;
        const rr = easeOut(q) * 190 + 8, n = Math.floor(rr * 1.5);
        ctx.fillStyle = 'rgba(150,230,255,' + (1 - q).toFixed(3) + ')';
        for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(PXc + Math.cos(a) * rr), Math.round(PYc + Math.sin(a) * rr * 0.26), 2, 2); }
      }
      const u = t - LAND;
      for (let i = 0; i < 30; i++) {
        const a = -Math.PI * hash(i), sp = 40 + hash(i * 3) * 90, x = PXc + Math.cos(a) * sp * u, y = PYc + Math.sin(a) * sp * u * 0.7 + 90 * u * u;
        if (u < 0.9) { ctx.fillStyle = i % 2 ? '#8FE4FF' : '#FFFFFF'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
      }
      ctx.restore();
    }
    if (t < LAND) {                                  // estela de luz y diana en el suelo
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const top = PYc - GROUND - zf + 30;
      const bw = 4 + fall * 16;                       // haz de luz que anuncia la llegada
      ctx.fillStyle = 'rgba(120,200,255,' + (0.10 + fall * 0.16).toFixed(3) + ')'; ctx.fillRect(Math.round(PXc - bw / 2), y0, Math.round(bw), PYc - y0);
      ctx.fillStyle = 'rgba(220,245,255,' + (0.16 + fall * 0.2).toFixed(3) + ')'; ctx.fillRect(PXc - 1, y0, 2, PYc - y0);
      for (let k = 0; k < 46; k++) {
        const yy = top - k * 7 - ((t * 240) % 7), w = Math.max(1, 13 - k * 0.28);
        ctx.fillStyle = 'rgba(150,225,255,' + (0.5 * (1 - k / 46)).toFixed(3) + ')';
        ctx.fillRect(Math.round(PXc - w / 2 + (hash(k + Math.floor(t * 30)) - 0.5) * 5), Math.round(yy), Math.round(w), 4);
      }
      const rr = 46 * (1 - fall) + 12, n = 44;
      ctx.fillStyle = 'rgba(150,230,255,' + (0.25 + fall * 0.6).toFixed(3) + ')';
      for (let i = 0; i < n; i++) if ((i + Math.floor(t * 20)) % 4 < 3) { const a = i / n * TAU; ctx.fillRect(Math.round(PXc + Math.cos(a) * rr), Math.round(PYc + Math.sin(a) * rr * 0.26), 2, 2); }
      ctx.restore();
    }
    if (zf < 200) G.renderer.shadow(ctx, PXc, PYc, Math.max(3, 13 - zf * 0.05), Math.max(0.05, 0.34 - zf * 0.0015));
    ctx.drawImage(G.chars.getFor(this.id, dir, anim, fr), PXc - 48, Math.round(PYc - GROUND - zf));
    ctx.restore();

    /* ---- ESCENA 6 : logo ---- */
    if (lt >= 54) this.logoScene(ctx, vw, vh, lt);
  }

  logoScene(ctx, vw, vh, t) {
    const T1 = 'ANDA: AI ODYSSEY', T2 = 'THE FUTURE IS YOURS TO BUILD';
    const s1 = clamp(Math.floor(vw * 0.8 / textW(T1, 1)), 2, 7), s2 = Math.max(1, Math.min(s1 - 2, Math.floor(vw * 0.7 / textW(T2, 1))));
    const w1 = textW(T1, s1), ox = Math.round((vw - w1) / 2), oy = Math.round(vh * 0.36);
    if (!this.logo || this.logo.s1 !== s1 || this.logo.vw !== vw) {       // puntos de destino de cada particula
      const pts = []; let cx = 0;
      for (const chh of T1) {
        const gph = F57[chh];
        if (gph) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (gph[r] & (1 << (4 - c))) {
          const n = pts.length;
          pts.push({ x: cx + c, y: r, a: hash(n * 3.1) * TAU, d: 160 + hash(n * 7.7) * 260, dl: hash(n * 1.3) * 0.35, k: hash(n * 5.5), gold: cx < 24 });
        }
        cx += 6;
      }
      this.logo = { s1, vw, pts };
    }
    const dim = 0.62 * prog(t, 54, 54.6) * (1 - prog(t, 57.6, 58.9));
    ctx.fillStyle = 'rgba(4,6,18,' + dim.toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh);
    const out = t >= 57.6;
    for (const p of this.logo.pts) {
      const tx = ox + p.x * s1, ty = oy + p.y * s1;
      let x = tx, y = ty, al = 1, col = p.gold ? '#F2C14E' : '#EAF6FF';
      if (!out) {
        const u = easeOut(prog(t, 54.15 + p.dl, 54.62 + p.dl));
        if (u <= 0) continue;
        const sw = (1 - u) * 1.6;
        x = tx + Math.cos(p.a + sw) * p.d * (1 - u); y = ty + Math.sin(p.a + sw) * p.d * (1 - u) * 0.7;
        if (u < 1) { col = '#8FE4FF'; al = 0.4 + u * 0.6; }
      } else {                                                          // se deshace de izquierda a derecha
        const v = (t - 57.6 - (p.x / 95) * 0.55 - p.k * 0.1) / 0.75;
        if (v >= 1) continue;
        if (v > 0) { x = tx + v * v * (30 + p.k * 60); y = ty + v * (p.k - 0.5) * 30 + v * v * 70; al = 1 - v; col = v > 0.3 ? '#8FE4FF' : col; }
      }
      ctx.globalAlpha = al;
      px(ctx, col, x, y, s1, s1);
      if (!out && t >= LOGO_HIT) { ctx.globalAlpha = 0.35; px(ctx, '#FFFFFF', x, y, s1, 1); }
    }
    ctx.globalAlpha = 1;
    if (t >= LOGO_HIT && !out) {
      const sweep = prog(t, LOGO_HIT, LOGO_HIT + 0.7);                  // brillo que recorre el titulo
      if (sweep < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; px(ctx, '#FFFFFF', ox + sweep * w1 - 6, oy - 2, 10, 7 * s1 + 4); ctx.restore(); }
    }
    // trazos digitales: subrayado y esquinas
    const tr = ease(prog(t, 54.8, 55.6)) * (1 - prog(t, 57.6, 58.2));
    if (tr > 0) {
      const uy = oy + 7 * s1 + 6, hw = w1 / 2 * tr, mx = vw / 2;
      px(ctx, '#4EC9F0', mx - hw, uy, hw * 2, 2); px(ctx, '#FFFFFF', mx - hw, uy, 4, 2); px(ctx, '#FFFFFF', mx + hw - 4, uy, 4, 2);
      const b = 10 * tr;
      for (const [qx, qy, dx, dy] of [[ox - 12, oy - 10, 1, 1], [ox + w1 + 10, oy - 10, -1, 1], [ox - 12, uy + 22 + 7 * s2, 1, -1], [ox + w1 + 10, uy + 22 + 7 * s2, -1, -1]]) {
        px(ctx, '#C99A36', dx > 0 ? qx : qx - b, qy, b, 2); px(ctx, '#C99A36', qx, dy > 0 ? qy : qy - b, 2, b);
      }
      const n = Math.floor(prog(t, 55.45, 56.65) * T2.length);
      const s = T2.slice(0, n) + (n < T2.length && n > 0 ? '_' : '');
      ctx.globalAlpha = 1 - prog(t, 57.6, 58.1);
      text(ctx, s, Math.round((vw - textW(T2, s2)) / 2), uy + 12, s2, '#BFD6FF');
      ctx.globalAlpha = 1;
    }
  }
}

/* La ampliacion de AI Week se vuelca sobre la clase: aporta el nuevo `draw`, que
   reparte cada acto, y los decorados que solo usan los actos nuevos. */
Object.assign(Cinematic.prototype, EXTENSION);
