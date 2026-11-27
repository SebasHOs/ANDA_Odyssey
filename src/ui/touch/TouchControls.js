/* Controles tactiles: joystick a la izquierda y botones de accion a la derecha.

   No contienen logica de juego: traducen los gestos a la misma entrada que el
   teclado (InputManager), asi que cada modo responde igual con dedos o teclas.

     joystick ............ mover en 8 direcciones (W A S D)
     joystick a fondo .... correr (Shift)
     botones [data-key] .. pulsacion de esa tecla (E, espacio, 1, 2, 3, 4)       */

import { tapFeedback } from '../device.js';
import { VirtualJoystick } from './VirtualJoystick.js';

const RUN_ON = 0.86, RUN_OFF = 0.70;   // histeresis para que correr no parpadee en el limite
const SECTOR = 0.38;                   // ~sin(22.5°): divide el circulo en 8 sectores iguales

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('touch');
    this.stick = document.getElementById('joy');
    this.running = false;
    this.state = '';
    const zone = document.getElementById('joyZone');
    this.joystick = new VirtualJoystick(zone, this.stick, s => this.onStick(s));
    zone.addEventListener('pointerdown', () => game.ui.hideHelp());
    this.root.querySelectorAll('[data-key]').forEach(el => this.bindButton(el));
  }

  onStick({ x, y, force }) {
    const input = this.game.input;
    if (!force) {
      this.running = false;
      input.setMove(0, 0, false);
    } else {
      const len = Math.hypot(x, y), nx = x / len, ny = y / len;
      this.running = force >= (this.running ? RUN_OFF : RUN_ON);
      input.setMove(nx > SECTOR ? 1 : nx < -SECTOR ? -1 : 0, ny > SECTOR ? 1 : ny < -SECTOR ? -1 : 0, this.running);
    }
    this.stick.classList.toggle('run', this.running);
  }

  bindButton(el) {
    const release = () => el.classList.remove('down');
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.classList.add('down');
      tapFeedback();
      const ui = this.game.ui, key = el.dataset.key;
      ui.hideHelp();
      // con un dialogo abierto, el boton de accion pasa a la linea siguiente
      if (key === 'e' && ui.dialogOpen() && this.game.input.enabled) { ui.nextDialog(); return; }
      this.game.input.press(key);
    });
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* una vez por fotograma: muestra u oculta los controles segun lo que pasa en el juego */
  update() {
    const g = this.game;
    const playing = g.input.enabled && g.mode !== 'cine';        // el jugador tiene el control
    const pad = playing && g.mode !== 'showcase';                // hay personaje que mover
    const canInteract = pad && (g.mode === 'world' ? !!g.interaction.near : g.ui.hintActive);
    const state = g.mode + '|' + playing + '|' + pad + '|' + canInteract;
    if (state === this.state) return;                            // el DOM solo se toca si algo cambia
    this.state = state;
    document.body.classList.toggle('playing', playing);
    this.root.classList.toggle('off', !pad);
    this.root.classList.toggle('can', canInteract);              // resalta el boton E
    this.root.dataset.mode = g.mode;                             // botones propios de cada modo
    if (!pad) this.joystick.reset();
  }
}
