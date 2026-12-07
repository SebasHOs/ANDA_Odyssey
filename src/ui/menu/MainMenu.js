/* MENÚ PRINCIPAL · la primera pantalla tras la cinemática del logo.
   No es un juego aparte: lee el perfil, los personajes y las puntuaciones que ya existen,
   y delega en UIManager para empezar la aventura. Las cuatro secciones viven en ./panels.

   Datos que muestra, todos reales:
     · nombre      → perfil del jugador (registro del evento)
     · personaje   → CharacterRenderer, los mismos sprites de la planta
     · puntuación  → GET /api/standing (tabla `attempts` del piloto)
     · día         → fecha civil de la sede, con el lunes de la edición */

import { byId } from '../../characters/index.js';
import { CFG } from '../../config/gameConfig.js';
import { settings } from '../../services/settings.js';
import { scoreboard } from '../../services/scoreboard.js';
import { eventDay, dayCaption, WEEK_START } from '../../services/eventWeek.js';
import { localStore } from '../../services/storage/localStore.js';
import { drawFull, drawPortrait, idleFrame } from './sprites.js';
import { MenuAudio } from './menuAudio.js';
import { charactersPanel } from './panels/charactersPanel.js';
import { leaderboardPanel } from './panels/leaderboardPanel.js';
import { settingsPanel } from './panels/settingsPanel.js';
import { controlsPanel } from './panels/controlsPanel.js';
import { eggsPanel } from './panels/eggsPanel.js';

const PANELS = [charactersPanel, leaderboardPanel, eggsPanel, settingsPanel, controlsPanel];
const SCORE_REFRESH = 20_000;

export class MainMenu {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.profile = ui.profile;
    this.audio = new MenuAudio();
    this.$ = (id) => document.getElementById(id);
    this.root = this.$('mainMenu');
    this.open = false;
    this.panel = null;          // { def, handle }
    this.shownScore = 0;
    this.targetScore = 0;
    this.raf = null;
    this.scoreTimer = null;
    this.bind();
  }

  /* ------------------------------------------------------------------ enlaces */
  bind() {
    this.$('mmPlay').onclick = () => this.play();
    for (const btn of this.root.querySelectorAll('[data-panel]')) {
      btn.onmouseenter = () => this.sound('move');
      btn.onclick = () => this.openPanel(btn.dataset.panel);
    }
    this.$('mmPlay').onmouseenter = () => this.sound('move');
    this.$('mmPanelBack').onclick = () => this.closePanel();
    this.root.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.panel) { ev.stopPropagation(); this.closePanel(); }
    });
    this.heroCtx = this.$('mmHero').getContext('2d');
    this.portraitCtx = this.$('mmPortrait').getContext('2d');
  }

  /* ------------------------------------------------------------------ mostrar */
  show() {
    if (this.open) return;
    this.open = true;
    this.root.hidden = false;
    this.game.input.enabled = false;
    this.game.input.keys = Object.create(null);
    document.body.classList.add('menu-open');
    this.refreshPlayer();
    this.refreshDay();
    this.refreshScore(true);
    this.scoreTimer = setInterval(() => this.refreshScore(), SCORE_REFRESH);
    this.loop();
    requestAnimationFrame(() => this.$('mmPlay').focus({ preventScroll: true }));
  }
  hide() {
    if (!this.open) return;
    this.open = false;
    this.closePanel(true);
    this.root.hidden = true;
    document.body.classList.remove('menu-open');
    clearInterval(this.scoreTimer); this.scoreTimer = null;
    cancelAnimationFrame(this.raf); this.raf = null;
  }

  /* ------------------------------------------------- datos reales del jugador */
  refreshPlayer() {
    const def = byId(this.game.chars.charId);
    // `playerName` lo fija el registro en los dos caminos (alta nueva y sesión recuperada);
    // el perfil sólo lo guarda al escribirlo a mano, así que va de respaldo.
    const name = this.game.playerName || this.profile.getName() || 'Participante';
    this.$('mmName').textContent = name;
    this.$('mmCharName').innerHTML = '<b></b><span></span>';
    this.$('mmCharName').firstChild.textContent = def.name;
    this.$('mmCharName').lastChild.textContent = def.title;
    this.root.style.setProperty('--hero-acc', def.accent);
    this.paintCharacter(0);
  }

  /** Día de la AI Week: usa el reloj y el lunes del servidor si la agenda ya respondió. */
  refreshDay() {
    const cal = this.ui.board?.calendar;
    const now = cal ? this.ui.board.now() : Date.now();
    const start = cal && !cal.demo ? cal.edition : WEEK_START;
    const day = eventDay(now, start);
    this.$('mmDay').textContent = day.label;
    this.$('mmDayCaption').textContent = dayCaption(day);
    this.root.dataset.day = day.state;
  }

  async refreshScore(immediate = false) {
    try {
      const standing = await scoreboard.standing();
      this.targetScore = Number(standing?.points) || 0;
      const position = Number(standing?.position) || 0;
      this.$('mmRank').textContent = position ? '#' + position : '—';
      this.$('mmRank').hidden = false;
      if (immediate && this.shownScore === 0 && this.targetScore > 0) this.shownScore = 0;   // deja que el contador suba
      this.scoreError = null;
    } catch (err) {
      this.targetScore = 0;
      this.scoreError = err.message;
      this.$('mmRank').hidden = true;
      this.$('mmScore').title = err.message;
    }
  }

  /* ------------------------------------------------------------- animaciones */
  paintCharacter(time) {
    const frame = settings.reduceMotion ? 0 : idleFrame(time);
    const sprite = this.game.chars.get(0, 'idle', frame);
    drawFull(this.heroCtx, sprite);
    drawPortrait(this.portraitCtx, sprite);
  }
  loop() {
    const step = () => {
      if (!this.open) return;
      const time = performance.now() / 1000;
      this.paintCharacter(time);
      // contador de puntos: sube rápido al principio y frena al acercarse
      if (this.shownScore !== this.targetScore) {
        const diff = this.targetScore - this.shownScore;
        const stepSize = Math.max(1, Math.ceil(Math.abs(diff) / 12));
        this.shownScore += Math.sign(diff) * Math.min(stepSize, Math.abs(diff));
        this.$('mmScore').textContent = this.shownScore.toLocaleString('es-MX');
      }
      this.panel?.handle?.tick?.(time);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------------- secciones */
  openPanel(id) {
    const def = PANELS.find((p) => p.id === id);
    if (!def || this.panel?.def === def) return;
    this.closePanel(true);
    this.sound('select');
    this.$('mmPanelTitle').textContent = def.title;
    this.$('mmPanelSub').textContent = def.subtitle || '';
    const host = this.$('mmPanelBody');
    host.innerHTML = '';
    const handle = def.render(host, this) || {};
    this.panel = { def, handle };
    // Las secciones "wide" ocupan la pantalla y dejan ver la marca del menú.
    const wide = def.variant === 'wide';
    this.$('mmPanel').classList.toggle('wide', wide);
    this.root.classList.toggle('panel-wide', wide);
    this.$('mmPanel').hidden = false;
    this.root.classList.add('panel-open');
    requestAnimationFrame(() => this.$('mmPanelBack').focus({ preventScroll: true }));
  }
  closePanel(silent = false) {
    if (!this.panel) return;
    this.panel.handle?.dispose?.();
    this.panel = null;
    this.$('mmPanelBody').innerHTML = '';
    this.$('mmPanel').hidden = true;
    this.$('mmPanel').classList.remove('wide');
    this.root.classList.remove('panel-open', 'panel-wide');
    if (!silent) {
      this.sound('back');
      this.$('mmPlay').focus({ preventScroll: true });
    }
  }

  /* -------------------------------------------------------------------- jugar */
  play() {
    this.sound('confirm');
    this.audio.unlock();                       // el gesto que permite sonido en toda la sesión
    const g = this.game;
    this.root.classList.add('leaving');
    setTimeout(() => {
      this.hide();
      this.root.classList.remove('leaving');
      // Continúa donde lo dejó; la agenda sigue decidiendo qué retos están abiertos.
      if (g.started) {
        const scene = localStore.get('scene') === 'interior' ? 'interior' : 'entrance';
        g.fade(true);
        setTimeout(async () => {
          if (scene === 'interior' && await g.loadInterior()) g.setMode('interior');
          else g.setMode('entrance');
          g.input.enabled = true;
          g.fade(false);
        }, 320);
      } else {
        this.ui.beginAdventure();
      }
    }, 260);
  }

  /* ------------------------------------------------------------------ apoyos */
  sound(name) { if (!settings.get().muted) this.audio.play(name); }
  toast(html) { this.ui.toast(html); }
}

export { CFG };
