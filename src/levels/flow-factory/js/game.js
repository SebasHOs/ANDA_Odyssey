/* ============================================================================
   FLOW FACTORY · MOTOR DEL NIVEL
   Orquesta el nivel: bucle, camara, interaccion (recoger / colocar / accionar),
   paso de un desafio al siguiente, pausa, cinematicas y resultados.
   Reutiliza del juego base el jugador, sus sprites, la camara, el lienzo y las
   colisiones (ver base.js).

   Estados: title -> intro -> play -> finale -> results -> ended
   ========================================================================== */

import { CFG, NO_INPUT, Player, CharacterRenderer, Camera, Renderer, CollisionSystem, byId, drawInteractPrompt, clamp } from './base.js';
import { LEVEL_ID, SCORING, TUNING, VIEW, ZONES, WALL, PAL, zoneById } from './config.js';
import { CONTROLS } from './texts.js';
import { ScoreBook } from './scoring.js';
import { Level, at } from './level.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { drawIntro, Finale } from './cinematics.js';
import { createChallenges, Tutorial } from './challenges.js';
import * as P from './art/props.js';
import { anda as drawAnda } from './art/anda.js';
import { icon, tinyC, tinyW, rgba, R } from './art/pix.js';

const DIRV = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];   // S, SE, E, NE, N, NW, W, SW
const KEY = '<kbd>E</kbd>';
const FOLLOW = 60;                 // distancia (px de camino) a la que ANDA sigue al jugador

export class Game {
  /**
   * @param {HTMLElement} host  contenedor donde se monta el nivel
   * @param {object} opt  { player: { name, characterId }, touch, standalone, onComplete, onExit, onProgress }
   */
  constructor(host, opt) {
    this.opt = opt;
    this.playerInfo = { name: opt.player.name, characterId: byId(opt.player.characterId).id };
    this.touch = !!opt.touch;
    this.ui = new UI(host, { touch: this.touch, controls: CONTROLS[this.touch ? 'touch' : 'keys'] });
    this.canvas = this.ui.canvas;
    this.renderer = new Renderer(this.canvas);
    this.camera = new Camera();
    this.input = new Input();
    this.audio = new Sound();
    this.level = new Level();
    this.collision = new CollisionSystem(this.level);
    this.chars = new CharacterRenderer(this.touch ? 96 : Infinity);
    this.chars.setCharacter(this.playerInfo.characterId);
    this.warm = this.touch ? null : this.chars.prewarm(['idle', 'walk', 'run', 'interact', 'celebrate']);
    const spawn = at(1, 112, 392);
    this.player = new Player(spawn.x, spawn.y);
    this.player.dir = 2;
    this.shim = { bounds: () => this.level.bounds(), world: this.level };       // lo que el Player del juego base espera de "game"
    this.score = new ScoreBook(SCORING);
    this.tutorial = new Tutorial(this);
    this.challenges = createChallenges(this);
    this.finale = new Finale(this);
    /* ANDA acompana al jugador: recorre el mismo camino que el, unos pasos por detras.
       fixed = punto al que debe ir (cinematica final) en lugar de seguirle */
    this.anda = { x: this.tutorial.andaPos.x, y: this.tutorial.andaPos.y, dir: 3, moving: false, walk: 0, mood: '', trail: [], fixed: null };
    this.mission = null;

    this.state = 'title'; this.paused = false; this.locked = false; this.manual = false; this.destroyed = false;
    this.time = 0; this.introT = 0; this.carry = null; this.target = null; this.focus = null;
    this.floats = []; this.timers = []; this.stepDist = 0; this.result = null;
    this.offs = [];

    this.bind();
    this.resize();
    this.camera.x = this.player.x - this.renderer.vw / 2; this.camera.y = this.level.h;
    this.ui.showTitle(this.playerInfo, byId(this.playerInfo.characterId).name);
    this.last = performance.now();
    this.raf = requestAnimationFrame(t => this.frame(t));
  }

  /* ---------------------------------------------------------------- eventos */
  bind() {
    const on = (target, type, fn) => { target.addEventListener(type, fn); this.offs.push(() => target.removeEventListener(type, fn)); };
    on(window, 'resize', () => this.resize());
    on(document, 'visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
    on(this.ui.root, 'pointerdown', () => this.audio.unlock());
    this.input.onKey = k => this.onKey(k);
    this.input.bindTouch(this.ui.q('.ff-joyzone'), this.ui.q('.ff-joy'), [this.ui.el.act]);
    const u = this.ui;
    u.handlers = {
      start: () => this.start(), next: () => u.advance(), skip: () => u.skipDialog(),
      pause: () => this.pause(), hint: () => this.hint(), resume: () => this.resume(),
      help: () => u.showHelp(true), closehelp: () => u.showHelp(false),
      mission: () => this.reviewMission(), missiongo: () => this.confirmMission(), missionback: () => this.closeMission(),
      restart: () => this.restartChallenge(), exit: () => this.exit(),
      volume: v => this.audio.setVolume(v), mute: () => this.toggleMute(),
      finish: () => this.finish(), replay: () => { if (this.opt.onReplay) this.opt.onReplay(); }
    };
  }
  onKey(k) {
    this.audio.unlock();
    const go = k === 'e' || k === 'Enter' || k === ' ';
    if (this.state === 'title') { if (go) this.start(); return; }
    if (this.ui.helpOpen) { if (go || k === 'Escape') this.ui.showHelp(false); return; }
    if (this.ui.missionOpen) {
      if (this.ui.missionReview) { if (go || k === 'Escape') this.closeMission(); }
      else if (go) this.confirmMission(); else if (k === 'Escape') this.closeMission();
      return;
    }
    if (this.paused) { if (k === 'Escape' || k === 'p') this.resume(); return; }
    if (k === 'm') { this.toggleMute(); return; }
    if (k === 'Escape' || k === 'p') { this.pause(); return; }
    if (this.ui.dialogOpen) { if (go) { this.audio.sfx('ui'); this.ui.advance(); } return; }
    if (this.state !== 'play' || this.locked) return;
    if (k === 'e' || k === 'Enter') this.interact();
    else if (k === 'h') this.hint();
  }
  toggleMute() { this.audio.setMuted(!this.audio.muted); this.ui.setMuted(this.audio.muted); }

  /* --------------------------------------------------- ciclo de vida publico */
  start() {
    if (this.state !== 'title') return;
    this.audio.unlock(); this.audio.sfx('elevator'); this.audio.startMusic(); this.audio.setState(0, 0);
    this.ui.hideTitle();
    this.state = 'intro'; this.introT = 0;
    this.progress();
  }
  pause() {
    if (this.paused || this.state === 'title' || this.state === 'results' || this.state === 'ended') return;
    this.paused = true; this.input.clear(); this.input.releaseTouch(); this.audio.hold(true);
    const ch = this.current();
    this.ui.showPause({ canRestart: !!ch && ch.active && ch.canRestart(), canReview: !!ch && (ch.active || ch.state === 'wrap'), volume: this.audio.volume, muted: this.audio.muted });
  }
  resume() {
    if (!this.paused) return;
    this.paused = false; this.ui.hidePause(); this.ui.showHelp(false); if (this.ui.missionReview) this.ui.hideMission(); this.audio.hold(false); this.last = performance.now();
  }
  restartChallenge() {
    const ch = this.current();
    if (ch && ch.active && ch.canRestart()) { ch.restart(); this.say('Desafío reiniciado. Los aciertos y errores ya registrados y el cronómetro se conservan.', { ms: 4200 }); }
    this.resume();
  }
  exit() { this.finish(true); }
  /** entrega el resultado al juego principal (o lo deja disponible en getResult) */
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
      elapsedTimeMs: s.elapsedTimeMs, rank: s.rank, rankTitle: s.rankTitle, player: { ...this.playerInfo },
      challenges: s.challenges.map(c => ({ id: c.id, key: c.key, score: c.score, maxScore: c.maxScore, hits: c.hits, evaluations: c.evaluations, errors: c.errors, timeMs: c.timeMs, completed: c.completed }))
    };
  }
  getProgress() {
    const ch = this.current();
    return {
      state: this.state, paused: this.paused, tutorial: this.tutorial.state,
      currentChallenge: ch ? ch.id : null, challengeState: ch ? ch.state : null,
      completedChallenges: this.challenges.filter(c => c.done).length, totalChallenges: 5,
      score: this.score.total(), maxScore: SCORING.maxTotal
    };
  }
  progress() { if (this.opt.onProgress) this.opt.onProgress(this.getProgress()); }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.offs.forEach(f => f()); this.offs = [];
    this.input.dispose(); this.audio.dispose(); this.ui.dispose();
    this.timers = []; this.floats = [];
    if(this.touch) {
      this.level.bg.width=1;
      this.chars.cache.clear();
    }
  }

  /* --------------------------------------------------------------- utilidades */
  after(seconds, fn) { this.timers.push({ t: seconds, fn }); }
  say(text, opt) { this.ui.toast(text, opt); }
  shake(v) { this.camera.shake = Math.max(this.camera.shake, v); }
  float(text, x, y, color, ic) { this.floats.push({ text, x, y, color, icon: ic, t: 0 }); }
  /** respuesta a una evaluacion: sonido, simbolo flotante y puntos si es la primera vez */
  feedback(ok, x, y, first) {
    this.audio.sfx(ok ? 'ok' : 'bad');
    if (!ok) this.shake(0.35);
    const ch = this.current();
    const pts = ch && first && ok ? '+' + (ch.def.precisionMax / ch.def.evaluations).toFixed(1) : '';
    this.float(pts, x, y, ok ? PAL.green : PAL.red, ok ? 'check' : 'cross');
    if (pts) this.after(0.25, () => this.audio.sfx('point'));
  }
  current() { return this.challenges.find(c => !c.done) || null; }
  /** quien responde a la interaccion ahora: el tutorial o el desafio en curso */
  source() { if (this.tutorial.running) return this.tutorial; const ch = this.current(); return ch && ch.state !== 'locked' ? ch : null; }
  setCarry(item) { if (this.carry) this.carry.held = false; this.carry = item; if (item) item.held = true; }
  releaseCarry() {
    const it = this.carry; if (!it) return;
    it.held = false; it.x = this.player.x; it.y = this.player.y + 6; this.carry = null;
  }
  snapCamera() {
    const r = this.renderer, f = this.focus || this.player;
    this.camera.x = clamp(f.x - r.vw / 2, 0, Math.max(0, this.level.w - r.vw));
    this.camera.y = clamp(f.y - 26 - r.vh / 2, 0, Math.max(0, this.level.h - r.vh));
  }
  resize() {
    const st = this.canvas.parentElement;
    const z = clamp(Math.min(Math.floor(st.clientHeight / VIEW.minH), Math.floor(st.clientWidth / VIEW.minW)), 1, 4);
    this.camera.zoom = z; this.renderer.resize(z);
    P.setLabelScale(z === 1 ? 2 : 1);
    this.landscape = st.clientWidth >= st.clientHeight;
  }

  /* ----------------------------------------------------- flujo entre desafios */
  tutorialFinished() {
    this.challenges[0].unlock();
    this.progress();
  }
  /* tarjeta de mision: explica el desafio; el reloj arranca al confirmarla */
  missionInfo(ch, review) { return { id: ch.id, name: ch.def.name.toUpperCase(), zone: ch.zone.name, n: ch.def.evaluations, review }; }
  openBriefing(ch) {
    this.audio.sfx('ui'); this.input.clear(); this.input.releaseTouch();
    this.mission = ch; this.ui.prompt('');
    this.ui.showMission(this.missionInfo(ch, false));
  }
  confirmMission() {
    const ch = this.mission; if (!ch || this.ui.missionReview) return;
    this.mission = null; this.ui.hideMission();
    ch.begin();
    this.audio.sfx('ok');
    this.ui.banner('DESAFÍO ' + ch.id + ' DE 5', ch.def.name.toUpperCase(), 'CRONÓMETRO EN MARCHA', { ms: 1800 });
    if (ch.id === 5) this.audio.setState(4, 0.3);
    this.progress();
  }
  closeMission() { this.mission = null; this.ui.hideMission(); }
  /** desde la pausa: volver a leer la mision del desafio en curso */
  reviewMission() { const ch = this.current(); if (this.paused && ch) this.ui.showMission(this.missionInfo(ch, true)); }
  challengeFinished(ch) {
    this.releaseCarry();
    const pts = this.score.raw(ch.id).total, doneCount = this.challenges.filter(c => c.done).length;
    this.ui.monitor(''); this.ui.faults([]);
    this.level.alarm = 0;
    this.audio.sfx('power'); this.audio.setState(Math.min(4, doneCount), 0);
    this.after(0.8, () => this.ui.banner('DESAFÍO ' + ch.id + ' COMPLETADO', ch.zone.name + ' RESTAURADA', '+' + pts.toFixed(1) + ' PUNTOS', { ms: 2200 }));
    this.progress();
    if (ch.id < 5) {
      this.level.setPower(ch.id, true);
      const next = this.challenges[ch.id];
      this.after(1.5, () => {
        this.level.unlockDoor(ch.id); this.audio.sfx('door');
        const d = this.level.door(ch.id); this.level.spawnParticles(d.x, d.y - 30, 26, '#CFE6FF', 70, 0.9, 20);
        next.unlock();
        this.say('Puerta abierta. Sigue la <b>flecha naranja</b> hasta ' + next.zone.name + '.', { ms: 5200 });
      });
    } else {
      this.locked = true; this.state = 'finale';
      this.after(1.2, () => this.finale.start());
    }
  }
  showResults() {
    this.state = 'results';
    this.ui.showHud(false); this.ui.prompt('');
    this.ui.showResults(this.score.summary(), { standalone: !!this.opt.standalone });
    this.progress();
  }
  hint() {
    if (this.state !== 'play' || this.ui.dialogOpen) return;
    const src = this.source(), ch = this.current();
    let text = src && src.hint ? src.hint() : '';
    if (ch && ch.state === 'ready') text = 'Sigue la flecha naranja hasta la consola INICIO de ' + ch.zone.name + ' y pulsa {act} para ver la misión.';
    this.audio.sfx('ui');
    this.say(text || 'Sigue la flecha naranja.', { who: 'PISTA', ms: 6000 });
  }

  /* ------------------------------------------------------------- interaccion */
  resolveTarget() {
    const src = this.source(); if (!src) return null;
    const px = this.player.x, py = this.player.y - 4, carry = this.carry;
    let best = null;
    const consider = (kind, obj, x, y, r) => { const d = Math.hypot(x - px, y - py); if (d <= r && (!best || d < best.d)) best = { kind, obj, d, x, y }; };
    const usables = src.usables();
    if (carry) {
      for (const s of src.openSlots()) if (s.item !== carry && !(s.item && s.item.locked)) consider('place', s, s.x, s.y - 6, 54);
      for (const u of usables) if (u.accept && u.accept(carry)) consider('give', u, u.x, u.y, u.r || 54);
      if (!best) for (const u of usables) if (!u.accept) consider('use', u, u.x, u.y, u.r || 50);
      return best || { kind: 'drop' };
    }
    for (const it of src.pickables()) consider('pick', it, it.x, it.y - 6, 48);
    for (const s of src.openSlots()) if (s.item && !s.item.locked) consider('take', s, s.x, s.y - 6, 50);
    for (const u of usables) if (!u.accept) consider('use', u, u.x, u.y, u.r || 50);
    return best;
  }
  promptFor(t) {
    if (!t) return '';
    const info = it => it && it.data && it.data.desc ? '<small>' + it.data.desc + '</small>' : '';
    const c = this.carry;
    switch (t.kind) {
      case 'pick': return KEY + ' Recoger: <b>' + t.obj.data.name + '</b>' + info(t.obj);
      case 'take': return KEY + ' Retirar: <b>' + t.obj.item.data.name + '</b>' + info(t.obj.item);
      case 'place': return KEY + (t.obj.item ? ' Intercambiar en ' : ' Colocar en ') + '<b>' + t.obj.name + '</b><small>Llevas: ' + c.data.name + (c.data.desc ? ' · ' + c.data.desc : '') + '</small>';
      case 'give': return KEY + ' ' + t.obj.label + '<small>Llevas: ' + c.data.name + '</small>';
      case 'use': return KEY + ' ' + t.obj.label;
      case 'drop': return '<small>Llevas: <b>' + c.data.name + '</b>' + (c.data.desc ? ' · ' + c.data.desc : '') + ' · ' + KEY + ' para soltarlo</small>';
    }
    return '';
  }
  interact() {
    const t = this.target, src = this.source(); if (!t || !src) return;
    const carry = this.carry;
    if (t.kind === 'pick') {
      const it = t.obj.proxy ? src.take(t.obj) : t.obj;
      this.setCarry(it); this.audio.sfx('pick');
    } else if (t.kind === 'take') {
      const slot = t.obj, it = slot.clear();
      this.setCarry(it); this.audio.sfx('pick');
      if (src.onTake) src.onTake(slot, it);
    } else if (t.kind === 'place') {
      const slot = t.obj;
      if (src.tryPlace && src.tryPlace(slot, carry) === false) return;
      const prev = slot.clear();
      this.carry = null; slot.put(carry);
      if (prev) this.setCarry(prev);
      if (src.onPlace) src.onPlace(slot, carry, prev); else this.audio.sfx('place');
    } else if (t.kind === 'give') {
      if (t.obj.give(carry)) { carry.held = false; if (this.carry === carry) this.carry = null; }
    } else if (t.kind === 'use') {
      this.player.startAction('interact');
      t.obj.use();
    } else if (t.kind === 'drop') {
      const v = DIRV[this.player.dir], b = this.level.bounds();
      carry.held = false; this.carry = null;
      carry.x = clamp(this.player.x + v[0] * 20, b.x0, b.x1); carry.y = clamp(this.player.y + v[1] * 12 + 4, b.y0 + 8, b.y1);
      this.audio.sfx('drop');
    }
    this.target = null;
  }

  /* ------------------------------------------------------------------ bucle */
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
    if (this.state === 'title' || this.state === 'ended') return;
    if (this.state === 'intro') {
      this.introT += dt;
      if (this.introT >= TUNING.introTime) {
        this.state = 'play'; this.snapCamera(); this.ui.showHud(true);
        this.after(0.5, () => this.tutorial.start());
      }
      return;
    }
    const dialog = this.ui.dialogOpen, free = this.state === 'play' && !dialog && !this.locked && !this.ui.missionOpen;
    this.player.update(dt, free ? this.input : NO_INPUT, this.collision, this.shim);
    if (this.player.speed > 20) { this.stepDist += this.player.speed * dt; if (this.stepDist > 30) { this.stepDist = 0; this.audio.sfx('step'); } }
    if (this.tutorial.running) this.tutorial.update(dt);
    const ch = this.current();
    if (ch && ch.active && !dialog) this.score.addTime(ch.id, dt * 1000);     // el reloj solo corre con el desafio en marcha
    for (const c of this.challenges) c.update(dt);
    if (this.state === 'finale') this.finale.update(dt);
    this.level.update(dt);
    // tension del jefe final: alarmas y musica
    const boss = this.challenges[4];
    if (boss.active) { const k = boss.tension(); this.level.alarm = k; this.audio.setState(4, k); this.anda.mood = boss.faults.length ? 'alert' : ''; }
    this.updateAnda(dt);
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.t += dt; if (f.t > 1.2) this.floats.splice(i, 1); }
    if (this.carry) { this.carry.x = this.player.x; this.carry.y = this.player.y; }
    this.target = free ? this.resolveTarget() : null;
    this.updateCamera(dt);
    this.updateHud(free);
  }
  /* ANDA camina por donde ha pasado el jugador, unos pasos por detras */
  updateAnda(dt) {
    const a = this.anda, p = this.player, tr = a.trail;
    let target = null, speed = 0;
    if (a.fixed) { if (Math.hypot(a.fixed.x - a.x, a.fixed.y - a.y) > 2) { target = a.fixed; speed = 190; } }
    else {
      const last = tr[tr.length - 1] || a;
      if (Math.hypot(p.x - last.x, p.y - last.y) > 10) tr.push({ x: p.x, y: p.y });
      if (tr.length > 240) tr.splice(0, tr.length - 240);
      while (tr.length && Math.hypot(tr[0].x - a.x, tr[0].y - a.y) < 4) tr.shift();
      const direct = Math.hypot(p.x - a.x, p.y - a.y);
      let len = 0, prev = a;
      for (const q of tr) { len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
      len += Math.hypot(p.x - prev.x, p.y - prev.y);
      if (direct < FOLLOW) tr.length = 0;                       // el jugador ha vuelto a su lado: no hace falta rodear
      else if (len > 1100) { a.x = p.x - 30; a.y = p.y + 6; tr.length = 0; }
      else if (len > FOLLOW) { target = tr[0] || p; speed = clamp(len * 1.7, 70, 178); }
    }
    if (target) {
      const dx = target.x - a.x, dy = target.y - a.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, speed * dt);
      a.x += dx / d * v; a.y += dy / d * v; a.moving = true; a.walk += dt;
      a.dir = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
    } else {
      a.moving = false;
      const dx = p.x - a.x, dy = p.y - a.y;                     // en reposo mira al jugador (o de frente si esta hablando)
      a.dir = this.ui.dialogOpen || this.ui.missionOpen || a.fixed ? 0 : Math.abs(dx) > Math.abs(dy) * 1.4 ? (dx > 0 ? 1 : 3) : dy < -30 ? 2 : 0;
    }
  }
  /** punto que senala la flecha guia: lo siguiente que hay que hacer, nunca la solucion */
  guidePoint() {
    if (this.state !== 'play' || this.locked || this.ui.dialogOpen || this.ui.missionOpen) return null;
    if (this.tutorial.running) return this.tutorial.guide();
    const ch = this.current(); if (!ch) return null;
    if (ch.state === 'ready') {
      if (ch.id > 1 && this.player.y > zoneById(ch.id - 1).y0 - 30) { const d = this.level.door(ch.id - 1); return { x: d.x, y: d.y - 34 }; }
      return { x: ch.consolePos.x, y: ch.consolePos.y - 46 };
    }
    return ch.state === 'locked' ? null : ch.guide();
  }
  updateCamera(dt) {
    const r = this.renderer, pad = this.touch ? Math.round((this.landscape ? VIEW.touchPadLandscape : VIEW.touchPadPortrait) / this.camera.zoom) : 0;
    const f = this.focus || this.player;
    // en tactil la vista se desplaza para que el personaje no quede bajo los pulgares
    this.camera.update(dt, { x: f.x, y: f.y + (this.focus ? 0 : pad / 2) }, r.vw, r.vh, this.level.w, this.level.h + pad);
    if (r.vw > this.level.w) this.camera.x = -Math.round((r.vw - this.level.w) / 2);
  }
  updateHud(free) {
    const ch = this.current(), tut = this.tutorial.running;
    let objective = '', progress = [0, 0];
    if (tut) { objective = this.tutorial.objective(); progress = this.tutorial.progress(); }
    else if (ch && ch.state === 'ready') objective = 'Sigue la <b>flecha naranja</b> hasta la consola <b>INICIO</b> de ' + ch.zone.name + ' y pulsa ' + (this.touch ? 'el botón E' : 'E') + '.';
    else if (ch && (ch.active || ch.state === 'wrap')) { objective = ch.objective(); progress = ch.progress(); }
    else if (ch && ch.state === 'locked') objective = 'La siguiente puerta se está abriendo…';
    else if (!ch) objective = 'La fábrica funciona sola. Misión cumplida.';
    const shown = ch || this.challenges[4], entry = this.score.entry(shown.id);
    this.ui.setHud({
      score: this.score.total(), challenge: shown.id, timeMs: entry.timeMs, running: shown.active,
      objective, progress, power: this.challenges.map(c => c.done ? 1 : 0), zone: this.level.zoneAt(this.player.y).id
    });
    this.ui.prompt(free ? this.promptFor(this.target) : '');
    this.ui.faults(this.challenges[4].faultTexts());
    this.ui.touchVisible(free);
    this.ui.actHint(!!this.target && this.target.kind !== 'drop');
  }

  /* ------------------------------------------------------------------ dibujo */
  draw() {
    if (this.destroyed) return;
    const r = this.renderer, c = r.ctx, vw = r.vw, vh = r.vh, t = this.time;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (this.state === 'title') { R(c, 0, 0, vw, vh, '#12447F'); return; }
    if (this.state === 'intro') { drawIntro(c, vw, vh, this.introT, this); return; }
    R(c, 0, 0, vw, vh, '#16263F');
    const cam = { x: this.camera.ox, y: this.camera.oy };
    c.save(); c.translate(-cam.x, -cam.y);
    this.level.drawBackground(c, cam, vw, vh);
    const visible = this.challenges.filter(ch => ch.zone.y0 - WALL.block < cam.y + vh + 40 && ch.zone.y0 + ch.zone.h > cam.y - 40);
    const tutVisible = ZONES[0].y0 < cam.y + vh + 40;
    for (const ch of visible) ch.drawFloor(c);
    if (tutVisible) this.tutorial.drawFloor(c);
    // elementos con altura, ordenados por profundidad
    const list = [];
    this.level.collect(list, cam, vw, vh);
    for (const ch of visible) ch.collect(list);
    if (tutVisible) { this.tutorial.collect(list); const e = at(1, 112, 404); list.push({ y: e.y - 70, draw: cc => P.elevator(cc, e.x, e.y, t, true) }); }
    const a = this.anda, pl = this.player;
    const speaking = this.ui.dialogOpen || this.ui.missionOpen;
    list.push({ y: a.y, draw: cc => drawAnda(cc, a.x, a.y, t, { dir: a.dir, moving: a.moving, walk: a.walk, talk: speaking, wave: speaking && !a.moving, mood: a.mood }) });
    list.push({ y: pl.y, draw: cc => this.drawPlayer(cc) });
    list.sort((p, q) => p.y - q.y);
    for (const o of list) o.draw(c);
    if (this.state === 'finale') this.finale.drawWorld(c);
    this.level.drawParticles(c);
    this.level.drawLighting(c, cam, vw, vh);
    const guide = this.guidePoint();
    this.drawMarkers(c, guide);
    c.restore();
    this.drawAlerts(c, cam, vw, vh);
    if (guide) this.drawGuideEdge(c, guide, cam, vw, vh);
    if (this.state === 'finale' || this.state === 'results') this.finale.drawOverlay(c, vw, vh);
  }
  drawPlayer(c) {
    const p = this.player, sprite = this.chars.get(p.dir, p.anim.name, p.anim.frame);
    this.renderer.shadow(c, Math.round(p.x), Math.round(p.y), 13, 0.28);
    c.drawImage(sprite, Math.round(p.x - CFG.SPR_W / 2), Math.round(p.y - CFG.FOOT - p.z));
    const it = this.carry;
    if (it) it.draw(c, Math.round(p.x), Math.round(p.y - 104 + Math.sin(this.time * 6) * 1.5), this.time, false);
  }
  /* indicador E sobre el objetivo de la interaccion y textos flotantes */
  drawMarkers(c, guide) {
    const t = this.target;
    // flecha guia: rebota sobre lo siguiente que hay que hacer (se oculta al llegar)
    if (guide && Math.hypot(guide.x - this.player.x, guide.y + 30 - this.player.y) > 54) {
      const x = Math.round(guide.x), y = Math.round(guide.y - 16 + Math.abs(Math.sin(this.time * 4.2)) * -7);
      const chevron = (dx, dy, col) => { R(c, x - 3 + dx, y - 9 + dy, 7, 9, col); for (let i = 0; i < 8; i++) R(c, x - 7 + i + dx, y + i + dy, 15 - i * 2, 1, col); };
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) chevron(dx, dy, '#3A1C02');
      chevron(0, 0, PAL.orange); R(c, x - 2, y - 8, 2, 8, '#FFD2A6');
    }
    // jefe final: aviso rojo sobre cada fallo
    for (const al of this.challenges[4].alerts()) {
      const x = Math.round(al.x), y = Math.round(al.y - 52 + Math.abs(Math.sin(this.time * 6)) * -5);
      R(c, x - 8, y - 8, 17, 17, '#12060A'); R(c, x - 7, y - 7, 15, 15, Math.floor(this.time * 5) % 2 ? PAL.red : '#B02A2A'); icon(c, 'bang', x, y, '#FFFFFF', 1);
    }
    if (t && t.kind !== 'drop' && !this.touch) drawInteractPrompt(c, Math.round(t.x), Math.round(t.y - 52 + Math.sin(this.time * 5) * 2));
    else if (t && t.kind !== 'drop') { c.strokeStyle = rgba(PAL.orange, 0.9); c.lineWidth = 2; c.beginPath(); c.ellipse(Math.round(t.x), Math.round(t.y + 4), 22 + Math.sin(this.time * 6) * 2, 9, 0, 0, 7); c.stroke(); }
    for (const f of this.floats) {
      const y = f.y - f.t * 34, w = f.text ? tinyW(f.text, 2) : 0;
      c.globalAlpha = Math.max(0, 1 - f.t / 1.2);
      R(c, f.x - w / 2 - 12, y - 4, w + 24, 18, 'rgba(10,30,60,.86)');
      icon(c, f.icon, f.x - w / 2 - 2, y + 5, f.color, 1);
      if (f.text) tinyC(c, f.text, f.x + 8, y, f.color, 2);
      c.globalAlpha = 1;
    }
  }
  /* la flecha guia, en el borde de la pantalla, cuando su destino queda fuera de la vista */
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
  /* jefe final: flechas en el borde de la pantalla hacia los fallos que no se ven */
  drawAlerts(c, cam, vw, vh) {
    const blink = Math.floor(this.time * 5) % 2;
    for (const al of this.challenges[4].alerts()) {
      const sx = al.x - cam.x, sy = al.y - cam.y;
      if (sx > 16 && sx < vw - 16 && sy > 16 && sy < vh - 16) continue;
      const x = clamp(sx, 14, vw - 14), y = clamp(sy, 14, vh - 14);
      R(c, x - 9, y - 9, 18, 18, blink ? PAL.red : '#5A1418'); R(c, x - 7, y - 7, 14, 14, '#12060A');
      icon(c, 'bang', x, y, '#FFFFFF', 1);
    }
  }
}
