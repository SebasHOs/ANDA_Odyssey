/* EASTER EGGS · los veintidós secretos de la planta y del Piso Pilot, en un solo sitio.

   Esta lista la comparten el servidor y el cliente: el Worker la importa para saber qué
   día se desbloquea cada secreto y cuántos puntos vale, y el plano la importa para
   colocar los objetos y sus acciones. Mover un secreto aquí lo mueve en todas partes.

   Reglas del evento (se validan en el servidor, nunca aquí):
     · 5 puntos si el hallazgo llega en los dos primeros minutos del día y 3 después,
       una sola vez por jugador durante toda la semana;
     · como mucho DAILY_MAX descubrimientos al día (tantos como secretos abre el día con más);
     · los secretos de un día siguen disponibles los días siguientes.

   `at` es [x, y, ancho, alto]: dónde se dibuja el objeto, con (x,y) en su base.
   **La base tiene que quedar por debajo de la del mueble sobre el que se apoya**, porque
   el escenario se pinta de norte a sur: un objeto con la base más alta que la mesa se
   dibuja antes que ella y queda tapado. `bounds` es dónde se planta el jugador para
   encontrarlo. Los tres secretos del comedor no tienen objeto propio: se descubren
   hablando con el visitante del rincón, sirviéndose café o pidiendo de comer, así que
   su `at` es null y el escenario no cambia. */

/* Puntos de un hallazgo: 5 si llega dentro de los dos primeros minutos de juego de
   ese día y 3 después. La ventana la cronometra el servidor desde el primer contacto del
   jugador con el sistema ese día, así que recargar no la reinicia. */
export const EGG_FAST = 5;
export const EGG_SLOW = 3;
export const FAST_MS = 120_000;
/** Logro honorífico. No da puntos. */
export const LEGEND = { at: 15, name: 'Explorador Legendario' };

/** Identificador de la acción del mapa para un secreto. */
export const actionOf = (id) => 'egg-' + id;

export const EGGS = [
  /* ----------------------------------------------------------------- día 1 */
  {
    id: 'curiosidad', day: 1, zone: 'Comedor', keep: true, at: null, bounds: null,
    name: 'Visitante del rincón', object: 'Un saludo inesperado',
    message: '¡La curiosidad es un superpoder!',
    note: 'Nadie suele mirar en esa esquina del comedor. Tú sí.'
  },
  {
    id: 'cafe', day: 1, zone: 'Comedor', keep: true, at: null,
    bounds: [824, 1112, 840, 1124], prompt: 'Servirse café',
    name: 'Café de la sede', object: 'Vaso de café',
    message: '¡Combustible oficial del ingeniero adquirido!',
    note: 'La máquina del comedor nunca falla. Casi nunca.'
  },
  {
    id: 'comida', day: 1, zone: 'Comedor', keep: true, at: null,
    bounds: [1018, 1044, 1032, 1056], prompt: 'Pedir algo de comer',
    name: 'Charola del comedor', object: 'Charola servida',
    message: '¡Misión secundaria: sobrevivir hasta la hora de la comida!',
    note: 'La barra caliente del comedor, servida por el cocinero de la planta.'
  },
  {
    /* El único del mezzanine: los cuatro compañeros frente a frente entre la tercera y
       la cuarta columna de escritorios. Se descubre saludándolos; ellos se quedan. */
    id: 'anda-team', day: 1, zone: 'Oficinas AME · cuatro columnas', floor: 'mezzanine',
    keep: true, at: null, bounds: [175, 64, 187, 76], prompt: 'Saludar al equipo',
    name: 'El ANDA team', object: 'Saludo al ANDA team',
    message: '¡Encontraste al ANDA team!',
    note: 'LEO, NOHEMI, SEBAS y JOSE, trabajando frente a frente en el mezzanine.'
  },
  {
    id: 'cubrebocas', day: 1, zone: 'Enfermería', at: [698, 826, 15, 9],
    bounds: [691, 830, 706, 840], prompt: 'Revisar el carrito',
    name: 'Cubrebocas', object: 'Cubrebocas olvidado',
    message: '¡La seguridad también es un superpoder!',
    note: 'Quedó doblado en el carrito de curaciones, junto a la camilla.'
  },
  {
    id: 'billete', day: 1, zone: 'Nóminas', at: [836, 822, 15, 9],
    bounds: [829, 823, 843, 833], prompt: 'Recoger del suelo',
    name: 'Billete perdido', object: 'Billete en el suelo',
    message: '¡Encontraste presupuesto no contemplado!',
    note: 'Se le cayó a alguien junto al escritorio de Nóminas.'
  },
  {
    id: 'libreta', day: 1, zone: 'War Room', at: [629, 745, 15, 12],
    bounds: [621, 747, 637, 757], prompt: 'Revisar la mesa',
    name: 'Libreta de José', object: 'Libreta olvidada',
    message: '¡Encontraste la libreta de José! Otra vez la había perdido…',
    note: 'Sobre la mesa del War Room, donde la dejó después de la junta.'
  },

  /* ----------------------------------------------------------------- día 2 */
  {
    id: 'pcb', day: 2, zone: 'SMT 1', at: [482, 793, 17, 13],
    bounds: [475, 795, 491, 807], prompt: 'Recoger del suelo',
    name: 'PCB perdida', object: 'Tarjeta electrónica',
    message: '¡Encontraste la PCB perdida! Llevaban un buen rato buscándola.',
    note: 'Se deslizó fuera de la línea de SMT 1.'
  },
  {
    id: 'mrt', day: 2, zone: 'Final Assembly', at: [545, 516, 18, 14],
    bounds: [537, 518, 553, 528], prompt: 'Examinar',
    name: 'MRT perdido', object: 'Módulo MRT',
    message: '¡MRT localizado! Misterio de producción resuelto.',
    note: 'Apareció entre dos estaciones de Final Assembly.'
  },
  {
    id: 'rollo', day: 2, zone: 'Almacén de electrónicos', at: [352, 814, 17, 17],
    bounds: [345, 816, 359, 828], prompt: 'Recoger el rollo',
    name: 'Rollo de componentes', object: 'Carrete de componentes',
    message: '¡Rollo recuperado! Ahora sí podemos continuar.',
    note: 'Rodó hasta el pasillo del Almacén de electrónicos.'
  },
  {
    id: 'tuerca', day: 2, zone: 'SMT Ingeniería', at: [370, 257, 9, 9],
    bounds: [363, 259, 379, 271], prompt: 'Mirar de cerca',
    name: 'Tuerca perdida', object: 'Tuerca suelta',
    message: '¡Encontraste la pieza que faltaba! Literalmente.',
    note: 'Minúscula, en el suelo de SMT Ingeniería. Había que fijarse.'
  },
  {
    id: 'esd', day: 2, zone: 'Taller de Warehouse', at: [91, 375, 16, 13],
    bounds: [84, 377, 100, 388], prompt: 'Revisar el banco',
    name: 'Bolsa ESD', object: 'Bolsa antiestática',
    message: '¡Protección electrostática adquirida!',
    note: 'Sobre el banco de trabajo del Taller de Warehouse.'
  },
  {
    id: 'huevo-oro', day: 2, zone: 'Racks', at: [125, 978, 12, 15],
    bounds: [118, 980, 132, 992], prompt: 'Mirar entre los racks',
    name: 'Huevo de Pascua dorado', object: 'Huevo dorado',
    message: '¡Un Easter egg literal! Bien escondido, ¿verdad?',
    note: 'Al fondo del pasillo central de los racks, en el último tramo.'
  },

  /* ----------------------------------------------------------------- día 3 */
  {
    id: 'huevo-azul', day: 3, zone: 'Racks', at: [197, 494, 12, 15],
    bounds: [190, 496, 204, 508], prompt: 'Mirar entre los racks',
    name: 'Huevo de Pascua azul', object: 'Huevo azul',
    message: '¡Encontraste otro huevo!',
    note: 'En el arranque del tercer pasillo de racks, donde nadie mira.'
  },
  {
    id: 'escoba', day: 3, zone: 'Janitor de Warehouse', at: [206, 1114, 11, 33],
    bounds: [200, 1113, 214, 1124], prompt: 'Tomar la escoba',
    name: 'Escoba de las 5S', object: 'Escoba legendaria',
    message: '¡Herramienta legendaria de las 5S desbloqueada!',
    note: 'Recargada en la pared del cuarto de limpieza de Warehouse.'
  },

  /* ----------------------------------------------------------------- día 4 */
  {
    id: 'control', day: 4, zone: 'Sala AME Room 3', at: [375, 1108, 9, 17],
    bounds: [368, 1110, 383, 1120], prompt: 'Recoger del suelo',
    name: 'Control remoto de TV', object: 'Control remoto',
    message: '¡Por fin podemos empezar la junta!',
    note: 'En el suelo de AME Room 3, junto a la puerta. Como siempre.'
  },
  {
    id: 'linterna', day: 4, zone: 'EHSS', at: [769, 1138, 10, 15],
    bounds: [745, 1125, 760, 1136], prompt: 'Revisar el escritorio',
    name: 'Linterna de seguridad', object: 'Linterna EHSS',
    message: '¡Iluminando el camino hacia una operación segura!',
    note: 'En el escritorio de EHSS, lista para la siguiente ronda.'
  },

  /* ------------------------------------------------------ día 2 · Piso Pilot
     Los tres del piso de producción del martes viven en otro escenario (floor 'pilot'), que
     se dibuja con las piezas de la planta baja (src/scenes/pilot/pilotFloor.js). `at` y
     `bounds` van en píxeles del plano de la planta baja, como los demás: el escenario los
     desplaza al recortarse, así que se pueden comparar con productionMap.js. */
  {
    id: 'taza', day: 2, zone: 'Piso Pilot · Test', floor: 'pilot', at: [600, 437, 9, 10],
    bounds: [588, 427, 612, 449], prompt: 'Revisar la taza',
    name: 'Taza «Hello, World»', object: 'Taza de café',
    message: '¡El primer programa de cualquiera, ahora con café!',
    note: 'Junto a la terminal de Test. «Hello, World» es lo primero que se escribe al aprender a programar.'
  },
  {
    id: 'disquete', day: 2, zone: 'Piso Pilot · Data IO', floor: 'pilot', at: [358, 384, 10, 10],
    bounds: [346, 374, 370, 396], prompt: 'Revisar el disquete',
    name: 'Disquete de 1.44 MB', object: 'Disquete de 3½"',
    message: '¡Toda la información de una oficina cabía aquí!',
    note: 'Bajo el escritorio de Data IO. Hoy un modelo de IA ocupa millones de disquetes como este.'
  },
  {
    id: 'cubo', day: 2, zone: 'Piso Pilot · Selectiva', floor: 'pilot', at: [484, 652, 9, 9],
    bounds: [472, 642, 496, 664], prompt: 'Revisar el cubo',
    name: 'Cubo Rubik a medio armar', object: 'Cubo Rubik',
    message: '¡Alguien lo dejó a medio resolver!',
    note: 'Entre las estaciones de Selectiva. Paso a paso también se resuelven los problemas difíciles.'
  },

  /* ----------------------------------------------------------------- día 5 */
  {
    id: 'frituras', day: 5, zone: 'Mini Oxxo', at: [876, 908, 14, 17],
    bounds: [869, 920, 883, 931], prompt: 'Revisar el estante',
    name: 'Bolsa de frituras', object: 'Frituras del Mini Oxxo',
    message: '¡Snack legendario adquirido!',
    note: 'En el estante del Mini Oxxo, detrás de todo lo demás.'
  },
  {
    id: 'llaves', day: 5, zone: 'Casilleros', at: [870, 868, 15, 11],
    bounds: [862, 870, 878, 882], prompt: 'Recoger las llaves',
    name: 'Llaves perdidas', object: 'Juego de llaves',
    message: '¡Alguien podrá irse a casa tranquilo!',
    note: 'En el suelo de Casilleros, entre las dos bancadas.'
  }
];

/** No hay cupo artificial: todos se pueden llegar a encontrar. Sale de la lista para
    que añadir un secreto no deje el tope corto. */
export const TOTAL_MAX = EGGS.length;
/** Tantos como secretos nuevos abre el día con más (el martes, con los del Piso Pilot). */
export const DAILY_MAX = Math.max(...[1, 2, 3, 4, 5].map((d) => EGGS.filter((e) => e.day === d).length));

/** Secreto por identificador, o null. */
export const eggById = (id) => EGGS.find((e) => e.id === id) || null;
/** Secreto al que corresponde una acción del plano ('egg-pcb'), o null. */
export const eggOfAction = (actionId) =>
  typeof actionId === 'string' && actionId.startsWith('egg-') ? eggById(actionId.slice(4)) : null;
/** Los que tienen objeto dibujado en el plano de la planta baja. */
export const PLACED = EGGS.filter((e) => e.at && !e.floor);
/** Los del Piso Pilot, que dibuja y atiende PilotMode. */
export const PILOT_EGGS = EGGS.filter((e) => e.floor === 'pilot');
