/* Joystick virtual flotante: la base salta al punto donde cae el pulgar dentro
   de su zona y vuelve a su sitio al soltar. Solo traduce el gesto a un vector;
   no sabe nada del juego.

   onChange recibe { x, y, force }: x e y en [-1, 1] (y positivo = abajo) y
   force en [0, 1] (0 = suelto o dentro de la zona muerta). */

import { clamp } from '../../utils/math.js';

const IDLE = { x: 0, y: 0, force: 0 };

export class VirtualJoystick {
  /**
   * @param {HTMLElement} zone   area que captura el pulgar
   * @param {HTMLElement} stick  ancla visual; debe contener un hijo .knob
   * @param {(state: { x: number, y: number, force: number }) => void} onChange
   * @param {{ radius?: number, deadZone?: number }} [options]
   */
  constructor(zone, stick, onChange, { radius = 44, deadZone = 0.22 } = {}) {
    this.zone = zone;
    this.stick = stick;
    this.knob = stick.querySelector('.knob');
    this.onChange = onChange;
    this.radius = radius;          // recorrido maximo de la perilla (px)
    this.deadZone = deadZone;      // fraccion del radio que se ignora
    this.pointer = null;           // dedo que lo esta usando (permite multitactil)
    this.origin = { x: 0, y: 0 };

    zone.addEventListener('pointerdown', e => this.start(e));
    zone.addEventListener('pointermove', e => this.move(e));
    zone.addEventListener('pointerup', e => this.end(e));
    zone.addEventListener('pointercancel', e => this.end(e));
    zone.addEventListener('contextmenu', e => e.preventDefault());
  }

  start(e) {
    if (this.pointer !== null) return;
    e.preventDefault();
    this.pointer = e.pointerId;
    try { this.zone.setPointerCapture(e.pointerId); } catch (err) { /* puntero ya liberado */ }
    const z = this.zone.getBoundingClientRect();
    const margin = this.radius + 14;                 // la base no se sale de la zona
    this.origin = {
      x: clamp(e.clientX, z.left + margin, Math.max(z.left + margin, z.right - margin)),
      y: clamp(e.clientY, z.top + margin, Math.max(z.top + margin, z.bottom - margin))
    };
    this.stick.style.left = (this.origin.x - z.left) + 'px';
    this.stick.style.top = (this.origin.y - z.top) + 'px';
    this.stick.style.bottom = 'auto';
    this.stick.classList.add('active');
    this.move(e);
  }

  move(e) {
    if (e.pointerId !== this.pointer) return;
    let dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y;
    const len = Math.hypot(dx, dy), R = this.radius;
    if (len > R) { dx *= R / len; dy *= R / len; }
    this.knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    const force = Math.min(1, len / R);
    this.onChange(force < this.deadZone ? IDLE : { x: dx / R, y: dy / R, force });
  }

  end(e) {
    if (e.pointerId !== this.pointer) return;
    this.reset();
  }

  /* suelta el joystick (tambien lo llama el juego cuando retira el control al jugador) */
  reset() {
    if (this.pointer === null) return;
    try { this.zone.releasePointerCapture(this.pointer); } catch (err) { /* ya liberado */ }
    this.pointer = null;
    this.knob.style.transform = '';
    this.stick.style.left = this.stick.style.top = this.stick.style.bottom = '';
    this.stick.classList.remove('active');
    this.onChange(IDLE);
  }
}
