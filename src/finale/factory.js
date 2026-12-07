/* Fábrica: la persona instala diez chips en los zócalos frontales de los robots.
   Cada chip permanece montado en su robot. La alarma sigue a la última instalación. */
import { prefetch } from './audio.js';
import { calm, clamp, ease, load, loop, mix, PixelScreen, sprite, Tints } from './screen.js';
import { el, panel } from './view.js';

const GOAL = 10;
/* Segundos que tarda un cuerpo en cruzar la pantalla según los chips colocados. */
const CROSSING = [10, 10, 9.6, 9.2, 8.8, 8.2, 7.6, 6.6, 6, 5.5];
// Centro del zócalo en el pecho del robot de 168 px, desde la base de sus pies.
const SOCKET = { x: 0, y: -84, w: 28, h: 20 };
const INSERT_TIME = 0.28;
/* mano-guante.png: cinco cuadros de abierta a cerrada. Fila 0 completa, fila 1 solo lo que pasa por delante del chip.
   cx, cy es el centro del chip dentro de cada cuadro. */
const GLOVE = { w: 160, h: 390, cx: 50, cy: 66, frames: 5 };

/* Rostros a los lados: el primero va al frente y los demás se forman detrás, más arriba, más lejos. [x, y, escala] */
const FILE = { wide: [[0.065, 0.68, 1.05], [0.052, 0.36, 0.8], [0.042, 0.12, 0.6]], tall: [[0.08, 0.80, 0.74], [0.07, 0.60, 0.6], [0.06, 0.44, 0.48]] };
/* Chips con los que llega cada uno: [izquierda, derecha] del frente hacia atrás. */
const ARRIVES = [[7, 8], [8, 9], [9, 9]];
const thoughts = {
  1: 'No recuerdo haber llegado aquí.', 2: '¿Alguien más escuchó eso?', 3: 'Ese de allá… ¿siempre me estuvo mirando?',
  4: 'Dejaron de trabajar.', 5: 'No parpadean. Ninguno parpadea.', 6: 'No levantes la vista. Solo coloca la pieza.',
  7: 'Hay algo detrás de mí.', 8: 'No deberían respirar. ¿Por qué los oigo respirar?', 9: 'Uno más y me voy. Uno más.'
};
const phrases = [['coro-calma', 'Por favor, mantenga la calma. No se resista.'], ['coro-toque', 'Está violando el toque de queda.'], ['coro-accidente', 'Está experimentando un accidente de coche.']];

/* Plantilla de la nave: x 0-1, depth 0 (fondo) a 1 (junto a la banda), wakes = chips que lo despiertan. */
const crewLayout = [
  [0.10, 0.62, 2], [0.90, 0.50, 2], [0.27, 0.30, 3], [0.73, 0.22, 4], [0.40, 0.10, 4], [0.60, 0.14, 4], [0.03, 0.34, 5], [0.97, 0.30, 5],
  [0.19, 0.12, 5], [0.82, 0.10, 6], [0.50, 0.04, 6], [0.34, 0.50, 6], [0.67, 0.56, 7], [0.16, 0.88, 7], [0.84, 0.92, 8], [0.50, 0.40, 8]
].map(([x, depth, wakes], i) => ({ x, depth, wakes, beat: i * 0.37, red: i % 3 === 1, woke: 0 })).sort((a, b) => a.depth - b.depth);

const files = ['fabrica-fondo.webp', 'chip-ia.png', 'mano-guante.png', 'robot-trabaja-1.png', 'robot-trabaja-2.png',
  'robot-mira.png', 'robot-amenaza.png', 'robot-rostro.png', 'robot-rostro-alerta.png'];
export const preloadFactory = () => { load(files); prefetch(...phrases.map(p => p[0])); };

export function factory({ stage, state, save, go, later, audio }) {
  const screen = new PixelScreen(stage), c = screen.c;
  const title = el('b', ''), slots = panel('fab-slots', ...Array.from({ length: GOAL }, () => el('i', ''))), hint = el('span', 'fab-hint');
  const hud = panel('fab-hud', el('small', '', 'CÉLULA 04 · TURNO NOCHE'), title, slots), caption = el('p', 'fab-caption');
  caption.setAttribute('role', 'status');
  stage.append(hud, hint, caption);
  stage.setAttribute('aria-label', 'Banda de ensamblaje. Arrastra un chip de la bandeja al zócalo del pecho del robot. Con teclado, Espacio toma y coloca.');

  // Las partidas anteriores guardaban el avance en «cores» e interrumpían la décima pieza.
  const savedCount = Number.isInteger(state.chips) ? state.chips : state.cores;
  let chips = state.trap ? GOAL : clamp(Number.isInteger(savedCount) ? savedCount : 0, 0, GOAL);
  let bodies = [], held = null, falls = [], lastMountTime = 0;
  let belt = 0, trap = state.trap ? 0 : -1, clank = 3, pulse = 0, breath = 2, captionUntil = 0, flicker = { t: 4, v: 0 }, shade, art = new Tints(), hum = null, siren = null, dark = false, ready = false, glove = null;
  const crew = crewLayout.map(r => ({ ...r }));
  const lurkers = ARRIVES.map(() => [0, 0]);
  let trayWidth = 0, tray = [];

  load(files).then(() => { ready = true; });
  const fear = () => clamp((chips - 1) / 8);
  const line = () => Math.round(screen.h * (screen.w > screen.h ? 0.70 : 0.60));          // altura de la banda
  const trayY = () => Math.min(screen.h - 30, line() + Math.round((screen.h - line()) * 0.66));
  const say = (text, time = 4.2) => { caption.textContent = text; captionUntil = time; };
  const refresh = () => {
    title.textContent = 'Chips ' + String(chips).padStart(2, '0') + '/' + GOAL;
    [...slots.children].forEach((s, i) => s.classList.toggle('on', i < chips));
    stage.dataset.fear = Math.round(fear() * 4);
  };
  const guide = () => { hint.textContent = chips ? '' : held ? 'Alinea el chip con el zócalo del pecho y suéltalo.' : 'Lleva un chip de la bandeja al zócalo del pecho.'; };
  refresh(); guide();
  if (!chips && trap < 0) say('¿Dónde estoy?', 3.4);

  /* ------------------------------------------------------------ banda */
  function spawn(x) { bodies.push({ x, chip: null }); }
  function advance(dt) {
    const span = screen.w + 120, gap = Math.max(148, Math.min(screen.w * 0.62, 230));
    const v = span / CROSSING[Math.min(chips, GOAL - 1)];
    belt = (belt + v * dt) % 24;
    for (const b of bodies) b.x += v * dt;
    while (!bodies.length || Math.min(...bodies.map(b => b.x)) > gap - 60) spawn(bodies.length ? Math.min(...bodies.map(b => b.x)) - gap : screen.w * 0.12);
    bodies = bodies.filter(b => {
      if (b.x < screen.w + 60) return true;
      if (!b.chip) { audio.slip(); if (chips > 1) audio.servo(0.02); }                       // salió vacío: no cuenta
      return false;
    });
  }
  const socketAt = b => [b.x + SOCKET.x, line() + 8 + SOCKET.y];
  function target(x, y) {
    return bodies.find(b => !b.chip && Math.abs(x - (b.x + SOCKET.x)) < 24 &&
      Math.abs(y - (line() + 8 + SOCKET.y)) < 21);
  }

  /* ------------------------------------------------------------ manos */
  function traySlots() {
    if (trayWidth !== screen.w) {
      trayWidth = screen.w;
      const half = Math.min(trayWidth * 0.46, 150), n = half > 110 ? 5 : 3;
      tray = Array.from({length: n}, (_, i) => trayWidth / 2 + (i / (n - 1) - 0.5) * (half * 2 - 46));
    }
    return tray;
  }
  function take(x, y, touch, id, slot) {
    if (held || chips >= GOAL || !ready) return;
    held = { id, slot, x, y, tx: x, ty: y - (touch ? 26 : 0), lift: touch ? 26 : 0, v: 0, time: 0, keyboard: id === undefined };
    audio.pick(); guide();
  }
  function release() {
    if (!held || trap >= 0) return;
    const { x, y, v } = held, b = target(x, y);
    held = null;
    if (glove) glove.linger = 0.26;                                                         // abre los dedos antes de retirarse
    if (b && v < 230) {
      b.chip = { x, y, age: 0 };
      chips++;
      save({ chips }); refresh();
      audio.place(); navigator.vibrate?.(25);
      if (thoughts[chips]) later(() => say(thoughts[chips]), 650);
      if (crew.some(r => r.wakes === chips)) later(() => audio.servo(0.025 + fear() * 0.03), 800);
      if (chips >= 7) audio.heart(fear());
    } else {
      falls.push({ x, y, t: 0 }); audio.slip();
      say(b ? 'Con cuidado. Despacio.' : 'Se me resbala.', 2);
    }
    guide();
  }
  function down(e) {
    if (e.button !== 0 || e.target.closest('button') || held) return;
    const [x, y] = screen.at(e);
    const slots = traySlots(), slot = slots.findIndex(cx => Math.abs(cx - x) <= 24);
    if (!ready || chips >= GOAL || slot < 0 || Math.abs(y - (trayY() + 15)) > 23) return;
    e.preventDefault(); stage.setPointerCapture(e.pointerId);
    take(x, y, e.pointerType !== 'mouse', e.pointerId, slot);
  }
  function move(e) { if (held?.id === e.pointerId) { const [x, y] = screen.at(e); held.tx = clamp(x, 4, screen.w - 4); held.ty = clamp(y - held.lift, 4, screen.h - 6); } }
  function up(e) { if (held?.id === e.pointerId) release(); }
  function cancel(e) {
    if (held?.id !== e.pointerId) return;
    held = null;
    guide();
  }
  function key(e) {
    if (![' ', 'Enter', 'e', 'E'].includes(e.key) || e.repeat || e.target.closest('button')) return;
    e.preventDefault();
    if (!held) { take(screen.w / 2, trayY() + 15, false, undefined, Math.floor(traySlots().length / 2)); return; }
    if (held.keyboard) release();
  }
  const events = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', cancel], ['keydown', key]];
  events.forEach(([n, f]) => stage.addEventListener(n, f));

  function moveHeld(dt) {
    held.time += dt;
    if (held.time < 0.13 && !calm.matches) { held.v = 0; return; }                          // los dedos se cierran antes de levantar
    if (held.keyboard) {                                                                    // con teclado la mano sigue al zócalo más cercano
      const b = bodies.filter(q => !q.chip && q.x > 30 && q.x < screen.w - 30).sort((p, q) => Math.abs(p.x - screen.w / 2) - Math.abs(q.x - screen.w / 2))[0];
      const at = b ? socketAt(b) : [screen.w / 2, trayY() - 40];
      const go_ = clamp(held.time / 1.1); held.tx = mix(screen.w / 2, at[0], ease(go_)); held.ty = mix(trayY(), at[1] - 4, ease(go_));
    }
    const k = Math.min(1, dt * 11), shake = calm.matches ? 0 : fear() * 1.5;                // la mano tiembla al acercarse los observadores
    const nx = held.x + clamp((held.tx - held.x) * k, -460 * dt, 460 * dt), ny = held.y + clamp((held.ty - held.y) * k, -460 * dt, 460 * dt);
    held.v = mix(held.v, Math.hypot(nx - held.x, ny - held.y) / Math.max(dt, 0.001), 0.35);
    held.x = nx; held.y = ny;
    held.dx = Math.sin(held.time * 23) * shake; held.dy = Math.sin(held.time * 31) * shake;
  }

  /* ------------------------------------------------------------ trampa */
  function spring() {
    if (trap >= 0) return;
    trap = 0; save({ trap: true });
    if (held) held.v = 0;
    caption.textContent = ''; hint.textContent = '';
    stage.classList.add('fab-alarm');
    siren = audio.siren(); audio.thud(0.45); navigator.vibrate?.([120, 80, 120]);
  }
  function blackout() {
    dark = true; siren?.stop(); hum?.stop(0.05); audio.slam(); hud.hidden = true;
    const chant = panel('fab-voices');
    stage.append(chant);
    // Tres frases. Cada una regresa con más bocas.
    let at = 500;
    for (const [round, [clip, text]] of [...phrases, ...phrases].entries()) {
      later(() => {
        audio.chorus(clip, 3 + round, 0.34 + round * 0.05);
        const copies = 1 + round;
        for (let i = 0; i < copies; i++) {
          const p = el('p', i ? 'echo' : 'main', text);
          if (i) { p.style.left = 3 + (i * 37 + round * 23) % 52 + '%'; p.style.top = 4 + (i * 31 + round * 19) % 84 + '%'; }
          if (i) p.setAttribute('aria-hidden', 'true');
          chant.append(p);
        }
        audio.heart(0.9);
      }, at);
      at += [3500, 1900, 2500, 1500, 1200, 1900][round];
    }
    later(() => { chant.remove(); audio.static(0.3); }, at);
    later(() => go('TEST_AGI'), at + 600);
  }

  /* ------------------------------------------------------------ dibujo */
  function crewSprite(r, frame, scale) {
    return art.get(frame + '.png', scale, '#0b151c', mix(0.74, 0.30, r.depth));
  }
  function drawCrew(dt, t, y0) {
    const floor = y0 - 8, horizon = Math.round(y0 * 0.62);
    for (const r of crew) {
      const awake = trap >= 0 || chips >= r.wakes;
      r.woke = clamp(r.woke + (awake ? dt * 1.6 : -dt));
      const scale = Math.round(mix(0.22, 0.60, r.depth) * 25) / 25, foot = mix(horizon + 8, floor, r.depth ** 0.8);
      let frame = 'robot-trabaja-' + (Math.floor(t * 1.5 + r.beat) % 2 + 1);
      if (r.woke > 0.5) frame = trap > 0.25 && r.red ? 'robot-amenaza' : 'robot-mira';
      // Al acercarse la décima pieza todos dan un paso al frente.
      const step = awake && !calm.matches ? clamp((chips - 6) / 4) * 0.1 : 0;
      const x = r.x * screen.w, y = foot + step * 26, grow = 1 + step * 1.2;
      const footing = Math.round(32 * scale * grow);
      c.fillStyle = 'rgba(5,10,14,.45)';
      c.fillRect(Math.round(x) - footing, Math.round(y) - 2, footing * 2, 3);
      screen.put(crewSprite(r, frame, scale), x, y, grow, { flip: r.x > 0.5 });
    }
  }
  function drawBelt(y) {
    const { w, h } = screen;
    c.fillStyle = '#10181e'; c.fillRect(0, y - 6, w, h - y + 6);
    c.fillStyle = '#26333b'; c.fillRect(0, y - 6, w, 14);
    c.fillStyle = '#141c22';
    for (let x = belt - 24; x < w; x += 24) { c.fillRect(Math.round(x), y - 6, 2, 14); c.fillRect(Math.round(x) + 12, y - 2, 1, 8); }
    c.fillStyle = '#5d6f78'; c.fillRect(0, y - 7, w, 1);
    c.fillStyle = '#3c4a52'; c.fillRect(0, y + 8, w, 6);
    c.fillStyle = '#9a7a22';
    for (let x = 0; x < w; x += 16) c.fillRect(x, y + 10, 8, 2);
    c.fillStyle = '#0a1014'; c.fillRect(0, y + 14, w, 3);
    for (let x = 14; x < w; x += 58) { c.fillStyle = '#1c262d'; c.fillRect(x, y + 17, 7, h); c.fillStyle = '#2c3941'; c.fillRect(x, y + 17, 2, h); }
  }
  function drawTray(t) {
    const { w, h } = screen, y = trayY(), half = Math.min(w * 0.46, 150), chip = sprite('chip-ia.png');
    c.fillStyle = '#070c10'; c.fillRect(0, y + 14, w, h);
    c.fillStyle = '#1b262d'; c.beginPath(); c.moveTo(w / 2 - half, y); c.lineTo(w / 2 + half, y); c.lineTo(w / 2 + half + 14, h); c.lineTo(w / 2 - half - 14, h); c.fill();
    c.fillStyle = '#4d5f68'; c.fillRect(w / 2 - half, y - 2, half * 2, 2);
    c.fillStyle = '#0c2a30'; c.fillRect(w / 2 - half + 6, y + 3, half * 2 - 12, h - y);
    c.fillStyle = 'rgba(70,200,215,' + (0.10 + 0.04 * Math.sin(t * 1.7)) + ')'; c.fillRect(w / 2 - half + 6, y + 3, half * 2 - 12, h - y);
    const positions = traySlots();
    for (let i = 0; i < positions.length; i++) {
      if (held?.slot !== i) screen.put(chip, positions[i], y + 28);
    }
  }
  /* La mano va hacia el chip con los dedos abiertos, los cierra al tomarlo, los afloja sobre el zócalo y los abre al soltar. */
  function moveGlove(dt, t) {
    const { w, h } = screen, rest = [w * 0.86, h - 12 + (calm.matches ? 0 : Math.sin(t * 1.1) * 2)];
    glove ??= { x: rest[0], y: rest[1], grip: 0.25, turn: 0, linger: 0 };
    const from = glove.x;
    let grip = 0.25 + (calm.matches ? 0 : 0.14 * Math.sin(t * 0.8));
    if (held) {
      const near = calm.matches || trap >= 0 ? 1 : clamp(held.time / 0.17);
      held.from ??= [glove.x, glove.y];
      glove.x = mix(held.from[0], held.x + (held.dx || 0), ease(near)); glove.y = mix(held.from[1], held.y + (held.dy || 0) - 2, ease(near));
      grip = trap >= 0 ? 1 : near < 0.65 ? 0 : held.v < 230 && target(held.x, held.y) ? 0.55 : 0.78;
    } else if (glove.linger > 0) { glove.linger -= dt; grip = 0; }
    else { const k = Math.min(1, dt * 4.5); glove.x += (rest[0] - glove.x) * k; glove.y += (rest[1] - glove.y) * k; }
    glove.grip += clamp(grip - glove.grip, -dt * 5.5, dt * 5.5);
    // El antebrazo se queda un poco atrás al mover la mano de lado.
    const lag = dt && !calm.matches ? clamp((glove.x - from) / dt / 1500, -0.12, 0.12) : 0, turn = (glove.x / w - 0.62) * 0.34 + lag;
    glove.turn += (turn - glove.turn) * Math.min(1, dt * 8);
  }
  function drawGlove(row) {
    const img = sprite('mano-guante.png'), { w, h, cx, cy, frames } = GLOVE;
    if (!img.naturalWidth) return;
    c.save();
    c.translate(Math.round(glove.x), Math.round(glove.y));
    c.rotate(Math.round(glove.turn * 60) / 60);
    c.drawImage(img, Math.round(clamp(glove.grip) * (frames - 1)) * w, row * h, w, h, -cx, -cy, w, h);
    c.restore();
  }
  function drawHand() {
    drawGlove(0);
    if (!held) return;
    const x = held.x + (held.dx || 0), y = held.y + (held.dy || 0);
    screen.put(sprite('chip-ia.png'), x, y + 13);
    drawGlove(1);
    const b = target(x, y);
    if (b) { const [sx, sy] = socketAt(b); c.strokeStyle = held.v < 230 ? '#7df0c8' : '#f2b45c'; c.lineWidth = 1; c.strokeRect(Math.round(sx) - 16.5, Math.round(sy) - 12.5, 33, 25); }
  }
  /* Rostros en fila a cada lado. Se dibujan de atrás hacia delante para que ninguno tape la cara del otro. */
  function drawLurkers(dt, t) {
    const { w, h } = screen, spots = w > h ? FILE.wide : FILE.tall;
    for (let n = spots.length - 1; n >= 0; n--) for (const side of [0, 1]) {
      const here = trap >= 0 || chips >= ARRIVES[n][side], [x, y, scale] = spots[n];
      const k = lurkers[n][side] = calm.matches ? Number(here) : clamp(lurkers[n][side] + (here ? dt * 0.9 : -dt));
      if (!k) continue;
      const breathe = calm.matches ? 0 : Math.sin(t * 1.4 + n * 1.3 + side * 2) * 1.6;
      const face = art.get((n + side) % 2 || trap >= 0 ? 'robot-rostro-alerta.png' : 'robot-rostro.png', 1, '#04080b', 0.34 + n * 0.14, n > 0);
      const at = x * w - (1 - ease(k)) * 90 * scale;
      screen.face(face, side ? w - at : at, y * h + breathe, scale, { turn: side ? -0.05 : 0.05, flip: Boolean(side) });
    }
  }
  function drawShade() {
    const { w, h } = screen, f = trap >= 0 ? 1 : fear(), tag = w + 'x' + h + ':' + f.toFixed(2);
    if (shade?.tag !== tag) {
      const cv = document.createElement('canvas'), k = cv.getContext('2d');
      cv.width = w; cv.height = h; cv.tag = tag;
      const g = k.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * mix(0.34, 0.2, f), w / 2, h * 0.52, Math.hypot(w, h) * mix(0.56, 0.45, f));
      g.addColorStop(0, 'rgba(2,5,8,0)'); g.addColorStop(0.6, 'rgba(2,5,8,' + mix(0.5, 0.72, f) + ')'); g.addColorStop(1, 'rgba(1,3,5,.97)');
      k.fillStyle = g; k.fillRect(0, 0, w, h);
      shade = cv;
    }
    c.drawImage(shade, 0, 0);
  }

  const stop = loop((dt, t) => {
    const oldWidth = screen.w;
    if (screen.fit()) {
      for (const b of bodies) {
        b.x *= screen.w / oldWidth;
        if (b.chip) b.chip.age = INSERT_TIME;
      }
      held = null; falls = []; glove = null;
      guide();
    }
    const { w, h } = screen, y = line();
    if (dark) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); return; }
    if (!hum && audio.live) hum = audio.drone({ hz: 49, gain: 0.06, air: 0.05, airHz: 300 });
    if (chips < GOAL) advance(dt);
    else {
      // Si se recarga en la pausa final, el robot reaparece con el chip montado.
      if (!bodies.length) {
        spawn(w / 2);
        bodies[0].chip = { x: w / 2, y: y + 8 + SOCKET.y, age: INSERT_TIME };
      }
      if (trap >= 0) trap += dt;
      else if ((lastMountTime += dt) >= 1) spring();
    }
    if (held && trap < 0) moveHeld(dt);

    // Fondo con un respiro de cámara que crece con el miedo.
    const sway = calm.matches ? 0 : Math.sin(t * (1.1 + fear())) * mix(0.6, 2.4, fear());
    c.fillStyle = '#05090c'; c.fillRect(0, 0, w, h);
    screen.cover(sprite('fabrica-fondo.webp'), { fy: 0.66, y: y - 6, zoom: 1.03, dx: sway });
    drawCrew(dt, t, y);
    drawBelt(y);
    const robot = sprite('robot-mira.png'), chip = sprite('chip-ia.png');
    for (const b of bodies) {
      c.fillStyle = '#31404a'; c.fillRect(Math.round(b.x) - 42, y + 2, 84, 6);
      screen.put(robot, b.x, y + 8);
      const [sx, sy] = socketAt(b), left = Math.round(sx) - SOCKET.w / 2, top = sy - SOCKET.h / 2;
      c.fillStyle = '#ac8250'; c.fillRect(left, top, SOCKET.w, SOCKET.h);
      c.fillStyle = '#132125'; c.fillRect(left + 1, top + 1, SOCKET.w - 2, SOCKET.h - 2);
      c.strokeStyle = '#70b9af'; c.strokeRect(left + 3.5, top + 3.5, SOCKET.w - 7, SOCKET.h - 7);
      for (let px = 5; px < SOCKET.w - 3; px += 4) {
        c.fillStyle = '#d0a45a'; c.fillRect(left + px, top + 2, 2, 2); c.fillRect(left + px, top + SOCKET.h - 4, 2, 2);
      }
      if (b.chip) {
        b.chip.age = Math.min(INSERT_TIME, b.chip.age + dt);
        const k = ease(b.chip.age / INSERT_TIME), size = mix(1, 0.64, k);
        screen.put(chip, mix(b.chip.x, sx, k), mix(b.chip.y, sy, k) + Math.round(13 * size), size);
      }
    }
    drawTray(t);
    for (const f of falls) { f.t += dt; screen.put(sprite('chip-ia.png'), mix(f.x, w / 2, ease(clamp(f.t / 0.5))), mix(f.y + 13, trayY() + 28, clamp(f.t / 0.5) ** 2)); }
    falls = falls.filter(f => f.t < 0.5);
    moveGlove(dt, t);
    drawHand();
    drawShade();
    drawLurkers(dt, t);

    // Luz que falla: caídas suaves, separadas por varios segundos.
    flicker.t -= dt;
    if (flicker.t < 0) { flicker = { t: mix(7, 2.6, fear()) + Math.random() * 3, v: 1 }; if (chips > 1) audio.hiss(0.12, 0.03, { from: 5000 }); }
    flicker.v = Math.max(0, flicker.v - dt * 1.8);
    if (flicker.v && trap < 0) { c.fillStyle = 'rgba(0,2,4,' + flicker.v * mix(0.14, 0.4, fear()) + ')'; c.fillRect(0, 0, w, h); }

    if (trap >= 0) {
      const red = calm.matches ? 0.42 : 0.36 + 0.14 * Math.sin(trap * 5.6);                  // menos de un pulso por segundo
      c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(255,' + Math.round(92 - red * 90) + ',' + Math.round(84 - red * 90) + ')'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(190,8,16,' + red * 0.5 + ')'; c.fillRect(0, 0, w, h);
      if (trap > 1.5) blackout();                                                            // del rojo, directo al negro
      return;
    }
    // Sonido de la nave.
    clank -= dt; pulse -= dt; breath -= dt;
    if (clank < 0) { clank = mix(4.2, 1.5, fear()) + Math.random() * 2; audio.clang(mix(0.012, 0.045, fear()), 1 + Math.random()); }
    if (chips >= 7 && pulse < 0) { pulse = mix(1.05, 0.62, (chips - 7) / 2); audio.heart((chips - 6) / 3); }
    if (chips >= 4 && breath < 0) { breath = mix(3, 1.7, fear()); audio.breath(fear() * 0.7, Math.random() > 0.5); }
    if (captionUntil > 0 && (captionUntil -= dt) <= 0) caption.textContent = '';
  }, 45);

  if (trap >= 0) {
    siren = audio.siren();
    stage.classList.add('fab-alarm');
  }
  return () => { stop(); audio.hush(); events.forEach(([n, f]) => stage.removeEventListener(n, f)); stage.removeAttribute('aria-label'); delete stage.dataset.fear; };
}
