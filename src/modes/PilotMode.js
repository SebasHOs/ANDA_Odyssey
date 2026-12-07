import map from '../assets/pilot/piso.json';
import floorUrl from '../assets/pilot/piso.webp';
import { ANIMS, GROUND, registry } from '../characters/index.js';
import { InteriorCollision } from '../scenes/interior/InteriorCollision.js';
import { GROUND_FLOOR } from '../scenes/interior/interiorMap.js';
import { drawPilotDoor, spiralCrossing } from '../graphics/pilotDoor.js';
import { courseRequest } from '../services/courseSession.js';
import { CFG } from '../config/gameConfig.js';
import { PilotRoute, visitOrder } from './pilotRoute.js';
import { PILOT_SETS, SET_SIZE, stationOf } from './pilotSets.js';
import { TuesdayQuiz } from '../ui/TuesdayQuiz.js';
import { PilotIntro } from '../ui/PilotIntro.js';
import { PILOT_EGGS, actionOf } from '../challenges/eggs/catalog.js';
import { eggSprite } from '../challenges/eggs/eggSprites.js';
import { settings } from '../services/settings.js';

// Cinco personajes desde el descanso sur hacia el noroeste; cada uno atiende las siete preguntas de su set.
const stationForQuestion = Array.from({ length: PILOT_SETS.length * SET_SIZE }, (_,i) => stationOf(i));
const practiceStations = stationForQuestion;
const directions = ['este','sureste','sur','suroeste','oeste','noroeste','norte','noreste'];
const resumeKey = 'anda.pilot.room';
const inside = ([l,t,r,b], x, y) => x>=l && x<=r && y>=t && y<=b;

export class PilotMode {
  constructor(game) {
    this.game = game;
    this.npcs = visitOrder.map(id => ({x:map.npcs[id][0], y:map.npcs[id][1], id:null}));
    this.cast(game.chars?.charId);
    this.collision = new InteriorCollision(this);
    this.route = new PilotRoute(map,this.npcs);
    this.guide = document.getElementById('pilotGuide');
    this.guide.onclick = () => this.followGuide();
    this.quiz = new TuesdayQuiz(this);
    this.intro = new PilotIntro(this);
    this.assignments=stationForQuestion;
    this.completed=new Set();
    this.readyAt = 0;
    this.done = 0;
    this.activeStation = null;
    window.addEventListener('pagehide', () => {
      if (game.mode === 'pilot' && this.edition) this.remember();
    });
  }
  /** Los cinco personajes son los distintos del que juega, en el orden del registro. */
  cast(playerId) {
    const ids=registry.map(c=>c.id).filter(id=>id!==playerId);
    this.npcs.forEach((n,i)=>{ n.id=ids[i%ids.length]; });
  }
  get nextStation() {
    if (this.pending) return this.assignments[this.pending.index];
    return this.assignments.find((_,i)=>!this.completed.has(i));
  }
  questionAt(station) {
    if (this.pending) return this.assignments[this.pending.index]===station ? this.pending.index : -1;
    return this.assignments.findIndex((s,i)=>s===station && !this.completed.has(i));
  }
  setProgress(progress) {
    this.replaying=Boolean(progress.practice);
    this.done=progress.done;
    this.completed=new Set(progress.completed);
    this.pending=progress.question || null;
  }
  apiPath(action='',index=null) {
    const params=new URLSearchParams();
    if (this.practice) params.set('practica','1');
    if (index!==null) params.set('index',String(index));
    const query=params.toString();
    return 'events/vision'+(action ? '/'+action : '')+(query ? '?'+query : '');
  }
  get targetPower() { return this.courseOpen ? this.npcs[this.nextStation] : null; }
  get zone() {
    const { x, y } = this.game.player;
    return map.zones.find(z => z.label && inside(z.rect,x,y))?.label || 'Piso Pilot';
  }
  bounds() {
    const [x0,y0,x1,y1]=map.bounds;
    return { x0,y0,x1,y1 };
  }
  sceneSize() { return { w:map.W, h:map.H+this.game.viewPadBottom() }; }
  free(x,y) {
    return this.route.free(x,y);
  }
  remember() {
    const {x,y}=this.game.player;
    try { sessionStorage.setItem(resumeKey, JSON.stringify({edition:this.edition,practice:this.practice,scale:1,x,y})); } catch { /* Navegación privada. */ }
  }
  savedPosition() {
    try {
      const saved=JSON.parse(sessionStorage.getItem(resumeKey));
      if (saved && saved.scale===undefined) { saved.x*=2; saved.y*=2; }
      return saved;
    } catch { return null; }
  }
  forget() {
    try { sessionStorage.removeItem(resumeKey); } catch { /* Navegación privada. */ }
  }
  preload() {
    if (!this.loading) {
      const image = new Image();
      this.loading = new Promise((resolve,reject) => {
        image.onload = () => { this.image=image; resolve(); };
        image.onerror = () => { this.loading=null; reject(new Error('No se pudo cargar el Piso Pilot.')); };
        image.src=floorUrl;
      });
    }
    return this.loading;
  }
  async toWarRoom(atDoor=false) {
    const g=this.game;
    if (!(await g.loadInterior())) return false;
    g.interior.setFloor(GROUND_FLOOR);
    g.setMode('interior',true);
    g.interior.arrive(g.player,atDoor ? [600,724] : [588,724],2);
    g.centerCamera();
    return true;
  }
  async enter(saved=null,practice=false) {
    const g=this.game, board=g.ui.board;
    if (this.entering || g.crossing || g.mode!=='interior') return;
    this.entering=true;
    try {
      if (!board.calendar) await board.refresh();
      if (g.mode!=='interior' || g.ui.challengeOpen || g.ui.selOpen) return;
      const event=board.calendar?.events.find(e=>e.id==='vision');
      // Abre con el curso del martes y sigue abierto después para recorrer el piso y buscar sus secretos.
      if (!event || board.now()<event.opens) {
        this.forget();
        g.ui.openChallenge('vision');
        return;
      }
      await spiralCrossing(g,async () => {
        this.practice=practice && board.calendar.rehearsal;
        this.assignments=this.practice ? practiceStations : stationForQuestion;
        const [,response]=await Promise.all([this.preload(),courseRequest(this.apiPath(),board.calendar.edition),board.refresh()]);
        if (board.now()<event.opens) throw new Error('El curso del martes todavía no abre.');
        this.setProgress(response.progress);
        this.refreshAfter=0;
        this.guided=false;
        this.destination=null;
        this.dismissedIndex=null;
        this.readyAt=0;
        this.edition=board.calendar.edition;
        const [x,y]=saved?.edition===this.edition && Boolean(saved.practice)===Boolean(this.practice) && Number.isFinite(saved.x) && Number.isFinite(saved.y) &&
          this.free(saved.x,saved.y) ? [saved.x,saved.y] : map.spawn;
        this.cast(g.chars.charId);
        g.setMode('pilot',true);
        Object.assign(g.player,{x,y,dir:4,z:0,vz:0,speed:0,actionLock:false});
        g.player.anim.play('idle',true);
        g.centerCamera();
        this.remember();
        g.ui.sceneTitle('AI WEEK · MARTES','PISO PILOT');
      });
      // Mensaje de inicio: quiénes son los cinco personajes, dónde están, las reglas y los secretos.
      if (g.mode==='pilot') this.intro.show(event);
    } catch (err) { g.ui.toast(err.message || 'No se pudo entrar al recorrido.'); }
    finally { this.entering=false; }
  }
  async exit(destination='interior') {
    const g=this.game;
    if (g.crossing || g.mode!=='pilot') return;
    await spiralCrossing(g,async () => {
      if (await this.toWarRoom()) {
        this.activeStation=null; this.forget();
        if (destination==='entrance') g.setMode('entrance',true);
        else g.ui.sceneTitle('PLANTA BAJA','WAR ROOM');
      }
    });
  }
  /** Secreto del piso al alcance (sin reclamar y ya desbloqueado), o null. */
  nearbyEgg({x,y}=this.game.player) {
    const eggs=this.game.ui.eggs;
    return PILOT_EGGS.find(e=>eggs.offers(actionOf(e.id)) && inside(e.bounds,x,y)) || null;
  }
  nearExit({x,y}=this.game.player) {
    return inside(map.exit.zone,x,y) || Math.hypot(x-map.spawn[0],y-map.spawn[1])<18;
  }
  nearbyStation() {
    if (!this.courseOpen) return -1;
    return this.npcs.findIndex((n,s)=>this.questionAt(s)!==-1 && this.route.closeTo(this.game.player,n));
  }
  openQuestion(station) {
    const g=this.game;
    const event=g.ui.board.calendar?.events.find(e=>e.id==='vision');
    if (!event || !g.ui.board.openEvent(event) || !g.ui.board.canShow()) return;
    this.guided=false;
    const index=this.questionAt(station);
    if (index===-1) return;
    this.dismissedIndex=index;
    this.activeStation=station;
    g.player.vx=g.player.vy=0;
    this.guide.hidden=true;
    g.ui.openChallenge('vision',index);
  }
  followGuide() {
    const g=this.game;
    if (g.mode!=='pilot' || !g.ui.board.canShow()) return;
    const nearby=this.nearbyStation();
    if (nearby!==-1) { this.openQuestion(nearby); return; }
    if (!this.targetPower && this.nearExit()) { this.exit(); return; }
    this.guided=!this.guided;
    this.replanAt=0;
  }
  planRoute() {
    const g=this.game, p=g.player, n=this.targetPower;
    const destination=n || map.spawn;
    if (this.destination!==destination) {
      this.destination=destination;
      this.path=null; this.guided=false;
      this.replanAt=0;
    }
    while (this.path?.length && Math.hypot(this.path[0].x-p.x,this.path[0].y-p.y)<(this.guided ? 0.01 : 9)) this.path.shift();
    const moved=this.plannedFrom && Math.hypot(p.x-this.plannedFrom.x,p.y-this.plannedFrom.y)>32;
    if (!this.replanAt || (g.time>=this.replanAt && !this.guided && moved)) {
      const goal=n || {x:map.spawn[0],y:map.spawn[1]};
      this.path=this.route.find(p,goal,n ? pos=>this.route.closeTo(pos,n) : pos=>this.nearExit(pos));
      this.plannedFrom={x:p.x,y:p.y};
      this.replanAt=g.time+0.6;
      if (!this.path && this.guided) {
        this.guided=false;
        g.ui.toast('Acércate al centro del pasillo para retomar la ruta.');
      }
    }
    return this.path?.[0];
  }
  walkTo(dt,point) {
    const p=this.game.player, dx=point.x-p.x, dy=point.y-p.y;
    const distance=Math.hypot(dx,dy);
    if (!distance) return;
    const step=Math.min(1,CFG.RUN*dt/distance);
    p.x+=dx*step; p.y+=dy*step;
    p.vx=p.vy=0; p.speed=CFG.RUN;
    p.dir=p.dirFrom(dx,dy); p.state='RUN';
    p.anim.play('run'); p.anim.update(dt,1);
  }
  updateGuide(point,nearby) {
    const p=this.game.player, n=this.targetPower;
    const target=point || n || {x:map.spawn[0],y:map.spawn[1]};
    const angle=Math.round(Math.atan2(target.y-p.y,target.x-p.x)/(Math.PI/4));
    const direction=directions[(angle+8)%8];
    const title=nearby!==-1 ? 'Super Powers '+(nearby+1) : n ? 'Guía · Super Powers '+(this.nextStation+1) : 'Salida a War Room';
    const action=nearby!==-1 ? 'Abrir pregunta' : !n && this.nearExit() ? 'Salir' :
      (this.guided ? 'Detener recorrido' : 'Seguir ruta')+' · '+direction;
    this.guide.hidden=false;
    if (this.guide.dataset.label!==title+action) {
      this.guide.dataset.label=title+action;
      this.guide.querySelector('strong').textContent=title;
      this.guide.querySelector('small').textContent=action;
      this.guide.querySelector('b').style.transform='rotate('+angle*45+'deg)';
    }
  }
  onKey(key) {
    const g=this.game;
    if (!g.input.enabled) return;
    const egg=key==='e' && this.nearbyEgg();
    if (egg) g.ui.eggs.claim(egg.id,g);
    else if (key==='e' && this.nearExit()) this.exit();
    else if (key===' ') { this.guided=false; g.player.jump(this); }
    else if (key==='1' || key==='2') g.player.startAction(key==='1'?'wave':'celebrate');
    else if (key==='r') { this.guided=false; this.replanAt=0; [g.player.x,g.player.y]=map.spawn; g.centerCamera(); }
  }
  update(dt) {
    const g=this.game,p=g.player,r=g.renderer;
    const board=g.ui.board;
    const event=board.calendar?.events.find(e=>e.id==='vision');
    this.courseOpen=Boolean(event && board.openEvent(event));
    g.ui.eggs.ready();
    if (board.canShow()) {
      if (g.input.down('a','d','s','w','ArrowLeft','ArrowRight','ArrowDown','ArrowUp') || p.actionLock || p.z) this.guided=false;
      const point=this.planRoute();
      if (this.guided && point) this.walkTo(dt,point);
      else p.update(dt,g.input,this.collision,g);
      if (this.pending && !this.pending.paused && (this.replaying ? Date.now() : board.now())>=this.pending.deadline && g.time>=this.refreshAfter) {
        this.refreshExpired();
      }
      const nearby=this.nearbyStation();
      if (this.dismissedIndex!==null && !this.route.closeTo(p,this.npcs[this.assignments[this.dismissedIndex]],68)) this.dismissedIndex=null;
      this.updateGuide(point,nearby);
      if (nearby!==-1 && this.questionAt(nearby)!==this.dismissedIndex && g.time>=this.readyAt && !this.refreshing) this.openQuestion(nearby);
      if (!this.targetPower && this.nearExit()) this.guided=false;
      const egg=this.nearbyEgg();
      if (!g.ui.challengeOpen) g.ui.hint(egg ? '<kbd>E</kbd> · '+egg.prompt : this.nearExit() ? '<kbd>E</kbd> · Salir a War Room' : '');
    } else {
      this.guide.hidden=true; this.guided=false;
    }
    const size=this.sceneSize();
    g.camera.update(dt,p,r.vw,r.vh,size.w,size.h);
    g.fitCamera(size);
    this.draw();
    g.ui.updateHUD();
  }
  async refreshExpired() {
    if (this.refreshing) return;
    this.refreshing=true;
    const pending=this.pending;
    try {
      const res=await courseRequest(this.apiPath(),this.edition);
      if (this.game.mode==='pilot' && this.pending===pending && !this.game.ui.challengeOpen) this.setProgress(res.progress);
    } catch { /* El intento conserva su plazo en el servidor. */ }
    finally { this.refreshing=false; this.refreshAfter=this.game.time+1; }
  }
  draw() {
    const g=this.game,r=g.renderer,ctx=r.ctx,{ox,oy}=g.camera;
    ctx.fillStyle='#101d30'; ctx.fillRect(0,0,r.vw,r.vh);
    const sx=Math.max(0,ox), sy=Math.max(0,oy);
    const width=Math.min(map.W,ox+r.vw)-sx, height=Math.min(map.H,oy+r.vh)-sy;
    const tx=this.image.naturalWidth/map.W, ty=this.image.naturalHeight/map.H;
    if (width>0 && height>0) ctx.drawImage(this.image,sx*tx,sy*ty,width*tx,height*ty,sx-ox,sy-oy,width,height);
    drawPilotDoor(ctx,map.spawn[0]-ox,map.spawn[1]-oy,-1);
    const visible=this.npcs.filter(n=>n.x>ox-55 && n.x<ox+r.vw+55 && n.y>oy-10 && n.y<oy+r.vh+155);
    // Los secretos se ven hasta que su dueño los recoge, como en la planta.
    const eggs=PILOT_EGGS.filter(e=>g.ui.eggs.shown(e.id) && e.at[0]>ox-40 && e.at[0]<ox+r.vw+40 && e.at[1]>oy && e.at[1]<oy+r.vh+60)
      .map(e=>({egg:e,y:e.at[1]}));
    const actors=[...visible,...eggs,g.player].sort((a,b)=>a.y-b.y);
    for (const actor of actors) {
      if (actor===g.player) { g.drawPlayerSprite(ctx,ox,oy); continue; }
      if (actor.egg) { this.drawEgg(ctx,actor.egg,ox,oy); continue; }
      const x=Math.round(actor.x-ox), y=Math.round(actor.y-oy);
      const active=this.courseOpen && this.questionAt(this.npcs.indexOf(actor))!==-1;
      const frame=Math.floor(g.time*ANIMS.idle.fps)%ANIMS.idle.frames;
      r.shadow(ctx,x,y,12,0.28);
      ctx.drawImage(g.chars.getFor(actor.id,0,'idle',frame),x-48,y-GROUND);
      if (active) {
        ctx.save(); ctx.translate(x,y-133);
        ctx.fillStyle='#69f4ba'; ctx.strokeStyle='#103e37'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(0,-13); ctx.lineTo(9,0); ctx.lineTo(0,14); ctx.lineTo(-9,0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle='#e6fff4'; ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(0,2); ctx.lineTo(-6,0); ctx.fill();
        ctx.restore();
      }
    }
  }
  drawEgg(ctx,egg,ox,oy) {
    const [ex,ey,w,h]=egg.at, x=Math.round(ex-w/2-ox), y=Math.round(ey-h-oy);
    const smooth=ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(eggSprite(egg.id),x,y,w,h);
    ctx.imageSmoothingEnabled=smooth;
    // Destello breve cada pocos segundos, como los secretos de la planta.
    const beat=(this.game.time+(ex%7)*0.43)%3;
    if (beat>0.6 || settings.reduceMotion) return;
    const k=Math.sin(beat/0.6*Math.PI), cx=x+w*0.74, cy=y+h*0.22, arm=3+k*6;
    ctx.save();
    ctx.globalAlpha=0.95*k; ctx.fillStyle='#FFF6D8';
    ctx.fillRect(cx-1,cy-arm,2,arm*2); ctx.fillRect(cx-arm,cy-1,arm*2,2);
    ctx.globalAlpha=0.5*k; ctx.fillStyle='#F7C13B'; ctx.fillRect(cx-2,cy-2,4,4);
    ctx.restore();
  }
}
