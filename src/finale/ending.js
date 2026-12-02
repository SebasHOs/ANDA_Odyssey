/* FIN: corte a negro, un cursor, el agradecimiento y la pantalla que se apaga como una TV. */
import { btn, el, panel } from './view.js';

const thanks = ['Gracias por jugar ANDA AI ODYSSEY.', 'Gracias por ser parte de la AI Week 2026.', '', 'Los servidores cerrarán próximamente.', 'Nunca dejes de aprender.'];

export function ending({ stage, later, audio, close }) {
  const text = el('span', ''), cursor = el('i', 'fin-cursor'), tv = panel('fin-tv', panel('fin-text', text, cursor));
  stage.append(tv);
  const whole = thanks.join('\n');
  let at = 3400;
  for (let i = 1; i <= whole.length; i++) {
    at += whole[i - 1] === '\n' ? 620 : 46;
    later(() => { text.textContent = whole.slice(0, i); if (whole[i - 1] !== ' ') audio.key(); }, at);
  }
  later(() => { tv.classList.add('off'); audio.crtOff(); }, at + 5200);
  later(() => {
    const back = btn('Volver a la planta', close, 'fin-back');
    stage.append(panel('fin-end', el('h1', '', 'FIN'), back));
    back.focus({ preventScroll: true });
  }, at + 7000);
}
