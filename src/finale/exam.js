/* TEST_AGI: test de Turing inverso. El servidor manda en la partida real. En modo prueba se resuelve aquí. */
import { CharacterRenderer } from '../engine/CharacterRenderer.js';
import { eventApi } from '../services/eventApi.js';
import { prefetch } from './audio.js';
import { attack, Horde } from './horde.js';
import { finalQuestions } from './questions.js';
import { calm, clamp, loop } from './screen.js';
import { btn, dial, el, image, panel } from './view.js';

/* Retrato del personaje elegido, recortado de su sprite de reposo. */
function portrait(id) {
  const from = new CharacterRenderer().getFor(id, 0, 'idle', 0), c = from.getContext('2d'), { data } = c.getImageData(0, 0, from.width, from.height);
  let top = 0;
  while (top < from.height && !data.subarray(top * from.width * 4, (top + 1) * from.width * 4).some((v, i) => i % 4 === 3 && v > 127)) top++;
  const out = document.createElement('canvas');
  out.width = out.height = 44;
  out.getContext('2d').drawImage(from, from.width / 2 - 22, Math.max(0, top - 3), 44, 44, 0, 0, 44, 44);
  return out;
}

export function exam({ stage, state, save, go, later, audio, edition, practice, current, alias, character }) {
  if (!Number.isInteger(state.clock)) save({ clock: Math.floor(Math.random() * 144) * 5 });
  if (!Number.isInteger(state.mask)) save({ mask: Math.floor(Math.random() * 2 ** 30) | 2 });
  prefetch('coro-organico');
  const view = panel('ex-view'), card = el('section', 'ex-card'), head = panel('ex-head', el('span', '', 'AGI TEST'), el('b', '')), title = el('h1', ''), options = el('div', 'ex-options'), foot = panel('ex-foot', el('span', ''), el('b', ''));
  card.setAttribute('aria-live', 'polite');
  card.append(head, title, options, foot);
  const hold = panel('ex-hold', card), frame = panel('ex-frame', hold);
  stage.append(view, frame);
  const horde = new Horde(view, state.mask, audio), sample = practice ? finalQuestions(state.clock) : null;
  let timer, busy = false, question, hits = 0, answered = 0, misses = state.misses || 0, over = false, first = true, hum = null, beat = 1, phase = 0, inhale = true;

  /* La tarjeta se mueve con la respiración. Cada pregunta la hace más grande y más errática. */
  const stopBreath = loop((dt, t) => {
    if (over) return;
    if (!hum && audio.live) hum = audio.drone({ hz: 60, gain: 0.02, air: 0.02, airHz: 2600, type: 'sine' });
    const stress = clamp((answered + misses * 0.5) / 5), rate = 0.26 + stress * 0.34;
    phase += dt * rate;
    const wave = Math.sin(phase * Math.PI * 2);
    if (wave > 0 !== inhale) { inhale = !inhale; if (answered || misses) audio.breath(stress, !inhale); }
    beat -= dt;
    if (beat < 0) { beat = 1.15 - stress * 0.55; audio.heart(stress * 0.8); }
    if (calm.matches) return;
    const size = answered * 2.4 + misses * 1.6;
    frame.style.transform = `translate(${(Math.sin(t * 0.7) * size * 0.8).toFixed(1)}px,${(wave * size * -1.1).toFixed(1)}px) rotate(${(Math.sin(t * 0.9) * size * 0.05).toFixed(2)}deg) scale(${(1 - answered * 0.012 + wave * (0.004 + size * 0.0011)).toFixed(4)})`;
  }, 40);

  /* Desde la tercera pregunta, manos metálicas sujetan el borde de la tarjeta. */
  function hands() {
    const grips = [['l', 22], ['r', 70], ['r', 8], ['l', 84]];
    frame.querySelectorAll('.ex-hand').forEach(n => n.remove());
    grips.slice(0, Math.max(0, answered - 1)).forEach(([side, top]) => {
      const hand = image('mano-robot.png', 'ex-hand ' + side);
      hand.style.top = top + '%'; card.after(hand);
    });
  }
  function scene(instant) {
    horde.clear = card.offsetWidth / (stage.clientWidth || 1);
    horde.set(answered, hits, instant);
    stage.dataset.step = answered;
    hands();
  }

  /* ---------------------------------------------------------- desenlace */
  function ending() {
    if (over) return;
    over = true; busy = true; clearTimeout(timer);
    audio.hush(); frame.remove(); view.classList.remove('panic');
    stage.classList.add('ex-dark', 'ex-void');                        // un instante de silencio antes del golpe
    let drop = () => {};
    const after = (ms, fn) => later(fn, 620 + ms);
    after(0, () => {
      stage.classList.remove('ex-dark'); horde.stop(); view.remove();
      drop = attack(stage); audio.scream(); navigator.vibrate?.([200, 60, 300]);
    });
    after(430, () => { stage.append(panel('ex-stamp', el('span', '', 'SUJETO ORGÁNICO '), el('span', '', 'DETECTADO'))); audio.slam(); audio.chorus('coro-organico', 7, 0.5); });
    after(1500, () => audio.heart(1)); after(2100, () => audio.heart(1));
    after(2900, () => { stage.append(el('div', 'ex-door l'), el('div', 'ex-door r')); });
    after(3180, () => { audio.slam(); stage.classList.add('ex-shut'); });
    after(3400, () => { drop(); stage.querySelector('.ex-stamp')?.remove(); });
    after(4000, () => {
      const text = el('p', ''), words = '¡Los detectores de IA nunca sirvieron!';
      const box = panel('ex-say', portrait(character), panel('', el('b', '', alias), text));
      box.setAttribute('role', 'status'); stage.append(box);
      for (let i = 1; i <= words.length; i++) later(() => { text.textContent = words.slice(0, i); if (i % 2) audio.tone(210 + i % 5 * 24, 0.06, 0.07, 'square'); }, i * 34);
    });
    after(4900, () => { audio.thud(0.4); }); after(5600, () => { audio.thud(0.5); });
    after(7200, () => stage.classList.add('fin-fade'));
    after(8500, () => go('DESPERTAR'));
  }

  /* ---------------------------------------------------------- preguntas */
  function offline(err) {
    if (!current()) return;
    busy = false; clearTimeout(timer);
    head.lastChild.textContent = 'SIN ENLACE'; title.textContent = err.message;
    options.replaceChildren(btn('Volver a consultar', load)); foot.lastChild.textContent = '';
  }
  function show(q, now) {
    busy = false; question = q; answered = q.index;
    scene(first); first = false;
    head.lastChild.textContent = 'PREGUNTA ' + (q.index + 1) + '/5';
    title.textContent = q.title; foot.firstChild.textContent = 'RESPONDA COMO LO QUE ES';
    options.replaceChildren();
    card.classList.toggle('with-clock', q.index === 3);
    if (q.index === 3) options.append(dial(q.clockMinutes));
    q.options.forEach((label, i) => { const b = btn('', () => answer(i)); b.append(el('i', '', 'ABCD'[i]), el('span', '', label)); options.append(b); });
    const deadline = performance.now() + q.deadline - now;
    (function tick() {
      const left = Math.ceil((deadline - performance.now()) / 1000);
      foot.lastChild.textContent = Math.max(0, left) + ' s';
      foot.classList.toggle('late', left <= 10);
      if (left <= 10 && left > 0) audio.tick();
      if (left <= 0) { if (practice) answer(-1); else load(); } else timer = setTimeout(tick, Math.min(1000, Math.max(40, deadline - performance.now() + 10)));
    })();
  }
  function feedback(correct, choice) {
    options.querySelectorAll('button').forEach((b, i) => { b.disabled = true; if (i === choice) b.classList.add(correct ? 'ok' : 'bad'); });
    answered = question.index + 1;
    if (correct) { view.classList.remove('panic'); audio.tone(620, 0.12, 0.05, 'square'); audio.tone(930, 0.2, 0.04, 'square', 0.1); }
    else {                                                 // hiperventilación: fondo borroso y zoom rítmico, tarjeta nítida
      misses++; save({ misses });
      view.classList.add('panic'); view.style.setProperty('--pant', (1.15 - Math.min(misses, 4) * 0.12).toFixed(2) + 's');
      audio.tone(150, 0.5, 0.1, 'sawtooth', 0, 70); audio.breath(1); navigator.vibrate?.(90);
    }
    foot.firstChild.textContent = correct ? 'PATRÓN LÓGICO CONFIRMADO' : 'RASGO ORGÁNICO REGISTRADO';
    foot.lastChild.textContent = '';
    scene(false);
    later(answered === 5 ? ending : load, answered === 5 ? 1000 : 1350);
  }
  async function load() {
    clearTimeout(timer); busy = true;
    try {
      if (practice) {
        const answers = state.answers || [];
        hits = answers.filter(Boolean).length;
        if (answers.length === 5) { answered = 5; scene(true); ending(); return; }
        const index = answers.length, [text, choices] = sample[index];
        if (state.timedIndex !== index) save({ timedIndex: index, deadline: Date.now() + 60_000 });
        show({ index, title: text, options: choices, clockMinutes: state.clock, deadline: state.deadline }, Date.now());
        return;
      }
      let res = await eventApi('events/final');
      if (!current()) return;
      hits = res.progress.hits;
      if (res.progress.done === 5) { answered = 5; scene(true); ending(); return; }
      if (!res.progress.question) { res = await eventApi('events/final/start', 'POST', { edition, index: res.progress.done }); if (!current()) return; }
      if (res.progress.question) show(res.progress.question, res.now); else later(load, 100);
    } catch (err) { offline(err); }
  }
  async function answer(choice) {
    if (busy || !current()) return;
    busy = true; clearTimeout(timer);
    try {
      let correct;
      if (practice) {
        correct = choice === sample[question.index][2] && Date.now() < state.deadline;
        save({ answers: [...(state.answers || []), correct] });
        hits = state.answers.filter(Boolean).length;
      } else {
        const res = await eventApi('events/final/answer', 'POST', { edition, index: question.index, choice });
        if (!current()) return;
        if (res.progress.last?.index !== question.index) { await load(); return; }
        correct = res.progress.last.correct; hits = res.progress.hits;
      }
      feedback(correct, choice);
    } catch (err) { offline(err); }
  }
  head.lastChild.textContent = 'IDENTIFICACIÓN'; title.textContent = 'Demuestre que es una inteligencia artificial.';
  scene(true);
  busy = true; later(load, state.answers?.length || answered ? 300 : 2400);
  return () => { clearTimeout(timer); stopBreath(); horde.stop(); audio.hush(); delete stage.dataset.step; };
}
