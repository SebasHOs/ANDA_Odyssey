import { POSTS, SECRET, GUESTS, DECOR } from '../../challenges/reto01/layout.js';
// Norte arriba. Los huecos sin id son accesos libres, los demás tienen puerta automática.
export function addAmeWing({ H, V, place, zone, seats }) {
  zone('Laboratorio', [652, 758, 1015, 794], 'lab');
  zone('Sala Lab', [840, 646, 991, 758], 'office');
  zone('Enfermería', [652, 794, 781, 868], 'white');
  zone('Nóminas', [817, 794, 887, 847], 'office');
  zone('Cafetería de Lab', [887, 794, 938, 847], 'cafe');
  zone('Casilleros', [817, 847, 938, 895], 'steel');
  zone('Mini Oxxo', [817, 895, 938, 946], 'shop');
  zone('Comedor', [817, 946, 1100, 1140], 'cafe');
  zone('Baño de mujeres', [652, 868, 781, 908], 'white');
  zone('Baño de mujeres', [652, 908, 706, 1046], 'white');
  zone('Baño de hombres', [706, 908, 781, 944], 'white');
  zone('Baño de hombres', [706, 944, 781, 1046], 'white');
  zone('Escaleras al mezzanine', [563, 946, 652, 1046], 'steel');
  zone('Baños generales', [53, 1082, 175, 1140], 'white');
  zone('Janitor de Warehouse', [175, 1082, 247, 1140], 'steel');
  zone('Pilot Room', [247, 1082, 359, 1194], 'office');
  zone('Sala AME Room 3', [359, 1082, 480, 1194], 'office');
  zone('Panel Room', [480, 1082, 559, 1194], 'steel');
  zone('Facilities', [559, 1082, 656, 1194], 'office');
  zone('Janitor', [656, 1082, 717, 1194], 'steel');
  zone('EHSS', [717, 1082, 781, 1194], 'office');

  // Acceso en el extremo derecho de la pared sur, directamente sobre el corredor.
  H(758, 652, 1015, [[953, 981, 'sala-lab']]);
  V(840, 646, 758);
  V(991, 646, 758);
  H(646, 840, 991);
  H(794, 938, 1015);
  V(938, 794, 946);
  V(652, 794, 1046);
  H(794, 652, 781, [[762, 777, 'enfermeria']]);
  V(781, 794, 868);
  H(868, 652, 781);
  H(794, 817, 887, [[833, 857, 'nominas']], 'glass');
  V(817, 794, 847, [], 'glass');
  V(887, 794, 847);
  H(794, 887, 938, [[899, 924]]);
  H(847, 817, 938);
  H(895, 817, 938);
  V(817, 847, 895, [[853, 889]]);
  V(817, 895, 946, [[906, 932]]);
  H(909, 830, 847); // respaldo del cajero automático
  H(946, 817, 1100);
  V(1100, 946, 1140);
  V(817, 946, 1140, [[955, 981, 'comedor']]);
  H(1140, 781, 1100, [[781, 817]]);

  // Dos entradas al este. Las paredes compartidas se trazan una sola vez.
  V(781, 868, 908, [[881, 902, 'wc-mujeres']]);
  H(908, 706, 781);
  V(706, 908, 1046);
  H(1046, 652, 706);
  function stalls(id, left, right, front, edges) {
    for (const y of edges) H(y, left, right, [], 'partition');
    V(
      front,
      edges[0],
      edges[edges.length - 1],
      edges.slice(1).map((end, i) => [edges[i] + 5, end - 5, 'cabina-' + id + '-' + i]),
      'partition'
    );
  }
  stalls('mujeres', 652, 681, 681, [912, 941, 970, 999]);
  H(1005, 652, 706, [[681, 701, 'cabina-mujeres-accesible']], 'partition');
  V(781, 908, 1046, [[917, 939, 'wc-hombres']]);
  H(1046, 706, 781);
  stalls('hombres', 760, 781, 760, [944, 966, 988, 1010]);
  H(1015, 706, 781, [[731, 754, 'cabina-hombres-accesible']], 'partition');
  H(946, 563, 652, [[616, 652, 'mezzanine-produccion']]);
  V(563, 946, 1046);
  H(1046, 563, 652, [[616, 652, 'mezzanine']]);

  // Frente continuo sobre el pasillo Entrada–Warehouse.
  H(1082, 53, 175, [[145, 167, 'wc-warehouse']]);
  V(175, 1082, 1140);
  H(1082, 175, 247, [[186, 210, 'janitor-warehouse']]);
  V(247, 1082, 1194);
  H(1140, 53, 247);
  H(1194, 247, 781);
  H(1082, 247, 359, [[319, 342, 'ame-1']], 'glass');
  V(359, 1082, 1194);
  H(1082, 359, 480, [[369, 395, 'ame-2']], 'glass');
  V(480, 1082, 1194);
  H(1082, 480, 559, [[504, 526, 'panel']]);
  V(559, 1082, 1194);
  H(1082, 559, 656, [[584, 607, 'facilities']]);
  V(656, 1082, 1194);
  H(1082, 656, 717, [[676, 697, 'janitor']]);
  V(717, 1082, 1194);
  H(1082, 717, 781, [[731, 755, 'ehss']]);
  V(781, 1082, 1194);

  function seat(table, x, y, dx, dy) {
    const dir = dx < 0 ? 2 : dx > 0 ? 6 : dy < 0 ? 0 : 4;
    seats.push({ id: table + '-' + seats.length, table, x, y, dir, approach: [x + dx * 10, y + dy * 10] });
    place('chair' + dir, x, y + 2, 13, 14, 5);
  }
  function meetingTable(id, x, y) {
    place('meetingTable', x, y + 12.5, 55, 30, 25);
    for (const offset of [-19, 0, 19]) {
      seat(id, x + offset, y - 18.5, 0, -1);
      seat(id, x + offset, y + 19.5, 0, 1);
    }
    seat(id, x - 33.5, y, -1, 0);
    seat(id, x + 33.5, y, 1, 0);
  }
  meetingTable('sala-lab', 922, 704);
  meetingTable('sala-ame-1', 303, 1141);
  meetingTable('sala-ame-2', 421, 1141);
  place('screenWest', 845, 711, 11, 42, 0);
  place('screenEast', 474, 1146, 11, 42, 0);
  place('screenEast', 353, 1146, 11, 42, 0);
  for (const [x, y] of [
    [972, 671],
    [259, 1187],
    [373, 1187]
  ])
    place('plant', x, y, 14, 25, 6);

  // Cada fila reúne tres tableros contiguos, seis sillas laterales y una en el extremo hacia la fila.
  for (const [i, x] of [870, 931, 992].entries()) {
    for (const [side, firstY, direction] of [
      ['norte', 958, 1],
      ['sur', 1129, -1]
    ]) {
      const id = 'comedor-' + side + '-' + (i + 1);
      for (let j = 0; j < 3; j++) {
        const y = firstY + j * 18 * direction;
        place('joinedTable', x, y + 9, 22, 20, 18);
        seat(id, x - 16, y, -1, 0);
        seat(id, x + 16, y, 1, 0);
      }
      seat(id, x, firstY + direction * 51, 0, direction);
    }
  }
  /* RETO 01 · "La primera conexión". El comedor es la sede de la AI Week: pantalla
     principal en el muro norte, asistentes sentados conversando y cinco estaciones que
     no se parecen entre sí. Todas con profundidad 0 salvo el tótem del rincón: decoran
     y se interactúa con ellas, pero no cierran el paso ni el pasillo central. */
  for (const d of DECOR) place(d.kind, d.x, d.y, d.w, d.h, d.depth);
  for (const post of POSTS) place(post.kind, post.x, post.y, post.w, post.h, 0);
  place('r1Secret', SECRET.x, SECRET.y, SECRET.w, SECRET.h, 0);
  for (const guest of GUESTS) place(guest.kind, guest.x, guest.y, 14, 21, 0);

  place('water', 827, 1090, 12, 20, 7);
  place('coffee', 829, 1111, 16, 18, 8);
  place('recycling', 830, 1135, 21, 17, 8);
  place('juice', 1027, 954, 18, 13, 5);
  place('saladWest', 1046, 1010, 21, 64, 64);
  place('hotBarWest', 1046, 1082, 21, 72, 72);
  place('trayWest', 1046, 1140, 21, 58, 58);
  place('cook', 1074, 1048, 19, 39, 6);
  place('kitchen', 1083, 983, 24, 17, 11);

  // La tienda y las dos bancadas de lockers tienen el mismo frente de oeste a este.
  place('atm', 839, 919, 12, 20, 7);
  place('register', 838, 942, 20, 15, 7);
  place('shop', 888, 942, 64, 15, 8);
  place('aisleEnd', 930, 927, 12, 30, 24);
  for (const x of [900, 923]) place('fridge', x, 907, 22, 19, 8);
  for (const y of [853, 894]) place('lockerBank', 877.5, y, 115, 11, 5);
  place('desk', 864, 840, 31, 22, 11);
  place('chair0', 864, 824, 9, 12, 4);
  seats.push({id:'pc-nominas',table:'nominas',computer:true,x:864,y:822,dir:0,approach:[864,812]});
  place('cabinet', 878, 811, 12, 17, 7);
  place('plant', 826, 840, 10, 18, 5);
  place('kitchen', 894, 819, 12, 19, 10);
  place('water', 894, 837, 10, 18, 6);
  place('closedDoor', 913, 846, 18, 21, 0);
  place('printer', 930, 840, 12, 19, 7);
  place('timeClock', 801, 760, 12, 12, 0);

  // Proporción y puerta noreste del croquis, con el escritorio a la vista desde el umbral.
  place('nurse', 759, 840, 17, 33, 5);
  place('reception', 759, 831, 30, 19, 10);
  place('bed', 675, 829, 32, 20, 13);
  place('curtain', 673, 838, 30, 14, 3);
  place('medicalCabinet', 663, 847, 14, 21, 7);
  place('medCart', 698, 822, 12, 16, 7);
  place('bench', 730, 847, 31, 13, 7);
  for (const x of [697, 724, 751]) place('basin', x, 880, 20, 12, 7);
  for (const y of [930, 959, 988]) place('toilet', 664, y, 16, 17, 8);
  place('wcAccess', 666, 1036, 21, 22, 10);
  for (const x of [724, 746, 768]) place('basin', x, 918, 16, 11, 6);
  for (const y of [958, 980, 1002]) {
    place('urinal', 712, y, 10, 14, 6);
    place('toilet', 770, y, 14, 15, 7);
  }
  place('wcAccess', 766, 1040, 21, 19, 9);
  for (const x of [102, 124]) place('toilet', x, 1134, 15, 17, 8);
  for (const x of [91, 113, 136]) V(x, 1115, 1140, [], 'partition');
  H(
    1115,
    53,
    136,
    [
      [59, 82, 'cabina-general-accesible'],
      [95, 109, 'cabina-general-1'],
      [117, 132, 'cabina-general-2']
    ],
    'partition'
  );
  place('wcAccess', 69, 1134, 19, 20, 8);
  place('basin', 154, 1133, 22, 14, 6);

  place('stairwell', 590, 1043, 48, 68, 65);
  place('deskEast', 771, 1136, 18, 49, 39);
  place('cabinet', 765, 1182, 13, 20, 8);
  place('radio', 728, 1101, 13, 12, 6);
  place('locker', 728, 1177, 12, 20, 7);
  place('cleaning', 708, 1167, 13, 26, 7);
  place('supplies', 704, 1102, 17, 18, 8);
  place('kitchen', 667, 1189, 14, 15, 8);
  place('cleaning', 236, 1132, 16, 23, 7);
  place('supplies', 234, 1101, 16, 18, 7);
  place('kitchen', 186, 1133, 18, 16, 8);
  place('pegboard', 221, 1093, 20, 12, 0);
  place('workbench', 606, 1179, 62, 26, 15);
  place('desk', 585, 1125, 32, 21, 12);
  place('parts', 642, 1117, 16, 21, 9);
  place('locker', 641, 1177, 13, 20, 7);
  place('pegboard', 539, 1096, 29, 16, 0);
  place('workbench', 518, 1190, 55, 24, 12);
  place('parts', 551, 1145, 11, 24, 9);
  place('parts', 488, 1121, 11, 22, 8);
}
