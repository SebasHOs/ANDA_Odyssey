import { GROUND_FLOOR } from '../scenes/interior/interiorMap.js';
import { eventApi } from '../services/eventApi.js';

export class FlowFactoryGate {
  constructor(ui) { this.ui=ui; }
  async open(game) {
    if(this.opening || game.levelOpen) return;
    const board=this.ui.board,event=board.calendar?.events.find(e=>e.id==='modelos');
    if(!event || !board.openEvent(event)) { this.ui.toast('Flow Factory abre el jueves durante el curso y cierra a las 22:00.');return; }
    this.opening=true;
    try {
      const edition=board.calendar.edition;
      const [{createFlowFactory},{official}]=await Promise.all([import('./flowFactoryLevel.js'),eventApi('flow/start','POST',{edition})]);
      const host=document.createElement('div');host.className='flowLevel';document.body.append(host);
      this.host=host;game.levelOpen=true;game.input.enabled=false;this.ui.hint('');
      const practice=official!==null;
      let saving;
      const save=result=>{
        if(!saving) saving=eventApi('flow/finish','POST',{edition,challenges:result.challenges}).catch(err=>{saving=null;throw err;});
        return saving;
      };
      const end=async result=>{
        const panel=document.createElement('section');panel.className='flowResult';host.replaceChildren(panel);
        const line=document.createElement('p');panel.append(line);
        const send=async()=>{
          try{
            const score=practice ? official : (await save(result)).official;
            line.textContent=(practice?'Práctica':'Primera partida')+' · '+result.score+'/100 puntos · '+result.challenges.reduce((n,c)=>n+c.hits,0)+'/29 aciertos. Clasificación: '+score+' puntos.';
            retry.hidden=true;
          }catch(err){line.textContent=err.message;retry.hidden=false;}
        };
        const retry=document.createElement('button');retry.textContent='Reintentar guardado';retry.hidden=true;retry.onclick=send;
        const replay=document.createElement('button');replay.textContent='Repetir como práctica';
        replay.onclick=async()=>{ if(!practice) {try{await save(result);}catch{await send();return;}} this.close(game);await this.open(game); };
        const exit=document.createElement('button');exit.textContent='Salir a Planta';exit.onclick=()=>this.close(game,true);
        panel.append(retry,replay,exit);await send();
      };
      this.level=createFlowFactory(host,{player:{name:game.playerName,characterId:game.chars.charId},touch:game.touch,
        onProgress:p=>{if(p.state==='results' && !practice) save(this.level.getResult()).catch(()=>{});},
        onComplete:end,onExit:()=>this.close(game,true)});
      this.timer=setTimeout(()=>{this.close(game,true);this.ui.toast('Flow Factory cerró a las 22:00.');},Math.max(0,event.closes-board.now()));
      if(practice) {
        const heading=host.querySelector('.ff-title h1, .ff-title h2');
        if(heading) heading.append(' · Práctica');
      }
    } catch(err){this.close(game);this.ui.toast(err.message || 'No se pudo abrir Flow Factory.');}
    finally{this.opening=false;}
  }
  close(game,toPlant=false) {
    clearTimeout(this.timer);
    if(!this.host)return;
    this.level?.destroy();this.level=null;this.host.remove();this.host=null;
    game.levelOpen=false;game.input.keys={};game.input.virtual={};game.input.enabled=true;game.resumeFromFinal();
    if(toPlant && (game.mode!=='interior' || game.interior.map!==GROUND_FLOOR)) game.modes.pilot.toWarRoom();
  }
}
