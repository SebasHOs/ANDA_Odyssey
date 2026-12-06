/* AJUSTES · volumen, silencio, pantalla completa y animaciones.
   Cada control escribe en `settings`, que guarda en el navegador y avisa al bus de audio:
   el cambio se oye al momento y sigue puesto al recargar. */

import { settings, DEFAULTS } from '../../../services/settings.js';

const PERCENT = (v) => Math.round(v * 100) + ' %';

export const settingsPanel = {
  id: 'settings',
  title: 'Ajustes',
  subtitle: 'Se guardan en este navegador',

  render(host, menu) {
    const fullscreenOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    host.innerHTML =
      '<div class="mm-set">' +
      ['master', 'music', 'sfx'].map((key) => {
        const label = { master: 'Volumen general', music: 'Música', sfx: 'Efectos de sonido' }[key];
        return '<label class="mm-slider"><span>' + label + '<b data-out="' + key + '"></b></span>' +
          '<input type="range" min="0" max="100" step="1" data-vol="' + key + '"></label>';
      }).join('') +
      '<label class="mm-check"><input type="checkbox" data-flag="muted"><span>Silenciar todo el audio</span></label>' +
      '<label class="mm-check"><input type="checkbox" data-flag="reduceMotion"><span>Reducir animaciones</span>' +
      '<small>Quita el movimiento del menú y de las cinemáticas</small></label>' +
      '<label class="mm-check' + (fullscreenOk ? '' : ' off') + '"><input type="checkbox" data-full' +
      (fullscreenOk ? '' : ' disabled') + '><span>Pantalla completa</span>' +
      (fullscreenOk ? '' : '<small>Este navegador no lo permite</small>') + '</label>' +
      '</div>' +
      '<div class="mm-foot"><button class="mm-btn mm-ghost" type="button" data-reset>Restaurar valores por defecto</button></div>';

    const outs = [...host.querySelectorAll('[data-out]')];
    const vols = [...host.querySelectorAll('[data-vol]')];
    const flags = [...host.querySelectorAll('[data-flag]')];
    const full = host.querySelector('[data-full]');

    for (const input of vols) {
      const key = input.dataset.vol;
      input.oninput = () => settings.set({ [key]: input.value / 100 });
      // Una nota corta al soltar deja oír cómo queda el nivel elegido.
      input.onchange = () => menu.sound(key === 'music' ? 'confirm' : 'move');
    }
    for (const input of flags) {
      const key = input.dataset.flag;
      input.onchange = () => { settings.set({ [key]: input.checked }); menu.sound('move'); };
    }
    if (full) {
      full.onchange = async () => {
        try {
          if (full.checked) await (document.documentElement.requestFullscreen?.() ?? document.documentElement.webkitRequestFullscreen?.());
          else await (document.exitFullscreen?.() ?? document.webkitExitFullscreen?.());
        } catch { menu.toast('El navegador no permitió la pantalla completa'); }
      };
    }
    host.querySelector('[data-reset]').onclick = () => { settings.reset(); menu.sound('confirm'); menu.toast('Ajustes restaurados'); };

    const syncFullscreen = () => { if (full) full.checked = !!document.fullscreenElement; };
    document.addEventListener('fullscreenchange', syncFullscreen);
    syncFullscreen();

    // La pantalla se redibuja sola si los ajustes cambian desde otro sitio (p. ej. restaurar).
    const stop = settings.subscribe((config) => {
      for (const input of vols) if (document.activeElement !== input) input.value = Math.round(config[input.dataset.vol] * 100);
      for (const out of outs) out.textContent = PERCENT(config[out.dataset.out]);
      for (const input of flags) input.checked = config[input.dataset.flag];
      host.querySelector('.mm-set').classList.toggle('muted', config.muted);
    });

    return {
      dispose() { stop(); document.removeEventListener('fullscreenchange', syncFullscreen); }
    };
  }
};

export { DEFAULTS };
