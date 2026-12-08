/* ============================================================================
   ANDA AI ODYSSEY  ·  MOTOR
   Game es el orquestador: crea los sistemas, arranca la carga, reparte cada
   fotograma al modo activo y ofrece a escenas y UI un puñado de servicios
   comunes (camara, fundido, sprite del jugador, cambio de modo).

   Modos: 'entrance' | 'interior' | 'showcase' (ver src/modes)
          'cine' (cinematica de introduccion; toma el control del lienzo)
   ========================================================================== */

import { PlantPresence } from '../services/plantPresence.js';
import { ANIMS, byId } from '../characters/index.js';
import { ASSETS } from '../config/assets.js';
import { CFG, SPAWN } from '../config/gameConfig.js';
import { drawInteractPrompt } from '../graphics/prompt.js';
import { EntranceMode } from '../modes/EntranceMode.js';
import { InteriorMode } from '../modes/InteriorMode.js';
import { PilotMode } from '../modes/PilotMode.js';
import { playLogoIntro } from '../scenes/intro/LogoIntro.js';
import { localStore } from '../services/storage/localStore.js';
import { ShowcaseMode } from '../modes/ShowcaseMode.js';
import { Cinematic } from '../scenes/cinematic/Cinematic.js';
import { EntranceScene } from '../scenes/entrance/EntranceScene.js';
import { InteriorCollision } from '../scenes/interior/InteriorCollision.js';
import { InteriorScene } from '../scenes/interior/InteriorScene.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';
import { TouchControls } from '../ui/touch/TouchControls.js';
import { UIManager } from '../ui/UIManager.js';
import { clamp } from '../utils/math.js';
import { Camera } from './Camera.js';
import { CharacterRenderer } from './CharacterRenderer.js';
import { BandCollision } from './collision/BandCollision.js';
import { InputManager } from './InputManager.js';
import { Player } from './Player.js';
import { Renderer } from './Renderer.js';

export class Game {
  /**
   * @param {object} deps
   * @param {object} deps.profile  servicio de perfil del jugador (ver services/playerProfile.js)
   * @param {boolean} [deps.touch] true en telefonos y tabletas: controles tactiles y zoom automatico
   */
  constructor({ profile, touch = false }) {
    this.presence = new PlantPresence(this);
    this.profile = profile;
    this.touch = touch;
    this.touchControls = null;
    this.canvas = document.getElementById('game');
    this.renderer = new Renderer(this.canvas);
    this.camera = new Camera();
    this.zoomTarget = this.camera.zoom;
    this.zoomBuffer = this.camera.zoom;
    this.input = new InputManager();
    this.chars = new CharacterRenderer(touch ? 96 : Infinity);
    this.mode = 'entrance';
    this.playMode = 'entrance';
    this.fps = 60; this._fpsT = 0; this._fpsN = 0;

    this.time = 0;
    this.show = { anim: 'idle', dir: 0, frame: 0, t: 0, scale: 5, spin: false, paused: false, grid: true };
    this.cut = { phase: 'none', t: 0 };          // secuencia de la puerta de entrada
    this.playerName = '';
    this.started = false;
    this.levelOpen = false;   // Flow Factory a pantalla completa: el bucle se detiene como durante el final
    this._warm = null;
    this.spawn = { entrance: null, interior: null };
    this.modes = {
      entrance: new EntranceMode(this),
      interior: new InteriorMode(this),
      pilot: new PilotMode(this),
      showcase: new ShowcaseMode(this)
    };
  }

  /* ------------------------------------------------------------- arranque */
  async boot() {
    const loader = new LoadingScreen();
    this.ui = new UIManager(this);
    await this.ui.initialRegistration();
    await this.ui.orientationNotice();
    loader.label('Construyendo el escenario...');
    await new Promise(r => setTimeout(r, 30));
    this.player = new Player(SPAWN.entrance.x, SPAWN.entrance.y);
    this.cine = new Cinematic(this);
    if (this.touch) this.touchControls = new TouchControls(this);

    this.chars.setCharacter(this.ui.loadChar());
    loader.label('Generando fotogramas del avatar...');
    const list = ['idle'];
    let total = 0;
    for (const a of list) total += ANIMS[a].frames * (this.touch ? 1 : 8);
    const it = this.chars.prewarm(list, this.touch ? [0] : undefined);
    let done = 0;
    await new Promise(resolve => {
      const step = () => {
        const t0 = performance.now();
        while (performance.now() - t0 < 12) {
          const r = it.next();
          if (r.done) { resolve(); return; }
          done++;
        }
        loader.progress(done / total);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    // La imagen del interior se precarga después de elegir al personaje.
    this.interior = new InteriorScene();
    this.interiorCol = new InteriorCollision(this.interior);
    loader.complete();
    loader.label('Listo');
    loader.hide();
    // Cinemática del logo: encendido CRT, bloques 8-bit y fanfarria hasta PRESS START. Se puede saltar.
    await playLogoIntro();

    // escena de entrada a la planta
    this.entrance = new EntranceScene();
    this.entranceCol = new BandCollision(this.entrance);
    this.spawn.entrance = { ...SPAWN.entrance };
    this.player.x = this.spawn.entrance.x;
    this.player.y = this.spawn.entrance.y;
    this.player.dir = 4;
    this.mode = 'entrance';
    this.ui.board.refresh();

    this.setZoom(this.defaultZoom());
    this.landscape = this.isLandscape();
    window.addEventListener('resize', () => this.onResize());
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      if (this.mode === 'cine' || this.mode === 'showcase') return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.canvas.clientHeight : 1;
      this.adjustZoom(clamp(-e.deltaY * unit * 0.0015, -0.18, 0.18));
    }, { passive: false });
    this.bindKeys();
    this.camera.x = this.player.x - this.renderer.vw / 2;
    this.camera.y = this.player.y - this.renderer.vh / 2;
    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
    this.ui.mainMenu.show();        // primera pantalla: menú principal
  }

  /* teclas globales; el resto las atiende el modo activo */
  bindKeys() {
    this.input.onKey = k => {
      if (this.mode === 'cine' || this.levelOpen) return;   // Flow Factory usa Esc, Enter y E
      if (k === 'e') this.ui.board.resetWalk();
      if (k === 'h') this.ui.toggleHelp();
      // El visor de personajes es una herramienta de trabajo: solo en modo de desarrollo.
      if (k === 'c' && this.ui.devMode) this.setMode(this.mode === 'showcase' ? this.playMode : 'showcase');
      if (k === 'Escape') this.ui.closeDialog();
      const mode = this.modes[this.mode];
      if (mode && mode.onKey) mode.onKey(k);
    };
  }

  /* --------------------------------------------------------------- bucle */
  resumeFromFinal() {
    if (!this.finalPaused) return;
    this.finalPaused=false;
    this.last=performance.now();
    requestAnimationFrame(t=>this.loop(t));
  }
  loop(now) {
    this.presence.tick(now);
    if (this.crossing) {
      this.last=now;
      requestAnimationFrame(t=>this.loop(t));
      return;
    }
    if (this.ui.board.finale.active || this.levelOpen) {
      this.finalPaused=true;
      return;
    }
    let dt = (now - this.last) / 1000;
    this.last = now;
    const walkElapsed=Math.min(dt,0.25);
    this._fpsT += dt; this._fpsN++;
    if (this._fpsT >= 0.4) { this.fps = this._fpsN / this._fpsT; this._fpsT = 0; this._fpsN = 0; }
    dt = Math.min(dt, 1 / 20);
    this.time += dt;
    if (this.mode !== 'showcase' && this.camera.zoom !== this.zoomTarget) this.updateZoom(dt);

    if (this._warm) {                      // genera sprites sin bloquear el juego
      const t0 = performance.now();
      while (performance.now() - t0 < 3) { if (this._warm.next().done) { this._warm = null; break; } }
    }
    this.ui.tickSelect(this.time);
    if (now >= (this.nextNoticeCheck || 0)) {
      this.nextNoticeCheck = now + 750;
      this.ui.board.tick();
    }
    const oldX=this.player.x, oldY=this.player.y;
    if (this.mode === 'cine') this.cine.frame();
    else (this.modes[this.mode] || this.modes.showcase).update(dt);
    if(this.mode==='entrance' || this.mode==='interior'){
      this.ui.board.trackWalk(walkElapsed,this.cut.phase==='none' && (oldX!==this.player.x || oldY!==this.player.y));
    }
    if (this.touchControls) this.touchControls.update();

    this.input.endFrame();
    requestAnimationFrame(t => this.loop(t));
  }

  /* ------------------------------------------------------------- modos */
  setMode(m, crossingDoor=false) {
    if (this.crossing && !crossingDoor) return;
    if (m==='pilot' && !this.modes.pilot.art) return;   // el piso se dibuja cuando su atlas ya cargó
    if (this.mode==='pilot' && !crossingDoor && (m==='entrance' || m==='interior')) {
      this.modes.pilot.exit(m);
      return;
    }
    if (!this.started || this.ui.challengeOpen || this.ui.selOpen || document.body.classList.contains('registering')) return;
    if (!Object.hasOwn(this.modes, m) || this.mode === 'cine' || this.cut.phase === 'loading') return;
    if (m === 'interior' && !(this.interior && this.interior.ready)) return;
    const prev = this.mode;
    if (prev==='showcase' && this.playMode==='pilot' && (m==='entrance' || m==='interior')) this.modes.pilot.forget();
    if (prev === 'interior' && m === prev) return;
    if (prev === 'interior' && this.interior.seated) this.interior.leaveSeat(this.player);
    if (prev !== m && (prev === 'entrance' || prev === 'interior' || prev === 'pilot')) {
      this.spawn[prev] = { x: this.player.x, y: this.player.y };
    }
    if (prev === 'interior' && m !== 'interior') {       // deja el interior en reposo
      this.ui.closeChallenge();
      this.fade(false);
    }
    this.mode = m;
    if (m === 'entrance' || m === 'interior') localStore.set('scene', m);
    this.ui.showMode(m);
    if (m === 'showcase') this.ui.closeDialog();
    if (m === 'entrance' || m === 'interior' || m === 'pilot') {
      this.playMode = m;
      const sp = this.spawn[m] || (m === 'interior' ? this.interior.entry : null);
      if (sp) { this.player.x = sp.x; this.player.y = sp.y; }
      this.player.vx = this.player.vy = this.player.z = this.player.vz = 0;
      this.player.actionLock = false; this.player.state = 'IDLE';
      const sz = this.sceneSize();
      this.camera.x = clamp(this.player.x - this.renderer.vw / 2, 0, Math.max(0, sz.w - this.renderer.vw));
      this.camera.y = clamp(this.player.y - this.renderer.vh / 2, 0, Math.max(0, sz.h - this.renderer.vh));
    }
    this.ui.hint('');
    this.renderer.resize(m === 'showcase' ? 1 : this.camera.zoom);
  }
  /* Escenario de exploración al que regresa el visor de personajes. */
  sceneMode() {
    return this.modes[this.playMode];
  }
  bounds() { return this.sceneMode().bounds(); }
  sceneSize() { return this.sceneMode().sceneSize(); }
  enterInterior() { this.modes.interior.enter(); }
  async finishEntry() {
    this.cut.phase = 'loading';
    const ready = await this.loadInterior();
    if (this.cut.phase !== 'loading' || this.mode !== 'entrance') return;
    this.cut.phase = 'none';
    if (ready) this.enterInterior();
    else { this.setMode('entrance'); this.fade(false); }
  }
  async loadInterior() {
    if (this.interior.ready) return true;
    if (!this.interiorLoad) {
      this.interiorLoad = this.interior.load(ASSETS.interiorAtlas).then(() => true).catch(() => {
        this.ui.toast('No se pudo cargar el interior. Puedes volver a intentarlo.');
        return false;
      }).finally(() => { this.interiorLoad = null; });
    }
    return this.interiorLoad;
  }
  exitInterior() { this.modes.interior.exit(); }

  /* ----------------------------------------------------------- personaje */
  /* cambia el personaje jugable; el resto del motor no necesita saber cual es */
  setCharacter(id) {
    const def = byId(id);
    this.chars.setCharacter(def.id);
    this.chars.purge(def.id);
    this._warm = this.touch ? null : this.chars.prewarm(['idle', 'walk', 'run', 'jump', 'interact']);
    this.ui.setHudCharacter(def.name);
    return def;
  }
  drawPlayerSprite(ctx, cx, cy) {
    const P = this.player;
    const sprite = this.chars.get(P.dir, P.anim.name, P.anim.frame);
    const sx = Math.round(P.x - cx - CFG.SPR_W / 2);
    const sy = Math.round(P.y - cy - CFG.FOOT - P.z);
    this.renderer.shadow(ctx, Math.round(P.x - cx), Math.round(P.y - cy), 13 - P.z * 0.05, 0.34 - P.z * 0.0022);
    ctx.drawImage(sprite, sx, sy);
  }
  drawPrompt(ctx, x, y) { drawInteractPrompt(ctx, x, y); }

  /* ------------------------------------------------------ camara y vista */
  fade(on) { this.ui.fade(on); }
  setZoom(z, smooth = false) {
    const base = this.camera.zoom === this.zoomTarget ? this.camera.zoom : this.zoomBuffer;
    this.zoomTarget = clamp(z, CFG.ZOOM_MIN, CFG.ZOOM_MAX);
    this.zoomBuffer = this.zoomTarget < base ? Math.max(CFG.ZOOM_MIN, Math.floor(this.zoomTarget * 4) / 4) : base;
    if (!smooth || window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.applyZoom(this.zoomTarget);
  }
  adjustZoom(amount) {
    if (this.mode !== 'showcase' && this.mode !== 'cine') this.setZoom(this.zoomTarget + amount, true);
  }
  updateZoom(dt) {
    const delta = this.zoomTarget - this.camera.zoom;
    this.applyZoom(Math.abs(delta) < 0.003 ? this.zoomTarget : this.camera.zoom + delta * (1 - Math.exp(-12 * dt)));
  }
  applyZoom(value) {
    const r = this.renderer, oldW = r.vw, oldH = r.vh;
    this.camera.zoom = value;
    r.resize(value, value === this.zoomTarget ? value : this.zoomBuffer);
    // Mantener el mismo punto del mundo en el centro, incluso con seguimiento desactivado.
    if (oldW && oldH) {
      this.camera.x += (oldW - r.vw) / 2;
      this.camera.y += (oldH - r.vh) / 2;
    }
  }
  /* zoom inicial: fijo en escritorio; en tactil, el mayor zoom entero que deja ver
     al menos 360 x 300 px de mundo (en un telefono casi siempre es 1) */
  defaultZoom() { return this.touch ? this.fitZoom(300) : CFG.ZOOM_DEF; }
  fitZoom(minViewH) {
    const stage = this.canvas.parentElement;
    const z = Math.min(Math.floor(stage.clientHeight / minViewH), Math.floor(stage.clientWidth / 360));
    return clamp(z, CFG.ZOOM_MIN, CFG.ZOOM_MAX);
  }
  /* la intro esta compuesta para una vista de unos 350 px de alto */
  cineZoom() {
    const stage = this.canvas.parentElement;
    const z = Math.round(stage.clientHeight / 350);
    return clamp(this.touch ? Math.min(z, Math.floor(stage.clientWidth / 360)) : z, CFG.ZOOM_MIN, CFG.ZOOM_MAX);
  }
  /* margen inferior de la camara (px de mundo). En tactil los pulgares tapan el borde
     inferior de la pantalla: el escenario puede subir ese tanto para que el personaje
     nunca quede debajo de los controles. En escritorio es 0. */
  viewPadBottom() {
    if (!this.touch) return 0;
    return Math.round((this.isLandscape() ? 64 : 210) / this.camera.zoom);
  }
  isLandscape() {
    const stage = this.canvas.parentElement;
    return stage.clientWidth >= stage.clientHeight;
  }
  onResize() {
    // al girar el telefono cambia la forma de la pantalla: se recalcula el zoom
    if (this.touch && this.mode !== 'showcase' && this.isLandscape() !== this.landscape) {
      this.landscape = this.isLandscape();
      this.setZoom(this.mode === 'cine' ? this.cineZoom() : this.fitZoom(300));
      return;
    }
    this.renderer.resize(this.mode === 'showcase' ? 1 : this.camera.zoom);
  }
  centerCamera() {
    const sz = this.sceneSize(), r = this.renderer, p = this.player;
    this.camera.x = clamp(p.x - r.vw / 2, 0, Math.max(0, sz.w - r.vw));
    this.camera.y = clamp(p.y - 26 - r.vh / 2, 0, Math.max(0, sz.h - r.vh));
    this.fitCamera(sz);
  }
  /* si la vista es mayor que el escenario, este queda centrado */
  fitCamera(sz) {
    const r = this.renderer;
    if (r.vw > sz.w) this.camera.x = -Math.round((r.vw - sz.w) / 2);
    if (r.vh > sz.h) this.camera.y = -Math.round((r.vh - sz.h) / 2);
  }

  /* ------------------------------------------- cinematica de intro */
  playIntro() {
    if (!this.cine || this.mode === 'cine') return;
    this.ui.closeDialog();
    this.cut.phase = 'none'; this.cut.t = 0;
    this.entrance.doorT = 0; this.entrance.doorOpening = false;
    if (this.mode !== 'entrance') this.setMode('entrance');   // recoge los paneles del modo anterior
    this.mode = 'cine';
    this.input.enabled = false;                                // el jugador no tiene el control
    this.input.keys = Object.create(null);
    this.setZoom(this.cineZoom());
    this.cine.start();
  }
  endIntro(skipped) {
    const sp = { ...SPAWN.entrance };
    this.spawn.entrance = sp;
    this.mode = 'entrance';
    if (this.touch) this.setZoom(this.fitZoom(300));          // la intro pudo usar otro zoom
    this.setMode('entrance');
    const P = this.player;
    P.x = sp.x; P.y = sp.y; P.dir = 4;
    P.anim.play('idle', true);
    this.camera.x = clamp(P.x - this.renderer.vw / 2, 0, Math.max(0, this.sceneSize().w - this.renderer.vw));
    this.input.enabled = true;                                 // control devuelto
    this.ui.markIntro();
    this.ui.updateHUD();
    if (skipped) this.fade(false);
    this.ui.toast('Bienvenido a <b>ANDA AI ODYSSEY</b>' + (this.playerName ? ', ' + this.playerName : ''));
  }
}
