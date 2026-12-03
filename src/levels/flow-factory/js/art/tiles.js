/* ============================================================================
   ESCENARIO ESTATICO
   Pinta una sola vez el mapa completo (suelos, muros, tuberias, senalizacion)
   en un canvas interno. Lo que se mueve (bandas, luces, maquinas) se dibuja
   encima cada fotograma.
   ========================================================================== */

import { makeCanvas, rnd, drawText, textW } from '../base.js';
import { PAL, ROOM, WALL, WORLD, ZONES, TILE, DOOR_W } from '../config.js';
import { R, bevel, mix, tiny, icon } from './pix.js';

/* tonos de suelo por zona: [base, alterno, junta clara, junta oscura, acento] */
const FLOOR = {
  reception:  ['#5B7FA8', '#6388B2', '#7EA2CB', '#456789', PAL.corp],
  workshop:   ['#8A8478', '#938D81', '#ACA69A', '#6C665B', PAL.orange],
  processing: ['#4E929A', '#569CA5', '#72B7BF', '#3A747B', PAL.cyan],
  lab:        ['#7078B8', '#7882C3', '#939CDA', '#575F99', PAL.violet],
  core:       ['#4C68A2', '#5371AD', '#6E8CC8', '#3A5286', PAL.cyan]
};

function hazard(c, x, y, w, h, a = '#FFC53D', b = '#2B3A52') {
  R(c, x, y, w, h, b);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = a;
  for (let i = -h; i < w + h; i += 12) {
    c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 6, y + h); c.lineTo(x + i + 6 + h, y); c.lineTo(x + i + h, y); c.fill();
  }
  c.restore();
}

function floorTile(c, x, y, pal, rand, zoneKey) {
  const v = rand();
  bevel(c, x, y, TILE, TILE, v < 0.5 ? pal[0] : pal[1], pal[2], pal[3]);
  // remaches en las esquinas
  for (const [dx, dy] of [[3, 3], [TILE - 5, 3], [3, TILE - 5], [TILE - 5, TILE - 5]]) { R(c, x + dx, y + dy, 2, 2, pal[3]); R(c, x + dx, y + dy, 1, 1, pal[2]); }
  if (v > 0.9) {                                   // rejilla de ventilacion
    R(c, x + 6, y + 6, TILE - 12, TILE - 12, pal[3]);
    for (let i = 0; i < 5; i++) R(c, x + 8, y + 8 + i * 4, TILE - 16, 2, mix(pal[3], '#0A1626', 0.45));
  } else if (v > 0.82) {                           // chapa antideslizante
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R(c, x + 7 + i * 5 + (j & 1) * 2, y + 8 + j * 5, 3, 1, pal[2]);
  } else if (v < 0.06) {                           // mancha de aceite
    c.fillStyle = 'rgba(20,34,56,.14)'; c.beginPath(); c.ellipse(x + 16, y + 17, 9 + rand() * 4, 5 + rand() * 3, rand(), 0, 7); c.fill();
  }
  if (zoneKey === 'lab' && v > 0.3 && v < 0.36) R(c, x + 14, y + 14, 4, 4, '#B7BEF0');
}

function pipe(c, x0, x1, y, th, col) {
  R(c, x0, y, x1 - x0, th, col);
  R(c, x0, y, x1 - x0, 1, mix(col, '#FFFFFF', 0.35));
  R(c, x0, y + th - 1, x1 - x0, 1, mix(col, '#000000', 0.45));
  for (let x = x0 + 40; x < x1; x += 96) { R(c, x, y - 2, 6, th + 4, '#2A3F60'); R(c, x + 1, y - 1, 1, th + 2, '#8FB0DC'); }
}

function wallFace(c, zone, rand) {
  const y1 = zone.y0, y0 = y1 - WALL.face, x0 = ROOM.x0, x1 = ROOM.x1;
  const pal = FLOOR[zone.key];
  // paneles
  for (let x = x0; x < x1; x += 64) {
    const sh = rand() < 0.5 ? '#3E5C8C' : '#446496';
    bevel(c, x, y0, 64, WALL.face, sh, '#6A8CC0', '#2A4168');
    R(c, x + 4, y0 + 8, 56, 1, '#5B7DB0'); R(c, x + 4, y0 + WALL.face - 26, 56, 1, '#31497A');
    if (rand() < 0.3) { for (let i = 0; i < 4; i++) R(c, x + 18, y0 + 14 + i * 4, 28, 2, '#2A4168'); }          // rejilla
    if (rand() < 0.18) { bevel(c, x + 20, y0 + 16, 24, 14, '#1E3558', '#7FA2D6', '#16283F'); R(c, x + 22, y0 + 18, 20, 10, mix(pal[4], '#DFF2FF', 0.25)); }
  }
  R(c, x0, y0, x1 - x0, 3, '#8FB0DC'); R(c, x0, y0 + 3, x1 - x0, 1, '#2A4168');
  // franja del color de la zona, zocalo y franja de seguridad
  R(c, x0, y0 + 40, x1 - x0, 4, pal[4]); R(c, x0, y0 + 40, x1 - x0, 1, mix(pal[4], '#FFFFFF', 0.45));
  R(c, x0, y1 - 16, x1 - x0, 16, '#263A5C'); R(c, x0, y1 - 16, x1 - x0, 1, '#6A8CC0');
  hazard(c, x0, y1 - 8, x1 - x0, 5);
  // tuberias: la gruesa lleva la energia (se anima encima cuando la zona despierta)
  pipe(c, x0, x1, y0 + 50, 8, '#5374A6');
  pipe(c, x0, x1, y0 + 64, 4, '#B07A4A');
  // carteles luminosos con los iconos del curso
  POSTERS[zone.key].forEach(([lx, ic, col]) => {
    const px = x0 + lx;
    if (Math.abs(px + 18 - zone.doorX) < 80) return;
    bevel(c, px, y0 + 8, 36, 28, '#16283F', '#8FB0DC', '#0F1D30');
    R(c, px + 2, y0 + 10, 32, 24, col); R(c, px + 2, y0 + 10, 32, 2, mix(col, '#FFFFFF', 0.4)); R(c, px + 2, y0 + 30, 32, 4, mix(col, '#000000', 0.25));
    icon(c, ic, px + 18, y0 + 21, '#FFFFFF', 2);
  });
  // rotulo de zona
  const label = '0' + zone.id + ' ' + zone.name, lw = textW(label, 1) + 16;
  const lx = zone.doorX > 512 ? x0 + 40 : x1 - 40 - lw;
  bevel(c, lx, y0 + 12, lw, 19, '#12233D', '#8FB0DC', '#0B1728');
  R(c, lx, y0 + 12, 4, 19, pal[4]);
  drawText(c, label, lx + 10, y0 + 18, 1, '#FFFFFF');
}

function wallCap(c, x, y, w, h) {
  R(c, x, y, w, h, '#22365A');
  R(c, x, y, w, 2, '#4B6CA0'); R(c, x, y + h - 3, w, 3, '#16263F');
  for (let i = x + 8; i < x + w - 8; i += 48) R(c, i, y + Math.floor(h / 2) - 1, 20, 2, '#31497A');
}
/* carteles del muro norte de cada sala: [x local, icono, color] */
const POSTERS = {
  reception:  [[300, 'mail', '#0A6ED1'], [400, 'ticket', '#F07F1F'], [560, 'doc', '#22B07A'], [660, 'task', '#8C7BFF']],
  workshop:   [[420, 'bolt', '#F07F1F'], [520, 'flow', '#2F6FED'], [620, 'gear', '#3BA8A0'], [820, 'chat', '#6B6FD8']],
  processing: [[250, 'quest', '#F07F1F'], [350, 'check', '#22B07A'], [500, 'list', '#D8577F'], [600, 'chat', '#6B6FD8']],
  lab:        [[560, 'spark', '#8C7BFF'], [660, 'eye', '#0A6ED1'], [760, 'doc', '#22B07A'], [860, 'star', '#F07F1F']],
  core:       [[200, 'mail', '#0A6ED1'], [300, 'grid', '#1D8A4E'], [620, 'list', '#D8577F'], [720, 'bars', '#D9A70F']]
};

/** Devuelve el canvas del mapa completo. */
export function paintWorld() {
  const { c: canvas, x: c } = makeCanvas(WORLD.w, WORLD.h);
  R(c, 0, 0, WORLD.w, WORLD.h, '#16263F');
  const rand = rnd(20261202);

  for (const zone of ZONES) {
    const pal = FLOOR[zone.key];
    // suelo de la sala
    for (let y = zone.y0; y < zone.y0 + zone.h; y += TILE) for (let x = ROOM.x0; x < ROOM.x1; x += TILE) floorTile(c, x, y, pal, rand, zone.key);
    // sombra del muro norte y de los laterales sobre el suelo
    const g = c.createLinearGradient(0, zone.y0, 0, zone.y0 + 26);
    g.addColorStop(0, 'rgba(14,28,52,.34)'); g.addColorStop(1, 'rgba(14,28,52,0)');
    c.fillStyle = g; c.fillRect(ROOM.x0, zone.y0, ROOM.w, 26);
    wallFace(c, zone, rand);
    // marco pintado alrededor de la sala
    R(c, ROOM.x0 + 6, zone.y0 + zone.h - 8, ROOM.w - 12, 2, mix(pal[4], pal[0], 0.55));
    // corredor hacia la zona siguiente (hueco de la puerta en el muro norte)
    if (zone.doorX) {
      const gx = zone.doorX - DOOR_W / 2, gy = zone.y0 - WALL.block;
      for (let y = gy; y < zone.y0; y += TILE) for (let x = gx; x < gx + DOOR_W; x += TILE) floorTile(c, x, y, pal, rand, zone.key);
      R(c, gx, gy, 5, WALL.block, 'rgba(14,28,52,.42)'); R(c, gx + DOOR_W - 5, gy, 5, WALL.block, 'rgba(14,28,52,.3)');
      hazard(c, gx, zone.y0 - 6, DOOR_W, 6); hazard(c, gx, gy, DOOR_W, 6);
      // flechas en el suelo que guian a la puerta
      for (let i = 0; i < 3; i++) icon(c, 'arrow', zone.doorX, zone.y0 + 30 + i * 22, mix('#FFFFFF', pal[0], 0.25 + i * 0.2), 2);
    }
  }

  // tapas de los muros (vistas desde arriba)
  wallCap(c, 0, 0, WORLD.w, WALL.cap);
  wallCap(c, 0, WORLD.h - WALL.cap, WORLD.w, WALL.cap);
  for (let i = 0; i < ZONES.length - 1; i++) {
    const z = ZONES[i], y = z.y0 - WALL.block, gx = z.doorX - DOOR_W / 2;
    wallCap(c, ROOM.x0, y, gx - ROOM.x0, WALL.cap); wallCap(c, gx + DOOR_W, y, ROOM.x1 - gx - DOOR_W, WALL.cap);
  }
  R(c, 0, 0, ROOM.x0, WORLD.h, '#22365A'); R(c, ROOM.x1, 0, WORLD.w - ROOM.x1, WORLD.h, '#22365A');
  R(c, ROOM.x0 - 2, 0, 2, WORLD.h, '#4B6CA0'); R(c, ROOM.x1, 0, 2, WORLD.h, '#16263F');
  for (let y = 40; y < WORLD.h; y += 120) { R(c, 12, y, 8, 40, '#31497A'); R(c, WORLD.w - 20, y, 8, 40, '#31497A'); }

  decals(c);
  return canvas;
}

/* pintura de suelo propia de cada sala: carriles, zonas de trabajo y avisos */
function decals(c) {
  const z = k => ZONES.find(q => q.key === k);
  const box = (zone, x, y, w, h, col) => {            // recuadro pintado (coordenadas locales)
    const X = ROOM.x0 + x, Y = zone.y0 + y;
    c.fillStyle = col;
    c.fillRect(X, Y, w, 2); c.fillRect(X, Y + h - 2, w, 2); c.fillRect(X, Y, 2, h); c.fillRect(X + w - 2, Y, 2, h);
  };
  const label = (zone, txt, x, y, col) => tiny(c, txt, ROOM.x0 + x, zone.y0 + y, col, 2);
  let q = z('reception');
  box(q, 40, 340, 150, 96, 'rgba(255,214,90,.8)'); label(q, 'ASCENSOR', 72, 426, 'rgba(255,230,150,.9)');
  box(q, 220, 330, 380, 106, 'rgba(255,255,255,.4)'); label(q, 'ZONA DE PRACTICA', 232, 338, 'rgba(255,255,255,.7)');
  box(q, 252, 150, 456, 70, 'rgba(255,255,255,.35)'); label(q, 'ESTACIONES DE DESTINO', 262, 222, 'rgba(255,255,255,.65)');
  q = z('workshop');
  box(q, 60, 340, 610, 86, 'rgba(255,170,70,.75)'); label(q, 'ALMACEN DE MODULOS', 70, 346, 'rgba(255,225,180,.9)');
  box(q, 130, 150, 780, 74, 'rgba(255,255,255,.35)'); label(q, 'LINEA DE MONTAJE', 140, 228, 'rgba(255,255,255,.7)');
  q = z('processing');
  box(q, 590, 348, 280, 62, 'rgba(255,255,255,.45)'); label(q, 'MODULOS DE CONDICION', 600, 414, 'rgba(255,255,255,.75)');
  q = z('lab');
  box(q, 96, 124, 370, 66, 'rgba(255,255,255,.4)'); label(q, 'TERMINAL DE INSTRUCCIONES', 106, 194, 'rgba(255,255,255,.75)');
  q = z('core');
  // canales de energia que convergen en el nucleo
  const cx = ROOM.x0 + 480, cy = q.y0 + 262;
  c.strokeStyle = '#33497A'; c.lineWidth = 10;
  for (const [x, y] of [[40, 40], [920, 40], [40, 540], [920, 540]]) { c.beginPath(); c.moveTo(ROOM.x0 + x, q.y0 + y); c.lineTo(cx, cy); c.stroke(); }
  c.strokeStyle = '#9FC4F2'; c.lineWidth = 2;
  for (const r of [96, 128]) { c.beginPath(); c.ellipse(cx, cy + 8, r, r * 0.5, 0, 0, 7); c.stroke(); }
  hazard(c, cx - 110, cy + 62, 220, 5);
}
