import { makeCanvas } from '../../graphics/canvas.js';

const ink = '#172c40',
  shadow = '#354c60',
  steel = '#738b9a',
  pale = '#cfdddd',
  aqua = '#65d5ce',
  amber = '#e8af58';
const box = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
function panel(c, x, y, w, h, color) {
  box(c, ink, x, y, w, h);
  box(c, color, x + 1, y + 1, w - 2, h - 2);
  box(c, pale, x + 2, y + 1, w - 4, 1);
  box(c, shadow, x + 2, y + h - 3, w - 4, 2);
}
function parcel(c, x, y, w = 5, h = 4) {
  box(c, '#77573d', x, y, w, h);
  box(c, '#cfa26b', x, y, w, h - 1);
  box(c, '#e8c894', x + Math.floor(w / 2), y, 1, h - 1);
}
function roller(c, x, y, w, h) {
  panel(c, x, y, w, h, steel);
  for (let i = x + 3; i < x + w - 2; i += 3) box(c, '#a9b9bc', i, y + 2, 1, h - 4);
}
function robotFloor() {
  const { c, x: g } = makeCanvas(360, 160);
  g.scale(2, 2);
  panel(g, 0, 0, 180, 80, '#516779');
  for (let y = 4; y < 77; y += 6) for (let x = 4; x < 176; x += 6) box(g, '#647c88', x, y, 1, 1);
  // Carriles de circulación alrededor de los módulos de almacenamiento.
  for (const x of [8, 142]) box(g, '#354e60', x, 9, 7, 62);
  for (const y of [8, 64]) box(g, '#354e60', 8, y, 141, 7);
  for (let x = 17; x < 143; x += 9) for (const y of [11, 67]) box(g, '#93a59f', x, y, 4, 1);
  for (const x of [22, 51, 80, 109]) {
    for (const y of [20, 43]) {
      panel(g, x, y, 21, 16, '#456277');
      for (let k = 0; k < 3; k++) {
        parcel(g, x + 2 + k * 6, y + 3, 5, 4);
        parcel(g, x + 2 + k * 6, y + 9, 5, 4);
      }
      box(g, amber, x + 1, y + 14, 19, 1);
    }
  }
  panel(g, 152, 12, 22, 47, '#798f98');
  roller(g, 150, 48, 26, 9);
  panel(g, 153, 14, 18, 12, '#36596b');
  box(g, aqua, 156, 17, 11, 3);
  for (let x = 3; x < 179; x += 7) {
    box(g, '#e6ac59', x, 2, 4, 1);
    box(g, '#e6ac59', x, 77, 4, 1);
  }
  return c;
}

// Circuito cerrado de los robots móviles, medido en unidades del dibujo cenital.
const lap = 2 * (134 + 56);
function circuit(distance) {
  let d = distance % lap;
  if (d < 134) return [11 + d, 11, 1, 0];
  d -= 134;
  if (d < 56) return [145, 11 + d, 0, 1];
  d -= 56;
  if (d < 134) return [145 - d, 67, -1, 0];
  return [11, 67 - (d - 134), 0, -1];
}
export function drawRobots(ctx, x, y, w, h, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 180, h / 80);
  for (let i = 0; i < 4; i++) {
    const [px, py, dx, dy] = circuit(time * 10 + (i * lap) / 4);
    const a = Math.round(px),
      b = Math.round(py);
    box(ctx, ink, a - 4, b - 3, 9, 7);
    box(ctx, i % 2 ? '#db9850' : '#47bcba', a - 3, b - 2, 7, 5);
    if (i % 2) parcel(ctx, a - 2, b - 2, 4, 3);
    else box(ctx, '#263b50', a - 1, b - 1, 3, 2);
    box(ctx, '#e2fbd6', a + dx * 3, b + dy * 2, 2, 1);
  }
  const phase = time * 1.5,
    jointX = 162 + Math.sin(phase) * 4,
    jointY = 35 + Math.cos(phase) * 3;
  const tipX = 161 + Math.sin(phase) * 8,
    tipY = 43 + Math.cos(phase) * 7;
  ctx.lineCap = 'square';
  for (const [color, width] of [
    [ink, 4],
    [amber, 2]
  ]) {
    ctx.beginPath();
    ctx.moveTo(162, 29);
    ctx.lineTo(jointX, jointY);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  panel(ctx, 159, 26, 6, 6, steel);
  parcel(ctx, 151 + ((time * 5) % 19), 50);
  ctx.restore();
}

export function productionSprite(kind) {
  if (kind === 'robotCell') return robotFloor();
  const { c, x: g } = makeCanvas(72, 52);
  if (kind === 'verticalStorage') {
    // Almacén vertical visto desde arriba, con bandejas laterales y estación de extracción.
    panel(g, 2, 1, 68, 50, '#8ca1ab');
    panel(g, 6, 4, 60, 35, shadow);
    for (const x of [9, 45])
      for (let y = 7; y < 35; y += 5) {
        box(g, '#b9c7c7', x, y, 16, 3);
        box(g, '#657b83', x + 2, y + 1, 7, 1);
      }
    panel(g, 28, 5, 14, 31, '#425b6a');
    panel(g, 28, 17, 14, 8, amber);
    panel(g, 13, 40, 39, 9, '#203c4a');
    roller(g, 16, 40, 31, 7);
    panel(g, 55, 39, 10, 9, '#2c5162');
    box(g, aqua, 57, 41, 6, 2);
    return c;
  }
  panel(g, 2, 7, 68, 42, steel);
  panel(g, 5, 3, 62, 31, '#b8cacb');
  if (kind === 'assembly') {
    roller(g, 6, 15, 59, 15);
    for (const x of [17, 37, 51]) {
      box(g, '#39735d', x, 17, 10, 6);
      box(g, '#c5aa69', x + 2, 18, 4, 2);
    }
    panel(g, 7, 4, 14, 9, shadow);
    box(g, aqua, 10, 6, 8, 2);
  } else if (kind === 'mrt') {
    panel(g, 8, 8, 41, 22, '#31586b');
    roller(g, 10, 23, 37, 6);
    box(g, '#96ccd0', 11, 11, 34, 2);
    box(g, amber, 27, 12, 5, 9);
    box(g, '#417a64', 21, 22, 14, 3);
    for (const x of [54, 60]) panel(g, x, 10, 5, 15, steel);
  } else {
    const optics = kind === 'inspection';
    panel(g, 9, 6, 34, 19, '#294c60');
    box(g, '#173449', 12, 9, 28, 12);
    for (let i = 0; i < 8; i++)
      box(g, optics ? '#80d3b8' : aqua, 14 + i * 3, 15 + Math.round(Math.sin(i * 1.7) * 3), 3, 1);
    box(g, shadow, 22, 25, 6, 3);
    panel(g, 46, 13, 16, 16, '#6a838d');
    if (optics) {
      panel(g, 48, 9, 10, 18, steel);
      box(g, ink, 49, 25, 8, 4);
    } else for (const x of [48, 54, 59]) box(g, amber, x, 16, 2, 7);
  }
  for (const x of [8, 38]) panel(g, x, 35, 25, 11, '#768e9b');
  box(g, '#c5d2d1', 17, 37, 7, 2);
  box(g, '#839ca8', 44, 38, 12, 1);
  box(g, ink, 5, 48, 6, 3);
  box(g, ink, 61, 48, 6, 3);
  return c;
}
