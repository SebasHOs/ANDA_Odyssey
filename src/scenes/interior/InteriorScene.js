import { InteriorArt } from './interiorArt.js';
import { GROUND_FLOOR, SCALE, barrierBounds, contains } from './interiorMap.js';
import { MEZZANINE } from './mezzanineMap.js';

const STAND = { id: 'stand', prompt: 'Levantarse' };
const SCAN_SECONDS = 1.2;
function nearGate(gate, x, y) {
  const along = gate.axis === 'h' ? x : y;
  const across = gate.axis === 'h' ? y : x;
  return Math.abs(across - gate.fixed) < 21 && along > gate.start - 6 && along < gate.end + 6;
}

export class InteriorScene {
  constructor(map = GROUND_FLOOR) {
    this.ready = false;
    this.setFloor(map);
  }
  setFloor(map) {
    this.map = map;
    this.W = map.size.w;
    this.H = map.size.h;
    this.entry = { x: map.entry[0] * SCALE, y: map.entry[1] * SCALE };
    this.doors = map.gates.map((gate) => ({ ...gate, block: barrierBounds(gate), open: 0 }));
    this.challenge = false;
    this.esd = null;
    this.active = null;
    this.seated = null;
    this.dust = [];
    this.art?.setMap(map);
  }
  async load(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    this.art = new InteriorArt(img, this.map);
    this.ready = true;
  }
  get locked() {
    return this.challenge || (this.esd !== null && this.esd.progress < 1);
  }

  zoneAt(x, y) {
    const px = x / SCALE,
      py = y / SCALE;
    const areas = this.map.areas;
    for (let i = areas.length - 1; i >= 0; i--) {
      if (contains(areas[i].bounds, px, py)) return areas[i].name;
    }
    return this.map.hall;
  }

  free(x, y) {
    // La física del personaje está en píxeles de mundo; el croquis y sus huellas en píxeles del plano.
    const left = (x - 8) / SCALE,
      right = (x + 8) / SCALE,
      top = (y - 4) / SCALE,
      bottom = (y + 2) / SCALE;
    const inside = (a, b) => this.map.footprint.some((rect) => contains(rect, a, b));
    if (!inside(left, top) || !inside(right, top) || !inside(left, bottom) || !inside(right, bottom))
      return false;
    const intersects = ([l, t, r, b]) => left < r && right > l && top < b && bottom > t;
    return !this.map.obstacles.some(intersects) && !this.doors.some((d) => d.open < 0.92 && intersects(d.block));
  }

  arrive(player, [x, y] = this.map.entry, dir = 4) {
    if (this.esd) this.esd.gate.open = 0;
    this.esd = null;
    this.seated = null;
    player.x = x * SCALE;
    player.y = y * SCALE;
    player.dir = dir;
    player.vx = player.vy = player.z = player.vz = 0;
    player.actionLock = false;
    player.state = 'IDLE';
    player.speed = player.landT = 0;
    player.anim?.play('idle', true);
    this.active = null;
  }
  closeChallenge() {
    this.challenge = false;
  }
  nearbySeat(x, y) {
    let nearest = null,
      distanceSquared = 9 * 9;
    for (const seat of this.map.seats) {
      const [ax, ay] = seat.approach;
      const d = (x - ax) ** 2 + (y - ay) ** 2;
      if (d >= distanceSquared) continue;
      if (this.zoneAt(x * SCALE, y * SCALE) !== this.zoneAt(seat.x * SCALE, seat.y * SCALE)) continue;
      if (!this.free(((x + ax) * SCALE) / 2, ((y + ay) * SCALE) / 2)) continue;
      nearest = seat;
      distanceSquared = d;
    }
    return nearest;
  }
  leaveSeat(p) {
    if (!this.seated) return;
    const [x, y] = this.seated.approach;
    p.x = x * SCALE;
    p.y = y * SCALE;
    p.anim.play('idle', true);
    p.state = 'IDLE';
    this.seated = null;
    this.active = null;
  }
  spawnParticles(x, y, count, color, spread, life) {
    for (let i = 0; i < count; i++)
      this.dust.push({
        x,
        y,
        color,
        remaining: life,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * spread
      });
  }

  update(dt, game) {
    const x = game.player.x / SCALE,
      y = game.player.y / SCALE;
    let reader = null;
    for (const gate of this.doors) {
      const near = nearGate(gate, x, y);
      let open = near;
      if (gate.access === 'esd') {
        if (near) reader = gate;
        if (this.esd?.gate === gate) {
          if (near) this.esd.progress = Math.min(1, this.esd.progress + dt / SCAN_SECONDS);
          else this.esd = null;
        }
        open = near && this.esd?.gate === gate && this.esd.progress === 1;
      }
      gate.open = Math.max(0, Math.min(1, gate.open + (open ? dt : -dt) / 0.25));
    }
    for (const p of this.dust) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.remaining -= dt;
    }
    if (this.dust.length) this.dust = this.dust.filter((p) => p.remaining > 0);
    if (this.esd) {
      this.active = null;
      game.ui.hint(this.esd.progress < 1 ? 'Escaneando ESD…' : '✓ Descarga ESD correcta · Acceso autorizado', false);
      return;
    }
    const previousAction = this.active?.id;
    this.active = this.locked ? null : this.map.actions.find((a) => contains(a.bounds, x, y)
      && (a.id !== 'payroll-reader' || game.ui.board?.pendingMail())
      && (!a.id.startsWith('egg-') || game.ui.eggs?.offers(a.id)));
    if (this.active?.id === 'pilot-door') {
      const board = game.ui.board;
      const event = board?.calendar?.events.find(e => e.id === 'vision');
      if (event && !board.openEvent(event)) this.active = {...this.active, prompt:'Reto del martes · Consultar horario'};
      else if (previousAction !== 'pilot-door') game.modes?.pilot?.preload().catch(() => {});
    }
    if (this.active?.id === 'd01' && this.thursdayQuizOpen(game))
      this.active = { ...this.active, prompt:'Misión 3 · Abrir cuestionario' };
    if (this.active?.id === 'touch-point' && game.ui.touchPoint)
      this.active = { ...this.active, prompt: game.ui.touchPoint.label() };
    if (this.seated) this.active = STAND;
    else if (reader && !this.locked && !game.player.z)
      this.active = { id: 'scan', gate: reader, prompt: 'Escanear ESD' };
    else if (!this.active && !this.locked && !game.player.z) {
      const seat = this.nearbySeat(x, y);
      if (seat) this.active = { id: 'sit', seat, prompt: 'Sentarse' };
    }
    game.ui.eggs?.ready();
    game.ui.reto01?.tick(this.zoneAt(game.player.x, game.player.y), game, dt);
    game.ui.hint(this.active ? '<kbd>E</kbd> · ' + this.active.prompt : '');
  }
  thursdayQuizOpen(game) {
    const board = game.ui.board;
    const event = board?.calendar?.events.find(e => e.id === 'modelos');
    return event && board.openEvent(event);
  }
  interact(game) {
    if (!this.active || this.locked) return;
    const p = game.player;
    if (this.active.id === 'stairs') {
      if (p.z || p.actionLock) return;
      const next = this.map === GROUND_FLOOR ? MEZZANINE : GROUND_FLOOR;
      this.setFloor(next);
      this.arrive(p, next.landing, 2);
      game.centerCamera();
      game.ui.hint('');
      game.ui.sceneTitle('HARMAN AME B3', next.title);
      return;
    }
    if (this.active.id === 'scan') {
      const gate = this.active.gate;
      if (p.z || p.actionLock || !nearGate(gate, p.x / SCALE, p.y / SCALE)) return;
      p.dir = p.x < gate.fixed * SCALE ? 2 : 6; // Los tres lectores están sobre muros verticales.
      p.vx = p.vy = 0;
      p.startAction('interact');
      this.esd = { gate, progress: 0 };
      this.active = null;
      return;
    }
    if (this.active.id === 'stand') {
      this.leaveSeat(p);
      return;
    }
    if (this.active.id === 'sit') {
      const seat = this.active.seat;
      this.seated = seat;
      p.x = seat.x * SCALE;
      p.y = seat.y * SCALE;
      p.dir = seat.dir;
      p.vx = p.vy = p.vz = p.z = p.speed = 0;
      p.actionLock = false;
      p.state = 'SENTADO';
      p.anim.play('seated', true);
      this.active = STAND;
      if (seat.computer) game.ui.board?.readMail();
      return;
    }
    p.vx = p.vy = 0;
    p.startAction('interact');
    if (this.active.id.startsWith('r1-')) {          // estaciones y rincón del Reto 01
      game.ui.reto01?.open(game, this.active.id);
      return;
    }
    if (this.active.id.startsWith('egg-')) {         // secretos escondidos por la planta
      game.ui.eggs?.open(game, this.active.id);
      return;
    }
    switch (this.active.id) {
      case 'touch-point':
        game.ui.touchPoint?.open(game);
        break;
      case 'mini-oxxo':
        game.ui.openChallenge('datos');
        break;
      case 'pilot-door':
        game.modes.pilot.enter();
        break;
      case 'payroll-reader':
        game.ui.board?.readMail();
        break;
      case 'exit':
        game.exitInterior();
        break;
      case 'd01':
        game.ui.openChallenge(this.thursdayQuizOpen(game) ? 'modelos' : undefined);
        this.challenge = Boolean(game.ui.challengeOpen);
        break;
    }
  }
  draw(ctx, cam, game) {
    this.art.paint(ctx, cam, game, this);
    for (const p of this.dust) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - cam.ox), Math.round(p.y - cam.oy), 2, 2);
    }
  }
}
