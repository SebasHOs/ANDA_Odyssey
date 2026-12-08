import { ladderFor, prize, prizeWon, safeSteps } from '../services/millionRules.js';
import { beginReplay } from '../services/courseSession.js';
import { CineAudio } from '../scenes/cinematic/CineAudio.js';
import { goods, MillionStage } from './stage.js';
import './show.css';

const letters='ABCD';
function el(tag,text,cls) {
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export class MillionShow {
  constructor(board){
    this.board=board;
    this.root=board.content;
    this.audio=new CineAudio();
    this.audio.muted=Boolean(board.ui.game.cine?.audio?.muted);
    this.mount();
    const state=board.state;
    this.phase=state.finished?'receipt':state.question||state.done?'play':'checkout';
  }
  mount(){
    this.board.root.classList.add('million-show');
    this.shell=el('div',null,'ms-shell');
    const canvas=el('canvas');
    canvas.setAttribute('aria-hidden','true');
    this.stage=new MillionStage(canvas,this.board.ui.game);
    this.visual=el('div',null,'ms-visual');
    this.sound=this.button('',()=>{
      this.audio.setMuted(!this.audio.muted);this.soundLabel();
    },'ms-sound');
    this.soundLabel();
    this.visual.append(canvas,this.sound);
    this.panel=el('div',null,'ms-panel');
    this.shell.append(this.visual,this.panel);
    this.root.replaceChildren(this.shell);
  }
  soundLabel(){
    this.sound.textContent=this.audio.muted?'♪ Silenciado':'♪ Sonido';
    this.sound.setAttribute('aria-label','Sonido del concurso');
    this.sound.setAttribute('aria-pressed',String(!this.audio.muted));
  }
  stop(){
    this.closed=true;this.stage.stop();this.audio.stop();clearTimeout(this.clock);
    this.board.root.classList.remove('million-show');
  }
  button(text,action,cls){
    const b=el('button',text,cls);
    b.type='button';
    if (cls === 'ms-primary') b.dataset.guideAction = text;
    b.onclick=event=>{this.audio.unlock();action(event);};
    return b;
  }
  cue(notes){
    const a=this.audio;
    if(!a.running || a.muted)return;
    for(const [offset,freq,length,wave='sine',to] of notes)
      a.tone(a.time()+.02+offset,length,freq,{type:wave,vol:.1,to});
  }
  set(phase){this.phase=phase;this.render();}
  async enter(){
    this.cue([[0,920,.14],[.14,680,.65,'triangle',95],[.52,145,.65,'sine',460]]);
    this.set('vortex');await delay(this.stage.still?150:1700);
    if(this.closed)return;
    this.cue([[0,294,.16],[.16,392,.18],[.35,523,.38]]);
    this.set('welcome');
  }
  async print(){
    this.cue([[0,494,.14],[.17,247,.18],[.5,740,.12,'triangle']]);
    this.set('barcode');await delay(this.stage.still?120:940);
    if(!this.closed)this.set('receipt');
  }
  async confirm(q,choice){
    if(this.phase==='suspense'||this.board.busy)return;
    const final=q.index===this.board.state.total-1;
    this.locked={index:q.index,choice,label:q.options[choice]};
    this.set('suspense');
    const pulses=[[0,104,.23,'triangle'],[.27,78,.17],[.58,104,.23,'triangle']];
    if(final)pulses.push([.94,82,.23],[1.32,98,.24,'triangle']);
    this.cue(pulses);
    // Enviar al confirmar. El silencio del foro nunca consume tiempo ni puntos.
    const [ok]=await Promise.all([this.board.updateAttempt('answer',{index:q.index,choice}),delay(final?2200:1250)]);
    if(this.closed)return;
    const last=this.board.state?.last;
    if(ok && last?.index===q.index){
      this.cue(last.correct?[[0,392,.14],[.14,494,.16],[.31,659,.40,'triangle']]:[[0,196,.25],[.24,130,.42,'triangle']]);
    }
    this.set('play');
  }
  render(){
    if(this.closed)return;
    clearTimeout(this.clock);
    const b=this.board,s=b.state,p=this.panel,phase=this.phase;
    p.replaceChildren();
    // El refresco del calendario puede ocurrir en mitad de una transición.
    if(!s){
      p.append(el('p','Consulta el progreso guardado para continuar.'),this.button('Consultar mi progreso',()=>b.updateAttempt()));
      return;
    }
    this.stage.total=s.total;
    const product=goods[this.stage.product].name;
    const heading=text=>p.append(el('h3',text));
    const note=text=>p.append(el('p',text));
    const action=(label,fn)=>p.append(this.button(label,fn,'ms-primary'));
    if(phase==='checkout'||phase==='scanned'){
      this.stage.set(phase);
      p.append(el('div','MINI OXXO','ms-kicker'));heading('Autocobro');
      note(phase==='checkout'?'Pasa tu producto por el lector.':product+' registrado. La caja está lista.');
      if(phase==='checkout')action('Escanear · '+product,()=>{this.cue([[0,940,.15,'triangle']]);this.set('scanned');});
      else action('Pagar',()=>this.enter());
      return;
    }
    if(phase==='vortex'||phase==='barcode'){
      this.stage.set(phase);
      heading(phase==='vortex'?'¡El autocobro te está absorbiendo!':'Imprimiendo tu ticket…');return;
    }
    if(phase==='receipt'){this.receipt(s);return;}
    if(phase==='suspense'){
      this.stage.set(phase);p.append(el('div','RESPUESTA DEFINITIVA','ms-kicker'));
      heading('El público guarda silencio…');
      p.append(el('p',letters[this.locked.choice]+' · '+this.locked.label,'ms-answer locked'));return;
    }
    if(phase==='welcome'){
      this.stage.set('studio');p.append(el('div','EL CAJERO · MAESTRO DE CEREMONIAS','ms-kicker'));
      heading('¿Te llevas el millón?');
      note('Tienes '+s.total+' preguntas, tres comodines y 20 segundos por respuesta. Puedes ganar hasta 7,000 puntos de clasificación por aciertos y rapidez.');
      action('Al primer peldaño',()=>{this.phase='play';this.start(s);});return;
    }
    if(s.question && !s.question.paused && !s.finished && b.openEvent(b.selected)){this.question(s);return;}
    if(s.retired){this.stage.set('studio');heading('Te plantas con '+prize(prizeWon(s.hits,true,s.total))+'.');action('Imprimir ticket',()=>this.print());return;}
    if(s.last){
      this.stage.set(s.last.correct?'win':'loss');this.stage.step=s.hits;
      p.append(el('div','PELDAÑO '+(s.last.index+1)+' / '+s.total,'ms-kicker'));
      heading(s.last.correct?(s.perfect?'¡El millón es tuyo!':'¡Respuesta correcta!'):(s.last.expired?'Se acabó el tiempo.':'Esta vez no acertaste.'));
      if(!s.last.correct && !s.last.expired && this.locked?.index===s.last.index)
        p.append(el('p','Tu respuesta · '+this.locked.label,'ms-answer wrong'));
      p.append(el('p','Respuesta correcta · '+s.last.answer,'ms-answer right'));
      if(s.last.explanation)note(s.last.explanation);
      if(s.finished){action('Imprimir ticket',()=>this.print());return;}
    }else{this.stage.set('studio');heading('El Millón de la IA');}
    if(!b.openEvent(b.selected)){note('La actividad está cerrada.');return;}
    const next=s.question?.index??s.done;
    action(s.question?.paused?'Reanudar pregunta':next===s.total-1?'Jugar por el millón':s.done?'Siguiente pregunta':'Comenzar',()=>this.start(s));
  }
  start(s){
    this.cue([[0,262,.13],[.14,349,.13,'triangle']]);
    return this.board.updateAttempt('start',{index:s.question?.index??s.done});
  }
  question(s){
    const b=this.board,p=this.panel,q=s.question,i=q.index,values=ladderFor(s.total);
    this.stage.set('studio');this.stage.step=s.hits;
    b.activeQuestion=q.selected==null?{event:b.selected.id,q}:null;
    const meta=el('div',null,'ms-meta'),timer=el('span',null,'ms-clock');
    const tier=s.total===7?['Fácil','Fácil','Media','Media','Difícil','Difícil','Al azar'][i]:['Fácil','Media','Difícil'][Math.floor(i/5)];
    meta.append(el('span','Pregunta '+(i+1)+' / '+s.total+' · '+tier),el('strong',prize(values[i])),timer);
    p.append(meta,el('h3',q.title));
    const choices=el('div',null,'ms-choices');
    choices.dataset.guideChoices = String(q.index);
    const hidden=s.aids.fifty?.index===i?s.aids.fifty.hidden:[];
    q.options.forEach((option,choice)=>{
      if(hidden.includes(choice))return;
      const pick=this.button('',async event=>{
        if(b.busy)return;
        this.cue([[0,277,.12,'triangle'],[.1,207,.12]]);
        const keyboard=event.detail===0;
        const ok=await b.updateAttempt('pick',{index:i,choice});
        if(ok && keyboard && !this.closed)this.panel.querySelector('.ms-primary')?.focus();
      },'ms-option');
      const votes=s.aids.aud?.index===i?' · '+s.aids.aud.votes[choice]+'%':'';
      pick.append(el('b',letters[choice]),el('span',option+votes));
      pick.setAttribute('aria-pressed',String(q.selected===choice));choices.append(pick);
    });
    p.append(choices);
    if(q.selected!=null&&!hidden.includes(q.selected)){
      const confirm=this.button('Confirmar '+letters[q.selected]+' · Respuesta definitiva',()=>this.confirm(q,q.selected),'ms-primary');
      p.append(confirm);
    }
    const tools=el('div',null,'ms-tools');
    for(const [kind,label] of [['fifty','50:50'],['call','Llamada'],['aud','Público']]){
      const aid=this.button(label,()=>{
        if(kind!=='call'){b.updateAttempt('help',{index:i,kind});return;}
        aid.disabled=true;
        const friends=el('div',null,'ms-tools');
        for(const name of ['Lupita · Calidad','Toño · Mantenimiento','Mariana · Sistemas'])
          friends.append(this.button(name,()=>b.updateAttempt('help',{index:i,kind})));
        tools.after(friends);friends.firstChild.focus();
      });
      aid.disabled=Boolean(s.aids[kind]);tools.append(aid);
    }
    p.append(tools);
    if(s.aids.call?.index===i)p.append(el('p','Pista de la llamada · '+s.aids.call.hint));
    const scale=el('details');scale.append(el('summary','Escalera de premios'));
    const list=el('ol');
    for(const [j,v] of values.entries()){
      const step=el('li',prize(v)+(safeSteps(s.total).includes(j+1)?' · seguro':''));
      if(j===i)step.setAttribute('aria-current','step');list.append(step);
    }
    scale.append(list);p.append(scale);
    if(s.hits) p.append(this.button('Retirarme con '+prize(values[s.hits-1]),()=>{
      const proceed=this.button('Confirmar retiro',()=>b.updateAttempt('retire',{index:i}));
      p.lastChild.replaceWith(proceed);proceed.focus();
    }));
    const tick=()=>{
      const left=q.deadline-(s.practice?Date.now():b.now());
      const seconds=Math.max(0,Math.ceil(left/1000));
      timer.textContent=seconds+' s';
      const beat=q.startedAt+'/'+seconds;
      if(seconds>0 && seconds%3===0 && this.lastBeat!==beat){
        this.lastBeat=beat;
        const bass=i===s.total-1?87:73;
        this.cue([[0,bass,.34],[.22,bass*1.5,.30],[.62,bass*2,.22,'triangle']]);
      }
      if(left<=0){if(!b.busy)b.updateAttempt();return;}
      this.clock=setTimeout(tick,Math.min(1000,left+20));
    };
    tick();
  }
  receipt(s){
    const b=this.board,p=this.panel;
    this.stage.set('receipt');
    const slip=el('div',null,'ms-ticket');
    slip.append(el('div','MINI OXXO · AUTOCOBRO','ms-kicker'),el('h3','Ticket del concurso'),
      el('p',s.practice?'Partida de práctica':'Primera partida'),el('strong',prize(prizeWon(s.hits,s.retired,s.total))),
      el('p',s.hits+' de '+s.total+' aciertos · '+s.score+' puntos ANDA'));
    if(s.perfect&&!s.practice)slip.append(el('p','Insignia · Misión perfecta'));
    if(s.last&&!s.last.correct&&!s.retired)slip.append(el('small',(s.last.expired?'Tiempo agotado. ':'')+'Respuesta correcta · '+s.last.answer));
    p.append(slip,this.button('Volver al Mini OXXO',()=>b.ui.closeChallenge(),'ms-primary'));
    if(b.openEvent(b.selected)){
      const retry=this.button('Repetir como práctica',async()=>{
        retry.disabled=true;
        try{
          await beginReplay('events/'+b.selected.id,b.calendar.edition);
          if(this.closed)return;
          b.endMillionShow();await b.updateAttempt();
        }catch(err){if(!this.closed){b.message(err.message);retry.disabled=false;}}
      });
      p.append(retry);
    }
  }
}
