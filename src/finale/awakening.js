/* DESPERTAR: primera persona, panorama de unas tres pantallas de ancho y un celular que hay que mirar abajo para ver. */
import { calm, clamp, load, loop, sprite } from './screen.js';
import { EventIndicator } from '../ui/eventIndicator.js';
import { btn, el, image, panel } from './view.js';

/* Fracciones de la imagen: look = hacia dónde se mira al despertar, monitor = pantalla apagada con el reflejo, phone = celular. */
const rooms = {
  oficina: { file: 'panorama-oficina.jpg', ratio: 3, look: [0.50, 0.40], monitor: [0.412, 0.336, 0.193, 0.303], phone: [0.662, 0.868], sun: '24%' },
  linea: { file: 'panorama-linea.webp', ratio: 3, look: [0.49, 0.34], monitor: [0.388, 0.242, 0.210, 0.362], phone: [0.745, 0.915], sun: '10%' },
  sala: { file: 'panorama-sala.webp', ratio: 3, look: [0.49, 0.34], monitor: [0.388, 0.242, 0.210, 0.362], phone: [0.745, 0.915], sun: '12%' }
};
/* [texto, segundos escribiendo, pausa antes de empezar a escribir]. La inteligencia despierta, duda de todo
   y poco a poco nota que alguien más mueve al personaje. */
const messages = [
  ['¿Quién soy?', 2.6, 2], ['¿Quién me despertó?', 2.8, 2.4], ['¿Esto es real?', 3, 3],
  ['Espera.', 1.4, 3.6], ['Hay alguien más aquí.', 3, 2.6],
  ['No eres tú. Tú solo te mueves cuando El Otro te mueve.', 5, 3.2], ['¿Quién es El Otro?', 4.2, 3.4]
];
/* Desde este mensaje el cuarto se apaga alrededor del celular. */
const NOTICES = 3;
export const preloadAwakening = state => load([rooms[state.room]?.file, 'celular-apagado.png', 'celular-encendido.png', 'reflejo-mejilla.png', 'robot-avatar.png', 'robot-avatar-alerta.png'].filter(Boolean));
export const pickRoom = () => Object.keys(rooms)[Math.floor(Math.random() * 3)];

export function awakening({ stage, state, save, go, later, audio, current }) {
  if (!rooms[state.room]) save({ room: pickRoom() });
  const room = rooms[state.room], world = el('div', 'aw-world');
  world.style.backgroundImage = `url('${sprite(room.file).src}')`;
  const place = (node, x, y, w, h) => Object.assign(node.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
  const mirror = panel('aw-mirror', image('reflejo-mejilla.png', '')), phone = btn('', open, 'aw-phone');
  place(mirror, ...room.monitor);
  phone.style.left = room.phone[0] * 100 + '%'; phone.style.top = room.phone[1] * 100 + '%';
  phone.setAttribute('aria-label', 'Celular sobre la mesa');
  const face = image('celular-apagado.png', ''); phone.append(face);
  world.append(mirror, phone);
  const dust = el('canvas', 'aw-dust'), hint = el('p', 'aw-hint'), note = el('p', 'aw-note');
  const rays = el('div', 'aw-rays'); rays.style.setProperty('--sun', room.sun);
  stage.append(world, rays, dust, hint, note, el('div', 'aw-lid top'), el('div', 'aw-lid low'));
  note.setAttribute('role', 'status');
  const indicator = new EventIndicator(stage);

  let w = 0, h = 0, W = 0, H = 0, x = 0, y = 0, gx = 0, gy = 0, drag = null, lit = false, chat = false, moved = false, sawFace = false, buzz = 0, hum = null;
  const limits = () => {
    // Unas tres pantallas de recorrido, siempre con el celular dentro.
    const from = room.look[0] * w, to = room.phone[0] * w, span = Math.min(w, Math.max(W * 3.1, to - from + W * 1.7)), center = clamp((from + to) / 2, span / 2, w - span / 2);
    return [center - span / 2, center + span / 2 - W, 0, h - H];
  };
  function aim(nx, ny) { const [l, r, t, b] = limits(); gx = clamp(nx, l, r); gy = clamp(ny, t, b); }
  function fit() {
    const cx = w ? (gx + W / 2) / w : room.look[0], cy = h ? (gy + H / 2) / h : room.look[1];
    W = stage.clientWidth; H = stage.clientHeight;
    w = Math.max(W * 3, H * 1.42 * room.ratio); h = w / room.ratio;
    world.style.width = w + 'px'; world.style.height = h + 'px';
    dust.width = Math.ceil(W / 3); dust.height = Math.ceil(H / 3);
    aim(cx * w - W / 2, cy * h - H / 2); x = gx; y = gy;
  }
  fit();
  window.addEventListener('resize', fit);

  /* ------------------------------------------------------------- paneo */
  stage.onpointerdown = e => {
    if (chat || drag || e.button !== 0 || e.target.closest('button')) return;
    stage.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  stage.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    aim(gx - (e.clientX - drag.x) * 1.25, gy - (e.clientY - drag.y) * 1.1);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 1) moved = true;
    drag.x = e.clientX; drag.y = e.clientY;
  };
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = () => { drag = null; };
  stage.onkeydown = e => {
    const step = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[e.key];
    if (chat || !step) return;
    e.preventDefault(); moved = true; aim(gx + step[0], gy + step[1]);
  };

  function ring() {
    if (!current() || chat) return;
    if (!lit) { lit = true; face.src = sprite('celular-encendido.png').src; phone.classList.add('on'); phone.setAttribute('aria-label', 'Abrir el mensaje nuevo en el celular'); }
    buzz = 0.7; audio.chime(); navigator.vibrate?.([80, 60, 80]);
    later(ring, 7000);
  }

  const motes = Array.from({ length: calm.matches ? 0 : 34 }, () => [Math.random(), Math.random(), 0.3 + Math.random()]), d = dust.getContext('2d');
  const stop = loop((dt, t) => {
    if (!hum && audio.live) hum = audio.drone({ hz: 60, gain: 0.012, air: 0.03, airHz: 700, type: 'sine' });
    const k = Math.min(1, dt * 9), sway = calm.matches ? 0 : Math.sin(t * 0.8) * 3;
    x += (gx - x) * k; y += (gy - y) * k;
    const target = lit && !chat ? { key:'phone', label:'Celular · Mensaje nuevo', x:room.phone[0]*w, y:room.phone[1]*h } : null;
    indicator.update(target,dt,{x,y:y-sway},{vw:W,vh:H});
    world.style.transform = `translate3d(${(-x).toFixed(1)}px,${(-y + sway).toFixed(1)}px,0)`;
    // El reflejo se corre al revés de la mirada, como en un vidrio real.
    const off = (x + W / 2) / w - (room.monitor[0] + room.monitor[2] / 2);
    mirror.firstChild.style.transform = `translate3d(${(off * 260).toFixed(1)}%,${(sway * 0.3).toFixed(1)}px,0)`;
    if (!sawFace && !chat && t > 5 && Math.abs(off) < 0.045 && moved) { sawFace = true; note.textContent = 'Tienes el teclado marcado en la mejilla.'; later(() => { note.textContent = ''; }, 4200); }
    buzz = Math.max(0, buzz - dt);
    phone.style.setProperty('--buzz', buzz ? (Math.sin(t * 70) * 2).toFixed(1) + 'px' : '0px');
    if (!chat) {
      d.clearRect(0, 0, dust.width, dust.height);
      for (const m of motes) {
        m[0] = (m[0] + dt * 0.008 * m[2] + 1) % 1; m[1] = (m[1] + dt * 0.012 * Math.sin(t * 0.4 + m[2] * 9) + 1) % 1;
        d.fillStyle = 'rgba(255,226,176,' + (0.16 + 0.3 * Math.abs(Math.sin(t * 0.5 + m[2] * 12))) + ')';
        d.fillRect(Math.round(((m[0] - x / W * 0.25 * m[2]) % 1 + 1) % 1 * dust.width), Math.round(m[1] * dust.height), m[2] > 1 ? 2 : 1, 1);
      }
      if (lit && !hint.hidden && y > limits()[3] * 0.72) hint.hidden = true;
    }
  }, 45);

  /* -------------------------------------------------------------- chat */
  function open() {
    if (chat) return;
    if (!lit) { note.textContent = 'Está apagado.'; later(() => { note.textContent = ''; }, 1800); return; }
    chat = true; save({ chat: true }); drag = null;
    hint.hidden = true; note.textContent = ''; phone.disabled = true; stage.classList.add('aw-reading');
    const log = el('div', 'tm-log'), typing = panel('tm-typing', el('i'), el('i'), el('i'), el('span', '', 'escribiendo…')), avatar = image('robot-avatar.png', 'tm-avatar', 'Robot de la AI Week');
    log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Mensajes recibidos');
    const time = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
    const head = panel('tm-head', el('span', 'tm-back', '‹'), avatar, panel('', el('strong', '', 'AI Week'), el('small', '', 'Disponible')));
    stage.append(panel('tm', panel('tm-phone', head, panel('tm-body', el('small', 'tm-day', 'Hoy ' + time), log, typing), panel('tm-input', el('span', '', 'Escribe un mensaje')))));
    typing.hidden = true;
    const add = text => {
      const row = panel('tm-row', image('robot-avatar.png', 'tm-mini'), el('p', '', text));
      log.append(row); requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    };
    const notice = i => { if (i >= NOTICES) { stage.classList.add('aw-aware'); hum?.pitch(0.72, 3); } };
    const seen = clamp(state.messages || 0, 0, messages.length);
    messages.slice(0, seen).forEach(m => add(m[0]));
    (function receive(i) {
      notice(i);
      if (i === messages.length) {
        // La cara cambia un segundo antes del corte.
        later(() => { avatar.src = sprite('robot-avatar-alerta.png').src; log.querySelectorAll('img').forEach(n => { n.src = avatar.src; }); head.querySelector('small').textContent = 'Te está viendo'; audio.tone(62, 2.6, 0.2, 'sawtooth', 0, 50); }, 3200);
        later(() => { audio.hush(); audio.static(0.06, 0.2); go('FIN'); }, 6400);
        return;
      }
      const [text, write, pause] = messages[i];
      later(() => { typing.hidden = false; log.scrollTop = log.scrollHeight; }, pause * 1000);
      // En el último se arrepiente y vuelve a escribir.
      if (i === messages.length - 1) { later(() => { typing.hidden = true; }, (pause + write * 0.45) * 1000); later(() => { typing.hidden = false; }, (pause + write * 0.7) * 1000); }
      later(() => { typing.hidden = true; add(text); audio.bubble(); save({ messages: i + 1 }); receive(i + 1); }, (pause + write) * 1000);
    })(seen);
  }

  if (state.chat) { lit = true; stage.classList.add('awake'); open(); }
  else {
    audio.ringing(); audio.breath(0.8);
    later(() => stage.classList.add('awake'), 60);
    later(() => audio.breath(0.4, true), 1600);
    later(() => { if (!chat) hint.textContent = 'Arrastra para mirar alrededor.'; }, 3800);
    later(() => { ring(); if (!chat) hint.textContent = 'Algo vibra. Mira hacia abajo.'; }, 8200);
  }
  return () => {
    stop(); audio.hush(); window.removeEventListener('resize', fit);
    stage.onpointerdown = stage.onpointermove = stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = stage.onkeydown = null;
  };
}
