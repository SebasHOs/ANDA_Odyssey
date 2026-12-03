/* ============================================================================
   INTERFAZ (HTML sobre el lienzo): HUD, avisos, dialogos de ANDA, pausa,
   instrucciones, resultados y controles tactiles. No contiene logica de juego:
   el motor le pasa datos y recibe eventos por `handlers`.
   ========================================================================== */

import { TITLE, HELP, MISSION } from './texts.js';
import { TUNING } from './config.js';
import { andaPortrait, andaMascot } from './art/anda.js';
import { drawMission, DIAGRAM } from './art/diagrams.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const TEMPLATE = `
<div class="ff-stage">
  <canvas class="ff-canvas"></canvas>
  <div class="ff-hud ff-hide">
    <div class="ff-stat ff-score"><small>PUNTOS</small><b>0</b><i>/100</i></div>
    <div class="ff-stat ff-chal"><small>DESAFÍO</small><b>1</b><i>/5</i></div>
    <div class="ff-stat ff-time"><small>TIEMPO</small><b>0:00</b></div>
    <div class="ff-mid">
      <div class="ff-obj"><em>OBJETIVO</em><span></span></div>
      <div class="ff-progress"><div class="ff-bar"><span></span></div><b></b></div>
    </div>
    <div class="ff-right">
      <div class="ff-power" title="Estado de la fábrica"><small>FÁBRICA</small><div><i></i><i></i><i></i><i></i><i></i></div></div>
      <button class="ff-icon ff-ghost" data-do="hint" aria-label="Pedir una pista">?</button>
      <button class="ff-icon ff-ghost" data-do="pause" aria-label="Pausa">II</button>
    </div>
  </div>
  <div class="ff-faults"></div>
  <div class="ff-monitor"></div>
  <div class="ff-toast"></div>
  <div class="ff-banner"><small></small><b></b><span></span></div>
  <div class="ff-prompt"></div>
  <div class="ff-touchpad ff-off" aria-hidden="true">
    <div class="ff-joyzone"><div class="ff-joy"><div class="base"></div><div class="knob"></div></div></div>
    <div class="ff-act" data-key="e"><b>E</b><small>Acción</small></div>
  </div>
  <div class="ff-dialog">
    <canvas width="40" height="40"></canvas>
    <div class="ff-body">
      <div class="ff-who"><span>ANDA</span><i></i></div>
      <p></p>
      <div class="ff-acts"><button class="ff-ghost" data-do="skip"></button><button class="ff-primary" data-do="next"></button></div>
    </div>
  </div>
  <div class="ff-fade"></div>
  <div class="ff-overlay ff-title">
    <div class="ff-card">
      <canvas class="ff-mascot" width="56" height="68" aria-hidden="true"></canvas>
      <div class="ff-tbody">
        <div class="ff-eyebrow">ANDA AI ODYSSEY · AI WEEK 2026 · ${TITLE.course}</div>
        <h1>FLOW <span>FACTORY</span></h1>
        <h3>${TITLE.sub}</h3>
        <div class="ff-slogan">${TITLE.slogan}</div>
        <div class="ff-who2"></div>
        <button class="ff-primary" data-do="start">${TITLE.start} ▾</button>
        <div class="ff-tip"></div>
      </div>
    </div>
  </div>
  <div class="ff-overlay ff-pausemenu">
    <div class="ff-card">
      <div class="ff-eyebrow">Flow Factory</div>
      <h2>PAUSA</h2>
      <p>El cronómetro y la fábrica están detenidos.</p>
      <div class="ff-menu">
        <button class="ff-primary" data-do="resume">Reanudar</button>
        <button data-do="mission">Ver la misión</button>
        <button data-do="help">Instrucciones</button>
        <button data-do="restart">Reiniciar desafío</button>
        <button class="ff-ghost" data-do="exit">Salir del nivel</button>
      </div>
      <div class="ff-vol"><span>Volumen</span><input type="range" min="0" max="100" value="80" aria-label="Volumen"><button class="ff-ghost" data-do="mute">Silencio</button></div>
    </div>
  </div>
  <div class="ff-overlay ff-help">
    <div class="ff-card">
      <div class="ff-eyebrow">Flow Factory</div>
      <h2>INSTRUCCIONES</h2>
      <div class="ff-helplist"></div>
      <button class="ff-primary" data-do="closehelp">Entendido</button>
    </div>
  </div>
  <div class="ff-overlay ff-mission">
    <div class="ff-card">
      <div class="ff-mhead">
        <canvas class="ff-mascot" width="56" height="68" aria-hidden="true"></canvas>
        <div><div class="ff-eyebrow"></div><h2></h2><p class="ff-idea"></p></div>
      </div>
      <div class="ff-goal"></div>
      <div class="ff-mgrid">
        <div class="ff-mleft"><canvas class="ff-diagram" width="${DIAGRAM.w}" height="${DIAGRAM.h}" aria-hidden="true"></canvas><div class="ff-rules"></div></div>
        <ol class="ff-steps"></ol>
      </div>
      <div class="ff-mtip"></div>
      <div class="ff-mfoot"><span></span><button class="ff-ghost" data-do="missionback">Volver</button><button class="ff-primary" data-do="missiongo">¡Estoy listo! ▸</button></div>
    </div>
  </div>
  <div class="ff-overlay ff-results"><div class="ff-card"></div></div>
</div>`;

export class UI {
  constructor(host, { touch, controls }) {
    this.host = host; this.controls = controls; this.handlers = {}; this.timers = new Set();
    this.root = document.createElement('div');
    this.root.className = 'ff-root' + (touch ? ' ff-touch' : '');
    this.root.innerHTML = TEMPLATE;
    host.appendChild(this.root);
    const q = this.q = s => this.root.querySelector(s);
    this.canvas = q('.ff-canvas');
    this.el = {
      hud: q('.ff-hud'), score: q('.ff-score'), chal: q('.ff-chal b'), time: q('.ff-time'), obj: q('.ff-obj span'),
      bar: q('.ff-progress .ff-bar span'), prog: q('.ff-progress b'), power: [...this.root.querySelectorAll('.ff-power i')],
      prompt: q('.ff-prompt'), toast: q('.ff-toast'), banner: q('.ff-banner'), monitor: q('.ff-monitor'), faults: q('.ff-faults'),
      dialog: q('.ff-dialog'), dtext: q('.ff-dialog p'), dpage: q('.ff-dialog .ff-who i'), dnext: q('[data-do=next]'), dskip: q('[data-do=skip]'),
      portrait: q('.ff-dialog canvas').getContext('2d'), touchpad: q('.ff-touchpad'), act: q('.ff-act'), fade: q('.ff-fade'),
      title: q('.ff-title'), pause: q('.ff-pausemenu'), help: q('.ff-help'), results: q('.ff-results'), vol: q('.ff-vol input'),
      mission: q('.ff-mission'), diagram: q('.ff-diagram').getContext('2d'),
      titleBot: q('.ff-title .ff-mascot').getContext('2d'), missionBot: q('.ff-mission .ff-mascot').getContext('2d')
    };
    this.cache = {};
    this.dlg = null; this.missionId = 0; this.resultsBot = null;
    this.name = 'Operador';
    this.root.addEventListener('click', e => {
      const b = e.target.closest('[data-do]');
      if (b) { e.stopPropagation(); if (b.blur) b.blur(); this.emit(b.dataset.do); }     // sin foco: Enter o Espacio no deben repetir el boton
    });
    this.el.vol.addEventListener('input', () => this.emit('volume', this.el.vol.value / 100));
    q('.ff-helplist').innerHTML = HELP.map(([k, v]) => '<b>' + esc(k) + '</b><span>' + this.fmt(v) + '</span>').join('');
  }
  emit(name, arg) { const h = this.handlers[name]; if (h) h(arg); }
  later(fn, ms) { const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms); this.timers.add(id); return id; }
  /** sustituye {name}, {move}, {act}, {pause} y {hint} (el texto ya viene escapado o es propio) */
  fmt(s, plain) { return String(s).replace(/\{(\w+)\}/g, (m, k) => k === 'name' ? (plain ? this.name : esc(this.name)) : (this.controls[k] || m)); }
  set(key, value, apply) { if (this.cache[key] !== value) { this.cache[key] = value; apply(value); } }

  /* --------------------------------------------------------------- HUD */
  showHud(on) { this.el.hud.classList.toggle('ff-hide', !on); }
  setHud(h) {
    this.set('score', h.score, v => {
      this.el.score.querySelector('b').textContent = v;
      this.el.score.classList.remove('ff-pulse'); void this.el.score.offsetWidth; this.el.score.classList.add('ff-pulse');
    });
    this.set('chal', h.challenge, v => { this.el.chal.textContent = v; });
    this.set('time', clock(h.timeMs), v => { this.el.time.querySelector('b').textContent = v; });
    this.set('run', !!h.running, v => this.el.time.classList.toggle('ff-run', v));
    this.set('obj', h.objective, v => { this.el.obj.innerHTML = this.fmt(v); });
    const p = h.progress || [0, 0];
    this.set('prog', p[0] + '/' + p[1], v => {
      this.el.prog.textContent = p[1] ? v : '';
      this.el.bar.style.width = (p[1] ? Math.min(100, 100 * p[0] / p[1]) : 0) + '%';
    });
    this.set('power', h.power.join('') + '|' + h.zone, () => this.el.power.forEach((el, i) => {
      el.classList.toggle('ff-lit', !!h.power[i]); el.classList.toggle('ff-now', !h.power[i] && h.zone === i + 1);
    }));
  }
  prompt(html) { this.set('prompt', html || '', v => { this.el.prompt.innerHTML = v; this.el.prompt.classList.toggle('ff-show', !!v); }); }
  toast(text, { who = 'ANDA', kind = '', ms = 4200 } = {}) {
    const t = this.el.toast;
    t.className = 'ff-toast ff-show' + (kind ? ' ff-' + kind : '');
    t.innerHTML = '<b>' + esc(who) + '</b>' + this.fmt(text);
    clearTimeout(this.toastT); this.timers.delete(this.toastT);
    this.toastT = this.later(() => t.classList.remove('ff-show'), ms);
  }
  banner(small, big, extra, { kind = '', ms = 2600 } = {}) {
    const b = this.el.banner;
    b.className = 'ff-banner ff-show' + (kind ? ' ff-' + kind : '');
    b.children[0].textContent = small; b.children[1].textContent = big;
    b.children[2].textContent = extra || ''; b.children[2].style.display = extra ? '' : 'none';
    clearTimeout(this.bannerT); this.timers.delete(this.bannerT);
    this.bannerT = this.later(() => b.classList.remove('ff-show'), ms);
  }
  monitor(html) { this.set('monitor', html || '', v => { this.el.monitor.innerHTML = v; this.el.monitor.classList.toggle('ff-show', !!v); }); }
  faults(list) { this.set('faults', list.join('|'), () => { this.el.faults.innerHTML = list.map(t => '<div>' + esc(t) + '</div>').join(''); }); }
  fade(on) { this.el.fade.classList.toggle('ff-show', !!on); }
  touchVisible(on) { this.set('pad', !!on, v => this.el.touchpad.classList.toggle('ff-off', !v)); }
  actHint(on) { this.set('can', !!on, v => this.el.act.classList.toggle('ff-can', v)); }

  /* ----------------------------------------------------------- dialogos */
  get dialogOpen() { return !!this.dlg; }
  /** pages: textos · opts: { last, onDone, skip, onSkip } */
  dialog(pages, opts = {}) {
    this.dlg = { pages: pages.map(p => this.fmt(p, true)), i: 0, shown: 0, opts, tick: 0 };   // se muestran como texto plano
    this.el.dskip.style.display = opts.skip ? '' : 'none';
    this.el.dskip.textContent = opts.skip || '';
    this.el.dialog.classList.add('ff-show');
    this.renderDialog();
  }
  renderDialog() {
    const d = this.dlg, last = d.i === d.pages.length - 1;
    this.el.dpage.textContent = d.pages.length > 1 ? (d.i + 1) + '/' + d.pages.length : '';
    this.el.dnext.textContent = last ? (d.opts.last || 'Continuar') + ' ▸' : 'Continuar ▸';
    this.el.dtext.textContent = d.pages[d.i].slice(0, Math.floor(d.shown));
  }
  /** avanza el dialogo: completa el texto, pasa de pagina o lo cierra */
  advance() {
    const d = this.dlg; if (!d) return;
    const full = d.pages[d.i].length;
    if (d.shown < full) { d.shown = full; this.renderDialog(); return; }
    if (d.i < d.pages.length - 1) { d.i++; d.shown = 0; this.renderDialog(); return; }
    this.closeDialog(); if (d.opts.onDone) d.opts.onDone();
  }
  skipDialog() { const d = this.dlg; if (!d) return; this.closeDialog(); if (d.opts.onSkip) d.opts.onSkip(); }
  closeDialog() { this.dlg = null; this.el.dialog.classList.remove('ff-show'); }
  /** una vez por fotograma: escritura letra a letra y retrato animado. Devuelve true si escribio una letra. */
  tick(dt, t) {
    const d = this.dlg; if (!d) return false;
    andaPortrait(this.el.portrait, 40, 40, t, d.shown < d.pages[d.i].length);
    const full = d.pages[d.i].length; if (d.shown >= full) return false;
    const before = Math.floor(d.shown);
    d.shown = Math.min(full, d.shown + dt * TUNING.typeSpeed);
    if (Math.floor(d.shown) === before) return false;
    this.el.dtext.textContent = d.pages[d.i].slice(0, Math.floor(d.shown));
    return Math.floor(d.shown) % 3 === 0;
  }

  /** una vez por fotograma real (tambien en pausa): robot y esquemas animados de las pantallas */
  animate(t) {
    if (this.el.title.classList.contains('ff-show')) andaMascot(this.el.titleBot, 56, 68, t, 'happy');
    if (this.missionId) { andaMascot(this.el.missionBot, 56, 68, t, ''); drawMission(this.el.diagram, this.missionId, t); }
    if (this.resultsBot) andaMascot(this.resultsBot, 56, 68, t, 'happy');
  }

  /* ------------------------------------------------- tarjeta de mision */
  get missionOpen() { return this.missionId > 0; }
  /** o: { id, name, zone, n (cantidad que sale en los pasos), review (solo lectura, desde la pausa) } */
  showMission(o) {
    const m = MISSION[o.id], root = this.el.mission, q = s => root.querySelector(s);
    const fill = s => this.fmt(s).replace('{n}', o.n);
    q('.ff-eyebrow').textContent = 'DESAFÍO ' + o.id + ' DE 5 · ' + o.zone;
    q('h2').textContent = o.name;
    q('.ff-idea').innerHTML = fill(m.idea);
    q('.ff-goal').innerHTML = m.goal ? '<b>MISIÓN</b>' + fill(m.goal) : ''; q('.ff-goal').style.display = m.goal ? '' : 'none';
    q('.ff-rules').innerHTML = m.rules ? m.rules.map(r => '<div><b>' + esc(r[0]) + '</b><i>→</i><span>' + esc(r[1]) + '</span></div>').join('') : '';
    q('.ff-rules').style.display = m.rules ? '' : 'none';
    q('.ff-steps').innerHTML = m.steps.map(s => '<li>' + fill(s) + '</li>').join('');
    q('.ff-mtip').innerHTML = '<b>OJO</b>' + fill(m.tip);
    q('.ff-mfoot span').textContent = o.review ? 'El cronómetro está en pausa.' : 'El cronómetro empieza al pulsar el botón.';
    q('[data-do=missionback]').style.display = o.review ? '' : 'none';
    q('[data-do=missiongo]').style.display = o.review ? 'none' : '';
    this.missionId = o.id; this.missionReview = !!o.review;
    root.classList.add('ff-show'); root.scrollTop = 0;
  }
  hideMission() { this.missionId = 0; this.el.mission.classList.remove('ff-show'); }

  /* ----------------------------------------------------------- pantallas */
  showTitle(player, characterName) {
    this.name = player.name;
    this.q('.ff-who2').innerHTML = 'OPERADOR <b>' + esc(player.name) + '</b> · PERSONAJE <b>' + esc(characterName) + '</b>';
    this.q('.ff-tip').innerHTML = this.fmt('Te mueves con {move} e interactúas con {act}.');
    this.el.title.classList.add('ff-show');
  }
  hideTitle() { this.el.title.classList.remove('ff-show'); }
  showPause({ canRestart, canReview, volume, muted }) {
    this.q('[data-do=restart]').style.display = canRestart ? '' : 'none';
    this.q('[data-do=mission]').style.display = canReview ? '' : 'none';
    this.el.vol.value = Math.round(volume * 100);
    this.q('[data-do=mute]').classList.toggle('ff-on', muted);
    this.el.pause.classList.add('ff-show');
  }
  setMuted(m) { this.q('[data-do=mute]').classList.toggle('ff-on', m); }
  hidePause() { this.el.pause.classList.remove('ff-show'); }
  showHelp(on) { this.el.help.classList.toggle('ff-show', on); }
  get helpOpen() { return this.el.help.classList.contains('ff-show'); }

  showResults(s, { standalone }) {
    const rows = s.challenges.map(c =>
      '<div class="ff-row"><div>' + c.id + ' · ' + esc(c.name) + '<small>' + c.hits + '/' + c.evaluations + ' aciertos · ' + clock(c.timeMs) + '</small></div>' +
      '<div class="ff-bar"><span style="width:' + (100 * c.score / c.maxScore) + '%"></span></div><b>' + c.score + '<i>/' + c.maxScore + '</i></b></div>').join('');
    this.q('.ff-results .ff-card').innerHTML =
      '<div class="ff-eyebrow">Flow Factory · nivel completado</div>' +
      '<div class="ff-rank"><div class="ff-badge">' + s.rank + '</div><div><h2>' + esc(s.rankTitle) + '</h2>' +
      '<div class="ff-total"><span>0</span><i> / ' + s.maxScore + ' puntos</i></div></div>' +
      '<canvas class="ff-mascot" width="56" height="68" aria-hidden="true"></canvas></div>' +
      '<div class="ff-kpis"><div><small>TIEMPO DE LOS DESAFÍOS</small><b>' + clock(s.elapsedTimeMs) + '</b></div><div><small>PRECISIÓN</small><b>' + s.accuracy + ' %</b></div></div>' +
      '<div class="ff-rows">' + rows + '</div>' +
      '<div class="ff-menu"><button class="ff-primary" data-do="finish">Finalizar nivel</button>' +
      (standalone ? '<button class="ff-ghost" data-do="replay" style="display:none">Jugar de nuevo</button>' : '') + '</div>';
    this.el.results.classList.add('ff-show');
    this.resultsBot = this.q('.ff-results .ff-mascot').getContext('2d');
    const out = this.q('.ff-total span'); let v = 0;
    const step = () => { v = Math.min(s.score, v + Math.max(1, Math.round(s.score / 40))); out.textContent = v; if (v < s.score) this.later(step, 28); };
    this.later(step, 500);
  }
  /** tras "Finalizar nivel": confirma que el resultado se entrego */
  resultsSent(standalone) {
    const b = this.q('[data-do=finish]'); if (b) { b.textContent = 'Resultado enviado'; b.disabled = true; b.classList.remove('ff-primary'); }
    const r = this.q('[data-do=replay]'); if (r && standalone) r.style.display = '';
  }
  hideResults() { this.resultsBot = null; this.el.results.classList.remove('ff-show'); }

  dispose() { this.timers.forEach(clearTimeout); this.timers.clear(); this.root.remove(); this.handlers = {}; }
}
