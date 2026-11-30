/* Lienzo principal: resolución interna ajustada a la vista (nearest-neighbor) y sombras. */

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.vw = 0; this.vh = 0;
  }
  resize(zoom, bufferZoom = zoom) {
    const host = this.canvas.parentElement;
    const w = host.clientWidth, h = host.clientHeight;
    this.vw = Math.max(1, Math.round(w / zoom));
    this.vh = Math.max(1, Math.round(h / zoom));
    // Se reutiliza el mismo búfer durante la transición entre dos niveles.
    const bw = Math.max(1, Math.round(w / bufferZoom)), bh = Math.max(1, Math.round(h / bufferZoom));
    if (this.canvas.width !== bw) this.canvas.width = bw;
    if (this.canvas.height !== bh) this.canvas.height = bh;
    this.ctx.setTransform(bw / this.vw, 0, 0, bh / this.vh, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }
  shadow(ctx, x, y, w, a) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#0A0910';
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
