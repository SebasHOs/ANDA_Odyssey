/* ============================================================================
   INTERFAZ DE INTEGRACION con ANDA AI ODYSSEY
   El juego principal solo necesita este archivo:

     import { createFlowFactory } from './flow-factory/js/integration.js';
     const level = createFlowFactory(contenedor, {
       player: { name: 'Ana', characterId: 'nova' },
       onComplete: resultado => { ...guardar puntuacion, volver al juego... },
       onExit:     resultado => { ...el jugador salio sin terminar... }
     });
     level.start();          // opcional: tambien arranca con el boton de la portada
     ...
     level.destroy();        // al salir: libera eventos, audio, animaciones y DOM

   El nivel no guarda nada ni gestiona vidas o ranking: solo comunica su resultado.
   ========================================================================== */

import { isTouchDevice } from './base.js';
import { LEVEL_ID, SCORING } from './config.js';
import { Game } from './game.js';

export const FLOW_FACTORY = { levelId: LEVEL_ID, maxScore: SCORING.maxTotal, challenges: SCORING.challenges.length };

/**
 * Crea el nivel dentro de `host` (un elemento con tamano y position distinta de static).
 * @param {HTMLElement} host
 * @param {object} [options]
 * @param {{ name?: string, characterId?: string }} [options.player]  datos del jugador del juego principal
 * @param {boolean} [options.touch]       fuerza controles tactiles (por defecto se detecta)
 * @param {boolean} [options.standalone]  modo de prueba independiente (ofrece "Jugar de nuevo")
 * @param {(result: object) => void} [options.onComplete]  nivel terminado: recibe el resultado final
 * @param {(result: object) => void} [options.onExit]      el jugador abandono: recibe el resultado parcial
 * @param {(progress: object) => void} [options.onProgress] cambio de fase o desafio
 * @param {() => void} [options.onReplay]  solo en modo independiente
 */
export function createFlowFactory(host, options = {}) {
  if (!host) throw new Error('createFlowFactory: falta el contenedor');
  const player = {
    name: String((options.player && options.player.name) || 'Operador').replace(/[<>]/g, '').slice(0, 18) || 'Operador',
    characterId: (options.player && options.player.characterId) || 'iris'
  };
  const emit = (type, detail) => {
    host.dispatchEvent(new CustomEvent('flowfactory:' + type, { detail, bubbles: true }));
    // si el nivel corre dentro de un iframe, avisa tambien a la pagina que lo contiene
    if (window.parent && window.parent !== window) window.parent.postMessage({ source: LEVEL_ID, type, detail }, location.origin);
  };
  let game = new Game(host, {
    player,
    touch: options.touch == null ? isTouchDevice() : !!options.touch,
    standalone: !!options.standalone,
    onReplay: options.onReplay,
    onProgress: p => { if (options.onProgress) options.onProgress(p); emit('progress', p); },
    onComplete: r => { if (options.onComplete) options.onComplete(r); emit('complete', r); },
    onExit: r => { if (options.onExit) options.onExit(r); emit('exit', r); }
  });
  const alive = () => { if (!game) throw new Error('El nivel ya fue liberado con destroy()'); return game; };
  return {
    levelId: LEVEL_ID,
    /** empieza la partida (equivale a pulsar el boton de la portada). Debe llamarse desde un gesto del usuario para que haya sonido. */
    start: () => alive().start(),
    pause: () => alive().pause(),
    resume: () => alive().resume(),
    /** fase actual, desafio en curso, desafios completados y puntuacion acumulada */
    getProgress: () => alive().getProgress(),
    /** resultado en este momento (parcial si el nivel no ha terminado) */
    getResult: () => alive().getResult(),
    /** da el nivel por terminado y devuelve el resultado; llama a onComplete (o a onExit si aborted) */
    finish: (aborted = false) => alive().finish(aborted),
    setVolume: v => alive().audio.setVolume(v),
    setMuted: m => { alive().audio.setMuted(m); alive().ui.setMuted(!!m); },
    /** libera eventos, temporizadores, audio, animaciones y el DOM creado */
    destroy: () => { if (game) { game.destroy(); game = null; } },
    /** acceso al motor para depuracion y pruebas automaticas */
    get game() { return game; }
  };
}
