/* CONTROLES · sólo lo que el juego tiene implementado de verdad.
   Teclado: InputManager y el onKey de cada modo (Game.bindKeys, EntranceMode, InteriorMode).
   Táctil: los mandos de #touch. Flow Factory añade los suyos y vienen de su propio README. */

const KEYBOARD = [
  { group: 'Moverse por la planta', rows: [
    [['W', 'A', 'S', 'D'], 'Caminar en ocho direcciones'],
    [['↑', '←', '↓', '→'], 'Lo mismo con las flechas'],
    [['Shift'], 'Correr mientras te mueves'],
    [['Espacio'], 'Saltar']
  ] },
  { group: 'Interactuar', rows: [
    [['E'], 'Hablar, abrir puertas, sentarte y levantarte, leer el correo'],
    [['E'], 'En los lectores ESD, mantente cerca hasta que termine el escaneo'],
    [['Esc'], 'Cerrar el diálogo abierto']
  ] },
  { group: 'Gestos', rows: [
    [['1'], 'Saludar'],
    [['2'], 'Celebrar']
  ] },
  { group: 'Vista y ayuda', rows: [
    [['R'], 'Volver a la posición inicial de la escena'],
    [['C'], 'Abrir o cerrar el visor de personaje'],
    [['H'], 'Plegar o desplegar el panel de controles'],
    [['Rueda'], 'Acercar o alejar la cámara']
  ] }
];

const TOUCH = [
  [['Joystick'], 'Caminar en ocho direcciones'],
  [['Al borde'], 'Empuja el joystick hasta el tope para correr'],
  [['E'], 'Interactuar'],
  [['▲'], 'Saltar'],
  [['Saludar'], 'Gesto de saludo'],
  [['Celebrar'], 'Gesto de celebración'],
  [['Menú'], 'Escenarios, personaje, nombre y zoom'],
  [['Girar'], 'En horizontal se ve más planta']
];

const FLOW = [
  [['W', 'A', 'S', 'D'], 'Moverse · Shift para correr'],
  [['E', 'Enter'], 'Recoger, colocar, entregar y accionar'],
  [['H'], 'Pista de ANDA'],
  [['Esc', 'P'], 'Pausa: ver la misión, ajustes y reiniciar el desafío'],
  [['M'], 'Silenciar el nivel']
];

const keys = (list) => list.map((k) => '<kbd>' + k + '</kbd>').join('');
const rows = (list) => list.map(([k, text]) => '<li><span class="mm-keys">' + keys(k) + '</span><span>' + text + '</span></li>').join('');

export const controlsPanel = {
  id: 'controls',
  title: 'Controles',
  subtitle: 'Los mismos que usa la planta',

  render(host, menu) {
    const touch = menu.game.touch;
    host.innerHTML =
      '<div class="mm-ctrl">' +
      '<div class="mm-keyboard" aria-hidden="true">' +
      ['W', 'A', 'S', 'D'].map((k) => '<kbd class="k' + k + '">' + k + '</kbd>').join('') +
      '<kbd class="kSpace">Espacio</kbd><kbd class="kE">E</kbd><kbd class="kShift">Shift</kbd>' +
      '</div>' +
      KEYBOARD.map((block) => '<section><h4>' + block.group + '</h4><ul>' + rows(block.rows) + '</ul></section>').join('') +
      '<section' + (touch ? '' : ' class="mm-dim"') + '><h4>Pantalla táctil' +
      (touch ? '' : ' <i>(aparecen al jugar en un teléfono)</i>') + '</h4><ul>' + rows(TOUCH) + '</ul></section>' +
      '<section><h4>Flow Factory <i>(nivel del jueves)</i></h4><ul>' + rows(FLOW) + '</ul></section>' +
      '</div>';
    return {};
  }
};
