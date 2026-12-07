/* Entrada del jugador: teclado fisico y entrada virtual (controles tactiles).
   El resto del juego solo pregunta down(...teclas) y recibe onKey(tecla); no
   sabe si la orden vino de una tecla o de un dedo. */

export class InputManager {
  constructor() {
    this.keys = Object.create(null);
    this.pressed = Object.create(null);
    this.virtual = Object.create(null);     // teclas "mantenidas" por los controles tactiles
    this.onKey = null;
    this.enabled = true;
    const typing = e => {
      const t = e.target;
      return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    };
    window.addEventListener('keydown', e => {
      if (typing(e) || !this.enabled) return;
      if (e.key === ' ' && e.target.closest?.('summary,button')) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) >= 0) e.preventDefault();
      if ((k === 'e' || k === 'h') && e.repeat) return;
      if (!this.keys[k]) this.pressed[k] = true;
      this.keys[k] = true;
      if (this.onKey) this.onKey(k);
    });
    window.addEventListener('keyup', e => {
      if (typing(e)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys[k] = false;
    });
    window.addEventListener('blur', () => { this.keys = Object.create(null); });
  }
  down(...ks) { return this.enabled && ks.some(k => !!this.keys[k] || !!this.virtual[k]); }
  consume(k) { const v = !!this.pressed[k]; this.pressed[k] = false; return v; }
  endFrame() { this.pressed = Object.create(null); }

  /* ------------------------------------------------- entrada virtual */
  /** Direccion del joystick: dx, dy en {-1, 0, 1} (dy positivo = abajo) y si corre. */
  setMove(dx, dy, run) {
    const v = this.virtual;
    v.a = dx < 0; v.d = dx > 0; v.w = dy < 0; v.s = dy > 0; v.Shift = !!run;
  }
  /** Pulsacion de un boton tactil: sigue el mismo camino que una tecla. */
  press(k) {
    if (!this.enabled) return;
    this.pressed[k] = true;
    if (this.onKey) this.onKey(k);
  }
}
