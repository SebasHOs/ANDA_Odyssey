/* Partitura de la intro: convierte la linea de tiempo en eventos de audio. */

import { hash, midi } from './cineUtils.js';
import { OBJ_TIMES, CORE_T, LINES, TYPE } from './timeline.js';

/* partitura + efectos: lista de eventos { at, fn } */
export function buildScore(A) {
  const ev = [];
  const E = (at, fn) => ev.push({ at, fn });
  let k;

  /* ---------- 0–10 s : misterio ---------- */
  E(0.0, t => A.tone(t, 10.4, midi(33), { type: 'sine', vol: 0.10, a: 2, r: 2 }));
  E(0.5, t => A.pad(t, 9.8, [45, 52, 59, 60], 0.05, 420, 900, 2.5));
  [[2.0, 76], [3.0, 71], [4.5, 72], [6.0, 69], [7.0, 76], [8.5, 79], [9.25, 83]].forEach(([at, m]) =>
    E(at, t => A.tone(t, 1.1, midi(m), { type: 'sine', vol: 0.07, r: 1.0, bus: A.echo })));
  // ambiente de oficina: aire, zumbido, reloj y teclado
  E(0.0, t => A.noise(t, 20, { type: 'lowpass', f: 380, vol: 0.022, a: 1.5, r: 3 }));
  E(0.0, t => A.tone(t, 19, 60, { type: 'sine', vol: 0.016, a: 1, r: 2, bus: A.sfx }));
  for (k = 0; k < 10; k++) E(0.25 + k, (t => A.tone(t, 0.035, k % 2 ? 1500 : 1900, { type: 'square', vol: 0.03, r: 0.03, bus: A.sfx })));
  for (let i = 0, at = 0.55; at < 10.1; i++) {
    const burst = 3 + Math.floor(hash(i * 3.1) * 6);
    for (let j = 0; j < burst && at < 10.1; j++) {
      const tt = at;
      E(tt, t => { A.noise(t, 0.022, { type: 'highpass', f: 2600 + hash(tt) * 2500, vol: 0.05, r: 0.02 }); A.tone(t, 0.02, 320 + hash(tt * 7) * 200, { type: 'triangle', vol: 0.02, r: 0.015, bus: A.sfx }); });
      at += 0.09 + hash(i * 17 + j) * 0.09;
    }
    at += 0.18 + hash(i * 5.3) * 0.5;
  }
  [4.6, 5.9, 7.1, 8.2, 9.0].forEach(at => E(at, t => {
    A.tone(t, 0.11, 880, { type: 'sine', vol: 0.09, bus: A.sfx });
    A.tone(t + 0.1, 0.2, 1320, { type: 'sine', vol: 0.09, r: 0.16, bus: A.sfx });
  }));

  /* ---------- 10–20 s : tension ---------- */
  const glitchHit = (at, n, v) => { for (let i = 0; i < n; i++) { const tt = at + i * 0.045; E(tt, t => { A.tone(t, 0.04, 90 + hash(tt * 31) * 2600, { type: 'square', vol: v * 0.6, r: 0.01, bus: A.sfx }); A.noise(t, 0.04, { type: 'bandpass', f: 500 + hash(tt * 13) * 5000, q: 4, vol: v }); }); } };
  glitchHit(10.0, 14, 0.14);
  E(10.0, t => A.tone(t, 0.9, 70, { type: 'sawtooth', to: 38, vol: 0.2, lp: 500, r: 0.6, bus: A.sfx }));
  E(10.0, t => A.pad(t, 10.2, [45, 51, 52, 58], 0.13, 520, 2000, 1.0));
  E(10.0, t => A.noise(t, 10, { type: 'bandpass', f: 1800, fTo: 3200, q: 6, vol: 0.02, vTo: 0.05, a: 0.5, r: 0.5 }));
  for (k = 0; k < 40; k++) { const at = 10 + k * 0.25, kk = k; E(at, t => A.tone(t, 0.2, midi(kk % 2 ? 45 : 33), { type: 'sawtooth', vol: 0.22, lp: 460 + kk * 34, r: 0.1 })); }
  for (k = 0; k < 6; k++) { const at = 12 + k * 0.66, kk = k; E(at, t => A.tone(t, 0.5, midi(kk % 2 ? 76 : 75), { type: 'triangle', vol: 0.07, r: 0.4, bus: A.echo })); }
  for (k = 0; k < 24; k++) { const at = 14 + k * 0.25, kk = k; E(at, t => A.hat(t, 0.015 + kk * 0.0022)); }
  for (k = 0; k < 8; k++) E(16 + k * 0.5, t => { A.kick(t, 0.42); A.tone(t, 0.32, 110, { type: 'sine', to: 52, vol: 0.22, r: 0.26, bus: A.sfx }); });
  for (k = 0; k < 16; k++) { const at = 19 + k * 0.0625, kk = k; E(at, t => A.snare(t, 0.04 + kk * 0.009)); }
  E(17.0, t => A.noise(t, 3.0, { type: 'bandpass', f: 300, fTo: 6000, q: 2, vol: 0.01, vTo: 0.11, a: 0.2, r: 0.05 }));
  E(18.0, t => A.tone(t, 2.0, 110, { type: 'sawtooth', to: 880, vol: 0.045, lp: 3000, a: 0.5, r: 0.05 }));
  // mensajes del sistema: tecleo digital
  [[11.4, 18], [12.9, 22], [14.2, 23]].forEach(([at, n]) => {
    glitchHit(at - 0.12, 4, 0.08);
    for (let i = 0; i < n; i++) { const tt = at + i * 0.035; E(tt, t => A.tone(t, 0.018, 1250 + (i % 3) * 180, { type: 'square', vol: 0.035, r: 0.01, bus: A.sfx })); }
  });

  /* ---------- 20–31 s : climax ---------- */
  const roots = [33, 29, 36, 31, 33, 28];
  const arps = [[69, 72, 76, 81], [65, 69, 72, 77], [72, 76, 79, 84], [67, 71, 74, 79], [69, 72, 76, 81], [64, 68, 71, 76]];
  for (let b = 0; b < 44; b++) {                          // negras
    const at = 20 + b * 0.5;
    if (at >= 31) break;
    E(at, t => A.kick(t, 0.55));
    E(at + 0.25, t => A.snare(t, b % 2 ? 0.18 : 0.12));
    E(at, t => A.hat(t, 0.05)); E(at + 0.125, t => A.hat(t, 0.03)); E(at + 0.25, t => A.hat(t, 0.05, b % 4 === 3)); E(at + 0.375, t => A.hat(t, 0.03));
  }
  for (let s16 = 0; s16 < 88; s16++) {                    // semicorcheas
    const at = 20 + s16 * 0.125; if (at >= 31) break;
    const bar = Math.min(5, Math.floor((at - 20) / 2));
    E(at, t => A.tone(t, 0.11, midi(roots[bar] + (s16 % 4 === 2 ? 12 : 0)), { type: 'sawtooth', vol: 0.10, lp: 700 + (at - 20) * 90, r: 0.04 }));
    const m = arps[bar][(s16 * 3) % 4] + (s16 % 8 > 5 ? 12 : 0);
    E(at, t => A.tone(t, 0.1, midi(m), { type: 'square', vol: 0.038, lp: 2600, r: 0.05, bus: A.echo }));
  }
  for (let bar = 0; bar < 6; bar++) {
    const at = 20 + bar * 2; if (at >= 31) break;
    E(at, t => A.pad(t, bar === 5 ? 1.0 : 1.9, [arps[bar][0] - 12, arps[bar][1] - 12, arps[bar][2] - 12], 0.06, 2200, 900, 0.02));
  }
  E(20.0, t => { A.noise(t, 11, { type: 'bandpass', f: 220, fTo: 3600, q: 1.5, vol: 0.02, vTo: 0.13, a: 0.4, r: 0.05 }); A.tone(t, 11, 55, { type: 'sine', to: 210, vol: 0.08, a: 1, r: 0.05, bus: A.sfx }); });
  E(29.0, t => { A.noise(t, 2.0, { type: 'highpass', f: 800, fTo: 9000, vol: 0.01, vTo: 0.14, a: 0.2, r: 0.03 }); A.tone(t, 2.0, 220, { type: 'sawtooth', to: 1760, vol: 0.05, lp: 5000, a: 0.6, r: 0.03 }); });
  for (k = 0; k < 16; k++) { const at = 30 + k * 0.0625, kk = k; E(at, t => A.snare(t, 0.06 + kk * 0.01)); }
  // desintegracion de objetos
  OBJ_TIMES.forEach(([at, dur]) => E(at + dur * 0.6, t => {
    A.tone(t, 0.22, 1700, { type: 'square', to: 300, vol: 0.05, r: 0.12, bus: A.sfx });
    A.noise(t, 0.3, { type: 'highpass', f: 3000, fTo: 9000, vol: 0.06, r: 0.25 });
    for (let i = 0; i < 5; i++) A.tone(t + i * 0.035, 0.03, 2400 - i * 300, { type: 'sine', vol: 0.04, r: 0.02, bus: A.sfx });
  }));
  E(23.4, t => A.noise(t, 0.35, { type: 'bandpass', f: 500, fTo: 220, q: 3, vol: 0.09, r: 0.2 }));   // silla
  // IMPACTO de absorcion
  E(31.0, t => {
    A.boom(t, 0.7);
    A.pad(t, 2.4, [33, 45, 52], 0.07, 2600, 200, 0.01);
    A.noise(t, 2.0, { type: 'bandpass', f: 5000, fTo: 180, q: 1.2, vol: 0.16, r: 1.6 });
  });
  E(32.1, t => { A.noise(t, 0.9, { type: 'bandpass', f: 300, fTo: 4500, q: 2, vol: 0.01, vTo: 0.12, a: 0.3, r: 0.02 }); A.tone(t, 0.9, 220, { type: 'sine', to: 523, vol: 0.06, a: 0.5, r: 0.03 }); });

  /* ---------- 33–45 s : descubrimiento ---------- */
  const ch4 = [[53, 57, 60, 65], [55, 59, 62, 67], [57, 60, 64, 69], [60, 64, 67, 72], [53, 57, 60, 65], [55, 59, 62, 67]];
  const bs4 = [41, 43, 45, 48, 41, 43];
  for (let bar = 0; bar < 6; bar++) {
    const at = 33 + bar * 2;
    E(at, t => A.pad(t, 2.0, ch4[bar], 0.05, 1500 + bar * 150, 1100, 0.08));
    for (let e8 = 0; e8 < 8; e8++) {
      const tt = at + e8 * 0.25;
      E(tt, t => A.tone(t, 0.2, midi(bs4[bar] - 12 + (e8 % 4 === 3 ? 12 : 0)), { type: 'sawtooth', vol: 0.09, lp: 600, r: 0.08 }));
      E(tt, t => A.hat(t, bar > 1 ? 0.04 : 0.02));
      E(tt, t => A.tone(t, 0.12, midi(ch4[bar][(e8 * 3) % 4] + 12), { type: 'sine', vol: 0.03, r: 0.1, bus: A.echo }));
      E(tt + 0.125, t => A.tone(t, 0.1, midi(ch4[bar][(e8 * 3 + 2) % 4] + 24), { type: 'sine', vol: 0.016, r: 0.08, bus: A.echo }));
    }
    E(at, t => A.kick(t, 0.5)); E(at + 1, t => A.kick(t, 0.45));
    if (bar >= 2) { E(at + 0.5, t => A.snare(t, 0.13)); E(at + 1.5, t => A.snare(t, 0.15)); }
  }
  [[33.0, 72, .5], [33.5, 74, .5], [34.0, 76, 1], [35.0, 74, .5], [35.5, 76, .5], [36.0, 79, 1], [37.0, 76, .5], [37.5, 79, .5],
   [38.0, 81, 1.5], [39.5, 79, .5], [40.0, 76, 1], [41.0, 79, .5], [41.5, 81, .5], [42.0, 84, 1.5], [43.5, 83, .5], [44.0, 79, .5], [44.5, 83, .5]]
    .forEach(([at, m, d]) => E(at, t => { A.tone(t, d * 0.95, midi(m), { type: 'square', vol: 0.06, lp: 3200, vib: 4, r: 0.1, bus: A.echo }); A.tone(t, d * 0.95, midi(m - 12), { type: 'triangle', vol: 0.04, r: 0.1 }); }));
  // caida por el tunel
  E(33.0, t => { A.noise(t, 5.6, { type: 'bandpass', f: 700, fTo: 420, q: 1.2, vol: 0.06, a: 0.3, r: 0.5 }); A.tone(t, 5.5, 660, { type: 'sine', to: 196, vol: 0.03, a: 0.5, r: 0.5, bus: A.sfx }); });
  for (k = 0; k < 7; k++) E(33.4 + k * 0.75, t => A.noise(t, 0.3, { type: 'bandpass', f: 3400, fTo: 500, q: 2.5, vol: 0.08, r: 0.2 }));
  E(38.45, t => { A.noise(t, 1.2, { type: 'highpass', f: 2500, vol: 0.16, r: 1.1 }); A.pad(t, 1.6, [72, 76, 79, 84], 0.06, 4000, 1500, 0.01); A.boom(t, 0.3); });
  // activacion de los cinco nucleos
  CORE_T.forEach((at, i) => {
    E(at, t => A.noise(t, 0.6, { type: 'bandpass', f: 800, fTo: 5000, q: 3, vol: 0.02, vTo: 0.07, r: 0.03 }));
    E(at + 0.6, t => {
      const m = [72, 74, 76, 79, 81][i];
      A.tone(t, 0.14, midi(m), { type: 'square', vol: 0.08, r: 0.05, bus: A.sfx });
      A.tone(t + 0.1, 0.55, midi(m + 12), { type: 'triangle', vol: 0.11, r: 0.45, bus: A.echo });
      A.tone(t, 0.5, 130, { type: 'sine', to: 60, vol: 0.25, r: 0.4, bus: A.sfx });
      A.noise(t, 0.4, { type: 'highpass', f: 6000, vol: 0.05, r: 0.35 });
    });
  });
  for (k = 0; k < 4; k++) E(43.3 + k * 0.3, t => A.tone(t, 0.14, 420, { type: 'square', to: 1700, vol: 0.05, r: 0.05, bus: A.sfx }));
  E(44.5, t => { for (const m of [72, 76, 79, 84, 88]) A.tone(t, 0.5, midi(m), { type: 'triangle', vol: 0.05, r: 0.4, bus: A.echo }); A.kick(t, 0.5); });

  /* ---------- 45–54 s : heroico ---------- */
  E(44.7, t => A.noise(t, 1.3, { type: 'bandpass', f: 2600, fTo: 240, q: 1.4, vol: 0.02, vTo: 0.14, a: 0.3, r: 0.04 }));
  E(46.0, t => { A.boom(t, 0.75); A.tone(t, 0.5, 60, { type: 'triangle', to: 30, vol: 0.3, r: 0.4, bus: A.sfx }); });
  const ch5 = [[48, 55, 60, 64, 67], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]];
  for (let bar = 0; bar < 4; bar++) {
    const at = 45 + bar * 2;
    E(at, t => A.pad(t, 2.0, ch5[bar], 0.075, 1800 + bar * 350, 1400, 0.05));
    for (let e8 = 0; e8 < 8; e8++) {
      const tt = at + e8 * 0.25;
      if (tt < 46) continue;
      E(tt, t => A.tone(t, 0.2, midi(ch5[bar][0] - 12 + (e8 % 2 ? 12 : 0)), { type: 'sawtooth', vol: 0.1, lp: 800, r: 0.08 }));
      E(tt, t => A.hat(t, 0.045, e8 === 7));
      if (e8 % 2 === 0) E(tt, t => A.kick(t, 0.5));
      if (e8 % 4 === 2) E(tt, t => A.snare(t, 0.17));
    }
  }
  [[46, 79, .5], [46.5, 84, .5], [47, 83, .5], [47.5, 79, .5], [48, 81, 1], [49, 84, .5], [49.5, 88, 1], [50.5, 86, .5],
   [51, 84, .5], [51.5, 81, .5], [52, 84, 1], [53, 86, .5], [53.5, 88, .5]]
    .forEach(([at, m, d]) => E(at, t => { A.tone(t, d * 0.95, midi(m), { type: 'square', vol: 0.065, lp: 3600, vib: 5, r: 0.1, bus: A.echo }); A.tone(t, d * 0.95, midi(m - 12), { type: 'sawtooth', vol: 0.035, lp: 2400, r: 0.1 }); }));
  E(53.0, t => A.pad(t, 1.0, [43, 50, 55, 60, 62], 0.07, 1500, 3500, 0.05));
  for (k = 0; k < 16; k++) { const at = 53 + k * 0.0625, kk = k; E(at, t => A.snare(t, 0.05 + kk * 0.009)); }
  // construccion por bloques
  for (k = 0; k < 74; k++) { const at = 47.4 + k * 0.07, kk = k; E(at, t => A.tone(t, 0.03, midi([84, 86, 88, 91, 93][Math.floor(hash(kk * 9.7) * 5)]), { type: 'square', vol: 0.016 + hash(kk) * 0.014, r: 0.02, bus: A.sfx })); }
  E(52.4, t => A.noise(t, 0.8, { type: 'highpass', f: 3000, fTo: 9000, vol: 0.05, r: 0.5 }));

  /* ---------- 54–60 s : logo y resolucion ---------- */
  E(54.1, t => { A.noise(t, 0.9, { type: 'highpass', f: 1200, fTo: 8000, vol: 0.01, vTo: 0.13, a: 0.3, r: 0.02 }); A.tone(t, 0.9, 130, { type: 'sawtooth', to: 520, vol: 0.05, lp: 2500, a: 0.4, r: 0.02 }); });
  E(55.0, t => {
    A.boom(t, 0.8);
    A.pad(t, 3.6, [36, 48, 55, 60, 64, 67, 72], 0.11, 3400, 700, 0.01);
    A.tone(t, 1.6, midi(84), { type: 'triangle', vol: 0.09, r: 1.4, bus: A.echo });
  });
  [84, 88, 91, 96, 91, 88, 91, 96, 100].forEach((m, i) => E(55.25 + i * 0.25, t => A.tone(t, 0.3, midi(m), { type: 'sine', vol: 0.05, r: 0.25, bus: A.echo })));
  for (k = 0; k < 28; k++) { const at = 55.5 + k * 0.042; E(at, t => A.tone(t, 0.015, 1500, { type: 'square', vol: 0.022, r: 0.01, bus: A.sfx })); }
  E(57.6, t => { A.noise(t, 1.3, { type: 'bandpass', f: 7000, fTo: 500, q: 1.5, vol: 0.08, r: 1.0 }); A.pad(t, 2.6, [48, 55, 60, 64], 0.05, 1400, 500, 0.3); });
  E(58.8, t => { A.tone(t, 0.12, midi(84), { type: 'sine', vol: 0.07, bus: A.echo }); A.tone(t + 0.12, 0.8, midi(91), { type: 'sine', vol: 0.07, r: 0.7, bus: A.echo }); });
  /* ---------- texto de ANDA: aviso de transmision y tecleo ---------- */
  LINES.forEach(([at, d, line]) => {
    E(at, t => { A.tone(t, 0.07, 1320, { type: 'sine', vol: 0.05, r: 0.05, bus: A.sfx }); A.tone(t + 0.07, 0.14, 1980, { type: 'sine', vol: 0.05, r: 0.11, bus: A.sfx }); });
    for (let i = 2; i < line.length; i += 2) {
      if (line[i] === ' ') continue;
      const tt = at + i * TYPE, f = 1500 + (i % 5) * 110;
      E(tt, t => A.tone(t, 0.014, f, { type: 'square', vol: 0.018, r: 0.008, bus: A.sfx }));
    }
  });
  return ev;
}
