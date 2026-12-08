import { ANIMS, GROUND, registry } from '../characters/index.js';
import { ASSETS } from '../config/assets.js';
import { InteriorCollision } from '../scenes/interior/InteriorCollision.js';
import { InteriorArt } from '../scenes/interior/interiorArt.js';
import { GROUND_FLOOR, SCALE } from '../scenes/interior/interiorMap.js';
import { PILOT_FLOOR, PILOT_MAP as map, pilotRect } from '../scenes/pilot/pilotFloor.js';
import { drawPilotDoor, spiralCrossing } from '../graphics/pilotDoor.js';
import { courseRequest } from '../services/courseSession.js';
import { CFG } from '../config/gameConfig.js';
import { PilotRoute, visitOrder } from './pilotRoute.js';
import { PilotMusic } from './pilotMusic.js';
import { PILOT_SETS, SET_SIZE, stationOf } from './pilotSets.js';
import { TuesdayQuiz } from '../ui/TuesdayQuiz.js';
import { PilotIntro } from '../ui/PilotIntro.js';
import { PILOT_EGGS, actionOf } from '../challenges/eggs/catalog.js';
import { makeCanvas } from '../graphics/canvas.js';
import { settings } from '../services/settings.js';

// Cinco personajes desde el descanso sur hacia el noroeste; cada uno atiende las siete preguntas de su set.
const stationForQuestion = Array.from({ length: PILOT_SETS.length * SET_SIZE }, (_,i) => stationOf(i));
const practiceStations = stationForQuestion;
const directions = ['este','sureste','sur','suroeste','oeste','noroeste','norte','noreste'];
const resumeKey = 'anda.pilot.room';
const trailKey = 'anda.pilot.trail';
/** Segundos buscando al siguiente personaje antes de que aparezca el rastro de energía. */
const TRAIL_AFTER = 60;
const inside = ([l,t,r,b], x, y) => x>=l && x<=r && y>=t && y<=b;
// Zona de acción de cada secreto, del plano de la planta baja a píxeles de este escenario.
const eggBounds = new Map(PILOT_EGGS.map(e => [e.id, pilotRect(e.bounds)]));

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
    // Apagón: 1 = piso en penumbra, 0 = luz normal. Vuelve la luz al responder todas las preguntas.
    this.gloom = 1;
    this.lightReturned = false;
    this.music = new PilotMusic();
    // Rastro de energía hacia el siguiente personaje (ver update).
    this.searching = 0;
    this.trail = null;
    this.trailFor = null;
    this.trailAt = 0;
    const card = document.getElementById('pilotTrail');
    card.querySelector('button').onclick = () => { card.hidden = true; };
    window.addEventListener('pagehide', () => {
      if (game.mode === 'pilot' && this.edition) this.remember();
    });
  }
  /** Los cinco personajes son los distintos del que juega, en el orden del registro. */
  cast(playerId) {
    const ids=registry.map(c=>c.id).filter(id=>id!==playerId);
    this.npcs.forEach((n,i)=>{ n.id=ids[i%ids.length]; });
  }
  /** Ya respondió todas, bien o mal (las vencidas también cuentan como respondidas). */
  get allAnswered() { return this.assignments.length>0 && this.done>=this.assignments.length; }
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
    if (progress.finished && !this.replaying && !this.practice) this.game.ui.board.finishedEvents.add('vision');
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
  get exitPoint() { return { x:map.spawn[0], y:map.spawn[1] }; }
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
    try { sessionStorage.setItem(resumeKey, JSON.stringify({edition:this.edition,practice:this.practice,floor:'planta',x,y})); } catch { /* Navegación privada. */ }
  }
  savedPosition() {
    try {
      const saved=JSON.parse(sessionStorage.getItem(resumeKey));
      // Las posiciones del piso prerenderizado ya no sirven: ese escenario tenía otras medidas.
      return saved?.floor==='planta' ? saved : null;
    } catch { return null; }
  }
  forget() {
    try { sessionStorage.removeItem(resumeKey); } catch { /* Navegación privada. */ }
  }
  /* El piso se dibuja con el atlas de muebles de la planta baja; si la planta ya lo cargó, se reutiliza. */
  preload() {
    if (!this.loading) {
      const ready = this.game.interior?.art?.atlas;
      this.loading = ready ? Promise.resolve(ready) : new Promise((resolve,reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => { this.loading=null; reject(new Error('No se pudo cargar el Piso Pilot.')); };
        image.src=ASSETS.interiorAtlas;
      });
      this.loading = this.loading.then(atlas => { this.art ??= new InteriorArt(atlas, PILOT_FLOOR); });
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
        this.gloom=this.allAnswered ? 0 : 1;
        this.lightReturned=this.allAnswered;
        this.refreshAfter=0;
        this.guided=false;
        this.destination=null;
        this.dismissedIndex=null;
        this.searching=0;
        this.trail=null;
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
        g.ui.sceneTitle('AI WEEK · MARTES',this.allAnswered ? 'PISO PILOT' : 'PISO PILOT · APAGÓN');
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
        this.music.stop();
        document.getElementById('pilotTrail').hidden=true;
        if (destination==='entrance') g.setMode('entrance',true);
        else g.ui.sceneTitle('PLANTA BAJA','WAR ROOM');
      }
    });
  }
  /** Secreto del piso al alcance (sin reclamar y ya desbloqueado), o null. */
  nearbyEgg({x,y}=this.game.player) {
    const eggs=this.game.ui.eggs;
    return PILOT_EGGS.find(e=>eggs.offers(actionOf(e.id)) && inside(eggBounds.get(e.id),x,y)) || null;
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
    this.searching=0;               // lo encontró: el rastro se apaga y el minuto vuelve a empezar
    this.trail=null;
    document.getElementById('pilotTrail').hidden=true;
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
      this.updateTrail(dt,nearby);
      const egg=this.nearbyEgg();
      if (!g.ui.challengeOpen) g.ui.hint(egg ? '<kbd>E</kbd> · '+egg.prompt : this.nearExit() ? '<kbd>E</kbd> · Salir a War Room' : '');
    } else {
      this.guide.hidden=true; this.guided=false;
    }
    // La energía vuelve cuando ya no queda ninguna pregunta, en cuanto se cierra el último panel.
    if (this.allAnswered && this.gloom>0 && !g.ui.challengeOpen) {
      if (!this.lightReturned) {
        this.lightReturned=true;
        g.ui.toast('¡Se restableció la energía de la planta!');
      }
      this.gloom=Math.max(0,this.gloom-dt/2.4);
    }
    // Música tétrica durante el apagón y normal con la energía de vuelta.
    this.music.ping(this.lightReturned ? 'light' : 'dark');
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
  /* El piso, los muebles y los secretos los pinta InteriorArt, como en la planta baja. Muebles,
     personajes y jugador se ordenan por la línea del suelo para que cada uno tape al de atrás. */
  draw() {
    const g=this.game,r=g.renderer,ctx=r.ctx,{ox,oy}=g.camera,art=this.art;
    const view=[ox/SCALE,oy/SCALE,(ox+r.vw)/SCALE,(oy+r.vh)/SCALE];
    ctx.fillStyle='#0c1728'; ctx.fillRect(0,0,r.vw,r.vh);
    ctx.save(); ctx.translate(-ox,-oy); ctx.scale(SCALE,SCALE);
    art.floors(ctx,view);
    ctx.restore();
    drawPilotDoor(ctx,map.spawn[0]-ox,map.spawn[1]-oy,-1);
    const hero=[g.player.x/SCALE,g.player.y/SCALE];
    const visible=this.npcs.filter(n=>n.x>ox-55 && n.x<ox+r.vw+55 && n.y>oy-10 && n.y<oy+r.vh+155);
    const actors=[...art.props.map(f=>({y:f.y*SCALE,f})),...visible,g.player].sort((a,b)=>a.y-b.y);
    let plan=false;   // la transformación del plano se mantiene mientras se pintan muebles seguidos
    const beacons=[];
    for (const actor of actors) {
      if (actor.f) {
        if (!plan) { ctx.save(); ctx.translate(-ox,-oy); ctx.scale(SCALE,SCALE); plan=true; }
        art.furniture(ctx,actor.f,view,g.time,hero,g);
        continue;
      }
      if (plan) { ctx.restore(); plan=false; }
      if (actor===g.player) { g.drawPlayerSprite(ctx,ox,oy); continue; }
      const x=Math.round(actor.x-ox), y=Math.round(actor.y-oy);
      const active=this.courseOpen && this.questionAt(this.npcs.indexOf(actor))!==-1;
      const frame=Math.floor(g.time*ANIMS.idle.fps)%ANIMS.idle.frames;
      r.shadow(ctx,x,y,12,0.28);
      ctx.drawImage(g.chars.getFor(actor.id,0,'idle',frame),x-48,y-GROUND);
      if (active) beacons.push([x,y]);
    }
    if (plan) ctx.restore();
    if (this.gloom>0) this.drawGloom(ctx,ox,oy,visible);
    if (this.trail) this.drawTrail(ctx,ox,oy);
    // Los rombos van encima de la penumbra: son la guía para encontrar a los personajes.
    for (const [x,y] of beacons) {
      ctx.save(); ctx.translate(x,y-133);
      ctx.fillStyle='#69f4ba'; ctx.strokeStyle='#103e37'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(0,-13); ctx.lineTo(9,0); ctx.lineTo(0,14); ctx.lineTo(-9,0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle='#e6fff4'; ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(0,2); ctx.lineTo(-6,0); ctx.fill();
      ctx.restore();
    }
  }
  /* Rastro de energía: si pasa un minuto de juego sin dar con el siguiente personaje, una línea
     difuminada marca el camino hasta él; la primera vez aparece una tarjeta que lo explica. */
  updateTrail(dt,nearby) {
    const g=this.game,p=g.player,target=this.targetPower;
    if (target!==this.trailFor) { this.trailFor=target; this.searching=0; this.trail=null; }
    if (!target || nearby!==-1) { this.trail=null; return; }
    this.searching+=dt;
    if (this.searching<TRAIL_AFTER) return;
    if (g.time>=this.trailAt) {
      this.trailAt=g.time+0.4;
      const path=this.route.find(p,target,q=>this.route.closeTo(q,target));
      this.trail=path ? [...path,{x:target.x,y:target.y}] : null;
    }
    if (this.trailSeen) return;
    // La tarjeta sale la primera vez en esta sesión del navegador.
    this.trailSeen=true;
    let shown=false;
    try { shown=sessionStorage.getItem(trailKey)==='1'; sessionStorage.setItem(trailKey,'1'); } catch { /* Navegación privada. */ }
    if (shown) return;
    const card=document.getElementById('pilotTrail');
    card.hidden=false;
    setTimeout(() => { card.hidden=true; },20000);   // se va sola si nadie la cierra
  }
  drawTrail(ctx,ox,oy) {
    const g=this.game,p=g.player;
    const points=[{x:p.x,y:p.y},...this.trail].map(q=>[q.x-ox,q.y-oy]);
    if (points.length<2) return;
    const still=settings.reduceMotion;
    ctx.save();
    ctx.globalAlpha=Math.min(1,(this.searching-TRAIL_AFTER)/1.2);
    ctx.lineJoin='round'; ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    // Curvas por los puntos medios: el camino de la cuadrícula se ve como un trazo continuo.
    for (let i=1;i<points.length-1;i++) {
      const [x,y]=points[i], [nx,ny]=points[i+1];
      ctx.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
    }
    ctx.lineTo(...points[points.length-1]);
    ctx.shadowColor='rgba(105,244,186,.85)';
    ctx.shadowBlur=16;
    ctx.strokeStyle='rgba(105,244,186,.22)';
    ctx.lineWidth=16;
    ctx.stroke();
    ctx.shadowBlur=6;
    ctx.strokeStyle='rgba(200,255,230,.7)';
    ctx.lineWidth=3;
    ctx.setLineDash([10,14]);
    ctx.lineDashOffset=still ? 0 : -g.time*32;
    ctx.stroke();
    ctx.restore();
  }
  /* Apagón del Piso Pilot: color frío y apagado, oscuridad con la linterna del jugador, un halo
     tenue en cada personaje, lámparas que parpadean e intentan volver y una luz de emergencia
     roja en los bordes. Con «reducir movimiento» queda la penumbra sin parpadeos. */
  drawGloom(ctx,ox,oy,npcs) {
    const g=this.game,r=g.renderer,vw=r.vw,vh=r.vh,k=this.gloom,t=g.time,still=settings.reduceMotion;
    ctx.save();
    ctx.globalCompositeOperation='saturation';
    ctx.fillStyle='rgba(128,128,128,'+(0.7*k)+')';
    ctx.fillRect(0,0,vw,vh);
    ctx.globalCompositeOperation='multiply';
    ctx.fillStyle='rgba(86,112,138,'+(0.85*k)+')';
    ctx.fillRect(0,0,vw,vh);
    ctx.restore();
    const shade=this.shade ??= makeCanvas(vw,vh);
    if (shade.c.width!==vw || shade.c.height!==vh) { shade.c.width=vw; shade.c.height=vh; }
    const x=shade.x;
    // Cada once segundos las lámparas intentan volver: dos destellos cortos.
    const beat=t%11, surge=still ? 0 : beat<0.08 || (beat>0.19 && beat<0.26) ? 0.55 : 0;
    const flicker=still ? 1 : 1+0.05*Math.sin(t*12.7)+0.03*Math.sin(t*31.1);
    x.globalCompositeOperation='source-over';
    x.clearRect(0,0,vw,vh);
    x.fillStyle='rgba(2,4,10,'+(0.88*k*(1-surge))+')';
    x.fillRect(0,0,vw,vh);
    x.globalCompositeOperation='destination-out';
    const light=(cx,cy,radius,strength) => {
      const glow=x.createRadialGradient(cx,cy,0,cx,cy,radius);
      glow.addColorStop(0,'rgba(0,0,0,'+strength+')');
      glow.addColorStop(0.55,'rgba(0,0,0,'+(strength*0.7)+')');
      glow.addColorStop(1,'rgba(0,0,0,0)');
      x.fillStyle=glow;
      x.fillRect(cx-radius,cy-radius,radius*2,radius*2);
    };
    const p=g.player;
    light(p.x-ox,p.y-oy-40,165*flicker,1);
    for (const n of npcs) light(n.x-ox,n.y-oy-50,70,0.55);
    x.globalCompositeOperation='source-over';
    ctx.drawImage(shade.c,0,0);
    if (still) return;
    const pulse=(0.5+0.5*Math.sin(t*1.6))*0.18*k;
    const edge=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*0.35,vw/2,vh/2,Math.max(vw,vh)*0.72);
    edge.addColorStop(0,'rgba(120,10,20,0)');
    edge.addColorStop(1,'rgba(160,16,30,'+pulse+')');
    ctx.fillStyle=edge;
    ctx.fillRect(0,0,vw,vh);
  }
}
