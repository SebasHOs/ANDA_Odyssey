/* Mensaje de inicio del Piso Pilot: aparece cada vez que se entra con las indicaciones para
   encontrar a los cinco personajes, las reglas del curso del martes y los tres secretos del piso. */

import { byId } from '../characters/index.js';
import { EGG_FAST, EGG_SLOW, PILOT_EGGS } from '../challenges/eggs/catalog.js';
import { PILOT_SETS, SET_SIZE, stationOf } from '../modes/pilotSets.js';
import { COURSE_MS } from '../services/courseRules.js';

const clock = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/* Nodos con texto, nunca HTML. */
function node(tag, parts, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  for (const part of [].concat(parts)) el.append(part);
  return el;
}

export class PilotIntro {
  constructor(pilot) {
    this.pilot = pilot;
    this.dialog = document.getElementById('pilotIntro');
    this.body = this.dialog.querySelector('section');
    this.dialog.querySelector('.boardTop button').onclick = () => this.dialog.close();
    this.dialog.addEventListener('close', () => {
      const g = pilot.game;
      if (g.mode === 'pilot' && !g.ui.challengeOpen) g.input.enabled = true;
      pilot.readyAt = g.time + 0.8;        // la primera pregunta no salta en cuanto se cierra
    });
  }

  show(event) {
    const p = this.pilot, g = p.game, board = g.ui.board;
    const solved = PILOT_SETS.map(() => 0);
    for (const index of p.completed) solved[stationOf(index)]++;
    const cast = node('ol', [], 'pilotCast');
    PILOT_SETS.forEach((set, i) => {
      const state = solved[i] === SET_SIZE ? '✓ ' + SET_SIZE + '/' + SET_SIZE : solved[i] + '/' + SET_SIZE;
      cast.append(node('li', [node('span', String(i + 1), 'n'), node('b', byId(p.npcs[i].id).name),
        node('span', set.title, 't'), node('small', set.where), node('em', state)]));
    });
    const seconds = COURSE_MS / 1000;
    const status = p.practice ? 'Práctica: las respuestas no suman puntos.'
      : board.openEvent(event) ? 'Preguntas abiertas hasta las ' + clock.format(event.closes) + ' (hora de la sede).'
        : 'El curso ya cerró: puedes recorrer el piso y buscar los secretos.';
    // Apagón: el piso sigue en penumbra hasta responder todas las preguntas, bien o mal.
    const dark = !p.allAnswered;
    this.dialog.querySelector('h2').textContent = dark ? 'Piso Pilot · Apagón' : 'Piso Pilot';
    const blackout = dark
      ? node('p', ['Una falla dejó la planta sin energía. ', node('b', 'Completa las preguntas de los personajes, bien o mal, para restablecer la energía de la planta'),
        ' y que todo vuelva a la normalidad. Si tardas en encontrar a alguien, aparecerá un rastro de energía que te guía.'], 'pilotDark')
      : node('p', 'Completaste las preguntas: la energía de la planta está restablecida.', 'pilotLit');
    const go = node('button', dark ? 'Entrar a oscuras' : 'Explorar el piso', 'primary');
    go.type = 'button';
    go.onclick = () => this.dialog.close();
    this.body.replaceChildren(
      blackout,
      node('p', ['Cinco personajes te esperan en el piso de producción. Cada uno tiene ', node('b', SET_SIZE + ' preguntas'),
        ' de un set del curso. Búscalos en cualquier orden: al acercarte, su pregunta se abre sola. ',
        '«Seguir ruta» te lleva al siguiente.']),
      cast,
      node('p', ['Tienes ', node('b', seconds + ' segundos'), ' por pregunta. Un acierto vale 100 puntos más un bono de hasta 100 por rapidez; ',
        'un error o el tiempo agotado, 0. Cuenta tu primera partida.']),
      node('p', ['También hay ', node('b', PILOT_EGGS.length + ' secretos'), ' escondidos en el piso: revisa lo que parezca fuera de lugar. ',
        'Valen ' + EGG_FAST + ' puntos en los dos primeros minutos de juego del día y ' + EGG_SLOW + ' después.']),
      node('p', status, 'pilotStatus'),
      node('p', 'Llevas ' + p.done + ' de ' + p.assignments.length + ' preguntas.', 'pilotProgress'),
      go
    );
    g.input.enabled = false;
    g.input.keys = Object.create(null);
    g.ui.hint('');
    this.dialog.showModal();
    requestAnimationFrame(() => go.focus({ preventScroll: true }));
  }
}
