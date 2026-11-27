/* Punto de entrada: conecta los servicios con el motor y arranca el juego. */

import * as characters from './characters/index.js';
import { Game } from './engine/Game.js';
import { playerRepository } from './services/firebase/playerRepository.js';
import { createPlayerProfile } from './services/playerProfile.js';
import { localStore } from './services/storage/localStore.js';
import { isTouchDevice } from './ui/device.js';

const profile = createPlayerProfile({ storage: localStore, remote: playerRepository });

async function start() {
  const touch = isTouchDevice();
  document.body.classList.toggle('touch', touch);     // activa la interfaz de telefono (styles/touch)
  const game = new Game({ profile, touch });

  // consola de depuracion: en desarrollo, o abriendo el juego con ?debug
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    window.__game = game;
    window.__anda = { game, characters, profile };
  }

  await game.boot();
  profile.sync();          // replica en la nube el registro guardado en este dispositivo
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
