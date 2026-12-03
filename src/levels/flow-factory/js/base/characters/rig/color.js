/* Colores empaquetados en Uint32 (ABGR, little-endian) para escribir directo
   en el buffer del rasterizador. Una "rampa" es { d: sombra, b: base, l: luz }. */

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
export function ramp(d, b, l) { return { d: rgb(d), b: rgb(b), l: rgb(l) }; }
export function mul(c, f) {
  const r = Math.min(255, (c & 255) * f) | 0;
  const g = Math.min(255, ((c >> 8) & 255) * f) | 0;
  const b = Math.min(255, ((c >> 16) & 255) * f) | 0;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
export function dim(p, f) { return { d: mul(p.d, f), b: mul(p.b, f), l: mul(p.l, f) }; }
