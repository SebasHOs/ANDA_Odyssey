/* ============================================================================
   ENTRADA: teclado y controles tactiles con la misma interfaz que el
   InputManager del juego base (down / press / setMove / onKey / enabled), de
   modo que el Player del juego base funciona sin cambios.
   A diferencia del original, este se puede liberar con dispose().
   ========================================================================== */

import { VirtualJoystick, tapFeedback } from './base.js';

const RUN_ON = 0.86, RUN_OFF = 0.70, SECTOR = 0.38;      // mismos umbrales que el juego base

export class Input {
  constructor() {
    this.keys = Object.create(null);
    this.virtual = Object.create(null);
    this.enabled = true;
    this.onKey = null;
    this.offs = [];
    const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); this.offs.push(() => target.removeEventListener(type, fn, opts)); };
    on(window, 'keydown', e => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
      if (!this.keys[k] && !e.repeat && this.onKey) this.onKey(k);
      this.keys[k] = true;
    });
    on(window, 'keyup', e => { this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
    on(window, 'blur', () => { this.keys = Object.create(null); });
  }
  down(...ks) { return this.enabled && ks.some(k => !!this.keys[k] || !!this.virtual[k]); }
  setMove(dx, dy, run) { const v = this.virtual; v.a = dx < 0; v.d = dx > 0; v.w = dy < 0; v.s = dy > 0; v.Shift = !!run; }
  /** pulsacion de un boton tactil: mismo camino que una tecla */
  press(k) { if (this.onKey) this.onKey(k); }
  clear() { this.keys = Object.create(null); this.setMove(0, 0, false); }

  /** conecta joystick y botones tactiles (elementos ya creados por la interfaz) */
  bindTouch(zone, stick, buttons) {
    let running = false;
    this.joystick = new VirtualJoystick(zone, stick, ({ x, y, force }) => {
      if (!force) { running = false; this.setMove(0, 0, false); }
      else {
        const len = Math.hypot(x, y), nx = x / len, ny = y / len;
        running = force >= (running ? RUN_OFF : RUN_ON);
        this.setMove(nx > SECTOR ? 1 : nx < -SECTOR ? -1 : 0, ny > SECTOR ? 1 : ny < -SECTOR ? -1 : 0, running);
      }
      stick.classList.toggle('run', running);
    });
    buttons.forEach(el => {
      const up = () => el.classList.remove('down');
      el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('down'); tapFeedback(); this.press(el.dataset.key); });
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
    });
  }
  releaseTouch() { if (this.joystick) this.joystick.reset(); }
  dispose() { this.offs.forEach(f => f()); this.offs = []; this.onKey = null; }
}
