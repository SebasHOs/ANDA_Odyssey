/* Lienzos internos (off-screen) para pre-renderizar sprites y fondos. */

/**
 * Crea un canvas con suavizado desactivado (pixel-perfect).
 * @returns {{ c: HTMLCanvasElement, x: CanvasRenderingContext2D }}
 */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return { c, x };
}
