/* Lienzo de baja resolución y carga de sprites para las escenas del final. */
import { art } from './view.js';

export const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);

/** Carga imágenes de assets/final/. Un sprite ausente deja un hueco y la escena continúa. */
const images = new Map();
export function sprite(file) {
  if (!images.has(file)) {
    const img = new Image();
    img.src = art(file);
    images.set(file, img);
  }
  return images.get(file);
}
export const load = files => Promise.all(files.map(f => sprite(f).decode().catch(() => {})));
const ready = img => img && (img.width && img.complete !== false) && img.naturalWidth !== 0;

/* El píxel lógico ocupa un número entero de píxeles físicos, así la cuadrícula nunca se deforma. */
export class PixelScreen {
  constructor(host, cls = 'fin-canvas', alpha = false) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = cls;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.c = this.canvas.getContext('2d', { alpha });
    host.append(this.canvas);
    this.fit();
  }
  fit() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, dpr = window.devicePixelRatio || 1;
    const wide = w > h;
    const k = Math.max(1, Math.round(Math.min(w / (wide ? 480 : 205), h / (wide ? 262 : 400)) * dpr));
    if (this.k === k / dpr && this.w === Math.ceil(w / this.k) && this.h === Math.ceil(h / this.k)) return false;
    this.k = k / dpr;                                   // px de CSS por píxel lógico
    this.w = this.canvas.width = Math.ceil(w / this.k);
    this.h = this.canvas.height = Math.ceil(h / this.k);
    this.canvas.style.width = this.w * this.k + 'px';
    this.canvas.style.height = this.h * this.k + 'px';
    this.c.imageSmoothingEnabled = false;
    return true;
  }
  /** Posición del puntero en píxeles lógicos. */
  at(e) {
    const r = this.host.getBoundingClientRect();
    return [(e.clientX - r.left) / this.k, (e.clientY - r.top) / this.k];
  }
  /** Dibuja con ancla en el centro inferior. */
  put(img, x, y, scale = 1, { flip = false, turn = 0, alpha = 1, top = false } = {}) {
    if (!ready(img)) return;
    const c = this.c, w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    if (!flip && !turn && alpha === 1) { c.drawImage(img, Math.round(x - w / 2), Math.round(top ? y : y - h), w, h); return; }
    c.save();
    c.globalAlpha = alpha;
    c.translate(Math.round(x), Math.round(y));
    if (turn) c.rotate(turn);
    if (flip) c.scale(-1, 1);
    c.drawImage(img, Math.round(-w / 2), top ? 0 : -h, w, h);
    c.restore();
  }
  /** Busto anclado al centro de la cara (a tres décimas de su altura), para poder girarlo sin que se vaya de cuadro. */
  face(img, x, y, scale, { turn = 0, flip = false, alpha = 1 } = {}) {
    if (!ready(img)) return;
    const c = this.c, w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    c.save();
    c.globalAlpha = alpha;
    c.translate(Math.round(x), Math.round(y));
    if (turn) c.rotate(turn);
    if (flip) c.scale(-1, 1);
    c.drawImage(img, Math.round(-w / 2), Math.round(-h * 0.3), w, h);
    c.restore();
  }
  /** Cubre el lienzo. fy indica qué altura de la imagen queda en la línea y. */
  cover(img, { fy = 0.5, y = this.h / 2, zoom = 1, dx = 0 } = {}) {
    if (!ready(img)) return null;
    const s = Math.max(this.w / img.width, y / (fy * img.height), (this.h - y) / ((1 - fy) * img.height)) * zoom;
    const w = img.width * s, h = img.height * s;
    this.c.drawImage(img, Math.round(this.w / 2 - w / 2 + dx), Math.round(y - h * fy), Math.ceil(w), Math.ceil(h));
    return { w, h, s };
  }
}

/* Copia reducida y teñida de un sprite. Se prepara una vez y luego solo se copia en pantalla. fade desvanece la base. */
function tinted(img, scale, color, amount, fade) {
  if (!ready(img)) return null;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.width * scale));
  cv.height = Math.max(1, Math.round(img.height * scale));
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = scale < 0.7;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = amount;
  c.fillStyle = color;
  c.fillRect(0, 0, cv.width, cv.height);
  if (fade) {
    const g = c.createLinearGradient(0, cv.height * 0.68, 0, cv.height * 0.97);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.fillStyle = g;
    c.fillRect(0, 0, cv.width, cv.height);
  }
  return cv;
}

/** Guarda copias teñidas. Un sprite que aún no carga no se guarda: se vuelve a intentar en el siguiente cuadro. */
export class Tints {
  constructor() { this.map = new Map(); }
  get(file, scale, color, amount, fade = false) {
    const key = file + scale.toFixed(2) + color + amount.toFixed(2) + fade;
    if (!this.map.has(key)) {
      const copy = tinted(sprite(file), scale, color, amount, fade);
      if (!copy) return null;
      this.map.set(key, copy);
    }
    return this.map.get(key);
  }
}

/** Bucle de dibujo con tope de cuadros. Se detiene solo con la pestaña oculta. */
export function loop(draw, fps = 40) {
  let id = 0, last = 0, time = 0;
  const gap = 1000 / fps - 3;
  function tick(now) {
    id = requestAnimationFrame(tick);
    if (document.hidden) { last = 0; return; }
    if (last && now - last < gap) return;
    const dt = last ? Math.min(0.08, (now - last) / 1000) : 0;
    last = now; time += dt;
    draw(dt, time);
  }
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
