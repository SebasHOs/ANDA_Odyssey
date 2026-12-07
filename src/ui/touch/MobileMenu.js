/* Menu del telefono (boton de tres rayas). En pantallas tactiles la cabecera y la
   barra inferior no caben, asi que sus botones se mudan a esta hoja: sigue
   habiendo un solo juego de botones, con los mismos ids y manejadores. */

import { canFullscreen, isFullscreen, toggleFullscreen } from '../device.js';

const KEEP_OPEN = ['btnZoomIn', 'btnZoomOut', 'btnFollow', 'mInfo', 'mPad'];   // ajustes que se tocan varias veces

export class MobileMenu {
  constructor(game, ui) {
    const $ = id => document.getElementById(id);
    this.root = $('menu');

    $('menuModes').append(...$('modeBar').children);
    $('menuTools').append(...$('toolBar').children);
    $('btnZoomReset').textContent = 'Zoom auto';
    game.show.scale = 3;                                          // showcase: el personaje cabe en pantalla
    $('showScale').value = 3;

    $('btnMenu').onclick = () => this.toggle();
    $('menuClose').onclick = () => this.close();
    this.root.addEventListener('click', e => {
      if (e.target === this.root) { this.close(); return; }       // toque fuera de la hoja
      const button = e.target.closest('button');
      if (button && !KEEP_OPEN.includes(button.id)) this.close();
    });

    $('mReset').onclick = () => game.input.press('r');
    $('mInfo').onclick = () => { $('hud').open = !$('hud').open; };
    $('mPad').onclick = () => {
      const folded = $('touch').classList.toggle('folded');
      game.touchControls.joystick.reset();
      $('mPad').setAttribute('aria-expanded', String(!folded));
      $('mPad').textContent = folded ? 'Mostrar mandos' : 'Ocultar mandos';
    };
    const full = $('mFull');
    if (canFullscreen()) {
      full.onclick = () => toggleFullscreen();
      document.addEventListener('fullscreenchange', () => full.classList.toggle('on', isFullscreen()));
    } else {
      full.remove();                                              // iPhone: el navegador no lo permite
    }

    // la tarjeta de ayuda y los dialogos se cierran o avanzan con un toque
    $('dlgText').addEventListener('click', () => ui.nextDialog());
  }
  toggle() { this.root.classList.toggle('show'); }
  close() { this.root.classList.remove('show'); }
}
