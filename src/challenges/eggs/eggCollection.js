/* EASTER EGGS · la vista de la colección: un hueco por secreto, los encontrados con su
   objeto y los pendientes como silueta. Es el único sitio donde se ve cuántos secretos
   lleva el jugador: vive en la sección Easter Eggs del menú principal, nunca sobre la
   partida.

   Nunca revela dónde está un secreto pendiente: de los que faltan sólo se ve la silueta
   y el día en que se desbloquean. */

import { DAILY_MAX, EGGS, EGG_FAST, EGG_SLOW, LEGEND } from './catalog.js';
import { eggSprite } from './eggSprites.js';

const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

/* Silueta: el mismo sprite teñido de un solo color. Conserva la forma del objeto, que es
   justo la pista que sí queremos dar. */
function silhouette(src) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#2b3a4e';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Dibuja un objeto en un lienzo cuadrado, centrado y a escala entera. */
export function paintEgg(canvas, id, { ghost = false, size = 56 } = {}) {
  const art = eggSprite(id);
  canvas.width = canvas.height = size;
  const x = canvas.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, size, size);
  if (!art) return;
  const img = ghost ? silhouette(art) : art;
  const scale = Math.max(1, Math.floor(Math.min((size - 8) / art.width, (size - 8) / art.height)));
  const w = art.width * scale, h = art.height * scale;
  x.drawImage(img, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);
}

/**
 * Pinta la colección dentro de `host`.
 * @param {HTMLElement} host
 * @param {object} state  lo que devuelve el servidor en /api/eggs
 */
export function collectionView(host, state) {
  const found = new Map((state?.found || []).map((f) => [f.id, f]));
  const total = found.size;
  const daily = state?.daily ?? 0;
  const dailyMax = state?.dailyMax ?? DAILY_MAX;
  const points = state?.points ?? 0;
  host.innerHTML =
    '<div class="egg-top">' +
      '<div class="egg-stat"><small>Hoy</small><b>' + daily + ' / ' + dailyMax + '</b></div>' +
      '<div class="egg-stat"><small>Colección</small><b>' + total + ' / ' + EGGS.length + '</b></div>' +
      '<div class="egg-stat"><small>Puntos de secretos</small><b>' + points + '</b></div>' +
    '</div>' +
    '<div class="egg-bar"><i style="width:' + Math.round((total / EGGS.length) * 100) + '%"></i></div>' +
    (total >= LEGEND.at
      ? '<p class="egg-legend"><b>★ ' + esc(LEGEND.name) + '</b> Encontraste ' + LEGEND.at + ' secretos.</p>'
      : '<p class="egg-note">Hasta ' + dailyMax + ' secretos al día. Cada uno vale <b>' + EGG_FAST +
        '</b> puntos si lo encuentras en los dos primeros minutos de la jornada y <b>' + EGG_SLOW +
        '</b> después. Al llegar a ' + LEGEND.at + ' se desbloquea <b>' + esc(LEGEND.name) + '</b>.</p>') +
    '<div class="egg-grid" role="list"></div>' +
    '<div class="egg-detail" aria-live="polite"></div>';

  const grid = host.querySelector('.egg-grid');
  const detail = host.querySelector('.egg-detail');
  const show = (egg, mine) => {
    detail.innerHTML = mine
      ? '<b>' + esc(egg.name) + '</b><i>' + esc(egg.object) + '</i>' +
        '<p>' + esc(egg.message) + '</p><small>' + esc(egg.note) + '</small>'
      : '<b>Aún sin descubrir</b><i>Se desbloquea el día ' + egg.day + '</i>' +
        '<p>Explora la planta: está en algún rincón.</p>';
  };
  EGGS.forEach((egg, i) => {
    const mine = found.has(egg.id);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'egg-cell' + (mine ? ' on' : '');
    cell.setAttribute('role', 'listitem');
    cell.style.setProperty('--i', i);
    cell.innerHTML = '<canvas></canvas><span>' + (mine ? esc(egg.object) : '???') + '</span>' +
      '<em>D' + egg.day + '</em>';
    paintEgg(cell.querySelector('canvas'), egg.id, { ghost: !mine });
    cell.onclick = () => {
      grid.querySelectorAll('.egg-cell').forEach((c) => c.classList.remove('sel'));
      cell.classList.add('sel');
      show(egg, mine);
    };
    cell.setAttribute('aria-label', mine ? egg.name : 'Secreto sin descubrir del día ' + egg.day);
    grid.append(cell);
  });
  const first = EGGS.find((e) => found.has(e.id));
  if (first) {
    show(first, true);
    grid.querySelector('.egg-cell.on')?.classList.add('sel');
  } else {
    detail.innerHTML = '<b>Todavía no encontraste ninguno</b>' +
      '<p>Hay ' + EGGS.length + ' secretos repartidos por la planta y el Piso Pilot. Nadie te va a decir dónde.</p>';
  }
}
