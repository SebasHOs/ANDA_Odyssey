/* El anfitrión: un ojo holográfico calculado píxel a píxel. No tiene nombre.
   Anillo exterior con segmentos y seis luces, anillos concéntricos, globo de cristal,
   iris con diafragma de nueve hojas y pupila que late con la voz. */
import { calm, clamp, mix } from './screen.js';

const TAU = Math.PI * 2, STEPS = 18;
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
//  oscuro → medio → claro → luz, sano y hackeado
const healthy = [[2, 5, 10], [8, 26, 44], [12, 70, 122], [34, 140, 208], [128, 214, 250], [240, 252, 255]];
const hacked = [[8, 1, 4], [42, 4, 14], [116, 6, 26], [206, 20, 44], [255, 104, 96], [255, 236, 224]];

export class Eye {
  constructor(size) {
    this.n = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.c = this.canvas.getContext('2d');
    this.img = this.c.createImageData(size, size);
    this.px = new Uint32Array(this.img.data.buffer);
    this.v = new Float32Array(size * size);
    this.r = new Float32Array(size * size);
    this.a = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size * 2 - 1, w = (y + 0.5) / size * 2 - 1, i = y * size + x;
      this.r[i] = Math.hypot(u, w) / 0.96;
      this.a[i] = Math.atan2(w, u);
    }
    this.lut = new Uint32Array(STEPS);
    this.gaze = [0, 0]; this.goal = [0, 0]; this.nextGaze = 0; this.blink = 0; this.nextBlink = 2;
  }
  palette(h) {
    for (let i = 0; i < STEPS; i++) {
      const p = i / (STEPS - 1) * (healthy.length - 1), k = Math.min(healthy.length - 2, Math.floor(p)), f = p - k;
      const [r, g, b] = [0, 1, 2].map(q => mix(mix(healthy[k][q], healthy[k + 1][q], f), mix(hacked[k][q], hacked[k + 1][q], f), h));
      this.lut[i] = 0xff000000 | b << 16 | g << 8 | r;
    }
  }
  /** t en segundos · level volumen de la voz 0-1 · hack corrupción 0-1 */
  draw(t, dt, level, hack) {
    const still = calm.matches, { n, r: R, a: A, v: V } = this;
    if (t > this.nextGaze) {
      this.goal = [(Math.random() - 0.5) * (0.16 + hack * 0.2), (Math.random() - 0.5) * (0.1 + hack * 0.16)];
      this.nextGaze = t + mix(1.6, 0.35, hack) + Math.random();
    }
    if (t > this.nextBlink) { this.blink = 1; this.nextBlink = t + 3 + Math.random() * 3; }
    this.blink = Math.max(0, this.blink - dt * 5);
    for (const k of [0, 1]) this.gaze[k] += (this.goal[k] - this.gaze[k]) * Math.min(1, dt * 12);
    const [gx, gy] = still ? [0, 0] : this.gaze;
    const spin = still ? 0 : t * (0.12 + hack * 1.1), blades = still ? 0.4 : t * (0.18 + hack * 1.7);
    const pupil = mix(0.175 + level * 0.065, 0.07 + level * 0.03, hack), lid = Math.sin(this.blink * Math.PI) * 0.62 + hack * 0.16;
    const glow = 0.62 + level * 0.38;

    for (let i = 0; i < V.length; i++) {
      const r = R[i], a = A[i];
      let v;
      if (r > 1) { V[i] = -1; continue; }
      if (r > 0.845) {                                   // anillo exterior
        v = 0.1 + (r > 0.985 ? 0.16 : 0);
        const q = a - spin * 0.35, seg = ((q / TAU * 12) % 1 + 1) % 1;
        if (r > 0.895 && r < 0.945 && seg > 0.22 && seg < 0.72) v = 0.3 + level * 0.22;
        if (r > 0.958 && r < 0.98 && ((q / TAU * 60) % 1 + 1) % 1 < 0.14) v = 0.3;
        const d = ((q / TAU * 6 + 0.25) % 1 + 1) % 1 - 0.5, dot = Math.hypot(d * TAU / 6 * 0.94, r - 0.935);
        if (dot < 0.085) v = Math.max(v, 0.95 * glow * (1 - dot / 0.085) + (dot < 0.024 ? 0.6 : 0));
      } else if (r > 0.735) {                            // anillos concéntricos
        const k = (r - 0.735) / 0.11 * 4 % 1;
        v = k < 0.5 ? 0.34 + level * 0.12 + 0.07 * Math.sin(a * 2 + spin) : 0.13;
      } else {                                           // globo e iris
        const x = r * Math.cos(a), y = r * Math.sin(a), ix = x - gx * 0.9, iy = y - gy * 0.9 - 0.02;
        const ir = Math.hypot(ix, iy), limit = 0.6 - lid;
        v = 0.02 + 0.07 * (1 - r / 0.735);
        if (ir < 0.43) {
          const ia = Math.atan2(iy, ix), sector = (((ia + ir * 2.1 + blades) / TAU * 9) % 1 + 1) % 1;
          const fiber = 0.06 * Math.sin(ia * 47 + Math.sin(ia * 13) * 2);
          v = 0.5 - 0.5 * Math.abs(ir - 0.27) + fiber + sector * 0.16 - (sector < 0.07 ? 0.22 : 0) + level * 0.12;
          v *= clamp((0.43 - ir) * 9 + 0.25);
          if (Math.abs(ir - 0.385) < 0.006 || (ir > 0.3 && ((ia / TAU * 48) % 1 + 1) % 1 < 0.1)) v += 0.13;
          if (ir < pupil) v = ir < 0.022 ? 0.62 : ir < 0.04 ? 0.25 : 0.005;
          else if (ir < pupil + 0.018) v = 0.86;
        }
        if (Math.abs(r - 0.655) < 0.016 && a > 0.16 && a < 1.15) v = Math.max(v, 0.3);       // reflejos del cristal
        const ex = (x + 0.24) * 0.86 - (y + 0.3) * 0.5, ey = (x + 0.24) * 0.5 + (y + 0.3) * 0.86;
        if ((ex / 0.27) ** 2 + (ey / 0.15) ** 2 < 1) v += 0.07 - ex * 0.12;
        if (Math.hypot(x + 0.39, y + 0.36) < 0.036) v = 1;
        if (Math.abs(y) > limit) v = Math.abs(Math.abs(y) - limit) < 0.018 ? 0.36 : 0.09 + 0.04 * (Math.abs(y) - limit);   // párpados
      }
      V[i] = v;
    }
    this.palette(hack);
    // Cuantizado con tramado y, al corromperse, franjas desplazadas.
    const cut = still ? 0 : hack * 0.7, seed = Math.floor(t * 7);
    for (let y = 0; y < n; y++) {
      const band = Math.floor(y / 5) * 17.3 + seed * 3.1, noise = Math.sin(band) * 43758.5 % 1, shift = Math.abs(noise) < cut * 0.45 ? Math.round(noise * 46 * hack) : 0;
      for (let x = 0; x < n; x++) {
        const from = x + shift, v = from < 0 || from >= n ? -1 : V[y * n + from];
        this.px[y * n + x] = v < 0 ? 0 : this.lut[clamp(Math.round(v * (STEPS - 1) + bayer[(y & 3) * 4 + (x & 3)] * 0.8), 0, STEPS - 1)];
      }
    }
    this.c.putImageData(this.img, 0, 0);
  }
}

/** Lluvia de caracteres de fondo. Un solo lienzo pequeño a 12 cuadros por segundo. */
export class Rain {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'jv-rain';
    this.c = this.canvas.getContext('2d');
    this.drops = []; this.wait = 0;
  }
  draw(dt, hack) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 1 / 12;
    const { canvas, c } = this, w = Math.ceil(canvas.clientWidth / 2), h = Math.ceil(canvas.clientHeight / 2);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; this.drops = Array.from({ length: Math.ceil(w / 9) }, () => Math.random() * h / 9); }
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.17)'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; c.font = '10px VT323, monospace';
    c.fillStyle = `rgb(${mix(70, 230, hack)},${mix(190, 24, hack)},${mix(220, 48, hack)})`;
    this.drops.forEach((y, i) => {
      c.fillText(String.fromCharCode(33 + Math.random() * 90), i * 9, y * 9);
      this.drops[i] = y * 9 > h && Math.random() > 0.95 ? 0 : y + 1;
    });
  }
}
