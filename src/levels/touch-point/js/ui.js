/* ============================================================================
   INTERFAZ (HTML sobre el lienzo): HUD, dialogos con escritura progresiva y
   respuestas, carteles, pausa, instrucciones, mision cumplida y resultados.
   No contiene logica de juego: el motor le pasa datos y recibe eventos por
   `handlers`. Todo cuelga de .tp-root para no chocar con el juego principal.
   ========================================================================== */

import { TITLE, HELP, CAST, TRIVIA, STEPS, FINALE } from './texts.js';
import { TUNING, SCORING } from './config.js';
import { andaMascot } from './art/anda.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clock = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const LETTERS = ['A', 'B', 'C', 'D'];

const TEMPLATE = `
<div class="tp-stage">
  <canvas class="tp-canvas"></canvas>
  <div class="tp-bars"><i></i><i></i></div>
  <div class="tp-hud tp-hide">
    <div class="tp-stat tp-score"><small>PUNTOS</small><b>0</b><i>/100</i></div>
    <div class="tp-stat tp-phase"><small>FASE</small><b>1</b><i>/2</i></div>
    <div class="tp-mid"><div class="tp-obj"><em>OBJETIVO</em><span></span></div></div>
    <div class="tp-right">
      <button class="tp-icon tp-ghost" data-do="hint" aria-label="Pedir una pista">?</button>
      <button class="tp-icon tp-ghost" data-do="pause" aria-label="Pausa">II</button>
    </div>
  </div>
  <div class="tp-toast"></div>
  <div class="tp-banner"><small></small><b></b><span></span></div>
  <div class="tp-card"><small></small><b></b></div>
  <div class="tp-prompt"></div>
  <div class="tp-touchpad tp-off" aria-hidden="true">
    <div class="tp-joyzone"><div class="tp-joy"><div class="base"></div><div class="knob"></div></div></div>
    <div class="tp-act" data-key="e"><b>E</b><small>Acción</small></div>
  </div>
  <div class="tp-dialog">
    <canvas width="52" height="52"></canvas>
    <div class="tp-body">
      <div class="tp-who"><span></span><em></em><i></i></div>
      <p></p>
      <div class="tp-speed"><i></i><span>BONO DE RAPIDEZ</span></div>
      <div class="tp-choices"></div>
      <small class="tp-chint"></small>
      <div class="tp-acts"><button class="tp-ghost" data-do="skip"></button><button class="tp-primary" data-do="next"></button></div>
    </div>
  </div>
  <div class="tp-flowhost"></div>
  <div class="tp-fade"></div>
  <div class="tp-overlay tp-title">
    <div class="tp-tcard">
      <canvas class="tp-mascot" width="56" height="68" aria-hidden="true"></canvas>
      <div class="tp-tbody">
        <div class="tp-eyebrow">ANDA AI ODYSSEY · AI WEEK 2026 · NUEVO NIVEL</div>
        <h1>TOUCH <span>POINT</span></h1>
        <h3>${TITLE.sub}</h3>
        <div class="tp-slogan">${TITLE.slogan}</div>
        <div class="tp-who2"></div>
        <button class="tp-primary" data-do="start">${TITLE.start} ▸</button>
        <div class="tp-tip"></div>
      </div>
    </div>
  </div>
  <div class="tp-overlay tp-pausemenu">
    <div class="tp-panel">
      <div class="tp-eyebrow">Touch Point</div>
      <h2>PAUSA</h2>
      <p>El juego y el cronómetro están detenidos.</p>
      <div class="tp-menu">
        <button class="tp-primary" data-do="resume">Reanudar</button>
        <button data-do="help">Instrucciones</button>
        <button class="tp-ghost" data-do="exit">Salir del nivel</button>
      </div>
      <div class="tp-vol"><span>Volumen</span><input type="range" min="0" max="100" value="80" aria-label="Volumen"><button class="tp-ghost" data-do="mute">Silencio</button></div>
    </div>
  </div>
  <div class="tp-overlay tp-help">
    <div class="tp-panel">
      <div class="tp-eyebrow">Touch Point</div>
      <h2>INSTRUCCIONES</h2>
      <div class="tp-helplist"></div>
      <button class="tp-primary" data-do="closehelp">Entendido</button>
    </div>
  </div>
  <div class="tp-overlay tp-complete">
    <div class="tp-cbody">
      <div class="tp-cline"></div>
      <h1>${FINALE.title}</h1>
      <h3>${FINALE.slogan}</h3>
      <p>«${FINALE.quote}»</p>
      <button class="tp-primary" data-do="results">Ver resultados ▸</button>
    </div>
  </div>
  <div class="tp-overlay tp-results"><div class="tp-panel"></div></div>
</div>`;

export class UI {
  /** opt: { touch, controls, portrait(ctx, size, who, t, talking), name(who) } */
  constructor(host, opt) {
    this.host = host; this.opt = opt; this.controls = opt.controls; this.handlers = {}; this.timers = new Set();
    this.root = document.createElement('div');
    this.root.className = 'tp-root' + (opt.touch ? ' tp-touch' : '');
    this.root.innerHTML = TEMPLATE;
    host.appendChild(this.root);
    const q = this.q = s => this.root.querySelector(s);
    this.canvas = q('.tp-canvas');
    this.el = {
      hud: q('.tp-hud'), score: q('.tp-score'), phase: q('.tp-phase b'), obj: q('.tp-obj span'),
      prompt: q('.tp-prompt'), toast: q('.tp-toast'), banner: q('.tp-banner'), card: q('.tp-card'), bars: q('.tp-bars'),
      dialog: q('.tp-dialog'), dtext: q('.tp-dialog p'), dwho: q('.tp-who span'), drole: q('.tp-who em'), dpage: q('.tp-who i'),
      dnext: q('[data-do=next]'), dskip: q('[data-do=skip]'), choices: q('.tp-choices'),
      portrait: q('.tp-dialog canvas').getContext('2d'), touchpad: q('.tp-touchpad'), act: q('.tp-act'), fade: q('.tp-fade'),
      title: q('.tp-title'), pause: q('.tp-pausemenu'), help: q('.tp-help'), results: q('.tp-results'), complete: q('.tp-complete'),
      vol: q('.tp-vol input'), flowhost: q('.tp-flowhost'), titleBot: q('.tp-title .tp-mascot').getContext('2d')
    };
    this.cache = {}; this.dlg = null; this.resultsBot = null; this.name = 'Operador';
    this.root.addEventListener('click', e => {
      const b = e.target.closest('[data-do]');
      if (b && this.root.contains(b)) { e.stopPropagation(); if (b.blur) b.blur(); this.emit(b.dataset.do, b.dataset.arg); }
    });
    this.el.vol.addEventListener('input', () => this.emit('volume', this.el.vol.value / 100));
    q('.tp-helplist').innerHTML = HELP.map(([k, v]) => '<b>' + esc(k) + '</b><span>' + this.fmt(v) + '</span>').join('');
  }
  emit(name, arg) { const h = this.handlers[name]; if (h) h(arg); }
  later(fn, ms) { const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms); this.timers.add(id); return id; }
  /** sustituye {name}, {move}, {act}, {hint} y {pause} */
  fmt(s, plain) { return String(s).replace(/\{(\w+)\}/g, (m, k) => k === 'name' ? (plain ? this.name : esc(this.name)) : (this.controls[k] || m)); }
  set(key, value, apply) { if (this.cache[key] !== value) { this.cache[key] = value; apply(value); } }

  /* --------------------------------------------------------------- HUD */
  showHud(on) { this.el.hud.classList.toggle('tp-hide', !on); }
  setHud(h) {
    this.set('score', h.score, v => {
      this.el.score.querySelector('b').textContent = v.toFixed(SCORING.decimals);
      this.el.score.classList.remove('tp-pulse'); void this.el.score.offsetWidth; this.el.score.classList.add('tp-pulse');
    });
    this.set('phase', h.phase, v => { this.el.phase.textContent = v; });
    this.set('obj', h.objective, v => { this.el.obj.innerHTML = this.fmt(v); });
  }
  prompt(html) { this.set('prompt', html || '', v => { this.el.prompt.innerHTML = v; this.el.prompt.classList.toggle('tp-show', !!v); }); }
  toast(text, { who = 'ANDA', kind = '', ms = 4200 } = {}) {
    const t = this.el.toast;
    t.className = 'tp-toast tp-show' + (kind ? ' tp-' + kind : '');
    t.innerHTML = '<b>' + esc(who) + '</b>' + this.fmt(text);
    clearTimeout(this.toastT); this.timers.delete(this.toastT);
    this.toastT = this.later(() => t.classList.remove('tp-show'), ms);
  }
  hideToast() { this.el.toast.classList.remove('tp-show'); }
  /** cartel grande: small arriba, big en el centro, extra debajo */
  banner(small, big, extra, { kind = '', ms = 2800 } = {}) {
    const b = this.el.banner;
    b.className = 'tp-banner tp-show' + (kind ? ' tp-' + kind : '');
    b.children[0].textContent = small; b.children[1].textContent = big;
    b.children[2].textContent = extra || ''; b.children[2].style.display = extra ? '' : 'none';
    clearTimeout(this.bannerT); this.timers.delete(this.bannerT);
    if (ms) this.bannerT = this.later(() => b.classList.remove('tp-show'), ms);
  }
  hideBanner() { this.el.banner.classList.remove('tp-show'); }
  /** rotulo de lugar y hora (estilo cine) */
  card(small, big, ms = 2600) {
    const k = this.el.card; k.children[0].textContent = small; k.children[1].textContent = big;
    k.classList.add('tp-show'); this.later(() => k.classList.remove('tp-show'), ms);
  }
  letterbox(on) { this.el.bars.classList.toggle('tp-show', !!on); }
  fade(on) { this.el.fade.classList.toggle('tp-show', !!on); }
  touchVisible(on) { this.set('pad', !!on, v => this.el.touchpad.classList.toggle('tp-off', !v)); }
  actHint(on) { this.set('can', !!on, v => this.el.act.classList.toggle('tp-can', v)); }

  /* ------------------------------------------------- dialogos y respuestas */
  get dialogOpen() { return !!this.dlg; }
  get choosing() { return !!(this.dlg && this.dlg.choices && this.dlg.choicesShown); }
  /**
   * pages: textos · opts: { who, last, onDone, skip, onSkip, choices: [{id, text}], onChoose(id) }
   * Con choices, la ultima pagina muestra las respuestas al terminar de escribirse.
   */
  dialog(pages, opts = {}) {
    this.dlg = { pages: pages.map(p => this.fmt(p, true)), i: 0, shown: 0, opts, who: opts.who || 'anda', choices: opts.choices || null, sel: -1, choicesShown: false };
    const who = this.dlg.who, info = this.opt.name(who);
    this.el.dwho.textContent = info.name; this.el.drole.textContent = info.role || '';
    this.el.dskip.style.display = opts.skip ? '' : 'none'; this.el.dskip.textContent = opts.skip || '';
    this.el.choices.innerHTML = ''; this.el.choices.classList.remove('tp-show'); this.q('.tp-chint').innerHTML = '';
    this.el.dialog.classList.add('tp-show');
    this.el.dialog.classList.toggle('tp-asking', !!opts.choices);
    this.renderDialog();
  }
  renderDialog() {
    const d = this.dlg, last = d.i === d.pages.length - 1;
    this.el.dpage.textContent = d.pages.length > 1 ? (d.i + 1) + '/' + d.pages.length : '';
    this.el.dnext.textContent = last ? (d.opts.last || 'Continuar') + ' ▸' : 'Continuar ▸';
    this.el.dnext.style.display = last && d.choices ? 'none' : '';
    this.el.dtext.textContent = d.pages[d.i].slice(0, Math.floor(d.shown));
    if (last && d.choices && d.shown >= d.pages[d.i].length && !d.choicesShown) this.showChoices();
  }
  showChoices() {
    const d = this.dlg; d.choicesShown = true;
    this.el.choices.innerHTML = d.choices.map((c, i) =>
      '<button class="tp-choice" data-do="choose" data-arg="' + i + '"><b>' + (LETTERS[i] || i + 1) + '</b><span>' + esc(c.text) + '</span></button>').join('');
    this.el.choices.classList.add('tp-show');
    this.q('.tp-chint').innerHTML = this.opt.touch ? 'Toca tu respuesta.' : 'Elige con el ratón, con las teclas <kbd>1</kbd>–<kbd>4</kbd> o con las flechas y <kbd>E</kbd>.';
    this.markChoice();
  }
  markChoice() {
    const d = this.dlg; if (!d || !d.choicesShown) return;
    [...this.el.choices.children].forEach((b, i) => b.classList.toggle('tp-sel', i === d.sel && !d.answered));
  }
  /** flechas: la primera pulsacion marca la primera (o la ultima) respuesta; nada queda marcado de entrada */
  moveChoice(delta) { const d = this.dlg; if (!this.choosing || d.answered) return; d.sel = d.sel < 0 ? (delta > 0 ? 0 : d.choices.length - 1) : (d.sel + delta + d.choices.length) % d.choices.length; this.markChoice(); }
  /** elige la respuesta i (o la seleccionada). Devuelve true si se acepto */
  choose(i) {
    const d = this.dlg; if (!this.choosing || d.answered) return false;
    if (i == null) i = d.sel;
    i = Number(i); if (!(i >= 0 && i < d.choices.length)) return false;      // sin respuesta marcada, E o Enter no eligen nada
    d.answered = true; d.sel = i;
    if (d.opts.onChoose) d.opts.onChoose(d.choices[i].id, i);
    return true;
  }
  /** barra del bono de rapidez de la trivia (null la oculta) */
  speedBar(f) {
    const el = this.q('.tp-speed');
    if (f == null) { el.classList.remove('tp-show'); return; }
    el.classList.add('tp-show'); el.firstChild.style.width = Math.round(f * 100) + '%';
    el.classList.toggle('tp-low', f < 0.35);
  }
  /** pinta el resultado sobre las respuestas: la elegida y la correcta */
  revealChoice(pickedIndex, correctIndex) {
    [...this.el.choices.children].forEach((b, i) => {
      b.disabled = true; b.classList.remove('tp-sel');
      b.classList.toggle('tp-right', i === correctIndex);
      b.classList.toggle('tp-wrong', i === pickedIndex && i !== correctIndex);
      b.classList.toggle('tp-dim', i !== correctIndex && i !== pickedIndex);
    });
  }
  /** avanza el dialogo: completa el texto, pasa de pagina o lo cierra */
  advance() {
    const d = this.dlg; if (!d) return;
    const full = d.pages[d.i].length;
    if (d.shown < full) { d.shown = full; this.renderDialog(); return; }
    if (d.choices) { if (this.choosing && !d.answered && d.sel >= 0) this.choose(); return; }
    if (d.i < d.pages.length - 1) { d.i++; d.shown = 0; this.renderDialog(); return; }
    this.closeDialog(); if (d.opts.onDone) d.opts.onDone();
  }
  skipDialog() { const d = this.dlg; if (!d) return; this.closeDialog(); if (d.opts.onSkip) d.opts.onSkip(); }
  closeDialog() { this.speedBar(null); this.dlg = null; this.el.dialog.classList.remove('tp-show', 'tp-asking'); this.el.choices.classList.remove('tp-show'); this.q('.tp-chint').innerHTML = ''; }
  /** una vez por fotograma: escritura letra a letra y retrato animado. Devuelve true si escribio una letra */
  tick(dt, t) {
    const d = this.dlg; if (!d) return false;
    const typing = d.shown < d.pages[d.i].length;
    this.opt.portrait(this.el.portrait, 52, d.who, t, typing);
    if (!typing) return false;
    const before = Math.floor(d.shown);
    d.shown = Math.min(d.pages[d.i].length, d.shown + dt * TUNING.typeSpeed);
    if (Math.floor(d.shown) === before) return false;
    this.renderDialog();
    return Math.floor(d.shown) % 3 === 0;
  }
  /** quien habla ahora (para marcarlo en el mundo) */
  get speaker() { return this.dlg ? this.dlg.who : null; }
  get typing() { return !!this.dlg && this.dlg.shown < this.dlg.pages[this.dlg.i].length; }

  /** una vez por fotograma real (tambien en pausa) */
  animate(t) {
    if (this.el.title.classList.contains('tp-show')) andaMascot(this.el.titleBot, 56, 68, t, 'happy');
    if (this.resultsBot) andaMascot(this.resultsBot, 56, 68, t, 'happy');
  }

  /* ----------------------------------------------------------- pantallas */
  showTitle(player, characterName) {
    this.name = player.name;
    this.q('.tp-who2').innerHTML = 'JUGADOR <b>' + esc(player.name) + '</b> · PERSONAJE <b>' + esc(characterName) + '</b>';
    this.q('.tp-tip').innerHTML = this.fmt('Te mueves con {move} e interactúas con {act}. Duración: unos 6 minutos.');
    this.el.title.classList.add('tp-show');
  }
  hideTitle() { this.el.title.classList.remove('tp-show'); }
  showPause({ volume, muted }) {
    this.el.vol.value = Math.round(volume * 100);
    this.q('[data-do=mute]').classList.toggle('tp-on', muted);
    this.el.pause.classList.add('tp-show');
  }
  setMuted(m) { this.q('[data-do=mute]').classList.toggle('tp-on', m); }
  hidePause() { this.el.pause.classList.remove('tp-show'); }
  showHelp(on) { this.el.help.classList.toggle('tp-show', on); }
  get helpOpen() { return this.el.help.classList.contains('tp-show'); }
  showComplete(on) { this.el.complete.classList.toggle('tp-show', !!on); }
  get completeOpen() { return this.el.complete.classList.contains('tp-show'); }

  showResults(s, { standalone, questions }) {
    const f1 = v => v.toFixed(SCORING.decimals);
    const ans = s.trivia.answers.map((a, i) => {
      const q = TRIVIA[i], right = q.options.find(o => o.id === q.answer), picked = a && q.options.find(o => o.id === a.choice);
      return '<div class="tp-qrow ' + (a && a.correct ? 'tp-ok' : 'tp-bad') + '"><i>' + (a && a.correct ? '✓' : '✗') + '</i><div><b>' + (i + 1) + '. ' + esc(q.short) +
        '<em>' + (a ? f1(a.points) + ' pts · ' + a.seconds.toFixed(1) + ' s' : '—') + '</em></b>' +
        (a && !a.correct ? '<small>Tu respuesta: ' + esc(picked ? picked.text : '—') + '</small>' : '') +
        '<small>Correcta: ' + esc(right.text) + '</small></div></div>';
    }).join('');
    const steps = s.flow.slots.map(sl => {
      const def = STEPS.find(x => x.slot === sl.slot);
      const cls = !sl.placed ? 'tp-bad' : sl.errors ? 'tp-mid' : 'tp-ok';
      const tag = !sl.placed ? 'sin colocar' : sl.errors ? sl.errors + (sl.errors > 1 ? ' errores' : ' error') : 'a la primera';
      return '<div class="tp-crow ' + cls + '"><i>' + (!sl.placed ? '✗' : sl.errors ? '↺' : '✓') + '</i><span>' + esc(def.name) + '</span><em>' + tag + '</em></div>';
    }).join('');
    const part = (label, v, max, note) => '<div class="tp-part"><div><b>' + label + '</b><small>' + note + '</small></div><div class="tp-bar"><span style="width:' + (100 * v / max) + '%"></span></div><strong>' + f1(v) + '<i>/' + max + '</i></strong></div>';
    const P = SCORING.flow;
    this.q('.tp-results .tp-panel').innerHTML =
      '<div class="tp-eyebrow">Touch Point · Operation: Intelligent Workflow</div>' +
      '<div class="tp-rank"><div class="tp-badge">' + s.rank + '</div><div><h2>' + esc(s.rankTitle) + '</h2>' +
      '<div class="tp-total"><span>0</span><i> / ' + s.maxScore + ' puntos</i></div></div>' +
      '<canvas class="tp-mascot" width="56" height="68" aria-hidden="true"></canvas></div>' +
      '<div class="tp-kpis"><div><small>RESPUESTAS CORRECTAS</small><b>' + s.trivia.correct + ' / ' + questions + '</b></div>' +
      '<div><small>PRECISIÓN DEL FLUJO</small><b>' + s.flow.precision + ' %</b></div>' +
      '<div><small>TIEMPO EN EL SIMULADOR</small><b>' + clock(s.flow.timeMs) + '</b></div>' +
      '<div><small>ERRORES · PISTAS</small><b>' + s.flow.errors + ' · ' + s.flow.hints + '</b></div></div>' +
      '<div class="tp-parts">' +
      part('Trivia Touch Point', s.parts.trivia, s.trivia.max, s.trivia.correct + ' de ' + questions + ' correctas · incluye el bono de rapidez') +
      part('Construcción del flujo', s.parts.flow, s.flow.max, s.flow.placed + '/' + s.flow.steps + ' bloques · −' + P.errorPenalty + ' por error, −' + P.hintPenalty + ' por pista') +
      part('Velocidad', s.parts.speed, s.speed.max, s.completed ? 'flujo completo en ' + clock(s.flow.timeMs) : 'el flujo no se terminó') +
      '</div>' +
      '<div class="tp-cols"><div><h4>Respuestas del Touch Point</h4>' + ans + '</div><div><h4>Bloques del flujo</h4>' + steps + '</div></div>' +
      '<div class="tp-menu"><button class="tp-primary" data-do="finish">Finalizar nivel</button>' +
      (standalone ? '<button class="tp-ghost" data-do="replay" style="display:none">Jugar de nuevo</button>' : '') + '</div>';
    this.el.results.classList.add('tp-show'); this.el.results.scrollTop = 0;
    this.resultsBot = this.q('.tp-results .tp-mascot').getContext('2d');
    const out = this.q('.tp-total span'); let v = 0;
    const step = () => { v = Math.min(s.score, v + Math.max(0.1, s.score / 40)); out.textContent = (v >= s.score ? s.score : v).toFixed(SCORING.decimals); if (v < s.score) this.later(step, 28); };
    this.later(step, 500);
  }
  resultsSent(standalone) {
    const b = this.q('[data-do=finish]'); if (b) { b.textContent = 'Resultado enviado'; b.disabled = true; b.classList.remove('tp-primary'); }
    const r = this.q('[data-do=replay]'); if (r && standalone) r.style.display = '';
  }
  get resultsOpen() { return this.el.results.classList.contains('tp-show'); }

  dispose() { this.timers.forEach(clearTimeout); this.timers.clear(); this.root.remove(); this.handlers = {}; }
}

export { CAST };
