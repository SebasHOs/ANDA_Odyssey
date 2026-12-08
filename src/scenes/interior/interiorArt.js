// Atlas recortado del interior original y equipo industrial dibujado a su misma escala.
import { makeCanvas } from '../../graphics/canvas.js';
import { drawPilotDoor } from '../../graphics/pilotDoor.js';
import { POSTS } from '../../challenges/reto01/layout.js';
import { eggSprite } from '../../challenges/eggs/eggSprites.js';
import { ameSprite, npcKind, npcFrames, dinerKind, dinerFrames } from './ameFurniture.js';
import { drawText, textW, F57 } from '../../graphics/pixelFont.js';
import { productionSprite, drawRobots } from './productionArt.js';
import { drawEsdReader, drawEsdScan } from './esdArt.js';
import { GROUND_FLOOR, MANUFACTURING, LAB_EXTENSION, TILE, SCALE } from './interiorMap.js';

const ATLAS = {
  desk: [2, 2, 167, 110],
  locker: [292, 2, 68, 100],
  shop: [2, 118, 362, 91],
  fridge: [367, 118, 82, 106],
  plant: [452, 118, 49, 87],
  terminal: [2, 227, 126, 152],
  kitchen: [201, 227, 75, 76]
};
const visible = (x0, y0, x1, y1, v) => x1 >= v[0] && x0 <= v[2] && y1 >= v[1] && y0 <= v[3];

// El mosaico y las marcas se rasterizan una vez, en coordenadas de la planta.
// Todas las salas y los cruces comparten exactamente las mismas juntas.
function makeFloor(map) {
  const { c, x: ctx } = makeCanvas(Math.ceil(map.size.w / SCALE), Math.ceil(map.size.h / SCALE));
  const { c: tile, x: brush } = makeCanvas(TILE, TILE);
  brush.fillStyle = '#8b9ba7';
  brush.fillRect(0, 0, TILE, TILE);
  brush.fillStyle = '#7c8d99';
  brush.fillRect(0, 0, TILE, 1);
  brush.fillRect(0, 0, 1, TILE);
  brush.fillStyle = '#97a6b0';
  brush.fillRect(1, 1, TILE - 1, 1);
  // El Piso Pilot (map.production) trae su propia franja restringida y la cinta de sus zonas.
  const restricted = map === GROUND_FLOOR ? MANUFACTURING.map((area) => area.bounds) : map.restricted ?? [];
  const surfaces = map === GROUND_FLOOR ? [...map.footprint, ...restricted, LAB_EXTENSION] : [...map.footprint, ...restricted];
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.beginPath();
  for (const [l, t, r, b] of surfaces) ctx.rect(l, t, r - l, b - t);
  ctx.fill();
  if (map !== GROUND_FLOOR && !map.production) return c;

  ctx.fillStyle = 'rgba(29,46,65,.36)';
  for (const [l, t, r, b] of restricted) ctx.fillRect(l, t, r - l, b - t);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#d8bd66';
  for (const area of map.areas) {
    if (!area.tape) continue;
    const [l, t, r, b] = area.bounds;
    ctx.strokeRect(l + 0.5, t + 0.5, r - l - 1, b - t - 1);
  }
  if (map !== GROUND_FLOOR) return c;
  const [left, top, right, bottom] = LAB_EXTENSION;
  for (let y = top + 1; y < bottom - 3; y += 6) {
    ctx.fillStyle = '#34505f';
    ctx.fillRect(left - 5, y, 3, 5);
    ctx.fillStyle = '#e5bc62';
    ctx.fillRect(left - 5, y, 3, 2);
  }
  for (let x = left + 6; x < right - 3; x += 12) {
    ctx.fillStyle = '#8ab0b5';
    ctx.fillRect(x, top + 2, 7, 1);
    ctx.fillRect(x, bottom - 3, 7, 1);
  }
  const fade = ctx.createLinearGradient(left, 0, right, 0);
  fade.addColorStop(0, 'rgba(12,23,40,0)');
  fade.addColorStop(0.55, 'rgba(12,23,40,.55)');
  fade.addColorStop(1, '#0c1728');
  ctx.fillStyle = fade;
  ctx.fillRect(left, top, right - left, bottom - top);

  ctx.fillStyle = '#334f66';
  ctx.fillRect(781, 1125, 36, 15);
  ctx.fillStyle = '#70d9b4';
  ctx.fillRect(781, 1125, 36, 1);
  ctx.strokeStyle = '#b4ffdf';
  for (const x of [785, 797, 809]) {
    ctx.beginPath();
    ctx.moveTo(x - 3, 1132);
    ctx.lineTo(x, 1135);
    ctx.lineTo(x + 3, 1132);
    ctx.stroke();
  }
  ctx.fillStyle = '#e1bf74';
  for (const y of [1024, 1060]) for (let x = 829; x < 1030; x += 15) ctx.fillRect(x, y, 8, 1);
  comedorLight(ctx);
  return c;
}

/* Comedor convertido en sede de la AI Week: charcos de luz de las lámparas, sombra
   junto a los muros y un rótulo pintado en el suelo del pasillo central. Todo entra en
   el mosaico pre-rasterizado, así que no cuesta nada por fotograma. */
function comedorLight(ctx) {
  const [left, top, right, bottom] = [818, 947, 1099, 1139];
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  for (const [lx, ly] of [[860, 988], [931, 988], [1002, 988], [880, 1046], [960, 1046], [860, 1104], [931, 1104], [1002, 1104]]) {
    const pool = ctx.createRadialGradient(lx, ly, 2, lx, ly, 40);
    pool.addColorStop(0, 'rgba(255,246,216,.16)');
    pool.addColorStop(0.5, 'rgba(255,240,198,.07)');
    pool.addColorStop(1, 'rgba(255,240,198,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 40, 25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* Rodapié en sombra: el suelo gana fondo sin oscurecer el centro de la sala.
     La franja se pinta en el primer rectángulo y el degradado va del punto oscuro,
     junto al muro, al punto transparente, hacia el centro de la sala. */
  const band = ([rx, ry, rw, rh], from, to) => {
    const fade = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
    fade.addColorStop(0, 'rgba(6,14,28,.42)');
    fade.addColorStop(1, 'rgba(6,14,28,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(rx, ry, rw, rh);
  };
  band([left, top, right - left, 24], [left, top], [left, top + 24]);
  band([left, bottom - 18, right - left, 18], [left, bottom], [left, bottom - 18]);
  band([left, top, 20, bottom - top], [left, top], [left + 20, top]);
  band([right - 16, top, 16, bottom - top], [right, top], [right - 16, top]);
  // Franja y rótulo frente a las estaciones: orienta al jugador recién llegado.
  ctx.fillStyle = 'rgba(95,210,255,.22)';
  ctx.fillRect(832, 1057, 196, 1);
  ctx.fillRect(832, 1060, 196, 1);
  drawText(ctx, 'AI WEEK 2026', 890, 1064, 1, 'rgba(207,233,255,.5)', F57);
  ctx.restore();
}

// Equipo con contorno oscuro, cara frontal sombreada, remaches y luces de estado.
function equipment(kind) {
  const { c, x } = makeCanvas(96, 72);
  const box = (color, a, b, w, h) => {
    x.fillStyle = color;
    x.fillRect(a, b, w, h);
  };
  const ink = '#142238',
    steel = '#6885a2',
    pale = '#c1d3e4',
    glow = '#82fff4';
  function panel(a, b, w, h, face, top) {
    box(ink, a, b, w, h);
    box(face, a + 2, b + 2, w - 4, h - 4);
    box(top, a + 2, b + 2, w - 4, 3);
    box('#263c54', a + 2, b + h - 5, w - 4, 3);
    box('rgba(255,255,255,.35)', a + 2, b + 4, 2, h - 9);
  }
  if (kind === 'machine' || kind === 'smt') {
    panel(3, 21, 90, 47, steel, pale);
    panel(7, 12, 69, 38, '#cedbe1', '#edf3e9');
    panel(12, 16, 48, 29, '#31768b', '#abc4d5');
    box('#173349', 16, 21, 40, 15);
    box('#38647d', 18, 23, 35, 8);
    box('#51bebd', 24, 26, 20, 3);
    box('#b3eae1', 29, 26, 4, 2);
    for (const a of [20, 29, 38, 47]) {
      box('#748f96', a, 31, 4, 2);
      box('#293e57', a + 1, 33, 3, 2);
    }
    box('rgba(184,238,246,.35)', 18, 21, 2, 9);
    box('rgba(190,245,251,.22)', 21, 21, 3, 5);
    box('#eaf0eb', 9, 15, 54, 1);
    box('#869aa5', 59, 17, 2, 24);
    box('#84a3b7', 14, 40, 39, 2);
    box('#335267', 64, 23, 6, 3);
    panel(69, 18, 20, 19, '#344b62', pale);
    box('#418da2', 73, 23, 12, 8);
    box(glow, 74, 25, 6, 2);
    box('#53e9a2', 79, 33, 3, 2);
    box('#344858', 10, 50, 53, 6);
    for (let i = 12; i < 61; i += 5) box('#b7c8cb', i, 51, 2, 4);
    box('#395261', 68, 49, 17, 10);
    box('#9db5bd', 70, 50, 13, 1);
    for (const a of [10, 61, 85]) {
      box('#23394a', a, 62, 2, 2);
      box('#aec1c7', a, 62, 1, 1);
    }
    box('#d9e2dd', 49, 44, 12, 3);
    box('#8e9da4', 52, 45, 6, 1);
    box('#efb749', 79, 14, 4, 3);
    box('#fce0a0', 79, 14, 2, 1);
    box('#17293a', 14, 67, 9, 3);
    box('#17293a', 74, 67, 9, 3);
    if (kind === 'smt') {
      box('#263e4d', 8, 57, 52, 5);
      for (let i = 8; i < 57; i += 10) box('#f4c86a', i, 57, 5, 4);
      box(ink, 83, 3, 4, 16);
      box('#6df6aa', 82, 3, 6, 5);
      box('#f5cd70', 82, 8, 6, 4);
    }
  } else if (kind === 'rack' || kind === 'crates') {
    panel(2, 2, 92, 68, '#40596d', '#9faeb6');
    const carton = ['#c08e55', '#cba773', '#9a7156', '#b09a78'];
    for (let row = 0; row < 2; row++) {
      const y = 8 + row * 29;
      for (let i = 0; i < 3; i++) {
        const a = 10 + i * 26;
        panel(a, y, 23, 24, carton[(i + row) % 4], '#e0bc85');
        box('#a07c55', a + 11, y + 5, 3, 13);
        box('#ede3bd', a + 3, y + 12, 7, 5);
        box('#715c50', a + 4, y + 14, 4, 1);
      }
      box('#182f44', 5, y + 21, 86, 6);
      box(kind === 'rack' ? '#df9748' : '#aa855e', 5, y + 21, 86, 3);
    }
    for (const a of [3, 88]) {
      box('#243a49', a, 2, 5, 68);
      box('#8bacc1', a, 3, 2, 65);
    }
  } else if (kind === 'bed') {
    panel(3, 11, 90, 49, '#67959f', pale);
    panel(8, 15, 79, 33, '#bcd9db', '#ecf0eb');
    box('#f1e8da', 10, 18, 18, 21);
    box('#69b5bb', 32, 20, 50, 27);
    box('#42848c', 34, 38, 46, 5);
    box(steel, 7, 55, 5, 11);
    box(steel, 84, 55, 5, 11);
  } else if (kind === 'basin') {
    panel(3, 7, 90, 58, '#c4d1dd', '#f3f5ee');
    for (const [color, cy, rx, ry] of [
      ['#68828e', 35, 32, 17],
      ['#e4eee8', 33, 30, 14],
      ['#b2cbd0', 36, 24, 9]
    ]) {
      x.fillStyle = color;
      x.beginPath();
      x.ellipse(48, cy, rx, ry, 0, 0, Math.PI * 2);
      x.fill();
    }
    box('#4c6473', 45, 9, 7, 16);
    box('#c4d3d7', 46, 10, 4, 13);
    box('#718994', 47, 22, 8, 4);
    box('#748b92', 46, 37, 5, 3);
  }
  return c;
}

export class InteriorArt {
  constructor(atlas, map = GROUND_FLOOR) {
    this.atlas = atlas;
    this.layouts = new Map();
    const shadow = makeCanvas(64, 16);
    const shade = shadow.x.createRadialGradient(32, 32, 1, 32, 32, 31);
    shade.addColorStop(0, 'rgba(14,26,44,.45)');
    shade.addColorStop(1, 'rgba(14,26,44,0)');
    shadow.x.scale(1, 0.25);
    shadow.x.fillStyle = shade;
    shadow.x.fillRect(0, 0, 64, 64);
    this.shadow = shadow.c;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.npcState = new Map();
    this.equipment = {};
    this.setMap(map);
  }
  setMap(map) {
    this.map = map;
    this.baseView = null;
    this.nearby = null;
    if (!this.layouts.has(map)) this.layouts.set(map, this.prepareLayout(map));
    const layout = this.layouts.get(map);
    this.ground = layout.ground;
    this.props = layout.props;
  }
  prepareLayout(map) {
    const industrial = new Set(['machine', 'smt', 'rack', 'crates', 'bed', 'basin']);
    const production = new Set([
      'robotCell',
      'verticalStorage',
      'inspection',
      'testBench',
      'mrt',
      'assembly'
    ]);
    for (const kind of new Set(map.fixtures.map((f) => f.kind))) {
      if (ATLAS[kind] || this.equipment[kind]) continue;
      if (kind.startsWith('egg-')) this.equipment[kind] = eggSprite(kind.slice(4));
      else if (production.has(kind)) this.equipment[kind] = productionSprite(kind);
      else this.equipment[kind] = industrial.has(kind) ? equipment(kind) : ameSprite(kind);
    }
    return { ground: makeFloor(map), props: [...map.fixtures].sort((a, b) => a.y - b.y) };
  }
  floors(ctx, view) {
    ctx.drawImage(this.ground, 0, 0);
    for (const w of this.map.walls) this.wall(ctx, w, view);
  }
  // Un solo recorte en píxeles del mundo, reutilizado al caminar. Las paredes se
  // dibujan a su escala original. Las puertas, los muebles y los jugadores siguen delante.
  mobileFloor(ctx, cam, vw, vh, view) {
    const margin = 72;
    const width = vw + 2*margin, height = vh + 2*margin;
    if (width*height > 1000000) { this.floors(ctx,view); return; }
    const ox = cam.ox, oy = cam.oy, old = this.baseView;
    if (!old || ox < old.x || oy < old.y || ox+vw > old.right || oy+vh > old.bottom) {
      const left=ox-margin, top=oy-margin;
      if (!this.baseBuffer) this.baseBuffer=makeCanvas(width,height);
      const {c,x}=this.baseBuffer;
      if (c.width!==width) c.width=width;
      if (c.height!==height) c.height=height;
      x.setTransform(1,0,0,1,0,0);
      x.fillStyle='#0c1728'; x.fillRect(0,0,width,height);
      x.imageSmoothingEnabled=false;
      x.setTransform(SCALE,0,0,SCALE,-left,-top);
      this.floors(x,[left/SCALE,top/SCALE,(left+width)/SCALE,(top+height)/SCALE]);
      this.baseView={x:left,y:top,right:left+width,bottom:top+height};
    }
    ctx.drawImage(this.baseBuffer.c,ox-this.baseView.x,oy-this.baseView.y,vw,vh,
      ox/SCALE,oy/SCALE,vw/SCALE,vh/SCALE);
  }
  visibleObjects(view,doors) {
    const old=this.nearby;
    if (old && old.source===doors && view[0]>=old.bounds[0] && view[1]>=old.bounds[1] &&
      view[2]<=old.bounds[2] && view[3]<=old.bounds[3]) return old;
    const bounds=[view[0]-24,view[1]-24,view[2]+24,view[3]+24];
    // 40 de margen arriba: los compañeros animados y los secretos sobresalen de su base.
    const props=this.props.filter(f=>visible(f.x-f.w/2-2,f.y-f.h-40,f.x+f.w/2+2,f.y+5,bounds));
    // Las hojas de las cabinas giran hasta 90 grados y el lector ESD sobresale de la jamba.
    const gates=doors.filter(d=>{
      const pad=Math.max(28,d.end-d.start+4);
      return d.axis==='h' ? visible(d.start-pad,d.fixed-pad,d.end+pad,d.fixed+pad,bounds) :
        visible(d.fixed-pad,d.start-pad,d.fixed+pad,d.end+pad,bounds);
    });
    this.nearby={bounds,source:doors,props,gates};
    return this.nearby;
  }
  wall(ctx, { axis, fixed, start, end, material }, view) {
    const horizontal = axis === 'h';
    const x = horizontal ? start : fixed - 1.6,
      y = horizontal ? fixed - 8 : start;
    const w = horizontal ? end - start : 3.2,
      h = horizontal ? 10 : end - start;
    if (
      !visible(
        x - 2,
        y - (material === 'glass' || material === 'blueGlass' ? 7 : 2),
        x + w + 4,
        y + h + 4,
        view
      )
    )
      return;
    if (material === 'mesh') {
      // Malla galvanizada vista desde arriba: rombos y postes al este del rack.
      const l = fixed - 3,
        r = fixed + 2;
      ctx.fillStyle = 'rgba(43,64,75,.36)';
      ctx.fillRect(l, start, r - l, end - start);
      ctx.strokeStyle = '#b6c9ce';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (let y = start; y + 6 <= end; y += 6) {
        ctx.moveTo(l, y);
        ctx.lineTo(r, y + 3);
        ctx.lineTo(l, y + 6);
        ctx.moveTo(r, y);
        ctx.lineTo(l, y + 3);
        ctx.lineTo(r, y + 6);
      }
      ctx.stroke();
      ctx.fillStyle = '#526875';
      ctx.fillRect(l, start, 0.8, end - start);
      ctx.fillRect(r, start, 0.8, end - start);
      ctx.fillStyle = '#c8d6d6';
      ctx.fillRect(l - 0.5, start, 0.5, end - start);
      for (let y = start; y < end; y += 24) {
        ctx.fillStyle = '#304453';
        ctx.fillRect(l - 1, y, r - l + 3, 2);
        ctx.fillStyle = '#d5dedd';
        ctx.fillRect(l - 1, y, r - l + 2, 0.7);
      }
      ctx.fillStyle = '#304453';
      ctx.fillRect(l - 1, end - 2, r - l + 3, 2);
      return;
    }
    if (material === 'partition') {
      ctx.fillStyle = '#475b6d';
      ctx.fillRect(
        horizontal ? start : fixed - 1,
        horizontal ? fixed - 4 : start,
        horizontal ? end - start : 2,
        horizontal ? 5 : end - start
      );
      ctx.fillStyle = '#afc3ca';
      ctx.fillRect(
        horizontal ? start : fixed - 1,
        horizontal ? fixed - 4 : start,
        horizontal ? end - start : 0.65,
        horizontal ? 1 : end - start
      );
      return;
    }
    if (material === 'glass' || material === 'blueGlass') {
      const left = horizontal ? start : fixed - 1.1,
        top = horizontal ? fixed - 14 : start;
      const width = horizontal ? end - start : 2.2,
        height = horizontal ? 15 : end - start;
      ctx.fillStyle = material === 'blueGlass' ? 'rgba(53,135,225,.62)' : 'rgba(75,167,183,.48)';
      ctx.fillRect(left, top, width, height);
      ctx.fillStyle = '#b6e1e7';
      ctx.fillRect(left, top, horizontal ? width : 0.65, horizontal ? 0.8 : height);
      ctx.fillStyle = '#425a71';
      ctx.fillRect(
        horizontal ? left : left + width,
        horizontal ? fixed : top,
        horizontal ? width : 0.7,
        horizontal ? 1.1 : height
      );
      for (let pos = start; pos < end; pos += 19) {
        ctx.fillStyle = '#536e82';
        ctx.fillRect(
          horizontal ? pos : left,
          horizontal ? top : pos,
          horizontal ? 0.8 : width,
          horizontal ? height : 0.8
        );
        if (horizontal && pos + 7 < end) {
          ctx.strokeStyle = 'rgba(224,251,252,.55)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(pos + 2, top + 8);
          ctx.lineTo(pos + 6, top + 3);
          ctx.stroke();
        }
      }
      return;
    }
    ctx.fillStyle = 'rgba(17,33,57,.28)';
    ctx.fillRect(x + 1, y + 3, w + 1, h + 1);
    ctx.fillStyle = '#16263c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#647e9c';
    ctx.fillRect(x + 0.45, y + 0.5, horizontal ? w - 0.9 : 1, horizontal ? 2 : h - 1);
    ctx.fillStyle = '#b8c8d4';
    ctx.fillRect(x + 0.5, y + 0.5, horizontal ? w - 1 : 0.5, horizontal ? 0.55 : h - 1);
    if (horizontal) {
      ctx.fillStyle = '#354b67';
      ctx.fillRect(x + 0.5, y + 3, w - 1, 4);
      for (let a = start + 16; a < end - 8; a += 54) {
        ctx.fillStyle = '#23364b';
        ctx.fillRect(a, y + 2, 0.8, 6);
        ctx.fillStyle = '#9eb5c9';
        ctx.fillRect(a + 3, y + 3, 8, 1);
        ctx.fillStyle = '#d9efed';
        ctx.fillRect(a + 4, y + 3, 6, 0.6);
      }
    }
  }
  door(ctx, d, scanProgress = null) {
    ctx.save();
    ctx.translate(d.axis === 'h' ? d.start : d.fixed, d.axis === 'h' ? d.fixed : d.start);
    if (d.axis === 'v') ctx.rotate(Math.PI / 2);
    const w = d.end - d.start;
    if (d.id.startsWith('cabina-')) {
      // Hoja abatible dentro de la cabina. El pestillo distingue la puerta de la partición.
      const intoStall = d.axis === 'h' || d.id.startsWith('cabina-mujeres') ? 1 : -1;
      ctx.rotate((intoStall * d.open * Math.PI) / 2);
      ctx.fillStyle = '#526b7a';
      ctx.fillRect(0, -3, w, 4);
      ctx.fillStyle = '#bbd0cf';
      ctx.fillRect(0, -3, w, 1);
      ctx.fillStyle = '#edd198';
      ctx.fillRect(w - 3, -2, 1.5, 1.5);
      ctx.restore();
      return;
    }
    const leaf = (w / 2) * (1 - d.open);
    ctx.fillStyle = '#64829a';
    ctx.fillRect(0, -1, w, 2);
    for (const x of [0, w - leaf])
      if (leaf > 0.2) {
        ctx.fillStyle = '#1a3249';
        ctx.fillRect(x, -10, leaf, 11);
        ctx.fillStyle = '#5493b4';
        ctx.fillRect(x + 0.4, -8, Math.max(0.2, leaf - 0.8), 6);
        ctx.fillStyle = '#afe2ea';
        ctx.fillRect(x + 0.6, -8, Math.max(0.2, leaf - 1.2), 1);
      }
    ctx.restore();
    if (d.access === 'esd') drawEsdReader(ctx, d, scanProgress);
  }
  furniture(ctx, f, view, time = 0, hero = null, game = null) {
    const x = f.x - f.w / 2,
      y = f.y - f.h;
    if (!visible(x, y, x + f.w, f.y + 1, view)) return;
    // Un secreto sólo está a la vista si ya se desbloqueó y su dueño no lo ha recogido.
    if (f.kind.startsWith('egg-')) {
      if (!game?.ui?.eggs?.shown(f.kind.slice(4))) return;
      ctx.drawImage(this.equipment[f.kind], x, y, f.w, f.h);
      this.eggShine(ctx, f, x, y, time);
      return;
    }
    // La pantalla principal y la terminal central se encienden al completar el reto.
    if (f.kind === 'aiScreen' || f.kind === 'r1Core') {
      if (game?.ui?.reto01?.lit(f.kind === 'r1Core' ? 'core' : 'screen')) {
        const key = f.kind + 'On';
        this.equipment[key] ??= ameSprite(key);
        ctx.drawImage(this.equipment[key], x, y, f.w, f.h);
        return;
      }
    }
    const npc = npcKind(f.kind);
    if (npc) return this.npc(ctx, f, npc, x, y, time, hero);
    const seated = dinerKind(f.kind);
    if (seated) return this.diner(ctx, f, seated.base, x, y, time);
    const crop = ATLAS[f.kind];
    if (f.depth > 0) ctx.drawImage(this.shadow, x - 1, f.y - 2, f.w + 3, 6);
    if (crop) ctx.drawImage(this.atlas, ...crop, x, y, f.w, f.h);
    else ctx.drawImage(this.equipment[f.kind], x, y, f.w, f.h);
    if (f.kind === 'robotCell') drawRobots(ctx, x, y, f.w, f.h, this.reducedMotion.matches ? 0 : time);
  }
  /* Tecleo continuo con parpadeo y, al acercarse el jugador, un saludo de 1,8 s que se rearma al
     alejarse. El estado se guarda por compañero para que cuerpo y manos compartan cuadro: el
     cuerpo, que se pinta antes, es quien mide la distancia. */
  npc(ctx, f, npc, x, y, time, hero) {
    const frames = npcFrames(npc.base)[npc.hands ? 'hands' : 'body'];
    let state = this.npcState.get(npc.base);
    if (!state) this.npcState.set(npc.base, (state = { near: false, greetUntil: -1, phase: this.npcState.size * 0.7 }));
    if (!npc.hands && hero) {
      const d = Math.hypot(hero[0] - f.x, hero[1] - f.y);
      if (!state.near && d < 30) {
        state.near = true;
        state.greetUntil = time + 1.8;
      } else if (state.near && d > 38) state.near = false;
    }
    const still = this.reducedMotion.matches,
      t = time + state.phase;
    let frame;
    if (time < state.greetUntil) frame = npc.hands ? frames.wave : frames.wave[still ? 0 : Math.floor(t * 4) % 2];
    else if (still) frame = frames.type[0];
    else if (!npc.hands && t % 4 < 0.18) frame = frames.blink;
    else frame = frames.type[Math.floor(t * 6) % 3];
    ctx.drawImage(frame, x, y, f.w, f.h);
  }
  /* Destello breve sobre un secreto: una chispa de cuatro brazos que aparece medio
     segundo cada tres, con la fase repartida por su posición. No es un marcador de mapa
     —sólo se ve si el objeto está en pantalla—, pero evita que pase desapercibido. */
  eggShine(ctx, f, x, y, time) {
    if (this.reducedMotion.matches) return;
    const beat = (time + (f.x % 7) * 0.43) % 3;
    if (beat > 0.6) return;
    const k = Math.sin((beat / 0.6) * Math.PI);
    const cx = x + f.w * 0.74, cy = y + f.h * 0.22;
    const arm = 1.4 + k * 2.2;
    ctx.save();
    ctx.globalAlpha = 0.95 * k;
    ctx.fillStyle = '#FFF6D8';
    ctx.fillRect(cx - 0.4, cy - arm, 0.8, arm * 2);
    ctx.fillRect(cx - arm, cy - 0.4, arm * 2, 0.8);
    ctx.globalAlpha = 0.5 * k;
    ctx.fillStyle = '#F7C13B';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
    ctx.restore();
  }
  /* Asistentes de las mesas del comedor. Cada uno lleva su propio compás: conversa por
     turnos, parpadea y de vez en cuando bebe. Con "reducir animaciones" se quedan quietos. */
  diner(ctx, f, base, x, y, time) {
    const frames = dinerFrames(base);
    if (this.reducedMotion.matches) { ctx.drawImage(frames.idle, x, y, f.w, f.h); return; }
    const t = time + (base.charCodeAt(base.length - 1) % 7) * 1.9;
    const cycle = t % 11;
    let frame = frames.idle;
    if (cycle < 3.4) frame = frames.talk[Math.floor(t * 2.6) % 2];
    else if (cycle < 4.6) frame = frames.sip;
    else if (cycle % 3.3 < 0.16) frame = frames.blink;
    ctx.drawImage(frame, x, y, f.w, f.h);
  }
  /* Rótulo fijo sobre cada compañero, en píxeles de pantalla como el aviso de interacción. */
  nameplates(ctx, ox, oy, view) {
    for (const f of this.props) {
      const npc = npcKind(f.kind);
      if (!npc || npc.hands || !visible(f.x - 8, f.y - f.h - 6, f.x + 8, f.y, view)) continue;
      const w = textW(npc.name, 1, F57),
        x = Math.round(f.x * SCALE - ox - w / 2),
        y = Math.round((f.y - f.h) * SCALE - oy) - 13;
      ctx.fillStyle = 'rgba(16,14,22,0.82)';
      ctx.fillRect(x - 3, y - 2, w + 6, 12);
      ctx.fillStyle = '#F7E08A';
      ctx.fillRect(x - 3, y + 9, w + 6, 1);
      drawText(ctx, npc.name, x, y, 1, '#FFF4C2', F57);
    }
  }
/* Marcador de misión de una estación del Reto 01: un rombo que flota sobre ella.
     azul = pendiente · dorado = al alcance de la mano · visto verde = resuelta.
     Nunca se pinta en verde antes de que el jugador responda: el estado viene del servidor. */
  marker(ctx, x, y, state, time, still) {
    const done = state === 'done', near = state === 'near';
    const top = y + (still ? 0 : Math.sin(time * 2.6 + x * 0.12) * 1.7);
    const color = done ? '120,255,190' : near ? '255,214,98' : '95,210,255';
    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * (near ? 5 : 3));
    ctx.save();
    const halo = ctx.createRadialGradient(x, top, 0, x, top, 8 + beat * 3);
    halo.addColorStop(0, 'rgba(' + color + ',' + (done ? 0.26 : 0.4 + beat * 0.25) + ')');
    halo.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, top, 8 + beat * 3, 0, Math.PI * 2);
    ctx.fill();
    if (done) {
      ctx.strokeStyle = 'rgba(' + color + ',.95)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 2.8, top + 0.2);
      ctx.lineTo(x - 0.7, top + 2.4);
      ctx.lineTo(x + 3.1, top - 2.6);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const r = (near ? 4.4 : 3.5) + beat * 0.5;
    ctx.fillStyle = 'rgba(' + color + ',.95)';
    ctx.beginPath();
    ctx.moveTo(x, top - r);
    ctx.lineTo(x + r * 0.7, top);
    ctx.lineTo(x, top + r);
    ctx.lineTo(x - r * 0.7, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillRect(x - 0.5, top - r + 1.1, 1, 1.2);
    ctx.strokeStyle = 'rgba(' + color + ',' + (0.2 + beat * 0.4) + ')';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, top + r + 1.2);
    ctx.lineTo(x, top + r + 3.6);
    ctx.stroke();
    ctx.restore();
  }
  /* Los cinco marcadores, con el estado que mande el reto. */
  markers(ctx, game, scene, view, time) {
    const reto = game.ui.reto01;
    if (!reto || this.map !== GROUND_FLOOR) return;
    const still = this.reducedMotion.matches;
    for (const post of POSTS) {
      const [mx, my] = post.mark;
      if (!visible(mx - 12, my - 14, mx + 12, my + 12, view)) continue;
      const state = reto.markerState(post.id, scene?.active?.id);
      if (state) this.marker(ctx, mx, my, state, time, still);
    }
  }
/* Baliza de un acceso a minijuego. (x,y) en píxeles del plano; `on` lo pinta en dorado. */
  beacon(ctx, x, y, time, on, still, hue) {
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.4);
    const color = hue || (on ? '247,193,59' : '96,170,220');
    ctx.save();
    // halo en el suelo
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 13 + pulse * 4);
    halo.addColorStop(0, 'rgba(' + color + ',' + (on ? 0.5 : 0.26) * (0.6 + pulse * 0.4) + ')');
    halo.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(x, y, 13 + pulse * 4, 6 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dos anillos que laten desfasados. No se dibuja flecha: entre la consola y el suelo
    // sólo hay ocho píxeles y se pisaría con la pantalla.
    ctx.strokeStyle = 'rgba(' + color + ',' + (on ? 0.9 : 0.45) + ')';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, 7 + pulse * 2.5, 3.2 + pulse * 1.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - pulse) * (on ? 0.7 : 0.35);
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + pulse * 7, 1.8 + pulse * 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  /* Todas las balizas del plano. El estado sale de la puerta del minijuego. */
  beacons(ctx, game, view, time) {
    const still = this.reducedMotion.matches;
    for (const a of this.map.actions) {
      if (!a.beacon) continue;
      const x = (a.bounds[0] + a.bounds[2]) / 2, y = a.bounds[3];
      if (!visible(x - 16, y - 24, x + 16, y + 10, view)) continue;
      const on = a.id === 'touch-point' ? Boolean(game.ui.touchPoint?.ready()) : true;
      this.beacon(ctx, x, y, time, on, still);
    }
  }
  paint(ctx, cam, game, scene) {
    const { vw, vh } = game.renderer,
      { ox, oy } = cam;
    const view = [ox / SCALE, oy / SCALE, (ox + vw) / SCALE, (oy + vh) / SCALE];
    ctx.fillStyle = '#0c1728';
    ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.translate(-ox, -oy);
    ctx.scale(SCALE, SCALE);
    if (game.touch) this.mobileFloor(ctx,cam,vw,vh,view);
    else this.floors(ctx,view);
    const nearby = this.visibleObjects(view,scene.doors);
    if (this.map === GROUND_FLOOR && visible(588,716,612,732,view)) {
      ctx.save();
      ctx.scale(1/SCALE,1/SCALE);
      drawPilotDoor(ctx,600*SCALE,724*SCALE,1);
      ctx.restore();
    }
    this.beacons(ctx, game, view, game.time);
    for (const d of nearby.gates) this.door(ctx, d, scene.esd?.gate === d ? scene.esd.progress : null);
    // Jugadores (el propio y los demás de la planta) ordenados por profundidad con los muebles.
    const hero = [game.player.x / SCALE, game.player.y / SCALE];
    const actors=this.map===GROUND_FLOOR ? game.presence.inView(cam,game.renderer) : [];
    actors.push(game.player);
    actors.sort((a,b)=>a.y-b.y);
    let next=0;
    const drawActor=actor=>{
      ctx.save();
      ctx.scale(1/SCALE,1/SCALE);
      if(actor===game.player) game.drawPlayerSprite(ctx,0,0);
      else game.presence.draw(ctx,actor);
      ctx.restore();
      if(actor===game.player && scene.esd && scene.esd.progress<1)
        drawEsdScan(ctx,actor.x/SCALE,actor.y/SCALE,scene.esd.progress,this.reducedMotion.matches);
    };
    for(const fixture of nearby.props) {
      while(next<actors.length && actors[next].y<fixture.y*SCALE) drawActor(actors[next++]);
      this.furniture(ctx,fixture,view,game.time,hero,game);
    }
    while(next<actors.length) drawActor(actors[next++]);
    this.markers(ctx, game, scene, view, game.time);
    ctx.restore();
    this.nameplates(ctx, ox, oy, view);
    if (scene.active)
      game.drawPrompt(ctx, Math.round(game.player.x - ox), Math.round(game.player.y - oy - 124));
  }
}
