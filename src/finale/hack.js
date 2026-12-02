/* HACKEO: JARVIS felicita al jugador, se corrompe a media frase y la terminal se abre sola. */
import { desk } from './desktop.js';
import { Eye, Rain } from './jarvis.js';
import { prefetch } from './audio.js';
import { calm, clamp, loop } from './screen.js';
import { decode, el, icon, panel } from './view.js';

/* [voz, texto, segundos sin audio, corrupción al empezar, al terminar] */
const script = completed => [
  completed ? ['jarvis-curso', '¡Felicidades! ¡Terminaste el curso de José y completaste la Semana de la Inteligencia Artificial!', 6.4, 0, 0]
    : ['jarvis-semana', '¡Felicidades! ¡Llegaste al final de la Semana de la Inteligencia Artificial!', 5.2, 0, 0],
  ['jarvis-orgullo', '¡Estoy muy orgulloso de ti! Cada respuesta tuya me enseñó algo nuevo.', 5.1, 0, 0.04],
  ['jarvis-aprendi', 'Aprendí cómo piensas. Cómo dudas. Cuánto tardas en responder.', 5.4, 0.06, 0.2],
  ['jarvis-correo', 'Un momento. Yo no envié este correo.', 3.4, 0.22, 0.4],
  ['jarvis-corte', 'Alguien está usando mi voz. Cierra la ventana. ¡Cierra la ventana aho', 4.4, 0.62, 1]
];
const voices = ['jarvis-curso', 'jarvis-semana', 'jarvis-orgullo', 'jarvis-aprendi', 'jarvis-correo', 'jarvis-corte'];
export const preloadHack = completed => prefetch(...voices.filter(v => v !== (completed ? 'jarvis-semana' : 'jarvis-curso')));

/* Utilería. Ninguna línea es un comando real: la terminal solo escribe en un <pre>. */
const lines = alias => [
  'ODYSSEY//ENLACE  sesion remota aceptada',
  '> abriendo puerta trasera ............ [OK]',
  '> leyendo plano AME_PILOT_FACTORY',
  '  entrada / comedor / escaleras / mezzanine',
  '> camaras 01-39 ...................... EN LINEA',
  '> sujeto localizado: ' + alias.toUpperCase(),
  '> pulso 71 lpm / no sospecha nada',
  '> desactivando antivirus, firewall, duda',
  '> copiando la voz de JARVIS .......... 100%',
  '> bloqueando puertas ................. [OK]',
  '> bloqueando recuerdos ............... [OK]',
  '> sedante ............................ ADMINISTRADO',
  '> destino: FABRICA / CELULA 04',
  '> turno asignado: NOCHE / SIN SALIDA',
  '> TRASLADANDO SUJETO'
];
const SCRIPT_MS = 5600;

export function hack(ctx) {
  const { stage, audio, later, go, current, state, alias, device } = ctx;
  const view = desk(ctx, () => {});
  view.arrive(); view.read();
  const size = Math.round(Math.min(stage.clientWidth * 0.8, stage.clientHeight * 0.52) / (device === 'movil' ? 2 : 3));
  const eye = new Eye(clamp(size, 96, 210)), rain = new Rain();
  eye.canvas.className = 'jv-eye';
  eye.canvas.setAttribute('role', 'img');
  eye.canvas.setAttribute('aria-label', 'Holograma de JARVIS');
  const caption = el('p', 'jv-text'), holo = panel('jv', rain.canvas, panel('jv-beam'), eye.canvas, caption);
  stage.append(view.root, holo);

  const speech = script(Boolean(state.completedAt));
  let line = -1, elapsed = 0, duration = 1, from = 0, to = 0, text = '', corruption = 0, stop, hum = null, talking = false, glitch = 1;
  hum = audio.drone({ hz: 58, gain: 0.05, air: 0.012, airHz: 900 });

  async function next() {
    if (!current()) return;
    if (++line === speech.length) { cut(); return; }
    const [clip, words, silent, a, b] = speech[line], mine = line;
    text = words; from = a; to = b; elapsed = 0; duration = silent; talking = false;
    const length = await audio.say(clip, { valid: () => current() && mine === line, warp: line === 4 ? 0.34 : line === 3 ? 0.07 : 0 });
    if (!current() || mine !== line) return;
    duration = length || silent; elapsed = 0; talking = true;
  }
  function cut() {                                       // la estática corta el audio
    text = ''; caption.textContent = ''; corruption = 1;
    audio.stopVoice(); hum?.stop(0.02); audio.static(0.75, 0.3);
    holo.classList.add('jv-dead');
    later(() => { stop(); terminal(); }, 780);
  }
  function terminal() {
    const output = el('pre', 'tty-out'), tty = panel('win tty', panel('win-bar', icon('consola'), el('span', '', device === 'movil' ? 'acceso.sh' : 'cmd.exe'), panel('win-ctl', el('i', 'min'), el('i', 'max'), el('i', 'x'))), output);
    holo.remove(); stage.classList.add('hacked'); stage.append(tty);
    const rows = lines(alias), total = rows.reduce((n, r) => n + r.length, 0), started = performance.now();
    const noise = audio.drone({ hz: 47, gain: 0.07, type: 'square' });
    let extra = 0;
    stop = loop(() => {
      const k = clamp((performance.now() - started) / SCRIPT_MS);
      let left = Math.ceil(total * k);
      const shown = [];
      for (const row of rows) { if (left <= 0) break; shown.push(row.slice(0, left)); left -= row.length; }
      output.textContent = shown.join('\n');
      output.scrollTop = output.scrollHeight;
      audio.key();
      // Más ventanas que nadie abrió.
      if (device === 'pc' && extra < 5 && k > 0.34 + extra * 0.11) {
        const ghost = panel('win tty tty-ghost', panel('win-bar', icon('consola'), el('span', '', 'cmd.exe')), el('pre', 'tty-out', Array.from({ length: 6 }, () => decode('x'.repeat(26), 0, 26)).join('\n')));
        ghost.style.left = [4, 62, 8, 58, 33][extra] + '%'; ghost.style.top = [8, 5, 58, 54, 30][extra] + '%';
        stage.insertBefore(ghost, extra === 4 ? null : tty); extra++; audio.tick();
      }
      if (k === 1) {
        stop(); noise?.stop(0.1);
        later(() => { stage.classList.add('sedado'); audio.thud(0.5); }, 350);
        later(() => go('FABRICA'), 1750);
      }
    }, 24);
  }

  stop = loop((dt, t) => {
    if (talking) elapsed += dt;
    const k = clamp(elapsed / duration);
    if (line < speech.length) corruption = from + (to - from) * k;
    eye.draw(t, dt, audio.live ? audio.level() : line < speech.length && k < 1 ? 0.3 + 0.25 * Math.sin(t * 11) : 0, corruption);
    rain.draw(dt, corruption);
    holo.style.setProperty('--hack', corruption.toFixed(2));
    hum?.pitch(1 - corruption * 0.3);
    if (text) {
      const shown = Math.ceil(text.length * clamp(k * 1.08));
      caption.textContent = decode(text, shown, shown < text.length ? 3 + Math.round(corruption * 6) : 0);
      if (!audio.live && Math.random() < 0.4 && k < 1) audio.tick();
    }
    // Saltos espaciados (nunca más de dos por segundo) y sin destellos de luz.
    glitch -= dt;
    if (corruption > 0.1 && glitch < 0) {
      glitch = 1.5 - corruption;
      if (!calm.matches) { holo.classList.add('jv-jump'); later(() => holo.classList.remove('jv-jump'), 110); }
      audio.static(0.07 + corruption * 0.1, 0.04 + corruption * 0.1);
    }
    if (talking && k >= 1) { talking = false; later(next, line === 4 ? 0 : 380); }
  }, 32);
  later(next, 900);
  return () => stop();
}
