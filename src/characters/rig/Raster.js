/* Rasterizador por software: dibuja primitivas sobre un buffer Uint32 del
   tamano del sprite. Es JS puro (no toca el DOM), asi que es facil de probar. */

export class Raster {
  constructor(w, h) { this.w = w; this.h = h; this.buf = new Uint32Array(w * h); }
  clear() { this.buf.fill(0); }
  get(x, y) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.buf[y * this.w + x];
  }
  px(x, y, c, mask) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (mask !== undefined && this.buf[i] !== mask) return;
    this.buf[i] = c;
  }
  rect(x, y, w, h, c, mask) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, mask);
  }
  disc(cx, cy, r, c, mask) {
    if (r <= 0) return;
    if (r < 0.75) { this.px(cx, cy, c, mask); return; }
    const x0 = Math.round(cx - r), x1 = Math.round(cx + r);
    const y0 = Math.round(cy - r), y1 = Math.round(cy + r);
    const r2 = (r + 0.18) * (r + 0.18);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.px(x, y, c, mask);
      }
    }
  }
  capsule(x0, y0, x1, y1, r0, r1, c, mask) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.ceil(len * 2.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, c, mask);
    }
  }
  poly(pts, c, mask) {
    let minY = 1e9, maxY = -1e9;
    for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(this.h - 1, Math.ceil(maxY));
    const xs = [];
    for (let y = y0; y <= y1; y++) {
      xs.length = 0;
      const sy = y + 0.5;
      for (let i = 0, n = pts.length; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
      }
      if (!xs.length) continue;
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const sx = Math.round(xs[i]), ex = Math.round(xs[i + 1]);
        for (let x = sx; x <= ex; x++) this.px(x, y, c, mask);
      }
    }
  }
  /* contorno exterior de la silueta */
  outline(c) {
    const { w, h, buf } = this;
    const add = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (buf[y * w + x] !== 0) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push(y * w + x);
      }
    }
    for (const i of add) buf[i] = c;
  }
}
