/* Aviso de emergencia al final del test: celdas hexagonales que se encienden desde el centro, franjas de peligro
   y el veredicto. El brillo late menos de una vez por segundo, sin destellos. */
import { calm, clamp, loop, mix, PixelScreen } from './screen.js';
import { el, panel } from './view.js';

const R = 38, COL = R * 1.5, ROW = R * Math.sqrt(3), STRIPE = 24;

function hex(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 6; i++) c.lineTo(Math.round(x + r * Math.cos(i * Math.PI / 3)), Math.round(y + r * Math.sin(i * Math.PI / 3)));
  c.closePath();
}

/** Monta el aviso y devuelve la función que lo retira. */
export function emergency(host) {
  const s = new PixelScreen(host, 'fin-canvas ex-alert'), { c } = s;
  const word = panel('ex-verdict', el('small', '', 'EMERGENCY'), el('b', '', 'SUJETO ORGÁNICO'), el('b', '', 'DETECTADO'), el('small', '', 'PATRÓN HUMANO · CÓDIGO ROJO'));
  word.setAttribute('role', 'alert');
  host.append(word);
  const stop = loop((dt, t) => {
    s.fit();
    const { w, h } = s, still = calm.matches, mx = w / 2, my = h / 2, reach = still ? 1e4 : t * Math.hypot(w, h) * 0.85;
    c.fillStyle = '#080203'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '16px VT323, monospace';
    const cols = Math.ceil(mx / COL) + 1, rows = Math.ceil(my / ROW) + 1;
    for (let q = -cols; q <= cols; q++) for (let r = -rows; r <= rows; r++) {
      const x = mx + q * COL, y = my + (r + (q & 1) / 2) * ROW, far = Math.hypot(x - mx, y - my);
      if (far > reach) continue;
      const on = clamp((reach - far) / 60), wave = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * 4.2 - far * 0.022);
      hex(c, x, y, R - 2);
      c.fillStyle = `rgb(${mix(70, 214, wave * on) | 0},${mix(4, 22, wave * on) | 0},${mix(10, 26, wave * on) | 0})`; c.fill();
      c.lineWidth = 1; c.strokeStyle = wave > 0.5 ? '#ff7a4a' : '#8c1a1c'; c.stroke();
      c.fillStyle = wave > 0.5 ? '#1a0003' : '#e0392f';
      c.fillText('EMERGENCY', Math.round(x), Math.round(y));
      c.fillRect(Math.round(x) - 22, Math.round(y) - 11, 44, 1); c.fillRect(Math.round(x) - 22, Math.round(y) + 9, 44, 1);
    }
    // Franjas de peligro que corren en sentidos opuestos.
    for (const [y, dir] of [[0, 1], [h - STRIPE, -1]]) {
      c.fillStyle = '#0a0304'; c.fillRect(0, y, w, STRIPE);
      c.fillStyle = '#e8721c';
      const shift = still ? 0 : (t * 26 * dir % 28 + 28) % 28;
      for (let x = -56 + shift; x < w + 28; x += 28) { c.beginPath(); c.moveTo(x, y + STRIPE - 3); c.lineTo(x + 14, y + STRIPE - 3); c.lineTo(x + 14 + STRIPE - 6, y + 3); c.lineTo(x + STRIPE - 6, y + 3); c.fill(); }
    }
  }, 30);
  return () => { stop(); s.canvas.remove(); word.remove(); };
}
