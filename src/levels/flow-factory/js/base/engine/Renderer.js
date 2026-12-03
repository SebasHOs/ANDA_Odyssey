/* Lienzo principal: resolucion interna por zoom entero (nearest-neighbor) y sombras. */

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.vw = 0; this.vh = 0;
  }
  resize(zoom) {
    const host = this.canvas.parentElement;
    const cw = host.clientWidth, chh = host.clientHeight;
    const vw = Math.max(240, Math.floor(cw / zoom));
    const vh = Math.max(160, Math.floor(chh / zoom));
    this.vw = vw; this.vh = vh;
    this.canvas.width = vw; this.canvas.height = vh;
    this.canvas.style.width = (vw * zoom) + 'px';
    this.canvas.style.height = (vh * zoom) + 'px';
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
