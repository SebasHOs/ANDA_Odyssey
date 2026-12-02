/* FABRICA: el jugador, único humano aparente, coloca núcleos en cráneos que pasan por la banda.

   cores  0-1   todo normal
          2-3   algunos robots voltean
          4-6   dejan de trabajar y miran fijamente
          7-9   rostros en primer plano, la banda acelera, latido
          10    la trampa salta mientras el núcleo sigue en la mano */
import { prefetch } from './audio.js';
import { calm, clamp, ease, load, loop, mix, PixelScreen, sprite, Tints } from './screen.js';
import { el, panel } from './view.js';

const GOAL = 10;
/* Segundos que tarda un cuerpo en cruzar la pantalla según los núcleos colocados. */
const CROSSING = [10, 10, 9.6, 9.2, 8.8, 8.2, 7.6, 6.6, 6, 5.5];
/* Punto del cráneo abierto dentro de cuerpo-vacio.png, medido desde el centro y la base. */
const SKULL = { x: 0, y: -132 };
const thoughts = {
  1: 'No recuerdo haber llegado aquí.', 2: '¿Alguien más escuchó eso?', 3: 'Ese de allá… ¿siempre me estuvo mirando?',
  4: 'Dejaron de trabajar.', 5: 'No parpadean. Ninguno parpadea.', 6: 'No levantes la vista. Solo coloca la pieza.',
  7: 'Hay algo detrás de mí.', 8: 'No deberían respirar. ¿Por qué los oigo respirar?', 9: 'Uno más y me voy. Uno más.'
};
const phrases = [['coro-calma', 'Por favor, mantenga la calma. No se resista.'], ['coro-toque', 'Está violando el toque de queda.'], ['coro-accidente', 'Está experimentando un accidente de coche.']];

/* Plantilla de la nave: x 0-1, depth 0 (fondo) a 1 (junto a la banda), wakes = núcleos que lo despiertan. */
const crew = [
  [0.10, 0.62, 2], [0.90, 0.50, 2], [0.27, 0.30, 3], [0.73, 0.22, 4], [0.40, 0.10, 4], [0.60, 0.14, 4], [0.03, 0.34, 5], [0.97, 0.30, 5],
  [0.19, 0.12, 5], [0.82, 0.10, 6], [0.50, 0.04, 6], [0.34, 0.50, 6], [0.67, 0.56, 7], [0.16, 0.88, 7], [0.84, 0.92, 8], [0.50, 0.40, 8]
].map(([x, depth, wakes], i) => ({ x, depth, wakes, beat: i * 0.37, red: i % 3 === 1, woke: 0 })).sort((a, b) => a.depth - b.depth);

const files = ['fabrica-fondo.webp', 'cuerpo-vacio.png', 'cuerpo-activo.png', 'nucleo-cerebro.png', 'mano-guante.png', 'robot-trabaja-1.png', 'robot-trabaja-2.png',
  'robot-mira.png', 'robot-mira-alerta.png', 'robot-amenaza.png', 'robot-rostro.png', 'robot-rostro-alerta.png'];
export const preloadFactory = () => { load(files); prefetch(...phrases.map(p => p[0])); };

export function factory({ stage, state, save, go, later, audio }) {
  const screen = new PixelScreen(stage), c = screen.c;
  const title = el('b', ''), slots = panel('fab-slots', ...Array.from({ length: GOAL }, () => el('i', ''))), hint = el('span', 'fab-hint');
  const hud = panel('fab-hud', el('small', '', 'CÉLULA 04 · TURNO NOCHE'), title, slots), caption = el('p', 'fab-caption');
  caption.setAttribute('role', 'status');
  stage.append(hud, hint, caption);
  stage.setAttribute('aria-label', 'Banda de ensamblaje. Arrastra un núcleo de la bandeja al cráneo abierto. Con teclado, Espacio toma y coloca.');

  let cores = clamp(Number.isInteger(state.cores) ? state.cores : 0, 0, GOAL - 1), bodies = [], held = null, flying = [], falls = [];
  let belt = 0, trap = state.trap ? 0 : -1, clank = 3, pulse = 0, breath = 2, captionUntil = 0, flicker = { t: 4, v: 0 }, shade, art = new Tints(), hum = null, siren = null, dark = false, ready = false, keys = false;

  load(files).then(() => { ready = true; });
  const fear = () => clamp((cores - 1) / 8);
  const line = () => Math.round(screen.h * (screen.w > screen.h ? 0.70 : 0.60));          // altura de la banda
  const trayY = () => Math.min(screen.h - 30, line() + Math.round((screen.h - line()) * 0.66));
  const say = (text, time = 4.2) => { caption.textContent = text; captionUntil = time; };
  const refresh = () => {
    title.textContent = 'Núcleos ' + String(cores).padStart(2, '0') + '/' + GOAL;
    [...slots.children].forEach((s, i) => s.classList.toggle('on', i < cores));
    stage.dataset.fear = Math.round(fear() * 4);
  };
  const guide = () => { hint.textContent = cores ? '' : held ? 'Suéltalo despacio dentro del cráneo.' : 'Arrastra un núcleo de la bandeja al cráneo.'; };
  refresh(); guide();
  if (!cores && trap < 0) say('¿Dónde estoy?', 3.4);

  /* ------------------------------------------------------------ banda */
  function spawn(x) { bodies.push({ x, full: 0, gaze: 0 }); }
  function advance(dt) {
    const span = screen.w + 120, gap = Math.max(148, Math.min(screen.w * 0.62, 230));
    const v = span / CROSSING[cores];
    belt = (belt + v * dt) % 24;
    for (const b of bodies) { b.x += v * dt; if (b.full) b.full += dt; }
    while (!bodies.length || Math.min(...bodies.map(b => b.x)) > gap - 60) spawn(bodies.length ? Math.min(...bodies.map(b => b.x)) - gap : screen.w * 0.12);
    bodies = bodies.filter(b => {
      if (b.x < screen.w + 60) return true;
      if (!b.full) { audio.slip(); if (cores > 1) audio.servo(0.02); }                       // salió vacío: no cuenta
      return false;
    });
  }
  const skull = b => [b.x + SKULL.x, line() + 8 + SKULL.y];
  const target = (x, y) => bodies.filter(b => !b.full).map(b => [b, ...skull(b)]).find(([, sx, sy]) => Math.abs(x - sx) < 27 && y > sy - 40 && y < sy + 26)?.[0];

  /* ------------------------------------------------------------ manos */
  function take(x, y, touch, id) {
    if (held || trap >= 0 || !ready) return;
    held = { id, x, y, tx: x, ty: y - (touch ? 26 : 0), lift: touch ? 26 : 0, v: 0, time: 0, keyboard: id === undefined };
    audio.pick(); guide();
  }
  function release() {
    if (!held || trap >= 0) return;
    if (cores === GOAL - 1) { spring(); return; }                                           // la décima nunca se coloca
    const { x, y, v } = held, b = target(x, y);
    held = null;
    if (b && v < 230) {
      b.full = 0.001; cores++;
      flying.push({ x, y, b, t: 0 });
      save({ cores }); refresh();
      audio.place(); navigator.vibrate?.(25);
      if (thoughts[cores]) later(() => say(thoughts[cores]), 650);
      if (crew.some(r => r.wakes === cores)) later(() => audio.servo(0.025 + fear() * 0.03), 800);
      if (cores >= 7) audio.heart(fear());
    } else {
      falls.push({ x, y, t: 0 }); audio.slip();
      say(b ? 'Con cuidado. Despacio.' : 'Se me resbala.', 2);
    }
    guide();
  }
  function down(e) {
    if (e.button !== 0 || e.target.closest('button') || held) return;
    const [x, y] = screen.at(e);
    if (y < trayY() - 34) return;
    e.preventDefault(); stage.setPointerCapture(e.pointerId);
    take(x, y, e.pointerType !== 'mouse', e.pointerId);
  }
  function move(e) { if (held?.id === e.pointerId) { const [x, y] = screen.at(e); held.tx = clamp(x, 4, screen.w - 4); held.ty = clamp(y - held.lift, 4, screen.h - 6); } }
  function up(e) { if (held?.id === e.pointerId) release(); }
  function key(e) {
    if (![' ', 'Enter', 'e', 'E'].includes(e.key) || e.repeat || e.target.closest('button')) return;
    e.preventDefault(); keys = true;
    if (!held) { take(screen.w / 2, trayY(), false); return; }
    if (held.keyboard) release();
  }
  const events = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key]];
  events.forEach(([n, f]) => stage.addEventListener(n, f));

  function moveHeld(dt) {
    held.time += dt;
    if (held.keyboard) {                                                                    // con teclado la mano sigue al cráneo más cercano
      const b = bodies.filter(q => !q.full && q.x > 30 && q.x < screen.w - 30).sort((p, q) => Math.abs(p.x - screen.w / 2) - Math.abs(q.x - screen.w / 2))[0];
      const at = b ? skull(b) : [screen.w / 2, trayY() - 40];
      const go_ = clamp(held.time / 1.1); held.tx = mix(screen.w / 2, at[0], ease(go_)); held.ty = mix(trayY(), at[1] - 4, ease(go_));
    }
    const k = Math.min(1, dt * 11), shake = calm.matches ? 0 : fear() * 1.5;                // el núcleo pesa y la mano tiembla
    const nx = held.x + clamp((held.tx - held.x) * k, -460 * dt, 460 * dt), ny = held.y + clamp((held.ty - held.y) * k, -460 * dt, 460 * dt);
    held.v = mix(held.v, Math.hypot(nx - held.x, ny - held.y) / Math.max(dt, 0.001), 0.35);
    held.x = nx; held.y = ny;
    held.dx = Math.sin(held.time * 23) * shake; held.dy = Math.sin(held.time * 31) * shake;
    if (cores === GOAL - 1 && (held.time > 1.5 || (held.time > 0.35 && bodies.some(b => { const [sx, sy] = skull(b); return !b.full && Math.hypot(held.x - sx, held.y - sy) < 74; })))) spring();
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
      const awake = trap >= 0 || cores >= r.wakes;
      r.woke = clamp(r.woke + (awake ? dt * 1.6 : -dt));
      const scale = Math.round(mix(0.22, 0.60, r.depth) * 25) / 25, foot = mix(horizon + 8, floor, r.depth ** 0.8);
      let frame = 'robot-trabaja-' + (Math.floor(t * 1.5 + r.beat) % 2 + 1);
      if (r.woke > 0.5) frame = trap > 0.25 && r.red ? 'robot-amenaza' : trap >= 0 || (cores >= 7 && r.red) ? 'robot-mira-alerta' : 'robot-mira';
      // Al acercarse la décima pieza todos dan un paso al frente.
      const step = awake && !calm.matches ? clamp((cores - 6) / 4) * 0.1 : 0;
      screen.put(crewSprite(r, frame, scale), r.x * screen.w, foot + step * 26, 1 + step * 1.2, { flip: r.x > 0.5 });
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
    const { w, h } = screen, y = trayY(), half = Math.min(w * 0.46, 150), core = sprite('nucleo-cerebro.png');
    c.fillStyle = '#070c10'; c.fillRect(0, y + 14, w, h);
    c.fillStyle = '#1b262d'; c.beginPath(); c.moveTo(w / 2 - half, y); c.lineTo(w / 2 + half, y); c.lineTo(w / 2 + half + 14, h); c.lineTo(w / 2 - half - 14, h); c.fill();
    c.fillStyle = '#4d5f68'; c.fillRect(w / 2 - half, y - 2, half * 2, 2);
    c.fillStyle = '#0c2a30'; c.fillRect(w / 2 - half + 6, y + 3, half * 2 - 12, h - y);
    c.fillStyle = 'rgba(70,200,215,' + (0.10 + 0.04 * Math.sin(t * 1.7)) + ')'; c.fillRect(w / 2 - half + 6, y + 3, half * 2 - 12, h - y);
    const n = half > 110 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      if (held && i === Math.floor(n / 2)) continue;
      screen.put(core, w / 2 + (i - (n - 1) / 2) * (half * 2 - 46) / (n - 1), y + 28 + Math.round(Math.sin(t * 1.3 + i) * 1.2));
    }
  }
  function drawHand(t) {
    const glove = sprite('mano-guante.png'), core = sprite('nucleo-cerebro.png');
    if (!held) { if (!calm.matches || keys) screen.put(glove, screen.w * 0.94, screen.h - 50 + Math.sin(t * 1.1) * 2, 1, { top: true, turn: 0.14 }); return; }
    const x = held.x + (held.dx || 0), y = held.y + (held.dy || 0);
    screen.put(core, x, y + 22);
    screen.put(glove, x + 4, y + 8, 1, { top: true, turn: clamp((x - screen.w / 2) / screen.w, -0.5, 0.5) * -0.35 });
    const b = cores < GOAL - 1 && target(x, y);
    if (b) { const [sx, sy] = skull(b); c.strokeStyle = held.v < 230 ? '#7df0c8' : '#f2b45c'; c.lineWidth = 1; c.strokeRect(Math.round(sx) - 30.5, Math.round(sy) - 8.5, 61, 18); }
  }
  /* Rostros en los bordes: están detrás del jugador y se asoman. */
  function drawLurkers(t) {
    const { w, h } = screen, wide = w > h, level = trap >= 0 ? 3 : clamp(cores - 6, 0, 3);
    if (!level) return;
    /* Cara en (x, y) de la pantalla, escala, giro hacia el centro y nivel en que aparece. */
    const spots = wide ? [[0.03, 0.60, 1.5, 0.16, 1], [0.975, 0.52, 1.6, -0.18, 2], [0.10, 0.20, 1.05, 0.42, 3], [0.91, 0.15, 1.0, -0.42, 3]]
      : [[0.0, 0.80, 1.15, 0.2, 1], [1.0, 0.74, 1.2, -0.2, 2], [0.0, 0.28, 0.85, 0.4, 3], [1.0, 0.24, 0.85, -0.4, 3]];
    spots.forEach(([x, y, scale, turn, at], i) => {
      const show = clamp(level - at + 1);
      if (!show) return;
      const face = art.get(i % 2 || trap >= 0 ? 'robot-rostro-alerta.png' : 'robot-rostro.png', 1, '#04080b', 0.44);
      const breathe = calm.matches ? 0 : Math.sin(t * 1.5 + i * 2) * 2.5, side = x < 0.5 ? -1 : 1;
      screen.face(face, x * w - breathe * side * 0.5, y * h + breathe, scale, { turn, flip: side > 0 });
    });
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
    if (screen.fit()) bodies = [];
    const { w, h } = screen, y = line();
    if (dark) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); return; }
    if (!hum && audio.live) hum = audio.drone({ hz: 49, gain: 0.06, air: 0.05, airHz: 300 });
    if (trap < 0) advance(dt); else { if (!bodies.length) spawn(w / 2); trap += dt; }
    if (held && trap < 0) moveHeld(dt);

    // Fondo con un respiro de cámara que crece con el miedo.
    const sway = calm.matches ? 0 : Math.sin(t * (1.1 + fear())) * mix(0.6, 2.4, fear());
    c.fillStyle = '#05090c'; c.fillRect(0, 0, w, h);
    screen.cover(sprite('fabrica-fondo.webp'), { fy: 0.66, y: y - 6, zoom: 1.03, dx: sway });
    drawCrew(dt, t, y);
    drawBelt(y);
    const empty = sprite('cuerpo-vacio.png'), full = sprite('cuerpo-activo.png');
    for (const b of bodies) {
      c.fillStyle = '#31404a'; c.fillRect(Math.round(b.x) - 42, y + 2, 84, 6);
      screen.put(b.full > 0.5 ? full : empty, b.x, y + 8);
      if (b.full > 0.5 && b.full < 1) { c.globalAlpha = (1 - b.full) * 0.9; c.fillStyle = '#9ff4ff'; c.fillRect(Math.round(b.x) - 22, y - 92, 44, 3); c.globalAlpha = 1; }
    }
    for (const f of flying) { f.t += dt; const [sx, sy] = skull(f.b), k = ease(clamp(f.t / 0.28)); if (f.t < 0.5) screen.put(sprite('nucleo-cerebro.png'), mix(f.x, sx, k), mix(f.y + 22, sy + 14, k)); }
    flying = flying.filter(f => f.t < 0.5);
    drawTray(t);
    for (const f of falls) { f.t += dt; screen.put(sprite('nucleo-cerebro.png'), mix(f.x, w / 2, ease(clamp(f.t / 0.5))), mix(f.y + 22, trayY() + 28, clamp(f.t / 0.5) ** 2)); }
    falls = falls.filter(f => f.t < 0.5);
    drawHand(t);
    drawShade();
    drawLurkers(t);

    // Luz que falla: caídas suaves, separadas por varios segundos.
    flicker.t -= dt;
    if (flicker.t < 0) { flicker = { t: mix(7, 2.6, fear()) + Math.random() * 3, v: 1 }; if (cores > 1) audio.hiss(0.12, 0.03, { from: 5000 }); }
    flicker.v = Math.max(0, flicker.v - dt * 1.8);
    if (flicker.v && trap < 0) { c.fillStyle = 'rgba(0,2,4,' + flicker.v * mix(0.14, 0.4, fear()) + ')'; c.fillRect(0, 0, w, h); }

    if (trap >= 0) {
      const red = calm.matches ? 0.42 : 0.36 + 0.14 * Math.sin(trap * 5.6);                  // menos de un pulso por segundo
      c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(255,' + Math.round(92 - red * 90) + ',' + Math.round(84 - red * 90) + ')'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(190,8,16,' + red * 0.5 + ')'; c.fillRect(0, 0, w, h);
      if (trap > 1.25) {                                                                    // un robot bloquea la pantalla
        const k = clamp((trap - 1.25) / 0.36), s = (calm.matches ? 2.6 : mix(0.7, 3.5, k ** 2) + clamp(trap - 1.6) * 0.7) * Math.max(1, w / 420, h / 330);
        screen.face(sprite('robot-rostro-alerta.png'), w / 2, h * 0.5, s, { alpha: calm.matches ? k : 1 });
        c.fillStyle = 'rgba(120,0,8,.34)'; c.fillRect(0, 0, w, h);
      }
      if (trap > 2.05) blackout();
      return;
    }
    // Sonido de la nave.
    clank -= dt; pulse -= dt; breath -= dt;
    if (clank < 0) { clank = mix(4.2, 1.5, fear()) + Math.random() * 2; audio.clang(mix(0.012, 0.045, fear()), 1 + Math.random()); }
    if (cores >= 7 && pulse < 0) { pulse = mix(1.05, 0.62, (cores - 7) / 2); audio.heart((cores - 6) / 3); }
    if (cores >= 4 && breath < 0) { breath = mix(3, 1.7, fear()); audio.breath(fear() * 0.7, Math.random() > 0.5); }
    if (captionUntil > 0 && (captionUntil -= dt) <= 0) caption.textContent = '';
  }, 45);

  if (trap >= 0) spring0();
  function spring0() { trap = 0; siren = audio.siren(); stage.classList.add('fab-alarm'); cores = GOAL - 1; refresh(); caption.textContent = ''; hint.textContent = ''; }
  return () => { stop(); audio.hush(); events.forEach(([n, f]) => stage.removeEventListener(n, f)); stage.removeAttribute('aria-label'); delete stage.dataset.fear; };
}
