/* RETO 01 · "La primera conexión" — comedor de HARMAN AME, convertido en la sede de la
   AI WEEK 2026.

   Cinco estaciones, cinco interacciones distintas: la anfitriona que recibe en la puerta,
   un asistente que conversa sobre la IA, una computadora de práctica de prompts, el
   responsable de seguridad de la información y la terminal central del evento.

   Qué decide el servidor y qué decide esta clase:
     · el servidor guarda las respuestas, reparte las opciones barajadas y acredita los
       puntos (20 por acierto, sólo la primera vez que se contesta cada estación);
     · aquí se dirige la cámara, se escribe el diálogo, se anima y se evita que el jugador
       quede bloqueado.
   Por eso recargar, salir del comedor o volver a entrar nunca vuelve a sumar: el estado
   siempre se relee de /api/reto01/start.

   Todo el sonido se sintetiza en services/sfxBank.js y pasa por el bus de audio del juego: no
   hay archivos, ni voces, ni servicios externos. */

import { eventApi } from '../../services/eventApi.js';
import { settings } from '../../services/settings.js';
import { SCALE } from '../../scenes/interior/floorGeometry.js';
import { POSTS, SECRET, SCREEN, HOST, ZONE, actionOf, speakerOf } from './layout.js';
import { portraitFrames } from './portraits.js';
import { SfxBank } from '../../services/sfxBank.js';

const BADGE = { id: 'curiosidad', name: 'La curiosidad es un superpoder' };
const TYPE_MS = 17;          // milisegundos por letra del diálogo
const INTRO_GUARD = 7000;    // si la cinemática se atasca, se salta sola

const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
/** Interpolación suave para los viajes de cámara. */
const ease = (k) => k * k * (3 - 2 * k);

export class Reto01 {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.$ = (id) => document.getElementById(id);
    this.sfx = new SfxBank();
    this.state = null;        // lo que devuelve el servidor
    this.busy = false;        // hay un panel, una pausa o la cinemática en pantalla
    this.inZone = false;
    this.greeted = false;     // la cinemática de entrada ya se jugó en esta sesión
    this.tutorial = false;    // Ana ya explicó los controles
    this.intro = null;        // cinemática de entrada
    this.party = null;        // celebración final
    this.cam = null;          // viaje de cámara en curso
    this.type = null;         // texto escribiéndose
    this.portrait = { frames: null, talking: false, t: 0 };
    this.bind();
  }

  get max() { return (this.state?.perStation ?? 20) * POSTS.length; }

  bind() {
    this.$('r1Close').onclick = () => this.closePanel();
    this.$('r1Next').onclick = () => this.advance();
    this.$('r1Text').onclick = () => this.advance();
    this.$('r1Skip').onclick = () => this.skipIntro();
    this.$('r1Pause').onclick = () => this.pause();
    this.$('r1Resume').onclick = () => this.resume();
    this.$('r1Help').onclick = () => { this.resume(); this.ui.toggleHelp(); };
    this.$('r1Menu').onclick = () => { this.resume(); this.ui.openMainMenu(); };
    this.$('r1EndNext').onclick = () => this.finish();
    window.addEventListener('keydown', (ev) => this.onKey(ev));
  }

  /* ------------------------------------------------------------------ datos */
  async sync() {
    try {
      this.state = await eventApi('reto01/start', 'POST', {});
      this.paint();
      return this.state;
    } catch (err) {
      this.error = err.message;
      return null;
    }
  }
  get stations() { return this.state?.stations ?? []; }
  station(id) { return this.stations.find((s) => s.id === id) || null; }
  isDone(id) { return Boolean(this.state?.done && id in this.state.done); }
  solved(id) { return this.state?.done?.[id] === true; }
  get completed() { return POSTS.every((p) => this.isDone(p.id)); }

  /** Estado del marcador flotante: pendiente, al alcance o resuelta. */
  markerState(id, activeId) {
    if (!this.state) return null;
    if (this.isDone(id)) return 'done';
    return activeId === actionOf(id) ? 'near' : 'open';
  }
  /** Si la pantalla principal o la terminal central deben dibujarse encendidas. */
  lit(which) {
    if (!this.state) return false;
    return which === 'core' ? this.isDone('proposito') : this.completed;
  }

  /* -------------------------------------------- entrada y salida del comedor */
  /** La llama la escena en cada cuadro: zona del jugador y tiempo transcurrido. */
  tick(zoneName, game, dt = 0) {
    const here = zoneName === ZONE;
    if (here !== this.inZone) {
      this.inZone = here;
      if (here) this.arrive(game);
      else this.$('r1Hud').hidden = true;
    }
    this.stepCamera(game, dt);
    this.stepIntro(game, dt);
    this.stepParty(game, dt);
    this.stepPortrait(dt);
  }

  async arrive(game) {
    if (!this.state) await this.sync();
    if (!this.inZone || !this.state) return;      // se fue mientras llegaba la respuesta
    this.paint();
    if (this.greeted || this.state.finishedAt) return;
    this.greeted = true;
    this.startIntro(game);
  }

  /* ------------------------------------------------------------- acciones */
  /** Punto de entrada desde InteriorScene. Devuelve true si atendió la acción. */
  open(game, actionId) {
    if (this.busy) return true;
    if (actionId === 'r1-secret') { this.secret(game); return true; }
    const post = POSTS.find((p) => actionOf(p.id) === actionId);
    if (!post) return false;
    if (!this.state) {
      this.ui.toast('El reto necesita conexión con el servidor del evento.');
      this.sync();
      return true;
    }
    this.ask(game, post, post.n === 1 && !this.tutorial);
    return true;
  }

  /* ------------------------------------------------------ cinemática de entrada */
  /* Panorámica de la sede, rótulo de la misión y, al final, la anfitriona hablando.
     Se puede saltar con el botón, con Enter o con Escape, y si algo la atasca se salta
     ella sola: el jugador nunca se queda sin control. */
  startIntro(game) {
    this.busy = true;
    this.lockPlayer(game, true);
    this.sfx.play('mission');
    this.$('r1Title').hidden = false;
    this.$('r1Title').classList.remove('show');
    void this.$('r1Title').offsetWidth;
    this.$('r1Title').classList.add('show');
    clearTimeout(this._guard);
    this._guard = setTimeout(() => { if (this.intro) this.skipIntro(); }, INTRO_GUARD);
    if (settings.reduceMotion) {
      this.intro = { step: 'host', t: 1 };
      this.lookAt(game, HOST.x, HOST.y - 8, 0.001);
      return;
    }
    this.intro = { step: 'venue', t: 0 };
    this.lookAt(game, SCREEN.x, SCREEN.y + 28, 1.3);
  }
  stepIntro(game, dt) {
    const s = this.intro;
    if (!s) return;
    s.t += dt;
    if (s.step === 'venue' && s.t >= 2.5) {
      s.step = 'host';
      s.t = 0;
      this.lookAt(game, HOST.x, HOST.y - 8, 0.9);
    } else if (s.step === 'host' && s.t >= 1.1) {
      this.intro = null;
      clearTimeout(this._guard);
      this.hideTitle();
      this.cinemaCam = true;                     // la cámara vuelve al cerrar el diálogo
      this.ask(game, POSTS[0], !this.tutorial);
    }
  }
  skipIntro() {
    if (!this.intro) return;
    const game = this.game;
    this.intro = null;
    clearTimeout(this._guard);
    this.hideTitle();
    this.freeCamera(game);
    this.ask(game, POSTS[0], !this.tutorial);
  }
  hideTitle() {
    this.$('r1Title').classList.remove('show');
    this.$('r1Title').hidden = true;
  }

  /* ----------------------------------------------------------------- cámara */
  /** Lleva la cámara a un punto del plano. La escena deja de seguir al jugador. */
  lookAt(game, x, y, secs) {
    const r = game.renderer;
    game.camera.follow = false;
    this.cam = {
      fromX: game.camera.x, fromY: game.camera.y,
      toX: x * SCALE - r.vw / 2, toY: y * SCALE - 26 - r.vh / 2,
      t: 0, dur: Math.max(0.001, secs)
    };
  }
  freeCamera(game) {
    this.cam = null;
    this.cinemaCam = false;
    game.camera.follow = true;
  }
  stepCamera(game, dt) {
    const c = this.cam;
    if (!c) return;
    c.t = Math.min(c.dur, c.t + dt);
    const k = ease(c.t / c.dur);
    game.camera.x = c.fromX + (c.toX - c.fromX) * k;
    game.camera.y = c.fromY + (c.toY - c.fromY) * k;
  }

  /* ------------------------------------------------------------- estaciones */
  greetingLines(game) {
    this.tutorial = true;
    const mover = game.touch ? 'el <b>joystick</b>' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>';
    const usar = game.touch ? 'el botón <b>E</b>' : '<kbd>E</kbd>';
    return [
      '¡Bienvenido a la <b>AI WEEK 2026</b>! Soy Ana y me toca comprobar que estás listo para la semana.',
      'Hay <b>cinco conexiones de conocimiento</b> repartidas por el comedor. Camina con ' + mover +
        ' y pulsa ' + usar + ' cuando tengas delante a alguien o algo con el rombo encendido.',
      'El rombo <i>azul</i> es una conexión pendiente, se pone <i>dorado</i> cuando la tienes a mano y ' +
        'deja un <i>visto verde</i> al resolverla. Cada acierto suma <b>20</b> puntos: las cinco hacen <b>100</b>.',
      'Fallar no te quita nada, pero cada conexión cuenta una sola vez. Empecemos por la mía.'
    ];
  }

  ask(game, post, greeting = false) {
    const data = this.station(post.id);
    if (!data) {
      // Sin enunciado no hay nada que preguntar: se devuelve el control antes que nada.
      this.ui.toast('El reto necesita conexión con el servidor del evento.');
      this.busy = false;
      this.freeCamera(game);
      this.lockPlayer(game, false);
      return;
    }
    const tag = 'Estación 0' + post.n + ' · ' + data.name;
    const who = speakerOf(post, data.who);
    if (this.isDone(post.id)) {
      const next = POSTS.find((p) => !this.isDone(p.id));
      this.panel({
        who, tag, portrait: post.portrait,
        lines: [
          this.solved(post.id)
            ? 'Esta conexión ya está activa. <b>+' + (this.state.perStation ?? 20) + '</b> puntos en tu marcador.'
            : 'Esta conexión ya quedó registrada. No vuelve a sumar, pero no se te olvide: <i>' + esc(data.intro) + '</i>',
          next
            ? 'Te falta la <b>estación 0' + next.n + '</b>: ' + esc(next.prompt.toLowerCase()) + '.'
            : '<b>Las cinco conexiones están activas.</b> Gran primer paso.'
        ]
      }, game);
      return;
    }
    const lines = greeting ? [...this.greetingLines(game), data.intro] : [data.intro];
    this.panel({ who, tag, portrait: post.portrait, lines, question: data, post }, game);
  }

  /* ------------------------------------------------------------- panel RPG */
  panel({ who, tag, portrait, lines, question, post, onClose }, game) {
    this.busy = true;
    const g = game || this.game;
    this.lockPlayer(g, true);
    this.onClose = onClose || null;
    this.answered = false;
    this.buttons = null;
    this.$('r1Who').textContent = who;
    this.$('r1Tag').textContent = tag || '';
    this.$('r1Tag').hidden = !tag;
    this.$('r1Feedback').innerHTML = '';
    this.$('r1Options').innerHTML = '';
    this.$('r1Question').hidden = true;
    this.$('r1Close').textContent = question ? 'Volver luego' : 'Continuar ▸';
    this.setPortrait(portrait);
    this.lines = lines.slice();
    this.lineIndex = 0;
    this.question = question || null;
    this.post = post || null;
    this.$('r1Panel').hidden = false;
    this.$('r1Panel').classList.remove('show');
    void this.$('r1Panel').offsetWidth;
    this.$('r1Panel').classList.add('show');
    this.sfx.play('greet');
    this.showLine();
  }

  showLine() {
    const html = this.lines[this.lineIndex] ?? '';
    const last = this.lineIndex >= this.lines.length - 1;
    // Un solo botón a la vez: "Continuar" mientras quede texto, el de cierre al final.
    this.$('r1Next').hidden = last;
    this.$('r1Close').hidden = !last;
    this.keys(last && this.question ? '' : 'avanzar');
    this.startType(this.$('r1Text'), html, () => { if (last && this.question) this.showQuestion(); });
  }
  /** Un toque o un Enter: primero completa la línea, luego pasa a la siguiente. */
  advance() {
    if (this.$('r1Panel').hidden) return;
    if (this.type) { this.finishType(); return; }
    if (this.buttons) return;                       // con la pregunta en pantalla no avanza
    if (this.lineIndex >= this.lines.length - 1) { this.closePanel(); return; }
    this.lineIndex++;
    this.sfx.play('dialog');
    this.showLine();
  }

  /* El texto se escribe letra a letra sin romper el HTML: se reparte el avance entre los
     nodos de texto del cuadro. El reparto va por tiempo transcurrido, así que si el
     navegador ralentiza el temporizador la frase se completa de golpe y nadie espera. */
  startType(el, html, done) {
    this.stopType();
    el.innerHTML = html;
    const nodes = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) nodes.push({ node: child, full: child.data });
        else walk(child);
      }
    };
    walk(el);
    const total = nodes.reduce((n, t) => n + t.full.length, 0);
    this.type = { nodes, total, el, done, blip: 0, timer: 0, start: performance.now() };
    if (settings.reduceMotion || !total) { this.finishType(); return; }
    for (const t of nodes) t.node.data = '';
    el.classList.add('typing');
    this.portrait.talking = true;
    this.type.timer = setInterval(() => this.stepType(), TYPE_MS);
  }
  stepType() {
    const t = this.type;
    if (!t) return;
    const shown = Math.min(t.total, Math.ceil((performance.now() - t.start) / TYPE_MS));
    let left = shown;
    for (const n of t.nodes) {
      n.node.data = n.full.slice(0, Math.max(0, Math.min(n.full.length, left)));
      left -= n.full.length;
    }
    if (shown - t.blip >= 4) { t.blip = shown; this.sfx.play('talk'); }
    if (shown >= t.total) this.finishType();
  }
  finishType() {
    const t = this.type;
    if (!t) return;
    clearInterval(t.timer);
    for (const n of t.nodes) n.node.data = n.full;
    t.el.classList.remove('typing');
    this.type = null;
    this.portrait.talking = false;
    this.drawPortrait();
    t.done?.();
  }
  stopType() {
    if (!this.type) return;
    clearInterval(this.type.timer);
    this.type = null;
    this.portrait.talking = false;
  }

  /* -------------------------------------------------------------- preguntas */
  showQuestion() {
    const data = this.question;
    this.$('r1Question').textContent = data.question;
    this.$('r1Question').hidden = false;
    const host = this.$('r1Options');
    host.innerHTML = '';                            // llegar dos veces no duplica las opciones
    this.buttons = data.options.map((text, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r1-opt';
      b.innerHTML = '<i>' + 'ABC'[i] + '</i><span>' + esc(text) + '</span>';
      b.onclick = () => this.answer(i);
      b.onmouseenter = () => this.focusOption(i, false);
      host.append(b);
      return b;
    });
    this.focusOption(0, false);
    this.keys('elegir');
  }
  focusOption(i, sound = true) {
    if (!this.buttons?.length || this.answered) return;
    this.optIndex = (i + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((b, n) => b.classList.toggle('on', n === this.optIndex));
    this.buttons[this.optIndex].focus({ preventScroll: true });
    if (sound) this.sfx.play('move');
  }

  async answer(shown) {
    if (this.answered || !this.post || !this.buttons) return;
    this.answered = true;
    const buttons = this.buttons;
    for (const b of buttons) b.disabled = true;
    buttons[shown].classList.add('pick');
    this.sfx.play('select');
    let res;
    try {
      res = await eventApi('reto01/answer', 'POST', { station: this.post.id, choice: shown });
    } catch (err) {
      this.answered = false;
      buttons[shown].classList.remove('pick');
      for (const b of buttons) b.disabled = false;
      this.$('r1Feedback').innerHTML = '<p class="r1-bad">' + esc(err.message) + '</p>';
      return;
    }
    const before = this.state?.points ?? 0;
    this.state = { ...this.state, ...res };
    this.paint();
    buttons[shown].classList.add(res.correct ? 'ok' : 'ko');
    if (!res.correct) {
      const right = this.question.options.indexOf(res.answer);
      if (right >= 0) buttons[right].classList.add('ok');
    }
    const gain = (this.state.points ?? 0) - before;
    this.sfx.play(res.correct ? 'correct' : 'wrong');
    this.$('r1Feedback').innerHTML =
      '<p class="' + (res.correct ? 'r1-good' : 'r1-bad') + '">' +
        (res.correct ? '✔ Conexión establecida' : '✘ Conexión fallida') +
        (gain > 0 ? ' <b class="r1-gain">+' + gain + '</b>' : ' <b class="r1-zero">+0</b>') + '</p>' +
      '<p class="r1-why">' + esc(res.why) + '</p>';
    if (gain > 0) {
      this.floatPoints(gain);
      setTimeout(() => this.sfx.play('points'), 280);
    }
    // La estación se enciende en el escenario con una pequeña lluvia de chispas.
    this.spark(this.post, res.correct ? 18 : 6, res.correct ? '#7CFFD2' : '#8fa6bd');
    if (res.correct) setTimeout(() => this.sfx.play('station'), 420);
    this.$('r1Close').textContent = 'Continuar ▸';
    this.keys('avanzar');
    this.$('r1Close').focus({ preventScroll: true });
    this.pendingEnd = this.completed;
  }

  /** Animación de los puntos ganados sobre el marcador de la misión. */
  floatPoints(n) {
    if (settings.reduceMotion) return;
    const tag = document.createElement('span');
    tag.className = 'r1-float';
    tag.textContent = '+' + n;
    this.$('r1Hud').append(tag);
    setTimeout(() => tag.remove(), 1400);
  }
  /** Chispas de píxeles sobre una estación, con el sistema de partículas de la escena. */
  spark(post, count, color) {
    if (settings.reduceMotion) return;
    const scene = this.game.interior;
    if (!scene || !post) return;
    scene.spawnParticles(post.x * SCALE, (post.y - 14) * SCALE, count, color, 70, 1);
  }

  /* ------------------------------------------------------------- retratos */
  setPortrait(id) {
    this.portrait.frames = portraitFrames(id || 'ana');
    this.portrait.t = 0;
    this.drawPortrait();
  }
  stepPortrait(dt) {
    if (!this.portrait.frames || this.$('r1Panel').hidden) return;
    this.portrait.t += dt;
    this.drawPortrait();
  }
  drawPortrait() {
    const cv = this.$('r1Portrait');
    const frames = this.portrait.frames;
    if (!cv || !frames) return;
    const t = this.portrait.t;
    const still = settings.reduceMotion;
    let img = frames.idle;
    if (!still && this.portrait.talking) img = Math.floor(t * 7) % 2 ? frames.talk : frames.idle;
    else if (!still && t % 4.4 < 0.16) img = frames.blink;
    const cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0);
  }

  /* -------------------------------------------------------- logro secreto */
  async secret(game) {
    let first = false;
    try { first = (await eventApi('reto01/badge', 'POST', {})).first; } catch { /* sin servidor */ }
    if (this.state) this.state.badge = true;
    this.panel({
      who: 'Visitante del rincón',
      tag: 'Rincón del comedor',
      portrait: 'secret',
      lines: first
        ? ['Vaya… nadie suele mirar en esta esquina.', 'Te has ganado algo por fijarte en lo que nadie mira.']
        : ['Otra vez por aquí. Me gusta la gente que repasa los rincones.'],
      // El rincón esconde además el primer Easter egg de la semana. Lo entrega su
      // sistema, que es quien lleva la cuenta y los puntos; la insignia del reto se
      // sigue guardando para la pantalla de resultados.
      onClose: () => {
        const eggs = this.ui.eggs;
        if (eggs?.pending('curiosidad')) eggs.claim('curiosidad', game);
        else if (first) this.achievement();
      }
    }, game);
    if (first) this.spark(SECRET, 14, '#F7C13B');
  }
  achievement() {
    const box = this.$('r1Badge');
    box.querySelector('b').textContent = BADGE.name;
    box.hidden = false;
    box.classList.remove('show');
    void box.offsetWidth;
    box.classList.add('show');
    this.sfx.play('secret');
    clearTimeout(this._badgeT);
    this._badgeT = setTimeout(() => { box.hidden = true; }, 5200);
  }

  /* ---------------------------------------------------------------- pausa */
  pause() {
    if (!this.state || this.busy) return;
    this.busy = true;
    this.paused = true;
    this.lockPlayer(this.game, true);
    this.$('r1PausaGoal').textContent = this.$('r1Goal').textContent;
    this.$('r1PausaScore').textContent = this.state.points + ' / ' + this.max;
    this.$('r1Pausa').hidden = false;
    this.sfx.play('dialog');
    this.$('r1Resume').focus({ preventScroll: true });
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.busy = false;
    this.$('r1Pausa').hidden = true;
    this.lockPlayer(this.game, false);
    this.sfx.play('move');
  }

  /* ------------------------------------------------------------ cierre del panel */
  closePanel() {
    if (!this.busy || !this.$('r1Pausa').hidden) return;
    this.stopType();
    this.busy = false;
    this.buttons = null;
    this.answered = false;
    this.$('r1Panel').hidden = true;
    this.$('r1Question').hidden = true;
    const g = this.game;
    const ending = this.pendingEnd;
    this.pendingEnd = false;
    if (this.cinemaCam && !ending) this.freeCamera(g);
    this.lockPlayer(g, Boolean(ending));
    const after = this.onClose;
    this.onClose = null;
    after?.();
    if (ending) this.celebrate(g);
  }

  /* -------------------------------------------------- celebración y resultados */
  /* La cámara sube a la pantalla principal, que se enciende, mientras las estaciones
     sueltan chispas. Sin voces: sólo la fanfarria sintetizada y el rótulo. */
  celebrate(game) {
    this.busy = true;
    this.lockPlayer(game, true);
    this.sfx.play('complete');
    this.$('r1Flash').hidden = false;
    this.$('r1Flash').classList.add('show');
    // Red de seguridad: si el bucle se detuviera, los resultados salen igual.
    clearTimeout(this._partyT);
    this._partyT = setTimeout(() => { if (this.party) { this.party = null; this.$('r1Flash').hidden = true; this.results(); } }, 4200);
    if (settings.reduceMotion) { this.party = { t: 2.6, spark: 0 }; return; }
    this.party = { t: 0, spark: 0 };
    this.lookAt(game, SCREEN.x, SCREEN.y + 26, 1.2);
  }
  stepParty(game, dt) {
    const s = this.party;
    if (!s) return;
    s.t += dt;
    s.spark += dt;
    if (s.spark > 0.14 && s.t < 2.2 && !settings.reduceMotion) {
      s.spark = 0;
      const post = POSTS[Math.floor(Math.random() * POSTS.length)];
      game.interior?.spawnParticles(post.x * SCALE, (post.y - 14) * SCALE, 6, '#7CFFD2', 80, 1.2);
    }
    if (s.t < 3) return;
    this.party = null;
    clearTimeout(this._partyT);
    this.$('r1Flash').classList.remove('show');
    this.$('r1Flash').hidden = true;
    this.results();
  }

  results() {
    const s = this.state;
    const ended = s.finishedAt ?? Date.now();
    const secs = Math.max(0, Math.round((ended - s.startedAt) / 1000));
    this.$('r1EndHits').textContent = s.hits + ' de ' + POSTS.length;
    this.$('r1EndTime').textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    this.$('r1EndTotal').textContent = '/ ' + this.max;
    const badges = this.$('r1EndBadges');
    badges.hidden = !s.badge;
    if (s.badge) badges.querySelector('b').textContent = BADGE.name;
    const stars = Math.min(3, Math.floor((s.points / this.max) * 3 + 0.001));
    this.$('r1EndStars').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < stars));
    this.$('r1EndRank').textContent =
      stars === 3 ? 'Conexión perfecta' : stars === 2 ? 'Buena conexión' : stars === 1 ? 'Conexión establecida' : 'Conexión inestable';
    this.$('r1End').hidden = false;
    this.busy = true;
    this.countUp(s.points);
    this.$('r1EndNext').focus({ preventScroll: true });
  }
  /** Contador ascendente de la puntuación. */
  countUp(target) {
    const el = this.$('r1EndScore');
    clearInterval(this._count);
    if (settings.reduceMotion || !target) { el.textContent = target; return; }
    let n = 0;
    this._count = setInterval(() => {
      n = Math.min(target, n + 2);
      el.textContent = n;
      if (n % 20 === 0) this.sfx.play('points');
      if (n >= target) clearInterval(this._count);
    }, 28);
  }
  finish() {
    clearInterval(this._count);
    this.$('r1End').hidden = true;
    this.busy = false;
    this.freeCamera(this.game);
    this.lockPlayer(this.game, false);
    this.ui.toast('<b>Reto 01 completado</b> · ' + this.state.points + ' de ' + this.max + ' puntos');
  }

  /* ------------------------------------------------------------------ HUD */
  paint() {
    if (!this.state) return;
    const done = POSTS.filter((p) => this.isDone(p.id)).length;
    this.$('r1Count').textContent = done + ' / ' + POSTS.length;
    this.$('r1Points').textContent = this.state.points;
    this.$('r1Max').textContent = '/ ' + this.max;
    const next = POSTS.find((p) => !this.isDone(p.id));
    this.$('r1Goal').textContent = next
      ? 'Estación 0' + next.n + ' · ' + next.prompt
      : 'Las cinco conexiones están activas';
    const dots = this.$('r1Track').children;
    POSTS.forEach((p, i) => dots[i]?.classList.toggle('on', this.isDone(p.id)));
    this.$('r1Hud').classList.toggle('done', !next);
    this.$('r1Hud').hidden = false;
  }
  /** Pie de ayuda del panel, distinto con teclado y con pantalla táctil. */
  keys(mode) {
    const el = this.$('r1Keys');
    if (!mode) { el.innerHTML = ''; return; }
    if (this.game.touch) el.innerHTML = mode === 'elegir' ? 'Toca una opción' : 'Toca el texto para continuar';
    else el.innerHTML = mode === 'elegir'
      ? '<kbd>↑</kbd><kbd>↓</kbd> elegir · <kbd>Enter</kbd> responder · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> directo'
      : '<kbd>Enter</kbd> continuar';
  }

  /* --------------------------------------------------------------- teclado */
  onKey(ev) {
    if (!this.busy) return;
    if (!this.$('r1Pausa').hidden) {
      if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); this.resume(); }
      return;
    }
    if (!this.$('r1End').hidden) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.finish(); }
      return;
    }
    if (this.intro) {
      if (['Enter', 'Escape', ' ', 'e'].includes(ev.key)) { ev.preventDefault(); this.skipIntro(); }
      return;
    }
    if (this.$('r1Panel').hidden) return;
    if (this.buttons && !this.answered) {
      if (['ArrowDown', 'ArrowRight', 's', 'd'].includes(ev.key)) { ev.preventDefault(); this.focusOption(this.optIndex + 1); return; }
      if (['ArrowUp', 'ArrowLeft', 'w', 'a'].includes(ev.key)) { ev.preventDefault(); this.focusOption(this.optIndex - 1); return; }
      const direct = '123'.indexOf(ev.key);
      if (direct >= 0 && direct < this.buttons.length) { ev.preventDefault(); this.answer(direct); return; }
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.answer(this.optIndex); return; }
      if (ev.key === 'Escape') this.closePanel();
      return;
    }
    if (['Enter', ' ', 'e'].includes(ev.key)) { ev.preventDefault(); this.advance(); return; }
    if (ev.key === 'Escape') this.closePanel();
  }

  /* ---------------------------------------------------------- bloqueo del jugador */
  /** `locked` de la escena se deriva de `challenge`: ese es el interruptor real. */
  lockPlayer(g, on) {
    g.input.enabled = !on;
    g.input.keys = Object.create(null);
    g.input.virtual = Object.create(null);
    if (g.interior) g.interior.challenge = on;
    if (on) this.ui.hint('');
  }
}
