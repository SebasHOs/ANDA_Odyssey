/* ============================================================================
   TOUCH POINT · MOTOR DEL NIVEL
   Orquesta la historia con un director de escenas (generadores: cada `yield`
   espera a que algo termine), el mundo libre (moverse, hablar, usar la
   computadora), la camara, el minijuego del flujo, la pausa y los resultados.
   Reutiliza del juego base el jugador, sus sprites, el lienzo y las colisiones.

   Fases: intro -> trivia -> alert -> explore -> station -> flow -> finale -> done
   ========================================================================== */

import { CFG, NO_INPUT, Player, CharacterRenderer, Renderer, CollisionSystem, registry, byId, drawInteractPrompt, clamp } from './base.js';
import { LEVEL_ID, SCORING, VIEW, PAL, PILOT, STATION } from './config.js';
import { CONTROLS, CAST, INTRO, TRIVIA, TRIVIA_OK, TRIVIA_BAD, ALERT, WORKERS, COPIER, EXPLORE, FINALE, HINTS } from './texts.js';
import { ScoreBook } from './scoring.js';
import { Level, SPOTS, SEATS_N, podSeat } from './level.js';
import { Npc, drawPortrait, loadCastImages } from './npc.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { FlowBoard } from './flow/board.js';
import { SLOTS } from './flow/model.js';
import { anda as drawAnda } from './art/anda.js';
import { R, rgba, icon, tinyW, tiny } from './art/pix.js';

const KEY = '<kbd>E</kbd>';
const FOLLOW = 58;
const cap = s => s.charAt(0) + s.slice(1).toLowerCase();
/* se captura al cargar el script: permite encontrar assets/ junto al archivo empaquetado */
const SCRIPT_SRC = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';

/** entrada simulada para mover al jugador en las escenas */
class AutoInput {
  constructor() { this.t = null; }
  down(...ks) {
    const t = this.t; if (!t || !t.p) return false;
    const dx = t.x - t.p.x, dy = t.y - t.p.y, dead = 3;
    return ks.some(k => (k === 'a' && dx < -dead) || (k === 'd' && dx > dead) || (k === 'w' && dy < -dead) || (k === 's' && dy > dead));
  }
}

export class Game {
  /** opt: { player: { name, characterId }, touch, standalone, assetBase, onComplete, onExit, onProgress, onReplay } */
  constructor(host, opt) {
    this.opt = opt;
    this.playerInfo = { name: opt.player.name, characterId: byId(opt.player.characterId).id };
    this.touch = !!opt.touch;
    this.ui = new UI(host, {
      touch: this.touch, controls: CONTROLS[this.touch ? 'touch' : 'keys'],
      portrait: (c, size, who, t, talking) => drawPortrait(c, size, who, t, talking, this),
      name: who => this.speakerInfo(who)
    });
    this.canvas = this.ui.canvas;
    this.renderer = new Renderer(this.canvas);
    this.cam = { x: 0, y: 0, shake: 0 }; this.camFocus = null; this.camK = 7.2;
    this.input = new Input(); this.auto = new AutoInput();
    this.audio = new Sound();
    this.level = new Level();
    this.collision = new CollisionSystem(this.level);
    this.chars = new CharacterRenderer();
    this.chars.setCharacter(this.playerInfo.characterId);
    this.warm = this.chars.prewarm(['idle', 'walk']);
    this.player = new Player(SPOTS.entry.x, SPOTS.entry.y); this.player.dir = 4;
    this.shim = { bounds: () => this.level.bounds(), world: this.level };
    this.score = new ScoreBook(SCORING, SLOTS);
    this.images = {};
    this.makeCast();
    this.anda = { x: SPOTS.entry.x + 40, y: SPOTS.entry.y + 10, dir: 0, moving: false, walk: 0, mood: '', trail: [], fixed: null };
    this.board = new FlowBoard(this.ui.el.flowhost, this);

    this.state = 'title'; this.phase = 'intro'; this.paused = false; this.locked = true; this.manual = false; this.destroyed = false;
    this.time = 0; this.target = null; this.floats = []; this.timers = []; this.stepDist = 0; this.result = null;
    this.script = null; this.wait = null; this.answer = null;
    this.cluesHeard = []; this.copierHeard = false; this.typeT = 0; this.offs = [];

    this.bind();
    this.resize();
    this.snapCamera();
    this.ui.showTitle(this.playerInfo, byId(this.playerInfo.characterId).name);
    const base = opt.assetBase != null ? opt.assetBase : SCRIPT_SRC ? SCRIPT_SRC.replace(/[^/]*$/, '') + 'assets/' : 'assets/';
    this.loading = loadCastImages(base).then(imgs => { this.images = imgs; for (const k of ['diego', 'valeria']) this.cast[k].img = imgs[k]; });
    this.last = performance.now();
    this.raf = requestAnimationFrame(t => this.frame(t));
  }

  /* ------------------------------------------------------------ reparto */
  makeCast() {
    const others = registry.map(r => r.id).filter(id => id !== this.playerInfo.characterId);
    const pick = i => others[i % others.length];
    const c = this.cast = {};
    c.diego = new Npc({ kind: 'png', key: 'diego', name: CAST.diego.name, x: SPOTS.diego.x, y: SPOTS.diego.y, phase: 0.4 });
    c.valeria = new Npc({ kind: 'png', key: 'valeria', name: CAST.valeria.name, seat: SEATS_N[3], x: SEATS_N[3].cx, y: SEATS_N[3].cy - 6, phase: 1.7 });
    c.att = new Npc({ kind: 'base', key: pick(0), name: byId(pick(0)).name, seat: SEATS_N[1], x: SEATS_N[1].cx, y: SEATS_N[1].cy, dir: 0 });
    const seats = [podSeat(0, 0, -1), podSeat(1, 0, 1), podSeat(2, 1, -1)];
    this.workers = seats.map((s, i) => {
      const id = pick(i + 1);
      const w = c['w' + i] = new Npc({ kind: 'base', key: id, name: byId(id).name, seat: s, x: s.cx, y: s.cy, dir: s.face > 0 ? 2 : 6, anim: 'desk', sortBias: 32 });
      w.clue = i; w.icons = ['mail', 'doc', 'list', 'chat']; return w;
    });
    c.copier = new Npc({ kind: 'base', key: pick(4), name: byId(pick(4)).name, x: SPOTS.copierWorker.x, y: SPOTS.copierWorker.y, dir: 4, anim: 'interact' });
    this.npcs = Object.values(c);
    for (const n of this.npcs) if (n.seat) this.level.occupied.add(n.seat);
  }
  speakerInfo(who) {
    if (CAST[who]) return CAST[who];
    const n = this.cast[who];
    if (!n) return { name: who.toUpperCase(), role: '' };
    const role = who === 'att' ? 'Asistente a la junta' : who === 'copier' ? 'Archivo' : 'Oficinas';
    return { name: n.name, role };
  }

  /* ------------------------------------------------------------- eventos */
  bind() {
    const on = (target, type, fn) => { target.addEventListener(type, fn); this.offs.push(() => target.removeEventListener(type, fn)); };
    on(window, 'resize', () => this.resize());
    on(document, 'visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
    on(this.ui.root, 'pointerdown', () => this.audio.unlock());
    this.input.onKey = k => this.onKey(k);
    this.input.bindTouch(this.ui.q('.tp-joyzone'), this.ui.q('.tp-joy'), [this.ui.el.act]);
    const u = this.ui;
    u.handlers = {
      start: () => this.start(), next: () => { this.audio.sfx('ui'); u.advance(); }, skip: () => u.skipDialog(),
      choose: i => u.choose(i),
      pause: () => this.pause(), hint: () => this.hint(), resume: () => this.resume(),
      help: () => u.showHelp(true), closehelp: () => u.showHelp(false),
      exit: () => this.exit(), volume: v => this.audio.setVolume(v), mute: () => this.toggleMute(),
      results: () => this.showResults(), finish: () => this.finish(), replay: () => { if (this.opt.onReplay) this.opt.onReplay(); },
      fstart: () => this.board.begin(), frun: () => this.board.run(), fhint: () => this.board.hint(), fclose: () => this.closeFlow(), fdone: () => this.flowDone()
    };
  }
  onKey(k) {
    this.audio.unlock();
    const go = k === 'e' || k === 'Enter' || k === ' ';
    if (this.state === 'title') { if (go) this.start(); return; }
    if (this.ui.helpOpen) { if (go || k === 'Escape') this.ui.showHelp(false); return; }
    if (this.paused) { if (k === 'Escape' || k === 'p') this.resume(); return; }
    if (k === 'm') { this.toggleMute(); return; }
    if (this.ui.completeOpen) { if (go) this.showResults(); return; }
    if (this.state !== 'play') return;
    if (this.board.isOpen) {
      if (k === 'Escape') { if (this.board.state === 'done') this.flowDone(); else this.closeFlow(); }
      else if (k === 'p') this.pause();
      else if (go && this.board.state === 'intro') this.board.begin();
      else if (go && this.board.state === 'done') this.flowDone();
      else if (k === 'h') this.board.hint();
      return;
    }
    if (k === 'Escape' || k === 'p') { this.pause(); return; }
    if (this.ui.dialogOpen) {
      if (this.ui.choosing) {
        const n = { 1: 0, 2: 1, 3: 2, 4: 3 }[k];
        if (n != null) { this.ui.choose(n); return; }
        if (k === 'ArrowUp' || k === 'w' || k === 'ArrowLeft') { this.audio.sfx('ui'); this.ui.moveChoice(-1); return; }
        if (k === 'ArrowDown' || k === 's' || k === 'ArrowRight') { this.audio.sfx('ui'); this.ui.moveChoice(1); return; }
      }
      if (go) { this.audio.sfx('ui'); this.ui.advance(); }
      return;
    }
    if (this.locked) return;
    if (k === 'e' || k === 'Enter') this.interact();
    else if (k === 'h') this.hint();
  }
  toggleMute() { this.audio.setMuted(!this.audio.muted); this.ui.setMuted(this.audio.muted); }

  /* --------------------------------------------------- ciclo de vida publico */
  start() {
    if (this.state !== 'title') return;
    this.audio.unlock(); this.audio.setMood('meeting'); this.audio.startMusic();
    this.ui.hideTitle();
    this.state = 'play';
    this.run(this.introScene);
    this.progress();
  }
  pause() {
    if (this.paused || this.state !== 'play') return;
    this.paused = true; this.input.clear(); this.input.releaseTouch(); this.audio.hold(true);
    this.ui.showPause({ volume: this.audio.volume, muted: this.audio.muted });
  }
  resume() {
    if (!this.paused) return;
    this.paused = false; this.ui.hidePause(); this.ui.showHelp(false); this.audio.hold(false); this.last = performance.now();
  }
  exit() { this.finish(true); }
  finish(aborted = false) {
    if (this.state === 'ended') return this.result;
    this.result = this.getResult();
    this.state = 'ended'; this.paused = false; this.ui.hidePause(); this.audio.hold(false); this.audio.stopMusic();
    if (!aborted) this.ui.resultsSent(!!this.opt.standalone);
    const cb = aborted ? this.opt.onExit : this.opt.onComplete;
    if (cb) cb(this.result);
    return this.result;
  }
  getResult() {
    const s = this.score.summary();
    return {
      levelId: LEVEL_ID, completed: s.completed, score: s.score, maxScore: s.maxScore, accuracy: s.accuracy,
      elapsedTimeMs: s.flow.timeMs, rank: s.rank, rankTitle: s.rankTitle, player: { ...this.playerInfo },
      breakdown: { trivia: s.parts.trivia, flow: s.parts.flow, speed: s.parts.speed },
      trivia: { correct: s.trivia.correct, questions: s.trivia.questions, answers: s.trivia.answers.map((a, i) => ({ question: i + 1, choice: a ? a.choice : null, correct: !!(a && a.correct), answer: TRIVIA[i].answer, seconds: a ? a.seconds : null, points: a ? Math.round(a.points * 100) / 100 : 0 })) },
      flow: { precision: s.flow.precision, errors: s.flow.errors, hints: s.flow.hints, timeMs: s.flow.timeMs, completed: s.flow.completed, slots: s.flow.slots }
    };
  }
  getProgress() {
    return { state: this.state, phase: this.phase, paused: this.paused, score: this.score.total(), maxScore: SCORING.maxTotal,
      triviaAnswered: this.score.answers.filter(Boolean).length, clues: this.cluesHeard.length, flowPlaced: this.score.placed.size, flowErrors: this.score.errors, flowHints: this.score.hints, flowCompleted: this.score.flowDone };
  }
  progress() { if (this.opt.onProgress) this.opt.onProgress(this.getProgress()); }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.offs.forEach(f => f()); this.offs = [];
    this.board.destroy(); this.input.dispose(); this.audio.dispose(); this.ui.dispose();
    this.timers = []; this.floats = []; this.script = null;
  }

  /* -------------------------------------------- director de escenas
     Una escena es un generador; cada yield devuelve una condicion (dt => bool)
     y la escena sigue cuando se cumple. Todo usa el tiempo del juego, asi que
     la pausa detiene tambien las escenas. */
  run(scene) { this.script = scene.call(this); this.wait = null; this.next(); }
  next() {
    if (!this.script) return;
    const r = this.script.next();
    if (r.done) { this.script = null; this.wait = null; } else this.wait = r.value || (() => true);
  }
  updateScript(dt) { let n = 0; while (this.script && this.wait && this.wait(dt) && n++ < 8) { this.wait = null; this.next(); dt = 0; } }
  sleep(s) { let t = 0; return dt => (t += dt) >= s; }
  until(fn) { return () => !!fn(); }
  talk(who, pages, opts = {}) {
    let done = false;
    this.ui.dialog(Array.isArray(pages) ? pages : [pages], { ...opts, who, onDone: () => { done = true; if (opts.onDone) opts.onDone(); } });
    return () => done || !this.ui.dialogOpen;
  }
  look(x, y, k = 2.4) { this.camFocus = { x, y }; this.camK = k; }
  walkPlayer(x, y) { this.auto.t = { x, y, p: this.player }; return () => Math.hypot(this.player.x - x, this.player.y - y) < 5; }
  stopWalk() { this.auto.t = null; this.player.vx = 0; this.player.vy = 0; }

  /* ------------------------------------------------------------ escenas */
  *introScene() {
    yield this.until(() => !this.loading || this.images.diego !== undefined || this.time > 3);
    this.locked = true; this.ui.letterbox(true); this.ui.showHud(false);
    this.look(576, 860, 1); this.snapCamera();
    this.ui.card(INTRO.card[1], INTRO.card[0], 3200);
    yield this.sleep(1.4);
    this.look(576, 250, 1.1);
    yield this.sleep(1.6);
    this.level.openDoor(true); this.audio.sfx('glass');
    yield this.walkPlayer(PILOT.doorX, PILOT.y1 + 24);
    yield this.walkPlayer(SPOTS.meeting.x, SPOTS.meeting.y);
    this.stopWalk(); this.player.dir = 4;
    this.level.openDoor(false); this.audio.sfx('glass');
    this.anda.fixed = { ...SPOTS.anda };
    this.cast.valeria.say('dots', 1400); this.cast.att.say('heart', 1400, '#FF7AA8');
    this.look(520, 214, 2);
    yield this.sleep(0.8);
    this.phase = 'trivia'; this.progress();
    yield this.talk('diego', INTRO.welcome, { last: INTRO.ready });
    yield this.talk('diego', INTRO.rules, { last: 'Empezar' });
    yield* this.triviaScene();
    yield* this.alertScene();
  }
  *triviaScene() {
    this.level.screenMode = 'trivia';
    this.ui.letterbox(false); this.ui.showHud(true);
    for (let i = 0; i < TRIVIA.length; i++) {
      const q = TRIVIA[i];
      this.level.trivia.n = i + 1; this.progress();
      for (const [who, text] of q.lead) { this.focusOn(who); yield this.talk(who, [text]); }
      this.focusOn(q.who);
      const opts = shuffle(q.options.slice());
      this.answer = null;
      this.ui.dialog([q.q], { who: q.who, choices: opts, onChoose: id => { this.answer = id; } });
      yield this.until(() => this.ui.choosing);
      this.askT = this.time;                         // la rapidez se mide desde que aparecen las respuestas
      yield this.until(() => this.answer !== null);
      const secs = this.time - this.askT; this.askT = null;
      const correct = this.answer === q.answer;
      this.score.answer(i, this.answer, correct, secs);
      const got = this.score.answers[i].points;
      this.ui.revealChoice(opts.findIndex(o => o.id === this.answer), opts.findIndex(o => o.id === q.answer));
      this.audio.sfx(correct ? 'correct' : 'wrong');
      this.ui.speedBar(null);
      if (correct) { this.float('+' + got.toFixed(2), this.player.x, this.player.y - 120, PAL.green, 'check'); this.after(0.3, () => this.audio.sfx('point')); }
      else this.float('', this.player.x, this.player.y - 120, PAL.red, 'cross');
      this.cast.att.say(correct ? 'star' : 'quest', 1600, correct ? '#FFD34D' : '#FFFFFF');
      this.cast.valeria.say(correct ? 'check' : 'dots', 1600, correct ? PAL.green : '#FFFFFF');
      yield this.sleep(1.2);
      const right = q.options.find(o => o.id === q.answer).text;
      const head = correct ? TRIVIA_OK[i % TRIVIA_OK.length] : TRIVIA_BAD.replace('{answer}', right);
      yield this.talk(q.who, [head + ' ' + q.why]);
    }
    const n = this.score.triviaCorrect();
    this.look(460, 214, 2);
    yield this.talk('diego', [(n === 5 ? INTRO.close.great : n >= 3 ? INTRO.close.good : INTRO.close.low).replace('{n}', n)]);
    this.level.screenMode = 'charts';
  }
  *alertScene() {
    this.ui.letterbox(true); this.ui.showHud(false);
    yield this.sleep(0.6);
    this.level.alertOn = true; this.level.screenMode = 'alert';
    this.audio.setMood('alert'); this.audio.sfx('alert'); this.shake(0.4);
    const v = this.cast.valeria;
    v.standUp(); v.say('bang', 2600, '#2A1700', PAL.amber);
    this.cast.att.say('bang', 2000, '#2A1700', PAL.amber); this.cast.diego.say('quest', 1800);
    this.look(576, 196, 2.6);
    yield this.sleep(1.4);
    this.focusOn('valeria');
    yield this.talk('valeria', [ALERT.valeria]);
    this.focusOn('diego');
    yield this.talk('diego', [ALERT.diego, ALERT.diego2]);
    this.audio.sfx('mission');
    this.ui.banner(ALERT.banner[0], ALERT.banner[1], ALERT.banner[2], { kind: 'mission', ms: 4600 });
    yield this.sleep(4.2);
    this.ui.letterbox(false); this.ui.showHud(true);
    this.level.openDoor(true); this.audio.sfx('glass');
    this.anda.fixed = null; this.camFocus = null; this.camK = 7.2;
    this.audio.setMood('work');
    this.phase = 'alert'; this.locked = false; this.progress();
    this.say(HINTS.alert, { ms: 5200 });
  }
  /** se dispara al entrar a la oficina por primera vez despues de la alerta */
  enterOffice() {
    this.phase = 'explore'; this.level.alertOn = false; this.progress();
    for (const w of this.workers) w.say('quest', 0, '#FFFFFF', '#E07A1F');
    this.say(EXPLORE.arrive, { ms: 6500 });
  }
  *finaleScene() {
    this.locked = true; this.ui.letterbox(true); this.ui.showHud(false); this.ui.prompt(''); this.ui.touchVisible(false);
    this.ui.fade(true);
    yield this.sleep(0.45);
    this.stopWalk();
    Object.assign(this.player, { x: SPOTS.finalePlayer.x, y: SPOTS.finalePlayer.y, vx: 0, vy: 0 }); this.player.dir = 3;
    const v = this.cast.valeria;
    v.seat = null; v.standing = 1; v.x = PILOT.doorX; v.y = PILOT.y1 + 30; this.level.occupied.delete(SEATS_N[3]);
    this.level.openDoor(true);
    this.anda.fixed = { x: SPOTS.finalePlayer.x - 46, y: SPOTS.finalePlayer.y + 8 }; this.anda.x = this.anda.fixed.x; this.anda.y = this.anda.fixed.y;
    this.look(576, 820, 0.9); this.snapCamera();
    this.ui.fade(false);
    for (const w of this.workers) { w.anim = 'celebrate'; w.say('heart', 3000, '#FF7AA8'); }
    this.cast.copier.anim = 'celebrate'; this.cast.copier.dir = 0;
    yield this.sleep(2.6);
    this.look(548, 930, 1.4);
    v.walkTo(PILOT.doorX, 996, 96);
    yield this.until(() => v.arrived());
    v.walkTo(SPOTS.finaleValeria.x, SPOTS.finaleValeria.y, 70);
    yield this.until(() => v.arrived());
    yield this.sleep(0.3);
    yield this.talk('valeria', [FINALE.valeria], { last: 'Gracias' });
    this.audio.sfx('complete'); this.audio.setMood('win');
    this.level.confetti(this.player.x, this.player.y - 160, 420);
    this.player.startAction && this.player.startAction('celebrate');
    for (const w of this.workers) w.anim = 'idle';
    yield this.sleep(1.4);
    this.phase = 'done'; this.progress();
    this.ui.showComplete(true);
    yield this.sleep(9);
    if (this.ui.completeOpen) this.showResults();
  }
  focusOn(who) {
    const n = this.cast[who];
    if (n) this.look(clamp(n.x, 420, 730), 214, 2.2);
  }

  /* ------------------------------------------------------- minijuego */
  openFlow() {
    this.phase = 'flow'; this.input.clear(); this.input.releaseTouch(); this.ui.prompt('');
    this.ui.showHud(false); this.ui.hideToast(); this.ui.touchVisible(false);
    this.board.open(); this.audio.sfx('run'); this.progress();
  }
  closeFlow() { if (this.board.state === 'done') { this.flowDone(); return; } this.board.close(); this.phase = 'station'; this.ui.showHud(true); this.progress(); }
  flowStarted() { this.score.startFlow(); this.audio.sfx('ok'); }
  flowPlace(slot, ok) { this.score.place(slot, ok); this.progress(); }
  flowHint() { this.score.hint(); this.progress(); }
  flowComplete() { this.audio.sfx('mission'); this.progress(); }
  flowRun() { this.score.runs++; this.audio.sfx('run'); this.progress(); }
  flowSolved() {
    this.level.solved = true; this.level.stationState = 'solved';
    this.audio.sfx('complete'); this.audio.setMood('win');
    for (const w of this.workers) { w.anim = 'idle'; w.emote = null; }
    this.cast.copier.anim = 'idle';
    this.progress();
  }
  flowDone() {
    if (this.board.state !== 'done' || this.phase === 'finale') return;
    this.board.close(); this.phase = 'finale';
    this.run(this.finaleScene);
  }
  showResults() {
    if (this.ui.resultsOpen) return;
    this.ui.showComplete(false); this.state = 'results';
    this.ui.showHud(false); this.ui.prompt(''); this.ui.letterbox(false);
    this.ui.showResults(this.score.summary(), { standalone: !!this.opt.standalone, questions: TRIVIA.length });
  }

  /* --------------------------------------------------------- utilidades */
  after(seconds, fn) { this.timers.push({ t: seconds, fn }); }
  say(text, opt) { this.ui.toast(text, opt); }
  shake(v) { this.cam.shake = Math.max(this.cam.shake, v); }
  float(text, x, y, color, ic) { this.floats.push({ text, x, y, color, icon: ic, t: 0 }); }
  hint() {
    if (this.state !== 'play' || this.ui.dialogOpen || this.locked) return;
    const key = this.phase === 'alert' ? 'alert' : this.phase === 'explore' ? 'explore' : this.phase === 'station' ? 'station' : this.phase === 'flow' ? 'flow' : 'meeting';
    this.audio.sfx('ui'); this.say(HINTS[key], { who: 'PISTA', ms: 6000 });
  }
  resize() {
    const st = this.canvas.parentElement;
    const z = clamp(Math.min(Math.floor(st.clientHeight / VIEW.minH), Math.floor(st.clientWidth / VIEW.minW)), 1, 4);
    this.zoom = z; this.renderer.resize(z);
    this.landscape = st.clientWidth >= st.clientHeight;
    if (this.board && this.board.isOpen) this.board.fit();
  }
  snapCamera() {
    const r = this.renderer, f = this.camFocus || { x: this.player.x, y: this.player.y - 40 };
    this.cam.x = f.x - r.vw / 2; this.cam.y = f.y - r.vh / 2; this.clampCamera();
  }
  clampCamera() {
    const r = this.renderer, L = this.level;
    this.cam.x = r.vw >= L.w ? -Math.round((r.vw - L.w) / 2) : clamp(this.cam.x, 0, L.w - r.vw);
    this.cam.y = r.vh >= L.h ? -Math.round((r.vh - L.h) / 2) : clamp(this.cam.y, 0, L.h - r.vh);
  }
  updateCamera(dt) {
    const r = this.renderer, pad = this.touch && !this.locked ? Math.round((this.landscape ? VIEW.touchPadLandscape : VIEW.touchPadPortrait) / this.zoom) : 0;
    const f = this.camFocus || { x: this.player.x, y: this.player.y - 40 + pad / 2 };
    const k = 1 - Math.exp(-this.camK * dt);
    this.cam.x += (f.x - r.vw / 2 - this.cam.x) * k; this.cam.y += (f.y - r.vh / 2 - this.cam.y) * k;
    this.clampCamera();
    if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 2.4);
  }

  /* --------------------------------------------------------- interaccion */
  interactables() {
    const out = [], ph = this.phase;
    if (ph === 'alert' || ph === 'explore' || ph === 'station') {
      for (const w of this.workers) out.push({ x: w.seat.cx, y: w.seat.cy, r: 66, label: 'Hablar con <b>' + cap(w.name) + '</b>', use: () => this.talkWorker(w) });
      out.push({ x: this.cast.copier.x, y: this.cast.copier.y, r: 56, label: 'Hablar con <b>' + cap(this.cast.copier.name) + '</b>', use: () => this.talkCopier() });
      out.push({ x: this.cast.diego.x, y: this.cast.diego.y, r: 56, label: 'Hablar con <b>Diego</b>', use: () => this.talkPilot('diego') });
      out.push({ x: this.cast.valeria.x, y: this.cast.valeria.y + 20, r: 56, label: 'Hablar con <b>Valeria</b>', use: () => this.talkPilot('valeria') });
    }
    if (ph === 'explore' || ph === 'station' || ph === 'alert') {
      const ready = ph === 'station';
      out.push({ x: STATION.x, y: STATION.y + 6, r: 62, label: ready ? 'Usar la <b>estación de automatización</b>' : '<b>Estación de automatización</b><small>Primero averigua qué hace el equipo a mano.</small>', use: () => ready ? this.openFlow() : this.stationLocked() });
    }
    return out;
  }
  resolveTarget() {
    const px = this.player.x, py = this.player.y - 4;
    let best = null;
    for (const it of this.interactables()) { const d = Math.hypot(it.x - px, it.y - py); if (d <= it.r && (!best || d < best.d)) best = { ...it, d }; }
    return best;
  }
  interact() {
    const t = this.target; if (!t) return;
    this.player.startAction('interact');
    t.use(); this.target = null;
  }
  talkWorker(w) {
    const i = w.clue, first = !this.cluesHeard.includes(i);
    w.anim = 'idle'; w.emote = null;
    this.ui.dialog([WORKERS[i].clue], { who: 'w' + i, onDone: () => {
      w.anim = this.level.solved ? 'idle' : 'desk';
      if (!first) return;
      this.cluesHeard.push(i); w.say('check', 1600, PAL.green);
      this.audio.sfx('correct');
      this.float('PISTA ' + this.cluesHeard.length + '/3', w.seat.cx, w.seat.cy - 110, PAL.orange, 'note');
      this.progress();
      if (this.cluesHeard.length === WORKERS.length) this.after(0.6, () => {
        this.ui.dialog([EXPLORE.found], { who: 'anda', onDone: () => {
          this.phase = 'station'; this.level.stationState = 'ready'; this.audio.sfx('mission'); this.progress();
        } });
      });
    } });
  }
  talkCopier() {
    const c = this.cast.copier; c.anim = 'idle';
    this.ui.dialog([COPIER], { who: 'copier', onDone: () => { c.anim = this.level.solved ? 'idle' : 'interact'; this.copierHeard = true; } });
  }
  talkPilot(who) { this.ui.dialog([who === 'diego' ? 'Las solicitudes se están acumulando. Ve a los cubículos y descubre qué está pasando.' : 'Pregúntale al equipo qué hace a mano. Ahí está la receta de la solución.'], { who }); }
  stationLocked() { this.audio.sfx('wrong'); this.say('Antes de automatizar hay que entender el problema. Habla con las personas marcadas con <b>?</b> (' + this.cluesHeard.length + '/3).', { ms: 5200 }); }
  promptFor(t) { return t ? KEY + ' ' + t.label : ''; }

  /* ------------------------------------------------------------- bucle */
  frame(now) {
    if (this.destroyed) return;
    const dt = Math.min((now - this.last) / 1000, 1 / 20);
    this.last = now;
    this.ui.animate(now / 1000);
    if (!this.manual) { this.step(dt); this.draw(); }
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
  /** avanza la simulacion dt segundos (las pruebas automaticas lo llaman directamente) */
  step(dt) {
    if (this.paused || this.destroyed) return;
    this.time += dt;
    if (this.warm) { const t0 = performance.now(); while (performance.now() - t0 < 3) { if (this.warm.next().done) { this.warm = null; break; } } }
    for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); } }
    if (this.ui.tick(dt, this.time)) this.audio.sfx('talk');
    if (this.askT != null && !this.paused) { const T = SCORING.trivia; this.ui.speedBar(Math.max(0, Math.min(1, (T.slowS - (this.time - this.askT)) / (T.slowS - T.fastS)))); }
    if (this.state === 'title' || this.state === 'ended') return;
    this.updateScript(dt);
    const dialog = this.ui.dialogOpen, boardOpen = this.board.isOpen;
    const free = this.state === 'play' && !dialog && !this.locked && !boardOpen && !this.ui.completeOpen;
    const input = this.auto.t ? this.auto : free ? this.input : NO_INPUT;
    this.player.update(dt, input, this.collision, this.shim);
    if (this.player.speed > 20) { this.stepDist += this.player.speed * dt; if (this.stepDist > 30) { this.stepDist = 0; this.audio.sfx('step'); } }
    if (boardOpen) { if (this.board.state === 'build') this.score.addFlowTime(dt * 1000); }
    this.board.update(dt);
    // trabajadores y voces
    const speaker = this.ui.speaker, typing = this.ui.typing;
    for (const n of this.npcs) { n.update(dt); n.talking = typing && speaker && this.cast[speaker] === n; }
    if (!this.level.solved && this.player.y > PILOT.y1 + 40) { this.typeT -= dt; if (this.typeT <= 0) { this.typeT = 0.08 + Math.random() * 0.22; this.audio.sfx('type'); } }
    if (this.phase === 'alert' && this.player.y > PILOT.y1 + 60) this.enterOffice();
    this.level.update(dt, this.time);
    this.updateAnda(dt);
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.t += dt; if (f.t > 1.4) this.floats.splice(i, 1); }
    this.target = free ? this.resolveTarget() : null;
    this.updateCamera(dt);
    this.updateHud(free);
  }
  updateAnda(dt) {
    const a = this.anda, p = this.player, tr = a.trail;
    let target = null, speed = 0;
    if (a.fixed) { if (Math.hypot(a.fixed.x - a.x, a.fixed.y - a.y) > 2) { target = a.fixed; speed = 150; } }
    else {
      const last = tr[tr.length - 1] || a;
      if (Math.hypot(p.x - last.x, p.y - last.y) > 10) tr.push({ x: p.x, y: p.y });
      if (tr.length > 240) tr.splice(0, tr.length - 240);
      while (tr.length && Math.hypot(tr[0].x - a.x, tr[0].y - a.y) < 4) tr.shift();
      const direct = Math.hypot(p.x - a.x, p.y - a.y);
      let len = 0, prev = a;
      for (const q of tr) { len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
      len += Math.hypot(p.x - prev.x, p.y - prev.y);
      if (direct < FOLLOW) tr.length = 0;
      else if (len > 1100) { a.x = p.x - 30; a.y = p.y + 6; tr.length = 0; }
      else if (len > FOLLOW) { target = tr[0] || p; speed = clamp(len * 1.7, 70, 178); }
    }
    if (target) {
      const dx = target.x - a.x, dy = target.y - a.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, speed * dt);
      a.x += dx / d * v; a.y += dy / d * v; a.moving = true; a.walk += dt;
      a.dir = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
    } else {
      a.moving = false;
      const dx = p.x - a.x, dy = p.y - a.y;
      a.dir = this.ui.dialogOpen || a.fixed ? (this.phase === 'trivia' || this.phase === 'intro' ? 2 : 0) : Math.abs(dx) > Math.abs(dy) * 1.4 ? (dx > 0 ? 1 : 3) : dy < -30 ? 2 : 0;
    }
  }
  /** a donde apunta la flecha naranja */
  guidePoint() {
    if (this.locked || this.ui.dialogOpen || this.board.isOpen || this.state !== 'play') return null;
    const p = this.player;
    if (this.phase === 'alert') return p.y < PILOT.y1 ? { x: PILOT.doorX, y: PILOT.y1 - 20 } : null;
    if (this.phase === 'explore') {
      if (p.y < PILOT.y1) return { x: PILOT.doorX, y: PILOT.y1 - 20 };
      const left = this.workers.filter(w => !this.cluesHeard.includes(w.clue));
      left.sort((a, b) => Math.hypot(a.seat.cx - p.x, a.seat.cy - p.y) - Math.hypot(b.seat.cx - p.x, b.seat.cy - p.y));
      return left[0] ? { x: left[0].seat.cx, y: left[0].seat.cy - 112 } : null;
    }
    if (this.phase === 'station') return p.y < PILOT.y1 ? { x: PILOT.doorX, y: PILOT.y1 - 20 } : { x: STATION.x, y: STATION.y - 116 };
    return null;
  }
  updateHud(free) {
    const ph = this.phase;
    let objective;
    if (ph === 'intro') objective = 'Entra a la junta de Touch Point.';
    else if (ph === 'trivia') objective = '<b>Touch Point Challenge</b> · Pregunta ' + Math.max(1, this.level.trivia.n) + ' de 5.';
    else if (ph === 'alert') objective = '<b>Nueva misión.</b> Sal de la sala y ve al área de cubículos.';
    else if (ph === 'explore') objective = '<b>Encuentra el problema.</b> Habla con el equipo: ' + this.cluesHeard.length + '/3 pistas.';
    else if (ph === 'station') objective = '<b>Diseña la solución.</b> Ve a la estación de automatización y construye el flujo.';
    else if (ph === 'flow') objective = 'Construye el flujo y ejecuta la simulación.';
    else objective = '<b>Misión cumplida.</b> Recuperaste el tiempo perdido.';
    this.ui.setHud({ score: this.score.total(), phase: ph === 'intro' || ph === 'trivia' ? 1 : 2, objective });
    this.ui.prompt(free ? this.promptFor(this.target) : '');
    this.ui.touchVisible(free);
    this.ui.actHint(!!this.target);
  }

  /* ------------------------------------------------------------- dibujo */
  draw() {
    if (this.destroyed) return;
    const r = this.renderer, c = r.ctx, vw = r.vw, vh = r.vh, t = this.time;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    R(c, 0, 0, vw, vh, PAL.wallD);
    if (this.state === 'title') return;
    const sh = this.cam.shake > 0 ? (Math.random() - 0.5) * this.cam.shake * 6 : 0;
    const cam = { x: Math.round(this.cam.x + sh), y: Math.round(this.cam.y + sh) };
    c.save(); c.translate(-cam.x, -cam.y);
    this.level.drawBackground(c, cam, vw, vh, t);
    const list = [];
    this.level.collect(list, t);
    for (const n of this.npcs) list.push({ y: n.sortY, draw: cc => n.draw(cc, this) });
    const a = this.anda;
    list.push({ y: a.y, draw: cc => drawAnda(cc, a.x, a.y, t, { dir: a.dir, moving: a.moving, walk: a.walk, talk: this.ui.speaker === 'anda' && this.ui.typing, wave: this.ui.speaker === 'anda', mood: this.level.alertOn ? 'alert' : a.mood }) });
    list.push({ y: this.player.y, draw: cc => this.drawPlayer(cc) });
    list.sort((p, q) => p.y - q.y);
    for (const o of list) o.draw(c);
    this.level.drawParticles(c);
    this.level.drawLighting(c, cam, vw, vh, t);
    this.drawOverlays(c, t);
    c.restore();
    const g = this.guidePoint();
    if (g) this.drawGuideEdge(c, g, cam, vw, vh);
  }
  drawPlayer(c) {
    const p = this.player, sprite = this.chars.get(p.dir, p.anim.name, p.anim.frame);
    this.renderer.shadow(c, Math.round(p.x), Math.round(p.y), 13, 0.28);
    c.drawImage(sprite, Math.round(p.x - CFG.SPR_W / 2), Math.round(p.y - CFG.FOOT - p.z));
  }
  drawOverlays(c, t) {
    const speaker = this.ui.speaker;
    for (const n of this.npcs) n.drawOver(c, t, speaker && this.cast[speaker] === n);
    // trabajo repetitivo: iconos que se repiten y contador de pendientes de cada persona
    if (!this.level.solved) for (const w of this.workers) {
      if (w.emote || this.ui.speaker === 'w' + w.clue) continue;
      const k = Math.floor((t + w.phase) / 1.1) % w.icons.length, hy = w.headY();
      R(c, w.x - 9 + (w.seat.face > 0 ? 12 : -12), hy - 12, 18, 14, 'rgba(22,38,60,.85)');
      icon(c, w.icons[k], w.x + (w.seat.face > 0 ? 12 : -12), hy - 5, '#FFFFFF', 1);
    }
    const g = this.guidePoint();
    if (g && Math.hypot(g.x - this.player.x, g.y + 100 - this.player.y) > 60) {
      const x = Math.round(g.x), y = Math.round(g.y - 16 + Math.abs(Math.sin(t * 4.2)) * -7);
      const chevron = (dx, dy, col) => { R(c, x - 3 + dx, y - 9 + dy, 7, 9, col); for (let i = 0; i < 8; i++) R(c, x - 7 + i + dx, y + i + dy, 15 - i * 2, 1, col); };
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) chevron(dx, dy, '#3A1C02');
      chevron(0, 0, PAL.orange); R(c, x - 2, y - 8, 2, 8, '#FFD2A6');
    }
    const tg = this.target;
    if (tg && !this.touch) drawInteractPrompt(c, Math.round(tg.x), Math.round(tg.y - 118 + Math.sin(t * 5) * 2));
    else if (tg) { c.strokeStyle = rgba(PAL.orange, 0.9); c.lineWidth = 2; c.beginPath(); c.ellipse(Math.round(tg.x), Math.round(tg.y + 4), 24 + Math.sin(t * 6) * 2, 9, 0, 0, 7); c.stroke(); }
    for (const f of this.floats) {
      const y = f.y - f.t * 30, w = f.text ? tinyW(f.text, 2) : 0, iw = f.icon ? 16 : 0;
      c.globalAlpha = Math.max(0, 1 - Math.max(0, f.t - 0.8) / 0.6);
      R(c, f.x - (w + iw) / 2 - 6, y - 5, w + iw + 12, 18, 'rgba(10,30,60,.86)');
      if (f.icon) icon(c, f.icon, f.x - w / 2 - 2, y + 4, f.color, 1);
      if (f.text) tiny(c, f.text, f.x - (w + iw) / 2 + iw, y, f.color, 2);
      c.globalAlpha = 1;
    }
  }
  drawGuideEdge(c, guide, cam, vw, vh) {
    const sx = guide.x - cam.x, sy = guide.y - cam.y, m = 22, top = 58;
    if (sx > m && sx < vw - m && sy > top && sy < vh - m) return;
    const x = clamp(sx, m, vw - m), y = clamp(sy, top, vh - m);
    const ang = Math.atan2(sy - y, sx - x), k = 1 + 0.12 * Math.sin(this.time * 6);
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k);
    c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, -9); c.lineTo(-3, 0); c.lineTo(-7, 9); c.closePath();
    c.fillStyle = PAL.orange; c.fill(); c.lineWidth = 2; c.strokeStyle = '#3A1C02'; c.stroke();
    c.restore();
  }
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
