/* ======================================================================
   DECORADO DE LA OFICINA (se construye una vez)
   ====================================================================== */

import { makeCanvas } from '../../graphics/canvas.js';
import { textW } from '../../graphics/pixelFont.js';
import { hash, px, text } from './cineUtils.js';

export const OW = 1160, OH = 400, FY = 300, WB = 262, HX = 800;      // HX: asiento del protagonista
export const DESKS = [150, 370, 590];

function sprite(w, h, fn) { const m = makeCanvas(w, h); fn(m.x); return m.c; }
function buildProps() {
  return {
    doc: sprite(12, 15, x => { px(x, '#8E97AD', 0, 0, 12, 15); px(x, '#F2F5FB', 0, 0, 11, 14); px(x, '#C9D1E2', 8, 0, 3, 3); for (let i = 0; i < 4; i++) px(x, '#9AA6C0', 2, 4 + i * 2.5, 6 + (i % 2) * 2, 1); px(x, '#E2574C', 2, 1, 2, 2); }),
    mug: sprite(10, 9, x => { px(x, '#2B4E8C', 0, 1, 7, 8); px(x, '#4A74C0', 0, 1, 6, 7); px(x, '#DDE6FA', 1, 0, 5, 2); px(x, '#2B4E8C', 7, 3, 3, 1); px(x, '#2B4E8C', 9, 3, 1, 4); px(x, '#2B4E8C', 7, 6, 3, 1); }),
    keyboard: sprite(24, 5, x => { px(x, '#10141F', 0, 1, 24, 4); px(x, '#3A4460', 0, 0, 23, 4); for (let i = 0; i < 10; i++) px(x, '#8E9AB8', 1 + i * 2.2, 1, 1, 1); for (let i = 0; i < 9; i++) px(x, '#6C7896', 2 + i * 2.2, 2.6, 1, 1); }),
    cup: sprite(8, 11, x => { px(x, '#3A4460', 0, 4, 7, 7); px(x, '#56628A', 0, 4, 6, 6); px(x, '#E2574C', 1, 0, 1, 5); px(x, '#F2C14E', 3, 1, 1, 4); px(x, '#4EC9F0', 5, 0, 1, 5); }),
    stapler: sprite(10, 5, x => { px(x, '#7A1E24', 0, 1, 10, 4); px(x, '#C0392B', 0, 0, 9, 3); px(x, '#E8A29A', 1, 0, 4, 1); }),
    stickyA: sprite(6, 6, x => { px(x, '#B8962A', 0, 0, 6, 6); px(x, '#F2D45C', 0, 0, 5, 5); px(x, '#B8962A', 1, 2, 3, 1); }),
    stickyB: sprite(6, 6, x => { px(x, '#A84878', 0, 0, 6, 6); px(x, '#EE8FC0', 0, 0, 5, 5); px(x, '#A84878', 1, 2, 3, 1); }),
    lamp: sprite(14, 24, x => { px(x, '#10141F', 1, 22, 10, 2); px(x, '#56628A', 5, 8, 2, 14); px(x, '#56628A', 5, 7, 7, 2); px(x, '#2B4E8C', 5, 0, 9, 7); px(x, '#4A74C0', 6, 0, 8, 5); px(x, '#FFF3C0', 6, 6, 7, 2); }),
    plant: sprite(18, 26, x => { for (const [a, b, c, d] of [[5, 0, 4, 12], [1, 4, 5, 9], [11, 3, 6, 9], [8, 6, 5, 8], [3, 8, 4, 6]]) { px(x, '#245A2C', a, b, c, d); px(x, '#3E8E46', a, b, c - 1, d - 1); } px(x, '#6E4A2E', 4, 15, 11, 11); px(x, '#96683E', 4, 15, 9, 9); px(x, '#B88A58', 4, 15, 9, 2); }),
    chair: sprite(30, 50, x => { px(x, '#10141F', 2, 0, 7, 36); px(x, '#2E3A5C', 2, 0, 6, 34); px(x, '#46557E', 2, 0, 2, 32); px(x, '#10141F', 2, 30, 26, 7); px(x, '#2E3A5C', 2, 30, 25, 5); px(x, '#46557E', 4, 30, 20, 2); px(x, '#10141F', 13, 37, 4, 9); px(x, '#10141F', 4, 45, 22, 3); px(x, '#56628A', 4, 45, 21, 1); px(x, '#10141F', 4, 47, 4, 3); px(x, '#10141F', 22, 47, 4, 3); }),
    clock: sprite(66, 24, x => { px(x, '#07090F', 0, 0, 66, 24); px(x, '#1A2032', 1, 1, 64, 22); px(x, '#0B0E18', 3, 3, 60, 18); })
  };
}

export function buildOffice() {
  /* --- capa lejana: exterior tras las ventanas --- */
  const far = makeCanvas(720, 150);
  let g = far.x.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, '#141A38'); g.addColorStop(0.6, '#35407A'); g.addColorStop(1, '#6A5E96');
  far.x.fillStyle = g; far.x.fillRect(0, 0, 720, 150);
  for (let i = 0; i < 60; i++) px(far.x, '#C8D4FF', hash(i) * 720, hash(i + 50) * 70, 1, 1);
  for (let i = 0; i < 26; i++) {
    const bx = i * 28 + hash(i * 3) * 10, bh = 30 + hash(i * 7) * 70, bw = 18 + hash(i * 5) * 14;
    px(far.x, '#1B2244', bx, 150 - bh, bw, bh); px(far.x, '#232C58', bx, 150 - bh, 2, bh);
    for (let j = 0; j < bh / 8; j++) for (let k2 = 0; k2 < bw / 6; k2++) if (hash(i * 31 + j * 7 + k2) > 0.6) px(far.x, '#F2D98A', bx + 3 + k2 * 5, 150 - bh + 4 + j * 8, 2, 3);
  }
  /* --- capa media: sala --- */
  const mid = makeCanvas(OW, OH), x = mid.x;
  px(x, '#27304A', 0, 0, OW, WB);
  for (let gx = 0; gx < OW; gx += 96) { px(x, '#222A42', gx, 0, 2, WB); px(x, '#2D3754', gx + 2, 0, 1, WB); }
  px(x, '#1E3A6B', 0, 44, OW, 10); px(x, '#2B4E8C', 0, 44, OW, 3);
  const wins = [70, 300, 985];
  for (const wx of wins) {
    px(x, '#141A2C', wx - 5, 65, 170, 130);
    x.clearRect(wx, 70, 160, 120);
    for (let yy = 70; yy < 190; yy += 8) px(x, 'rgba(176,190,222,0.20)', wx, yy, 160, 2);
    px(x, '#141A2C', wx + 78, 70, 4, 120);
    px(x, '#3A4566', wx - 5, 195, 170, 4);
  }
  // rotulo corporativo (solo texto) y pizarra
  px(x, '#0E1C36', 520, 76, 118, 34); px(x, '#15294D', 522, 78, 114, 30); px(x, '#2A4E86', 522, 78, 114, 1);
  text(x, 'HARMAN', 524 + (110 - textW('HARMAN', 2)) / 2, 82, 2, '#E6EAF0');
  text(x, 'AME B3', 524 + (110 - textW('AME B3', 1)) / 2, 99, 1, '#A9D8F2');
  px(x, '#141A2C', 662, 82, 104, 80); px(x, '#C9D2E0', 665, 85, 98, 74); px(x, '#E4EAF4', 665, 85, 98, 2);
  for (let i = 0; i < 6; i++) px(x, ['#4E7ACC', '#E2574C', '#7BE08A'][i % 3], 674 + i * 13, 150 - 12 - hash(i) * 34, 8, 12 + hash(i) * 34);
  for (let i = 0; i < 20; i++) px(x, '#27304A', 672 + i * 4.4, 118 - Math.sin(i * 0.5) * 10 - i * 0.8, 3, 2);
  px(x, '#141A2C', 866, 60, 70, 28);
  // luminarias
  for (let lx = 110; lx < OW; lx += 196) {
    px(x, '#3A4566', lx - 34, 0, 68, 7); px(x, '#E6EEFF', lx - 30, 7, 60, 3);
    g = x.createLinearGradient(0, 10, 0, 240); g.addColorStop(0, 'rgba(210,225,255,0.10)'); g.addColorStop(1, 'rgba(210,225,255,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(lx - 30, 10); x.lineTo(lx + 30, 10); x.lineTo(lx + 96, 240); x.lineTo(lx - 96, 240); x.fill();
  }
  px(x, '#141A2C', 0, WB - 6, OW, 6);
  // suelo
  px(x, '#333B52', 0, WB, OW, OH - WB);
  [6, 16, 30, 50, 78, 112].forEach((d, i) => { px(x, '#2A3146', 0, WB + d, OW, 1); for (let gx = (i % 2) * 40; gx < OW; gx += 80) px(x, '#2A3146', gx, WB + d, 1, [10, 14, 20, 28, 34, 30][i]); });
  g = x.createLinearGradient(0, WB, 0, OH); g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.3, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, WB, OW, OH - WB);
  // mobiliario fijo
  px(x, '#10141F', 30, FY - 64, 34, 64); px(x, '#48557A', 30, FY - 64, 32, 62); for (let i = 0; i < 3; i++) { px(x, '#333E5E', 33, FY - 60 + i * 20, 26, 17); px(x, '#C9D2E0', 43, FY - 53 + i * 20, 6, 2); }
  px(x, '#10141F', 262, FY - 58, 20, 58); px(x, '#D6DEEE', 263, FY - 34, 17, 33); px(x, '#6FB6E8', 264, FY - 58, 15, 24); px(x, '#A9D8F2', 265, FY - 57, 5, 20);
  const P = buildProps();
  x.drawImage(P.plant, 500, FY - 26); x.drawImage(P.plant, 1090, FY - 26); x.drawImage(P.plant, 1104, FY - 30);
  px(x, '#10141F', 1040, FY - 44, 44, 44); px(x, '#56628A', 1040, FY - 44, 42, 42); px(x, '#D6DEEE', 1046, FY - 56, 30, 13); px(x, '#10141F', 1050, FY - 50, 22, 3);
  // escritorios: tablero, trasera y monitor (el frente se dibuja aparte)
  const mons = [];
  const desk = (X, hero) => {
    px(x, '#1C2236', X + 12, FY - 48, 82, 40);                        // fondo oscuro bajo la mesa
    px(x, '#10141F', X + 6, FY - 52, 94, 5); px(x, '#8A7458', X + 6, FY - 53, 93, 4); px(x, '#B09674', X + 6, FY - 53, 93, 1);
    px(x, '#10141F', X + 66, FY - 60, 12, 2); px(x, '#3A4460', X + 70, FY - 66, 4, 8); px(x, '#3A4460', X + 64, FY - 56, 16, 3);
    px(x, '#07090F', X + 50, FY - 92, 44, 30); px(x, '#232A40', X + 51, FY - 91, 42, 28);
    mons.push({ x: X + 53, y: FY - 89, w: 38, h: 24, hero });
    if (!hero) { x.drawImage(P.doc, X + 14, FY - 60); px(x, '#C9D2E0', X + 30, FY - 56, 14, 3); px(x, '#E4EAF4', X + 31, FY - 58, 12, 2); }
  };
  DESKS.forEach(X => desk(X, false)); desk(HX, true);
  /* --- primer plano: siluetas para el parallax --- */
  const fg = makeCanvas(1800, OH), f = fg.x;
  for (let i = 0; i < 9; i++) {
    const bx = 40 + i * 200 + hash(i * 9) * 60;
    if (bx > 1030 && bx < 1420) continue;                           // despeja el encuadre final
    px(f, '#080A12', bx, 352, 150, 48); px(f, '#101422', bx, 352, 150, 2);
    px(f, '#080A12', bx + 30, 322, 44, 30); px(f, '#080A12', bx + 48, 348, 8, 6);
    if (i % 2) { px(f, '#080A12', bx + 110, 300, 5, 52); px(f, '#080A12', bx + 100, 290, 26, 12); }
    else { px(f, '#080A12', bx + 104, 336, 22, 16); for (const [lx, ly, lw, lh] of [[108, 300, 8, 38], [98, 312, 9, 26], [120, 308, 9, 30], [113, 292, 5, 14], [92, 322, 8, 10], [128, 320, 8, 10]]) px(f, '#080A12', bx + lx, ly, lw, lh); }
  }
  px(f, '#080A12', 0, 384, 1800, 16);
  return { far: far.c, mid: mid.c, fg: fg.c, mons, P };
}

/* trocea un sprite en bloques de color (para la desintegracion) */
export function shards(canvas, step, seed) {
  const w = canvas.width, h = canvas.height;
  const d = canvas.getContext('2d').getImageData(0, 0, w, h).data, out = [];
  for (let y = 0; y < h; y += step) for (let xx = 0; xx < w; xx += step) {
    const i = (y * w + xx) * 4;
    if (d[i + 3] < 128) continue;
    const n = out.length + seed;
    out.push({ dx: xx - w / 2, dy: y - h / 2, c: 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')', dl: hash(n * 3.7) * 0.34, k: hash(n * 9.1) });
  }
  return out;
}
