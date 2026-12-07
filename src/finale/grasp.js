/* Manos de metal que sujetan al jugador, no a la tarjeta. Viven en un lienzo transparente por encima de todo:
   salen de los bordes de la vista, se cierran con cada pregunta y aprietan conforme se acaba el tiempo. */
import { calm, clamp, ease, loop, mix, PixelScreen, sprite } from './screen.js';

/* mano-cara.png: tres cuadros (abierta, a medias, cerrada), dedos hacia arriba. cx, cy es el centro de la palma. */
const HAND = { w: 200, h: 250, cx: 100, cy: 145, frames: 3 };
/* [x, y, ángulo, escala, nivel en que llega, espejo]. Nivel 1 rostro, 2 cuello, 3 frente. */
const wide = [[-0.02, 0.50, 1.50, 0.86, 1, 0], [1.02, 0.55, -1.50, 0.86, 1, 1], [0.09, 1.21, 0.34, 0.95, 2, 0], [0.935, 1.23, -0.32, 0.95, 2, 1], [0.15, -0.23, 2.66, 0.8, 3, 1], [0.85, -0.23, -2.66, 0.8, 3, 0]];
const tall = [[-0.12, 0.80, 1.05, 0.66, 1, 0], [1.12, 0.84, -1.05, 0.66, 1, 1], [0.26, 1.06, 0.16, 0.74, 2, 0], [0.76, 1.07, -0.16, 0.74, 2, 1], [0.22, -0.05, 2.85, 0.56, 3, 1], [0.80, -0.05, -2.85, 0.56, 3, 0]];

export class Grasp {
  constructor(host) {
    this.screen = new PixelScreen(host, 'fin-canvas ex-grasp', true);
    this.level = 0; this.agony = 0; this.squeeze = 0;
    this.reach = wide.map(() => 0);
    this.stop = loop((dt, t) => this.draw(dt, t), 34);
  }
  /** level 0-3: cuántas manos. instant evita la animación al recargar. */
  set(level, instant) { this.level = level; if (instant) this.reach = wide.map(h => Number(h[4] <= level)); }
  draw(dt, t) {
    const s = this.screen, { c } = s, still = calm.matches;
    s.fit();
    const { w, h } = s, spots = w > h ? wide : tall, img = sprite('mano-cara.png');
    c.clearRect(0, 0, w, h);
    this.squeeze += (this.agony - this.squeeze) * Math.min(1, dt * 2.2);
    const press = this.squeeze, total = this.level / 3;
    if (this.level) {                                                       // la vista se cierra en túnel
      const g = c.createRadialGradient(w / 2, h / 2, Math.hypot(w, h) * mix(0.36, 0.23, press), w / 2, h / 2, Math.hypot(w, h) * 0.53);
      g.addColorStop(0, 'rgba(12,0,2,0)'); g.addColorStop(1, 'rgba(12,0,2,' + mix(0.35, 0.96, clamp(total * 0.5 + press * 0.6)) + ')');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    if (!img.naturalWidth) return;
    spots.forEach(([x, y, angle, scale, at, mirror], i) => {
      const k = this.reach[i] = still ? Number(at <= this.level) : clamp(this.reach[i] + (at <= this.level ? dt * 2.4 : -dt * 2));
      if (!k) return;
      const shake = still ? 0 : press * 1.6 + 0.3, pull = still ? 0 : Math.sin(t * 1.9 + i * 1.7) * 2;
      const away = (1 - ease(k)) * 170 - press * (w > h ? 13 : 9) + pull;   // sale del borde y aprieta hacia el centro
      const frame = k < 0.75 ? 0 : press > 0.5 + i * 0.05 ? 2 : 1;
      c.save();
      c.translate(Math.round(x * w - Math.sin(angle) * away + Math.sin(t * 37 + i * 9) * shake), Math.round(y * h + Math.cos(angle) * away + Math.cos(t * 43 + i * 5) * shake));
      c.rotate(angle); c.scale(mirror ? -scale : scale, scale);
      c.drawImage(img, frame * HAND.w, 0, HAND.w, HAND.h, -HAND.cx, -HAND.cy, HAND.w, HAND.h);
      c.restore();
    });
  }
  remove() { this.stop(); this.screen.canvas.remove(); }
}
