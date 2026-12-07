/* FIN: un narrador escribe el agradecimiento en la oscuridad. La inteligencia lo escucha, gira muy despacio
   la cabeza y descubre a quien está del otro lado de la pantalla. Después, el resto del texto y la TV que se apaga. */
import { prefetch } from './audio.js';
import { calm, clamp, ease, load, loop, mix, PixelScreen, sprite } from './screen.js';
import { btn, el, panel } from './view.js';

const thanks = 'Gracias por jugar ANDA AI ODYSSEY.\nGracias por ser parte de la AI Week 2026.';
const cutShort = '\n\nLos servidores cer';
const rest = 'rarán próximamente.\nNunca dejes de aprender.';
/* mirada.png: once cuadros, de casi espaldas a mirar de frente. Los dos últimos con los ojos encendidos. */
const LOOK = { w: 200, h: 216, frames: 11 };

export const preloadEnding = () => { load(['mirada.png']); prefetch('guia-quien', 'guia-ahi', 'guia-veo'); };

export function ending({ stage, later, audio, close, current }) {
  preloadEnding();
  const text = el('span', ''), cursor = el('i', 'fin-cursor'), voice = el('p', 'fin-voice'), tv = el('div', 'fin-tv');
  const screen = new PixelScreen(tv, 'fin-canvas fin-watch'), { c } = screen;
  tv.append(panel('fin-text', text, cursor), voice); stage.append(tv);
  voice.setAttribute('role', 'status');

  let written = '', show = 0, shown = 0, turn = 0, goal = 0, near = 0, closer = false, hum = null;
  const pause = s => new Promise(r => later(r, s * 1000));
  /** Escribe letra por letra. Cada salto de línea respira. */
  async function type(words, speed = 0.075) {
    for (const ch of words) { written += ch; text.textContent = written; if (ch.trim()) audio.key(); await pause(ch === '\n' ? 1 : speed); }
  }
  async function say(words, clip, hold) {
    voice.textContent = words; voice.classList.remove('on'); void voice.offsetWidth; voice.classList.add('on');
    const length = await audio.say(clip, { valid: current, arena: 0.8 });
    await pause(Math.max(hold, length + 1.2));
    voice.textContent = '';
  }

  const stop = loop((dt, t) => {
    screen.fit();
    const { w, h } = screen, img = sprite('mirada.png'), still = calm.matches;
    c.fillStyle = '#030404'; c.fillRect(0, 0, w, h);
    shown += clamp(show - shown, -dt * 1.5, dt * 0.26);
    turn += clamp(goal - turn, 0, still ? 1 : dt * 0.145);                  // unos siete segundos en girar
    near += clamp(Number(closer) - near, 0, dt * 0.11);
    if (!shown || !img.naturalWidth) return;
    const frame = Math.round(ease(clamp(turn)) * (LOOK.frames - 1)), fit = Math.min(1.18, w / 205), scale = fit * (still ? 1 : mix(1, 1.42, ease(near)));
    const breath = still ? 0 : Math.sin(t * 0.9) * 1.2, dw = Math.round(LOOK.w * scale), dh = Math.round(LOOK.h * scale);
    // Los ojos quedan fijos en la pantalla mientras el rostro se acerca.
    const eyes = h * (w > h ? 0.42 : 0.36), top = Math.round(eyes - dh * 0.34 + breath), base = Math.min(h * 0.84, top + dh - 1);
    c.globalAlpha = Math.round(ease(shown) * 12) / 12;
    c.drawImage(img, frame * LOOK.w, 0, LOOK.w, LOOK.h, Math.round(w / 2 - dw / 2), top, dw, dh);
    c.globalAlpha = 1;
    const g = c.createLinearGradient(0, base - h * 0.3, 0, base);
    g.addColorStop(0, 'rgba(3,4,4,0)'); g.addColorStop(1, '#030404');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, 30);

  (async () => {
    await pause(3.6);
    await type(thanks);
    await pause(2.6);
    show = 1; hum = audio.drone({ hz: 41, gain: 0.07, air: 0.03, airHz: 260, type: 'sine' });   // alguien más está en la oscuridad
    await pause(3.6);
    await type(cutShort, 0.1);
    cursor.classList.add('held');                                           // el narrador deja de escribir
    await pause(1.6);
    await say('¿Quién está escribiendo eso?', 'guia-quien', 3.4);
    goal = 1; audio.servo(0.02);
    await pause(calm.matches ? 2.5 : 7.6);
    audio.heart(0.5);
    await say('Ahí estás.', 'guia-ahi', 3);
    closer = true; hum?.pitch(0.8, 2);
    await pause(2.4);
    audio.heart(0.8);
    await say('Ahora te veo.', 'guia-veo', 4.2);
    audio.static(0.35, 0.2); hum?.stop(0.04);
    show = shown = 0;
    tv.classList.add('cut'); await pause(1.8);
    cursor.classList.remove('held');
    await type(rest, 0.07);
    await pause(5.4);
    tv.classList.add('off'); audio.crtOff();
    await pause(1.8);
    const back = btn('Volver a la planta', close, 'fin-back');
    stage.append(panel('fin-end', el('h1', '', 'FIN'), back));
    back.focus({ preventScroll: true });
  })();
  return () => { stop(); audio.hush(); };
}
