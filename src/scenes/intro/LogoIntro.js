/* ============================================================================
   CINEMÁTICA DEL LOGO (13 s) · se reproduce tras la pantalla de carga
   Encendido CRT, bloques 8-bit que vuelan hasta formar el logo, subida de
   resolución por escalones, impacto con partículas y fanfarria chiptune
   (Web Audio, 100 % sintetizada) hasta PRESS START. Adaptada de la página
   independiente Anda-AI-Odyssey-Intro.html: misma línea de tiempo y misma
   partitura; el logo es un WebP del proyecto y PRESS START usa la fuente de
   píxel del juego. Todo es función de t, como la cinemática de introducción.
   ========================================================================== */

import logoUrl from '../../assets/images/intro-logo.webp';
import { drawText, textW, F57 } from '../../graphics/pixelFont.js';
import { registerGain } from '../../services/audioBus.js';

const COLS = 64;                                        // resolución del logo en bloques 8-bit
const STEP_COLS = [64, 80, 110, 150, 210, 300, 440];    // escalones de la subida de resolución
const PRESS_START = 9.0, SKIP_AFTER = 1.0;
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
function hz(n) {
  const m = /^([A-G]#?)(-?\d)$/.exec(n);
  return 440 * Math.pow(2, (12 * (+m[2] + 1) + NOTE[m[1]] - 69) / 12);
}

/** Muestra la cinemática y resuelve al pulsar START o al saltarla. Con movimiento reducido no se reproduce. */
export function playLogoIntro() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise((resolve) => new LogoIntro(resolve));
}

class LogoIntro {
  constructor(resolve) {
    this.resolve = resolve;
    this.root = document.createElement('div');
    this.root.id = 'logoIntro';
    this.root.innerHTML =
      '<canvas></canvas><div class="crt"></div>' +
      '<div class="ui"><button class="go" type="button" disabled>Cargando…</button><div class="hint blink">Activa el sonido 🔊</div></div>' +
      '<button class="skip" type="button" hidden>Saltar ▸▸</button>';
    document.body.appendChild(this.root);
    this.cv = this.root.querySelector('canvas');
    this.ctx = this.cv.getContext('2d');
    this.ui = this.root.querySelector('.ui');
    this.go = this.root.querySelector('.go');
    this.skip = this.root.querySelector('.skip');
    this.W = 0; this.H = 0; this.DPR = 1; this.ROWS = 37;
    this.L = { x: 0, y: 0, w: 0, h: 0, bs: 8, ps: 4, ty: 0 };
    this.blocks = []; this.stars = []; this.particles = []; this.steps = []; this.glow = null; this.glowPad = 0;
    this.shine = document.createElement('canvas');
    this.shctx = this.shine.getContext('2d');
    this.AC = null; this.master = null; this.noiseBuf = null; this.waves = {};
    this.startPerf = 0; this.startAudio = 0; this.useAudio = false;
    this.running = false; this.done = false; this.impactDone = false; this.lastT = 0;
    this.offs = [];
    const on = (target, type, fn) => { target.addEventListener(type, fn); this.offs.push(() => target.removeEventListener(type, fn)); };
    on(window, 'resize', () => this.layout());
    on(window, 'keydown', (e) => this.onKey(e));
    on(this.go, 'click', () => this.play());
    on(this.skip, 'click', () => this.finish());
    on(this.cv, 'pointerdown', () => { if (this.running && this.t() >= PRESS_START) this.finish(); });
    this.img = new Image();
    this.img.onload = () => { this.buildBlocks(); this.layout(); this.go.disabled = false; this.go.textContent = '▶ Iniciar'; };
    this.img.onerror = () => this.finish();   // sin logo no hay cinemática: se sigue al juego
    this.img.src = logoUrl;
    this.layout();
    this.raf = requestAnimationFrame(() => this.frame());
  }
  t() {
    if (!this.running) return -1;
    return this.useAudio ? this.AC.currentTime - this.startAudio : (performance.now() - this.startPerf) / 1000;
  }
  onKey(e) {
    if (e.key === 'Escape') { if (this.running) this.finish(); return; }
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key !== 'Enter' && key !== ' ' && key !== 'e') return;
    if (!this.running) { if (!this.go.disabled) this.play(); }
    else if (this.t() >= PRESS_START) this.finish();
  }

  /* ------------------------------------------------------------ preparación */
  layout() {
    const { L, img, ctx } = this;
    this.DPR = Math.min(window.devicePixelRatio || 1, 2);
    this.W = innerWidth; this.H = innerHeight;
    this.cv.width = Math.round(this.W * this.DPR); this.cv.height = Math.round(this.H * this.DPR);
    ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
    if (!img.naturalWidth) return;
    const aspect = img.naturalWidth / img.naturalHeight;
    const targetW = Math.min(this.W * 0.84, this.H * 0.6 * aspect);
    L.bs = Math.max(3, Math.floor(targetW / COLS));
    L.w = COLS * L.bs; L.h = this.ROWS * L.bs;
    L.ps = Math.max(3, Math.round(L.bs * 0.5));          // tamaño de píxel del texto
    const textH = L.ps * 7, gap = L.bs * 3;
    L.x = Math.round((this.W - L.w) / 2);
    L.y = Math.round((this.H - (L.h + gap + textH)) / 2);
    L.ty = L.y + L.h + gap;
    // niveles de pixelado
    this.steps = STEP_COLS.map((c) => {
      const k = document.createElement('canvas');
      k.width = c; k.height = Math.max(1, Math.round((c * this.ROWS) / COLS));
      const kc = k.getContext('2d');
      kc.imageSmoothingEnabled = true; kc.imageSmoothingQuality = 'high';
      kc.drawImage(img, 0, 0, k.width, k.height);
      return k;
    });
    // halo pre-renderizado
    const pad = 60, glow = document.createElement('canvas');
    glow.width = L.w + pad * 2; glow.height = L.h + pad * 2;
    const g = glow.getContext('2d');
    g.shadowColor = 'rgba(40,200,255,0.9)'; g.shadowBlur = Math.max(18, L.bs * 3);
    g.drawImage(img, pad, pad, L.w, L.h); g.drawImage(img, pad, pad, L.w, L.h);
    this.glow = glow; this.glowPad = pad;
    this.shine.width = L.w; this.shine.height = L.h;
    // estrellas
    this.stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * this.W, y: Math.random() * this.H,
      s: [2, 2, 2, 3, 4][Math.floor(Math.random() * 5)], v: 10 + Math.random() * 60,
      c: Math.random() < 0.15 ? '#ffb347' : Math.random() < 0.5 ? '#5fd7ff' : '#ffffff'
    }));
  }
  buildBlocks() {
    const { img } = this;
    this.ROWS = Math.round((COLS * img.naturalHeight) / img.naturalWidth);
    const k = document.createElement('canvas');
    k.width = COLS; k.height = this.ROWS;
    const kc = k.getContext('2d');
    kc.imageSmoothingEnabled = true; kc.imageSmoothingQuality = 'high';
    kc.drawImage(img, 0, 0, COLS, this.ROWS);
    const d = kc.getImageData(0, 0, COLS, this.ROWS).data;
    this.blocks = [];
    for (let r = 0; r < this.ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = (r * COLS + c) * 4, a = d[i + 3];
      if (a < 90) continue;
      const R = d[i] / (a / 255), G = d[i + 1] / (a / 255), B = d[i + 2] / (a / 255);
      const col = 'rgb(' + Math.min(255, R | 0) + ',' + Math.min(255, G | 0) + ',' + Math.min(255, B | 0) + ')';
      // barrido diagonal desde abajo-izquierda + algo de azar
      const delay = 0.6 + (c / COLS) * 2.8 + (1 - r / this.ROWS) * 0.75 + Math.random() * 0.25;
      this.blocks.push({ c, r, col, delay, ang: Math.random() * Math.PI * 2, rf: 0.55 + Math.random() * 0.6, dur: 0.5 + Math.random() * 0.2 });
    }
  }

  /* --------------------------------------------------- audio chiptune (Web Audio) */
  initAudio() {
    try {
      this.AC = this.AC || new (window.AudioContext || window.webkitAudioContext)();
      if (this.AC.state === 'suspended') this.AC.resume();
      if (!this.master) {
        const comp = this.AC.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        this.master = this.AC.createGain(); this.master.gain.value = 0.55;
        this.master.connect(comp).connect(this.AC.destination);
        registerGain(this.master, 'master', 0.55);
        this.noiseBuf = this.AC.createBuffer(1, this.AC.sampleRate, this.AC.sampleRate);
        const ch = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      }
      return true;
    } catch { return false; }
  }
  pulse(duty) {
    if (this.waves[duty]) return this.waves[duty];
    const N = 64, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) re[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    return (this.waves[duty] = this.AC.createPeriodicWave(re, im));
  }
  tone(t, freq, dur, vol, { wave = 0.5, slide = null, attack = 0.004, rel = 0.05 } = {}) {
    const o = this.AC.createOscillator(), g = this.AC.createGain();
    if (wave === 'tri') o.type = 'triangle'; else o.setPeriodicWave(this.pulse(wave));
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - rel)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  decay(t, freq, dur, vol, wave = 0.5, slide = null) {
    const o = this.AC.createOscillator(), g = this.AC.createGain();
    if (wave === 'tri') o.type = 'triangle'; else o.setPeriodicWave(this.pulse(wave));
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(t, dur, vol, { type = 'highpass', f = 6000, f2 = null, q = 0.8 } = {}) {
    const s = this.AC.createBufferSource(); s.buffer = this.noiseBuf;
    const bf = this.AC.createBiquadFilter();
    bf.type = type; bf.frequency.setValueAtTime(f, t); bf.Q.value = q;
    if (f2) bf.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.AC.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(bf).connect(g).connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  kick(t, v = 0.5) { this.decay(t, 150, 0.16, v, 'tri', 42); }
  snare(t, v = 0.22) { this.noise(t, 0.12, v, { type: 'bandpass', f: 1900, q: 0.7 }); this.decay(t, 220, 0.06, v * 0.4, 'tri', 120); }
  hat(t, v = 0.06) { this.noise(t, 0.035, v, { type: 'highpass', f: 7000 }); }
  scoreAudio(T) {
    // --- Encendido CRT + "ding" de consola
    this.noise(T, 0.45, 0.12, { type: 'bandpass', f: 400, f2: 5000, q: 1.2 });
    this.tone(T + 0.26, hz('C6'), 0.07, 0.10, { wave: 0.25 });
    this.decay(T + 0.34, hz('C7'), 0.35, 0.10, 0.25);
    // --- Construcción: arpegios Am F C G E
    const s = 0.1125, t0 = T + 0.6;
    const chords = [['A3', 'C4', 'E4', 'A4', 'A2'], ['F3', 'A3', 'C4', 'F4', 'F2'], ['C4', 'E4', 'G4', 'C5', 'C3'], ['G3', 'B3', 'D4', 'G4', 'G2'], ['E3', 'G#3', 'B3', 'E4', 'E2']];
    const pat = [0, 1, 2, 3, 2, 1, 2, 3];
    chords.forEach((ch, ci) => {
      for (let k = 0; k < 8; k++) {
        const t = t0 + (ci * 8 + k) * s;
        this.tone(t, hz(ch[pat[k]]) * 2, s * 0.9, 0.075, { wave: 0.125, rel: 0.03 });
        if (k % 2 === 0) this.tone(t, hz(ch[4]) * (k % 4 === 0 ? 1 : 2), s * 1.8, 0.22, { wave: 'tri', rel: 0.04 });
        this.hat(t, k % 2 ? 0.05 : 0.03);
        if (k === 0) this.kick(t);
        if (k === 4) this.snare(t, 0.16);
      }
    });
    // --- Subida de resolución: escalones + redoble
    ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5'].forEach((n, i) => {
      const t = T + 5.1 + i * 0.33;
      this.decay(t, hz(n), 0.18, 0.12, 0.5); this.decay(t + 0.07, hz(n) * 2, 0.12, 0.05, 0.25);
      this.tone(t, hz('G2'), 0.3, 0.2, { wave: 'tri' });
    });
    this.tone(T + 5.1, 220, 2.3, 0.035, { wave: 0.25, slide: 1760, attack: 0.3, rel: 0.05 });
    let rt = T + 5.1, iv = 0.22, v = 0.07;
    while (rt < T + 7.35) { this.snare(rt, v); rt += iv; iv = Math.max(0.04, iv * 0.86); v = Math.min(0.24, v * 1.08); }
    // --- Impacto
    const I = T + 7.4;
    this.decay(I, 170, 0.55, 0.6, 'tri', 30);
    this.noise(I, 0.9, 0.32, { type: 'lowpass', f: 6000, f2: 400 });
    ['C4', 'E4', 'G4'].forEach((n) => this.decay(I, hz(n), 1.1, 0.07, 0.25));
    this.decay(I, hz('C5'), 1.1, 0.07, 0.5); this.decay(I, hz('C2'), 1.0, 0.3, 'tri');
    // --- Fanfarria
    const e = 0.12, F = T + 7.75;
    const mel = [['G4', 1], ['C5', 1], ['E5', 1], ['G5', 3], ['E5', 1], ['G5', 4], ['A5', 2], ['G5', 2], ['F5', 1], ['E5', 1], ['D5', 2], ['E5', 1], ['F5', 1], ['G5', 2], ['A5', 2], ['B5', 2], ['C5', 1], ['E5', 1], ['G5', 1], ['C6', 4]];
    let p = 0;
    mel.forEach(([n, d]) => {
      const t = F + p * e, dur = d * e;
      this.tone(t, hz(n), dur * 0.92, 0.095, { wave: 0.5, rel: Math.min(0.08, dur * 0.3) });
      this.tone(t + 0.012, hz(n) / 2, dur * 0.9, 0.04, { wave: 0.125 });
      p += d;
    });
    const bass = [['C2', 11], ['F2', 4], ['G2', 4], ['F2', 4], ['G2', 4], ['C2', 8]];
    p = 0;
    bass.forEach(([n, d]) => {
      for (let k = 0; k < d; k++) {
        const t = F + (p + k) * e;
        this.tone(t, hz(n) * (k % 2 ? 2 : 1), e * 0.9, 0.22, { wave: 'tri', rel: 0.03 });
        this.hat(t, 0.035);
        if (k % 4 === 0) this.kick(t, 0.4);
        if (k % 4 === 2) this.snare(t, 0.12);
      }
      p += d;
    });
    const last = F + 30 * e;
    ['C5', 'E5', 'G5'].forEach((n) => this.decay(last, hz(n), 1.4, 0.05, 0.25));
    this.noise(last, 1.2, 0.12, { type: 'highpass', f: 5000 });
    this.decay(last, hz('C2'), 1.3, 0.3, 'tri');
  }

  /* ----------------------------------------------------------------- animación */
  spawnParticles() {
    const { L } = this, cx = L.x + L.w / 2, cy = L.y + L.h / 2;
    this.particles = [];
    for (let i = 0; i < 220; i++) {
      const b = this.blocks[(Math.random() * this.blocks.length) | 0];
      const x = L.x + b.c * L.bs, y = L.y + b.r * L.bs, a = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.6;
      const sp = 180 + Math.random() * 520;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160, life: 0.8 + Math.random() * 0.8, age: 0,
        s: Math.max(2, Math.round(L.bs * (Math.random() < 0.3 ? 1 : 0.5))), col: Math.random() < 0.35 ? '#ffffff' : b.col });
    }
  }
  drawStars(dt, t, speedBoost) {
    const { ctx } = this;
    for (const s of this.stars) {
      s.x -= s.v * dt * speedBoost;
      if (s.x < -4) { s.x = this.W + 4; s.y = Math.random() * this.H; }
      if ((Math.sin(t * 3 + s.y) * 0.5 + 0.5) <= 0.25) continue;
      ctx.fillStyle = s.c; ctx.globalAlpha = 0.75;
      ctx.fillRect(Math.round(s.x / 2) * 2, Math.round(s.y / 2) * 2, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }
  drawBg(t) {
    const { ctx, W, H, L } = this;
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#0b1a45'); g.addColorStop(0.55, '#050b24'); g.addColorStop(1, '#02040d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // rejilla retro en el suelo
    const hy = Math.round(H * 0.86), sp = L.bs * 4;
    ctx.fillStyle = 'rgba(39,160,255,0.12)';
    for (let y = hy, k = 0; y < H; k++, y = hy + Math.round(Math.pow(k, 1.6) * L.bs * 0.8)) ctx.fillRect(0, y, W, 2);
    const off = (t * 40) % sp;
    ctx.strokeStyle = 'rgba(39,160,255,0.08)'; ctx.lineWidth = 2;
    for (let x = -W; x < W * 2; x += sp) {
      const x0 = W / 2 + (x + off - W / 2) * 0.25;
      ctx.beginPath(); ctx.moveTo(x0, hy); ctx.lineTo(x + off, H); ctx.stroke();
    }
  }
  pressStart(t, n) {
    const { ctx, L } = this, label = 'PRESS START', shown = label.slice(0, n);
    if (!shown) return;
    const x = Math.round(this.W / 2 - textW(label, L.ps, F57) / 2), sh = Math.ceil(L.ps / 2);
    drawText(ctx, shown, x + sh, L.ty + sh, L.ps, '#0a3b7a', F57);
    drawText(ctx, shown, x, L.ty, L.ps, t % 0.5 < 0.25 && t < 9.8 ? '#ffffff' : '#ffd23f', F57);
  }
  frame() {
    if (this.done) return;
    const { ctx, L, W, H } = this;
    const t = this.t();
    const dt = Math.min(0.05, Math.max(0, t - this.lastT));
    this.lastT = t;
    ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // vibración en el impacto
    let sx = 0, sy = 0;
    if (t > 7.4 && t < 7.9) {
      const k = (7.9 - t) / 0.5;
      sx = Math.round((Math.random() - 0.5) * L.bs * 1.6 * k); sy = Math.round((Math.random() - 0.5) * L.bs * 1.6 * k);
    }
    ctx.translate(sx, sy);
    this.drawBg(t);
    this.drawStars(dt, t, t < 7.4 ? 1 + (t > 5.1 ? (t - 5.1) * 3 : 0) : 1);
    const bs = L.bs, snap = Math.max(2, Math.round(bs / 2));
    if (t >= 0.55 && t < 5.1) {
      // ---------- Fase A: bloques volando
      for (const b of this.blocks) {
        const lt = t - b.delay;
        if (lt < 0) continue;
        const p = Math.min(1, lt / b.dur), e = easeOut(p);
        const tx = L.x + b.c * bs, ty = L.y + b.r * bs, R = Math.max(W, H) * b.rf;
        let x = tx + Math.cos(b.ang) * R * (1 - e), y = ty + Math.sin(b.ang) * R * (1 - e);
        if (p < 1) { x = Math.round((x - L.x) / snap) * snap + L.x; y = Math.round((y - L.y) / snap) * snap + L.y; }
        ctx.fillStyle = b.col; ctx.fillRect(x, y, bs, bs);
        const since = lt - b.dur;
        if (since > 0 && since < 0.14) { ctx.globalAlpha = 1 - since / 0.14; ctx.fillStyle = '#fff'; ctx.fillRect(x, y, bs, bs); ctx.globalAlpha = 1; }
        else if (p < 1) { ctx.globalAlpha = 0.35 * (1 - p); ctx.fillStyle = '#bff3ff'; ctx.fillRect(x, y, bs, bs); ctx.globalAlpha = 1; }
      }
    } else if (t >= 5.1 && t < 7.4) {
      // ---------- Fase B: aumenta la resolución
      const i = Math.min(STEP_COLS.length - 1, Math.floor((t - 5.1) / 0.33)), k = this.steps[i];
      ctx.drawImage(k, 0, 0, k.width, k.height, L.x, L.y, L.w, L.h);
      const st = (t - 5.1) - i * 0.33;
      if (st < 0.09) {   // destello en cada escalón
        ctx.globalAlpha = 0.45 * (1 - st / 0.09); ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(k, 0, 0, k.width, k.height, L.x, L.y, L.w, L.h);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      // línea de escaneo que barre
      const scanY = L.y + (((t - 5.1) / 0.33) % 1) * L.h;
      ctx.fillStyle = 'rgba(120,230,255,0.25)'; ctx.fillRect(L.x - bs, Math.round(scanY / snap) * snap, L.w + bs * 2, snap);
    } else if (t >= 7.4) {
      // ---------- Fase C: logo final
      if (!this.impactDone) { this.impactDone = true; this.spawnParticles(); }
      const fy = t > 8.2 ? Math.round(Math.sin((t - 8.2) * 2.2) * 1.5) * snap : 0, gp = this.glowPad;
      ctx.globalAlpha = Math.min(1, (t - 7.4) * 3) * (0.55 + 0.25 * Math.sin(t * 3.2));
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.glow, L.x - gp, L.y - gp + fy);
      ctx.globalAlpha = 1;
      ctx.drawImage(this.img, L.x, L.y + fy, L.w, L.h);
      // brillo que cruza el logo
      const per = 3.2, ph = (((t - 8.05) % per) + per) % per;
      if (t > 8.05 && ph < 0.8) {
        const { shctx, shine } = this, bx = -L.w * 0.3 + (ph / 0.8) * L.w * 1.6;
        shctx.globalCompositeOperation = 'source-over'; shctx.clearRect(0, 0, L.w, L.h);
        shctx.drawImage(this.img, 0, 0, L.w, L.h);
        shctx.globalCompositeOperation = 'source-in';
        const gr = shctx.createLinearGradient(bx - L.w * 0.12, 0, bx + L.w * 0.12, L.h * 0.3);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        shctx.fillStyle = gr; shctx.fillRect(0, 0, L.w, L.h);
        ctx.drawImage(shine, L.x, L.y + fy);
      }
      ctx.imageSmoothingEnabled = false;
      for (const p of this.particles) {
        p.age += dt;
        if (p.age > p.life) continue;
        p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = 1 - p.age / p.life; ctx.fillStyle = p.col;
        ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      if (t > PRESS_START) {
        const n = Math.floor((t - PRESS_START) / 0.05);
        if (t < 9.8 || Math.floor((t - 9.8) * 2.4) % 2 === 0) this.pressStart(t, n);
      }
      // destello blanco
      if (t < 7.85) { ctx.globalAlpha = Math.max(0, 1 - (t - 7.4) / 0.45); ctx.fillStyle = '#fff'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    }
    // ---------- Encendido CRT
    if (t >= 0 && t < 0.5) {
      ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
      const open = t < 0.15 ? 0 : easeOut((t - 0.15) / 0.35);
      const lw = t < 0.15 ? W * easeOut(t / 0.15) : W, hh = Math.max(2, H * open);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, (H - hh) / 2); ctx.fillRect(0, (H + hh) / 2, W, (H - hh) / 2 + 1);
      ctx.fillStyle = 'rgba(220,245,255,' + (1 - open) + ')';
      ctx.fillRect((W - lw) / 2, (H - hh) / 2, lw, hh);
    }
    if (this.running && t > SKIP_AFTER && this.skip.hidden) this.skip.hidden = false;
    this.raf = requestAnimationFrame(() => this.frame());
  }

  /* --------------------------------------------------------------- control */
  play() {
    if (this.running || this.done) return;
    this.ui.style.display = 'none';
    this.impactDone = false; this.particles = []; this.lastT = 0;
    this.useAudio = this.initAudio();
    if (this.useAudio) { this.startAudio = this.AC.currentTime + 0.08; this.scoreAudio(this.startAudio); }
    this.startPerf = performance.now() + 80;
    this.running = true;
  }
  finish() {
    if (this.done) return;
    this.done = true; this.running = false;
    cancelAnimationFrame(this.raf);
    this.offs.forEach((off) => off()); this.offs = [];
    const ac = this.AC;
    this.AC = null;
    if (ac && this.master) {
      try { this.master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.3); } catch { /* contexto ya cerrado */ }
    }
    this.root.classList.add('out');
    setTimeout(() => {
      if (ac) ac.close().catch(() => {});
      this.root.remove();
      this.resolve();
    }, 320);
  }
}
