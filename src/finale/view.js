/* Ayudas de DOM para el final. Todo el texto entra por textContent. */
export const art = name => '/assets/final/' + name;

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
export function image(file, cls, alt = '') {
  const node = el('img', cls);
  node.src = art(file); node.alt = alt; node.draggable = false;
  return node;
}
export function btn(label, action, cls) {
  const node = el('button', cls, label);
  node.type = 'button'; node.onclick = action;
  return node;
}
export function panel(cls, ...items) {
  const node = el('div', cls);
  node.append(...items);
  return node;
}

/* iconos.png es una tira de 14 iconos de 16×16, en este orden. */
const icons = ['inicio', 'buscar', 'carpeta', 'navegador', 'correo', 'chat', 'hoja', 'consola', 'papelera', 'equipo', 'robot', 'red', 'volumen', 'bateria'];
export function icon(name, cls = '') {
  const node = el('i', 'ico ' + cls);
  node.style.setProperty('--n', icons.indexOf(name));
  node.setAttribute('aria-hidden', 'true');
  return node;
}

const glyphs = '01<>/\\|#$%&*+=?ABEFHKMNRSTXZ7935';
/* Máquina de escribir con cola de caracteres revueltos, al estilo Matrix. */
export function decode(text, shown, tail = 5) {
  let out = text.slice(0, shown);
  for (let i = shown; i < Math.min(text.length, shown + tail); i++) out += text[i] === ' ' ? ' ' : glyphs[Math.floor(Math.random() * glyphs.length)];
  return out;
}

/* Reloj de la pregunta 4. */
export function dial(minutes) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('role', 'img');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-label', 'Reloj analógico de doce horas');
  const draw = (tag, attrs) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
  };
  draw('circle', { cx: 32, cy: 32, r: 30, fill: '#f4f7f5', stroke: '#26343a', 'stroke-width': 3 });
  for (let i = 0; i < 12; i++) draw('line', { x1: 32, y1: 5, x2: 32, y2: i % 3 ? 8 : 11, stroke: '#26343a', 'stroke-width': i % 3 ? 1.5 : 3, transform: 'rotate(' + i * 30 + ' 32 32)' });
  for (const [deg, len, width] of [[minutes * 0.5, 14, 4], [minutes % 60 * 6, 23, 2]])
    draw('line', { x1: 32, y1: 36, x2: 32, y2: 32 - len, stroke: '#101a1f', 'stroke-width': width, transform: 'rotate(' + deg + ' 32 32)' });
  draw('rect', { x: 30, y: 30, width: 4, height: 4, fill: '#b3202c' });
  return svg;
}
