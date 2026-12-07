/* TABLERO DE POSICIONES · datos reales de la edición en curso.
   El servidor ordena por puntos de curso y desempata con el final (la misma regla que usa la
   agenda), así que aquí sólo se dibuja lo que llega. No hay jugadores de ejemplo: si no hay
   servidor o registro, se explica el motivo.

   Tres casos que el tablero tiene que resolver bien:
     · empates          → la medalla y el nivel del podio salen de `position`, no del orden
                          de la lista, así que tres empatados a cero comparten el oro.
     · sin personaje    → retrato neutro y "Sin personaje"; nunca se inventa uno.
     · nombres repetidos→ dos registros distintos son dos filas distintas. La fila propia se
                          reconoce por el token (`self`), nunca por el nombre. */

import { byId, registry } from '../../../characters/index.js';
import { CFG } from '../../../config/gameConfig.js';
import { scoreboard } from '../../../services/scoreboard.js';
import { settings } from '../../../services/settings.js';
import { drawPortrait } from '../sprites.js';
import { characterIcon, LAUREL } from '../characterIcons.js';

const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const known = new Set(registry.map((c) => c.id));
const points = (n) => Number(n || 0).toLocaleString('es-MX');
/** Oro, plata o bronce por posición real; 0 para el resto. */
const tier = (position) => (position >= 1 && position <= 3 ? position : 0);
const defOf = (entry) => (known.has(entry.character) ? byId(entry.character) : null);

const TROPHY = '<svg class="lb-cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v2h3v3a4 4 0 0 1-4 4h-.6A5 5 0 0 1 13 15.9V18h3v2H8v-2h3v-2.1A5 5 0 0 1 8.6 13H8a4 4 0 0 1-4-4V6h3zM6 8v1a2 2 0 0 0 1 1.7V8zm12 0v2.7A2 2 0 0 0 19 9V8z"/></svg>';

function face(entry, extraClass = '') {
  const def = defOf(entry);
  return '<span class="lb-face ' + extraClass + '">' + (def
    ? '<canvas data-char="' + def.id + '" width="' + CFG.SPR_W + '" height="' + CFG.SPR_H + '"></canvas>'
    : '<em aria-hidden="true">?</em>') + '</span>';
}

/** `slot` 1 es el centro (campeón), 2 la izquierda y 3 la derecha: lo coloca el CSS. */
function podiumCard(entry, slot) {
  const def = defOf(entry);
  const t = tier(entry.position);
  return '<li class="lb-step t' + t + ' o' + slot + (entry.self ? ' me' : '') + '"' +
    ' style="--acc:' + (def ? def.accent : 'var(--mm-cy)') + '">' +
    '<span class="lb-crown"><b>' + entry.position + '</b></span>' +
    '<span class="lb-art">' + LAUREL + face(entry) + LAUREL +
    (t === 1 ? '<i class="lb-spark"></i><i class="lb-spark"></i><i class="lb-spark"></i>' : '') + '</span>' +
    '<span class="lb-plate">' + esc(entry.name) + '</span>' +
    '<span class="lb-score">' + TROPHY + '<b>' + points(entry.points) + '</b></span>' +
    '</li>';
}

function tableRow(entry) {
  const def = defOf(entry);
  const t = tier(entry.position);
  const tie = entry.tiebreak > 0 ? '<i title="Puntos de desempate del final">+' + entry.tiebreak + '</i>' : '';
  return '<li class="lb-row t' + t + (entry.self ? ' me' : '') + '" style="--acc:' + (def ? def.accent : 'var(--mm-cy)') + '">' +
    '<span class="lb-rank">' + (t ? LAUREL : '') + '<b>' + entry.position + '</b>' + (t ? LAUREL : '') + '</span>' +
    face(entry, 'sm') +
    '<span class="lb-player">' + esc(entry.name) + '</span>' +
    '<span class="lb-char">' + characterIcon(def) +
      (def ? '<span><b>' + esc(def.name) + '</b><small>' + esc(def.title) + '</small></span>'
           : '<span><b class="lb-none">Sin personaje</b><small>Aún no lo ha elegido</small></span>') +
    '</span>' +
    '<span class="lb-pts"><b>' + points(entry.points) + '</b>' + tie + '</span>' +
    '</li>';
}

export const leaderboardPanel = {
  id: 'board',
  title: 'Tablero de posiciones',
  subtitle: 'Puntos de los cursos de la AI Week · el final desempata',
  variant: 'wide',          // ocupa la pantalla y deja ver la marca del menú

  render(host, menu) {
    host.innerHTML = '<div class="lb"><p class="mm-loading">Consultando la clasificación…</p></div>';
    const box = host.querySelector('.lb');
    let portraits = [];
    let stopped = false;

    async function load() {
      try {
        const data = await scoreboard.leaderboard(20);
        if (stopped) return;
        const top = data.top || [];
        const header =
          '<header class="lb-head">' + LAUREL +
          '<span>' + TROPHY + '<h3>Tablero de <b>posiciones</b></h3>' +
          '<p>Puntos de los cursos de la AI Week · el final desempata</p></span>' + LAUREL +
          '</header>';
        if (!top.length) {
          box.innerHTML = header + '<p class="mm-empty">Todavía no hay participantes en esta edición. ' +
            'Responde las preguntas de la agenda para aparecer aquí.</p>';
          return;
        }
        // El podio coloca al primero al centro, al segundo a la izquierda y al tercero a la derecha.
        const podium = top.slice(0, 3);
        const outside = data.mine && !top.some((r) => r.self);
        box.innerHTML = header +
          '<ol class="lb-podium n' + podium.length + '">' +
            podium.map((e, i) => podiumCard(e, i + 1)).join('') + '</ol>' +
          '<div class="lb-table">' +
            '<div class="lb-thead"><span>#</span><span class="lb-h-player">Jugador</span>' +
            '<span class="lb-h-char">Personaje</span><span class="lb-h-pts">' + TROPHY + 'Puntos</span></div>' +
            '<ol class="lb-rows">' + top.map(tableRow).join('') + '</ol>' +
            (outside ? '<ol class="lb-rows lb-mine">' + tableRow(data.mine) + '</ol>' : '') +
          '</div>' +
          '<p class="lb-note">Clasificación de la edición ' + esc(data.edition) + '. Se actualiza sola cada 30 s.</p>';
        if (!settings.reduceMotion) {
          // aparición escalonada: primero el podio, después las filas
          box.querySelectorAll('.lb-step').forEach((el, i) => { el.style.animationDelay = (i * 110 + 60) + 'ms'; });
          box.querySelectorAll('.lb-row').forEach((el, i) => { el.style.animationDelay = (380 + i * 45) + 'ms'; });
        }
        portraits = [...box.querySelectorAll('canvas[data-char]')]
          .map((cv) => ({ id: cv.dataset.char, ctx: cv.getContext('2d') }));
        paint();
      } catch (err) {
        if (stopped) return;
        box.innerHTML = '<p class="mm-empty">' + esc(err.message) + '</p>' +
          '<p class="lb-note">El tablero necesita el servidor del evento y tu registro.</p>';
      }
    }

    /* Los retratos son fijos: basta pintarlos al llegar los datos. */
    function paint() {
      for (const p of portraits) drawPortrait(p.ctx, menu.game.chars.getFor(p.id, 0, 'idle', 0));
    }

    load();
    const timer = setInterval(load, 30_000);
    return { dispose() { stopped = true; clearInterval(timer); } };
  }
};
