/* RETO 01 · qué hay en el comedor y dónde está cada cosa.
   Lo importan el plano (para colocar el mobiliario y las acciones), la capa de dibujo
   (para animar marcadores y asistentes) y el propio reto (para la cámara y los retratos).
   Una sola fuente de coordenadas: mover una estación aquí la mueve en los tres sitios.

   Las cinco estaciones son cinco interacciones distintas, no cinco terminales iguales:
     01 la anfitriona que recibe en la puerta,
     02 un asistente que conversa sobre la IA junto a las mesas,
     03 una computadora de práctica de prompts,
     04 el responsable de seguridad de la información,
     05 la terminal central de la AI Week, bajo la pantalla grande. */

export const ZONE = 'Comedor';
/** Identificador de la acción del mapa para una estación. */
export const actionOf = (id) => 'r1-' + id;

/* x,y: base del mueble o del personaje en píxeles del plano.
   mark: dónde flota el marcador de misión · bounds: dónde se planta el jugador.
   portrait: retrato del panel de diálogo · speaker: rótulo cuando no habla una persona. */
export const POSTS = [
  {
    id: 'contacto', n: 1, kind: 'r1Host', portrait: 'ana',
    x: 828, y: 961, w: 15, h: 30, mark: [828, 926],
    bounds: [820, 950, 840, 966], prompt: 'Hablar con la anfitriona'
  },
  {
    id: 'criterio', n: 2, kind: 'r1Guest', portrait: 'marco',
    x: 845, y: 1036, w: 15, h: 30, mark: [845, 1001],
    bounds: [838, 1040, 854, 1053], prompt: 'Conversar sobre la IA'
  },
  {
    id: 'prompt', n: 3, kind: 'r1Lab', portrait: 'lab', speaker: 'Prompt Lab · Estación de práctica',
    x: 900, y: 1036, w: 26, h: 30, mark: [900, 1001],
    bounds: [890, 1040, 910, 1053], prompt: 'Practicar en la computadora'
  },
  {
    id: 'seguridad', n: 4, kind: 'r1Guard', portrait: 'diego',
    x: 961, y: 1036, w: 15, h: 30, mark: [961, 1001],
    bounds: [953, 1040, 969, 1053], prompt: 'Hablar con Seguridad de la Información'
  },
  {
    id: 'proposito', n: 5, kind: 'r1Core', portrait: 'core', speaker: 'Terminal central · AI WEEK 2026',
    x: 1024, y: 996, w: 22, h: 40, mark: [1024, 948],
    bounds: [1017, 998, 1032, 1012], prompt: 'Activar la terminal central'
  }
];

/** Visitante discreto al fondo del pasillo. Sin marcador: hay que encontrarlo. */
export const SECRET = { x: 1006, y: 1068, w: 15, h: 30, bounds: [999, 1069, 1012, 1082] };
/** Pantalla principal del comedor, colgada del muro norte. Se enciende al terminar el reto. */
export const SCREEN = { x: 985, y: 950, w: 60, h: 24 };
/** Estación 01: la anfitriona también es el objetivo de la cámara al entrar. */
export const HOST = POSTS[0];

/* Asistentes sentados a las mesas: ambiente, sin interacción ni huella.
   face +1 mira al este (asiento del oeste de la mesa), -1 mira al oeste. */
export const GUESTS = [
  { kind: 'dinerA', x: 854, y: 979 },
  { kind: 'dinerB', x: 886, y: 979 },
  { kind: 'dinerC', x: 915, y: 1114 },
  { kind: 'dinerD', x: 947, y: 1114 },
  { kind: 'dinerE', x: 1008, y: 961 },
  { kind: 'dinerF', x: 976, y: 1096 },
  { kind: 'dinerG', x: 854, y: 1132 }
];

/** Decoración de la sede. Sólo el tótem del rincón sureste cierra el paso. */
export const DECOR = [
  { kind: 'aiScreen', x: SCREEN.x, y: SCREEN.y, w: SCREEN.w, h: SCREEN.h, depth: 0 },
  { kind: 'aiTotem', x: 1032, y: 1136, w: 10, h: 28, depth: 12 }
];

/** Estación que hay en esas coordenadas, o null. La usa la capa de dibujo. */
export function postAt(x, y) {
  return POSTS.find((p) => p.x === x && p.y === y) || null;
}
/** Nombre que se muestra en el panel: el del servidor para las personas, el rótulo propio si no. */
export const speakerOf = (post, who) => post.speaker || who;
