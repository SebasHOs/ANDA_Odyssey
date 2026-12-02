/* La horda del test. Cada robot vive en metros dentro de la sala de clinica-fondo.webp y avanza por la perspectiva real
   de esa imagen. Los más cercanos se asoman por los bordes y miran hacia el centro. */
import { calm, clamp, ease, load, loop, mix, PixelScreen, sprite, Tints } from './screen.js';

const files = ['clinica-fondo.webp', 'robot-mira.png', 'robot-mira-alerta.png', 'robot-amenaza.png', 'robot-rostro.png', 'robot-rostro-alerta.png', 'robot-ataque.png', 'mano-robot.png', 'puerta-metal.webp'];
export const preloadExam = () => load(files);

const FOCAL = 0.92, EYE = 1.62;                        // cámara con la que se generó el fondo
/* ray es la dirección en la que se acerca: un punto fijo de la pantalla a cada lado de la tarjeta. */
const body = i => ({ side: i % 2 ? 1 : -1, ray: i * 0.618 % 1, far: 4.6 + (i * 0.41 % 1) * 5.2, z: 14.4, beat: i * 1.7, lunge: 0 });

/* Puestos en los bordes: x, y, escala, giro. Con tall el espacio se pierde arriba y abajo. */
const wideEdges = [[0, 1.02, 1.25, 0.16], [1, 1.02, 1.3, -0.18], [-0.02, 0.78, 1.12, 0.34], [1.02, 0.74, 1.12, -0.36], [0.13, 0, 0.95, 2.95], [0.87, 0, 0.95, -2.9], [0.10, 1.06, 1.55, 0.1], [0.90, 1.07, 1.55, -0.1], [0.5, 0, 0.8, 3.14], [0, 0.34, 0.9, 0.6]];
const tallEdges = [[0.06, 1.0, 0.95, 0.12], [0.94, 1.0, 1.0, -0.12], [0.5, 1.03, 0.95, 0], [0.2, 0, 0.72, 2.95], [0.8, 0, 0.72, -2.95], [0, 0.86, 0.85, 0.4], [1, 0.84, 0.85, -0.4], [0.5, 0, 0.7, 3.14], [0.28, 1.06, 1.15, 0.05], [0.72, 1.06, 1.15, -0.05]];

export class Horde {
  /** mask: bits al azar guardados en la partida. Deciden quién tiene ojos rojos o pose de ataque. */
  constructor(host, mask, audio) {
    this.screen = new PixelScreen(host);
    this.mask = mask; this.audio = audio;
    this.clear = 0.5;                                  // fracción del ancho que tapa la tarjeta
    this.bodies = []; this.edges = [];
    this.answered = 0; this.hits = 0; this.art = new Tints(); this.next = 4;
    load(files);
    this.stop = loop((dt, t) => this.draw(dt, t), 40);
  }
  hostile(i) { return Boolean(this.mask & 1 << i % 30); }
  /** answered 0-5 acerca a todos. hits agrega robots a los bordes. instant evita la animación al recargar. */
  set(answered, hits, instant = false) {
    const grew = answered > this.answered || hits > this.hits;
    this.answered = answered; this.hits = hits;
    while (this.bodies.length < Math.min(20, 5 + answered * 3)) this.bodies.push(body(this.bodies.length));
    while (this.edges.length < Math.min(10, hits * 2 + (answered > 2 ? 1 : 0))) this.edges.push({ in: 0 });
    if (instant) { this.bodies.forEach(b => { b.z = this.goal(b); }); this.edges.forEach(e => { e.in = 1; }); }
    else if (grew) this.audio.servo(0.05);
  }
  goal(b) { return Math.max(2 + b.beat % 1.5, b.far - this.answered * 0.95); }
  tint(name, amount) {
    return this.art.get(name, 1, '#22343a', amount);
  }
  draw(dt, t) {
    const s = this.screen, { c } = s;
    s.fit();
    const { w, h } = s, still = calm.matches;
    c.fillStyle = '#9fb0b2'; c.fillRect(0, 0, w, h);
    const tall = h > w, mid = Math.round(h * (tall ? 0.66 : 0.5)), bg = s.cover(sprite('clinica-fondo.webp'), { zoom: 1.02, y: mid });
    if (!bg) return;
    const f = FOCAL * bg.h, reach = w / 2 / f;
    // De vez en cuando uno se lanza un paso hacia el jugador.
    this.next -= dt;
    if (this.next < 0 && this.answered) {
      this.next = mix(5, 1.8, this.answered / 5) + Math.random() * 2;
      const near = this.bodies.filter(b => b.z < 9), b = near[Math.floor(Math.random() * near.length)];
      if (b && !still) { b.lunge = 1; this.audio.thud(0.1 + this.answered * 0.03); }
    }
    for (const b of this.bodies) {
      b.z += clamp(this.goal(b) - b.z, -dt * (1.1 + this.answered * 0.35), dt);
      b.lunge = Math.max(0, b.lunge - dt * 1.5);
    }
    for (const [i, b] of [...this.bodies.entries()].sort((p, q) => q[1].z - p[1].z)) {
      const z = b.z - Math.sin(b.lunge * Math.PI) * 1.1, scale = 1.84 * f / z / 168, red = this.hostile(i);
      const walking = b.z - this.goal(b) > 0.05, name = red && b.z < 8 ? (i % 3 ? 'robot-amenaza.png' : 'robot-mira-alerta.png') : red ? 'robot-mira-alerta.png' : 'robot-mira.png';
      const step = still ? 0 : walking ? Math.sin(t * 7 + b.beat) * 0.05 : Math.sin(t * 0.9 + b.beat) * 0.012;
      const x = w / 2 + b.side * Math.min(3.6, z * reach * (tall ? mix(0.12, 0.92, b.ray) : mix(clamp(this.clear + 0.08, 0.5, 0.88), 1.02, b.ray))) * f / z, y = mid + EYE * f / z;
      c.globalAlpha = 0.22; c.fillStyle = '#0c191d'; c.fillRect(Math.round(x - 26 * scale), Math.round(y - 3 * scale), Math.round(52 * scale), Math.max(1, Math.round(6 * scale))); c.globalAlpha = 1;
      s.put(this.tint(name, Math.round(clamp(z / 15) * 4) / 8), x, y, scale, { flip: b.side > 0, turn: step });
    }
    // Los bordes se cierran con cada acierto.
    const wide = w > h, spots = wide ? wideEdges : tallEdges, squeeze = this.hits * (wide ? 0.012 : 0.008);
    this.edges.forEach((e, i) => {
      e.in = Math.min(1, e.in + dt * 1.4);
      const [x, y, scale, turn] = spots[i], k = 1 - ease(e.in), side = x < 0.5 ? -1 : x > 0.5 ? 1 : 0, red = this.hostile(i + 7);
      const breath = still ? 0 : Math.sin(t * 1.7 + i * 1.9), hang = Math.abs(turn) > 2;
      s.put(this.tint(red ? 'robot-rostro-alerta.png' : 'robot-rostro.png', 0.25), w * (x - side * squeeze) + side * k * 120, h * y + (hang ? -18 - k * 120 : 34 + k * 60) + breath * 2,
        scale * (1 + breath * 0.008), { turn: hang ? turn : turn + breath * 0.012, flip: side > 0, top: false });
    });
    const g = c.createRadialGradient(w / 2, mid, Math.min(w, h) * 0.3, w / 2, mid, Math.hypot(w, h) * 0.56), dark = 0.2 + this.answered * 0.12;
    g.addColorStop(0, 'rgba(6,14,17,0)'); g.addColorStop(1, 'rgba(4,9,12,' + dark + ')');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
}

/** Ataque frontal del final. resolve() al quedar la boca sobre la pantalla. */
export function attack(host) {
  const s = new PixelScreen(host, 'fin-canvas fin-front'), img = sprite('robot-ataque.png');
  const stop = loop((dt, t) => {
    s.fit();
    const { c, w, h } = s, still = calm.matches, whole = h / 250, bite = Math.max(w / 215, h / 210);
    // Primero la cara entera, de golpe. Luego se abalanza hasta que solo queda la boca.
    const k = clamp((t - 0.3) / 0.26), scale = still ? whole : mix(whole * mix(0.55, 1, clamp(t / 0.09)), bite, k ** 2) * (1 + Math.max(0, t - 0.56) * 0.07 + Math.sin(t * 9) * 0.012);
    c.fillStyle = '#070102'; c.fillRect(0, 0, w, h);
    const shake = still ? 0 : Math.max(0, 1 - t / 1.1) * 6, focus = still ? 0.42 : mix(0.42, 0.60, k);
    c.globalAlpha = still ? clamp(t / 0.3) : 1;
    s.put(img, w / 2 + Math.sin(t * 61) * shake, h * 0.5 + scale * img.height * (1 - focus) + Math.cos(t * 53) * shake, scale);
    c.globalAlpha = 1;
  }, 45);
  return () => { stop(); s.canvas.remove(); };
}
