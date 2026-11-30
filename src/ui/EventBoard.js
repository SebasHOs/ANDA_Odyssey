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

export class EventBoard {
  constructor(ui) {
    this.ui = ui;
    this.root = $('eventBoard');
    this.content = $('agendaContent');
    this.generation = 0;
    this.pendingLink = null;
    const params = new URLSearchParams(location.search);
    if (params.has('agenda')) this.pendingLink = { edition:params.get('agenda'),id:params.get('evento') };
    navigator.serviceWorker?.addEventListener('message', e => {
      if (e.data?.type === 'open-agenda') this.pendingLink = e.data;
    });
    this.root.addEventListener('close', () => {
      this.generation++;
      clearTimeout(this.questionTimer);
      ui.closeChallenge();
    });
    $('noticeDismiss').onclick = () => { $('eventNotice').hidden = true; };
    $('noticeView').onclick = () => ui.openChallenge(this.noticeId);
    window.addEventListener('online', () => this.refresh());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.refresh(); });
  }

  now() { return this.syncedNow + performance.now()-this.syncedAt; }
  openEvent(e) { return this.now() >= e.opens && (!e.closes || this.now() < e.closes); }
  canShow() {
    const g = this.ui.game;
    return g.started && g.input.enabled && !this.root.open && !this.ui.selOpen &&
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
      this.calendar = data;
      this.syncedNow = data.now;
      this.syncedAt = performance.now();
      const boundaries = data.events.flatMap(e => [e.opens,e.closes]).filter(t => t > data.now);
      this.refreshTimer = setTimeout(() => this.refresh(), Math.min(300000,...boundaries.map(t => t-data.now+60)));
      if (this.root.open && !this.selected) this.list();
      if (this.root.open && this.selected && !this.busy && !this.state?.question) this.detail();
    } catch (err) {
      if (this.root.open) this.message(err.message);
      this.refreshTimer = setTimeout(() => this.refresh(),15000);
    }
  }
  tick() {
    if (!this.canShow() || !this.calendar) return;
    if (this.pendingLink) {
      const link = this.pendingLink;
      this.pendingLink = null;
      this.ui.openChallenge(link.edition === this.calendar.edition ? link.id : null);
      const url = new URL(location.href);
      url.searchParams.delete('agenda'); url.searchParams.delete('evento');
      history.replaceState(null,'',url);
      return;
    }
    const active = this.calendar.events.filter(e => !e.practice && this.openEvent(e));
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
      if (seen?.edition !== this.calendar.edition || !Array.isArray(seen.ids))
        seen = { edition:this.calendar.edition,ids:[] };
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

  hours(e) { return e.practice ? 'Práctica libre' : e.id === 'final' ? 'Hasta las 23:59' : 'Hasta las 22:00'; }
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
  list() {
    this.generation++;
    this.selected = null;
    this.state = null;
    clearTimeout(this.questionTimer);
    $('agendaTitle').textContent = 'Agenda de la planta';
    $('agendaDate').textContent = this.calendar.demo ? 'Estación de práctica · contenido de muestra' :
      (this.calendar.rehearsal ? 'Reloj de ensayo · ' : 'Hora de la sede · ')+format.format(this.now());
    $('pushSettings').hidden = false;
    this.content.replaceChildren();
    for (const e of this.calendar.events) {
      const label = this.openEvent(e) ? 'Disponible' : this.now() < e.opens ? 'Programado' : 'Cerrado';
      const item = button(e.title, () => this.select(e.id));
      item.className = 'eventRow';
      item.append(element('small',label+' · '+(e.practice ? e.count+' preguntas' : format.format(e.opens)+' · '+this.hours(e))));
      this.content.append(item);
    }
  }
  async select(id) {
    clearTimeout(this.questionTimer);
    this.selected = this.calendar.events.find(e => e.id === id);
    this.state = null;
    this.message('');
    this.detail();
    await this.updateAttempt();
  }
  async updateAttempt(action,fields = {}) {
    const serial = ++this.generation, event = this.selected;
    if (!event) return;
    clearTimeout(this.questionTimer);
    this.busy = true;
    for (const b of this.content.querySelectorAll('button')) b.disabled = true;
    try {
      const path = 'events/'+event.id+(action ? '/'+action : '');
      const result = await eventApi(path,action ? 'POST' : 'GET',action ? {edition:this.calendar.edition,...fields} : undefined);
      if (serial !== this.generation || !this.root.open) return;
      this.state = result.progress;
      this.syncedNow = result.now; this.syncedAt = performance.now();
      this.message('');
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
    this.content.replaceChildren();
    if (s) {
      const summary = e.id === 'final' ? s.hits+(s.hits === 1 ? ' decisión correcta' : ' decisiones correctas') : s.score+' puntos';
      this.content.append(element('p',s.done+' de '+e.count+' resueltas · '+summary));
      if (e.count === 10) {
        const station = s.done < 3 ? 1 : s.done < 6 ? 2 : 3;
        this.content.append(element('small','Estación '+station+' de 3'));
        const meter = document.createElement('progress');
        meter.max = e.count; meter.value = s.done;
        meter.setAttribute('aria-label','Preguntas resueltas');
        this.content.append(meter);
      }
    }
    if (s?.question && this.openEvent(e)) {
      const q = s.question;
      const timer = element('small','');
      this.content.append(element('h3',q.title),timer);
      const clock = () => {
        const seconds = Math.max(0,Math.ceil((q.deadline-this.now())/1000));
        timer.textContent = seconds+' s restantes';
        if (!seconds) { this.updateAttempt(); return; }
        this.questionTimer = setTimeout(clock,Math.min(1000,Math.max(100,q.deadline-this.now()+30)));
      };
      q.options.forEach((label,choice) => this.content.append(button(label,() => this.updateAttempt('answer',{ index:q.index,choice }))));
      clock();
    } else {
      if (s?.last) this.content.append(element('p',s.last.correct ?
        (s.last.points ? '¡Correcto! +10 puntos.' : 'Decisión correcta.') :
        (s.last.expired ? 'Tiempo terminado. ' : '0 puntos. ')+'Respuesta correcta: '+s.last.answer+'.'));
      if (s?.done === e.count) {
        this.content.append(element('h3',s.perfect ? (e.id==='final' ? 'Diagnóstico perfecto' : 'Insignia · Curso perfecto') : 'Actividad completada'));
      } else if (!this.openEvent(e)) {
        this.content.append(element('p',this.now() < e.opens ? 'Abre el '+format.format(e.opens)+' (hora de la sede).' : 'Esta actividad ya cerró.'));
      } else if (s) {
        this.content.append(element('p','Dispones de hasta 60 segundos por pregunta. El cierre de la actividad tiene prioridad.'),
          button(s.done ? 'Siguiente pregunta' : 'Comenzar',() => this.updateAttempt('start',{index:s.done})));
      } else {
        this.content.append(button('Consultar mi progreso',() => this.updateAttempt()));
      }
    }
    this.content.append(button('Volver a la agenda',() => { this.message(''); this.list(); this.pushControls(); }));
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
