/* ELEGIR NUEVO PERSONAJE · tarjetas con los seis personajes del registro.
   Cambiar de personaje sólo toca el perfil: ni los puntos ni el progreso dependen de él. */

import { registry, byId } from '../../../characters/index.js';
import { CFG } from '../../../config/gameConfig.js';
import { drawFull, idleFrame } from '../sprites.js';
import { scoreboard } from '../../../services/scoreboard.js';

export const charactersPanel = {
  id: 'chars',
  title: 'Elegir personaje',
  subtitle: 'El personaje no afecta a tus puntos ni a tu progreso',

  render(host, menu) {
    let chosen = menu.game.chars.charId;
    host.innerHTML =
      '<div class="mm-chars"><div class="mm-cards" role="radiogroup" aria-label="Personajes"></div>' +
      '<div class="mm-sheet"></div></div>' +
      '<div class="mm-foot"><button class="mm-btn mm-confirm" type="button">Confirmar personaje</button></div>';
    const cards = host.querySelector('.mm-cards');
    const sheet = host.querySelector('.mm-sheet');
    const confirm = host.querySelector('.mm-confirm');
    const canvases = [];

    for (const def of registry) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'mm-card';
      card.dataset.id = def.id;
      card.setAttribute('role', 'radio');
      card.style.setProperty('--acc', def.accent);
      card.innerHTML = '<span class="mm-card-art"><canvas width="' + CFG.SPR_W + '" height="' + CFG.SPR_H + '"></canvas></span>' +
        '<b>' + def.name + '</b><small>' + def.title + '</small>';
      card.onclick = () => select(def.id);
      cards.appendChild(card);
      canvases.push({ id: def.id, ctx: card.querySelector('canvas').getContext('2d') });
    }

    function select(id) {
      chosen = id;
      const def = byId(id);
      for (const card of cards.children) {
        const on = card.dataset.id === id;
        card.classList.toggle('on', on);
        card.setAttribute('aria-checked', String(on));
      }
      sheet.style.setProperty('--acc', def.accent);
      sheet.innerHTML = '<b>' + def.name + '</b><i>' + def.title + '</i><p>' + def.blurb + '</p>' +
        '<ul>' + def.traits.map((t) => '<li>' + t + '</li>').join('') + '</ul>';
      confirm.disabled = false;
      confirm.textContent = id === menu.game.chars.charId ? 'Personaje actual' : 'Confirmar personaje';
    }

    confirm.onclick = async () => {
      menu.sound('confirm');
      menu.game.setCharacter(chosen);
      menu.profile.setCharacterId(chosen);
      menu.refreshPlayer();
      // El tablero dibuja el personaje de cada jugador: se replica, pero si falla no pasa nada.
      try { await scoreboard.saveCharacter(chosen); } catch { /* sin servidor o sin registro */ }
      menu.toast('<b>' + byId(chosen).name + '</b> · ' + byId(chosen).title);
      menu.closePanel();
    };

    // Las tarjetas respiran con el mismo reposo que el personaje del menú.
    const tick = (time) => {
      const frame = idleFrame(time);
      for (const c of canvases) drawFull(c.ctx, menu.game.chars.getFor(c.id, 0, 'idle', frame));
    };
    select(chosen);
    tick(0);
    return { tick };
  }
};
