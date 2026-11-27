/* ============================================================================
   ESCENARIO 1 — INTERIOR HARMAN AME B3 · datos del mapa
   La imagen de referencia es la base grafica (se conserva pixel a pixel).
   Todo lo jugable se define aqui, por codigo y en coordenadas de la imagen:
     · FLOORS  zonas transitables            · SOLIDS  obstaculos visibles
     · DOORS   puertas (animacion + paso)    · PLANTS  oclusores con profundidad
   Escala: 1 px de la imagen = 1 px de mundo: el escenario y el avatar comparten
   el mismo tamano de pixel en pantalla (sin reescalados intermedios ni desenfoque).
   ========================================================================== */

export const S = 1;                 // px de mundo por px de imagen
export const PT = 96;               // margen superior (px de imagen) para que el avatar no se corte
export const IW = 1664, IH = 945;
export const WX = x => x * S, WY = y => (y + PT) * S;
export const R = a => ({ x0: WX(a[0]), y0: WY(a[1]), x1: WX(a[2]), y1: WY(a[3]) });

/* ------------------------------------------------ zonas transitables */
export const FLOORS = [
  ['Pasillo principal', 130, 680, 1036, 945],
  ['Pasillo principal', 0, 824, 130, 945],
  ['Pasillo principal', 673, 652, 1036, 680],
  ['Pasillo principal', 1036, 853, 1664, 945],
  ['Pasillo central', 937, 8, 1036, 680],
  ['Pasillo central', 1036, 8, 1082, 266],
  ['Oficinas', 12, 34, 655, 647],
  ['Oficinas', 331, 640, 371, 684],            // paso: puerta de oficinas
  ['Baño de mujeres', 745, 175, 857, 300],
  ['Baño de hombres', 745, 478, 857, 604],
  ['Comedor', 1056, 310, 1373, 818],
  ['Comedor', 1286, 812, 1332, 857],           // paso: puerta del comedor
  ['Tienda', 1101, 14, 1651, 281],
  ['Tienda', 1161, 276, 1225, 314],            // paso: puerta de la tienda
  ['Línea de servicio', 1378, 310, 1433, 818],
  ['Línea de servicio', 1366, 499, 1386, 563]  // paso: puerta de la linea
];

/* ------------------------------------------------------- obstaculos */
export const SOLIDS = [
  // oficinas
  [10, 32, 208, 237], [281, 32, 531, 237],           // despacho y sala de juntas (vidrio)
  [231, 81, 267, 147],                               // puerta gris
  [601, 61, 647, 162], [597, 207, 652, 286],         // archivero, impresora
  [38, 243, 104, 286], [11, 419, 78, 516],           // tablero, lockers
  [124, 526, 324, 650], [377, 526, 604, 650],        // sala redonda y oficina chica (vidrio)
  // tienda
  [1392, 12, 1651, 113], [1322, 6, 1381, 120],       // refrigeradores, puerta azul
  [1168, 59, 1305, 158],                             // estante
  [1352, 128, 1620, 183], [1364, 116, 1406, 130],    // mostrador y monitor
  [1267, 193, 1625, 282],                            // gondolas
  // barra de comida (lado de la linea de servicio)
  [1414, 377, 1505, 450], [1418, 450, 1505, 520], [1423, 520, 1505, 590], [1428, 590, 1505, 672]
];
for (const X of [154, 401]) for (const Y of [270, 404]) {       // 4 islas de escritorios
  SOLIDS.push([X + 53, Y, X + 91, Y + 17], [X, Y + 13, X + 164, Y + 106]);
}
for (const X of [1089, 1234]) for (const Y of [354, 479, 621]) { // 6 mesas del comedor
  SOLIDS.push([X + 36, Y, X + 73, Y + 20], [X, Y + 18, X + 110, Y + 88], [X + 34, Y + 86, X + 75, Y + 107]);
}

/* plantas: [recorte x,y,w,h]  [huella de la maceta x0,y0,x1,y1] */
export const PLANTS = [
  [[534, 110, 52, 86], [544, 168, 576, 193]],
  [[13, 300, 66, 110], [28, 378, 66, 408]],
  [[13, 540, 60, 98], [26, 606, 62, 637]],
  [[606, 551, 48, 86], [614, 607, 648, 637]],
  [[1103, 56, 52, 90], [1112, 116, 1146, 144]]
];

/* ----------------------------------------------------------- puertas */
export const DCROP = [1145, 216, 94, 75];           // puerta doble de vidrio de la referencia
export const DOORS = [
  { id: 'store', kind: 'front2', at: [1145, 216], block: [1154, 282, 1232, 309], zone: [1150, 246, 1238, 345], tip: [1192, 206], auto: true },
  { id: 'office_in', kind: 'front2', at: [303, 603], block: [323, 650, 378, 679], zone: [316, 630, 386, 716], tip: [350, 593], auto: true },
  { id: 'dining_in', kind: 'front2', at: [1262, 777], block: [1272, 820, 1348, 852], zone: [1268, 786, 1352, 892], tip: [1309, 767], auto: true },
  { id: 'lane', kind: 'lane', block: [1366, 480, 1434, 580], zone: [1338, 440, 1436, 620], tip: [1396, 470], auto: true },
  { id: 'office_back', kind: 'gray', leaf: [235, 86, 263, 144], zone: [222, 146, 276, 180], tip: [249, 72],
    msg: '<b>Oficinas</b> · acceso en preparación' },
  { id: 'wc_w_in', kind: 'gray', leaf: [770, 105, 824, 174], zone: [758, 174, 836, 206], tip: [797, 44],
    warp: { to: [956, 238], dir: 2, via: 'wc_w_out' } },
  { id: 'wc_m_in', kind: 'gray', leaf: [770, 408, 824, 477], zone: [758, 477, 836, 509], tip: [797, 348],
    warp: { to: [956, 541], dir: 2, via: 'wc_m_out' } },
  { id: 'wc_w_out', kind: 'wall', y0: 218, color: '#E23BD0', zone: [936, 204, 984, 272], tip: [924, 208],
    warp: { to: [797, 190], dir: 0, via: 'wc_w_in' } },
  { id: 'wc_m_out', kind: 'wall', y0: 521, color: '#2F7BEA', zone: [936, 507, 984, 575], tip: [924, 511],
    warp: { to: [797, 493], dir: 0, via: 'wc_m_in' } },
  { id: 'd01', kind: 'd01', zone: [16, 822, 114, 874], tip: [64, 646],
    prompt: 'Presiona <kbd>E</kbd> — INICIAR DESAFÍO 01' },
  { id: 'exit', kind: 'exit', zone: [500, 886, 660, 945], tip: [580, 872],
    prompt: 'Presiona <kbd>E</kbd> — SALIR AL EXTERIOR' }
];
export const ENTRY = [580, 912];                    // punto de llegada desde el exterior
