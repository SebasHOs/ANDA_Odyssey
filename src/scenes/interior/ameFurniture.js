// Mobiliario del ala de servicios. Cada pieza se rasteriza una vez y conserva su propia huella.
import { makeCanvas } from '../../graphics/canvas.js';
import { drawText } from '../../graphics/pixelFont.js';

const INK = '#172b40',
  STEEL = '#849aab',
  LIGHT = '#d6e4e7',
  DARK = '#405669',
  WOOD = '#bd8a59';
function brushes(ctx) {
  const box = (c, x, y, w, h) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const oval = (c, x, y, rx, ry) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const poly = (c, points) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fill();
  };
  function panel(x, y, w, h, body = STEEL, edge = LIGHT) {
    box(INK, x, y, w, h);
    box(body, x + 1, y + 1, w - 2, h - 3);
    box(edge, x + 2, y + 1, w - 4, 2);
    box(DARK, x + 2, y + h - 4, w - 4, 2);
  }
  function counter(body = STEEL, top = LIGHT) {
    box(INK, 5, 32, 4, 14);
    box(INK, 55, 32, 4, 14);
    panel(2, 17, 60, 26, body);
    panel(1, 12, 62, 12, top, '#f0efe4');
    box(DARK, 31, 25, 1, 13);
    box('#cad5d8', 24, 27, 5, 2);
    box('#cad5d8', 34, 27, 5, 2);
  }
  function bottle(x, y, color) {
    box(INK, x + 2, y, 4, 3);
    box(color, x + 1, y + 3, 6, 9);
    box('#e8ebdd', x + 1, y + 7, 6, 3);
    box('#fff', x + 2, y + 4, 1, 3);
  }
  return { box, oval, poly, panel, counter, bottle };
}

function staff(kind) {
  const { c, x } = makeCanvas(48, 96),
    { box, oval, poly } = brushes(x);
  const chef = kind === 'cook',
    uniform = chef ? '#e8e8db' : '#429ba0',
    shade = chef ? '#a6b5ba' : '#2e727e';
  oval('rgba(14,28,40,.25)', 24, 91, 17, 4);
  for (const a of [15, 26]) {
    box(INK, a, 62, 8, 24);
    box(chef ? '#475367' : '#496f85', a + 1, 64, 5, 21);
    box(INK, a - 2, 85, 11, 6);
    box(chef ? '#394455' : '#b2cfce', a - 1, 86, 8, 2);
  }
  poly(INK, [
    [11, 35],
    [19, 32],
    [30, 32],
    [38, 36],
    [41, 52],
    [35, 56],
    [33, 66],
    [13, 66],
    [10, 55],
    [6, 53]
  ]);
  poly(uniform, [
    [12, 37],
    [20, 33],
    [29, 33],
    [35, 37],
    [37, 49],
    [32, 50],
    [31, 62],
    [14, 62],
    [14, 50],
    [8, 50]
  ]);
  box(shade, 14, 48, 4, 14);
  box(shade, 29, 43, 4, 18);
  box('#bf805f', 9, 51, 6, 8);
  box('#e1aa80', 10, 51, 4, 7);
  box('#bf805f', 34, 50, 5, 9);
  box('#e0aa82', 34, 51, 3, 6);
  oval(INK, 24, 24, 12, 13);
  oval('#b97b55', 24, 25, 10, 12);
  oval('#dba079', 23, 25, 9, 10);
  box('#302f36', 18, 24, 3, 2);
  box('#302f36', 28, 24, 3, 2);
  box('#a8614c', 23, 31, 5, 1);
  if (chef) {
    for (const [a, b, r] of [
      [16, 12, 6],
      [23, 9, 8],
      [31, 12, 6]
    ]) {
      oval('#64788b', a, b, r + 1, r);
      oval('#f6f4e7', a, b - 1, r, r - 1);
    }
    box('#c7d5da', 14, 14, 21, 6);
    box('#f7f4e8', 15, 15, 18, 3);
    poly('#b64b43', [
      [18, 35],
      [28, 35],
      [24, 40],
      [28, 45],
      [23, 45]
    ]);
    box('#faf4df', 18, 46, 11, 15);
    for (const y of [42, 47, 52]) box(DARK, 29, y, 2, 2);
  } else {
    oval('#382d36', 32, 16, 6, 6);
    poly('#49333a', [
      [13, 22],
      [14, 16],
      [20, 12],
      [28, 13],
      [34, 17],
      [35, 22],
      [28, 19],
      [22, 18],
      [17, 22]
    ]);
    poly('#c9e3dd', [
      [17, 35],
      [22, 40],
      [27, 35],
      [24, 43],
      [21, 43]
    ]);
    box('#2d4259', 16, 40, 2, 7);
    box('#2d4259', 18, 46, 7, 2);
    box('#2d4259', 25, 40, 2, 7);
    oval('#b7c7cf', 27, 49, 2, 2);
    box('#f1efdf', 28, 41, 5, 6);
    box('#d76067', 29, 43, 3, 1);
  }
  return c;
}

export function ameSprite(kind) {
  if (kind === 'cook' || kind === 'nurse') return staff(kind);
  const { c, x } = makeCanvas(64, 48);
  const { box, oval, panel, poly, counter, bottle } = brushes(x);
  switch (kind) {
    case 'pairedDesks': {
      for (const [left, monitorX, keysX] of [[1, 22, 9], [32, 35, 51]]) {
        panel(left, 6, 31, 40, '#e4e9e7', '#ffffff');
        panel(monitorX, 12, 7, 21, '#426879', '#a1d7de');
        box('#788c99', keysX, 17, 5, 14);
        box('#afc3c8', keysX + 1, 18, 2, 11);
        box('#638698', keysX, 34, 4, 3);
      }
      // Mampara norte–sur entre los puestos que miran al este y al oeste.
      box('rgba(115,191,205,.65)', 29, 2, 6, 39);
      box('#d7f5f1', 29, 2, 1, 38);
      box('#6b929c', 34, 2, 1, 39);
      for (const y of [3, 39]) box('#627786', 29, y, 6, 2);
      break;
    }
    case 'wallDesk':
      panel(2, 13, 60, 32, '#e5ebe8', '#ffffff');
      panel(15, 2, 30, 20, '#294b60', '#90a5ac');
      box('#88c9d2', 18, 6, 23, 10);
      box('#caede9', 18, 6, 17, 2);
      box('#536b78', 27, 21, 5, 4);
      box('#7e929c', 21, 24, 17, 2);
      box('#84939c', 17, 29, 24, 6);
      box('#cbd8d8', 18, 30, 20, 2);
      oval('#738793', 46, 31, 3, 2);
      break;
    case 'dashboardBars':
    case 'dashboardTrend':
      panel(1, 2, 62, 43, '#1a344b', '#7996a5');
      box('#203f55', 5, 8, 54, 30);
      box('#a6e0db', 8, 10, 18, 2);
      for (const y of [18, 25, 32]) box('#315668', 8, y, 47, 1);
      if (kind === 'dashboardBars') {
        for (const [i, h] of [6, 12, 9, 17, 14, 19].entries())
          box(i === 5 ? '#e7ba66' : '#68c5bc', 9 + i * 8, 34 - h, 5, h);
      } else {
        const series = [30, 27, 28, 23, 25, 21, 23, 18, 20, 15];
        series.forEach((y, i) => {
          const prev = series[i - 1] ?? y;
          box('#74d3bf', 8 + i * 5, Math.min(y, prev), 1, Math.abs(prev - y) + 1);
          box('#8be3cf', 8 + i * 5, y, 5, 2);
        });
      }
      box('#8ef4bb', 55, 40, 3, 1);
      break;
    case 'joinedTable':
      box(INK, 0, 3, 64, 45);
      box('#377b7c', 2, 4, 60, 42);
      box('#92bcab', 3, 4, 58, 38);
      box('#c0d7c1', 4, 5, 56, 2);
      oval('#648f80', 32, 23, 5, 3);
      box('#d4d1b8', 30, 19, 5, 5);
      break;
    case 'saladWest':
    case 'hotBarWest':
    case 'trayWest': {
      // La cara de atención mira al oeste. La cubierta continúa hasta el siguiente módulo.
      box(INK, 0, 0, 64, 48);
      box('#65818b', 2, 0, 12, 48);
      box('#c6d4d3', 12, 0, 3, 48);
      box(kind === 'saladWest' ? '#7f9784' : '#9daeb1', 15, 0, 47, 48);
      box('#47586b', 58, 0, 3, 48);
      if (kind === 'trayWest') {
        for (let i = 0; i < 4; i++) panel(22, 3 + i * 2, 30, 8, '#829fa9');
        for (const y of [22, 29]) for (const a of [23, 36]) oval('#eae5d5', a, y, 5, 3);
        panel(21, 37, 32, 8);
        for (const a of [25, 32, 40, 47]) box(DARK, a, 36, 2, 6);
      } else {
        const food =
          kind === 'saladWest'
            ? ['#86ac55', '#c56649', '#a7b766', '#59935c']
            : ['#c79851', '#ae6549', '#e2bd76', '#8da15f'];
        food.forEach((color, i) => {
          const y = 2 + i * 11;
          panel(21, y, 33, 10, DARK);
          if (kind === 'saladWest') {
            for (const [a, b] of [
              [28, 5],
              [34, 4],
              [40, 6],
              [45, 4]
            ])
              oval(color, a, y + b, 5, 2);
            box('#d6c962', 28, y + 4, 3, 1);
            box('#ae513f', 38, y + 5, 3, 1);
          } else {
            box('#a58e68', 24, y + 3, 26, 4);
            for (const a of [26, 34, 42]) {
              box(color, a, y + 3, 6, 3);
              box('#e3bc81', a + 1, y + 3, 3, 1);
            }
            box(LIGHT, 48, y + 6, 6, 1);
          }
        });
      }
      break;
    }
    case 'lockerBank': // Una tira sin huecos de armarios individuales: se dibuja a su proporción final.
    {
      const bank = makeCanvas(240, 30);
      const { box: tile } = brushes(bank.x);
      tile(INK, 0, 0, 240, 30);
      for (let a = 0; a < 240; a += 16) {
        tile('#566f89', a + 1, 1, 15, 28);
        tile('#869bb0', a + 2, 2, 12, 23);
        tile('#354d65', a + 4, 5, 8, 1);
        tile('#354d65', a + 4, 7, 8, 1);
        tile('#d1d8d9', a + 11, 14, 2, 4);
      }
      return bank.c;
    }
    case 'timeClock':
      panel(7, 1, 50, 46, '#344c62');
      panel(13, 5, 36, 17, '#7ed4c6');
      box('#266477', 19, 10, 19, 3);
      for (const y of [27, 32, 37]) for (const a of [17, 24, 31]) box('#c8cfd0', a, y, 4, 3);
      box('#e7b462', 42, 28, 6, 10);
      break;
    case 'deskEast':
      panel(6, 1, 52, 46, WOOD, '#d9b382');
      box('#855e48', 48, 2, 8, 44);
      panel(16, 8, 13, 22, '#32475b');
      box('#7dc0ce', 23, 10, 4, 16);
      panel(32, 12, 9, 18, '#697f8b');
      box('#ebe6cd', 20, 35, 18, 6);
      break;
    case 'conveyor':
      box(INK, 1, 0, 62, 48);
      box('#697e88', 4, 0, 56, 48);
      for (let y = 1; y < 48; y += 5) {
        box('#b4c2c2', 8, y, 47, 2);
        box('#435b66', 8, y + 2, 47, 2);
      }
      box('#c59a50', 4, 0, 3, 48);
      box('#d4aa5d', 56, 0, 3, 48);
      // Las guías de alimentación señalan el sentido sur–norte.
      poly('#eac065', [
        [22, 26],
        [32, 19],
        [42, 26],
        [39, 27],
        [32, 23],
        [25, 27]
      ]);
      break;
    case 'chair0':
    case 'chair2':
    case 'chair4':
    case 'chair6': {
      const side = kind === 'chair2' || kind === 'chair6';
      for (const a of [12, 46]) {
        box(INK, a, 30, 4, 15);
        box(STEEL, a, 32, 2, 10);
      }
      panel(9, 21, 46, 14, '#2b6571', '#66a6ad');
      const back = kind === 'chair2' ? 7 : kind === 'chair6' ? 46 : 12;
      const y = kind === 'chair4' ? 23 : 4;
      panel(back, y, side ? 11 : 40, side ? 29 : 17, '#315c72', '#79a2b6');
      break;
    }
    case 'meetingTable': {
      for (const a of [9, 49]) {
        box(INK, a, 29, 5, 16);
        box(STEEL, a, 31, 2, 11);
      }
      poly(INK, [
        [6, 5],
        [57, 5],
        [63, 11],
        [62, 34],
        [57, 39],
        [6, 39],
        [1, 34],
        [1, 11]
      ]);
      poly('#986742', [
        [7, 7],
        [56, 7],
        [60, 11],
        [60, 32],
        [55, 36],
        [7, 36],
        [3, 32],
        [3, 12]
      ]);
      poly('#d8ad7b', [
        [7, 7],
        [55, 7],
        [60, 11],
        [59, 28],
        [55, 32],
        [7, 32],
        [4, 28],
        [4, 12]
      ]);
      box('#e9cba0', 9, 9, 46, 1);

      panel(26, 17, 12, 7, '#486475');
      box('#91bec4', 29, 19, 6, 2);
      box('#efe8d2', 42, 22, 8, 5);
      break;
    }
    case 'screenWest':
    case 'screenEast':
      if (kind === 'screenEast') {
        x.translate(c.width, 0);
        x.scale(-1, 1);
      }
      panel(8, 2, 48, 41, '#202d44', '#93a8bc');
      panel(13, 5, 38, 32, '#294b65', '#568aa1');
      poly('#4b7490', [
        [15, 8],
        [43, 8],
        [19, 33],
        [15, 33]
      ]);
      box('#88cdd2', 19, 11, 24, 2);
      for (const [a, h] of [
        [20, 4],
        [27, 7],
        [34, 11]
      ])
        box('#64aeaf', a, 30 - h, 4, h);
      box('#65d4ca', 41, 39, 5, 1);
      break;
    case 'water':
    case 'juice': {
      if (kind === 'juice') {
        counter('#538a85');
      }
      for (const cx of kind === 'juice' ? [18, 45] : [32]) {
        if (kind === 'water') panel(15, 21, 34, 25, '#c7d3d5');
        const fluid = kind === 'juice' ? (cx === 18 ? '#dc8148' : '#c99c4a') : '#77b8d1';
        panel(cx - 10, 6, 21, 19, fluid, '#dee8e9');
        box(fluid, cx - 8, 3, 17, 5);
        box('#dbe8e3', cx - 6, 8, 2, 11);
        box(DARK, cx - 4, 24, 8, 6);
        box('#dde3d8', cx + 1, 27, 4, 2);
      }
      break;
    }
    case 'coffee':
      counter('#876b55');
      panel(9, 4, 28, 21, '#394950');
      box('#b3c1bf', 13, 9, 19, 4);
      oval('#835941', 23, 20, 6, 4);
      box('#cba379', 18, 17, 10, 5);
      box('#e4ded0', 44, 12, 7, 7);
      break;
    case 'recycling':
      for (const [i, color] of ['#4f9b73', '#508cbd', '#c39d53'].entries()) {
        const a = 2 + i * 21;
        panel(a, 12, 18, 31, color);
        panel(a - 1, 7, 20, 8, color);
        box(INK, a + 4, 9, 10, 2);
        box('#edf2df', a + 7, 20, 4, 2);
        box('#edf2df', a + 4, 23, 2, 4);
        box('#edf2df', a + 8, 28, 5, 2);
      }
      break;
    case 'register':
    case 'reception': {
      counter(kind === 'register' ? '#a55742' : WOOD);
      panel(9, 4, 23, 13, INK);
      box('#6bb5c5', 12, 7, 16, 6);
      box(DARK, 18, 17, 4, 3);
      panel(35, 14, 17, 6, '#617888');
      box('#e5dfc9', 52, 11, 6, 8);
      break;
    }
    case 'aisleEnd':
      panel(5, 1, 54, 46, '#576378');
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++)
          bottle(9 + col * 15, 4 + row * 20, ['#daa849', '#bc6565', '#75a58a'][col]);
        box('#e9a54a', 6, 18 + row * 20, 51, 3);
      }
      break;
    case 'atm':
      panel(7, 2, 50, 44, '#99a8b3');
      box('#f6eee0', 10, 5, 44, 10);
      poly('#c43c46', [
        [12, 10],
        [16, 6],
        [20, 10],
        [16, 14]
      ]);
      drawText(x, 'HSBC', 24, 7, 1, INK);
      panel(15, 18, 33, 12, '#23475b');
      box('#7dd2ce', 18, 21, 16, 2);
      panel(19, 32, 25, 6, '#777b83');
      box(INK, 23, 41, 18, 2);
      break;
    case 'closedDoor':
      panel(6, 1, 52, 46, '#738498');
      panel(16, 5, 30, 33, '#596e82');
      box('#cfb77a', 41, 25, 7, 2);
      break;
    case 'printer':
      panel(9, 18, 46, 23, '#adb9c0');
      panel(8, 14, 48, 10, '#646f80');
      box('#edf0dd', 16, 4, 28, 12);
      box('#536775', 17, 7, 17, 1);
      box(INK, 17, 29, 29, 6);
      box('#edeedc', 21, 32, 24, 7);
      box('#66c8af', 46, 19, 4, 2);
      break;
    case 'cabinet':
    case 'medicalCabinet':
    case 'parts':
    case 'supplies': {
      panel(5, 2, 54, 44, kind === 'medicalCabinet' ? '#d3ddd9' : '#687f94');
      if (kind === 'medicalCabinet') {
        panel(10, 8, 44, 19, '#9abdc1');
        box('#bc5960', 29, 11, 5, 13);
        box('#bc5960', 24, 15, 15, 5);
      } else if (kind === 'supplies') {
        for (let i = 0; i < 4; i++) bottle(8 + 12 * i, 6, i % 2 ? '#84b7a4' : '#cfaa75');
        box(LIGHT, 6, 20, 51, 3);
      } else for (const a of [8, 33]) panel(a, 6, 22, 20, '#4d677d');
      for (const a of [9, 33]) {
        panel(a, 29, 21, 12, '#78919e');
        box(INK, a + 6, 32, 9, 2);
      }
      break;
    }
    case 'curtain':
      box(DARK, 2, 3, 59, 2);
      for (let a = 4; a < 59; a += 7) {
        box('#92b1ae', a, 6, 7, 30);
        box('#cadeca', a, 7, 3, 26);
      }
      box(INK, 3, 6, 2, 39);
      box(INK, 59, 6, 2, 39);
      break;
    case 'medCart':
      panel(6, 17, 52, 22, '#abc6c6');
      box('#f4eee3', 9, 10, 42, 8);
      bottle(14, 4, '#bb7263');
      for (const a of [12, 49]) oval(INK, a, 41, 4, 4);
      box('#b45554', 28, 22, 5, 11);
      box('#b45554', 25, 25, 11, 4);
      break;
    case 'bench':
      panel(3, 5, 58, 15, '#618694');
      panel(3, 24, 58, 10, '#89a9ac');
      for (const a of [8, 53]) box(DARK, a, 33, 3, 11);
      break;
    case 'toilet':
    case 'wcAccess': {
      panel(15, 2, 34, 13, '#cfdbdd');
      box('#8195a5', 36, 5, 6, 2);
      oval(DARK, 32, 28, 17, 17);
      oval('#e5eae3', 32, 26, 16, 15);
      oval('#8ea8b3', 32, 25, 10, 9);
      oval('#c3d7d7', 32, 26, 7, 5);
      if (kind === 'wcAccess') {
        box(DARK, 4, 9, 4, 27);
        box(LIGHT, 5, 9, 2, 25);
        box(DARK, 4, 35, 12, 3);
      }
      break;
    }
    case 'urinal':
      panel(26, 2, 11, 6, '#bac7ca');
      box(STEEL, 30, 7, 4, 5);
      panel(15, 11, 34, 23, '#dbe5df');
      panel(21, 13, 22, 18, '#b3c7c9', '#eff0e5');
      oval(DARK, 32, 31, 21, 10);
      oval('#e5e9df', 32, 29, 19, 9);
      oval('#a7bdc0', 32, 28, 13, 4);
      box(DARK, 29, 28, 6, 2);
      break;
    case 'stairwell': {
      panel(1, 1, 62, 46, '#455668');
      panel(4, 3, 56, 8, '#b0bec3');
      for (let i = 0; i < 9; i++)
        for (const a of [5, 35]) {
          const y = 12 + i * 3;
          box(i % 2 ? '#8397aa' : '#97aabd', a, y, 23, 3);
          box('#c5d2d7', a, y, 23, 1);
        }
      for (const a of [3, 30, 59]) {
        box(INK, a, 8, 3, 36);
        box('#dea44b', a, 6, 2, 33);
      }
      box('#ecc367', 5, 38, 22, 2);
      box('#ecc367', 35, 11, 22, 2);
      break;
    }
    case 'cleaning':
      for (const [a, color] of [
        [17, '#ac8155'],
        [36, '#8a9ba7']
      ]) {
        poly(DARK, [
          [a + 4, 2],
          [a + 7, 2],
          [a - 1, 33],
          [a - 4, 33]
        ]);
        box(color, a + 3, 3, 2, 12);
      }
      oval(INK, 19, 34, 12, 7);
      panel(7, 28, 25, 12, '#d6a74b');
      panel(37, 32, 18, 6, '#9db2af');
      bottle(45, 18, '#67ad97');
      break;
    case 'pegboard':
    case 'workbench': {
      if (kind === 'workbench') counter('#6f807c');
      else panel(1, 2, 62, 43, '#aa8b64');
      for (const [i, a] of [8, 19, 31, 43, 53].entries()) {
        const y = kind === 'pegboard' ? 9 : 4;
        box(DARK, a, y, 3, 13);
        box(i % 2 ? '#cf984d' : '#8baeb6', a - 2, y + 11, 6, 5);
        box(LIGHT, a - 2, y, 7, 3);
      }
      break;
    }
    case 'radio':
      panel(13, 14, 38, 30, '#455563');
      box(INK, 41, 2, 3, 14);
      box('#85b9a4', 18, 20, 24, 7);
      for (const y of [31, 35]) box(INK, 20, y, 20, 2);
      break;
    default:
      throw new Error('Mobiliario sin gráfico: ' + kind);
  }
  return c;
}
