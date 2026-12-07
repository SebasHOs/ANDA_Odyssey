/* ============================================================================
   MINIJUEGO: CONSTRUCTOR DE FLUJOS (inspirado en Power Automate)
   Rompecabezas de siete huecos dentro de un "monitor": se arrastra cada bloque
   a su hueco. Si es el correcto encaja con un destello y suma racha; si no,
   rebota al catalogo con una explicacion corta y cuenta como error. Con los
   siete huecos llenos se ejecuta la simulacion: cuatro solicitudes recorren el
   flujo, se registran en Lists y las urgentes avisan por Teams.

   Raton o dedo (pointer events). Tambien funciona tocando: un toque elige el
   bloque y otro toque el hueco.
   ========================================================================== */

import { BLOCKS, FLOW, KIND_NAME, WORKERS, STEPS } from '../texts.js';
import { SCORING, TUNING } from '../config.js';
import { FlowModel, SLOT_KIND, ANSWER, block } from './model.js';
import { icon } from '../art/pix.js';
import { andaPortrait } from '../art/anda.js';
import { esc, clock } from '../ui.js';

/* geometria del tablero en unidades de diseno (se escala para caber) */
export const BW = 440, BH = 470;
const SL = {
  trigger: { x: 120, y: 14, w: 200, h: 50 }, get: { x: 120, y: 90, w: 200, h: 50 }, cond: { x: 120, y: 166, w: 200, h: 54 },
  Y1: { x: 20, y: 262, w: 180, h: 50 }, Y2: { x: 20, y: 326, w: 180, h: 50 }, N1: { x: 240, y: 262, w: 180, h: 50 },
  end: { x: 120, y: 404, w: 200, h: 50 }
};
const center = s => ({ x: SL[s].x + SL[s].w / 2, y: SL[s].y + SL[s].h / 2 });
const SPLIT = { yes: { x: 110, y: 246 }, no: { x: 330, y: 246 } };
const NUM = { trigger: '1', get: '2', cond: '3', Y1: 'SÍ', Y2: 'SÍ', N1: 'NO', end: '4' };

function iconCanvas(name, color, size = 22) {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size; cv.className = 'tp-bicon';
  const c = cv.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, size, size);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, size, 2);
  icon(c, name, size / 2, size / 2, '#FFFFFF', size >= 22 ? 2 : 1);
  return cv;
}
function blockEl(b, placed) {
  const el = document.createElement('div');
  el.className = 'tp-block tp-k-' + b.kind + (placed ? ' tp-placed' : '');
  el.dataset.block = b.id;
  el.appendChild(iconCanvas(b.icon, b.color));
  const t = document.createElement('div'); t.className = 'tp-btext';
  t.innerHTML = '<small>' + esc(b.app) + ' · ' + KIND_NAME[b.kind] + '</small><b>' + esc(b.label) + '</b>';
  el.appendChild(t);
  return el;
}

const TEMPLATE = `
<div class="tp-monitor">
  <div class="tp-fbar">
    <span class="tp-fapp"><i></i>SIMULADOR DE FLUJOS</span>
    <span class="tp-fname">Flujo: <b>Solicitudes de oficina</b></span>
    <span class="tp-fstat tp-ftime"><small>TIEMPO</small><b>0:00</b></span>
    <span class="tp-fstat tp-ferr"><small>ERRORES</small><b>0</b></span>
    <span class="tp-fstat tp-fstreak"><small>RACHA</small><b>0</b></span>
    <span class="tp-fstat tp-fpend"><small>PENDIENTES</small><b>0</b></span>
    <button class="tp-ghost tp-fbtn" data-do="fhint">Pista −${SCORING.flow.hintPenalty}</button>
    <button class="tp-ghost tp-fbtn" data-do="fclose">Cerrar</button>
  </div>
  <div class="tp-fwork">
    <aside class="tp-fcat"><h5>BLOQUES <small class="tp-howto">arrástralos a su hueco</small></h5><div class="tp-flist"></div></aside>
    <div class="tp-fwrap"><div class="tp-fsizer"></div><div class="tp-fboard">
      <svg class="tp-fwires" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}"></svg>
      <div class="tp-flayer"></div>
      <div class="tp-ftokens"></div>
    </div></div>
    <aside class="tp-fside">
      <h5>NOTAS DEL EQUIPO</h5><ol class="tp-fnotes"></ol>
      <div class="tp-fprog"><small>FLUJO</small><div class="tp-fpips"></div></div>
      <div class="tp-fmsg"></div>
      <button class="tp-primary tp-frun" data-do="frun" disabled>▶ Ejecutar simulación</button>
    </aside>
  </div>
  <div class="tp-fintro">
    <div class="tp-fcard">
      <canvas width="52" height="52"></canvas>
      <div><small>ANDA · OPERATION: INTELLIGENT WORKFLOW</small><div class="tp-fintrotext"></div>
      <button class="tp-primary" data-do="fstart">${FLOW.start} ▸</button></div>
    </div>
  </div>
  <div class="tp-fdone">
    <div class="tp-fcard tp-fwin">
      <h2>¡FLUJO FUNCIONANDO!</h2>
      <div class="tp-fwinstats"></div>
      <button class="tp-primary" data-do="fdone">Volver a la oficina ▸</button>
    </div>
  </div>
</div>`;

export class FlowBoard {
  constructor(host, game) {
    this.game = game; this.model = new FlowModel();
    this.root = document.createElement('div'); this.root.className = 'tp-flow'; this.root.innerHTML = TEMPLATE;
    host.appendChild(this.root);
    const q = s => this.root.querySelector(s); this.q = q;
    this.el = {
      wrap: q('.tp-fwrap'), board: q('.tp-fboard'), svg: q('.tp-fwires'), layer: q('.tp-flayer'), tokens: q('.tp-ftokens'),
      list: q('.tp-flist'), notes: q('.tp-fnotes'), msg: q('.tp-fmsg'), run: q('.tp-frun'), pips: q('.tp-fpips'),
      time: q('.tp-ftime b'), errs: q('.tp-ferr b'), streak: q('.tp-fstreak'), pend: q('.tp-fpend b'), intro: q('.tp-fintro'), done: q('.tp-fdone'),
      introPortrait: q('.tp-fintro canvas').getContext('2d'), sizer: q('.tp-fsizer')
    };
    this.state = 'intro'; this.isOpen = false; this.selected = null; this.streak = 0; this.best = 0;
    this.drag = null; this.anim = null; this.hinted = null; this.offs = [];
    this.build();
    this.bindPointer();
  }

  /* ------------------------------------------------------------ montaje */
  build() {
    for (const b of BLOCKS) this.el.list.appendChild(blockEl(b, false));
    const L = this.el.layer;
    for (const [id, r] of Object.entries(SL)) {
      const s = document.createElement('div');
      s.className = 'tp-slot tp-s-' + SLOT_KIND[id]; s.dataset.slot = id;
      Object.assign(s.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      s.innerHTML = '<span class="tp-shint"><i>' + NUM[id] + '</i>' + KIND_NAME[SLOT_KIND[id]] + '</span><b class="tp-serr"></b>';
      L.appendChild(s);
    }
    for (const [side, txt] of [['yes', 'SÍ · URGENTES'], ['no', 'NO · NORMALES']]) {
      const h = document.createElement('div'); h.className = 'tp-bhead tp-h-' + side; h.textContent = txt;
      h.style.left = (side === 'yes' ? 20 : 240) + 'px'; h.style.top = '236px';
      L.appendChild(h);
    }
    this.el.pips.innerHTML = STEPS.map(s => '<i data-pip="' + s.slot + '" title="' + esc(s.name) + '"></i>').join('');
    this.render();
  }
  notes() {
    const heard = this.game.cluesHeard || [];
    this.el.notes.innerHTML = WORKERS.map((w, i) => '<li class="' + (heard.includes(i) ? '' : 'tp-unk') + '">' + (heard.includes(i) ? esc(w.note) : 'Habla con el equipo para descubrirlo.') + '</li>').join('') +
      (this.game.copierHeard ? '<li class="tp-extra">' + esc('Imprimir cada solicitud: nadie vuelve a consultarlas.') + '</li>' : '');
  }

  /* ------------------------------------------------------- abrir y cerrar */
  open() {
    this.isOpen = true; this.root.classList.add('tp-show');
    if (this.game.touch) this.q('.tp-howto').textContent = 'toca un bloque y luego su hueco';
    this.notes(); this.fit(); this.render();
    if (this.state === 'intro') {
      this.el.intro.classList.add('tp-show');
      this.q('.tp-fintrotext').innerHTML = FLOW.intro.map(p => '<p>' + p + '</p>').join('');
    }
  }
  close() { this.isOpen = false; this.root.classList.remove('tp-show'); this.cancelDrag(); }
  begin() {
    if (this.state !== 'intro') return;
    this.state = 'build'; this.el.intro.classList.remove('tp-show');
    this.game.flowStarted();
    this.msg('Empieza por el <b>paso 1</b>: ¿qué pone en marcha todo? Mira las notas del equipo.');
  }
  /** escala el tablero al hueco disponible; si quedaria demasiado pequeno (telefono en horizontal), se ve mas grande y se desplaza en vertical */
  fit() {
    const wrap = this.el.wrap; wrap.classList.remove('tp-scroll');
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    let s = Math.min(r.width / BW, r.height / BH), scroll = false;
    if (s < 0.8 && r.width / BW > s * 1.15) { s = Math.min(r.width / BW, 0.95); scroll = BH * s > r.height; }
    this.scale = s;
    wrap.classList.toggle('tp-scroll', scroll);
    this.el.sizer.style.height = scroll ? Math.ceil(BH * s) + 'px' : '0px';
    Object.assign(this.el.board.style, { transform: 'scale(' + s + ')', left: Math.round((r.width - BW * s) / 2) + 'px', top: scroll ? '0px' : Math.round((r.height - BH * s) / 2) + 'px' });
  }

  /* ---------------------------------------------------------- dibujo */
  render() {
    const m = this.model;
    for (const s of this.el.layer.querySelectorAll('.tp-slot')) {
      const id = s.dataset.slot;
      if (m.slots[id] && !s.querySelector('.tp-block')) s.appendChild(blockEl(block(m.slots[id]), true));
      s.classList.toggle('tp-filled', !!m.slots[id]);
      s.classList.toggle('tp-target', !!this.selected && !m.slots[id]);
      s.classList.toggle('tp-hinted', this.hinted === id && !m.slots[id]);
    }
    for (const b of this.el.list.querySelectorAll('.tp-block')) {
      b.classList.toggle('tp-sel', !!this.selected && b.dataset.block === this.selected);
      b.classList.toggle('tp-hinted', !!this.hinted && !m.slots[this.hinted] && b.dataset.block === ANSWER[this.hinted]);
    }
    for (const p of this.el.pips.children) p.classList.toggle('tp-on', !!m.slots[p.dataset.pip]);
    this.el.run.disabled = !(m.complete() && this.state === 'build');
    this.el.run.classList.toggle('tp-glow', m.complete() && this.state === 'build');
    this.el.errs.textContent = this.game.score.errors;
    this.el.streak.querySelector('b').textContent = this.streak;
    this.el.streak.classList.toggle('tp-hot', this.streak >= 3);
    this.renderWires();
  }
  renderWires() {
    const m = this.model, ok = this.state === 'done' || this.state === 'running';
    const paths = [];
    const add = (d, slot) => paths.push('<path d="' + d + '" class="tp-w' + (ok ? ' tp-wok' : m.slots[slot] ? ' tp-won' : ' tp-wempty') + '"/>');
    add('M220 64 L220 90', 'get'); add('M220 140 L220 166', 'cond');
    add('M220 220 C220 236 110 228 110 ' + SL.Y1.y, 'Y1'); add('M220 220 C220 236 330 228 330 ' + SL.N1.y, 'N1');
    add('M110 312 L110 326', 'Y2');
    add('M110 376 C110 394 220 384 220 ' + SL.end.y, 'end'); add('M330 312 C330 380 220 370 220 ' + SL.end.y, 'end');
    this.el.svg.innerHTML = '<defs><pattern id="tp-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 L0 0 0 20" fill="none" stroke="rgba(120,170,220,.10)" stroke-width="1"/></pattern></defs>' +
      '<rect width="' + BW + '" height="' + BH + '" fill="url(#tp-grid)"/>' + paths.join('');
  }
  msg(html) { this.el.msg.innerHTML = html; this.el.msg.classList.remove('tp-pop'); void this.el.msg.offsetWidth; this.el.msg.classList.add('tp-pop'); }
  pop(slot, text, kind) {
    const c = center(slot), e = document.createElement('div');
    e.className = 'tp-fpop tp-pop-' + kind; e.textContent = text;
    e.style.left = (c.x + 20) + 'px'; e.style.top = (c.y - 30) + 'px';
    this.el.tokens.appendChild(e); setTimeout(() => e.remove(), 1200);
  }
  flash(slot, kind) {
    const s = this.el.layer.querySelector('[data-slot=' + slot + ']'); if (!s) return;
    s.classList.remove('tp-flash-ok', 'tp-flash-bad'); void s.offsetWidth; s.classList.add('tp-flash-' + kind);
  }

  /* ------------------------------------------------ arrastrar y soltar */
  bindPointer() {
    const on = (t, ty, fn, o) => { t.addEventListener(ty, fn, o); this.offs.push(() => t.removeEventListener(ty, fn, o)); };
    on(this.root, 'pointerdown', e => this.down(e));
    on(window, 'pointermove', e => this.move(e));
    on(window, 'pointerup', e => this.up(e));
    on(window, 'pointercancel', () => this.cancelDrag());
    on(window, 'resize', () => { if (this.isOpen) this.fit(); });
  }
  editable() { return this.state === 'build' && this.isOpen; }
  down(e) {
    if (!this.editable()) return;
    const b = e.target.closest('.tp-flist .tp-block');
    if (b) { e.preventDefault(); this.drag = { block: b.dataset.block, x0: e.clientX, y0: e.clientY, moved: false, src: b }; return; }
    const slot = e.target.closest('.tp-slot');
    if (slot && this.selected) { e.preventDefault(); this.drop(slot.dataset.slot, this.selected, e); }
  }
  move(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6) {
      d.moved = true;
      const g = blockEl(block(d.block), false); g.classList.add('tp-ghostblock');
      g.style.width = Math.round(180 * (this.scale || 1)) + 'px';
      this.root.appendChild(g); d.ghost = g; d.src.classList.add('tp-lifting'); this.selected = null; this.render();
    }
    if (!d.moved) return;
    e.preventDefault();
    const wr = this.el.wrap; if (wr.classList.contains('tp-scroll')) { const r = wr.getBoundingClientRect(); if (e.clientY < r.top + 34) wr.scrollTop -= 12; else if (e.clientY > r.bottom - 34) wr.scrollTop += 12; }
    const r = this.root.getBoundingClientRect();
    d.ghost.style.left = (e.clientX - r.left - 30) + 'px'; d.ghost.style.top = (e.clientY - r.top - 18) + 'px';
    const over = this.slotAt(e);
    for (const s of this.el.layer.querySelectorAll('.tp-slot')) s.classList.toggle('tp-over', s === over && !this.model.slots[s.dataset.slot]);
  }
  up(e) {
    const d = this.drag; if (!d) return;
    this.drag = null;
    for (const s of this.el.layer.querySelectorAll('.tp-over')) s.classList.remove('tp-over');
    d.src.classList.remove('tp-lifting');
    if (!this.editable()) { if (d.ghost) d.ghost.remove(); return; }
    if (!d.moved) {
      // toque: elegir el bloque (o soltar la eleccion)
      this.selected = this.selected === d.block ? null : d.block;
      this.render();
      if (this.selected) this.msg('Toca el hueco donde va <b>' + esc(block(d.block).label) + '</b>.');
      return;
    }
    const over = this.slotAt(e);
    if (over && !this.model.slots[over.dataset.slot]) this.drop(over.dataset.slot, d.block, e, d.ghost);
    else this.bounce(d.ghost, d.src);
  }
  /** suelta un bloque en un hueco: encaja o rebota */
  drop(slot, id, e, ghost) {
    this.selected = null;
    if (this.model.slots[slot]) { if (ghost) ghost.remove(); this.render(); return; }
    const res = this.model.place(slot, id);
    this.game.flowPlace(slot, res.ok);
    if (res.ok) {
      if (ghost) ghost.remove();
      this.el.layer.querySelector('[data-slot=' + slot + '] .tp-serr').textContent = '';
      this.streak++; this.best = Math.max(this.best, this.streak);
      this.flash(slot, 'ok');
      this.pop(slot, '+' + (SCORING.flow.max / SCORING.flow.steps).toFixed(2), 'ok');
      if (this.streak >= 2) setTimeout(() => this.pop(slot, '¡RACHA x' + this.streak + '!', 'streak'), 160);
      this.game.audio.sfx(this.streak >= 3 ? 'combo' : 'snap');
      if (this.hinted === slot) this.hinted = null;
      const cheer = FLOW.cheers[(this.model.filled() + this.streak) % FLOW.cheers.length];
      this.msg(this.model.complete() ? FLOW.ready : '<b class="tp-green">' + cheer + '</b> ' + esc(block(id).label) + ' va justo ahí.');
      if (this.model.complete()) this.game.flowComplete();
    } else {
      this.streak = 0;
      this.flash(slot, 'bad');
      this.pop(slot, '−' + SCORING.flow.errorPenalty, 'bad');
      const s = this.el.layer.querySelector('[data-slot=' + slot + '] .tp-serr');
      s.textContent = res.reason; clearTimeout(this.errT); this.errT = setTimeout(() => { s.textContent = ''; }, 2600);
      this.game.audio.sfx('wrong'); this.game.shake(0.12);
      this.msg('<b class="tp-red">¡Rebotó!</b> ' + esc(res.reason));
      this.bounce(ghost, this.el.list.querySelector('[data-block=' + id + ']'));
    }
    this.render();
  }
  /** el bloque vuelve volando a su lugar del catalogo */
  bounce(ghost, src) {
    if (!ghost) return;
    if (!src) { ghost.remove(); return; }
    const r = this.root.getBoundingClientRect(), t = src.getBoundingClientRect();
    ghost.classList.add('tp-back');
    ghost.style.left = (t.left - r.left) + 'px'; ghost.style.top = (t.top - r.top) + 'px';
    setTimeout(() => ghost.remove(), 380);
  }
  slotAt(e) { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.tp-slot') : null; }
  cancelDrag() { const d = this.drag; if (d && d.ghost) d.ghost.remove(); if (d && d.src) d.src.classList.remove('tp-lifting'); this.drag = null; }

  /* -------------------------------------------------------- simulacion */
  run() {
    if (this.state !== 'build') return;
    if (!this.model.complete()) { this.game.audio.sfx('wrong'); this.msg(FLOW.notReady); return; }
    this.state = 'running'; this.selected = null; this.hinted = null;
    this.game.flowRun();
    this.render(); this.msg(FLOW.running);
    this.root.classList.add('tp-running');
    this.anim = { t: 0, tokens: FLOW.samples.map((r, i) => this.makeToken(r, i)), stats: { list: 0, team: 0 } };
  }
  makeToken(sample, i) {
    const el = document.createElement('div');
    el.className = 'tp-token' + (sample.urgent ? ' tp-urgent' : '');
    el.innerHTML = '<i></i><span>' + esc(sample.text) + '</span>';
    this.el.tokens.appendChild(el);
    const pts = [{ x: 220, y: -10 }];
    for (const st of this.model.trace(sample.urgent)) {
      let p;
      if (st.node === 'yes' || st.node === 'no') p = { ...SPLIT[st.node] };
      else { if (st.node === 'end') pts.push({ x: sample.urgent ? 110 : 330, y: 392 }); p = center(st.node); }
      p.step = st; pts.push(p);
    }
    return { el, pts, seg: 0, k: 0, start: i * TUNING.simGap, done: false };
  }
  /** avanza la animacion de la simulacion y los contadores */
  update(dt) {
    if (this.isOpen) {
      this.el.time.textContent = clock(this.game.score.flowMs);
      this.el.pend.textContent = Math.round(this.game.level.pending);
      if (this.state === 'intro') andaPortrait(this.el.introPortrait, 52, 52, this.game.time, true);
    }
    const a = this.anim; if (!a) return;
    a.t += dt;
    let alive = false;
    for (const tk of a.tokens) {
      if (tk.done) continue;
      alive = true;
      if (a.t < tk.start) { tk.el.style.opacity = 0; continue; }
      tk.el.style.opacity = 1;
      const p0 = tk.pts[tk.seg], p1 = tk.pts[tk.seg + 1];
      if (!p1) { tk.done = true; tk.el.classList.add('tp-arrived'); this.game.audio.sfx('correct'); continue; }
      const len = Math.max(1, Math.hypot(p1.x - p0.x, p1.y - p0.y));
      tk.k += dt * (len > 60 ? 160 : 125) / len;
      const k = Math.min(1, tk.k), x = p0.x + (p1.x - p0.x) * k, y = p0.y + (p1.y - p0.y) * k;
      tk.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      if (tk.k >= 1) {
        tk.k = 0; tk.seg++;
        const st = p1.step;
        if (st && st.effect === 'list') { a.stats.list++; this.pop(st.node, '+1 registro', 'list'); this.game.audio.sfx('snap'); }
        if (st && st.effect === 'team') { a.stats.team++; this.pop(st.node, 'aviso enviado', 'team'); this.game.audio.sfx('ping'); }
        if (st && st.node in SL) this.flash(st.node, 'ok');
      }
    }
    if (!alive) this.success(a);
  }
  success(a) {
    this.anim = null; this.state = 'done';
    this.root.classList.remove('tp-running'); this.root.classList.add('tp-solved');
    this.render(); this.msg('<b class="tp-green">' + FLOW.success + '</b>');
    setTimeout(() => this.el.tokens.querySelectorAll('.tp-token').forEach(t => t.remove()), 1800);
    const s = this.game.score;
    this.q('.tp-fwinstats').innerHTML =
      '<div><small>REGISTRADAS EN LISTS</small><b>' + a.stats.list + '</b></div>' +
      '<div><small>AVISOS URGENTES</small><b>' + a.stats.team + '</b></div>' +
      '<div><small>TIEMPO</small><b>' + clock(s.flowMs) + '</b></div>' +
      '<div><small>ERRORES</small><b>' + s.errors + '</b></div>' +
      '<div><small>MEJOR RACHA</small><b>' + this.best + '</b></div>' +
      '<div><small>PISTAS</small><b>' + s.hints + '</b></div>' +
      '<div class="tp-wide"><small>PENDIENTES QUE AHORA SE PROCESAN SOLOS</small><b>' + Math.round(this.game.level.pending) + '</b></div>';
    setTimeout(() => { if (this.isOpen) this.el.done.classList.add('tp-show'); }, 1100);
    this.game.flowSolved();
  }
  /** pista: senala el siguiente hueco vacio y su bloque. Cuesta puntos (una vez por hueco) */
  hint() {
    if (this.state === 'intro') { this.begin(); return; }
    if (this.state !== 'build') return;
    const slot = this.model.nextEmpty(); if (!slot) { this.msg(FLOW.ready); return; }
    if (this.hinted !== slot) { this.hinted = slot; this.game.flowHint(); }
    this.game.audio.sfx('ui');
    const step = STEPS.find(s => s.slot === slot);
    this.msg('<b>PISTA (−' + SCORING.flow.hintPenalty + ')</b> ' + esc(step.tip) + ' Mira el bloque que parpadea.');
    this.render();
  }
  destroy() { this.offs.forEach(f => f()); this.offs = []; clearTimeout(this.errT); this.root.remove(); }
}
