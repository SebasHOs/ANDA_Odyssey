/* Puerta de entrada a TOUCH POINT desde la Pilot Room del mezzanine.

   El nivel es autónomo (src/levels/touch-point, con su propio README) y aquí sólo se decide
   cuándo abre, se monta a pantalla completa y se detiene el juego mientras dura.

   Horario: la ventana del curso del jueves ('modelos'), que abre a las 15:00 de la sede y
   cierra a las 22:00. Sale del calendario del servidor en lugar de estar escrita aquí, para
   que el simulador de la semana y un cambio de EVENT_OPENINGS lo muevan solos.

   Puntuación: cuenta para la clasificación. El servidor recalcula la nota a partir de los
   datos crudos de la partida (aciertos, errores, pistas y tiempos), así que el cliente no
   decide sus puntos. Sólo acredita la primera partida; las siguientes son práctica. */

import { eventApi } from '../services/eventApi.js';
import { settings } from '../services/settings.js';
import { level as audioLevel } from '../services/audioBus.js';

export const LEVEL_ID = 'touch-point';
const COURSE = 'modelos';          // curso del jueves: marca la ventana de apertura
const ASSETS = '/touch-point/assets/';

export class TouchPointGate {
  constructor(ui) { this.ui = ui; }

  /** Evento del calendario que abre el nivel, o null si la agenda aún no respondió. */
  schedule() { return this.ui.board?.calendar?.events.find((e) => e.id === COURSE) ?? null; }
  /** true si se puede jugar ahora mismo. */
  ready() {
    const event = this.schedule();
    return !!event && this.ui.board.openEvent(event);
  }
  /** Texto del aviso junto a la consola de la Pilot Room. */
  label() {
    if (!this.schedule()) return 'Touch Point · consultar agenda';
    return this.ready() ? 'Jugar Touch Point' : 'Touch Point · abre el jueves a las 15:00';
  }

  async open(game) {
    if (this.opening || game.levelOpen) return;
    const event = this.schedule();
    if (!event || !this.ui.board.openEvent(event)) {
      this.ui.toast('Touch Point abre el jueves a las 15:00 y cierra a las 22:00.');
      return;
    }
    this.opening = true;
    try {
      const edition = this.ui.board.calendar.edition;
      // Abrir el nivel y reservar la partida en el servidor van a la vez: si el servidor
      // dice que no, no se llega a montar nada.
      const [{ createTouchPoint }, { official }] = await Promise.all([
        import('./touchPointLevel.js'),
        eventApi('touch/start', 'POST', { edition })
      ]);
      const practice = official !== null;      // ya jugó antes: esta partida no acredita
      const host = document.createElement('div');
      host.className = 'miniLevel';
      document.body.append(host);
      this.host = host;
      game.levelOpen = true;
      game.input.enabled = false;
      game.input.keys = Object.create(null);
      game.input.virtual = Object.create(null);
      this.ui.hint('');

      let saving;
      const save = (result) => {
        if (!saving) {
          saving = eventApi('touch/finish', 'POST', {
            edition, trivia: result.trivia, flow: result.flow
          }).catch((err) => { saving = null; throw err; });
        }
        return saving;
      };

      const audio = settings.get();
      this.level = createTouchPoint(host, {
        player: { name: game.playerName, characterId: game.chars.charId },
        assetBase: ASSETS,
        touch: game.touch,
        onComplete: (result) => this.results(game, result, practice, save),
        onExit: () => this.close(game)
      });
      // El nivel trae su propio audio: se alinea con los ajustes del juego y los sigue.
      this.level.setVolume(audioLevel('master', audio));
      this.level.setMuted(audio.muted);
      this.stopAudioSync = settings.subscribe((config) => {
        this.level?.setVolume(audioLevel('master', config));
        this.level?.setMuted(config.muted);
      });
      // Cierra solo cuando acaba la ventana del curso.
      this.timer = setTimeout(() => {
        this.close(game);
        this.ui.toast('Touch Point cerró a las 22:00.');
      }, Math.max(0, event.closes - this.ui.board.now()));
      if (practice) this.ui.toast('Ya tienes una partida acreditada: esta cuenta como práctica.');
    } catch (err) {
      this.close(game);
      this.ui.toast(err.message || 'No se pudo abrir Touch Point.');
    } finally {
      this.opening = false;
    }
  }

  /* Panel propio al terminar: entrega la partida y deja volver a la planta. */
  results(game, result, practice, save) {
    const panel = document.createElement('section');
    panel.className = 'miniResult';
    this.host.replaceChildren(panel);
    const line = document.createElement('p');
    panel.append(line);
    const send = async () => {
      try {
        const score = practice ? null : (await save(result)).official;
        this.ui.board.finishedEvents.add('touch');
        line.textContent = (practice ? 'Práctica' : 'Primera partida') + ' · ' + result.score + '/' +
          result.maxScore + ' puntos · rango ' + result.rank + ' — ' + result.rankTitle +
          (practice ? '. No modifica tu clasificación.' : '. Clasificación: ' + score + ' puntos.');
        retry.hidden = true;
      } catch (err) { line.textContent = err.message; retry.hidden = false; }
    };
    const retry = document.createElement('button');
    retry.textContent = 'Reintentar guardado';
    retry.hidden = true;
    retry.onclick = send;
    const replay = document.createElement('button');
    replay.textContent = 'Repetir como práctica';
    replay.onclick = async () => {
      if (!practice) { try { await save(result); } catch { await send(); return; } }
      this.close(game);
      await this.open(game);
    };
    const exit = document.createElement('button');
    exit.textContent = 'Salir a la planta';
    exit.onclick = () => this.close(game);
    panel.append(retry, replay, exit);
    send();
  }

  close(game) {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.host) return;
    this.stopAudioSync?.();
    this.stopAudioSync = null;
    this.level?.destroy();
    this.level = null;
    this.host.remove();
    this.host = null;
    game.levelOpen = false;
    game.input.keys = Object.create(null);
    game.input.virtual = Object.create(null);
    game.input.enabled = true;
    game.resumeFromFinal();
  }
}
