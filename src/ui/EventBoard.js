import { GROUND_FLOOR } from '../scenes/interior/interiorMap.js';
import { beginReplay, courseRequest, pauseQuestion } from '../services/courseSession.js';
import { MillionShow } from '../million/MillionShow.js';
import { courseResult } from './courseResult.js';
import { COURSE_MAX } from '../services/courseRules.js';
import { mailPlatform } from './device.js';
import { eventWaypoint } from './eventWaypoints.js';
import { EventIndicator } from './eventIndicator.js';
import { FinalGate } from '../finale/gate.js';
import { eventApi } from '../services/eventApi.js';
import { disablePush, enablePush, pushRegistration, supportsPush } from '../services/pushSettings.js';
import { localStore } from '../services/storage/localStore.js';


const $ = id => document.getElementById(id);
function element(tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function button(text, action) {
  const node = element('button',text);
  node.onclick = action;
  return node;
}
const format = new Intl.DateTimeFormat('es-MX', {timeZone:'America/Mexico_City',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const venueTime = new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const missionLocations = {
  vision: 'Piso Pilot, junto a War Room',
  datos: 'Autocobro del Mini Oxxo',
  modelos: 'Cuestionario en la agenda · Touch Point en Pilot Room AME'
};
const venueDay = new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',weekday:'long'});

export class EventBoard {
  constructor(ui) {
    this.ui = ui;
    this.finale = new FinalGate();
    this.finishedEvents = new Set();
    this.indicator = new EventIndicator(ui.game.canvas.parentElement);
    this.mailNotice=$('mailNotice');
    this.mailNotice.dataset.system=mailPlatform();
    $('mailRead').onclick=()=>this.readMail();
    this.root = $('eventBoard');
    this.panelIndicator = new EventIndicator(this.root);

    this.content = $('agendaContent');
    this.generation = 0;
    this.pendingLink = null;
    const params = new URLSearchParams(location.search);
    if (params.has('agenda')) this.pendingLink = { edition:params.get('agenda'),id:params.get('evento') };
    navigator.serviceWorker?.addEventListener('message', e => {
      if (e.data?.type === 'open-agenda') this.pendingLink = e.data;
    });
    window.addEventListener('pagehide',()=>this.leaveQuestion());
    window.addEventListener('pageshow',event=>{
      if(event.persisted && this.root.open && this.state?.million)this.updateAttempt();
    });
    this.root.addEventListener('close', () => {
      if(this.root.open) return;
      this.leaveQuestion();
      this.generation++;
      clearTimeout(this.questionTimer);
      ui.closeChallenge();
    });
    $('noticeDismiss').onclick = () => { $('eventNotice').hidden = true; };
    $('noticeView').onclick = () => ui.openChallenge(this.noticeId);
    $('simClock').onsubmit = async ev => {
      ev.preventDefault();
      const form = ev.currentTarget;
      const fieldset = form.querySelector('fieldset');
      fieldset.disabled = true;
      try {
        await eventApi('simulation','POST',{day:Number(form.elements.day.value),time:form.elements.time.value});
        await this.refreshing;
        await this.refresh();
      } catch (err) { this.message(err.message); }
      finally { fieldset.disabled = false; }
    };
    window.addEventListener('online', () => this.refresh());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.refresh(); });
  }

  now() { return this.syncedNow + performance.now()-this.syncedAt; }
  openEvent(e) { return this.now() >= e.opens && (!e.closes || this.now() < e.closes); }
  canShow() {
    const g = this.ui.game;
    return !this.finale.active && !g.levelOpen && g.started && g.input.enabled && !this.root.open && !this.ui.selOpen &&
      g.mode !== 'cine' && g.cut.phase === 'none' && !this.ui.dialogOpen() && !document.hidden &&
      !$('menu').classList.contains('show');
  }

  async refresh() {
    if (this.refreshing) return this.refreshing;
    this.refreshing = this.loadCalendar().finally(() => { this.refreshing = null; });
    return this.refreshing;
  }
  async loadCalendar() {
    clearTimeout(this.refreshTimer);
    try {
      const data = await eventApi('events');
      const clockChanged = data.rehearsal && this.calendar?.clockRevision !== data.clockRevision;
      if (this.calendar?.edition !== data.edition) this.finishedEvents.clear();
      this.calendar = data;
      this.syncedNow = data.now;
      this.syncedAt = performance.now();
      if (clockChanged) {
        // Otro día del evento: los secretos que abre hoy tienen que salir sin recargar.
        this.ui.eggs?.sync(true);
        $('simClock').elements.day.value = String(Math.floor((data.now-data.weekStart)/86400000));
        $('simClock').elements.time.value = venueTime.format(data.now);
        this.considered = null;
        $('eventNotice').hidden = true;
      }
      const boundaries = data.events.flatMap(e => [e.opens,e.scoringCloses,e.closes]).filter(t => t > data.now);
      this.refreshTimer = setTimeout(() => this.refresh(), Math.min(data.rehearsal ? 10000 : 300000,...boundaries.map(t => t-data.now+60)));
      if (this.ui.game.registered) {
        try {
          const {finished} = await eventApi('navigation');
          for (const id of finished) this.finishedEvents.add(id);
        } catch { /* Se reintenta al refrescar el calendario. */ }
      }
      const final = data.events.find(e => e.id === 'final');
      if (final && this.openEvent(final)) {
        try { await this.finale.sync(data.edition); } catch { /* Se reintenta al abrir la agenda. */ }
      }
      if (this.root.open && !this.selected) this.list();
      if (this.root.open && this.selected && !this.busy) {
        if (this.selected.id === 'final') this.detail();
        else if (clockChanged) await this.updateAttempt();
        else if (!this.state?.question || this.finalScoring !== this.scoringFinal(this.selected)) this.detail();
      }
    } catch (err) {
      if (this.root.open) this.message(err.message);
      this.refreshTimer = setTimeout(() => this.refresh(),15000);
    }
  }
  tick() {
    if (!this.calendar || this.finale.active) return;
    const pending=this.pendingMail();
    const show=pending && this.canShow() && ['entrance','interior'].includes(this.ui.game.mode);
    $('mailNotice').hidden=!show;
    if(show){
      if(this.finale.storage.state.phase==='ESPERA')this.finale.storage.save({phase:'CORREO'});
      this.finale.prepare().catch(()=>{});
    }
    if (!this.canShow()) return;
    if (this.pendingLink) {
      const link = this.pendingLink;
      this.pendingLink = null;
      this.ui.openChallenge(link.edition === this.calendar.edition ? link.id : null);
      const url = new URL(location.href);
      url.searchParams.delete('agenda'); url.searchParams.delete('evento');
      history.replaceState(null,'',url);
      return;
    }
    const final = this.calendar.events.find(e => e.id === 'final');
    if (final && this.openEvent(final) && this.finale.ready() && !['ESPERA','CORREO','FIN'].includes(this.finale.storage.state.phase)) {
      this.launchFinal(final); return;
    }
    if(pending){$('eventNotice').hidden=true;return;}
    const active = this.calendar.events.filter(e => e.id !== 'final' && !e.practice && this.openEvent(e) &&
      !(e.id === 'vision' && this.ui.game.mode === 'pilot'));
    if (this.noticeUntil && this.now() >= this.noticeUntil) $('eventNotice').hidden = true;
    if (!active.length) { $('eventNotice').hidden = true; return; }
    const activeKey = this.calendar.edition + ':' + active.map(e => e.id+'@'+e.opens).join(',');
    if (this.considered === activeKey) return;
    if (this.checking) return;
    this.checking = true;
    const announce = () => {
      if (!this.canShow()) return;
      let seen;
      try { seen = JSON.parse(localStore.get('eventNotices') || '{}'); } catch { seen = {}; }
      if (seen?.edition !== this.calendar.edition || seen?.clockRevision !== this.calendar.clockRevision || !Array.isArray(seen.ids))
        seen = { edition:this.calendar.edition,clockRevision:this.calendar.clockRevision,ids:[] };
      const fresh = active.filter(e => !seen.ids.includes(e.id+'@'+e.opens));
      this.considered = activeKey;
      if (!fresh.length) return;
      seen.ids.push(...fresh.map(e => e.id+'@'+e.opens));
      localStore.set('eventNotices',JSON.stringify(seen));
      this.noticeId = fresh.length === 1 ? fresh[0].id : null;
      this.noticeUntil = Math.min(...fresh.map(e=>e.closes));
      $('noticeText').textContent = fresh.map(e => e.title+' · '+this.hours(e)).join(' / ');
      $('eventNotice').hidden = false;
    };
    const work = navigator.locks ? navigator.locks.request('anda-event-opening',announce) : Promise.resolve().then(announce);
    work.finally(() => { this.checking = false; });
  }

  pendingMail() {
    const final=this.calendar?.events.find(e=>e.id==='final');
    return Boolean(final && this.openEvent(final) && !this.finale.active && this.finale.ready()
      && ['ESPERA','CORREO'].includes(this.finale.storage.state.phase));
  }
  readMail() {
    if(!this.pendingMail())return;
    this.launchFinal(this.calendar.events.find(e=>e.id==='final'),true);
  }
  guideFrame(seconds) {
    const game = this.ui.game;
    const dialog = this.root.open ? this.root : game.modes.pilot.quiz.dialog;
    if (dialog.open && !document.hidden) {
      this.indicator.clear();
      this.guideElapsed = (this.guideElapsed || 0) + seconds;
      if (this.guideElapsed >= 1/12) {
        const control = dialog.querySelector('[data-guide-action]:not(:disabled)') || dialog.querySelector('[data-guide-choices]');
        this.panelIndicator.followControl(dialog,control,this.guideElapsed);
        this.guideElapsed = 0;
      }
      return;
    }
    if (this.panelIndicator.key) this.panelIndicator.clear();
    if (!this.canShow() || game.crossing || this.ui.eggs.busy || this.ui.reto01.busy || this.ui.challengeOpen) {
      this.indicator.clear();
      this.guideElapsed = 0;
      return;
    }
    this.guideElapsed = (this.guideElapsed || 0) + seconds;
    if (this.guideElapsed < 1/12) return;
    this.indicator.update(eventWaypoint(this),this.guideElapsed,game.camera,game.renderer);
    this.guideElapsed = 0;
  }
  async launchFinal(event,readMail=false) {
    if (this.finale.active) return;
    $('mailNotice').hidden=true;this.indicator.clear();
    if (this.root.open) this.ui.closeChallenge();
    const game = this.ui.game;
    game.input.enabled = false;
    game.input.keys = Object.create(null);
    game.input.virtual = Object.create(null);
    $('eventNotice').hidden = true;
    try { await this.finale.open(() => event.closes-this.now(),() => {game.input.enabled=true;game.resumeFromFinal();},readMail); }
    catch { this.ui.toast?.('No se pudo cargar el final. Vuelve a abrir la agenda.'); }
    if (!this.finale.active) game.input.enabled=true;
  }
  hours(e) { return e.practice ? 'Práctica libre' : e.id === 'final' ? 'Hasta el viernes a las 23:59' : 'Hasta las 22:00'; }
  scoringFinal(e) { return e.id === 'final' && this.now() < e.scoringCloses; }
  message(text) { $('agendaMessage').textContent = text; }
  async show(id) {
    this.generation++;
    this.selected = null;
    this.state = null;
    this.busy = false;
    $('eventNotice').hidden = true;
    this.message('');
    this.content.replaceChildren(element('p','Consultando actividades…'));
    this.root.showModal();
    await this.refresh();
    if (!this.root.open) return;
    if (!this.calendar) {
      this.content.replaceChildren(button('Volver a consultar', () => this.refresh()));
      return;
    }
    this.list();
    this.pushControls();
    if (this.calendar.events.some(e => e.id === id)) await this.select(id);
  }
  endMillionShow() {
    this.millionShow?.stop();
    this.millionShow=null;
  }
  leaveQuestion() {
    this.endMillionShow();
    if (this.activeQuestion) {
      pauseQuestion('events/'+this.activeQuestion.event,this.calendar.edition,this.activeQuestion.q)
        ?.catch(()=>this.ui.toast('Sin confirmación de pausa. Reabre la pregunta para consultar el reloj.'));
      this.activeQuestion=null;
    }
    this.picked=null;
  }
  async leaveToPlant() {
    this.leaveQuestion();
    this.ui.closeChallenge();
    const game=this.ui.game;
    if(game.mode==='pilot') await game.modes.pilot.exit();
    else if(game.mode!=='interior' || game.interior.map!==GROUND_FLOOR) await game.modes.pilot.toWarRoom();
  }
  list() {
    this.leaveQuestion();
    this.generation++;
    this.selected = null;
    this.state = null;
    clearTimeout(this.questionTimer);
    $('agendaTitle').textContent = 'Agenda de la planta';
    $('agendaDate').textContent = this.calendar.demo ? 'Estación de práctica · contenido de muestra' :
      (this.calendar.rehearsal ? 'Reloj de ensayo · ' : 'Hora de la sede · ')+format.format(this.now());
    $('pushSettings').hidden = false;
    $('simClock').hidden = !this.calendar.rehearsal;
    this.showStanding();
    this.content.replaceChildren();
    for (const e of this.calendar.events) {
      const label = this.openEvent(e) ? (e.id === 'final' ? this.finale.label() : 'Disponible') : this.now() < e.opens ? 'Programado' : 'Cerrado';
      const item = button(e.title, () => this.select(e.id));
      item.className = 'eventRow';
      item.append(element('small',label+' · '+(e.practice ? e.count+' preguntas' : format.format(e.opens)+' · '+this.hours(e))));
      if (missionLocations[e.id]) item.append(element('small',missionLocations[e.id]));
      this.content.append(item);
    }
    if (this.calendar.program) {
      const program = element('section','');
      program.append(element('h3','Programa presencial · Hora de Ciudad de México'),element('p','Cualquier participante puede jugar las tres misiones al abrirse.'));
      for (const session of this.calendar.program) {
        const day = venueDay.format(session.starts);
        program.append(element('p',day[0].toUpperCase()+day.slice(1)+' · '+venueTime.format(session.starts)+'–'+
          venueTime.format(session.ends)+' · '+session.title+(session.tentative ? ' (tentativa)' : '')));
      }
      this.content.append(program);
    }
  }
  async showStanding() {
    const serial = this.generation, line = $('agendaStanding');
    try {
      const {position,points,tiebreak} = await eventApi('standing');
      if (serial !== this.generation) return;
      line.textContent = 'Mi puesto · '+position+'　 Misiones · '+points+' pts　 Desempate · '+tiebreak+' pts';
      line.hidden = false;
    } catch { if (serial === this.generation) line.hidden = true; }
  }
  async select(id) {
    clearTimeout(this.questionTimer);
    this.selected = this.calendar.events.find(e => e.id === id);
    this.state = null;
    this.message('');
    this.detail();
    if(id === 'final'){
      const version=++this.generation;
      try {await this.finale.sync(this.calendar.edition);}
      catch(err){if(version===this.generation)this.message(err.message);}
      if(version===this.generation && this.root.open)this.detail();
      return;
    }
    await this.updateAttempt();
  }
  async updateAttempt(action,fields = {}) {
    const serial = ++this.generation, event = this.selected;
    if (!event) return;
    clearTimeout(this.questionTimer);
    this.busy = true;
    for (const b of (this.millionShow?.panel ?? this.content).querySelectorAll('button')) b.disabled = true;
    try {
      const path = 'events/'+event.id+(action ? '/'+action : '');
      if(action==='answer') { this.activeQuestion=null; this.picked=null; }
      const result = await courseRequest(path,this.calendar.edition,action ? fields : undefined);
      if (serial !== this.generation || !this.root.open) {
        if(action==='start' && (!this.root.open || this.selected!==event)) pauseQuestion(path,this.calendar.edition,result.progress.question);
        return;
      }
      this.state = result.progress;
      if (this.state.finished && !this.state.practice) this.finishedEvents.add(event.id);
      if(!this.state.question || this.state.question.paused) this.activeQuestion=null;

      if (this.state.finale) this.finale.update(this.state.finale,this.calendar.edition);
      if(!this.state.practice) { this.syncedNow = result.now; this.syncedAt = performance.now(); }
      this.message('');
      return true;
    } catch (err) {
      if (serial !== this.generation || !this.root.open) return;
      this.state = null;
      this.message(err.message || 'No se pudo confirmar el resultado.');
    } finally {
      if (serial === this.generation && this.root.open) { this.busy = false; this.detail(); }
    }
  }
  detail() {
    clearTimeout(this.questionTimer);
    const e = this.selected, s = this.state;
    $('agendaTitle').textContent = e.title;
    $('agendaDate').textContent = (e.practice ? 'Contenido de muestra · ' : '') + this.hours(e);
    $('pushSettings').hidden = true;
    $('simClock').hidden = true;
    $('agendaStanding').hidden = true;
    if ((s?.million || this.millionShow) && this.atShop() && (this.openEvent(e) || s?.finished || this.millionShow)) {
      this.millionShow ??= new MillionShow(this);
      this.millionShow.render();
      return;
    }
    this.endMillionShow();
    this.content.replaceChildren();
    this.finalScoring = this.scoringFinal(e);
    if (e.id === 'final') {
      const open=this.openEvent(e);
      this.content.append(element('p','Las cinco respuestas del test AGI valen un punto de desempate por acierto hasta el jueves a las 23:59. El viernes puedes jugar hasta las 23:59.'),
        element('p',open ? this.finale.label() : this.now()<e.opens ? 'Programado' : 'Actividad cerrada'));
      if(open && this.finale.ready())this.content.append(button('Entrar al final',()=>this.launchFinal(e)));
      else if(open)this.questionTimer=setTimeout(()=>this.detail(),1000);
      this.content.append(button('Volver a la agenda',()=>this.list()));
      return;
    } else if (e.id === 'apertura') this.content.append(element('p','Práctica de apertura · El puntaje se muestra solo en esta actividad.'));
    if(e.id==='modelos' && this.openEvent(e)) {
      this.content.append(button('Jugar Touch Point',()=>{this.ui.closeChallenge();this.ui.touchPoint.open(this.ui.game);}));
    }
    if(s?.finished) {
      const host=element('section','');
      this.content.append(host);
      const pilot=this.ui.game.modes.pilot;
      courseResult(host,{...s,practice:s.practice||e.id==='apertura'||e.practice},async()=>{
        if (!this.openEvent(e)) throw new Error('La actividad ya cerró.');
        await beginReplay('events/'+e.id,this.calendar.edition);
        if(e.id==='vision') {
          const state=(await courseRequest('events/vision',this.calendar.edition)).progress;
          this.ui.closeChallenge();
          if(this.ui.game.mode==='pilot') { pilot.setProgress(state);pilot.dismissedIndex=null; }
          else if(await pilot.toWarRoom(true)) await pilot.enter();
        } else await this.updateAttempt();
      },()=>this.leaveToPlant());
      if(!this.openEvent(e)) host.querySelector('button').disabled=true;
      return;
    }
    if (s) {
      const summary = (s.practice ? 'Práctica · ' : '')+s.score+' puntos';
      this.content.append(element('p',s.done+' de '+(s.total || e.count)+' resueltas · '+summary));
      if (e.count === 10 && e.id !== 'vision') {
        const station = s.done < 3 ? 1 : s.done < 6 ? 2 : 3;
        this.content.append(element('small','Estación '+station+' de 3'));
        const meter = document.createElement('progress');
        meter.max = e.count; meter.value = s.done;
        meter.setAttribute('aria-label','Preguntas resueltas');
        this.content.append(meter);
      }
    }
    if (e.id==='vision') {
      const game=this.ui.game;
      if (this.openEvent(e)) {
        this.content.append(element('p',game.mode==='pilot' ? 'Acércate a cualquier Super Powers con un rombo verde.' :
          'Entra al Piso Pilot por las flechas junto a War Room y acércate a los Super Powers.'));
        if (this.calendar.rehearsal && game.mode!=='pilot') this.content.append(button('Ir al piso de producción',async ()=>{
          this.ui.closeChallenge();
          if (await game.modes.pilot.toWarRoom(true)) await game.modes.pilot.enter();
        }));
      } else this.content.append(element('p',this.now()<e.opens ? 'Disponible desde '+format.format(e.opens) : 'Actividad cerrada.'));
      this.content.append(button(game.mode==='pilot' ? 'Volver al piso' : 'Volver a la agenda',()=>game.mode==='pilot' ? this.ui.closeChallenge() : this.list()));
      return;
    }
    if(s?.million && !this.atShop()) {
      this.content.append(element('p','El concurso del miércoles se juega en el Mini Oxxo, junto a los casilleros.'));
      if(this.openEvent(e)) this.content.append(button('Ir al Mini Oxxo',async()=>{
        const g=this.ui.game;
        await this.leaveToPlant();
        if(await g.loadInterior()) {
          g.interior.setFloor(GROUND_FLOOR);
          g.interior.arrive(g.player,[828,922],2); g.centerCamera();
          this.ui.openChallenge('datos');
        }
      }));
      return;
    }
    if (s?.question && !s.question.paused && this.openEvent(e)) {
      const q = s.question;
      this.picked=q.selected ?? null;
      this.activeQuestion=this.picked===null ? {event:e.id,q} : null;
      const timer = element('small','');
      this.content.append(element('h3',q.title),timer);
      const clock = () => {
        const remaining=q.deadline-(s.practice ? Date.now() : this.now());
        const seconds = Math.max(0,Math.ceil(remaining/1000));
        timer.textContent = seconds+' s restantes';

        if (!seconds) { this.updateAttempt(); return; }
        this.questionTimer = setTimeout(clock,Math.min(1000,Math.max(100,remaining+30)));
      };
      const answer=choice=>this.updateAttempt('answer',{index:q.index,choice});
      const options = element('div','');
      options.className = 'quizAnswers';
      options.dataset.guideChoices = String(q.index);
      q.options.forEach((label,choice)=>options.append(button(label,()=>answer(choice))));
      this.content.append(options);
      clock();
    } else {
      if (s?.last) this.content.append(element('p',s.last.correct ?
        '¡Correcto! +'+s.last.points+' puntos.' :
        (s.last.expired ? 'Tiempo terminado. ' : '0 puntos. ')+'Respuesta correcta: '+s.last.answer+'.'));
      if (s?.last?.explanation) this.content.append(element('p',s.last.explanation));
      if (!this.openEvent(e)) {
        this.content.append(element('p',this.now() < e.opens ? 'Abre el '+format.format(e.opens)+' (hora de la sede).' : 'Esta actividad ya cerró.'));
      } else if (s) {
        const rules = COURSE_MAX[e.id] ? 'Hasta '+COURSE_MAX[e.id].toLocaleString('es-MX')+' puntos por aciertos y rapidez en el cuestionario.' : 'Cada acierto vale 100 puntos más hasta 100 por rapidez.';
        const start = button(s.question?.paused ? 'Reanudar pregunta' : s.done ? 'Siguiente pregunta' : 'Comenzar',() => this.updateAttempt('start',{index:s.question?.index ?? s.done}));
        start.dataset.guideAction = start.textContent;
        this.content.append(element('p',(s.practice?'Repetición de práctica · ':'')+'20 segundos por pregunta. '+rules),start);
      } else if (!s) {
        this.content.append(button('Consultar mi progreso',() => this.updateAttempt()));
      }
    }
    this.content.append(button('Salir a Planta',()=>this.leaveToPlant()));
    this.content.append(button('Volver a la agenda',() => { this.message(''); this.list(); this.pushControls(); }));
  }

  atShop() {
    const g=this.ui.game;
    return g.mode==='interior' && g.interior.zoneAt(g.player.x,g.player.y)==='Mini Oxxo';
  }
  async pushControls() {
    const toggle = $('pushToggle'), info = $('pushInfo');
    toggle.hidden = true;
    if (!this.calendar.pushKey) {
      info.textContent = 'Los avisos en el juego están activos. Los avisos del dispositivo requieren un calendario y un emisor configurados.';
      return;
    }
    if (navigator.standalone === false) {
      info.textContent = 'En iPhone con iOS 16.4 o posterior, añade el juego a Inicio y ábrelo desde allí para activar avisos.';
      return;
    }
    if (!supportsPush()) {
      info.textContent = 'Los avisos del dispositivo requieren un navegador compatible y una conexión segura.';
      return;
    }
    try {
      const registration = await pushRegistration();
      let sub = await registration.pushManager.getSubscription();
      if (sub) {
        const status = await eventApi('subscription/status','POST',{endpoint:sub.endpoint});
        if (!status.enabled) { await sub.unsubscribe(); sub = null; }
      }
      const subscribed = Boolean(sub);
      info.textContent = 'Recibe un aviso en este dispositivo al abrir una actividad, incluso con el juego cerrado.';
      toggle.hidden = false; toggle.disabled = false;
      toggle.textContent = subscribed ? 'Desactivar avisos' : 'Activar avisos';
      toggle.onclick = async () => {
        toggle.disabled = true;
        try {
          if (subscribed) await disablePush(registration); else await enablePush(registration,this.calendar.pushKey);
          this.message(subscribed ? 'Avisos desactivados.' : 'Avisos activados.');
          await this.pushControls();
        } catch (err) { this.message(err.message); toggle.disabled = false; }
      };
    } catch { info.textContent = 'Los avisos del dispositivo no están disponibles en este navegador.'; }
  }
}
