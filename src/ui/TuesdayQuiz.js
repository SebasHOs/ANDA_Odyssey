import { beginReplay, courseRequest, pauseQuestion } from '../services/courseSession.js';
import { courseResult } from './courseResult.js';
import { PILOT_SETS, SET_SIZE, stationOf } from '../modes/pilotSets.js';

function node(tag,text) {
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}

function quizOptions(labels,onAnswer) {
  const group=node('div','');
  group.className='quizAnswers';
  group.dataset.guideChoices = '';
  labels.forEach((label,i)=>{
    const button=node('button','');
    button.type='button';
    const key=node('kbd',String(i+1));
    key.setAttribute('aria-hidden','true');
    button.append(key,node('span',label));
    button.onclick=()=>onAnswer(i);
    group.append(button);
  });
  return group;
}

function quizShortcuts(dialog) {
  dialog.addEventListener('keydown',ev=>{
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !/^[1-4]$/.test(ev.key)) return;
    const option=dialog.querySelectorAll('.quizAnswers button')[Number(ev.key)-1];
    if (option && !option.disabled) { ev.preventDefault(); option.click(); }
  });
}

// Conversación sobre la planta. El servidor conserva la pregunta y su plazo al cerrar el diálogo.
export class TuesdayQuiz {
  constructor(pilot) {
    this.pilot=pilot;
    this.dialog=document.getElementById('powerQuestion');
    this.body=this.dialog.querySelector('section');
    this.dialog.querySelector('button').onclick=()=>this.dialog.close();
    this.serial=0;
    quizShortcuts(this.dialog);
    window.addEventListener('pagehide',()=>this.leave());
    this.dialog.addEventListener('close',()=>{
      if(this.dialog.open) return;
      this.leave();
      clearTimeout(this.timer);
      this.serial++;
      pilot.game.ui.closeChallenge();
      // Respiro antes de que el mismo personaje abra su siguiente pregunta: da tiempo a alejarse.
      pilot.readyAt=Math.max(pilot.readyAt,pilot.game.time+1.5);
    });
  }
  leave() {
    const q=this.active;
    this.active=null;
    if(q) pauseQuestion(this.pilot.apiPath(),this.pilot.edition,q)?.then(res=>{
      if(!this.dialog.open) this.pilot.setProgress(res.progress);
    }).catch(()=>this.pilot.game.ui.toast('Sin confirmación de pausa. Reabre la pregunta para consultar el reloj.'));
  }
  async open(index,station) {
    this.index=index;
    this.dialog.querySelector('h2').textContent='Super Powers '+(station+1)+' · '+PILOT_SETS[station].title;
    this.body.replaceChildren(node('p','Abriendo pregunta…'));
    this.dialog.showModal();
    await this.request('start');
  }
  async request(action,choice) {
    const seq=++this.serial, p=this.pilot, index=this.index;
    clearTimeout(this.timer);
    for (const b of this.body.querySelectorAll('button')) b.disabled=true;
    try {
      const fields={edition:p.edition,index};
      if (action==='answer') { fields.choice=choice; this.active=null; }
      const res=await courseRequest(p.apiPath(action,index),p.edition,action ? fields : undefined);
      if (seq!==this.serial || !this.dialog.open) {
        if (!this.dialog.open && action==='start') pauseQuestion(p.apiPath(),p.edition,res.progress.question);
        return;
      }
      const s=res.progress;
      this.active=s.question?.index===index ? s.question : null;
      p.setProgress(s);
      if(s.finished) {
        courseResult(this.body,{...s,practice:s.practice || p.practice},async()=>{
          await beginReplay(p.apiPath(),p.edition);
          p.setProgress((await courseRequest(p.apiPath(),p.edition)).progress);
          p.dismissedIndex=null; p.readyAt=p.game.time+1;
          this.dialog.close();
        },()=>{this.dialog.close();p.exit();});
        return;
      }
      const q=s.question;
      if (q?.index===index) {
        const title=node('h3',q.title);
        title.tabIndex=-1;
        const clock=node('small',''), bar=document.createElement('progress');
        bar.max=20;bar.className='quizTime';bar.setAttribute('aria-label','Tiempo restante');
        const count=(p.practice || s.practice ? 'Práctica · ' : '')+'Pregunta '+(index%SET_SIZE+1)+' de '+SET_SIZE+
          ' de este personaje · '+(s.done+1)+' de '+p.assignments.length+' del curso';
        this.body.replaceChildren(node('p',count),title,clock,bar,quizOptions(q.options,i=>this.request('answer',i)));
        const exit=node('button','Salir a Planta');
        exit.onclick=()=>{this.leave();this.dialog.close();p.exit();};
        this.body.append(exit);
        title.focus({preventScroll:true});
        const deadline=performance.now()+q.deadline-res.now;
        const tick=()=>{
          const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));
          clock.textContent=left+' s restantes';bar.value=left;
          if (!left) this.request('');
          else this.timer=setTimeout(tick,Math.min(1000,Math.max(1,deadline-performance.now())));
        };
        tick();
        return;
      }
      const last=s.last;
      if (last?.index===index && last.correct) {
        p.readyAt=p.game.time+1.5;
        this.dialog.close();
        p.game.ui.toast(('¡Correcto! +'+last.points+' puntos'+(p.practice || s.practice ? ' de práctica' : ''))+
          (s.perfect && !p.practice ? ' · Insignia de misión perfecta' : ''));
        return;
      }
      const exit=node('button','Salir a Planta');
      exit.onclick=()=>{this.dialog.close();p.exit();};
      const back=node('button','Volver al piso');
      back.onclick=()=>this.dialog.close();
      if (last?.index===index) {
        this.body.replaceChildren(node('h3',last.expired ? 'Tiempo terminado' : 'Respuesta incorrecta'),
          node('p','Respuesta correcta: '+last.answer),node('p',last.explanation || ''),back,exit);
      } else {
        this.body.replaceChildren(node('p',q ? 'Hay una pregunta en curso en Super Powers '+(stationOf(q.index)+1)+'.' : 'Esta pregunta ya está resuelta.'),back,exit);
      }
    } catch (err) {
      if (seq!==this.serial || !this.dialog.open) return;
      const retry=node('button','Volver a intentar');
      retry.onclick=()=>this.request(action,choice);
      this.body.replaceChildren(node('p',err.message || 'No se pudo consultar la pregunta.'),retry);
    }
  }
}

