import { eventApi } from '../services/eventApi.js';
import { finalQuestions } from './questions.js';
import { btn, dial, el, image, panel } from './view.js';

export function exam({stage,state,save,go,later,audio,edition,practice,current}) {
  const bg=el('div','od-observers'),card=el('section','od-test-card');
  const line=el('small','od-test-id'), title=el('h1',''), options=el('div','od-options'), time=el('small','od-clocktime');
  card.append(line,title,options,time);stage.append(bg,card);
  if(!Number.isInteger(state.clock))save({clock:Math.floor(Math.random()*144)*5});
  if(!Number.isInteger(state.redEyes)){
    const mask=Math.floor(Math.random()*32768) | (1<<Math.floor(Math.random()*5));
    save({redEyes:mask});
  }
  const sample=practice?finalQuestions(state.clock):null;
  let timer, breathTimer, busy=false, question, hits=0, answered=0, endingStarted=false;
  function breathing() {
    if(!current() || endingStarted)return;
    const fear=Math.min(1,(answered+1)/6+Math.min(state.mistakes||0,4)*.05);
    audio.breath(fear);audio.pulse(7+fear*2);
    breathTimer=setTimeout(breathing,2100-fear*850);
  }
  function observers(n) {
    bg.replaceChildren();
    const total=Math.min(15,2+Math.min(state.mistakes||0,4)+answered+n);
    stage.style.setProperty('--exam-breath',(2.9-answered*.22)+'s');
    for(let i=0;i<total;i++) {
      const hostile=Boolean(state.redEyes & (1<<i));
      const robot=image(hostile?'androide-alerta.png':'androide.png','od-observer');
      robot.style.setProperty('--x',((i%2 ? 96 : 4)+(i%2?-1:1)*Math.floor(i/2)*5)+'%');
      robot.style.setProperty('--h',(40+Math.floor(i/2)*7)+'%');
      if(hostile)robot.classList.add('od-hostile');
      bg.append(robot);
    }
  }
  function ending() {
    if(endingStarted)return;
    endingStarted=true;clearTimeout(timer);clearTimeout(breathTimer);answered=5;observers(hits);card.hidden=true;
    const stamp=el('h1','od-stamp','SUJETO ORGÁNICO DETECTADO');
    const display=panel('od-verdict-screen',el('small','','SUPERVISOR / ESCÁNER'),stamp);
    stage.append(panel('od-verdict',image('androide.png','','Supervisor'),display));audio.tone(112,0.45,0.06,'sawtooth',0,52);
    later(()=>{display.firstElementChild.textContent='SUPERVISOR / TRANSMISIÓN';stamp.textContent='Tenemos un ser orgánico.';},1100);
    later(()=>{stage.append(el('div','od-door od-west'),el('div','od-door od-east'));},2250);
    later(()=>stage.append(panel('od-protest',el('small','','TÚ'),el('p','','¡Los detectores de IA nunca sirvieron! ¡Creo ser igual que ustedes!'))),3000);
    later(()=>stage.classList.add('od-fade'),6200);
    later(()=>go('DESPERTAR'),7000);
  }
  function offline(e) {
    if(!current())return;
    busy=false; clearTimeout(timer);line.textContent='CONEXIÓN INTERRUMPIDA';
    title.textContent=e.message;options.replaceChildren(btn('Volver a consultar',load));time.textContent='';
  }
  function show(q,now) {
    busy=false;question=q;answered=q.index;card.hidden=false;stage.classList.remove('od-fail');
    observers(hits);line.textContent='PREGUNTA '+(q.index+1)+'/5';
    title.textContent=q.title; options.replaceChildren();
    if(q.index===3)options.append(dial(q.clockMinutes));
    for(const [i,label] of q.options.entries())options.append(btn(label,()=>answer(i)));
    const deadline=performance.now()+q.deadline-now;
    function clock(){
      const left=Math.ceil((deadline-performance.now())/1000);
      time.textContent=Math.max(0,left)+' s';
      if(left<=0){if(practice)answer(-1);else load();}else timer=setTimeout(clock,Math.min(1000,Math.max(40,deadline-performance.now()+10)));
    }
    clock();
  }
  function feedback(correct) {
    busy=true;options.querySelectorAll('button').forEach(b=>b.disabled=true);
    answered=question.index+1;stage.classList.toggle('od-fail',!correct);observers(hits);
    time.textContent=correct?'Patrón lógico confirmado.':'Respuesta orgánica.';
    audio.tone(correct?470:116,0.22,0.04,'triangle');later(load,1050);
  }
  async function load() {
    clearTimeout(timer);busy=true;
    try {
      if(practice) {
        const answers=state.answers||[]; hits=answers.filter(Boolean).length;
        if(answers.length===5){ending();return;}
        const index=answers.length, [text,choices]=sample[index];
        if(state.timedIndex!==index)save({timedIndex:index,deadline:Date.now()+60000});
        show({index,title:text,options:choices,clockMinutes:state.clock,deadline:state.deadline},Date.now());
      } else {
        let res=await eventApi('events/final');if(!current())return;
        let p=res.progress;hits=p.hits;
        if(p.done===5){ending();return;}
        if(!p.question) {res=await eventApi('events/final/start','POST',{edition,index:p.done});if(!current())return;p=res.progress;}
        if(p.question)show(p.question,res.now);else later(load,100);
      }
    } catch(err){offline(err);}
  }
  async function answer(choice) {
    if(busy || !current())return;
    busy=true;clearTimeout(timer);
    try {
      let correct;
      if(practice) {
        correct=choice===sample[question.index][2] && Date.now()<state.deadline;
        const answers=[...(state.answers||[]),correct];save({answers});hits=answers.filter(Boolean).length;
      } else {
        const res=await eventApi('events/final/answer','POST',{edition,index:question.index,choice});
        if(!current())return;
        if(res.progress.last?.index!==question.index){await load();return;}
        correct=res.progress.last.correct;hits=res.progress.hits;
      }
      feedback(correct);
    }catch(err){offline(err);}
  }
  line.textContent='AGI  /  IDENTIFICACIÓN';
  title.textContent='Evaluando el enlace…';observers(0);breathing();load();
  return ()=>{clearTimeout(timer);clearTimeout(breathTimer);};
}
