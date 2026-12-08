import { POSTS, actionOf } from '../challenges/reto01/layout.js';
import { ENTRANCE_LAYOUT } from '../scenes/entrance/layout.js';
import { GROUND_FLOOR, SCALE } from '../scenes/interior/interiorMap.js';
import { mailWaypoint } from '../finale/mailRoute.js';

// Sólo las actividades del calendario proporcionan destinos. Las acciones explorables
// del mapa (incluidos los secretos) nunca se usan como lista de objetivos.
export function eventWaypoint(board) {
  const { game, reto01 } = board.ui;
  const calendar = board.calendar;
  if (!calendar || !['entrance','interior','pilot'].includes(game.mode)) return null;
  const open = id => calendar.events.some(e => e.id === id && board.openEvent(e));
  const done = board.finishedEvents;
  const pilot = game.modes.pilot;
  const onMezzanine = game.mode === 'interior' && game.interior.map !== GROUND_FLOOR;
  let action, label;
  if (board.pendingMail()) {
    action = 'mail'; label = 'Correo del final';
  } else if (calendar.reto01 && board.openEvent(calendar.reto01) && !done.has('reto01') && !reto01.completed) {
    const post = POSTS.find(p => !reto01.isDone(p.id));
    action = actionOf(post.id);
    label = reto01.inZone ? 'Estación '+post.n+' · '+post.prompt : 'Reto 01 · Comedor';
  } else if (open('vision') && (!done.has('vision') || (game.mode === 'pilot' && pilot.replaying))) {
    action = 'pilot-door'; label = 'Piso Pilot · War Room';
    if (game.mode === 'pilot') {
      const npc = pilot.targetPower;
      return npc ? { key:'pilot-'+pilot.nextStation, x:npc.x, y:npc.y-45, label:'Super Powers '+(pilot.nextStation+1) } : null;
    }
  } else if (open('datos') && !done.has('datos')) {
    action = 'mini-oxxo'; label = 'Mini Oxxo · Autocobro';
  } else if (open('modelos') && !done.has('modelos') && (!onMezzanine || done.has('touch'))) {
    action = 'd01'; label = 'Misión 3 · Cuestionario';
  } else if (open('modelos') && !done.has('touch')) {
    action = 'touch-point'; label = 'Touch Point · Pilot Room AME';
  } else return null;

  const key = action;
  if (game.mode === 'pilot') return { ...pilot.exitPoint, key:key+'-salida', label:'Salir a War Room · '+label };
  if (game.mode === 'entrance') {
    const l = ENTRANCE_LAYOUT;
    return { x:(l.doorX0+l.doorX1)/2, y:l.plazaBack, key:key+'-entrada', label:'Entrar a la planta · '+label };
  }
  if (action === 'mail') {
    const aim = mailWaypoint(game);
    return aim && { x:aim.goalX, y:aim.goalY, key:'mail-'+aim.label, label:aim.label };
  }
  const map = game.interior.map;
  if ((map !== GROUND_FLOOR) !== (action === 'touch-point')) {
    action = 'stairs';
    label = (map === GROUND_FLOOR ? 'Subir' : 'Bajar')+' escaleras · '+label;
  }
  const place = map.actions.find(a => a.id === action);
  if (!place) return null;
  const [l,t,r,b] = place.bounds;
  return { x:(l+r)*SCALE/2, y:(t+b)*SCALE/2, key:key+'-'+action, label };
}
