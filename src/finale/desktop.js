/* Fase 1 · El correo. PC: escritorio estilo Windows 11 con una bandeja inspirada en Outlook.
   Móvil: pantalla bloqueada con una notificación push simulada. */
import { btn, el, icon, image, panel } from './view.js';

const clock = () => new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
const today = opts => new Date().toLocaleDateString('es-MX', opts);
const subject = '¡Felicidades! Tienes una transmisión';

const inbox = [
  ['José', 'Gracias por asistir al curso', 'Les comparto la presentación y los ejercicios…'],
  ['TI Planta', 'Mantenimiento nocturno', 'Los servidores de la línea 2 se reiniciarán…'],
  ['Comedor', 'Menú del viernes', 'Chilaquiles, pozole y agua de jamaica…']
];

/** Monta el escritorio. Devuelve {root, arrive(), read()}. */
export function pcDesk({ onOpen, alias }) {
  const root = panel('pc');
  const shortcuts = panel('pc-icons', ...[['papelera', 'Papelera'], ['equipo', 'Este equipo'], ['carpeta', 'Curso José'], ['hoja', 'Turnos.xlsx']]
    .map(([name, text]) => panel('pc-icon', icon(name), el('span', '', text))));
  const list = panel('mail-list', el('h2', '', 'Prioritarios'), ...inbox.map(([who, what, text]) =>
    panel('mail-row', el('b', '', who), el('strong', '', what), el('small', '', text))));
  const pane = panel('mail-pane', panel('mail-empty', icon('correo'), el('p', '', 'Selecciona un elemento para leerlo')));
  const folders = panel('mail-folders', el('b', '', 'Favoritos'), el('span', 'on', 'Bandeja de entrada'), el('span', '', 'Enviados'), el('span', '', 'Borradores'), el('b', '', 'Carpetas'), el('span', '', 'AI Week 2026'), el('span', '', 'Archivo'));
  const count = folders.children[1].appendChild(el('em', '', ''));
  const win = panel('win mail-win',
    panel('win-bar', icon('correo'), el('span', '', 'Correo'), el('div', 'win-search', 'Buscar'), panel('win-ctl', el('i', 'min'), el('i', 'max'), el('i', 'x'))),
    panel('mail-ribbon', el('span', 'new', 'Nuevo correo'), el('span', '', 'Eliminar'), el('span', '', 'Archivar'), el('span', '', 'Responder'), el('span', '', 'Reenviar')),
    panel('mail-grid', folders, list, pane));
  const bar = panel('pc-bar', panel('pc-apps', ...['inicio', 'buscar', 'carpeta', 'navegador', 'correo', 'chat', 'hoja'].map(n => icon(n, n === 'correo' ? 'on' : ''))),
    panel('pc-tray', icon('red'), icon('volumen'), icon('bateria'), panel('pc-time', el('span', '', clock()), el('span', '', today({ day: '2-digit', month: '2-digit', year: 'numeric' })))));
  root.append(shortcuts, win, bar);

  let row, toast;
  return { root,
    arrive() {
      if (row) return;
      count.textContent = '1';
      row = btn('', onOpen, 'mail-row unread');
      row.append(el('b', '', 'JARVIS · AI Week'), el('strong', '', subject), el('small', '', 'Ahora · Ábrela cuando estés a solas.'));
      list.firstChild.after(row);
      toast = btn('', onOpen, 'pc-toast');
      toast.append(icon('robot'), panel('', el('b', '', 'JARVIS · AI Week'), el('span', '', subject)));
      root.append(toast);
      row.focus({ preventScroll: true });
    },
    read() {
      toast?.remove();
      row?.classList.replace('unread', 'open');
      if (row) row.disabled = true;
      count.textContent = '';
      pane.replaceChildren(panel('mail-body', el('h3', '', subject), panel('mail-from', image('robot-avatar.png', ''), panel('', el('b', '', 'JARVIS · AI Week'), el('small', '', 'Para: ' + alias))),
        el('p', '', 'Hola, ' + alias + '.'), el('p', '', 'Reproduciendo transmisión…')));
    } };
}

export function phoneDesk({ onOpen }) {
  const root = panel('movil');
  root.append(panel('movil-status', el('b', '', clock()), panel('', icon('red'), icon('bateria'))),
    panel('movil-clock', el('strong', '', clock()), el('span', '', today({ weekday: 'long', day: 'numeric', month: 'long' }))), el('i', 'movil-home'));
  let push;
  return { root,
    arrive() {
      if (push) return;
      push = btn('', onOpen, 'movil-push');
      push.append(icon('robot'), panel('', panel('movil-app', el('b', '', 'JARVIS · AI Week'), el('small', '', 'ahora')), el('strong', '', subject), el('span', '', 'Toca para abrir la transmisión')));
      root.append(push);
      push.focus({ preventScroll: true });
      navigator.vibrate?.([60, 70, 60]);
    },
    read() { push?.classList.add('open'); if (push) push.disabled = true; }
  };
}

export const desk = (ctx, onOpen) => (ctx.device === 'movil' ? phoneDesk : pcDesk)({ onOpen, alias: ctx.alias });

/** Fase CORREO. announced: el jugador ya tocó el aviso dentro del mapa, así que el mensaje se abre solo. */
export function mailbox(ctx, announced) {
  const { stage, later, go, audio } = ctx;
  let opened = false;
  const view = desk(ctx, open);
  function open() {
    if (opened) return;
    opened = true;
    audio.unlock(); view.read(); audio.tick();
    later(() => go('HACKEO'), 750);
  }
  stage.append(view.root);
  if (announced) { view.arrive(); later(open, 1300); }
  else later(() => { view.arrive(); audio.chime(); }, 1100);
}
