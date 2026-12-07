/* EASTER EGGS · veintidós secretos repartidos por la planta y el Piso Pilot.

   Qué decide el servidor y qué decide esta clase:
     · el servidor guarda cada hallazgo, decide cuánto paga (5 puntos dentro de los dos
       primeros minutos de juego de ese día, 3 después), sabe qué día del evento es y
       cuenta el límite de seis descubrimientos diarios;
     · aquí sólo se dibuja, se anima y se decide qué objeto sigue a la vista.
   Por eso recargar, abrir dos pestañas o cambiar de dispositivo no duplica nada ni
   reinicia el cronómetro: el estado se relee de /api/eggs y el alta es idempotente.

   Durante la partida no se enseña cuántos secretos llevas: eso sólo se ve en la sección
   Easter Eggs del menú principal. En el escenario únicamente aparece la tarjeta del
   hallazgo, en el momento de encontrarlo.

   Un objeto reclamado desaparece **sólo para quien lo encontró**; el visitante del
   rincón, la máquina de café y la barra del comedor se quedan donde están, pero ya no
   vuelven a pagar. */

import { eventApi } from '../../services/eventApi.js';
import { settings } from '../../services/settings.js';
import { SfxBank } from '../../services/sfxBank.js';
import { DAILY_MAX, LEGEND, eggById, eggOfAction } from './catalog.js';
import { paintEgg } from './eggCollection.js';

const SCALE = 3;                       // píxeles de mundo por píxel del plano
/* El estado caduca: si el día del evento cambia mientras la pestaña sigue abierta —por
   el reloj real o por el simulador de la semana— los secretos nuevos tienen que
   aparecer sin recargar. */
const STATE_TTL = 30_000;
const LIMIT_MSG = '¡Encontraste los ' + DAILY_MAX + ' secretos de hoy! Regresa mañana para continuar explorando.';
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

export class Eggs {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.$ = (id) => document.getElementById(id);
    this.sfx = new SfxBank();
    this.state = null;        // lo que devuelve el servidor
    this.fetched = -Infinity; // cuándo se leyó, para refrescarlo al cambiar de día
    this.busy = false;        // tarjeta de descubrimiento en pantalla
    this.loading = null;
    this.bind();
  }

  bind() {
    this.$('eggCardOk').onclick = () => this.closeCard();
    window.addEventListener('keydown', (ev) => {
      if (this.$('eggCard').hidden) return;
      if (ev.key !== 'Escape' && ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      ev.stopPropagation();
      this.closeCard();
    });
  }

  /* ------------------------------------------------------------------ datos */
  /** Relee el estado del servidor. Al pedirlo arranca el cronómetro del día. */
  async sync(force = false) {
    if (this.loading) return this.loading;
    if (!force && this.state && performance.now() - this.fetched < STATE_TTL) return this.state;
    this.loading = eventApi('eggs')
      .then((state) => { this.state = state; this.fetched = performance.now(); return state; })
      .catch(() => null)
      .finally(() => { this.loading = null; });
    return this.loading;
  }
  /** La pide la escena en cada cuadro: carga el estado y lo refresca cuando caduca. */
  ready() {
    if (!this.loading && (!this.state || performance.now() - this.fetched > STATE_TTL)) this.sync();
    return Boolean(this.state);
  }

  taken(id) { return Boolean(this.state?.found?.some((f) => f.id === id)); }
  unlocked(id) {
    const egg = eggById(id);
    return Boolean(egg && this.state && egg.day <= this.state.day);
  }
  /** Sigue sin reclamar y ya se desbloqueó: el objeto se dibuja y se puede recoger. */
  pending(id) { return this.unlocked(id) && !this.taken(id); }
  /** Si el objeto de un secreto debe verse en el escenario. Lo pregunta la capa de dibujo. */
  shown(id) { return this.pending(id); }
  /** Si la acción del plano sigue activa. Los elementos funcionales nunca se retiran. */
  offers(actionId) {
    const egg = eggOfAction(actionId);
    if (!egg) return false;
    return egg.keep ? this.unlocked(egg.id) : this.pending(egg.id);
  }

  /* --------------------------------------------------------------- hallazgo */
  /** Punto de entrada desde InteriorScene. Devuelve true si atendió la acción. */
  open(game, actionId) {
    const egg = eggOfAction(actionId);
    if (!egg) return false;
    this.claim(egg.id, game);
    return true;
  }

  /** Intenta reclamar un secreto. Todas las validaciones de verdad están en el servidor. */
  async claim(id, game = this.game) {
    const egg = eggById(id);
    if (!egg || this.busy) return;
    if (this.taken(id)) { this.again(egg); return; }
    this.busy = true;
    let res;
    try {
      res = await eventApi('eggs/claim', 'POST', { id });
    } catch (err) {
      this.busy = false;
      this.ui.toast(esc(err.message));
      return;
    }
    this.state = res;
    this.fetched = performance.now();
    if (res.ok) { this.discovered(egg, res, game); return; }
    this.busy = false;
    if (res.reason === 'limit') this.ui.toast(LIMIT_MSG);
    else if (res.reason === 'already') this.again(egg);
    else this.ui.toast('Ese secreto todavía no está disponible.');
  }

  /** Mensaje sin puntos al volver a un elemento que ya rindió su secreto. */
  again(egg) {
    this.ui.toast('<b>' + esc(egg.object) + '</b> · ya lo tienes en tu colección');
  }

  /* ----------------------------------------------- tarjeta de descubrimiento */
  discovered(egg, res, game) {
    this.sfx.play('egg');
    this.sparkleWorld(egg, game);
    const card = this.$('eggCard');
    this.$('eggCardName').textContent = egg.object;
    this.$('eggCardMsg').textContent = egg.message;
    this.$('eggCardPts').textContent = '+' + res.awarded;
    // Por qué pagó lo que pagó, sin enseñar cuántos secretos lleva el jugador.
    const pace = this.$('eggCardPace');
    pace.textContent = (res.fast ? 'Hallazgo rápido · ' : 'Hallazgo · ') + res.awarded + ' puntos';
    pace.classList.toggle('fast', Boolean(res.fast));
    const full = res.daily >= DAILY_MAX;
    const legend = res.total === LEGEND.at;
    this.$('eggCardFoot').textContent = legend
      ? '★ ' + LEGEND.name + ' · ya eres leyenda de esta planta'
      : full ? LIMIT_MSG : '';
    this.$('eggCardFoot').hidden = !full && !legend;
    this.$('eggCardFoot').classList.toggle('legend', legend);
    paintEgg(this.$('eggCardArt'), egg.id, { size: 72 });
    card.hidden = false;
    card.classList.remove('show');
    void card.offsetWidth;
    card.classList.add('show');
    this.sparkles();
    if (legend) setTimeout(() => this.sfx.play('secret'), 420);
    requestAnimationFrame(() => this.$('eggCardOk').focus({ preventScroll: true }));
  }
  closeCard() {
    if (this.$('eggCard').hidden) return;
    cancelAnimationFrame(this.sparkRaf);
    this.$('eggCard').hidden = true;
    this.busy = false;
  }

  /* Partículas doradas de píxeles sobre la tarjeta. */
  sparkles() {
    const cv = this.$('eggSparks');
    cancelAnimationFrame(this.sparkRaf);
    if (settings.reduceMotion) { cv.hidden = true; return; }
    cv.hidden = false;
    const w = cv.width = cv.clientWidth || 640, h = cv.height = cv.clientHeight || 360;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    const bits = Array.from({ length: 54 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.34,
      y: h / 2 + (Math.random() - 0.5) * h * 0.24,
      vx: (Math.random() - 0.5) * 150,
      vy: -40 - Math.random() * 190,
      life: 0.8 + Math.random() * 0.8,
      size: 2 + Math.floor(Math.random() * 3),
      tone: ['#FFE9A8', '#F7C13B', '#FFF6D8', '#E39F18'][Math.floor(Math.random() * 4)]
    }));
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      x.clearRect(0, 0, w, h);
      let alive = false;
      for (const b of bits) {
        b.life -= dt;
        if (b.life <= 0) continue;
        alive = true;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 300 * dt;
        x.globalAlpha = Math.min(1, b.life * 1.6);
        x.fillStyle = b.tone;
        x.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
      }
      x.globalAlpha = 1;
      if (alive) this.sparkRaf = requestAnimationFrame(step);
      else cv.hidden = true;
    };
    this.sparkRaf = requestAnimationFrame(step);
  }
  /** Chispas en el propio escenario, con el sistema de partículas de la escena. */
  sparkleWorld(egg, game) {
    if (settings.reduceMotion || !egg.at || egg.floor) return;   // el Piso Pilot no usa el plano
    const scene = game?.interior;
    scene?.spawnParticles(egg.at[0] * SCALE, (egg.at[1] - 2) * SCALE, 16, '#F7C13B', 70, 1);
  }
}
