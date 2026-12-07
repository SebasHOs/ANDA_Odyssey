// Equipos medidos en planta. La profundidad corresponde a la parte que toca el suelo.
export function addProduction({ H, V, place, zone }) {
  zone('Warehouse', [53, 219, 304, 1046], 'warehouse');
  zone('Robotics Fulfillment Center', [53, 219, 246, 342], 'steel');
  zone('Taller de Warehouse', [53, 354, 209, 462], 'steel');
  zone('Racks', [54, 480, 268, 1010], 'warehouse');
  // Mobiliario visible detrás del cierre de Manufactura.
  place('crates', 93, 160, 45, 17, 12);
  place('crates', 171, 160, 37, 17, 12);
  place('desk', 131, 204, 43, 21, 12);
  place('locker', 219, 208, 17, 23, 9);
  place('rack', 387, 178, 53, 24, 16);
  place('crates', 488, 196, 44, 23, 18);
  place('workbench', 585, 161, 51, 17, 10);
  // El jugador ve la celda desde el frente y el lado este.
  place('robotCell', 149, 306, 180, 80, 80);
  H(353, 53, 209);
  H(462, 53, 209);
  V(209, 353, 462, [[393, 421, 'taller-warehouse']], 'glass');
  place('workbench', 91, 372, 55, 20, 10);
  place('inspection', 165, 379, 41, 23, 16);
  place('machine', 76, 450, 33, 28, 18);
  place('workbench', 136, 452, 49, 19, 11);
  place('parts', 197, 448, 17, 22, 9);
  // Tres bancadas con 36 unidades libres entre frentes.
  for (const x of [89, 161, 233]) {
    for (let y = 506; y <= 986; y += 40) place('rack', x, y, 36, 40, 40);
  }
  V(259, 466, 986, [], 'mesh');

  // Oficinas acristaladas con accesos desde el pasillo transversal sur.
  for (const [name, id, left, right] of [
    ['SMT Ingeniería', 'smt-ingenieria', 304, 440],
    ['R&D', 'rd', 476, 616]
  ]) {
    zone(name, [left, 219, right, 309], 'office');
    H(220, left, right, [], 'blueGlass');
    H(309, left, right, [[left + 52, left + 80, id]], 'blueGlass');
    V(left + 1.7, 219, 309, [], 'blueGlass');
    V(right, 219, 309, [], 'blueGlass');
    place('desk', left + 27, 247, 39, 25, 13);
    place('workbench', right - 29, 245, 43, 19, 11);
    place('inspection', left + 22, 292, 32, 26, 17);
    place('parts', right - 12, 295, 16, 23, 10);
    place(name === 'R&D' ? 'testBench' : 'mrt', right - 53, 289, 33, 23, 15);
  }
  zone('Data IO', [304, 345, 370, 389], 'office', true);
  zone('A&R', [370, 345, 440, 389], 'office', true);
  place('desk', 333, 371, 33, 20, 14);
  place('desk', 403, 371, 33, 20, 14);
  zone('FA Servicios', [304, 389, 440, 443], 'production', true);
  zone('FA Servicios', [304, 479, 440, 551], 'production', true);
  place('mrt', 329, 420, 32, 26, 18);
  place('workbench', 389, 408, 44, 16, 9);
  place('parts', 426, 438, 18, 17, 9);
  place('assembly', 332, 501, 43, 22, 13);
  place('machine', 405, 511, 44, 26, 16);
  place('workbench', 356, 544, 62, 18, 10);
  place('locker', 427, 545, 13, 20, 7);

  zone('Test', [476, 345, 616, 443], 'lab', true);
  place('testBench', 498, 371, 32, 22, 13);
  place('inspection', 551, 371, 43, 26, 16);
  place('workbench', 504, 432, 46, 20, 12);
  place('parts', 548, 435, 17, 21, 9);
  place('terminal', 593, 400, 31, 36, 9);
  zone('Final Assembly', [476, 479, 616, 551], 'production', true);
  place('assembly', 507, 504, 49, 23, 14);
  place('mrt', 578, 510, 43, 26, 15);
  place('workbench', 504, 545, 40, 19, 11);
  place('assembly', 578, 546, 52, 22, 13);

  zone('Servicios', [304, 587, 440, 707], 'office', true);
  place('rack', 330, 613, 40, 21, 14);
  place('workbench', 402, 610, 53, 19, 11);
  place('lockerBank', 324, 681, 26, 17, 7);
  place('locker', 427, 663, 14, 24, 10);
  place('rack', 332, 701, 40, 18, 13);
  place('desk', 400, 697, 38, 21, 12);
  zone('Selectiva', [476, 587, 616, 707], 'production', true);
  // Dos estaciones en la isla dejan un paso transversal de tres mosaicos.
  place('mrt', 494, 613, 24, 22, 15);
  place('smt', 594, 615, 28, 24, 17);
  place('smt', 493, 700, 25, 24, 16);
  place('inspection', 594, 632, 30, 23, 14);
  place('mrt', 544, 636, 37, 26, 18);
  place('assembly', 544, 690, 37, 23, 18);

  zone('Almacén de electrónicos', [304, 743, 392, 885], 'warehouse');
  zone('Mantenimiento', [304, 885, 392, 1046], 'steel');
  H(743, 304, 392);
  H(885, 304, 392);
  V(392, 743, 1046, [
    [765, 791, 'electronics'],
    [902, 930, 'mantenimiento']
  ]);
  place('verticalStorage', 329, 790, 38, 42, 39);
  place('workbench', 370, 762, 33, 16, 9);
  place('locker', 315, 823, 14, 21, 9);
  place('rack', 376, 826, 21, 25, 19);
  place('rack', 318, 874, 21, 27, 21);
  place('workbench', 360, 876, 47, 18, 11);
  place('pegboard', 333, 898, 45, 14, 0);
  place('workbench', 334, 908, 48, 18, 10);
  place('locker', 315, 943, 13, 26, 9);
  place('parts', 381, 954, 13, 23, 9);
  place('workbench', 345, 1040, 63, 21, 12);
  place('parts', 381, 1035, 14, 21, 9);

  zone('SMT 1', [428, 743, 505, 1010], 'production', true);
  zone('SMT 2', [505, 743, 563, 1010], 'production', true);
  // Los módulos de cada línea se enlazan físicamente de sur a norte.
  for (const x of [456, 528]) {
    for (let i = 0; i < 7; i++) {
      const y = 769 + i * 39;
      place('smt', x, y, 36, 25, 19);
      if (i < 6) place('conveyor', x, y + 20, 15, 20, 20);
    }
  }
  // En la esquina del muro de Laboratorio, al este de SMT y debajo de Selectiva.
  zone('War Room', [605, 707, 652, 758], 'office', true);
  place('meetingTable', 629, 743, 31, 33, 24);
}
