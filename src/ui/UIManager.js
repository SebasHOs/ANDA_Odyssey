/* Interfaz HTML superpuesta al lienzo: paneles, dialogos, registro, seleccion
   de personaje, avisos y HUD. Es el unico modulo (junto con LoadingScreen y la
   cinematica) que toca el DOM; el motor le pide cosas por metodos. */

import { registry, byId, ANIMS } from '../characters/index.js';
import { CFG, DIRS, DIR_LABEL } from '../config/gameConfig.js';
import { MobileMenu } from './touch/MobileMenu.js';
import { TouchPointGate } from '../levels/touchPointGate.js';
import { Reto01 } from '../challenges/reto01/Reto01.js';
import { Eggs } from '../challenges/eggs/Eggs.js';
import { playerName } from '../services/courseRules.js';
import { EventBoard } from './EventBoard.js';
import { eventApi } from '../services/eventApi.js';
import { localStore } from '../services/storage/localStore.js';
import { settings } from '../services/settings.js';
import { MainMenu } from './menu/MainMenu.js';

export class UIManager {
  constructor(game) {
    this.game = game;
    this.profile = game.profile;        // persistencia del jugador (local + nube)
    this.$ = id => document.getElementById(id);
    this.dialogIndex = 0;
    this.hintActive = false;            // hay un aviso de interaccion en pantalla?
    this.devMode = this.readDev();      // herramientas de trabajo: fuera de la partida normal
    this.applyDev();
    this.bind();
    this.bindPanel('hud', 'mInfo', !game.touch);
    this.bindPanel('controls', 'btnHelp', false);
    if (!game.touch) this.bindPanel('toolsDock', null, true);
    this.board = new EventBoard(this);
    this.touchPoint = new TouchPointGate(this);
    this.reto01 = new Reto01(this);
    this.eggs = new Eggs(this);
    this.mainMenu = new MainMenu(this);
    // El ajuste "reducir animaciones" se refleja en el CSS de todo el juego.
    settings.subscribe(() => document.body.classList.toggle('mm-still', settings.reduceMotion));
    if (game.touch) this.menu = new MobileMenu(game, this);   // telefono: los botones viven en el menu
  }
  bind() {
    const g = this.game;
    this.$('btnEntrance').onclick = () => g.setMode('entrance');
    this.$('btnInterior').onclick = async () => {
      if (g.started && await g.loadInterior()) g.setMode('interior');
    };
    this.$('btnEvents').onclick = () => this.openChallenge();
    this.$('chBack').onclick = () => this.closeChallenge();
    this.$('regForm').onsubmit = ev => { ev.preventDefault(); this.submitName(); };
    this.$('exploreOnly').onclick = () => this.finishRegistration('Visitante',false);
    this.$('btnName').onclick = () => this.askName(true);
    this.$('btnChar').onclick = () => this.openSelect();
    this.$('selStart').onclick = () => this.startAdventure();
    this.$('selIntro').onclick = () => this.startAdventure(true);
    this.$('btnIntro').onclick = () => this.replayIntro();
    this.$('btnMainMenu').onclick = () => this.openMainMenu();
    window.addEventListener('keydown', ev => {
      if (!this.selOpen) return;
      const ids = registry.map(c => c.id);
      const i = ids.indexOf(this.selId);
      if (ev.key === 'ArrowRight' || ev.key === 'd') this.pick(ids[(i + 1) % ids.length]);
      else if (ev.key === 'ArrowLeft' || ev.key === 'a') this.pick(ids[(i + ids.length - 1) % ids.length]);
      else if (ev.key === 'Enter') this.startAdventure();
    });
    this.$('btnShow').onclick = () => g.setMode('showcase');
    this.$('btnHelp').onclick = () => this.toggleHelp();
    this.$('btnZoomIn').onclick = () => g.adjustZoom(0.15);
    this.$('btnZoomOut').onclick = () => g.adjustZoom(-0.15);
    this.$('btnZoomReset').onclick = () => { if (g.mode !== 'showcase' && g.mode !== 'cine') g.setZoom(g.defaultZoom(), true); };
    this.$('btnFollow').onclick = () => {
      g.camera.follow = !g.camera.follow;
      this.$('btnFollow').classList.toggle('on', g.camera.follow);
      this.toast('Camara: ' + (g.camera.follow ? 'siguiendo al personaje' : 'libre'));
    };
    this.$('dlgNext').onclick = () => this.nextDialog();
    this.$('dlgClose').onclick = () => this.closeDialog();
    // showcase
    document.querySelectorAll('#animList button').forEach(b => {
      b.onclick = () => {
        document.querySelectorAll('#animList button').forEach(o => o.classList.remove('on'));
        b.classList.add('on');
        g.show.anim = b.dataset.a; g.show.frame = 0; g.show.t = 0;
      };
    });
    document.querySelectorAll('#dirList button').forEach(b => {
      b.onclick = () => {
        document.querySelectorAll('#dirList button').forEach(o => o.classList.remove('on'));
        b.classList.add('on');
        g.show.dir = parseInt(b.dataset.d, 10); g.show.spin = false;
        this.$('btnSpin').classList.remove('on');
      };
    });
    this.$('btnSpin').onclick = () => {
      g.show.spin = !g.show.spin;
      this.$('btnSpin').classList.toggle('on', g.show.spin);
    };
    this.$('btnPause').onclick = () => {
      g.show.paused = !g.show.paused;
      this.$('btnPause').textContent = g.show.paused ? '▶ Reanudar' : '❚❚ Pausar';
    };
    this.$('btnStep').onclick = () => {
      const n = ANIMS[g.show.anim].frames;
      g.show.paused = true;
      this.$('btnPause').textContent = '▶ Reanudar';
      g.show.frame = (g.show.frame + 1) % n;
    };
    this.$('showScale').oninput = e => { g.show.scale = parseInt(e.target.value, 10); };
    this.$('showGrid').onchange = e => { g.show.grid = e.target.checked; };
    window.addEventListener('keydown', ev => {
      if (ev.key !== 'D' || !ev.ctrlKey || !ev.shiftKey) return;
      ev.preventDefault();
      this.toggleDev();
    });
  }
  /* ---------------------------- modo de desarrollo -------------------------------
     Coordenadas, FPS, zoom, estado, direccion y el visor de personajes son
     herramientas de trabajo: durante la experiencia normal no se ven. Se encienden
     con ?dev=1 en la direccion o con Ctrl+Shift+D, y la eleccion se recuerda en
     este navegador. El resto del juego solo consulta `devMode`. */
  readDev() {
    try {
      const flag = new URLSearchParams(location.search).get('dev');
      if (flag === '1' || flag === '0') {
        localStore.set('devTools', flag);
        return flag === '1';
      }
    } catch { /* sin direccion utilizable: manda lo guardado */ }
    return localStore.get('devTools') === '1';
  }
  applyDev() { document.body.classList.toggle('dev', this.devMode); }
  toggleDev() {
    this.devMode = !this.devMode;
    localStore.set('devTools', this.devMode ? '1' : '0');
    this.applyDev();
    this.game.input.keys = Object.create(null);
    if (!this.devMode && this.game.mode === 'showcase') this.game.setMode(this.game.playMode);
    this.toast('Herramientas de desarrollo: <b>' + (this.devMode ? 'visibles' : 'ocultas') + '</b>');
  }
  /* ------------------------- registro del jugador ------------------- */
  loadName() { return this.profile.getName(); }
  async orientationNotice() {
    if (localStore.get('orientationSeen') === '1') return;
    const dialog = this.$('orientationNotice');
    const dismissed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
    dialog.showModal();
    await dismissed;
    localStore.set('orientationSeen', '1');
  }
  initialRegistration() {
    const done = new Promise(resolve => { this.registrationDone = resolve; });
    this.askName(false);
    return done;
  }
  async askName(force) {
    this.game.input.enabled = false;
    document.body.classList.add('registering');
    this.$('register').classList.add('show');
    const typed = () => ['regName', 'regEmail'].map(id => this.$(id).value).join('|');
    if (!this.$('regName').value) this.fillName(this.loadName() || '');
    const initial = typed();
    try {
      const {player} = await eventApi('profile');
      if (!player || this.saving || !this.$('register').classList.contains('show')) return;
      if (typed() !== initial) return;
      this.fillName(player.name);
      this.$('regEmail').value = player.email;
      if (!force) this.finishRegistration(player.name);
    } catch {
      this.$('regStatus').textContent = 'El servidor de registro no está disponible. Puedes explorar la planta.';
      this.$('exploreOnly').hidden = false;
    }
  }
  /* El servidor guarda nombre y apellido juntos. */
  fillName(full) {
    this.$('regName').value = full;
  }
  async submitName() {
    if (this.saving || !this.$('regForm').reportValidity()) return;
    this.saving = true;
    this.$('regOk').disabled = true;
    try {
      const name = playerName(this.$('regName').value);
      if (!name) { this.$('regStatus').textContent = 'Revisa el nombre y apellido.'; this.$('regName').focus(); return; }
      const {player} = await eventApi('profile','POST',{name,email:this.$('regEmail').value});
      this.finishRegistration(player.name);
    } catch (err) {
      this.$('regStatus').textContent = err.message;
      this.$('exploreOnly').hidden = false;
    } finally { this.saving = false; this.$('regOk').disabled = false; }
  }
  finishRegistration(name,registered=true) {
    this.game.presence.stop();
    this.game.registered=registered;
    this.game.playerName = name;
    localStore.set('alias', name);                     // lo usa el final. Solo vive en este navegador
    this.$('hudName').textContent = name;
    this.$('register').classList.remove('show');
    document.body.classList.remove('registering');
    this.$('regStatus').textContent = '';
    this.$('exploreOnly').hidden = true;
    this.eggs.sync();                                  // contador de secretos del jugador
    if (this.registrationDone) { this.registrationDone(); this.registrationDone = null; }
    else this.game.input.enabled = true;
  }
  /* ----------------------- seleccion de personaje ------------------- */
  loadChar() { return byId(this.profile.getCharacterId()).id; }
  saveChar(id) { this.profile.setCharacterId(id); }
  buildSelect() {
    // las tarjetas se generan a partir del registro: anadir un personaje no toca este codigo
    const host = this.$('selCards');
    host.innerHTML = '';
    this.selCanvases = [];
    registry.forEach((def, i) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.id = def.id;
      card.style.setProperty('--acc', def.accent);
      card.style.animationDelay = (i * 90) + 'ms';
      card.innerHTML =
        '<div class="stagebox"><div class="ring"></div><canvas width="' + CFG.SPR_W + '" height="' + CFG.SPR_H + '"></canvas></div>' +
        '<div class="cname">' + def.name + '</div>' +
        '<div class="ctitle">' + def.title + '</div>' +
        '<button class="pick">Seleccionar</button>';
      card.onclick = () => this.pick(def.id);
      host.appendChild(card);
      const cv = card.querySelector('canvas');
      const cx = cv.getContext('2d');
      cx.imageSmoothingEnabled = false;
      this.selCanvases.push({ id: def.id, cx });
    });
  }
  pick(id) {
    this.selId = id;
    document.querySelectorAll('#selCards .card').forEach(c => {
      const on = c.dataset.id === id;
      c.classList.toggle('on', on);
      c.querySelector('.pick').textContent = on ? '\u2713 Seleccionado' : 'Seleccionar';
    });
    // ficha del personaje elegido (texto comun bajo las tarjetas)
    const def = byId(id);
    const info = this.$('selInfo');
    info.style.setProperty('--acc', def.accent);
    info.innerHTML = '<b>' + def.name + '</b> <i>' + def.title + '</i><p>' + def.blurb + '</p>' +
      '<ul>' + def.traits.map(t => '<li>' + t + '</li>').join('') + '</ul>';
  }
  openSelect() {
    if (this.game.crossing) return;
    if (!this.selCanvases) this.buildSelect();
    this.pick(this.game.chars.charId);
    this.lastSelectFrame = -1;
    this.selOpen = true;
    this.game.input.enabled = false;
    this.$('charSelect').classList.add('show');
  }
  tickSelect(time) {
    if (!this.selOpen) return;
    const a = ANIMS.idle;
    const f = Math.floor(time * a.fps) % a.frames;
    if (this.lastSelectFrame === f) return;
    this.lastSelectFrame = f;
    for (const s of this.selCanvases) {
      s.cx.clearRect(0, 0, CFG.SPR_W, CFG.SPR_H);
      s.cx.drawImage(this.game.chars.getFor(s.id, 0, 'idle', f), 0, 0);
    }
  }
  /* ----------------------- interior: desafio y rotulo de escenario ---- */
  openChallenge(id,stationQuestion=null) {
    if (this.game.crossing || this.challengeOpen || !this.game.started || this.game.mode === 'cine' || this.selOpen) return;
    this.challengeOpen = true;
    this.game.input.enabled = false;
    this.game.input.keys = Object.create(null);
    this.hint('');
    if (stationQuestion!==null) {
      const pilot=this.game.modes.pilot;
      pilot.quiz.open(stationQuestion,pilot.activeStation);
    } else this.board.show(id);
  }
  closeChallenge() {
    if (!this.challengeOpen) return;
    this.board.leaveQuestion();
    this.game.modes.pilot.quiz.leave();
    this.challengeOpen = false;
    this.game.modes.pilot.activeStation = null;
    if (this.game.modes.pilot.quiz.dialog.open) this.game.modes.pilot.quiz.dialog.close();
    if (this.board.root.open) this.board.root.close();
    this.game.input.enabled = true;
    if (this.game.interior?.challenge) this.game.interior.closeChallenge();
  }
  sceneTitle(top, main) {
    const el = this.$('sceneTitle');
    el.querySelector('.a').textContent = top;
    el.querySelector('.b').textContent = main;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this._stT);
    this._stT = setTimeout(() => el.classList.remove('show'), 3200);
  }
  /* ----------------------- cinematica de introduccion ---------------- */
  introSeen() { return this.profile.isIntroSeen(); }
  markIntro() { this.profile.markIntroSeen(); }
  startAdventure(forceIntro) {
    if (!this.selOpen) return;
    this.selOpen = false;
    this.$('charSelect').classList.remove('show');
    this.beginAdventure(forceIntro, this.selId);
  }
  /** Entra a la planta con el personaje indicado. La usan la pantalla de selección y el menú. */
  beginAdventure(forceIntro, id = this.game.chars.charId) {
    const g = this.game;
    // la intro se muestra la primera vez (o si se pide desde el menu)
    const pilot = g.modes.pilot;
    const first = !g.started;
    const trial = new URLSearchParams(location.search).get('prueba');
    const preview = first && import.meta.env.DEV && ['martes','cuestionario'].includes(trial);
    const saved = first && pilot.savedPosition();
    const intro = !!g.cine && (forceIntro === true || (!preview && !saved && !this.introSeen()));
    if (intro) g.cine.unlockAudio();          // el audio solo puede nacer dentro de un gesto del usuario
    g.fade(true);
    setTimeout(async () => {
      const def = g.setCharacter(id);
      this.saveChar(def.id);
      g.started = true;
      this.$('btnEvents').disabled = false;
      g.loadInterior();
      if (intro) g.playIntro();
      else if (preview || saved) {
        await pilot.toWarRoom(true);
        g.fade(false);
        g.input.enabled = true;
        await pilot.enter(saved || null,preview ? trial==='cuestionario' : Boolean(saved?.practice));
      }
      else {
        g.input.enabled = true;
        this.toast('<b>' + def.name + '</b> · ' + def.title);
      }
      g.fade(false);
    }, 420);
  }
  /** Abre el menú principal sobre el juego. */
  openMainMenu() {
    if (this.selOpen || this.challengeOpen || this.game.mode === 'cine' || this.game.levelOpen) return;
    this.mainMenu.show();
  }
  replayIntro() {
    const g = this.game;
    if (!g.cine || !g.started || g.mode === 'cine' || g.mode === 'pilot' || g.crossing || g.cut.phase !== 'none' || this.selOpen) return;
    g.cine.unlockAudio();
    g.input.enabled = false;
    g.fade(true);
    setTimeout(() => { g.playIntro(); g.fade(false); }, 420);
  }

  hint(html, actionable = true) {
    const el = this.$('hint');
    if (html && this.$('dialog').classList.contains('show')) html = '';
    this.hintActive = !!html && actionable;
    if (!html) { el.classList.remove('show'); return; }
    if (el.dataset.msg !== html) { el.innerHTML = html; el.dataset.msg = html; }
    el.classList.add('show');
  }
  openGuardDialog() {
    const n = this.game.playerName || 'Visitante';
    this.$('dlgWho').textContent = 'Guardia de seguridad';
    this.dialogIndex = 0;
    this.dialogLines = [
      '\u00a1Buenos d\u00edas, <b>' + n + '</b>! Bienvenido a HARMAN AME B3. Puedes pasar, por favor.',
      'La entrada principal est\u00e1 justo a mi derecha. Pulsa <b>E</b> frente a las puertas y te abrir\u00e1n el acceso.'
    ];
    this.$('dlgText').innerHTML = this.dialogLines[0];
    this.$('dialog').classList.add('show');
  }

  bindPanel(id, triggerId, defaultOpen) {
    const panel = this.$(id), button = triggerId && this.$(triggerId);
    const key = 'panel.' + id, saved = localStore.get(key);
    panel.open = saved === null ? defaultOpen : saved === 'open';
    const sync = () => {
      if (!button) return;
      button.setAttribute('aria-expanded', String(panel.open));
      button.classList.toggle('on', panel.open);
    };
    sync();
    panel.addEventListener('toggle', () => {
      sync();
      localStore.set(key, panel.open ? 'open' : 'closed');
    });
  }
  toggleHelp() { this.$('controls').open = !this.$('controls').open; }
  hideHelp() { this.$('controls').open = false; }
  toast(html) {
    const t = this.$('toast');
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.remove('show'), 2600);
  }
  nextDialog() {
    this.dialogIndex++;
    if (this.dialogIndex >= this.dialogLines.length) return this.closeDialog();
    this.$('dlgText').innerHTML = this.dialogLines[this.dialogIndex];
  }
  closeDialog() { this.$('dialog').classList.remove('show'); }
  dialogOpen() { return this.$('dialog').classList.contains('show'); }
  updateHUD() {
    const g = this.game, p = g.player;
    if (!this.$('hud').open || g.time < (this.nextHud || 0)) return;
    this.nextHud = g.time + 0.2;
    this.$('hudZone').textContent = g.mode === 'interior' ? g.interior.zoneAt(p.x, p.y)
      : g.mode === 'entrance' ? 'Exterior · Entrada' : '—';
    if (g.mode === 'pilot') this.$('hudZone').textContent = g.modes.pilot.zone;
    this.$('hudState').textContent = p.state;
    this.$('hudDir').textContent = DIR_LABEL[DIRS[p.dir]] + ' (' + DIRS[p.dir] + ')';
    this.$('hudPos').textContent = Math.round(p.x) + ', ' + Math.round(p.y);
    this.$('hudAnim').textContent = p.animName + ' · f' + p.anim.frame;
    this.$('hudFps').textContent = g.fps.toFixed(0);
    this.$('hudZoom').textContent = Number(g.camera.zoom.toFixed(2)) + '×';
  }

  /* ------------------- estado visual que el motor pide cambiar ------------------- */
  /* botones de modo y paneles propios de cada modo */
  showMode(m) {
    if (m!=='pilot') this.game.modes.pilot.guide.hidden=true;
    this.$('btnInterior').classList.toggle('on', m === 'interior');
    this.$('btnEntrance').classList.toggle('on', m === 'entrance');
    this.$('btnShow').classList.toggle('on', m === 'showcase');
    this.$('showcaseUI').classList.toggle('show', m === 'showcase');
    this.$('playUI').classList.toggle('hide', m === 'showcase');
  }
  fade(on) { this.$('fade').classList.toggle('on', on); }
  setHudCharacter(name) { this.$('hudChar').textContent = name; }
  updateShowcase(s, a) {
    this.$('showInfo').innerHTML =
      '<b>' + s.anim.toUpperCase() + '</b> · fotograma ' + (s.frame + 1) + '/' + a.frames +
      ' · ' + a.fps + ' fps · direccion <b>' + DIR_LABEL[DIRS[s.dir]] + '</b> · escala x' + s.scale;
    document.querySelectorAll('#dirList button').forEach(b =>
      b.classList.toggle('on', parseInt(b.dataset.d, 10) === s.dir));
  }
}
