/* ============================================================================
   CINEMATICA · AMPLIACION AI WEEK 2026 (180 s)
   La cinemática original de 60 s no se toca: se reproduce dentro de esta línea de
   tiempo global con legacyAt() y logoT(). Todo lo nuevo sigue la misma regla que
   ella: cada fotograma es función pura del segundo T, así que saltar a cualquier
   instante da siempre la misma imagen.

     0:00–0:35  Acto I    del espacio a HARMAN AME B3            (nuevo)
     0:35–1:20  Acto II   oficina, absorción, túnel y universo   (la original, 0–45 s)
     1:20–1:58  Acto III  aparición del equipo                   (nuevo)
     1:58–2:33  Acto IV   un mundo por descubrir                 (nuevo)
     2:33–3:00  Acto V    llegada y gran revelación              (la original, 45–60 s)

   `EXTENSION` se vuelca sobre Cinematic.prototype: ahí viven el nuevo `draw`, que
   reparte cada acto, y los decorados que sólo usan los actos nuevos.

   Las voces son opcionales: si no hay archivos en public/assets/vo/ la narración se
   queda como texto en pantalla, que es como se juega hoy.
   ========================================================================== */

import { ANIMS, GROUND, byId } from '../../characters/index.js';
import { makeCanvas } from '../../graphics/canvas.js';
import { F57, textW } from '../../graphics/pixelFont.js';
import { clamp, lerp } from '../../utils/math.js';
import { ease, easeIn, easeOut, hash, midi, prog, px, text, TAU } from './cineUtils.js';
import { shards } from './officeSet.js';
import { buildScore } from './score.js';
import { CAPS, CORE_COL, DUR, LINES, TYPE } from './timeline.js';


/* glifos extra (acentos y simbolos) para la tipografia pixel compartida */
Object.assign(F57, {
  'É': [2, 4, 31, 16, 30, 16, 31], 'Á': [2, 4, 14, 17, 31, 17, 17], 'Í': [2, 4, 0, 14, 4, 4, 14],
  'Ó': [2, 4, 14, 17, 17, 17, 14], 'Ú': [2, 4, 0, 17, 17, 17, 14], 'Ñ': [14, 0, 17, 25, 21, 19, 17],
  '°': [12, 18, 12, 0, 0, 0, 0], ',': [0, 0, 0, 0, 12, 4, 8], '?': [14, 17, 1, 2, 4, 0, 4],
  '¿': [4, 0, 4, 8, 16, 17, 14], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8],
  '#': [10, 10, 31, 10, 31, 10, 10], '%': [24, 25, 2, 4, 8, 19, 3], '*': [0, 4, 21, 14, 21, 4, 0],
  '[': [14, 8, 8, 8, 8, 8, 14], ']': [14, 2, 2, 2, 2, 2, 14], "'": [4, 4, 8, 0, 0, 0, 0],
  '·': [0, 0, 0, 4, 0, 0, 0], '|': [4, 4, 4, 4, 4, 4, 4], '▶': [16, 24, 28, 30, 28, 24, 16],
  '★': [4, 4, 31, 14, 14, 27, 17], '✓': [0, 1, 2, 2, 20, 8, 0]
});

/* --------------------------------------------------- linea de tiempo global */
const T_LEG1 = 35, T_TEAM = 80, T_WORLD = 118, T_LEG2 = 153;
const T_PAUSE = 162, T_LOGO = 164.5, T_HOLD = 168, T_OUT = 176.4;
const OFF1 = T_LEG1, OFF2 = T_LEG2 - 45, OUT_K = 3.6 / 2.5;
export const HUD_BACK = T_OUT + (58.4 - 57.5) * OUT_K;              // la interfaz del juego vuelve (~177.7 s)
/* instante global de un momento de la cinematica original */
export function legacyAt(a) {
  if (a < 45) return a + OFF1;                                 // oficina > tunel > universo digital
  if (a < 54) return a + OFF2;                                 // llegada a la planta
  if (a < 57.5) return a - 54 + T_LOGO;                        // logo
  return T_OUT + (a - 57.5) * OUT_K;                           // salida del logo
}
/* tiempo del logo original durante el acto V (se sostiene para la revelacion) */
export function logoT(T) {
  if (T < T_LOGO) return 53.99;
  if (T < T_HOLD) return 54 + (T - T_LOGO);
  if (T < T_OUT) return 57.5;
  return Math.min(60, 57.5 + (T - T_OUT) / OUT_K);
}

/* acto III: tiempos del equipo */
const CREW_T = [84, 91, 98], CREW_REV = 3.0, CREW_SAY = 3.45;
const HERO_T = 105, ALL_T = 110;

/* --------------------------------------------------------- narracion */
// [inicio, fin, texto, archivo de voz]  — narrador (rotulos grandes)
const NEW_CAPS = [
  [5.2, 9.4, 'Un planeta conectado por ideas.', 'vo_01_narrador_planeta.mp3'],
  [10.4, 14.6, 'Cada una espera su momento para cambiarlo todo.', 'vo_02_narrador_ideas.mp3'],
  [21.2, 24.6, 'En el corazón de México...', 'vo_03_narrador_mexico.mp3'],
  [25.6, 29.4, '...algo está a punto de despertar.', 'vo_04_narrador_despertar.mp3'],
  [172.4, 176.2, 'La odisea comienza ahora.', 'vo_26_narrador_odisea.mp3']
];
const LEG_CAP_VO = ['vo_05_narrador_desafios.mp3', 'vo_06_narrador_otra_manera.mp3'];
const LEG_SUB_VO = ['vo_07_anda_sistema.mp3', 'vo_08_anda_transferencia.mp3', 'vo_09_anda_bienvenida.mp3',
                    'vo_10_anda_nucleos.mp3', 'vo_11_anda_mision.mp3', 'vo_24_anda_herramienta.mp3', 'vo_25_anda_tu.mp3'];
// [inicio, duracion, texto, voz]  — ANDA (panel de transmision)
const NEW_SUBS = [
  [82.0, 3.4, 'Nadie recorre esta odisea en solitario.', 'vo_12_anda_equipo.mp3'],
  [106.4, 3.2, 'Operador confirmado. Tu equipo está completo.', 'vo_19_anda_operador.mp3'],
  [111.6, 4.4, 'Soporte, orientación y herramientas: estaremos contigo en cada desafío.', 'vo_20_anda_soporte.mp3'],
  [125.3, 3.0, 'Sistemas en línea. Nuevas rutas disponibles.', 'vo_21_anda_sistemas.mp3'],
  [141.4, 3.4, 'Explora, aprende y conecta. Cada zona guarda algo nuevo.', 'vo_22_anda_explora.mp3'],
  [148.0, 2.8, 'Algunos archivos... siguen clasificados.', 'vo_23_anda_clasificados.mp3']
];
/* el equipo: cada personaje tiene su propia entrada y su propia frase */
const CREW = {
  iris:   { fx: 'leaves', anim: 'special',   line: 'Cuando el camino no sea claro, búscame. Siempre hay un patrón.' },
  nova:   { fx: 'solar',  anim: 'celebrate', line: 'Si un desafío se resiste, no retrocedas. Estaré a tu lado.' },
  atlas:  { fx: 'blocks', anim: 'wave',      line: 'Las herramientas están listas. Tu criterio decide cómo usarlas.' },
  dante:  { fx: 'run',    anim: 'wave',      line: 'Conozco cada rincón. Te diré dónde buscar; descubrir es tu parte.' },
  lyra:   { fx: 'link',   anim: 'wave',      line: 'Te conectaré con la información correcta, justo cuando la necesites.' },
  magnus: { fx: 'beam',   anim: 'special',   line: 'Toda gran travesía necesita tripulación. Desde hoy, eres parte de la nuestra.' }
};
const CREW_FX = ['leaves', 'solar', 'blocks', 'run', 'link', 'beam'];
const crewOf = (id, i) => CREW[id] || { fx: CREW_FX[i % CREW_FX.length], anim: 'wave', line: 'Estaré contigo en cada paso de esta odisea.' };

/* ============================================================ VOCES
   Archivos opcionales en audio/vo/. Se sondea el primero: si no existe no
   se pide ninguno mas (sin errores en cadena). Si existen, se precargan
   todos durante el registro del jugador. */
/* Ruta absoluta, como el resto de los recursos del proyecto: public/assets/vo/.
   Hoy no hay ningun archivo ahi, asi que la narracion se queda en pantalla. */
const VO_DIR = '/assets/vo/';
const VO_PROBE = 'vo_01_narrador_planeta.mp3';
export class VoicePlayer {
  constructor() { this.ok = false; this.cache = {}; this.muted = false; this.done = {}; this.last = -1; }
  probe() {
    try {
      const a = new Audio(); a.preload = 'auto';
      a.addEventListener('canplaythrough', () => { this.ok = true; }, { once: true });
      a.addEventListener('error', () => { this.ok = false; }, { once: true });
      a.src = VO_DIR + VO_PROBE; this.cache[VO_PROBE] = a;
    } catch (e) { this.ok = false; }
  }
  get(f) {
    let a = this.cache[f];
    if (!a) { a = new Audio(); a.preload = 'auto'; a.addEventListener('error', () => { a._bad = true; }); a.src = VO_DIR + f; this.cache[f] = a; }
    return a;
  }
  preload(files) { if (this.ok) files.forEach(f => this.get(f)); }
  reset() { this.done = {}; this.last = -1; }
  tick(T, cues) {
    if (!this.ok) return;
    if (T < this.last - 0.5) this.done = {};                 // el reloj retrocedio
    this.last = T;
    for (const c of cues) {
      if (this.done[c.f] || T < c.at || T > c.at + 0.6) continue;
      this.done[c.f] = true;
      const a = this.get(c.f);
      if (a._bad) continue;
      try { a.currentTime = Math.max(0, T - c.at); a.volume = this.muted ? 0 : 1; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ }
    }
  }
  speaking() { for (const k in this.cache) { const a = this.cache[k]; if (!a.paused && !a.ended && a.currentTime > 0) return true; } return false; }
  setMuted(m) { this.muted = m; for (const k in this.cache) this.cache[k].volume = m ? 0 : 1; }
  stopAll() { for (const k in this.cache) { try { this.cache[k].pause(); } catch (e) { /* */ } } }
}

/* ======================================================================
   GEOGRAFIA PIXEL (lon, lat) — contornos simplificados a mano
   ====================================================================== */
const MXN = [-117.1, 32.5, -115.0, 32.7, -114.7, 32.7, -111.1, 31.3, -108.2, 31.3, -108.2, 31.8, -106.5, 31.8, -105.0, 30.6,
  -104.5, 29.6, -103.3, 29.0, -102.4, 29.8, -101.4, 29.8, -100.3, 28.3, -99.5, 27.5, -98.2, 26.1, -97.2, 25.9];
const rev = a => { const o = []; for (let i = a.length - 2; i >= 0; i -= 2) o.push(a[i], a[i + 1]); return o; };
const GEO = {
  mx: MXN.concat([-97.4, 24.0, -97.7, 22.0, -97.2, 20.6, -96.1, 19.2, -94.5, 18.2, -92.6, 18.6, -91.4, 18.8, -90.6, 19.8, -90.4, 21.0,
    -89.6, 21.3, -87.5, 21.5, -86.8, 21.2, -87.4, 20.2, -87.6, 19.0, -88.3, 18.5, -89.15, 17.8, -90.98, 17.82, -91.0, 17.25,
    -91.44, 17.25, -90.44, 16.07, -91.73, 16.07, -92.2, 15.25, -92.25, 14.53, -93.4, 15.6, -94.7, 16.2, -96.5, 15.65, -98.6, 16.5,
    -99.9, 16.8, -101.9, 17.9, -103.5, 18.3, -104.3, 19.1, -105.5, 20.5, -105.3, 21.5, -106.4, 23.2, -107.4, 24.4, -108.6, 25.5,
    -109.4, 26.5, -109.9, 27.0, -110.9, 27.9, -112.2, 29.0, -112.8, 30.2, -113.1, 31.2, -114.8, 31.8, -114.6, 30.9, -113.5, 28.9,
    -112.3, 27.3, -111.3, 26.0, -110.3, 24.2, -109.4, 23.2, -109.9, 22.9, -110.3, 23.5, -111.6, 24.6, -112.1, 25.3, -112.1, 26.0,
    -113.6, 26.7, -114.1, 27.7, -114.1, 28.6, -115.1, 29.5, -115.9, 30.4, -116.6, 31.8]),
  usca: [-117.1, 32.5, -118.5, 34.0, -120.6, 34.6, -122.5, 37.7, -124.2, 40.4, -124.0, 46.2, -124.7, 48.4, -123.1, 49.0, -127.5, 50.5,
    -130.0, 54.5, -133, 57, -136.5, 58.5, -140, 59.8, -146, 60.8, -152, 59, -154, 57.5, -158, 56.5, -163, 55, -160, 58.7, -162, 60,
    -165, 62, -164.5, 63.5, -168, 65.6, -163, 66.5, -166.5, 68.8, -156.5, 71.3, -148, 70.3, -141, 69.6, -130, 70, -120, 69, -110, 68,
    -100, 68, -95, 68, -92, 64, -94, 61, -93, 58.8, -88, 56.5, -82, 55, -79.5, 51.5, -78.8, 56, -77.5, 59.5, -78, 62.4, -73, 62, -70, 59,
    -65, 60.4, -61.5, 56.5, -57, 52.5, -57, 51.5, -62, 50.2, -66.5, 50, -64.5, 48.8, -64.6, 46.5, -61.5, 45.8, -63.5, 44.5, -66, 43.8,
    -70, 43.8, -70.5, 41.8, -74, 40.5, -75.5, 38.5, -76, 37, -75.5, 35.3, -77.8, 34, -79.2, 33.2, -81, 31.8, -81.3, 30, -80.1, 26.8,
    -80.4, 25.2, -81.1, 25.2, -82.6, 27.8, -82.8, 29.2, -84, 30.1, -86, 30.4, -88, 30.4, -89.5, 30.2, -89.2, 29.1, -91, 29.4, -93.8, 29.7,
    -95, 29.2, -97, 27.8].concat(rev(MXN)),
  cam: [-92.25, 14.53, -92.2, 15.25, -91.73, 16.07, -90.44, 16.07, -91.44, 17.25, -91.0, 17.25, -90.98, 17.82, -89.15, 17.8, -88.3, 18.5,
    -88.2, 17.5, -88.9, 15.9, -86, 15.9, -84, 15.8, -83.2, 15.0, -83.5, 12.5, -83.7, 11, -82.5, 9.5, -80, 9.3, -77.4, 8.6, -78.5, 8,
    -80.4, 7.4, -81.7, 8.1, -83, 8.3, -85.7, 9.9, -85.8, 11.2, -87.3, 12.9, -89, 13.4, -91.4, 13.9],
  sa: [-77.4, 8.6, -75.5, 10.5, -72, 11.8, -71.5, 10.5, -68, 10.5, -64, 10.6, -61, 10.2, -58, 7, -54, 5.8, -51, 4, -50, 0, -48, -1,
    -44, -2.5, -40, -3, -35, -5.5, -35, -9, -38.5, -13, -39, -17.5, -40.5, -21.5, -44, -23, -48, -26, -48.5, -28.5, -52, -32, -55, -35,
    -57.5, -36, -57, -38.5, -62, -39, -65, -42, -63.5, -42.8, -67.5, -46, -66, -47.5, -69, -51, -68.5, -53, -70, -55, -72, -54, -74, -52,
    -75.5, -48, -73.5, -42.5, -73.6, -37, -71.6, -32, -71.4, -28, -70.4, -23, -70.2, -18.5, -75, -15.5, -77, -12, -79.5, -7.5, -81.2, -5.5,
    -80.2, -3.5, -80.9, -1, -80, 1, -78.8, 1.8, -77.3, 4, -77.5, 6.5],
  gl: [-73, 78, -60, 82, -40, 83.5, -20, 82, -18, 77, -20, 72, -25, 69, -32, 68, -40, 65, -43, 60, -48, 61, -52, 65, -54, 69, -58, 75, -66, 76.5],
  arc: [-125, 72, -110, 77, -90, 80, -70, 82, -62, 82, -75, 76, -80, 73, -90, 72, -105, 71, -120, 70.5],
  baf: [-80, 73, -62, 67, -64, 63, -72, 62.5, -78, 64.5, -85, 69.5],
  cuba: [-85, 21.9, -82, 23.2, -77, 22.2, -74.2, 20.2, -77.7, 19.9, -81, 21.6],
  hisp: [-74.4, 18.4, -72.8, 19.9, -69, 19.7, -68.3, 18.6, -71, 17.6],
  isl: [-24, 65.5, -18, 66.5, -13.5, 65, -18, 63.4, -22.5, 63.8],
  afr: [-17, 21, -17, 14.7, -12, 8, -8, 4.5, -2, 5, 5, 6, 9, 4, 9.5, 1, 12, -5, 13.5, -12, 12, -17, 15, -27, 18, -34.5, 22, -34, 27, -33.5,
    32.5, -28.5, 35.5, -24, 35, -20, 40.5, -15, 40, -10, 39.5, -5, 43, 0, 51, 11.5, 43.5, 11.5, 39, 16, 37.2, 20.5, 35.6, 23.9, 34, 27,
    32.5, 30, 32.2, 31.3, 25, 31.8, 20, 30.5, 15, 32.5, 10.5, 34, 11, 37, 3, 36.8, -2, 35.3, -6, 35.8, -10, 30, -13, 27.5],
  eur: [-9, 43, -9.5, 38.8, -8.8, 37, -6, 36.2, -2, 36.8, 0, 38.8, 3, 42, 3.5, 43.3, 7, 43.5, 10, 44, 12.5, 41.7, 15.7, 38, 18.5, 40.2,
    16, 41.8, 13.6, 43.6, 12.3, 45.3, 13.7, 45.7, 15, 44, 19.5, 41.8, 20.5, 39.5, 22.5, 36.5, 24, 38, 23, 40, 26, 40.8, 26.5, 39.5,
    27.3, 37, 30, 36.3, 36, 36.6, 35.9, 35.0, 35.5, 33.5, 34.5, 31.5, 34.9, 29.5, 35, 28, 39, 21.5, 43, 13, 45, 12.8, 52, 16.5, 57.5, 18.5,
    59.5, 22.5, 56.4, 24.7, 56, 26.4, 54, 24.2, 51.5, 24.5, 50.8, 25.8, 50, 26.5, 48, 29.5, 50.5, 29.5, 51.5, 27.8, 57, 25.7, 61.5, 25.2,
    66.5, 25.3, 68.5, 23.5, 70.3, 22.5, 72.5, 21, 73, 16, 74.8, 12.8, 76, 9, 77.5, 8, 80, 10, 80.3, 15.5, 82, 17, 87, 21.5, 90, 22, 92, 21,
    94.2, 18, 97.5, 16.5, 98.5, 13, 98.3, 8, 100.3, 5, 101.5, 2.8, 103.5, 1.3, 104.2, 1.4, 103.4, 4, 102.5, 6, 100.3, 7.5, 100, 13.5,
    100.9, 13.5, 102.5, 12.2, 104.8, 8.6, 106.5, 10, 109, 11.5, 109.3, 13.5, 108.5, 16, 106.6, 18.5, 106.8, 20.8, 108, 21.5, 111, 21.5,
    113.5, 22.5, 117, 23.5, 120, 26.5, 121.9, 30.8, 121, 32, 120.3, 34.5, 119.2, 35, 122.5, 37.3, 119, 37.2, 118, 38.5, 121, 40.8,
    124.3, 39.9, 125.2, 37.8, 126.5, 34.5, 129.4, 35.3, 129.4, 37, 128.4, 38.6, 129.8, 41, 130.7, 42.3, 133.2, 42.8, 135.5, 43.8,
    138.5, 47, 140.4, 48.8, 140.6, 52, 141.4, 53.2, 137.5, 54, 141, 58.7, 143, 59.3, 150, 59.5, 155, 59.3, 155.5, 57.5, 156.5, 51,
    158.6, 53, 160.2, 54.4, 162.5, 56.2, 163.3, 58.3, 165, 60, 170, 60.2, 173, 61.6, 177.5, 62.5, 180, 65, 180, 68.9, 175, 69.8,
    170, 70, 160, 69.6, 150, 71.5, 140, 72.5, 130, 71, 120, 73, 113, 73.7, 104, 77.7, 98, 76, 88, 75.5, 80, 73.5, 72.5, 72.8, 70, 73,
    67, 69, 60, 69, 55, 68.3, 44, 68.5, 41, 66.5, 38, 64.6, 36, 66.2, 33, 69.4, 25, 71, 18, 69.8, 14, 68, 12.3, 65.8, 8, 63.5, 5, 62,
    5, 59, 6.6, 58.1, 10.5, 59.3, 11.2, 58.4, 10.5, 57.6, 8.2, 56.8, 8.6, 55.0, 8.8, 54, 7, 53.6, 4.8, 53, 4.2, 51.9, 3, 51.3, 1.6, 50.9,
    1.5, 50.1, -1.2, 49.4, -1.9, 49.7, -1.4, 48.6, -4.7, 48.4, -2.6, 47.3, -1.2, 46.2, -1.4, 44.3, -1.8, 43.4],
  gb: [-5.5, 50, 1.5, 51, 1.7, 52.7, -0.2, 54.5, -2, 57, -3, 58.6, -5, 58.5, -6.2, 56.5, -5, 54.5, -3, 53.8, -4.5, 53, -5.2, 51.7, -3.5, 51.4],
  irl: [-10, 51.6, -6, 52, -6, 54.5, -7.5, 55.3, -10, 54.2],
  jp: [130, 31, 132, 34, 135, 34.5, 140, 35, 141, 38.5, 142, 41, 141.5, 45.5, 145, 44, 143, 42, 139.8, 40, 139.5, 38, 136.5, 37, 133, 35.5, 130.5, 34],
  au: [114, -22, 114, -26, 115, -34, 118, -35, 123, -34, 129, -31.5, 132, -32, 135.5, -34.8, 138, -35.5, 140, -38, 144, -38.5, 146.5, -39,
    150, -37.5, 153, -32, 153.5, -28, 153, -25, 150.5, -22.5, 146, -19, 145.5, -15, 142.5, -10.7, 141.5, -13, 141.5, -17, 139.5, -17.5,
    136.5, -15, 137, -12, 132.5, -11.5, 130, -13, 129.5, -15, 126, -14, 122.5, -17, 121, -19.5, 117, -20.7],
  sum: [95, 5.5, 98, 4, 104, -2, 106, -6, 102, -4, 98, 0],
  bor: [109, 1.5, 111, -3, 116, -4, 117.5, 0.5, 119, 5, 116.5, 7, 113, 3],
  ng: [131, -1, 141, -2.5, 150.5, -10.5, 147, -8, 141, -9, 138, -8],
  mad: [44, -25, 47, -25, 50.5, -15.5, 49, -12, 44, -17],
  nz: [172.6, -34.4, 178.5, -37.7, 174.8, -41.4, 172.7, -40.5, 170.5, -45.9, 166.5, -46, 168.4, -44]
};
/* estado de Queretaro y ciudad de Queretaro (coordenadas publicas de la ciudad) */
const QRO = [-100.6, 20.35, -100.3, 20.0, -99.9, 20.05, -99.75, 20.25, -99.6, 20.6, -99.3, 20.85, -99.0, 21.2, -99.1, 21.55,
  -99.5, 21.65, -99.85, 21.45, -100.15, 21.15, -100.3, 20.9, -100.55, 20.65];
const QCITY = [20.5888, -100.3899];                          // lat, lon
const CDMX = [19.4326, -99.1332];
const TARGET = [20.632, -100.318];                           // punto estilizado del campus en el mapa

/* paletas como enteros ABGR para escribir pixeles directamente */
const c32 = (hex, a) => { const n = parseInt(hex.slice(1), 16); return (((a === undefined ? 255 : a) << 24) | ((n & 255) << 16) | (n & 0xFF00) | (n >> 16)) >>> 0; };
const PAL = {
  sea: ['#071A3A', '#0B2A5C', '#123F86', '#1C56A8'].map(h => c32(h)),
  land: [['#1E3A24', '#2E5A30', '#3E7A3C', '#5A9A48'], ['#4A3A24', '#7A6036', '#A88A4E', '#C9AA66'], ['#5A6A80', '#9AAAC0', '#C8D6E6', '#EEF4FA']].map(a => a.map(h => c32(h))),
  nightSea: c32('#030914'), nightLand: c32('#0A1210'), city: c32('#FFD27A'), city2: c32('#FFF2C0'),
  cloud: [c32('#7C8AA6'), c32('#B8C6DC'), c32('#E8F0FA')], glint: c32('#6FB2F0')
};

/* ---------------------------------------------- recursos que se precalculan */
function buildGeoMask() {
  const W = 1440, H = 720, m = makeCanvas(W, H), x = m.x;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff';
  for (const k in GEO) {
    const a = GEO[k]; x.beginPath();
    for (let i = 0; i < a.length; i += 2) { const X = (a[i] + 180) * 4, Y = (90 - a[i + 1]) * 4; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
    x.closePath(); x.fill();
  }
  x.fillRect(0, (90 + 68) * 4, W, H);                         // Antartida
  const d = x.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (d[p] < 128) continue;
    const lat = 90 - ((i / W) | 0) / 4, lon = (i % W) / 4 - 180, a = Math.abs(lat);
    let b = 1;                                                 // 1 verde · 2 desierto · 3 hielo
    if (a > 64 || lat < -60) b = 3;
    else if ((lat > 14 && lat < 33 && ((lon > -17 && lon < 60) || (lon > -116 && lon < -103 && lat > 22))) ||
             (lat < -18 && lat > -32 && lon > 118 && lon < 140) || (lat > 36 && lat < 48 && lon > 55 && lon < 110)) b = 2;
    mask[i] = b;
  }
  return mask;
}
function buildNebula() {
  const m = makeCanvas(320, 180), x = m.x;
  for (let i = 0; i < 2600; i++) {
    const a = hash(i * 1.7) * TAU, r = Math.pow(hash(i * 3.3), 0.6) * 120;
    const cx = 210 + Math.cos(a) * r * 1.2, cy = 70 + Math.sin(a) * r * 0.45;
    const k = hash(i * 9.1);
    x.fillStyle = k > 0.7 ? 'rgba(232,111,176,0.10)' : k > 0.35 ? 'rgba(90,108,240,0.10)' : 'rgba(78,201,240,0.08)';
    x.fillRect(cx | 0, cy | 0, 2 + (hash(i) * 4 | 0), 1 + (hash(i * 5) * 3 | 0));
  }
  for (let i = 0; i < 900; i++) {
    const cx = 40 + hash(i * 4.1) * 140, cy = 110 + hash(i * 2.9) * 60;
    x.fillStyle = hash(i * 7) > 0.5 ? 'rgba(122,70,200,0.08)' : 'rgba(40,80,200,0.08)';
    x.fillRect(cx | 0, cy | 0, 3, 2);
  }
  return m.c;
}
/* ciudad estilizada alrededor de Queretaro (calles, manzanas y autopistas en lon/lat) */
function buildCity() {
  const [cl, cn] = QCITY, R = 0.105, step = 0.0115, blocks = [], streets = [];
  const kx = 1 / Math.cos(cl * Math.PI / 180);
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    const la = cl + i * step, lo = cn + j * step * kx;
    const d = Math.hypot(i * step, j * step) / R + (hash(i * 13.1 + j * 7.7) - 0.5) * 0.25;
    if (d > 1) continue;
    const h = hash(i * 3.7 + j * 11.3);
    const col = h > 0.9 ? '#3E7A3C' : h > 0.62 ? '#7A8696' : h > 0.3 ? '#9A8E78' : '#8C8470';
    blocks.push([lo, la, col, h]);
  }
  for (let i = -9; i <= 9; i++) {
    const off = i * step + step / 2, half = Math.sqrt(Math.max(0, R * R - off * off));
    if (half <= 0 || hash(i * 5.5) > 0.86) continue;
    streets.push([cn - half * kx, cl + off, cn + half * kx, cl + off]);
    streets.push([cn + off * kx, cl - half, cn + off * kx, cl + half]);
  }
  const ring = [];
  for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; ring.push(cn + Math.cos(a) * 0.062 * kx, cl + Math.sin(a) * 0.062); }
  const roads = [
    [-99.95, 20.33, -100.25, 20.52, -100.39, 20.58, -100.55, 20.66, -100.85, 20.82],
    [-100.39, 20.58, -100.65, 20.55, -100.9, 20.52],
    [-100.39, 20.59, -100.36, 20.75, -100.3, 20.95],
    [-100.2, 20.45, -100.3, 20.62, -100.32, 20.70],
    ring
  ];
  return { blocks, streets, roads, step, kx };
}
/* vista aerea del campus (pixel art procedural) */
const FAC_W = 560, FAC_H = 320, B3C = [380, 209];
function buildCampus() {
  const m = makeCanvas(FAC_W, FAC_H), x = m.x;
  px(x, '#2E5C34', 0, 0, FAC_W, FAC_H);
  for (let i = 0; i < 3200; i++) px(x, hash(i * 1.3) > 0.5 ? '#356A3A' : '#28522E', hash(i * 2.1) * FAC_W, hash(i * 3.7) * FAC_H, 1 + (hash(i) > 0.7), 1);
  const road = (a, b, w, h) => { px(x, '#3A3F4A', a, b, w, h); };
  road(0, 282, FAC_W, 22); for (let i = 0; i < FAC_W; i += 16) px(x, '#E8D36A', i, 292, 8, 2);
  road(60, 26, 16, 260); road(60, 26, 480, 14); road(524, 26, 16, 260); road(60, 150, 480, 12);
  for (let i = 30; i < 280; i += 14) px(x, '#C9CFDA', 67, i, 2, 6);
  // estacionamientos
  const lot = (lx, ly, lw, lh) => {
    px(x, '#4A505C', lx, ly, lw, lh); px(x, '#5A606C', lx, ly, lw, 1);
    for (let c = lx + 2; c < lx + lw - 8; c += 10) for (let r = ly + 3; r < ly + lh - 10; r += 16) {
      px(x, '#C9CFDA', c, r, 1, 11);
      if (hash(c * 3.1 + r * 1.7) > 0.32) {
        const col = ['#C0392B', '#E6EAF0', '#2B4E8C', '#56628A', '#F2C14E', '#10141F', '#7A1E24'][Math.floor(hash(c + r * 9) * 7)];
        px(x, '#10141F', c + 2, r + 1, 7, 10); px(x, col, c + 2, r + 1, 6, 9); px(x, '#9ED6F5', c + 3, r + 3, 4, 2);
      }
    }
  };
  lot(90, 180, 170, 94); lot(470, 172, 48, 100);
  // edificios
  const bld = (bx, by, bw, bh, name, roof) => {
    px(x, 'rgba(10,20,14,0.55)', bx + 7, by + 7, bw, bh);
    px(x, '#6E7686', bx, by, bw, bh); px(x, roof, bx + 2, by + 2, bw - 4, bh - 4); px(x, '#D6DCE6', bx + 2, by + 2, bw - 4, 1);
    for (let i = 0; i < Math.floor(bw / 26); i++) {               // equipos de clima
      const ux = bx + 10 + i * 26, uy = by + 8 + (i % 2) * (bh - 30);
      px(x, '#5E6676', ux, uy, 14, 12); px(x, '#8E97AD', ux + 1, uy + 1, 12, 10); px(x, '#3A4460', ux + 4, uy + 4, 5, 5);
    }
    for (let i = 0; i < 4; i++) px(x, '#6FB6E8', bx + bw / 2 - 30 + i * 16, by + bh / 2 - 4, 10, 6);
    text(x, name, bx + bw - textW(name, 3) - 10, by + bh - 27, 3, '#3A4460');
    text(x, name, bx + bw - textW(name, 3) - 11, by + bh - 28, 3, '#F2F5FB');
  };
  bld(100, 52, 172, 104, 'B1', '#AEB6C4');
  bld(300, 50, 130, 90, 'B2', '#B5BCC8');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { px(x, '#1E3A6B', 312 + c * 18, 58 + r * 12, 15, 9); px(x, '#3A6AB0', 312 + c * 18, 58 + r * 12, 15, 2); }
  bld(300, 165, 160, 88, 'B3', '#C3CAD6');
  text(x, 'HARMAN', 118, 64, 2, '#F2F5FB');
  // tanque, caseta, arboles y cerca
  x.fillStyle = '#8E97AD'; x.beginPath(); x.arc(492, 92, 16, 0, TAU); x.fill(); x.fillStyle = '#C9D1E2'; x.beginPath(); x.arc(490, 90, 11, 0, TAU); x.fill();
  px(x, '#10141F', 40, 266, 16, 12); px(x, '#D6DEEE', 41, 267, 14, 8); px(x, '#C0392B', 56, 276, 14, 2);
  for (let i = 0; i < 46; i++) {
    const tx = i < 20 ? 86 + i * 22 : i < 34 ? 18 + hash(i) * 30 : 548 - hash(i) * 14, ty = i < 20 ? 268 : 40 + (i % 14) * 17;
    x.fillStyle = 'rgba(10,20,14,0.5)'; x.beginPath(); x.arc(tx + 3, ty + 3, 5, 0, TAU); x.fill();
    x.fillStyle = '#1F4A26'; x.beginPath(); x.arc(tx, ty, 5, 0, TAU); x.fill();
    x.fillStyle = '#3E8E46'; x.beginPath(); x.arc(tx - 1, ty - 1, 3, 0, TAU); x.fill();
  }
  for (let i = 10; i < FAC_W - 10; i += 4) { px(x, '#8E97AD', i, 12, 2, 1); px(x, '#8E97AD', i, 276, 2, 1); }
  for (let i = 12; i < 276; i += 4) { px(x, '#8E97AD', 10, i, 1, 2); px(x, '#8E97AD', FAC_W - 10, i, 1, 2); }
  return m.c;
}
/* fachada del edificio B3 al amanecer, con la misma paleta que la entrada del juego */
const FCD_W = 640, FCD_H = 320, WIN = [464, 132, 40, 30];
function buildFacade() {
  const m = makeCanvas(FCD_W, FCD_H), x = m.x;
  const sky = ['#141A3A', '#1B2350', '#26306A', '#3A3C7A', '#57488A', '#7E5490', '#B0607A', '#D9786E', '#EE9A72', '#F6C27A'];
  const bandH = 21;
  sky.forEach((c, i) => {
    px(x, c, 0, i * bandH, FCD_W, bandH + 1);
    if (i < sky.length - 1) for (let k = 0; k < FCD_W; k += 2) if ((k / 2) % 2 === 0) px(x, sky[i + 1], k + (i % 2), i * bandH + bandH - 2, 1, 1);
  });
  for (let i = 0; i < 40; i++) px(x, '#DCE6FF', hash(i * 3) * FCD_W, hash(i * 7) * 70, 1, 1);
  // sol naciente
  for (let r = 46; r > 30; r -= 4) { x.fillStyle = 'rgba(255,214,150,' + (0.06 + (46 - r) * 0.01) + ')'; x.beginPath(); x.arc(560, 206, r, 0, TAU); x.fill(); }
  x.fillStyle = '#FFE6A8'; x.beginPath(); x.arc(560, 206, 26, 0, TAU); x.fill();
  // cerros
  const hill = (col, base, amp, f, ph) => { for (let k = 0; k < FCD_W; k += 2) { const h = base - Math.abs(Math.sin(k * f + ph)) * amp - Math.sin(k * f * 3.1) * amp * 0.25; px(x, col, k, h, 2, 260 - h); } };
  hill('#3A3166', 196, 34, 0.009, 0.4); hill('#2A2552', 214, 22, 0.014, 1.7);
  px(x, '#2A2552', 0, 214, FCD_W, 60);
  // edificio
  const X0 = 80, X1 = 568, Y0 = 108, Y1 = 252;
  px(x, '#7E8796', X0 - 2, Y0 - 2, X1 - X0 + 4, Y1 - Y0 + 4);
  px(x, '#C3C8D2', X0, Y0, X1 - X0, Y1 - Y0);
  for (let r = 0, y = Y0 + 8; y < Y1; r++, y += 14) {
    px(x, '#A3AAB8', X0, y, X1 - X0, 1);
    for (let k = X0 + (r % 2) * 24; k < X1; k += 48) px(x, '#A3AAB8', k, y - 13, 1, 13);
  }
  px(x, '#1E3A6B', X0 - 4, Y0 - 10, X1 - X0 + 8, 12); px(x, '#2B4E8C', X0 - 4, Y0 - 10, X1 - X0 + 8, 3);
  const win = (wx, wy, ww, wh) => {
    px(x, '#7E8796', wx - 2, wy - 2, ww + 4, wh + 4); px(x, '#2E5DA8', wx, wy, ww, wh); px(x, '#24498A', wx, wy + wh / 2, ww, wh / 2);
    for (let k = 0; k < 3; k++) px(x, '#6E9AD8', wx + 4 + k * 3 + k * 6, wy + 3, 2, wh - 6);
    px(x, '#7E8796', wx + ww / 2 - 1, wy, 2, wh);
  };
  for (let i = 0; i < 9; i++) { const wx = 100 + i * 52; if (wx === WIN[0]) continue; win(wx, 132, 40, 30); }
  for (let i = 0; i < 9; i++) { const wx = 100 + i * 52; if (wx > 280 && wx < 370) continue; win(wx, 190, 40, 30); }
  // ventana iluminada (piso 2): aqui trabaja el protagonista
  const [lx, ly, lw, lh] = WIN;
  px(x, '#7E8796', lx - 2, ly - 2, lw + 4, lh + 4); px(x, '#FFE7A8', lx, ly, lw, lh); px(x, '#F6D080', lx, ly + lh - 9, lw, 9);
  px(x, '#3A3020', lx + 8, ly + 16, 24, 3); px(x, '#232A40', lx + 20, ly + 6, 12, 9); px(x, '#BFF2FF', lx + 21, ly + 7, 10, 7);
  px(x, '#5A4A36', lx + 6, ly + 10, 7, 9); px(x, '#3A3020', lx + 6, ly + 8, 6, 3);
  px(x, '#7E8796', lx + lw / 2 - 1, ly, 2, lh);
  // entrada, escalinata y letrero
  px(x, '#5E6676', 296, 176, 64, 76); px(x, '#1C2438', 300, 182, 56, 70); px(x, '#3A4A6A', 306, 210, 44, 24); px(x, '#FFF3C0', 318, 186, 20, 2);
  for (let i = 0; i < 4; i++) px(x, i % 2 ? '#9AA2B0' : '#C9CFDA', 284 - i * 6, 252 + i * 4, 88 + i * 12, 4);
  px(x, '#0E1C36', 262, 66, 132, 40); px(x, '#15294D', 264, 68, 128, 36);
  x.strokeStyle = '#4EC9F0'; x.lineWidth = 1; x.beginPath(); x.ellipse(328, 86, 58, 13, 0, 0, TAU); x.stroke();
  text(x, 'HARMAN', 328 - textW('HARMAN', 2) / 2, 74, 2, '#E6EAF0');
  text(x, 'AME B3', 328 - textW('AME B3', 1) / 2, 93, 1, '#A9D8F2');
  // jardineras, faroles y arboles
  for (const tx of [120, 220, 430, 530]) { px(x, '#C9CFDA', tx - 14, 240, 28, 12); px(x, '#2E6A34', tx - 13, 232, 26, 9); px(x, '#4E9A4A', tx - 12, 232, 24, 3); }
  for (const lp of [40, 250, 410, 600]) { px(x, '#3A4460', lp, 196, 2, 64); px(x, '#3A4460', lp - 4, 194, 10, 3); px(x, '#FFF3C0', lp - 3, 197, 8, 2); }
  for (const tx of [26, 612]) { x.fillStyle = '#1F4A26'; x.beginPath(); x.arc(tx, 214, 18, 0, TAU); x.fill(); x.fillStyle = '#3E8E46'; x.beginPath(); x.arc(tx - 4, 208, 11, 0, TAU); x.fill(); px(x, '#5A3A22', tx - 2, 226, 4, 34); }
  // banqueta y calle
  px(x, '#AEB4C0', 0, 260, FCD_W, 14); for (let i = 0; i < FCD_W; i += 24) px(x, '#8E95A4', i, 260, 1, 14);
  px(x, '#2A2E38', 0, 274, FCD_W, 46); px(x, '#E8C34E', 0, 286, FCD_W, 1);
  for (let i = 0; i < FCD_W; i += 30) px(x, '#E6EAF0', i, 300, 16, 2);
  return m.c;
}

/* --------------------------------------------------------- utilidades */
function kf(T, keys, fn) {                                     // interpolacion por fotogramas clave
  if (T <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (T <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, (fn || ease)((T - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
const kfLog = (T, keys, fn) => Math.exp(kf(T, keys.map(([t, v]) => [t, Math.log(v)]), fn));
function disc(ctx, cx, cy, r, col) {                           // circulo pixelado (sin antialias)
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); }
}
const ctext = (ctx, s, cx, y, sc, col) => text(ctx, s, Math.round(cx - textW(s, sc) / 2), y, sc, col);
const typed = (s, T, at, rate) => s.slice(0, clamp(Math.floor((T - at) / (rate || 0.04)), 0, s.length));
function animAt(anim, u) {                                     // anim no ciclica que regresa a idle
  const A = ANIMS[anim];
  if (u < 0) return ['idle', 0];
  if (A.loop) return [anim, Math.floor(u * A.fps) % A.frames];
  const n = Math.floor(u * A.fps);
  if (n < A.frames) return [anim, n];
  return ['idle', Math.floor((u - A.frames / A.fps) * 7) % 8];
}
function fmtDeg(v, p, n) { return Math.abs(v).toFixed(4) + '° ' + (v >= 0 ? p : n); }
function buildMaze(W, H, seed) {                               // laberinto para el vistazo del desafio 02
  const cell = new Uint8Array(W * H), wallsR = new Uint8Array(W * H).fill(1), wallsD = new Uint8Array(W * H).fill(1);
  const st = [[0, 0]]; cell[0] = 1; let k = seed;
  const order = [];
  while (st.length) {
    const [cx, cy] = st[st.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => { const nx = cx + dx, ny = cy + dy; return nx >= 0 && ny >= 0 && nx < W && ny < H && !cell[ny * W + nx]; });
    if (!nb.length) { st.pop(); continue; }
    const [dx, dy] = nb[Math.floor(hash(k++ * 1.37) * nb.length)];
    const nx = cx + dx, ny = cy + dy;
    if (dx === 1) wallsR[cy * W + cx] = 0; if (dx === -1) wallsR[ny * W + nx] = 0;
    if (dy === 1) wallsD[cy * W + cx] = 0; if (dy === -1) wallsD[ny * W + nx] = 0;
    cell[ny * W + nx] = 1; st.push([nx, ny]); order.push([nx, ny]);
  }
  return { W, H, wallsR, wallsD, order };
}

/* ventanas de efectos globales (cortinillas retro, destellos y glitch) */
const MOSAIC = [[27.85, 28.55], [117.3, 118.7], [124.1, 124.7], [128.5, 129.1], [140.25, 140.95], [152.3, 153.5]];
const FLASH = [[31.3, 0.4, 0.7], [80.0, 0.6, 0.85], [118.0, 0.35, 0.3], [153.0, 0.7, 0.9]];
const GLITCH = [[133.55, 0.16, 0.7], [134.95, 0.14, 0.6], [136.35, 0.14, 0.6], [137.75, 0.14, 0.6], [139.15, 0.14, 0.6],
                [145.6, 0.3, 0.5], [147.35, 0.25, 0.55]];
const PHASES = [[2.6, 'SISTEMA SOLAR · TIERRA', ''], [10.8, 'CONTINENTE AMERICANO', ''], [16.8, 'MÉXICO', ''],
                [22.8, 'QUERÉTARO', fmtDeg(QCITY[0], 'N', 'S') + ' · ' + fmtDeg(QCITY[1], 'E', 'O')],
                [28.4, 'HARMAN · QUERÉTARO', 'INSTALACIONES'], [31.6, 'EDIFICIO B3', 'HARMAN · AME B3']];

/* ======================================================================
   METODOS NUEVOS DE LA CINEMATICA
   ====================================================================== */
export const EXTENSION = {
  /* --------------------------------------------------- preparacion */
  prepareExt() {
    if (this.ext) return;
    this.ext = {
      mask: buildGeoMask(), nebula: buildNebula(), city: buildCity(), campus: buildCampus(), facade: buildFacade(),
      maze: buildMaze(17, 9, 7),
      stars: Array.from({ length: 240 }, (_, i) => ({ x: hash(i * 1.7), y: hash(i * 5.3), l: i % 3, tw: hash(i * 9.9) }))
    };
    this.silCache = new WeakMap();
  },
  extWarm() {
    const w = [], ids = [this.id].concat(this.others);
    ids.forEach(id => {
      for (let f = 0; f < 8; f++) { w.push([id, 0, 'idle', f]); w.push([id, 4, 'idle', f]); }
      for (const a of ['jump', 'wave', 'celebrate', 'special']) for (let f = 0; f < ANIMS[a].frames; f++) w.push([id, 0, a, f]);
    });
    for (let d = 0; d < 8; d++) w.push([this.id, d, 'idle', 0]);
    this.others.forEach(id => { for (let f = 0; f < 8; f++) w.push([id, 6, 'run', f]); });
    this.rest.forEach(id => { for (let f = 0; f < 8; f++) w.push([id, 0, 'idle', f]); });
    return w.reverse();
  },
  buildCues() {
    const subs = [], caps = [], vo = [];
    LINES.forEach(([at, d, line], i) => { const a = legacyAt(at); subs.push({ at: a, d, line, who: null, leg: true }); vo.push({ at: a, f: LEG_SUB_VO[i] }); });
    CAPS.forEach(([a, b, s], i) => { const A = legacyAt(a); caps.push({ a: A, b: A + (b - a), s }); vo.push({ at: A, f: LEG_CAP_VO[i] }); });
    NEW_CAPS.forEach(([a, b, s, f]) => { caps.push({ a, b, s }); vo.push({ at: a, f }); });
    NEW_SUBS.forEach(([at, d, line, f]) => { subs.push({ at, d, line, who: null }); vo.push({ at, f }); });
    this.others.forEach((id, i) => {
      const at = CREW_T[i] + CREW_SAY;
      subs.push({ at, d: 4.6, line: crewOf(id, i).line, who: id });
      vo.push({ at, f: 'vo_crew_' + id + '.mp3' });
    });
    subs.sort((a, b) => a.at - b.at);
    this.subs = subs; this.caps = caps; this.vocues = vo.filter(v => v.f);
    this.voice.preload(this.vocues.map(v => v.f));
  },
  voiceTick(T) {
    this.voice.tick(T, this.vocues);
    const A = this.audio;                                      // la musica cede espacio a la voz
    if (A.ctx && this.voice.ok) {
      const s = this.voice.speaking();
      if (s !== this._duck) { this._duck = s; try { A.mus.gain.setTargetAtTime(s ? 0.36 : 0.62, A.ctx.currentTime, 0.12); } catch (e) { /* */ } }
    }
  },

  /* --------------------------------------------------- despachador */
  draw(ctx, vw, vh, T) {
    this.T = T;
    if (T < T_LEG1) this.actSpace(ctx, vw, vh, T);
    else if (T < T_TEAM) { this.drawLegacy(ctx, vw, vh, T - OFF1); this.legacyFX(ctx, vw, vh, T - OFF1); }
    else if (T < T_WORLD) this.actTeam(ctx, vw, vh, T);
    else if (T < T_LEG2) this.actWorld(ctx, vw, vh, T);
    else { this.drawLegacy(ctx, vw, vh, T - OFF2, logoT(T)); this.finaleFX(ctx, vw, vh, T); }
    this.post(ctx, vw, vh, T);
  },
  post(ctx, vw, vh, T) {
    let g = 0; for (const [a, d, v] of GLITCH) if (T >= a && T < a + d) g = Math.max(g, v);
    if (g > 0) this.postGlitch(ctx, vw, vh, g, T);
    let m = 0; for (const [a, b] of MOSAIC) if (T >= a && T < b) m = Math.max(m, 1 - Math.abs(prog(T, a, b) * 2 - 1));
    if (m > 0.04) this.mosaic(ctx, vw, vh, 1 + Math.round(m * m * 15));
    let f = 0; for (const [a, d, v] of FLASH) if (T >= a && T < a + d) f = Math.max(f, v * Math.pow(1 - (T - a) / d, 2));
    if (f > 0.005) { ctx.fillStyle = 'rgba(236,248,255,' + f.toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    // vineta de cine y grano fino (se retiran al devolver el control)
    const va = 1 - prog(T, HUD_BACK - 0.4, DUR - 0.4);
    if (va > 0) {
      if (!this.vig || this.vig.w !== vw || this.vig.h !== vh) {
        const v = makeCanvas(vw, vh), gr = v.x.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.38, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.62);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
        v.x.fillStyle = gr; v.x.fillRect(0, 0, vw, vh);
        this.vig = { c: v.c, w: vw, h: vh };
      }
      ctx.globalAlpha = va; ctx.drawImage(this.vig.c, 0, 0); ctx.globalAlpha = 1;
      const fr = Math.floor(T * 24);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.05 * va).toFixed(3) + ')';
      for (let i = 0; i < 90; i++) ctx.fillRect((hash(fr * 13 + i) * vw) | 0, (hash(fr * 7 + i * 3) * vh) | 0, 1, 1);
    }
  },
  mosaic(ctx, vw, vh, b) {                                     // pixelado 8/16 bits para las transiciones
    const A = this.fxA;
    if (A.c.width !== vw || A.c.height !== vh) { A.c.width = this.fxB.c.width = vw; A.c.height = this.fxB.c.height = vh; }
    A.x.globalCompositeOperation = 'copy'; A.x.drawImage(ctx.canvas, 0, 0);
    const w = Math.ceil(vw / b), h = Math.ceil(vh / b);
    if (!this.mos || this.mos.c.width !== w || this.mos.c.height !== h) this.mos = makeCanvas(w, h);
    this.mos.x.imageSmoothingEnabled = true; this.mos.x.drawImage(A.c, 0, 0, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(this.mos.c, 0, 0, w, h, 0, 0, w * b, h * b);
  },

  /* --------------------------------------------- sprites del equipo */
  spr(id, dir, anim, f) { return this.game.chars.getFor(id, dir, anim, f); },
  sil(spr, col) {                                              // silueta de un solo color (cacheada)
    let m = this.silCache.get(spr);
    if (!m) { m = {}; this.silCache.set(spr, m); }
    if (!m[col]) {
      const s = makeCanvas(spr.width, spr.height);
      s.x.drawImage(spr, 0, 0); s.x.globalCompositeOperation = 'source-in'; s.x.fillStyle = col; s.x.fillRect(0, 0, spr.width, spr.height);
      m[col] = s.c;
    }
    return m[col];
  },
  putChar(ctx, spr, x, y, sc, a) {                             // pies en (x, y)
    if (a !== undefined) ctx.globalAlpha = a;
    ctx.drawImage(spr, Math.round(x - 48 * sc), Math.round(y - GROUND * sc), 96 * sc, 128 * sc);
    ctx.globalAlpha = 1;
  },
  putSil(ctx, spr, x, y, sc, rim, a, core) {                   // silueta con luz de contorno
    const dx = Math.round(x - 48 * sc), dy = Math.round(y - GROUND * sc), w = 96 * sc, h = 128 * sc, R = this.sil(spr, rim);
    ctx.globalAlpha = a === undefined ? 1 : a;
    for (const [ox, oy] of [[-sc, 0], [sc, 0], [0, -sc], [-sc, -sc]]) ctx.drawImage(R, dx + ox, dy + oy, w, h);
    ctx.drawImage(this.sil(spr, core || '#05060C'), dx, dy, w, h);
    ctx.globalAlpha = 1;
  },
  putReflect(ctx, spr, x, y, sc, a) {                          // reflejo en el piso pulido
    ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.round(x), Math.round(y)); ctx.scale(sc, -sc * 0.55);
    ctx.drawImage(spr, -48, -GROUND); ctx.restore();
  },
  panel(ctx, x, y, w, h, a, col) {                             // recuadro de sistema (mismo estilo que el original)
    col = col || '#4EC9F0';
    ctx.globalAlpha = a;
    px(ctx, 'rgba(4,10,26,0.84)', x, y, w, h);
    px(ctx, col, x, y, w, 1); px(ctx, col, x, y + h - 1, w, 1);
    px(ctx, col, x, y, 1, 5); px(ctx, col, x + w - 1, y, 1, 5); px(ctx, col, x, y + h - 5, 1, 5); px(ctx, col, x + w - 1, y + h - 5, 1, 5);
    ctx.globalAlpha = 1;
  },
  topY(vh) { return Math.round(vh * 0.07) + 8; },

  /* ============================ ACTO I : EL ORIGEN (0 – 35 s) ======== */
  actSpace(ctx, vw, vh, T) {
    px(ctx, '#02030A', 0, 0, vw, vh);
    if (T < 20.6) this.shotGlobe(ctx, vw, vh, T);
    else if (T < 28.2) this.shotMap(ctx, vw, vh, T);
    else if (T < 31.4) this.shotCampus(ctx, vw, vh, T);
    else this.shotFacade(ctx, vw, vh, T);
    if (T > 19.5 && T < 21.7) this.cloudPass(ctx, vw, vh, prog(T, 19.5, 21.7));
    this.navHUD(ctx, vw, vh, T);
    if (T < 5) this.titleCard(ctx, vw, vh, T);
    if (T < 0.9) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - T / 0.9).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    if (T > 34.45) { ctx.fillStyle = 'rgba(0,0,0,' + prog(T, 34.45, 34.95).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
  },
  titleCard(ctx, vw, vh, T) {
    const a = prog(T, 0.9, 1.7) * (1 - prog(T, 4.1, 4.9));
    if (a <= 0) return;
    const s = vw > 560 ? 2 : 1, y = Math.round(vh * 0.40);
    ctx.globalAlpha = a;
    ctext(ctx, 'HARMAN  ·  AI WEEK 2026', vw / 2, y, s, '#F2F7FF');
    const lw = Math.round(textW('HARMAN  ·  AI WEEK 2026', s) * ease(prog(T, 1.2, 2.4)));
    px(ctx, '#4EC9F0', vw / 2 - lw / 2, y + 9 * s + 4, lw, 1);
    ctext(ctx, typed('GRAN APERTURA  ·  PRESENTA', T, 1.9, 0.05), vw / 2, y + 9 * s + 12, 1, '#F2C14E');
    ctx.globalAlpha = 1;
  },
  sun(ctx, x, y, T, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 1, x, y, 90);
    g.addColorStop(0, 'rgba(255,246,220,0.9)'); g.addColorStop(0.15, 'rgba(255,214,150,0.35)'); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180);
    ctx.fillStyle = 'rgba(255,240,210,0.5)';
    const L = 26 + Math.sin(T * 2) * 3;
    ctx.fillRect(Math.round(x - L), Math.round(y), Math.round(L * 2), 1); ctx.fillRect(Math.round(x), Math.round(y - L * 0.7), 1, Math.round(L * 1.4));
    disc(ctx, x, y, 5, '#FFF6E0');
    ctx.restore();
  },
  flare(ctx, vw, vh, sx, sy, a) {                              // destello de lente (fantasmas sobre la diagonal)
    if (a <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cx = vw / 2, cy = vh / 2;
    [[0.5, 6, '#7FDCFF', 0.14], [0.8, 12, '#E86FB0', 0.08], [1.2, 4, '#F2C14E', 0.16], [1.5, 18, '#4EC9F0', 0.06], [1.8, 8, '#BFF2FF', 0.1]].forEach(([k, r, c, al]) => {
      ctx.globalAlpha = al * a; disc(ctx, sx + (cx - sx) * k, sy + (cy - sy) * k, r, c);
    });
    ctx.restore();
  },
  globeCam(T, Hb, Wb) {
    const R = T < 14.6 ? kfLog(T, [[0.3, 5], [14.6, 0.47 * Hb]]) : kfLog(T, [[14.6, 0.47 * Hb], [20.6, 7 * 180 / Math.PI]]);
    const lon0 = T < 14.4 ? lerp(25, -84, ease(prog(T, 0.5, 14.4))) : lerp(-84, -102.3, ease(prog(T, 14.6, 20.6)));
    const lat0 = T < 14.4 ? lerp(14, 8, ease(prog(T, 0.5, 14.4))) : lerp(8, 23.6, ease(prog(T, 14.6, 20.6)));
    const k = ease(prog(T, 0, 9));
    return { R, lat0, lon0, cx: lerp(Wb * 0.64, Wb * 0.5, k), cy: lerp(Hb * 0.46, Hb * 0.5, k) };
  },
  renderGlobe(Wb, Hb, cx, cy, R, lat0, lon0, T, cloudAmt) {
    if (!this.gb || this.gb.c.width !== Wb || this.gb.c.height !== Hb) {
      this.gb = makeCanvas(Wb, Hb); this.gbImg = this.gb.x.createImageData(Wb, Hb); this.gb32 = new Uint32Array(this.gbImg.data.buffer);
    }
    const d = this.gb32, mask = this.ext.mask, D2R = Math.PI / 180, R2D = 180 / Math.PI;
    d.fill(0);
    const sl = Math.sin(lat0 * D2R), cl = Math.cos(lat0 * D2R);
    const Lx = -0.48, Ly = 0.36, Lz = 0.8, rim = 1.09, ct = T * 0.02;
    const th = 1.12 + (1 - cloudAmt) * 2.2;
    const y0 = Math.max(0, Math.floor(cy - R * rim)), y1 = Math.min(Hb, Math.ceil(cy + R * rim));
    const x0 = Math.max(0, Math.floor(cx - R * rim)), x1 = Math.min(Wb, Math.ceil(cx + R * rim));
    for (let py = y0; py < y1; py++) {
      const y = -(py + 0.5 - cy) / R;
      for (let pxx = x0; pxx < x1; pxx++) {
        const x = (pxx + 0.5 - cx) / R, r2 = x * x + y * y, i = py * Wb + pxx;
        if (r2 >= 1) {                                         // atmosfera
          if (r2 < rim * rim) {
            const q = (Math.sqrt(r2) - 1) / (rim - 1), l = clamp(0.35 + x * Lx + y * Ly, 0, 1);
            const a = Math.round((1 - q) * (1 - q) * 210 * (0.25 + l));
            if (a > 6) d[i] = ((Math.min(255, a) << 24) | (0xFF << 16) | (0xB4 << 8) | 0x62) >>> 0;
          }
          continue;
        }
        const z = Math.sqrt(1 - r2);
        const lat = Math.asin(clamp(z * sl + y * cl, -1, 1)) * R2D;
        let lon = lon0 + Math.atan2(x, z * cl - y * sl) * R2D;
        lon = ((lon + 540) % 360) - 180;
        const l = x * Lx + y * Ly + z * Lz;
        let mx = ((lon + 180) * 4) | 0; if (mx >= 1440) mx -= 1440; else if (mx < 0) mx += 1440;
        let my = ((90 - lat) * 4) | 0; if (my > 719) my = 719; else if (my < 0) my = 0;
        const b = mask[my * 1440 + mx];
        let col;
        if (l < -0.04 || (l < 0.06 && ((pxx + py) & 1))) {        // lado nocturno con luces de ciudades
          col = b ? (b !== 3 && hash(mx * 0.37 + my * 1.91) > 0.9 ? (hash(mx + my) > 0.5 ? PAL.city : PAL.city2) : PAL.nightLand) : PAL.nightSea;
        } else {
          const lev = l < 0.3 ? 0 : l < 0.55 ? 1 : l < 0.8 ? 2 : 3;
          col = b ? PAL.land[b - 1][lev] : (l > 0.965 ? PAL.glint : PAL.sea[lev]);
          if (r2 > 0.9 && !b && ((pxx ^ py) & 1)) col = PAL.sea[Math.min(3, lev + 1)];  // halo del borde
          if (cloudAmt > 0) {
            const cv = Math.sin(lon * 0.05 + ct * 4 + Math.sin(lat * 0.21) * 2.2) * Math.cos(lat * 0.1 - lon * 0.015) + 0.5 * Math.sin(lon * 0.19 - lat * 0.33 + ct * 3) + 0.25 * Math.sin(lat * 0.9 + lon * 0.4);
            if (cv > th) col = PAL.cloud[Math.min(2, lev)];
            else if (cv > th - 0.09 && ((pxx + py) & 1)) col = PAL.cloud[Math.max(0, lev - 1)];
          }
        }
        d[i] = col;
      }
    }
    this.gb.x.putImageData(this.gbImg, 0, 0);
    return this.gb.c;
  },
  starfield(ctx, vw, vh, T, a) {
    const drift = T * 2;
    for (const s of this.ext.stars) {
      const sp = [0.4, 1.0, 2.2][s.l], W = vw + 40;
      const x = ((s.x * W - drift * sp) % W + W) % W - 20, y = s.y * vh;
      const tw = (0.55 + 0.45 * Math.sin(T * (1 + s.tw * 3) + s.tw * 20)) * a, big = s.l === 2 && s.tw > 0.8;
      ctx.fillStyle = s.l === 2 ? 'rgba(255,255,255,' + tw.toFixed(2) + ')' : s.l ? 'rgba(170,200,255,' + (tw * 0.8).toFixed(2) + ')' : 'rgba(120,140,220,' + (tw * 0.7).toFixed(2) + ')';
      ctx.fillRect(x | 0, y | 0, big ? 2 : 1, big ? 2 : 1);
    }
  },
  shotGlobe(ctx, vw, vh, T) {
    const E = this.ext, Wb = Math.ceil(vw / 2), Hb = Math.ceil(vh / 2);
    const space = 1 - prog(T, 15, 19.5);
    ctx.globalAlpha = 0.9 * space;
    ctx.drawImage(E.nebula, Math.round(-30 - T * 1.2), -14, vw + 80, vh + 40);
    ctx.globalAlpha = 1;
    this.starfield(ctx, vw, vh, T, space);
    const sx = vw * 0.14 - T * 1.5, sy = vh * 0.2;
    this.sun(ctx, sx, sy, T, space);
    const c = this.globeCam(T, Hb, Wb);
    this.navLat = c.lat0; this.navLon = c.lon0;
    const cloud = 1 - prog(T, 15.5, 19.2);
    const img = this.renderGlobe(Wb, Hb, c.cx, c.cy, c.R, c.lat0, c.lon0, T, cloud);
    ctx.drawImage(img, 0, 0, Wb, Hb, 0, 0, Wb * 2, Hb * 2);
    // satelite (generico) cruzando la orbita
    if (T > 5.5 && T < 13.5) {
      const u = prog(T, 5.5, 13.5), x = lerp(-30, vw + 30, u), y = vh * 0.28 + Math.sin(u * 3) * 10;
      px(ctx, '#C99A36', x - 3, y - 2, 6, 5); px(ctx, '#F2C14E', x - 3, y - 2, 5, 2);
      px(ctx, '#1E3A6B', x - 15, y - 1, 11, 3); px(ctx, '#1E3A6B', x + 4, y - 1, 11, 3);
      px(ctx, '#4E7ACC', x - 15, y - 1, 11, 1); px(ctx, '#4E7ACC', x + 4, y - 1, 11, 1);
      px(ctx, '#8E97AD', x - 4, y, 1, 1); px(ctx, '#8E97AD', x + 3, y, 1, 1);
      if (Math.floor(T * 3) % 2) px(ctx, '#FF4A3A', x, y - 4, 1, 2);
    }
    // la Luna pasa por delante de la camara (parallax)
    if (T > 2.4 && T < 10.5) {
      const u = prog(T, 2.4, 10.5), r = Math.round(vh * 0.10);
      const x = lerp(vw + r * 1.5, -r * 2, ease(u)), y = lerp(vh * 0.8, vh * 0.66, u);
      disc(ctx, x, y, r, '#4A4E5C'); disc(ctx, x - r * 0.18, y - r * 0.15, Math.round(r * 0.86), '#8A90A0'); disc(ctx, x - r * 0.3, y - r * 0.28, Math.round(r * 0.6), '#B4BAC6');
      for (let k = 0; k < 9; k++) {
        const a = hash(k * 3.1) * TAU, d = hash(k * 5.7) * r * 0.75, cr = 1 + Math.round(hash(k * 7) * r * 0.16);
        disc(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, cr, '#6E7484');
      }
    }
    this.flare(ctx, vw, vh, sx, sy, space * 0.9);
  },
  cloudPass(ctx, vw, vh, u) {                                  // atravesamos las nubes: oculta el cambio globo > mapa
    const peak = Math.sin(u * Math.PI);
    for (let i = 0; i < 26; i++) {
      const z = (hash(i * 4.3) + u * 1.4) % 1.4, s = 0.3 + z * z * 3.2;
      const ax = hash(i * 1.9) - 0.5, ay = hash(i * 7.3) - 0.5;
      const x = vw / 2 + ax * vw * s * 0.8, y = vh / 2 + ay * vh * s * 0.7, r = 18 * s;
      ctx.globalAlpha = clamp(peak * 1.4 * (1 - Math.abs(z - 0.7) * 0.6), 0, 1);
      for (let k = 0; k < 5; k++) disc(ctx, x + (hash(i * 11 + k) - 0.5) * r * 1.8, y + (hash(i * 13 + k) - 0.5) * r * 0.8, Math.round(r * (0.6 + hash(i + k) * 0.5)), k % 2 ? '#EEF4FA' : '#C8D6E6');
    }
    ctx.globalAlpha = 1;
    if (peak > 0.75) { ctx.fillStyle = 'rgba(238,244,250,' + ((peak - 0.75) * 3.6).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
  },
  shotMap(ctx, vw, vh, T) {
    const Wb = Math.ceil(vw / 2), Hb = Math.ceil(vh / 2);
    if (!this.mb || this.mb.c.width !== Wb || this.mb.c.height !== Hb) this.mb = makeCanvas(Wb, Hb);
    const x = this.mb.x, E = this.ext;
    const k = T < 22.6 ? kfLog(T, [[20.6, 7], [22.6, 8.6]], t => t) : kfLog(T, [[22.6, 8.6], [25.8, 130], [28.2, 1100]], t => t * t * (3 - 2 * t));
    const lat0 = kf(T, [[20.6, 23.6], [22.6, 23.0], [25.8, 20.86], [28.2, TARGET[0]]]);
    const lon0 = kf(T, [[20.6, -102.3], [22.6, -101.6], [25.8, -100.05], [28.2, TARGET[1]]]);
    this.navLat = lat0; this.navLon = lon0;
    const kc = k * Math.cos(lat0 * Math.PI / 180), cx = Wb / 2, cy = Hb / 2;
    const P = (lo, la) => [cx + (lo - lon0) * kc, cy - (la - lat0) * k];
    const path = a => { x.beginPath(); for (let i = 0; i < a.length; i += 2) { const [X, Y] = P(a[i], a[i + 1]); if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.closePath(); };
    x.fillStyle = '#081E46'; x.fillRect(0, 0, Wb, Hb);
    for (let yy = (Math.floor(T * 8) % 3); yy < Hb; yy += 3) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, yy, Wb, 1); }
    // reticula geografica
    const steps = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
    let st = steps[0]; for (const s of steps) if (s * k >= 34) st = s;
    x.fillStyle = 'rgba(78,201,240,0.16)';
    const loA = lon0 - cx / kc, loB = lon0 + cx / kc, laA = lat0 - cy / k, laB = lat0 + cy / k;
    for (let lo = Math.floor(loA / st) * st; lo <= loB; lo += st) x.fillRect(Math.round(P(lo, 0)[0]), 0, 1, Hb);
    for (let la = Math.floor(laA / st) * st; la <= laB; la += st) x.fillRect(0, Math.round(P(0, la)[1]), Wb, 1);
    // tierra firme
    for (const key of ['usca', 'cam', 'sa', 'cuba', 'hisp']) { path(GEO[key]); x.fillStyle = '#1E3430'; x.fill(); x.strokeStyle = '#35564A'; x.lineWidth = 1; x.stroke(); }
    path(GEO.mx); x.fillStyle = '#2A5A3C'; x.fill();
    if (k < 400) {                                             // relieve: manchas de sierra
      x.save(); path(GEO.mx); x.clip();
      for (let i = 0; i < 260; i++) {
        const lo = -117 + hash(i * 3.3) * 30, la = 15 + hash(i * 7.1) * 17, [X, Y] = P(lo, la), s = Math.max(1, Math.round(k * 0.12));
        x.fillStyle = hash(i) > 0.5 ? '#336A45' : '#24503A'; x.fillRect(Math.round(X), Math.round(Y), s * 2, s);
      }
      x.restore();
    }
    const pulse = 0.6 + 0.4 * Math.sin(T * 5);
    path(GEO.mx); x.setLineDash([3, 2]); x.lineDashOffset = -T * 12; x.strokeStyle = 'rgba(78,201,240,' + (0.5 + pulse * 0.5).toFixed(2) + ')'; x.lineWidth = 1; x.stroke(); x.setLineDash([]);
    // ciudad estilizada
    const cityA = prog(k, 70, 200);
    if (cityA > 0) {
      const C = E.city, bs = Math.max(1, C.step * k * 0.74);
      x.globalAlpha = cityA;
      for (const [lo, la, col] of C.blocks) {
        const [X, Y] = P(lo, la); if (X < -bs || Y < -bs || X > Wb + bs || Y > Hb + bs) continue;
        x.fillStyle = col; x.fillRect(Math.round(X - bs / 2), Math.round(Y - bs / 2), Math.ceil(bs), Math.ceil(bs));
      }
      x.strokeStyle = '#2A2E38'; x.lineWidth = Math.max(1, k * 0.0016);
      for (const [a, b, c2, d2] of C.streets) { const [X1, Y1] = P(a, b), [X2, Y2] = P(c2, d2); x.beginPath(); x.moveTo(X1, Y1); x.lineTo(X2, Y2); x.stroke(); }
      C.roads.forEach((r, j) => {
        x.strokeStyle = j === 4 ? '#C9CFDA' : '#E8C34E'; x.lineWidth = Math.max(1, k * (j === 4 ? 0.0022 : 0.003));
        x.beginPath(); for (let i = 0; i < r.length; i += 2) { const [X, Y] = P(r[i], r[i + 1]); if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke();
      });
      // zona industrial alrededor del objetivo
      for (let i = 0; i < 14; i++) {
        const [X, Y] = P(TARGET[1] + (hash(i * 2.2) - 0.5) * 0.03, TARGET[0] + (hash(i * 4.4) - 0.5) * 0.02);
        const w = Math.max(2, k * 0.004 * (1 + hash(i))), h = w * 0.6;
        x.fillStyle = '#B5BCC8'; x.fillRect(Math.round(X - w / 2), Math.round(Y - h / 2), Math.ceil(w), Math.ceil(h));
      }
      x.globalAlpha = 1;
    }
    // estado de Queretaro
    const qa = prog(T, 22.6, 23.4);
    if (qa > 0) {
      path(QRO);
      x.fillStyle = 'rgba(242,193,78,' + (0.32 * qa * (1 - cityA * 0.7) * (0.7 + pulse * 0.3)).toFixed(3) + ')'; x.fill();
      x.strokeStyle = 'rgba(242,193,78,' + (qa * (1 - cityA * 0.5)).toFixed(2) + ')'; x.lineWidth = 1; x.stroke();
    }
    // etiquetas
    const lab = (s, lo, la, col, a) => { if (a <= 0) return; const [X, Y] = P(lo, la); x.globalAlpha = a; ctext(x, s, X, Math.round(Y), 1, col); x.globalAlpha = 1; };
    lab('GOLFO DE MÉXICO', -91.2, 24.6, '#5F8AC8', 1 - prog(k, 12, 20));
    lab('OCÉANO PACÍFICO', -108.5, 16.6, '#5F8AC8', 1 - prog(k, 12, 20));
    const [cmX, cmY] = P(CDMX[1], CDMX[0]);
    if (k < 260) { x.globalAlpha = prog(T, 21.4, 22) * (1 - prog(k, 160, 260)); px(x, '#E6EAF0', cmX - 1, cmY - 1, 3, 3); text(x, 'CDMX', Math.round(cmX + 4), Math.round(cmY - 3), 1, '#A9B8D8'); x.globalAlpha = 1; }
    lab('QUERÉTARO', -99.6, 21.85, '#F2C14E', qa * (1 - prog(k, 90, 160)));
    const [qX, qY] = P(QCITY[1], QCITY[0]);
    if (T > 21.6) {                                             // ping de la ciudad
      x.fillStyle = '#FFFFFF'; x.fillRect(Math.round(qX) - 1, Math.round(qY) - 1, 3, 3);
      for (let r = 0; r < 2; r++) { const ph = (T * 0.9 + r * 0.5) % 1, rr = 3 + ph * 16; x.globalAlpha = (1 - ph) * (1 - cityA); x.strokeStyle = '#F2C14E'; x.strokeRect(Math.round(qX - rr), Math.round(qY - rr), Math.round(rr * 2), Math.round(rr * 2)); }
      x.globalAlpha = 1;
    }
    if (k > 280) {                                              // objetivo
      const [tX, tY] = P(TARGET[1], TARGET[0]), a = prog(k, 280, 420), r = 7 + 5 * Math.sin(T * 6);
      x.globalAlpha = a; x.fillStyle = '#4EC9F0';
      for (const [sx2, sy2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.fillRect(Math.round(tX + sx2 * r - (sx2 > 0 ? 4 : 0)), Math.round(tY + sy2 * r), 5, 1); x.fillRect(Math.round(tX + sx2 * r), Math.round(tY + sy2 * r - (sy2 > 0 ? 4 : 0)), 1, 5); }
      text(x, 'HARMAN', Math.round(tX + r + 5), Math.round(tY - 3), 1, '#BFF2FF');
      x.globalAlpha = 1;
    }
    ctx.drawImage(this.mb.c, 0, 0, Wb, Hb, 0, 0, Wb * 2, Hb * 2);
  },
  shotCampus(ctx, vw, vh, T) {
    const C = this.ext.campus;
    const s0 = Math.max(vw / FAC_W, vh / FAC_H) * 1.03, s1 = s0 * 2.5;
    const s = s0 * Math.pow(s1 / s0, easeIn(prog(T, 28.5, 31.4)));
    const e = ease(prog(T, 28.3, 30.4));
    let fx = lerp(FAC_W / 2, B3C[0], e), fy = lerp(FAC_H / 2, B3C[1], e);
    fx = clamp(fx, vw / 2 / s, FAC_W - vw / 2 / s); fy = clamp(fy, vh / 2 / s, FAC_H - vh / 2 / s);
    this.navLat = TARGET[0]; this.navLon = TARGET[1];
    ctx.save(); ctx.translate(Math.round(vw / 2), Math.round(vh / 2)); ctx.scale(s, s); ctx.translate(-fx, -fy);
    ctx.drawImage(C, 0, 0);
    for (let i = 0; i < 4; i++) {                              // trafico en la avenida
      const dir = i % 2 ? 1 : -1, cxp = ((T * 46 * dir + i * 170) % 640 + 640) % 640 - 40, cyp = i % 2 ? 285 : 296;
      px(ctx, '#10141F', cxp, cyp, 11, 6); px(ctx, ['#E6EAF0', '#C0392B', '#2B4E8C', '#F2C14E'][i], cxp, cyp, 10, 5); px(ctx, '#9ED6F5', cxp + (dir > 0 ? 6 : 2), cyp + 1, 2, 3);
    }
    ctx.fillStyle = 'rgba(8,16,30,0.18)';                      // sombras de nubes
    for (let i = 0; i < 3; i++) { const cxp = ((T * 22 + i * 230) % 760) - 120, cyp = 60 + i * 90; ctx.beginPath(); ctx.ellipse(cxp, cyp, 70, 30, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    // fijacion del objetivo sobre B3
    const X = vw / 2 + (300 - fx) * s, Y = vh / 2 + (165 - fy) * s, W = 160 * s, H = 88 * s;
    const lock = ease(prog(T, 29.0, 29.9)), pad = (1 - lock) * 60;
    if (T > 28.9) {
      const col = T > 29.9 && Math.floor(T * 8) % 2 ? '#FFFFFF' : '#4EC9F0', b = 12;
      for (const [qx, qy, dx, dy] of [[X - pad, Y - pad, 1, 1], [X + W + pad, Y - pad, -1, 1], [X - pad, Y + H + pad, 1, -1], [X + W + pad, Y + H + pad, -1, -1]]) {
        px(ctx, col, dx > 0 ? qx : qx - b, qy - (dy > 0 ? 0 : 2), b, 2); px(ctx, col, qx - (dx > 0 ? 0 : 2), dy > 0 ? qy : qy - b, 2, b);
      }
      if (T > 30.0) { const s2 = vw > 560 ? 2 : 1, msg = typed('OBJETIVO ADQUIRIDO', T, 30.0, 0.03); this.panel(ctx, Math.round(vw / 2 - textW('OBJETIVO ADQUIRIDO', s2) / 2 - 8), Math.round(Y + H + pad + 10), textW('OBJETIVO ADQUIRIDO', s2) + 16, 7 * s2 + 10, 1); ctext(ctx, msg, vw / 2, Math.round(Y + H + pad + 15), s2, '#BFF2FF'); }
    }
    if (T < 28.75) {                                           // barrido de escaner de entrada
      const u = prog(T, 28.2, 28.75), yy = Math.round(u * vh);
      ctx.fillStyle = '#081E46'; ctx.fillRect(0, yy, vw, vh - yy);
      px(ctx, '#BFF2FF', 0, yy - 1, vw, 2); ctx.fillStyle = 'rgba(78,201,240,0.25)'; ctx.fillRect(0, yy - 10, vw, 9);
    }
  },
  shotFacade(ctx, vw, vh, T) {
    const F = this.ext.facade;
    const s0 = Math.max(vw / FCD_W, vh / FCD_H) * 1.02;
    const s = s0 * Math.pow(16, easeIn(prog(T, 32.0, 34.95)));
    const tx = WIN[0] + WIN[2] / 2, ty = WIN[1] + WIN[3] / 2, e = ease(prog(T, 31.6, 33.9));
    let fx = lerp(FCD_W / 2, tx, e), fy = lerp(FCD_H / 2 + 10, ty, e);
    fx = clamp(fx, vw / 2 / s, FCD_W - vw / 2 / s); fy = clamp(fy, vh / 2 / s, FCD_H - vh / 2 / s);
    ctx.save(); ctx.translate(Math.round(vw / 2), Math.round(vh / 2)); ctx.scale(s, s); ctx.translate(-fx, -fy);
    ctx.drawImage(F, 0, 0);
    for (let i = 0; i < 5; i++) {                              // aves al amanecer
      const bx = ((T * 30 + i * 47) % 700) - 40, by = 40 + i * 9 + Math.sin(T * 3 + i) * 3, w = Math.floor(T * 6 + i) % 2;
      px(ctx, '#1B1E3A', bx, by, 2, 1); px(ctx, '#1B1E3A', bx + 2, by + w, 1, 1); px(ctx, '#1B1E3A', bx - 1, by + w, 1, 1);
    }
    const car = (T - 31.4) * 120 - 60;                         // un auto cruza frente al edificio
    px(ctx, '#10141F', car, 288, 30, 10); px(ctx, '#C0392B', car, 286, 28, 8); px(ctx, '#9ED6F5', car + 18, 287, 7, 4); px(ctx, '#FFF3C0', car + 27, 290, 2, 2);
    px(ctx, '#10141F', car + 4, 294, 6, 5); px(ctx, '#10141F', car + 19, 294, 6, 5);
    // la anomalia: un pulso azul dentro de la ventana iluminada
    const fl = prog(T, 32.6, 34.6) * (0.4 + 0.6 * hash(Math.floor(T * 14)));
    ctx.fillStyle = 'rgba(110,200,255,' + (0.55 * fl).toFixed(3) + ')'; ctx.fillRect(WIN[0], WIN[1], WIN[2], WIN[3]);
    ctx.restore();
    this.navLat = QCITY[0] + 0.0431; this.navLon = QCITY[1] + 0.0719;
  },
  navHUD(ctx, vw, vh, T) {
    const a = prog(T, 2.2, 3.0) * (1 - prog(T, 33.8, 34.4));
    if (a <= 0) return;
    const top = this.topY(vh), x0 = 10;
    const alt = kfLog(T, [[0, 384400], [9, 35786], [14.6, 12000], [20.6, 900], [25.8, 60], [28.2, 4.5], [31.4, 0.9], [34.6, 0.02]], t => t);
    const altS = alt >= 100 ? Math.round(alt).toString() : alt.toFixed(alt >= 10 ? 1 : 2);
    const lines = [['ANDA · NAV', '#F2C14E'], ['LAT ' + fmtDeg(this.navLat || 0, 'N', 'S'), '#BFF2FF'], ['LON ' + fmtDeg(this.navLon || 0, 'E', 'O'), '#BFF2FF'], ['ALT ' + altS + ' KM', '#8FE4FF']];
    this.panel(ctx, x0, top, 118, 46, a * 0.9);
    ctx.globalAlpha = a;
    lines.forEach(([s, c], i) => text(ctx, s, x0 + 6, top + 5 + i * 10, 1, c));
    ctx.globalAlpha = 1;
    // rotulo de fase (arriba al centro)
    let ph = null; for (const p of PHASES) if (T >= p[0]) ph = p;
    if (ph && T < 34.2) {
      const s = vw > 560 ? 2 : 1, msg = typed(ph[1], T, ph[0], 0.045), cur = msg.length < ph[1].length || Math.floor(T * 3) % 2 ? '_' : '';
      const w = textW(ph[1] + '_', s), y = top + 4;
      ctx.globalAlpha = a * (1 - prog(T - ph[0], 4.2, 5.2) * (ph[0] < 30 ? 0.6 : 0));
      px(ctx, 'rgba(3,8,22,0.62)', vw / 2 - w / 2 - 26, y - 4, w + 52, 7 * s + (ph[2] ? 20 : 8));
      px(ctx, '#4EC9F0', vw / 2 - w / 2 - 22, y + 3 * s, 14, 1); px(ctx, '#4EC9F0', vw / 2 + w / 2 + 8, y + 3 * s, 14, 1);
      ctext(ctx, msg + cur, vw / 2, y, s, '#F2F7FF');
      if (ph[2] && T > ph[0] + 0.8) ctext(ctx, typed(ph[2], T, ph[0] + 0.8, 0.025), vw / 2, y + 7 * s + 6, 1, '#8FE4FF');
      ctx.globalAlpha = 1;
    }
    // reticula central durante el acercamiento
    if (T > 15 && T < 28.2) {
      const r = 14 + 6 * Math.sin(T * 2.4), cx = vw / 2, cy = vh / 2;
      ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#BFF2FF';
      ctx.fillRect(Math.round(cx - r), Math.round(cy), 6, 1); ctx.fillRect(Math.round(cx + r - 6), Math.round(cy), 6, 1);
      ctx.fillRect(Math.round(cx), Math.round(cy - r), 1, 6); ctx.fillRect(Math.round(cx), Math.round(cy + r - 6), 1, 6);
      ctx.globalAlpha = 1;
    }
  },

  /* ============== ACTO II : capas extra sobre la cinematica original ===== */
  legacyFX(ctx, vw, vh, t) {
    if (t < 1.9) {                                             // rotulo de lugar y hora sobre el negro inicial
      const s = vw > 560 ? 2 : 1;
      ctx.globalAlpha = 1 - prog(t, 1.25, 1.85);
      ctext(ctx, typed('HARMAN · AME B3 · PISO 2', t, 0.05, 0.03), vw / 2, Math.round(vh * 0.44), s, '#F2F7FF');
      ctext(ctx, typed('08:59 A.M.', t, 0.6, 0.05), vw / 2, Math.round(vh * 0.44) + 9 * s + 6, 1, '#F2C14E');
      ctx.globalAlpha = 1;
    }
    if (t > 2.4 && t < 10.4) {                                 // polvo flotando en la luz de la manana
      const a = prog(t, 2.4, 3.4) * (1 - prog(t, 9.8, 10.4));
      ctx.fillStyle = 'rgba(255,240,205,' + (0.45 * a).toFixed(3) + ')';
      for (let i = 0; i < 42; i++) {
        const x = (hash(i * 3.1) * vw + Math.sin(t * 0.4 + i) * 14 + t * 3) % vw, y = (hash(i * 5.9) * vh * 0.8 + Math.cos(t * 0.3 + i * 2) * 10 - t * 2 + vh) % vh;
        ctx.fillRect(x | 0, y | 0, 1, 1);
      }
    }
    if (t > 8.6 && t < 10) {                                   // suspenso: las luces parpadean antes de la anomalia
      const k = prog(t, 8.6, 9.7), on = hash(Math.floor(t * 15)) > 0.55;
      ctx.fillStyle = 'rgba(2,4,14,' + ((on ? 0.42 : 0.12) * k + k * 0.15).toFixed(3) + ')';
      ctx.fillRect(0, 0, vw, vh);
    }
    if (t > 33.4 && t < 45) {                                  // estelas de velocidad en el universo digital
      const a = prog(t, 33.4, 34.4) * (1 - prog(t, 44.4, 45));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const sp = 0.6 + hash(i * 2.3) * 1.2, q = (hash(i * 7.7) + t * sp * 0.35) % 1;
        const x = hash(i * 4.1) * vw, y = (1 - q) * (vh + 60) - 30, L = 10 + hash(i) * 26;
        ctx.fillStyle = 'rgba(120,200,255,' + (0.22 * a).toFixed(3) + ')'; ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(L));
      }
      ctx.restore();
    }
  },

  /* ============================ ACTO III : EL EQUIPO (80 – 118 s) ===== */
  nexus(ctx, vw, vh, T, o) {                                   // sala de enlace: el punto de reunion del equipo
    const hz = o.hz, pan = o.pan || 0, [X0, Y0, X1, Y1] = o.rect || [0, 0, vw, vh];
    let g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#02040C'); g.addColorStop(1, '#0B1230');
    ctx.fillStyle = g; ctx.fillRect(X0, Y0, X1 - X0, hz - Y0);
    for (let i = Math.floor(X0 / 32) * 32 - 64; i < X1 + 64; i += 32) {
      const xx = Math.round(i + (pan % 32));
      px(ctx, '#0E1838', xx, Y0, 1, hz - Y0);
      if (hash(i * 0.7) > 0.55) { const yy = (hash(i * 3.3) * hz + T * 26) % hz; px(ctx, 'rgba(78,201,240,0.28)', xx, yy, 1, 10); }
    }
    for (let j = 22; j < hz; j += 26) px(ctx, '#0A1330', X0, j, X1 - X0, 1);
    // portal circular y los cinco nucleos (continuidad con el universo digital)
    const pcx = vw / 2 + pan * 0.4, pcy = hz - vh * 0.19, pr = vh * 0.24, ring = o.ring === undefined ? 0.5 : o.ring;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(pcx, pcy, 2, pcx, pcy, pr * 1.3);
    rg.addColorStop(0, 'rgba(120,200,255,' + (0.05 + ring * 0.35).toFixed(3) + ')'); rg.addColorStop(0.7, 'rgba(60,100,255,' + (0.04 + ring * 0.1).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(pcx - pr * 1.3, pcy - pr * 1.3, pr * 2.6, pr * 2.6);
    const n = 120;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, w = 0.5 + 0.5 * Math.sin(a * 3 - T * 2.2);
      ctx.fillStyle = w > 0.8 ? '#FFFFFF' : w > 0.4 ? '#6FD0FF' : '#2E5AC8';
      ctx.globalAlpha = 0.35 + ring * 0.65;
      ctx.fillRect(Math.round(pcx + Math.cos(a) * pr), Math.round(pcy + Math.sin(a) * pr * 0.96), 2, 2);
    }
    ctx.globalAlpha = 1; ctx.restore();
    for (let i = 0; i < 5; i++) {
      const a = T * 0.5 + i / 5 * TAU, x = pcx + Math.cos(a) * pr * 1.18, y = pcy + Math.sin(a) * pr * 0.32 - 4, s = Math.sin(a) > 0 ? 1 : 0.7;
      for (let yy = -6; yy <= 6; yy++) { const hw = Math.round((6 - Math.abs(yy)) * 0.6 * s); px(ctx, CORE_COL[i], x - hw, y + yy, hw * 2 + 1, 1); }
    }
    // piso pulido con reticula en perspectiva
    g = ctx.createLinearGradient(0, hz, 0, vh);
    g.addColorStop(0, '#0A1236'); g.addColorStop(1, '#04071A');
    ctx.fillStyle = g; ctx.fillRect(X0, hz, X1 - X0, Y1 - hz);
    ctx.fillStyle = 'rgba(78,201,240,0.18)';
    for (let k = 0; k < 9; k++) { const q = k / 9, y = hz + q * q * (vh - hz); ctx.fillRect(X0, Math.round(y), X1 - X0, 1); }
    for (let k = -14; k <= 14; k++) for (let s = 0; s < 26; s++) { const q = s / 26; ctx.fillRect(Math.round(pcx + k * (6 + q * q * 70)), Math.round(hz + q * q * (vh - hz)), 1, 1); }
    // plataforma
    const ex = vw / 2 + pan * 0.15, ey = o.py, rx = Math.min(vw * 0.42, 300), ry = rx * 0.13;
    ctx.fillStyle = 'rgba(8,16,48,0.85)'; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fill();
    for (const [rr, col] of [[1, '#4EC9F0'], [0.72, 'rgba(78,201,240,0.45)']]) {
      const m = Math.floor(rx * rr * 0.9);
      for (let i = 0; i < m; i++) { if ((i + Math.floor(T * 14)) % 7 === 0) continue; const a = i / m * TAU; ctx.fillStyle = col; ctx.fillRect(Math.round(ex + Math.cos(a) * rx * rr), Math.round(ey + Math.sin(a) * ry * rr), 2, 1); }
    }
    // particulas de datos que suben
    for (let i = 0; i < 46; i++) {
      const q = (hash(i * 2.7) + T * (0.05 + hash(i) * 0.08)) % 1, x = hash(i * 5.1) * vw, y = vh - q * vh * 1.05;
      ctx.fillStyle = i % 4 ? 'rgba(143,228,255,' + (0.5 * (1 - q)).toFixed(2) + ')' : 'rgba(242,193,78,' + (0.5 * (1 - q)).toFixed(2) + ')';
      ctx.fillRect(Math.round(x + Math.sin(T + i) * 6), Math.round(y), 1, i % 5 ? 1 : 2);
    }
    (o.lights || []).forEach(([lx, col, a, w]) => this.cone(ctx, lx, ey, col, a, w || 38));
  },
  cone(ctx, x, floorY, col, a, w) {                            // cono de luz cenital
    if (a <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.globalAlpha = a * 0.32;
    ctx.beginPath(); ctx.moveTo(x - 6, 0); ctx.lineTo(x + 6, 0); ctx.lineTo(x + w, floorY); ctx.lineTo(x - w, floorY); ctx.fill();
    ctx.globalAlpha = a * 0.5; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(x, floorY, w * 0.9, w * 0.14, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = a; px(ctx, '#FFFFFF', x - 7, 0, 14, 3);
    ctx.restore();
  },
  backlight(ctx, x, y, col, a, r) {
    if (a <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  },
  actTeam(ctx, vw, vh, T) {
    const hz = Math.round(vh * 0.56), py = Math.round(vh * 0.86);
    if (T < CREW_T[0]) this.teamIntro(ctx, vw, vh, T, hz, py);
    else if (T < HERO_T) { const i = T < CREW_T[1] ? 0 : T < CREW_T[2] ? 1 : 2; this.crewShot(ctx, vw, vh, T, i, hz, py); }
    else if (T < ALL_T) this.heroShot(ctx, vw, vh, T, hz, py);
    else this.groupShot(ctx, vw, vh, T, hz, py);
  },
  teamIntro(ctx, vw, vh, T, hz, py) {
    const u = T - T_TEAM, z = 1 + 0.1 * ease(prog(u, 0.8, 4));
    const on = k => prog(u, 0.7 + k * 0.4, 0.78 + k * 0.4) * (k < 3 && u > 0.7 + k * 0.4 && u < 0.86 + k * 0.4 && hash(Math.floor(T * 30)) > 0.5 ? 0.4 : 1);
    const L = [[vw * 0.22, '#7FDCFF', on(0)], [vw * 0.78, '#7FDCFF', on(1)], [vw * 0.5 - vw * 0.15, '#7FDCFF', on(2) * 0.6], [vw / 2, '#FFFFFF', on(3)]];
    ctx.save(); ctx.translate(vw / 2, py); ctx.scale(z, z); ctx.translate(-vw / 2, -py);
    this.nexus(ctx, vw, vh, T, { hz, py, ring: 0.2 + 0.3 * on(3), lights: L });
    ctx.fillStyle = 'rgba(0,0,0,' + (0.55 * (1 - prog(u, 0.6, 2.2))).toFixed(3) + ')'; ctx.fillRect(-40, -40, vw + 80, vh + 80);
    // el operador cae desde el universo digital
    const land = 0.45, sc = 2, x = vw / 2;
    if (u < land) {
      const e = u / land, y = lerp(-60, py, e * e);
      this.putChar(ctx, this.spr(this.id, 0, 'tumble', Math.floor(T * 12) % 8), x, y, sc);
    } else {
      let spr;
      if (u < 0.9) spr = this.spr(this.id, 0, 'jump', 5);
      else if (u < 1.25) spr = this.spr(this.id, 0, 'jump', 0);
      else { const d = u < 1.9 ? 0 : u < 2.5 ? 1 : u < 3.1 ? 7 : 0; spr = this.spr(this.id, d, 'idle', Math.floor(T * 7) % 8); }
      this.putReflect(ctx, spr, x, py, sc, 0.14);
      this.putChar(ctx, spr, x, py, sc);
      if (u < land + 1.2) {                                    // onda del aterrizaje
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          const q = prog(u, land + k * 0.12, land + 0.9 + k * 0.12); if (q <= 0 || q >= 1) continue;
          const rr = easeOut(q) * vw * 0.4, m = Math.floor(rr);
          ctx.fillStyle = 'rgba(150,230,255,' + (1 - q).toFixed(3) + ')';
          for (let i = 0; i < m; i++) { const a = i / m * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(py + Math.sin(a) * rr * 0.13), 2, 1); }
        }
        ctx.restore();
      }
    }
    ctx.restore();
  },
  /* entrada individual de cada miembro del equipo */
  crewShot(ctx, vw, vh, T, i, hz, py) {
    const id = this.others[i]; if (!id) return;
    const u = T - CREW_T[i], def = byId(id), acc = def.accent, st = crewOf(id, i), R = CREW_REV;
    const frame = [{ x: 0.5, pan: 0 }, { x: 0.38, pan: 40 }, { x: 0.62, pan: -40 }][i];
    const pan = frame.pan * (1 - u / 7) - frame.pan / 2;
    const z = 1 + 0.07 * (u / 7) + (u > R && u < R + 0.5 ? 0.05 * (1 - (u - R) / 0.5) : 0);
    const x = vw * frame.x, sc = 2, revealed = u >= R, fz = u >= R && u < R + 0.5;
    const lightA = prog(u, 0.2, 0.9) * (st.fx === 'run' ? 0.6 : 1);
    ctx.save(); ctx.translate(x, py); ctx.scale(z, z); ctx.translate(-x, -py);
    this.nexus(ctx, vw, vh, T, { hz, py, pan, ring: revealed ? 0.7 : 0.25, lights: [[x, acc, lightA * (revealed ? 1 : 0.5), 46]] });
    ctx.fillStyle = 'rgba(0,0,0,' + (revealed ? 0.12 : 0.42).toFixed(2) + ')'; ctx.fillRect(-40, -40, vw + 80, vh + 80);
    this.backlight(ctx, x, py - 120, acc, revealed ? 0.35 + 0.1 * Math.sin(T * 3) : prog(u, 1.4, R) * 0.25, 150);
    // sprite que corresponde a este instante
    let spr, cx = x, cy = py;
    if (!revealed) {
      if (st.fx === 'run') {
        const q = prog(u, 0.5, 2.4);
        cx = lerp(vw + 70, x, easeOut(q));
        spr = q < 1 ? this.spr(id, 6, 'run', Math.floor(u * 15) % 8) : this.spr(id, 6, 'idle', 0);
      } else spr = this.spr(id, 0, 'idle', Math.floor(T * 7) % 8);
      if (st.fx === 'solar') cy = py - (1 - easeIn(prog(u, 1.5, R))) * 170;
      if (st.fx === 'beam') cy = py - (1 - ease(prog(u, 0.4, R))) * 90;
    } else if (fz) spr = this.spr(id, 0, 'idle', 0);
    else { const [an, f] = animAt(st.anim, u - R - 0.5); spr = this.spr(id, 0, an, f); }
    this.crewFX(ctx, vw, vh, T, u, st.fx, id, cx, cy, acc, spr, 'pre');
    if (!revealed) {
      if (st.fx === 'blocks') this.blockBuild(ctx, id, cx, cy, sc, u, acc);
      else if (st.fx === 'link') {
        const q = prog(u, 1.9, R), top = cy - GROUND * sc, hgt = 128 * sc;
        ctx.save(); ctx.beginPath(); ctx.rect(cx - 100, top, 200, hgt * q); ctx.clip();
        this.putSil(ctx, spr, cx + (hash(Math.floor(T * 30)) - 0.5) * 4 * (1 - q), cy, sc, acc, 1);
        ctx.restore();
        if (q > 0 && q < 1) px(ctx, '#FFFFFF', cx - 60, top + hgt * q, 120, 2);
      } else {
        const a = st.fx === 'leaves' ? prog(u, 0.3, 2.4) : st.fx === 'run' ? 1 : prog(u, 0.2, 0.8);
        this.putSil(ctx, spr, cx, cy, sc, acc, a);
      }
    } else {
      this.putReflect(ctx, spr, cx, py, sc, 0.16);
      this.putChar(ctx, spr, cx, py, sc);
      if (u < R + 0.16) { ctx.globalAlpha = 1 - (u - R) / 0.16; ctx.drawImage(this.sil(spr, '#FFFFFF'), Math.round(cx - 48 * sc), Math.round(py - GROUND * sc), 96 * sc, 128 * sc); ctx.globalAlpha = 1; }
    }
    this.crewFX(ctx, vw, vh, T, u, st.fx, id, cx, cy, acc, spr, 'post');
    ctx.restore();
    if (fz) this.freezeFX(ctx, vw, vh, T, u - R, acc);
  },
  blockBuild(ctx, id, x, y, sc, u, acc) {                      // ATLAS: se ensambla bloque a bloque
    const key = id + ':blk';
    if (!this.blk || this.blk.key !== key) this.blk = { key, sh: shards(this.spr(id, 0, 'idle', 0), 3, 900) };
    const top = y - GROUND * sc, left = x - 48 * sc;
    for (const s of this.blk.sh) {
      const t0 = 0.5 + s.dl * 5 + (1 - (s.dy + 64) / 128) * 0.9, q = prog(u, t0, t0 + 0.45);
      if (q <= 0) continue;
      const tx = left + (s.dx + 48) * sc, ty = top + (s.dy + 64) * sc, e = easeOut(q);
      const fx = tx + (s.k - 0.5) * 160 * (1 - e), fy = ty - 120 * (1 - e);
      ctx.globalAlpha = 0.4 + e * 0.6;
      px(ctx, q < 1 ? (s.k > 0.6 ? '#FFFFFF' : acc) : '#07080F', fx, fy, 3 * sc, 3 * sc);
    }
    ctx.globalAlpha = 1;
  },
  crewFX(ctx, vw, vh, T, u, fx, id, x, y, acc, spr, layer) {
    const R = CREW_REV, cyc = y - 64;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (fx === 'leaves' && layer === 'post') {                 // IRIS: hojas de energia en espiral
      for (let i = 0; i < 44; i++) {
        let a = hash(i * 3.1) * TAU + u * (1.6 + hash(i) * 1.4), r = 30 + hash(i * 7.3) * 40, yy = cyc + 70 - ((hash(i * 2.2) * 140 + u * 40) % 150);
        if (u > R) { const b = (u - R) * 2.4; r += b * 140; a += b; }
        const al = u > R ? Math.max(0, 1 - (u - R) / 1.2) : prog(u, 0.3, 1.2);
        ctx.globalAlpha = al; ctx.fillStyle = i % 3 ? acc : '#E8FFB0';
        ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(yy + Math.sin(a) * r * 0.25), 2, 1);
      }
    }
    if (fx === 'solar') {                                      // NOVA: rayo solar y aterrizaje
      if (layer === 'pre' && u < R + 0.6) {
        const w = u < R ? lerp(2, 44, prog(u, 1.2, R)) : 44 * (1 - (u - R) / 0.6);
        const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
        g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(0.5, 'rgba(255,236,170,' + (u < R ? 0.55 * prog(u, 1.0, 1.6) : 0.7).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g; ctx.fillRect(x - w, -20, w * 2, y + 20);
      }
      if (layer === 'post' && u > R) {
        const q = prog(u, R, R + 1.2);
        for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI + Math.PI, L = 60 + q * 200; ctx.globalAlpha = (1 - q) * 0.35; ctx.fillStyle = '#FFD27A'; for (let s = 10; s < L; s += 3) ctx.fillRect(Math.round(x + Math.cos(a) * s), Math.round(cyc + Math.sin(a) * s * 0.9), 2, 2); }
      }
    }
    if (fx === 'beam' && layer === 'pre' && u < R + 0.8) {      // MAGNUS: haz de la flota
      const w = 30 + Math.sin(T * 8) * 3, al = u < R ? prog(u, 0.2, 0.7) * 0.45 : 0.45 * (1 - (u - R) / 0.8);
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, 'rgba(80,120,255,0)'); g.addColorStop(0.5, 'rgba(170,200,255,' + al.toFixed(2) + ')'); g.addColorStop(1, 'rgba(80,120,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - w, -20, w * 2, y + 20);
      for (let i = 0; i < 18; i++) { const q = (hash(i * 4.4) + u * 0.6) % 1; ctx.fillStyle = 'rgba(220,235,255,' + (al * 1.6).toFixed(2) + ')'; ctx.fillRect(Math.round(x + (hash(i) - 0.5) * w * 1.6), Math.round(y - q * 240), 1, 4); }
    }
    if (fx === 'link' && layer === 'pre' && u < R + 0.4) {     // LYRA: lineas de enlace que convergen
      const q = prog(u, 0.4, 1.9), al = u < R ? 1 : 1 - (u - R) / 0.4;
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU + 0.3, sx = x + Math.cos(a) * vw * 0.7, sy = cyc + Math.sin(a) * vh * 0.7, n = 60;
        ctx.fillStyle = k % 2 ? acc : '#BFF2FF'; ctx.globalAlpha = al * 0.8;
        for (let s = 0; s < n * q; s++) if ((s + Math.floor(T * 30)) % 4 < 2) ctx.fillRect(Math.round(lerp(sx, x, s / n)), Math.round(lerp(sy, cyc, s / n)), 2, 2);
      }
    }
    if (fx === 'run' && layer === 'pre' && u < R) {            // DANTE: polvo al correr y derrapar
      for (let i = 0; i < 16; i++) {
        const t0 = 0.5 + i * 0.12, q = prog(u, t0, t0 + 0.7); if (q <= 0 || q >= 1) continue;
        const bx = lerp(vw + 70, vw * 0.38, easeOut(prog(t0, 0.5, 2.4))) + 18 + q * 20;
        disc(ctx, bx, y - 4 - q * 10, Math.round(3 + q * 5), 'rgba(217,178,122,' + (0.4 * (1 - q)).toFixed(2) + ')');
      }
    }
    if (fx === 'run' && layer === 'post' && u > R + 0.3) {     // mapa holografico que se despliega
      const q = ease(prog(u, R + 0.3, R + 1.2)), w = 150 * q, h = 80 * q, mx2 = x + 70, my = cyc - 60;
      ctx.globalAlpha = 0.5; ctx.fillStyle = 'rgba(78,201,240,0.12)'; ctx.fillRect(mx2, my, w, h);
      ctx.fillStyle = '#4EC9F0';
      for (let k = 0; k <= 6; k++) { ctx.fillRect(Math.round(mx2 + k * w / 6), my, 1, h); }
      for (let k = 0; k <= 4; k++) { ctx.fillRect(mx2, Math.round(my + k * h / 4), w, 1); }
      if (q > 0.9) { ctx.fillStyle = '#F2C14E'; for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(mx2 + w * (0.2 + k * 0.2)), Math.round(my + h * (0.3 + hash(k) * 0.5)), 3, 3); }
    }
    if (layer === 'post' && u > R && u < R + 1.0 && fx !== 'solar') {   // anillo de revelacion
      const q = prog(u, R, R + 1.0), rr = easeOut(q) * 180, m = Math.floor(rr * 1.2);
      ctx.globalAlpha = 1 - q; ctx.fillStyle = acc;
      for (let k = 0; k < m; k++) { const a = k / m * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.16), 2, 1); }
    }
    ctx.restore();
  },
  freezeFX(ctx, vw, vh, T, v, acc) {                           // congelamiento breve: lineas de velocidad y franjas
    const a = 1 - prog(v, 0.32, 0.5);
    ctx.save(); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const y = hash(i * 3.7) * vh, L = 40 + hash(i * 1.3) * 160, x = ((hash(i * 9.1) * vw + v * 900) % (vw + L)) - L;
      ctx.fillStyle = i % 3 ? acc : '#FFFFFF'; ctx.globalAlpha = a * 0.35;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.22); ctx.fillRect(0, 0, L, 1); ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
    const b = Math.round(vh * 0.06);
    px(ctx, '#000', 0, 0, vw, b); px(ctx, '#000', 0, vh - b, vw, b);
    px(ctx, acc, 0, b, vw, 2); px(ctx, acc, 0, vh - b - 2, vw, 2);
    ctx.restore();
  },
  heroShot(ctx, vw, vh, T, hz, py) {
    const u = T - HERO_T, x = vw / 2, sc = 2, z = 1 + 0.06 * ease(prog(u, 0, 5));
    ctx.save(); ctx.translate(x, py); ctx.scale(z, z); ctx.translate(-x, -py);
    const light = prog(u, 0.15, 0.25);
    this.nexus(ctx, vw, vh, T, { hz, py, ring: 0.3 + 0.5 * prog(u, 2.0, 2.6), lights: [[x, '#FFFFFF', light, 50]] });
    ctx.fillStyle = 'rgba(0,0,0,' + (0.6 - 0.35 * prog(u, 2.0, 2.6)).toFixed(3) + ')'; ctx.fillRect(-40, -40, vw + 80, vh + 80);
    this.cone(ctx, x, py, '#FFFFFF', light * 0.8, 50);
    // pilar de luz y anillos de los cinco nucleos
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const q = prog(u, 0.9 + i * 0.1, 1.6 + i * 0.1); if (q <= 0) continue;
      const a0 = T * 2.2 + i * TAU / 5, ry = 10 + i * 2, yy = py - 10 - ((u * 30 + i * 22) % 110);
      ctx.fillStyle = CORE_COL[i]; ctx.globalAlpha = q * 0.85;
      for (let k = 0; k < 40; k++) { const a = a0 + k / 40 * TAU * 0.6; ctx.fillRect(Math.round(x + Math.cos(a) * 46), Math.round(yy + Math.sin(a) * ry * 0.4), 2, 1); }
    }
    ctx.restore();
    // giro en tornamesa (8 direcciones) y celebracion
    let spr;
    if (u < 0.3) spr = this.spr(this.id, 0, 'idle', Math.floor(T * 7) % 8);
    else if (u < 2.1) spr = this.spr(this.id, [0, 1, 2, 3, 4, 5, 6, 7, 0][Math.min(8, Math.floor((u - 0.3) / 0.2))], 'idle', 0);
    else { const [an, f] = animAt('celebrate', u - 2.2); spr = this.spr(this.id, 0, an, f); }
    this.backlight(ctx, x, py - 110, '#7FDCFF', 0.25 + 0.2 * prog(u, 2.0, 2.4), 160);
    this.putReflect(ctx, spr, x, py, sc, 0.16);
    this.putChar(ctx, spr, x, py, sc);
    ctx.restore();
    // interfaz de sincronizacion (sin nombres)
    const s = vw > 560 ? 2 : 1, top = Math.round(vh * 0.38), lx = Math.max(12, Math.round(vw * 0.06));
    if (u > 0.4) {
      const pct = Math.round(100 * ease(prog(u, 0.4, 1.6)));
      ctx.globalAlpha = 1 - prog(u, 4.4, 5);
      this.panel(ctx, lx - 8, top - 8, textW('OPERADOR CONFIRMADO', s) + 16, 7 * s + 36, 1 - prog(u, 4.4, 5));
      ctx.globalAlpha = 1 - prog(u, 4.4, 5);
      text(ctx, 'SINCRONIZACIÓN ' + pct + '%', lx, top, 1, '#8FE4FF');
      const bw = 140; px(ctx, '#0A1838', lx, top + 10, bw, 4); px(ctx, '#4EC9F0', lx, top + 10, bw * pct / 100, 4);
      if (u > 1.7) text(ctx, typed('OPERADOR CONFIRMADO', T, HERO_T + 1.7, 0.03), lx, top + 20, s, '#F2C14E');
      ctx.globalAlpha = 1;
    }
  },
  groupShot(ctx, vw, vh, T, hz, py) {
    const u = T - ALL_T, sc = 2;
    const Z = lerp(1, 0.66, ease(prog(u, 0.6, 6.2))), px0 = vw / 2, py0 = py;
    const team = [this.others[0], this.id, this.others[1], this.others[2]].filter(Boolean);
    const sp = Math.min(118, vw * 0.21), n = team.length;
    ctx.save(); ctx.translate(px0, py0); ctx.scale(Z, Z); ctx.translate(-px0, -py0);
    const ringOpen = prog(u, 6.3, 7.8);
    const lights = team.map((id, k) => [px0 + (k - (n - 1) / 2) * sp, id === this.id ? '#FFFFFF' : byId(id).accent, prog(u, 0.1 + k * 0.08, 0.2 + k * 0.08), 40]);
    const rect = [px0 - vw / 2 / Z - 4, py0 - py0 / Z - 4, px0 + vw / 2 / Z + 4, py0 + (vh - py0) / Z + 4];
    this.nexus(ctx, vw, vh, T, { hz, py, rect, ring: 0.6 + ringOpen * 0.4, lights });
    // rayos desde el portal
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pcx = vw / 2, pcy = hz - vh * 0.19;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU + T * 0.15, L = vh * (0.5 + ringOpen);
      ctx.globalAlpha = 0.05 + ringOpen * 0.12; ctx.fillStyle = k % 2 ? '#7FDCFF' : '#F2C14E';
      ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(pcx + Math.cos(a) * L, pcy + Math.sin(a) * L); ctx.lineTo(pcx + Math.cos(a + 0.07) * L, pcy + Math.sin(a + 0.07) * L); ctx.fill();
    }
    ctx.restore();
    // el equipo reunido
    const order = team.map((id, k) => k).sort((a, b) => (team[a] === this.id) - (team[b] === this.id));
    for (const k of order) {
      const id = team[k], cx = px0 + (k - (n - 1) / 2) * sp, cy = py + (id === this.id ? 8 : 0);
      const ci = this.others.indexOf(id), an = id === this.id ? 'celebrate' : crewOf(id, ci).anim;
      const turn = prog(u, 6.2 + k * 0.14, 6.25 + k * 0.14) > 0;
      let spr;
      if (turn) spr = this.spr(id, 4, 'idle', Math.floor(T * 7) % 8);
      else { const [a, f] = animAt(an, u - 0.6 - k * 0.3); spr = this.spr(id, 0, a, f); }
      this.putReflect(ctx, spr, cx, cy, sc, 0.15);
      this.backlight(ctx, cx, cy - 110, id === this.id ? '#BFF2FF' : byId(id).accent, 0.16, 110);
      this.putChar(ctx, spr, cx, cy, sc);
    }
    ctx.restore();
    if (ringOpen > 0) { ctx.fillStyle = 'rgba(220,245,255,' + (ringOpen * ringOpen * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
  },

  /* ================= ACTO IV : UN MUNDO POR DESCUBRIR (118 – 153 s) ==== */
  actWorld(ctx, vw, vh, T) {
    if (T < 124.4) this.wTour(ctx, vw, vh, T);
    else if (T < 128.8) this.wTerminals(ctx, vw, vh, T);
    else if (T < 133.6) this.wDoor(ctx, vw, vh, T);
    else if (T < 140.6) this.wGames(ctx, vw, vh, T);
    else if (T < 147.4) this.wMap(ctx, vw, vh, T);
    else if (T < 151.0) this.wSecret(ctx, vw, vh, T);
    else this.wSave(ctx, vw, vh, T);
    this.sysLog(ctx, vw, vh, T);
  },
  sysLog(ctx, vw, vh, T) {                                     // mensajes de sistema en la esquina
    const LOG = [[118.6, '> ESCANEO DE PLANTA INICIADO'], [121.4, '> ZONA 02 MAPEADA'], [124.8, '> TERMINAL 01 ... EN LÍNEA'],
      [125.55, '> TERMINAL 02 ... EN LÍNEA'], [126.3, '> TERMINAL 03 ... EN LÍNEA'], [127.05, '> TERMINAL 04 ... EN LÍNEA'],
      [129.2, '> VALIDANDO CREDENCIALES...'], [131.1, '> ACCESO 01: DESBLOQUEADO'], [133.7, '> CARGANDO DESAFÍOS...'],
      [140.8, '> MAPA ACTUALIZADO'], [145.7, '> SEÑAL DESCONOCIDA DETECTADA'], [147.5, '> ACCESO DENEGADO · NIVEL ???'],
      [151.1, '> PUNTO DE GUARDADO ENCONTRADO']];
    const live = LOG.filter(([at]) => T >= at && T < at + 3.6).slice(-3);
    const top = this.topY(vh);
    live.forEach(([at, s], i) => {
      ctx.globalAlpha = 1 - prog(T, at + 3.0, at + 3.6);
      const col = s.indexOf('DENEGADO') > 0 || s.indexOf('DESCONOCIDA') > 0 ? '#FF6A5A' : s.indexOf('LÍNEA') > 0 || s.indexOf('DESBLOQ') > 0 ? '#7BE08A' : '#8FE4FF';
      px(ctx, 'rgba(4,10,26,0.7)', 8, top + i * 11 - 2, textW(s, 1) + 8, 11);
      text(ctx, typed(s, T, at, 0.02), 12, top + i * 11, 1, col);
    });
    ctx.globalAlpha = 1;
  },
  zoneBanner(ctx, vw, vh, T, at, main) {                       // "nueva zona descubierta" al estilo clasico
    if (T < at || T > at + 3.8) return;
    const s = vw > 560 ? 2 : 1, w = Math.max(textW(main, s), textW('★ NUEVA ZONA DESCUBIERTA', 1)) + 24, h = 7 * s + 26;
    const x = Math.round(lerp(-w - 10, 14, easeOut(prog(T, at, at + 0.35))) - easeIn(prog(T, at + 3.3, at + 3.8)) * (w + 30));
    const y = Math.round(vh * 0.6);
    this.panel(ctx, x, y, w, h, 1, '#F2C14E');
    text(ctx, '★ NUEVA ZONA DESCUBIERTA', x + 10, y + 6, 1, '#F2C14E');
    text(ctx, main, x + 10, y + 16, s, '#F2F7FF');
    px(ctx, '#4EC9F0', x + 10, y + h - 4, (w - 20) * ease(prog(T, at + 0.3, at + 1.1)), 1);
  },
  wTour(ctx, vw, vh, T) {                                      // recorrido aereo por la planta real del juego
    const I = this.game.interior && this.game.interior.ready && this.game.interior.base;
    px(ctx, '#05071A', 0, 0, vw, vh);
    if (I) {
      const A = T < 121.2, u = A ? prog(T, 118, 121.2) : prog(T, 121.2, 124.4), e = ease(u);
      const z = A ? lerp(1.55, 1.25, e) : lerp(1.2, 1.6, e);
      const cx = A ? lerp(260, 620, e) : lerp(1080, 1400, e), cy = A ? lerp(340, 560, e) : lerp(620, 820, e);
      const w = vw / z, h = vh / z, sx = clamp(cx - w / 2, 0, I.width - w), sy = clamp(cy - h / 2, 0, I.height - h);
      ctx.drawImage(I, sx, sy, w, h, 0, 0, vw, vh);
      if (T > 120.85 && T < 121.55) {                          // barrido rapido entre zonas
        const q = 1 - Math.abs(prog(T, 120.85, 121.55) * 2 - 1), F = this.fxA;
        if (F.c.width !== vw || F.c.height !== vh) { F.c.width = this.fxB.c.width = vw; F.c.height = this.fxB.c.height = vh; }
        F.x.globalCompositeOperation = 'copy'; F.x.drawImage(ctx.canvas, 0, 0);
        ctx.globalAlpha = 0.3; for (let k = 1; k < 6; k++) ctx.drawImage(F.c, -k * q * 22, 0); ctx.globalAlpha = 1;
      }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';     // luz de la manana que barre la escena
    const sw = ((T - 118) * 0.32) % 1, bx = lerp(-vw * 0.6, vw * 1.2, sw);
    ctx.globalAlpha = 0.10; ctx.fillStyle = '#BFE6FF';
    ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 60, 0); ctx.lineTo(bx - 120, vh); ctx.lineTo(bx - 180, vh); ctx.fill();
    ctx.restore();
    const b = 14, top = Math.round(vh * 0.07) + 4, bot = vh - Math.round(vh * 0.07) - 4;   // marco de camara de reconocimiento
    for (const [qx, qy, dx, dy] of [[6, top, 1, 1], [vw - 6, top, -1, 1], [6, bot, 1, -1], [vw - 6, bot, -1, -1]]) {
      px(ctx, '#BFF2FF', dx > 0 ? qx : qx - b, qy - (dy > 0 ? 0 : 1), b, 1); px(ctx, '#BFF2FF', qx - (dx > 0 ? 0 : 1), dy > 0 ? qy : qy - b, 1, b);
    }
    if (Math.floor(T * 2) % 2) px(ctx, '#FF4A3A', vw - 40, top + 6, 4, 4);
    text(ctx, 'SCAN', vw - 33, top + 5, 1, '#BFF2FF');
    this.zoneBanner(ctx, vw, vh, T, 118.8, 'PLANTA HARMAN · AME B3');
    this.zoneBanner(ctx, vw, vh, T, 121.7, 'COMEDOR Y SERVICIOS');
  },
  wTerminals(ctx, vw, vh, T) {                                 // terminales despertando y sistemas cobrando vida
    const u = T - 124.4, fy = Math.round(vh * 0.74), cam = lerp(-20, 170, ease(prog(u, 0, 4.4))) - (vw - 640) / 2;
    let g = ctx.createLinearGradient(0, 0, 0, fy);
    g.addColorStop(0, '#03050F'); g.addColorStop(1, '#0B1230');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, fy);
    g = ctx.createLinearGradient(0, fy, 0, vh); g.addColorStop(0, '#0A1236'); g.addColorStop(1, '#04071A');
    ctx.fillStyle = g; ctx.fillRect(0, fy, vw, vh - fy);
    const TB = k => 124.7 + k * 0.75;
    for (let k = 0; k < 6; k++) {                              // luces del techo
      const X = 15 + k * 150 - cam, on = T > TB(k) - 0.2;
      px(ctx, '#1A2238', X - 30, 0, 60, 5);
      if (on) { px(ctx, '#E6EEFF', X - 26, 5, 52, 2); this.cone(ctx, X, fy, 'rgba(160,200,255,1)', 0.35, 70); }
    }
    for (let k = 0; k < 6; k++) {                              // racks de servidores
      const X = 90 + k * 150 - cam, on = T > TB(k);
      px(ctx, '#070A14', X - 18, fy - 128, 36, 128); px(ctx, '#141C30', X - 16, fy - 126, 32, 124);
      for (let r = 0; r < 12; r++) {
        px(ctx, '#0C1222', X - 14, fy - 122 + r * 10, 28, 8);
        if (on) for (let l = 0; l < 4; l++) if (hash(r * 7 + l * 3 + k * 11 + Math.floor(T * (3 + l))) > 0.45) px(ctx, l % 3 ? '#7BE08A' : '#4EC9F0', X - 12 + l * 3, fy - 120 + r * 10, 1, 1);
      }
    }
    // trazas de circuito por el piso: el pulso viaja de una terminal a la siguiente
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const yy of [fy + 12, fy + 22]) {
      px(ctx, 'rgba(78,201,240,0.18)', 0, yy, vw, 1);
      for (let k = 0; k < 6; k++) {
        const q = prog(T, TB(k) + 1.15, TB(k) + 1.9); if (q <= 0 || q >= 1) continue;
        const X = 165 + k * 150 - cam + q * 150;
        for (let s = 0; s < 14; s++) px(ctx, 'rgba(143,228,255,' + (1 - s / 14).toFixed(2) + ')', X - s * 2, yy, 2, 1);
      }
    }
    ctx.restore();
    for (let k = 0; k < 5; k++) this.terminal(ctx, 165 + k * 150 - cam, fy, T - TB(k), k);
  },
  terminal(ctx, X, fy, v, k) {
    X = Math.round(X);
    px(ctx, '#10141F', X - 38, fy - 30, 76, 30); px(ctx, '#3A4460', X - 37, fy - 30, 74, 4); px(ctx, '#2A3248', X - 36, fy - 26, 72, 24);
    px(ctx, '#10141F', X - 4, fy - 36, 8, 6);
    px(ctx, '#10141F', X - 32, fy - 84, 64, 50); px(ctx, '#232A40', X - 31, fy - 83, 62, 48);
    const sx = X - 28, sy = fy - 80, sw = 56, sh = 42;
    px(ctx, '#04060C', sx, sy, sw, sh);
    if (v < 0) { px(ctx, 'rgba(120,140,190,0.12)', sx + 4, sy + 3, 2, sh - 6); return; }
    if (v < 0.25) {                                            // encendido de tubo
      const w = sw * prog(v, 0, 0.08), h = 2 + (sh - 2) * prog(v, 0.08, 0.25);
      px(ctx, '#E8F8FF', sx + (sw - w) / 2, sy + (sh - h) / 2, w, h);
      return;
    }
    px(ctx, '#06142E', sx, sy, sw, sh);
    text(ctx, 'ANDA OS', sx + 3, sy + 3, 1, '#4EC9F0');
    if (v > 0.35) text(ctx, 'MOD 0' + (k + 1), sx + 3, sy + 13, 1, CORE_COL[k % 5]);
    const p = prog(v, 0.45, 1.1);
    px(ctx, '#0A1838', sx + 3, sy + 24, sw - 6, 4); px(ctx, '#8FE4FF', sx + 3, sy + 24, (sw - 6) * p, 4);
    if (v > 1.15) { text(ctx, 'EN LÍNEA', sx + 3, sy + 31, 1, '#7BE08A'); px(ctx, '#7BE08A', X + 26, fy - 22, 3, 2); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = sy; y < sy + sh; y += 2) ctx.fillRect(sx, y, sw, 1);
    this.backlight(ctx, X, fy - 58, 'rgba(78,201,240,0.5)', 0.35, 60);
  },
  wDoor(ctx, vw, vh, T) {                                      // la puerta del acceso 01 se desbloquea
    const u = T - 128.8, z = 1 + 0.08 * ease(prog(u, 0, 4.8)), cx = vw / 2, fy = Math.round(vh * 0.8);
    ctx.save(); ctx.translate(cx, vh / 2); ctx.scale(z, z); ctx.translate(-cx, -vh / 2);
    px(ctx, '#05081A', -40, -40, vw + 80, vh + 80);
    const W = Math.min(vw * 0.44, 280), H = Math.round(vh * 0.6), x0 = Math.round(cx - W / 2), y0 = fy - H;
    // pasillo en perspectiva
    ctx.fillStyle = '#0B1230'; ctx.beginPath(); ctx.moveTo(-40, -40); ctx.lineTo(x0 - 30, y0 - 20); ctx.lineTo(x0 - 30, fy); ctx.lineTo(-40, vh + 40); ctx.fill();
    ctx.beginPath(); ctx.moveTo(vw + 40, -40); ctx.lineTo(x0 + W + 30, y0 - 20); ctx.lineTo(x0 + W + 30, fy); ctx.lineTo(vw + 40, vh + 40); ctx.fill();
    ctx.fillStyle = 'rgba(78,201,240,0.16)';
    for (let k = 0; k < 8; k++) { const q = k / 8, y = fy + q * q * (vh - fy + 40); ctx.fillRect(-40, Math.round(y), vw + 80, 1); }
    const open = ease(prog(u, 2.5, 3.9));
    // lo que hay detras de la puerta
    if (open > 0) {
      const g = ctx.createLinearGradient(0, y0, 0, fy);
      g.addColorStop(0, '#DFF6FF'); g.addColorStop(1, '#5FB0E8');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, W, H);
      ctx.fillStyle = 'rgba(30,70,140,0.35)';
      for (let k = 1; k < 7; k++) { const q = k / 7, ww = W * (1 - q * 0.8), hh = H * (1 - q * 0.8); ctx.strokeStyle = 'rgba(40,90,170,' + (0.5 - q * 0.4).toFixed(2) + ')'; ctx.strokeRect(Math.round(cx - ww / 2), Math.round(fy - hh * 0.9 - (H - hh) * 0.05), Math.round(ww), Math.round(hh * 0.9)); }
      for (let i = 0; i < 6; i++) { const q = (hash(i * 3.1) + u * 0.12) % 1; ctx.globalAlpha = 0.5 * open; text(ctx, '?', Math.round(cx + (hash(i * 7) - 0.5) * W * 0.6), Math.round(y0 + H * (0.2 + q * 0.5)), 2, '#2E5AA8'); }
      ctx.globalAlpha = 1;
    }
    // hojas de la puerta (se deslizan dentro del muro)
    const half = W / 2, lr = Math.round(Math.min(W, H) * 0.17), lcy = y0 + H * 0.46;
    for (const side of [-1, 1]) {
      const off = side * open * half;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, W, H); ctx.clip();
      const lx = side < 0 ? x0 + off : cx + off;
      px(ctx, '#1C2438', lx, y0, half, H); px(ctx, '#2A3450', lx + 3, y0 + 3, half - 6, H - 6);
      for (let r = 0; r < 4; r++) px(ctx, '#232C44', lx + 8, y0 + 12 + r * (H / 4), half - 16, H / 4 - 16);
      const ex = side < 0 ? lx + half - 8 : lx;                // franjas de advertencia en el borde
      for (let s = 0; s < H; s += 8) { px(ctx, '#F2C14E', ex, y0 + s, 8, 4); px(ctx, '#10141F', ex, y0 + s + 4, 8, 4); }
      text(ctx, side < 0 ? '0' : '1', side < 0 ? lx + half - 30 : lx + 18, y0 + 16, 3, '#4EC9F0');
      this.lock(ctx, cx + off, lcy, lr, u, T);
      ctx.restore();
    }
    px(ctx, '#3A4460', x0 - 8, y0 - 8, W + 16, 8); px(ctx, '#3A4460', x0 - 8, y0, 8, H); px(ctx, '#3A4460', x0 + W, y0, 8, H);
    px(ctx, '#5E6C8E', x0 - 8, y0 - 8, W + 16, 2);
    if (open > 0) {                                            // la luz invade el pasillo
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = open * 0.35;
      const w2 = W * open;
      ctx.fillStyle = '#9ED6F5'; ctx.beginPath(); ctx.moveTo(cx - w2 / 2, fy); ctx.lineTo(cx + w2 / 2, fy); ctx.lineTo(cx + w2 * 1.4, vh + 40); ctx.lineTo(cx - w2 * 1.4, vh + 40); ctx.fill();
      for (let i = 0; i < 40; i++) { const q = (hash(i * 2.2) + u * 0.1) % 1; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(Math.round(cx + (hash(i * 5) - 0.5) * W * 1.6), Math.round(y0 + q * (vh - y0)), 1, 1); }
      ctx.restore();
    }
    ctx.restore();
    if (u > 2.3 && u < 4.3) {                                  // acceso concedido
      const s = vw > 560 ? 2 : 1, msg = 'ACCESO CONCEDIDO', w = textW(msg, s) + 20, a = 1 - prog(u, 3.9, 4.3);
      this.panel(ctx, Math.round(vw / 2 - w / 2), Math.round(vh * 0.13), w, 7 * s + 12, a, '#7BE08A');
      ctx.globalAlpha = a * (Math.floor(T * 8) % 2 || u > 2.8 ? 1 : 0.4); ctext(ctx, msg, vw / 2, Math.round(vh * 0.13) + 6, s, '#7BE08A'); ctx.globalAlpha = 1;
    }
    if (u > 2.85) {                                            // logro desbloqueado
      const w = 140, h = 30, a = 1 - prog(u, 4.4, 4.8), y = Math.round(vh * 0.58), X = Math.round(lerp(vw + 10, vw - w - 12, easeOut(prog(u, 2.85, 3.15))));
      this.panel(ctx, X, y, w, h, a, '#F2C14E');
      ctx.globalAlpha = a;
      disc(ctx, X + 15, y + 15, 9, '#F2C14E'); text(ctx, '★', X + 12, y + 12, 1, '#17130A');
      text(ctx, 'LOGRO DESBLOQUEADO', X + 30, y + 6, 1, '#F2C14E');
      text(ctx, 'PRIMER ACCESO', X + 30, y + 17, 1, '#F2F7FF');
      ctx.globalAlpha = 1;
    }
  },
  lock(ctx, x, y, r, u, T) {                                   // cerradura de cinco nucleos
    const rot = ease(prog(u, 2.05, 2.4)) * TAU / 5;
    disc(ctx, x, y, r + 4, '#10141F'); disc(ctx, x, y, r, '#1C2438'); disc(ctx, x, y, Math.round(r * 0.55), '#10141F');
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i / 5 * TAU + rot, sx = x + Math.cos(a) * r * 0.78, sy = y + Math.sin(a) * r * 0.78;
      const lit = u > 0.4 + i * 0.32;
      disc(ctx, sx, sy, Math.max(2, Math.round(r * 0.16)), lit ? CORE_COL[i] : '#2A3450');
      if (lit && u < 0.7 + i * 0.32) this.backlight(ctx, sx, sy, CORE_COL[i], 0.6, r * 0.6);
    }
    const done = u > 2.4;
    disc(ctx, x, y, Math.round(r * 0.32), done ? '#7BE08A' : '#4EC9F0');
    if (done) this.backlight(ctx, x, y, '#7BE08A', 0.5 * (1 - prog(u, 2.4, 3.4)), r * 1.6);
  },
  wGames(ctx, vw, vh, T) {                                     // vistazos de los desafios (sin soluciones)
    const k = Math.min(4, Math.floor((T - 133.6) / 1.4)), v = T - 133.6 - k * 1.4, col = CORE_COL[k];
    px(ctx, '#03050C', 0, 0, vw, vh);
    for (let i = 0; i < 60; i++) px(ctx, 'rgba(78,201,240,0.08)', hash(i * 3.3) * vw, hash(i * 7.7) * vh, 2, 2);
    const sx = Math.round(vw * 0.15), sy = Math.round(vh * 0.25), sw = Math.round(vw * 0.7), sh = Math.round(vh * 0.52);
    px(ctx, '#0A0E1A', sx - 12, sy - 12, sw + 24, sh + 24); px(ctx, '#1A2236', sx - 10, sy - 10, sw + 20, sh + 20); px(ctx, '#2A3450', sx - 10, sy - 10, sw + 20, 2);
    ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    px(ctx, '#050A18', sx, sy, sw, sh);
    [this.gPattern, this.gMaze, this.gNeural, this.gRhythm, this.gSort][k].call(this, ctx, sx, sy, sw, sh, v, T, col);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = sy; y < sy + sh; y += 2) ctx.fillRect(sx, y, sw, 1);
    if (v < 0.14) for (let i = 0; i < 400; i++) px(ctx, hash(i + T * 97) > 0.5 ? '#E8F0FF' : '#3A4460', sx + hash(i * 1.1 + T) * sw, sy + hash(i * 2.3 + T) * sh, 2, 1);
    ctx.restore();
    this.backlight(ctx, vw / 2, vh / 2, col, 0.12, vw * 0.5);
    text(ctx, 'DESAFÍO 0' + (k + 1), sx - 6, sy - 24, vw > 560 ? 2 : 1, col);
    const q = '???'; text(ctx, q, sx + sw + 6 - textW(q, 2), sy - 24, 2, '#F2F7FF');
    if (Math.floor(T * 3) % 2) ctext(ctx, 'SOLUCIÓN BLOQUEADA', vw / 2, sy + sh + 16, 1, '#8FE4FF');
    px(ctx, Math.floor(T * 4) % 2 ? col : '#10141F', sx + sw - 4, sy + sh + 14, 4, 4);
  },
  gPattern(ctx, sx, sy, sw, sh, v, T, col) {
    const C = 10, R = 5, c = Math.floor(Math.min(sw / (C + 2), sh / (R + 2))), ox = sx + (sw - c * C) / 2, oy = sy + (sh - c * R) / 2;
    const pal = [col, '#E86FB0', '#F2C14E', '#7BE08A', '#2A3450'];
    for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
      const w = Math.sin(q * 0.7 + r * 0.9 - T * 5), id = Math.floor(hash(q * 7 + r * 13 + Math.floor(T * 2)) * 5);
      px(ctx, '#0A1020', ox + q * c, oy + r * c, c - 2, c - 2);
      px(ctx, pal[w > 0.6 ? 0 : id], ox + q * c + 1, oy + r * c + 1, c - 4, (c - 4) * (0.5 + 0.5 * Math.abs(w)));
      if ((q * 3 + r * 5) % 11 === 0) text(ctx, '?', ox + q * c + c / 2 - 3, oy + r * c + c / 2 - 4, 1, '#FFFFFF');
    }
    const cq = Math.floor(v * 6) % C, cr = Math.floor(v * 2.5) % R;
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.strokeRect(ox + cq * c - 1, oy + cr * c - 1, c, c);
  },
  gMaze(ctx, sx, sy, sw, sh, v, T, col) {
    const M = this.ext.maze, c = Math.floor(Math.min(sw / (M.W + 2), sh / (M.H + 2))), ox = Math.round(sx + (sw - c * M.W) / 2), oy = Math.round(sy + (sh - c * M.H) / 2);
    ctx.fillStyle = col;
    for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
      const i = y * M.W + x;
      if (M.wallsR[i]) ctx.fillRect(ox + (x + 1) * c - 1, oy + y * c, 2, c + 1);
      if (M.wallsD[i]) ctx.fillRect(ox + x * c, oy + (y + 1) * c - 1, c + 1, 2);
    }
    ctx.fillRect(ox - 1, oy - 1, c * M.W + 2, 2); ctx.fillRect(ox - 1, oy - 1, 2, c * M.H + 2);
    const n = Math.floor(v * 14) % M.order.length, [dx, dy] = M.order[n], X = ox + dx * c + c / 2, Y = oy + dy * c + c / 2;
    for (let s = 1; s < 10 && n - s >= 0; s++) { const [tx, ty] = M.order[n - s]; px(ctx, 'rgba(255,255,255,' + (0.5 - s * 0.05).toFixed(2) + ')', ox + tx * c + c / 2 - 1, oy + ty * c + c / 2 - 1, 3, 3); }
    disc(ctx, X, Y, Math.max(2, c / 4), '#FFFFFF');
    ctx.fillStyle = 'rgba(2,4,10,0.92)'; ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.arc(X, Y, c * 3.2, 0, TAU); ctx.fill('evenodd');
    text(ctx, '?', ox + (M.W - 1) * c + c / 2 - 3, oy + (M.H - 1) * c + c / 2 - 4, 1, '#F2C14E');
  },
  gNeural(ctx, sx, sy, sw, sh, v, T, col) {
    const L = [4, 6, 6, 3], pos = L.map((n, l) => Array.from({ length: n }, (_, i) => [sx + sw * (0.14 + l * 0.24), sy + sh * ((i + 1) / (n + 1))]));
    for (let l = 0; l < L.length - 1; l++) for (const a of pos[l]) for (const b of pos[l + 1]) {
      const ph = (v * 1.6 - l * 0.33) % 1, on = ph > 0 && ph < 0.5;
      ctx.strokeStyle = on ? 'rgba(255,255,255,0.35)' : 'rgba(78,201,240,0.15)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (on) { const q = ph * 2; px(ctx, col, lerp(a[0], b[0], q) - 1, lerp(a[1], b[1], q) - 1, 3, 3); }
    }
    pos.forEach((layer, l) => layer.forEach(([x, y], i) => { disc(ctx, x, y, 6, '#10141F'); disc(ctx, x, y, 4, (Math.floor(T * 4) + i + l) % 3 ? col : '#FFFFFF'); }));
    pos[3].forEach(([x, y]) => text(ctx, '?', x + 10, y - 3, 1, '#F2F7FF'));
  },
  gRhythm(ctx, sx, sy, sw, sh, v, T, col) {
    const lanes = 4, lw = Math.floor(sw * 0.12), ox = sx + sw / 2 - lanes * lw / 2, hit = sy + sh * 0.82;
    for (let l = 0; l < lanes; l++) { px(ctx, '#0A1020', ox + l * lw + 1, sy, lw - 2, sh); px(ctx, '#1A2236', ox + l * lw, sy, 1, sh); }
    px(ctx, '#FFFFFF', ox, hit, lanes * lw, 2);
    for (let i = 0; i < 16; i++) {
      const l = Math.floor(hash(i * 3.3) * lanes), t0 = i * 0.18, y = sy + (v * 1.4 + 0.6 - t0) * sh * 0.9;
      if (y < sy - 10 || y > hit + 6) continue;
      const c2 = ['#4EC9F0', '#E86FB0', '#F2C14E', '#7BE08A'][l];
      px(ctx, c2, ox + l * lw + 4, y, lw - 8, 6);
      if (Math.abs(y - hit) < 6) this.backlight(ctx, ox + l * lw + lw / 2, hit, c2, 0.6, 30);
    }
    text(ctx, 'COMBO X' + (8 + Math.floor(v * 9)), sx + 10, sy + 8, 2, col);
  },
  gSort(ctx, sx, sy, sw, sh, v, T, col) {
    const by = sy + sh * 0.5;
    px(ctx, '#2A3248', sx, by, sw, 10);
    for (let x = (Math.floor(T * 40) % 12); x < sw; x += 12) px(ctx, '#3A4460', sx + x, by + 2, 6, 6);
    const binC = ['#4EC9F0', '#E86FB0', '#F2C14E'];
    binC.forEach((c2, i) => { const bx = sx + sw * (0.22 + i * 0.28) - 24; px(ctx, '#10141F', bx, sy + sh * 0.72, 48, sh * 0.26); px(ctx, c2, bx, sy + sh * 0.72, 48, 3); text(ctx, '?', bx + 21, sy + sh * 0.84, 1, c2); });
    for (let i = 0; i < 9; i++) {
      const x = sx + ((v * 120 + i * 60) % (sw + 40)) - 20, c2 = binC[Math.floor(hash(i * 5.5) * 3)];
      const g = i === 4 && Math.floor(T * 10) % 2;
      px(ctx, '#10141F', x - 1, by - 15, 18, 15); px(ctx, g ? '#FFFFFF' : c2, x, by - 14, 16, 13);
      if (i === 4) text(ctx, '?', x + 5, by - 11, 1, '#10141F');
    }
  },
  wMap(ctx, vw, vh, T) {                                       // mapa con rutas y ubicaciones misteriosas
    const I = this.game.interior && this.game.interior.ready && this.game.interior.base, u = T - 140.6;
    px(ctx, '#040818', 0, 0, vw, vh);
    for (let x = 0; x < vw; x += 16) px(ctx, 'rgba(78,201,240,0.07)', x, 0, 1, vh);
    for (let y = 0; y < vh; y += 16) px(ctx, 'rgba(78,201,240,0.07)', 0, y, vw, 1);
    if (!I) return;
    const IWb = I.width, IHb = I.height, z = lerp(1, 1.14, ease(prog(u, 0, 6.8)));
    const s = Math.min(vw * 0.86 / IWb, vh * 0.68 / IHb) * z;
    const fx = lerp(IWb / 2, IWb * 0.62, ease(prog(u, 4.8, 6.8))), fy = lerp(IHb / 2, IHb * 0.42, ease(prog(u, 4.8, 6.8)));
    const ox = vw / 2 - fx * s, oy = vh * 0.53 - fy * s, P = (x, y) => [ox + x * s, oy + y * s];
    ctx.imageSmoothingEnabled = true; ctx.drawImage(I, ox, oy, IWb * s, IHb * s); ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(44,106,200,0.85)'; ctx.fillRect(ox, oy, IWb * s, IHb * s);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(4,10,30,0.35)'; ctx.fillRect(ox, oy, IWb * s, IHb * s);
    const START = [580, 1005], MK = [[64, 942, '01'], [350, 700, '?'], [249, 205, '?'], [1192, 312, '?'], [1309, 872, '?']], MY = [1612, 150];
    const ap = k => 141.3 + k * 0.75;
    // niebla de guerra que se despeja alrededor de lo descubierto
    const pts = [[START, 140.9]].concat(MK.map((m, k) => [m, ap(k)]));
    const cell = 10;
    for (let y = oy; y < oy + IHb * s; y += cell) for (let x = ox; x < ox + IWb * s; x += cell) {
      let r = 0;
      for (const [[mx, my], at] of pts) { if (T < at) continue; const [X, Y] = P(mx, my), rad = 30 + 70 * ease(prog(T, at, at + 1.6)); r = Math.max(r, 1 - Math.hypot(x - X, y - Y) / rad); }
      const a = 0.82 * (1 - clamp(r * 1.6, 0, 1));
      if (a > 0.02) { ctx.fillStyle = 'rgba(3,6,18,' + a.toFixed(2) + ')'; ctx.fillRect(Math.round(x), Math.round(y), cell, cell); }
    }
    ctx.strokeStyle = '#4EC9F0'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(ox) - 2, Math.round(oy) - 2, Math.round(IWb * s) + 4, Math.round(IHb * s) + 4);
    // rutas punteadas
    const [sX, sY] = P(START[0], START[1]);
    MK.forEach((m, k) => {
      const q = prog(T, ap(k) - 0.6, ap(k)); if (q <= 0) return;
      const [mX, mY] = P(m[0], m[1]), L1 = Math.abs(mY - sY), L2 = Math.abs(mX - sX), tot = L1 + L2, n = Math.floor(tot / 4);
      ctx.fillStyle = CORE_COL[k];
      for (let i = 0; i < n * q; i++) {
        if ((i + Math.floor(T * 12)) % 3 === 0) continue;
        const d = i / n * tot, x = d < L1 ? sX : sX + Math.sign(mX - sX) * (d - L1), y = d < L1 ? sY + Math.sign(mY - sY) * d : mY;
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    });
    // marcadores
    const marker = (X, Y, col, lab, a, big) => {
      ctx.globalAlpha = a;
      for (let r = 0; r < 2; r++) { const ph = (T * 0.8 + r * 0.5) % 1, rr = 4 + ph * 14; ctx.strokeStyle = col; ctx.globalAlpha = a * (1 - ph); ctx.strokeRect(Math.round(X - rr), Math.round(Y - rr), Math.round(rr * 2), Math.round(rr * 2)); }
      ctx.globalAlpha = a;
      for (let yy = -6; yy <= 6; yy++) { const hw = 6 - Math.abs(yy); px(ctx, col, X - hw, Y + yy, hw * 2 + 1, 1); }
      if (lab) { px(ctx, 'rgba(4,10,26,0.85)', X + 9, Y - 6, textW(lab, big ? 2 : 1) + 6, big ? 18 : 11); text(ctx, lab, Math.round(X + 12), Math.round(Y - 4), big ? 2 : 1, col); }
      ctx.globalAlpha = 1;
    };
    if (T > 140.9) { marker(sX, sY, '#FFFFFF', 'TÚ ESTÁS AQUÍ', prog(T, 140.9, 141.2)); }
    MK.forEach((m, k) => { if (T > ap(k)) { const [X, Y] = P(m[0], m[1]); marker(X, Y, CORE_COL[k], m[2], prog(T, ap(k), ap(k) + 0.2)); } });
    if (T > 145.6) {
      const [X, Y] = P(MY[0], MY[1]), j = T < 146 ? (hash(Math.floor(T * 40)) - 0.5) * 8 : 0;
      marker(X + j, Y, '#FF4A3A', '???', prog(T, 145.6, 145.8) * (0.6 + 0.4 * Math.sin(T * 9)), true);
    }
    const s2 = vw > 560 ? 2 : 1;
    ctext(ctx, 'MAPA · PLANTA AME B3', vw / 2, Math.round(vh * 0.07) + 10, s2, '#F2F7FF');
    ctext(ctx, typed('UBICACIONES: ' + Math.min(5, Math.max(0, Math.floor((T - 141.3) / 0.75) + 1)) + ' / ?', T, 141, 0.02), vw / 2, Math.round(vh * 0.07) + 14 + 7 * s2, 1, '#8FE4FF');
  },
  wSecret(ctx, vw, vh, T) {                                    // algo que aun no esta listo para mostrarse
    const u = T - 147.4, z = 1 + 0.06 * (u / 3.6), cx = vw / 2, py = Math.round(vh * 0.84);
    ctx.save(); ctx.translate(cx, vh / 2); ctx.scale(z, z); ctx.translate(-cx, -vh / 2);
    px(ctx, '#020308', -40, -40, vw + 80, vh + 80);
    let fl = 0;
    for (const [a, d] of [[0.5, 0.14], [1.8, 0.1], [2.9, 0.16]]) if (u >= a && u < a + d) fl = Math.max(fl, 1 - (u - a) / d);
    if (u > 0.5 && u < 0.58) fl = 1;
    const gw = Math.min(vw * 0.62, 420), gx = cx - gw / 2, gy = Math.round(vh * 0.14), gh = py - gy + 6;
    px(ctx, '#05060E', gx, gy, gw, gh);
    ctx.fillStyle = 'rgba(160,150,255,' + (0.05 + fl * 0.4).toFixed(3) + ')'; ctx.fillRect(gx, gy, gw, gh);
    const rest = this.rest.slice(0, 2);
    rest.forEach((id, i) => {
      const x = cx + (rest.length > 1 ? (i ? 72 : -72) : 0), spr = this.spr(id, 0, 'idle', Math.floor(T * 5) % 8);
      this.putSil(ctx, spr, x, py, 2, fl > 0.1 ? '#C8BEFF' : '#1C1830', 0.95);
    });
    // nucleo 06: negro, con un borde rojo que late
    const ky = gy + gh * 0.24 + Math.sin(T * 2) * 3, R = 16, pul = 0.5 + 0.5 * Math.sin(T * 6);
    this.backlight(ctx, cx, ky, 'rgba(255,60,60,1)', 0.18 + pul * 0.2, 60);
    for (let yy = -R - 1; yy <= R + 1; yy++) { const hw = Math.max(0, (R + 1 - Math.abs(yy)) * 0.62); px(ctx, '#FF4A3A', cx - hw, ky + yy, hw * 2, 1); }
    for (let yy = -R; yy <= R; yy++) { const hw = (R - Math.abs(yy)) * 0.62; px(ctx, '#05060C', cx - hw, ky + yy, hw * 2, 1); }
    text(ctx, '?', cx - 2, ky - 3, 1, '#FFFFFF');
    text(ctx, '06', cx - 5, ky + R + 6, 1, '#FF4A3A');
    ctx.fillStyle = 'rgba(200,210,255,0.06)';                  // vidrio esmerilado
    for (let y = gy; y < gy + gh; y += 3) ctx.fillRect(gx, y, gw, 1);
    ctx.fillStyle = 'rgba(200,220,255,0.05)';
    ctx.beginPath(); ctx.moveTo(gx + gw * 0.15, gy); ctx.lineTo(gx + gw * 0.3, gy); ctx.lineTo(gx + gw * 0.1, gy + gh); ctx.lineTo(gx - gw * 0.05, gy + gh); ctx.fill();
    px(ctx, '#2A2E40', gx - 4, gy - 4, gw + 8, 4); px(ctx, '#2A2E40', gx - 4, gy + gh, gw + 8, 4);
    ctx.restore();
    if (fl > 0) { ctx.fillStyle = 'rgba(210,205,255,' + (fl * 0.25).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    const s = vw > 560 ? 2 : 1, top = Math.round(vh * 0.07) + 8;
    ctext(ctx, typed('ARCHIVO CLASIFICADO', T, 147.6, 0.04), vw / 2, top + 26, s, '#FF6A5A');
    ctext(ctx, typed('NIVEL DE ACCESO: ???', T, 148.4, 0.03), vw / 2, top + 30 + 7 * s, 1, '#C8BEFF');
  },
  wSave(ctx, vw, vh, T) {                                      // punto de guardado
    const u = T - 151, cx = vw / 2, py = Math.round(vh * 0.78);
    const g = ctx.createRadialGradient(cx, py - 60, 10, cx, py - 60, vw * 0.6);
    g.addColorStop(0, '#13204A'); g.addColorStop(1, '#03050F');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    px(ctx, '#10141F', cx - 34, py - 8, 68, 16); px(ctx, '#2A3450', cx - 32, py - 8, 64, 4); px(ctx, '#4EC9F0', cx - 28, py - 4, 56, 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {                              // anillos que suben
      const q = ((u * 0.7 + k / 3) % 1), y = py - 10 - q * 110, n = 46;
      ctx.fillStyle = 'rgba(143,228,255,' + (0.6 * (1 - q)).toFixed(2) + ')';
      for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(cx + Math.cos(a) * 30), Math.round(y + Math.sin(a) * 6), 2, 1); }
    }
    ctx.restore();
    const ky = py - 62 + Math.sin(T * 2.4) * 4, R = 22, sw = Math.cos(T * 2.6);
    this.backlight(ctx, cx, ky, '#7FDCFF', 0.45, 90);
    for (let yy = -R; yy <= R; yy++) {
      const hw = (R - Math.abs(yy)) * 0.6, sp = hw * sw;
      px(ctx, '#0E2A50', cx - hw - 1, ky + yy, hw * 2 + 2, 1); px(ctx, '#8FE4FF', cx - hw, ky + yy, hw * 2, 1);
      px(ctx, '#FFFFFF', cx - hw, ky + yy, Math.max(1, hw + sp * 0.8), 1);
      px(ctx, '#3C78F0', cx + sp * 0.8 + hw * 0.2, ky + yy, Math.max(1, hw * 0.8 - sp * 0.8), 1);
    }
    for (let i = 0; i < 12; i++) { const a = T * 1.5 + i / 12 * TAU, r = 34 + Math.sin(T * 3 + i) * 4; px(ctx, i % 3 ? '#BFF2FF' : '#F2C14E', cx + Math.cos(a) * r, ky + Math.sin(a) * r * 0.4, 1, 1); }
    const s = vw > 560 ? 2 : 1, ty = Math.round(vh * 0.07) + 22;
    ctext(ctx, typed('PUNTO DE GUARDADO', T, 151.1, 0.035), vw / 2, ty, s, '#F2F7FF');
    if (u > 0.4) {
      const p = prog(u, 0.45, 1.1), bw = 150;
      px(ctx, '#0A1838', cx - bw / 2, ty + 7 * s + 12, bw, 6); px(ctx, '#4EC9F0', cx - bw / 2, ty + 7 * s + 12, Math.round(bw * p / 10) * 10, 6);
      ctext(ctx, u < 1.15 ? 'GUARDANDO' + '...'.slice(0, Math.floor(T * 4) % 4) : 'PROGRESO GUARDADO ✓', vw / 2, ty + 7 * s + 24, 1, u < 1.15 ? '#8FE4FF' : '#7BE08A');
    }
  },

  /* ============== ACTO V : LA GRAN REVELACION (153 – 180 s) =========== */
  titleGeo(vw, vh) {                                           // misma geometria que logoScene()
    const T1 = 'ANDA: AI ODYSSEY', T2 = 'THE FUTURE IS YOURS TO BUILD';
    const s1 = clamp(Math.floor(vw * 0.8 / textW(T1, 1)), 2, 7), s2 = Math.max(1, Math.min(s1 - 2, Math.floor(vw * 0.7 / textW(T2, 1))));
    const w1 = textW(T1, s1), ox = Math.round((vw - w1) / 2), oy = Math.round(vh * 0.36);
    return { T1, s1, s2, w1, ox, oy, cy: oy + 3.5 * s1, uy: oy + 7 * s1 + 6 };
  },
  titleMask(s1, col) {
    const key = s1 + col;
    if (!this.tm) this.tm = {};
    if (!this.tm[key]) { const T1 = 'ANDA: AI ODYSSEY', m = makeCanvas(textW(T1, s1), 7 * s1); text(m.x, T1, 0, 0, s1, col); this.tm[key] = m.c; }
    return this.tm[key];
  },
  /* capa que se dibuja dentro de logoScene, entre el oscurecido y las particulas */
  preLogo(ctx, vw, vh, lt, ox, oy, s1, w1) {
    const T = this.T;
    if (T === undefined || T < T_LEG2) return;
    const dk = 1 - prog(T, T_LOGO, 165.6);                     // la oscuridad de la pausa se levanta
    if (dk > 0) { ctx.fillStyle = 'rgba(2,3,10,' + (0.95 * dk).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    const on = prog(T, 165.45, 166.3) * (1 - prog(T, T_OUT, T_OUT + 0.9)), cy = oy + 3.5 * s1;
    if (on > 0) {                                              // rayos de luz detras del titulo
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 20; k++) {
        const a = k / 20 * TAU + T * 0.12, L = vw * 0.9, wd = 0.05 + (k % 3) * 0.02;
        ctx.globalAlpha = on * (k % 2 ? 0.07 : 0.11); ctx.fillStyle = k % 2 ? '#4EC9F0' : '#F2C14E';
        ctx.beginPath(); ctx.moveTo(vw / 2, cy); ctx.lineTo(vw / 2 + Math.cos(a) * L, cy + Math.sin(a) * L * 0.7); ctx.lineTo(vw / 2 + Math.cos(a + wd) * L, cy + Math.sin(a + wd) * L * 0.7); ctx.fill();
      }
      const g = ctx.createRadialGradient(vw / 2, cy, 4, vw / 2, cy, w1 * 0.7);
      g.addColorStop(0, 'rgba(120,200,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = on; ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
    const ex = prog(lt, 54.95, 55.4) * (lt < 57.6 ? 1 : 0);   // profundidad: el titulo gana volumen
    if (ex > 0) {
      const d = Math.max(2, Math.round(s1 * 0.8)), deep = this.titleMask(s1, '#0B1A36'), edge = this.titleMask(s1, '#2E5A9A');
      ctx.globalAlpha = ex;
      for (let k = d; k >= 2; k--) ctx.drawImage(deep, ox + Math.round(k * 0.5), oy + k);
      ctx.drawImage(edge, ox, oy + 1);
      ctx.globalAlpha = 1;
    }
  },
  finaleFX(ctx, vw, vh, T) {
    const G = this.titleGeo(vw, vh);
    if (T >= T_PAUSE && T < T_LOGO) {                          // crescendo, oscuridad y pausa dramatica
      const dk = prog(T, 162.2, 163.6);
      ctx.fillStyle = 'rgba(2,3,10,' + (0.95 * dk).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh);
      if (T < 163.7) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 90; i++) {
          const q = easeIn(prog(T, 162 + hash(i * 3.1) * 0.6, 163.6)); if (q <= 0 || q >= 1) continue;
          const a = hash(i * 7.7) * TAU, r = Math.hypot(vw, vh) * 0.6 * (1 - q);
          ctx.fillStyle = i % 3 ? '#8FE4FF' : '#F2C14E'; ctx.globalAlpha = 0.4 + q * 0.6;
          ctx.fillRect(Math.round(vw / 2 + Math.cos(a) * r), Math.round(G.cy + Math.sin(a) * r * 0.6), 2, 2);
        }
        ctx.restore();
      }
      if (T > 163.6) {                                         // un solo punto de luz en el silencio
        const q = prog(T, 163.6, 164.5), r = 1 + Math.round(q * 2), tw = 0.6 + 0.4 * Math.sin(T * 20);
        ctx.fillStyle = 'rgba(220,245,255,' + tw.toFixed(2) + ')';
        ctx.fillRect(Math.round(vw / 2 - r / 2), Math.round(G.cy - r / 2), r, r);
        ctx.fillStyle = 'rgba(220,245,255,' + (0.25 * q).toFixed(2) + ')';
        ctx.fillRect(Math.round(vw / 2 - 30 * q), Math.round(G.cy), Math.round(60 * q), 1);
      }
    }
    const HIT = 165.5;
    if (T >= HIT && T < HIT + 1.6) {                           // impacto: onda expansiva, chispas y destello anamorfico
      const u = T - HIT;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const q = prog(u, k * 0.12, 1.0 + k * 0.12); if (q <= 0 || q >= 1) continue;
        const rr = easeOut(q) * vw * 0.7, n = Math.floor(rr * 1.4);
        ctx.fillStyle = 'rgba(190,235,255,' + (1 - q).toFixed(3) + ')';
        for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(vw / 2 + Math.cos(a) * rr), Math.round(G.cy + Math.sin(a) * rr * 0.45), 2, 2); }
      }
      for (let i = 0; i < 80; i++) {
        const a = hash(i * 1.3) * TAU, sp = 120 + hash(i * 2.7) * 320, q = u / 1.6;
        ctx.fillStyle = i % 4 ? '#BFF2FF' : '#F2C14E'; ctx.globalAlpha = 1 - q;
        ctx.fillRect(Math.round(vw / 2 + Math.cos(a) * sp * easeOut(q)), Math.round(G.cy + Math.sin(a) * sp * easeOut(q) * 0.55 + q * q * 40), 2, 2);
      }
      const fl = 1 - prog(u, 0, 1.2), L = vw * (0.3 + 0.7 * easeOut(prog(u, 0, 0.4)));
      ctx.globalAlpha = fl;
      const g = ctx.createLinearGradient(vw / 2 - L / 2, 0, vw / 2 + L / 2, 0);
      g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(0.5, 'rgba(230,248,255,0.9)'); g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = g; ctx.fillRect(vw / 2 - L / 2, Math.round(G.cy) - 1, L, 3);
      ctx.restore();
    }
    if (T >= HIT && T < T_OUT + 1) {                           // brasas de luz que suben
      const a = prog(T, HIT, HIT + 1) * (1 - prog(T, T_OUT, T_OUT + 1));
      for (let i = 0; i < 44; i++) {
        const q = (hash(i * 4.1) + (T - HIT) * (0.04 + hash(i) * 0.06)) % 1;
        ctx.fillStyle = i % 3 ? 'rgba(242,193,78,' + (a * (1 - q) * 0.8).toFixed(2) + ')' : 'rgba(143,228,255,' + (a * (1 - q) * 0.8).toFixed(2) + ')';
        ctx.fillRect(Math.round(hash(i * 9.3) * vw + Math.sin(T + i) * 8), Math.round(vh - q * vh), 1, i % 5 ? 1 : 2);
      }
    }
    if (T >= 167.2 && T < T_OUT) {                             // destellos periodicos sobre las letras
      const ph = ((T - 167.2) % 2.4) / 0.7;
      if (ph < 1) {
        const m = this.titleMask(G.s1, '#FFFFFF');
        if (!this.gl || this.gl.c.width !== m.width || this.gl.c.height !== m.height) this.gl = makeCanvas(m.width, m.height);
        const x = this.gl.x; x.globalCompositeOperation = 'copy'; x.fillStyle = 'rgba(255,255,255,0.85)';
        x.clearRect(0, 0, m.width, m.height); x.fillRect(Math.round(ph * (m.width + 30) - 20), 0, 12, m.height);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(this.gl.c, G.ox, G.oy); ctx.restore();
      }
    }
    if (T >= 168.4 && T < T_OUT + 0.6) {                       // dedicatoria del evento
      const s = Math.max(1, G.s2 - 1), y = G.uy + 12 + 7 * G.s2 + 12;
      ctx.globalAlpha = 1 - prog(T, T_OUT, T_OUT + 0.6);
      ctext(ctx, typed('AI WEEK 2026  ·  GRAN APERTURA', T, 168.4, 0.035), vw / 2, y, s, '#F2C14E');
      ctx.globalAlpha = 1;
    }
    if (T >= 172.8 && T < T_OUT + 0.3) {                       // guino clasico: presiona start
      const pressed = T > 176.05, vis = pressed ? Math.floor(T * 16) % 2 : Math.floor(T * 1.8) % 2 === 0;
      if (vis) ctext(ctx, '> PRESIONA START <', vw / 2, Math.round(vh * 0.69), vw > 560 ? 2 : 1, pressed ? '#FFFFFF' : '#BFD6FF');
    }
    if (T > 177.0 && T < 178.2) {                              // barrido final de luz al entregar el control
      const q = prog(T, 177.0, 178.2), x = lerp(-vw * 0.4, vw * 1.4, easeOut(q));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 * Math.sin(q * Math.PI);
      ctx.fillStyle = '#DFF6FF'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x - 50, vh); ctx.lineTo(x - 120, vh); ctx.fill();
      ctx.restore();
    }
  }
};

/* ======================================================================
   PARTITURA COMPLETA: la original reubicada + la musica de los actos nuevos
   ====================================================================== */
export function buildFullScore(A, cine) {
  const ev = buildScore(A).map(e => ({ at: legacyAt(e.at), fn: e.fn }));
  return ev.concat(buildNewScore(A, cine));
}
function buildNewScore(A, cine) {
  const ev = [], E = (at, fn) => ev.push({ at, fn }), M = midi;
  let k;
  /* ---- utilidades sonoras ---- */
  const whoosh = (at, d, v, f0, f1) => E(at, t => A.noise(t, d, { type: 'bandpass', f: f0 || 300, fTo: f1 || 4200, q: 1.3, vol: 0.005, vTo: v, a: d * 0.75, r: d * 0.2 }));
  const riser = (at, d, v) => E(at, t => { A.noise(t, d, { type: 'bandpass', f: 250, fTo: 7000, q: 2, vol: 0.005, vTo: v, a: d * 0.9, r: 0.04 }); A.tone(t, d, 110, { type: 'sawtooth', to: 1320, vol: v * 0.35, lp: 3000, a: d * 0.8, r: 0.04 }); });
  const beep = (at, f, v) => E(at, t => A.tone(t, 0.06, f || 1320, { type: 'square', vol: v || 0.03, r: 0.03, bus: A.sfx }));
  const chime = (at, notes, gap, v, d, type) => notes.forEach((m, i) => E(at + i * gap, t => A.tone(t, d || 0.5, M(m), { type: type || 'triangle', vol: v || 0.06, r: (d || 0.5) * 0.8, bus: A.echo })));
  const thump = (at, v) => E(at, t => A.tone(t, 0.3, 70, { type: 'sine', to: 38, vol: v, a: 0.004, r: 0.25, bus: A.sfx }));
  const heart = (at, v) => { thump(at, v); thump(at + 0.22, v * 0.7); };
  const crash = (at, v) => E(at, t => A.noise(t, 2.2, { type: 'highpass', f: 4500, vol: v, a: 0.005, r: 2.0, bus: A.mus }));
  const clunk = (at, v) => E(at, t => { A.noise(t, 0.12, { type: 'lowpass', f: 900, vol: v, r: 0.1 }); A.tone(t, 0.18, 90, { type: 'square', to: 50, vol: v * 0.6, lp: 600, r: 0.12, bus: A.sfx }); });
  const roll = (a, b, v0, v1) => { const n = Math.round((b - a) / 0.0625); for (let i = 0; i < n; i++) { const q = i / n; E(a + i * 0.0625, t => A.snare(t, lerp(v0, v1, q))); } };
  const mel = (list, v, type) => list.forEach(([at, m, d]) => E(at, t => { A.tone(t, d * 0.95, M(m), { type: type || 'square', vol: v, lp: 3400, vib: 4, r: 0.1, bus: A.echo }); A.tone(t, d * 0.95, M(m - 12), { type: 'triangle', vol: v * 0.6, r: 0.1 }); }));
  const groove = (t0, chords, o) => chords.forEach((ch, b) => {
    const at = t0 + b * 2, root = ch[0], nt = ch.slice(1);
    if (o.pad) E(at, t => A.pad(t, 2.0, nt, o.pad, o.lp || 1700, 1100, 0.06));
    for (let e = 0; e < 8; e++) {
      const tt = at + e * 0.25;
      if (o.bass) E(tt, t => A.tone(t, 0.2, M(root - 12 + (e % 4 === 3 ? 12 : 0)), { type: 'sawtooth', vol: o.bass, lp: 650, r: 0.08 }));
      if (o.hat) E(tt, t => A.hat(t, o.hat, e === 7));
      if (o.kick && e % 2 === 0 && (o.kick4 || e % 4 === 0)) E(tt, t => A.kick(t, o.kick));
      if (o.snare && e % 4 === 2) E(tt, t => A.snare(t, o.snare));
      if (o.arp) E(tt, t => A.tone(t, 0.12, M(nt[(e * 3) % nt.length] + 12), { type: o.arpType || 'square', vol: o.arp, lp: 2600, r: 0.08, bus: A.echo }));
    }
  });
  const typing = (at, line) => {                               // aviso de transmision y tecleo (igual que el original)
    E(at, t => { A.tone(t, 0.07, 1320, { type: 'sine', vol: 0.05, r: 0.05, bus: A.sfx }); A.tone(t + 0.07, 0.14, 1980, { type: 'sine', vol: 0.05, r: 0.11, bus: A.sfx }); });
    for (let i = 2; i < line.length; i += 2) { if (line[i] === ' ') continue; const f = 1500 + (i % 5) * 110; E(at + i * TYPE, t => A.tone(t, 0.014, f, { type: 'square', vol: 0.018, r: 0.008, bus: A.sfx })); }
  };
  const hudType = (at, s, rate) => { for (let i = 0; i < s.length; i += 2) if (s[i] !== ' ') E(at + i * rate, t => A.tone(t, 0.012, 1700 + (i % 4) * 120, { type: 'square', vol: 0.014, r: 0.008, bus: A.sfx })); };

  /* ---------- ACTO I (0–35): del espacio al edificio B3 ---------- */
  E(0, t => A.tone(t, 21, 55, { type: 'sine', vol: 0.07, a: 4, r: 4 }));
  E(0.2, t => A.pad(t, 9.2, [45, 52, 59, 64], 0.045, 500, 1100, 3));
  E(1.0, t => { A.pad(t, 3.8, [33, 45, 52, 57], 0.05, 380, 1600, 1.4); A.tone(t, 1.2, 60, { type: 'sine', to: 40, vol: 0.16, r: 1, bus: A.sfx }); });
  [[2.6, 76], [3.3, 81], [4.0, 83], [5.2, 84], [6.2, 79], [7.0, 76], [8.2, 74], [8.8, 76], [10.0, 79], [11.2, 81], [12.6, 84], [13.6, 83]].forEach(([at, m]) =>
    E(at, t => A.tone(t, 1.1, M(m), { type: 'sine', vol: 0.05, r: 1.0, bus: A.echo })));
  E(9.0, t => A.pad(t, 6.2, [41, 48, 53, 57, 60], 0.05, 700, 1500, 1.5));
  E(15.0, t => A.pad(t, 5.8, [36, 48, 55, 60, 64], 0.055, 900, 1800, 1.2));
  for (k = 0; k < 22; k++) { const kk = k; E(15 + k * 0.25, t => A.tone(t, 0.2, M(kk % 4 === 3 ? 48 : 36), { type: 'sawtooth', vol: 0.05 + kk * 0.001, lp: 500 + kk * 25, r: 0.08 })); }
  whoosh(19.5, 2.1, 0.13, 200, 3000);
  crash(20.6, 0.06);
  groove(20.6, [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], { pad: 0.045, bass: 0.075, hat: 0.03, kick: 0.4, arp: 0.022, lp: 1800 });
  groove(28.6, [[45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]], { pad: 0.055, bass: 0.085, hat: 0.04, kick: 0.46, kick4: true, snare: 0.11, arp: 0.028 });
  mel([[20.6, 69, 1], [21.6, 72, 0.5], [22.1, 76, 1.5], [24.6, 77, 1], [25.6, 76, 0.5], [26.1, 72, 1.5], [28.6, 69, 0.5], [29.1, 72, 0.5],
       [29.6, 76, 1], [30.6, 77, 0.5], [31.1, 79, 1.5], [32.6, 81, 1.9]], 0.05);
  whoosh(25.4, 1.0, 0.07); whoosh(27.9, 0.7, 0.09, 600, 6000); whoosh(31.15, 0.6, 0.1);
  roll(33.6, 34.6, 0.03, 0.15); riser(33.0, 1.7, 0.12); whoosh(34.0, 0.95, 0.16, 300, 8000);
  crash(31.4, 0.08);
  PHASES.forEach(([at, s]) => { beep(at - 0.05, 990, 0.03); hudType(at, s, 0.045); });
  [29.0, 29.2, 29.4].forEach(at => beep(at, 1760, 0.035));
  E(29.9, t => { A.tone(t, 0.08, 1320, { type: 'square', vol: 0.04, r: 0.04, bus: A.sfx }); A.tone(t + 0.09, 0.2, 1976, { type: 'square', vol: 0.04, r: 0.12, bus: A.sfx }); });
  hudType(30.0, 'OBJETIVO ADQUIRIDO', 0.03);

  /* ---------- ACTO II: refuerzos sobre la cinematica original ---------- */
  hudType(35.05, 'HARMAN · AME B3 · PISO 2', 0.03);
  E(43.6, t => A.noise(t, 1.4, { type: 'lowpass', f: 200, fTo: 1400, vol: 0.005, vTo: 0.07, a: 1.3, r: 0.05 }));   // succion inversa hacia la anomalia
  heart(43.9, 0.22); heart(44.55, 0.28);
  E(66.0, t => A.tone(t, 2.2, 52, { type: 'sine', to: 24, vol: 0.22, a: 0.005, r: 1.8, bus: A.sfx }));             // caida de graves en la absorcion

  /* ---------- ACTO III (80–118): el equipo ---------- */
  E(80.0, t => { A.boom(t, 0.6); A.kick(t, 0.6); });
  [80.7, 81.1, 81.5, 81.9].forEach(at => clunk(at, 0.13));
  E(80.3, t => A.pad(t, 3.8, [33, 45, 52, 57], 0.05, 500, 900, 1.0));
  for (k = 0; k < 7; k++) E(80.5 + k * 0.5, t => A.kick(t, 0.2));
  typing(NEW_SUBS[0][0], NEW_SUBS[0][2]);
  const CHD = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64]];
  CREW_T.forEach((b, i) => {
    const ch = CHD[i], root = ch[0], nt = ch.slice(1), R = CREW_REV, id = cine.others[i];
    if (!id) return;
    const fx = crewOf(id, i).fx;
    E(b, t => A.pad(t, R + 0.2, [root - 12].concat(nt.map(n => n - 12)), 0.045, 400, 1300, 0.6));
    for (let h = 0; h < 12; h++) { const hh = h; E(b + h * 0.25, t => A.hat(t, 0.01 + hh * 0.003)); }
    for (let h = 0; h < 6; h++) E(b + h * 0.5, t => A.kick(t, 0.22));
    riser(b + 1.9, 1.1, 0.12);
    E(b + R, t => {
      A.boom(t, 0.45); A.pad(t, 0.7, [root, root + 12].concat(nt), 0.07, 3200, 900, 0.01);
      A.noise(t, 0.5, { type: 'highpass', f: 6000, vol: 0.09, r: 0.45 });
      A.tone(t, 0.45, 2637, { type: 'sine', to: 1318, vol: 0.05, r: 0.4, bus: A.echo });
    });
    groove(b + R, [ch, ch], { bass: 0.075, hat: 0.035, kick: 0.42, snare: 0.11, arp: 0.024, pad: 0.035 });
    typing(b + CREW_SAY, crewOf(id, i).line);
    // sonido propio de cada entrada
    if (fx === 'leaves') E(b + 0.3, t => A.noise(t, 2.8, { type: 'bandpass', f: 500, fTo: 1600, q: 0.8, vol: 0.005, vTo: 0.05, a: 2.4, r: 0.3 }));
    if (fx === 'solar') E(b + 1.2, t => { A.pad(t, 1.9, [72, 76, 79], 0.03, 1800, 4000, 1.5); A.noise(t, 1.8, { type: 'bandpass', f: 800, fTo: 5000, vol: 0.005, vTo: 0.06, a: 1.7, r: 0.05 }); });
    if (fx === 'blocks') for (let c = 0; c < 36; c++) { const cc = c; E(b + 0.5 + c * 0.07, t => A.tone(t, 0.025, 600 + hash(cc * 3.3) * 900, { type: 'square', vol: 0.02, r: 0.015, bus: A.sfx })); }
    if (fx === 'blocks') thump(b + R, 0.4);
    if (fx === 'run') { for (let c = 0; c < 14; c++) E(b + 0.55 + c * 0.13, t => A.noise(t, 0.05, { type: 'lowpass', f: 700, vol: 0.06, r: 0.04 })); E(b + 2.35, t => A.noise(t, 0.45, { type: 'bandpass', f: 2400, fTo: 500, q: 2, vol: 0.07, r: 0.3 })); }
    if (fx === 'link') for (let c = 0; c < 14; c++) { const cc = c; E(b + 1.1 + c * 0.12, t => A.tone(t, 0.04, 2000 + hash(cc * 5.1) * 2000, { type: 'sine', vol: 0.025, r: 0.03, bus: A.echo })); }
    if (fx === 'beam') E(b + 0.4, t => { A.tone(t, 2.6, 110, { type: 'sawtooth', vol: 0.04, lp: 500, lpTo: 1400, a: 1, r: 0.2 }); A.tone(t, 2.6, 880, { type: 'sine', to: 1760, vol: 0.015, a: 2, r: 0.2, bus: A.echo }); });
  });
  clunk(105.15, 0.16);
  E(105.2, t => A.pad(t, 2.2, [57, 64, 69, 72], 0.04, 2000, 1400, 0.6));
  for (k = 0; k < 9; k++) beep(105.3 + k * 0.2, 880 + k * 70, 0.022);
  hudType(106.7, 'OPERADOR CONFIRMADO', 0.03);
  typing(106.4, NEW_SUBS[1][2]);
  riser(106.6, 0.6, 0.08);
  E(107.2, t => { A.kick(t, 0.45); A.pad(t, 2.8, [48, 55, 60, 64, 67], 0.05, 2400, 1200, 0.05); });
  chime(107.2, [72, 76, 79, 84, 88], 0.08, 0.05, 0.6);
  crash(110, 0.11); E(110, t => A.boom(t, 0.4));
  groove(110, [[41, 53, 57, 60], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60]], { pad: 0.055, bass: 0.09, hat: 0.042, kick: 0.48, kick4: true, snare: 0.14, arp: 0.026 });
  mel([[110, 72, 0.5], [110.5, 77, 1], [111.5, 76, 0.5], [112, 79, 1.5], [113.5, 77, 0.5], [114, 76, 1], [115, 72, 0.5], [115.5, 76, 0.5], [116, 77, 1], [117, 79, 1]], 0.045);
  typing(111.6, NEW_SUBS[2][2]);
  roll(116.5, 117.5, 0.04, 0.16); riser(116.3, 1.5, 0.12); whoosh(117.2, 1.3, 0.14, 200, 6000);

  /* ---------- ACTO IV (118–153): un mundo por descubrir ---------- */
  crash(118, 0.07); E(118, t => A.kick(t, 0.5));
  const DM = [[50, 62, 65, 69], [48, 60, 64, 67], [46, 58, 62, 65]];
  groove(118, DM, { bass: 0.075, hat: 0.034, kick: 0.4, arp: 0.028, pad: 0.04 });
  [119.0, 121.7].forEach(at => chime(at, [67, 71, 74, 79], 0.07, 0.045, 0.25, 'square'));
  whoosh(120.85, 0.7, 0.1, 500, 5000);
  hudType(118.6, '> ESCANEO DE PLANTA INICIADO', 0.02);
  groove(124.4, [DM[0], DM[1]], { bass: 0.065, hat: 0.03, arp: 0.024, pad: 0.04 });
  for (k = 0; k < 5; k++) {
    const tb = 124.7 + k * 0.75;
    E(tb, t => { A.tone(t, 0.12, 62, { type: 'sine', vol: 0.18, r: 0.1, bus: A.sfx }); A.noise(t, 0.08, { type: 'highpass', f: 3000, vol: 0.04, r: 0.06 }); A.tone(t, 0.3, 7800, { type: 'sine', vol: 0.008, r: 0.2, bus: A.sfx }); });
    for (let c = 0; c < 5; c++) beep(tb + 0.3 + c * 0.1, 1200 + c * 160, 0.018);
    E(tb + 1.15, t => { A.tone(t, 0.07, M(84), { type: 'square', vol: 0.035, r: 0.04, bus: A.sfx }); A.tone(t + 0.08, 0.14, M(91), { type: 'square', vol: 0.035, r: 0.1, bus: A.sfx }); });
  }
  typing(125.3, NEW_SUBS[3][2]);
  E(128.8, t => A.pad(t, 2.6, [38, 50, 53, 57], 0.05, 600, 900, 0.3));
  for (k = 0; k < 9; k++) E(128.8 + k * 0.25, t => A.tone(t, 0.2, M(38), { type: 'sawtooth', vol: 0.08, lp: 420, r: 0.08 }));
  for (k = 0; k < 5; k++) { const kk = k; E(129.2 + k * 0.32, t => { A.tone(t, 0.1, M(72 + [0, 2, 4, 7, 9][kk]), { type: 'square', vol: 0.045, r: 0.06, bus: A.echo }); A.noise(t, 0.05, { type: 'lowpass', f: 1200, vol: 0.05, r: 0.04 }); }); }
  for (k = 0; k < 8; k++) E(130.85 + k * 0.045, t => A.noise(t, 0.03, { type: 'bandpass', f: 2200, q: 3, vol: 0.06, r: 0.02 }));
  E(131.2, t => { A.boom(t, 0.35); A.noise(t, 1.3, { type: 'highpass', f: 2500, vol: 0.09, vTo: 0.01, r: 0.2 }); });
  E(131.3, t => A.noise(t, 1.4, { type: 'lowpass', f: 300, vol: 0.08, r: 0.3 }));
  chime(131.25, [72, 76, 79, 84], 0.09, 0.05, 0.3, 'square');
  E(131.62, t => A.pad(t, 0.9, [60, 64, 67, 72], 0.05, 3000, 1500, 0.01));
  chime(131.7, [84, 88], 0.1, 0.05, 0.5);
  hudType(131.1, '> ACCESO 01: DESBLOQUEADO', 0.02);
  groove(131.6, [DM[0]], { bass: 0.08, hat: 0.035, kick: 0.45, arp: 0.026 });
  groove(133.6, [DM[2], [48, 60, 64, 67], DM[0]], { bass: 0.085, hat: 0.04, kick: 0.48, kick4: true, snare: 0.13, arp: 0.03, pad: 0.04 });
  roll(139.6, 140.55, 0.04, 0.14);
  const MOT = [[76, 79, 83, 79, 88], [69, 72, 74, 76, 72], [81, 76, 72, 76, 84], [74, 74, 79, 81, 86], [72, 79, 76, 83, 84]];
  for (k = 0; k < 5; k++) {
    const at = 133.6 + k * 1.4;
    E(at - 0.04, t => { for (let i = 0; i < 6; i++) A.noise(t + i * 0.025, 0.03, { type: 'bandpass', f: 400 + hash(at + i) * 5000, q: 4, vol: 0.08 }); });
    MOT[k].forEach((m, j) => E(at + 0.2 + j * 0.125, t => A.tone(t, 0.11, M(m), { type: 'square', vol: 0.035, lp: 3600, r: 0.05, bus: A.echo })));
  }
  E(140.6, t => A.pad(t, 5.0, [50, 57, 60, 64, 65], 0.045, 900, 1300, 0.4));
  for (k = 0; k < 10; k++) { const kk = k; E(140.6 + k * 0.5, t => A.tone(t, 0.4, M([62, 69, 72, 76][kk % 4]), { type: 'sine', vol: 0.035, r: 0.3, bus: A.echo })); }
  beep(140.9, 1046, 0.035);
  for (k = 0; k < 5; k++) { const at = 141.3 + k * 0.75, kk = k; E(at, t => { A.tone(t, 0.16, M(84 + [0, 2, 4, 7, 9][kk]), { type: 'sine', vol: 0.05, r: 0.12, bus: A.echo }); }); }
  typing(141.4, NEW_SUBS[4][2]);
  E(145.6, t => { A.tone(t, 1.8, M(38), { type: 'sawtooth', vol: 0.06, lp: 500, a: 0.3, r: 0.6 }); A.tone(t, 1.8, M(39), { type: 'sawtooth', vol: 0.05, lp: 500, a: 0.3, r: 0.6 }); for (let i = 0; i < 8; i++) A.noise(t + i * 0.03, 0.03, { type: 'bandpass', f: 600 + i * 400, q: 4, vol: 0.07 }); });
  E(147.4, t => A.tone(t, 3.6, 41, { type: 'sine', vol: 0.12, a: 0.4, r: 1.2, bus: A.sfx }));
  [[147.6, 74], [148.9, 80], [150.1, 74]].forEach(([at, m]) => E(at, t => A.tone(t, 1.4, M(m), { type: 'sine', vol: 0.045, r: 1.2, bus: A.echo })));
  heart(148.0, 0.25); heart(149.3, 0.28); heart(150.4, 0.3);
  [147.9, 149.2, 150.3].forEach(at => E(at, t => { A.noise(t, 0.5, { type: 'highpass', f: 1800, vol: 0.07, r: 0.45 }); A.noise(t, 1.2, { type: 'lowpass', f: 160, vol: 0.09, r: 1.0 }); }));
  typing(148.0, NEW_SUBS[5][2]);
  chime(151.1, [72, 76, 79, 83, 84, 88], 0.07, 0.045, 0.8, 'sine');
  for (k = 0; k < 10; k++) beep(151.45 + k * 0.07, 1400 + k * 50, 0.016);
  E(152.2, t => { A.tone(t, 0.1, M(79), { type: 'square', vol: 0.04, r: 0.06, bus: A.echo }); A.tone(t + 0.11, 0.3, M(84), { type: 'square', vol: 0.04, r: 0.2, bus: A.echo }); });
  riser(152.0, 1.0, 0.13); whoosh(152.4, 0.8, 0.15, 300, 7000);

  /* ---------- ACTO V (153–180): crescendo, silencio y revelacion ---------- */
  for (k = 0; k < 32; k++) { const kk = k; E(162 + k * 0.05, t => A.tone(t, 0.18, 70 + kk, { type: 'sine', to: 50, vol: 0.05 + kk * 0.005, bus: A.sfx })); }
  roll(162.4, 163.55, 0.04, 0.2); riser(162.0, 1.6, 0.15);
  E(162.0, t => A.pad(t, 1.6, [43, 50, 55, 59, 62], 0.06, 600, 3400, 1.2));
  heart(164.0, 0.32);
  crash(165.5, 0.13); E(165.5, t => A.tone(t, 2.4, 55, { type: 'sine', to: 27, vol: 0.25, a: 0.005, r: 2.0, bus: A.sfx }));
  E(165.5, t => A.pad(t, 2.6, [48, 60, 67, 72, 76, 79], 0.04, 3000, 1200, 0.01));
  groove(168, [[48, 60, 64, 67], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60]], { pad: 0.05, bass: 0.085, hat: 0.04, kick: 0.46, kick4: true, snare: 0.14, arp: 0.022 });
  mel([[168, 72, 0.5], [168.5, 76, 0.5], [169, 79, 1], [170, 77, 0.5], [170.5, 76, 0.5], [171, 74, 1], [172, 76, 0.5], [172.5, 77, 0.5],
       [173, 79, 1], [174, 81, 0.5], [174.5, 79, 0.5], [175, 77, 0.5], [175.5, 76, 0.4]], 0.05);
  hudType(168.4, 'AI WEEK 2026 GRAN APERTURA', 0.035);
  for (k = 0; k < 6; k++) { const kk = k; E(175.6 + k * 0.1, t => A.tone(t, 0.16, 140 - kk * 12, { type: 'sine', to: 60, vol: 0.2, r: 0.12, bus: A.sfx })); }
  E(176.1, t => { A.tone(t, 0.08, M(76), { type: 'square', vol: 0.05, r: 0.04, bus: A.sfx }); A.tone(t + 0.09, 0.3, M(88), { type: 'square', vol: 0.05, r: 0.2, bus: A.echo }); });
  E(176.4, t => { A.boom(t, 0.4); A.pad(t, 3.4, [36, 48, 55, 60, 64, 67, 72], 0.08, 3000, 500, 0.01); });
  crash(176.4, 0.1);
  chime(179.0, [84, 91], 0.14, 0.05, 0.9, 'sine');
  return ev;
}
