import { eventApi } from './eventApi.js';
import { COURSE_MS, GRACE_MS, coursePoints, courseScore } from './courseRules.js';
import { aidFor } from './millionRules.js';

const replays=new Map(), pendingPauses=new Map();
function route(path,edition) {
  const [base,query]=path.split('?'), [,id,action]=base.split('/');
  const params=new URLSearchParams(query);
  return {id,action,key:edition+'/'+id+(params.has('practica')?'?practica=1':''),base:'events/'+id,
    suffix:query?'?'+query:'',index:Number(params.get('index') ?? -1)};
}
export async function beginReplay(path,edition) {
  const {id,key,base,suffix}=route(path,edition);
  const {questions,million,now,closes}=await eventApi(base+'/review'+suffix);
  replays.set(key,{event:id,raw:0,questions,million,closesAt:closes==null ? Infinity : Date.now()+closes-now,answers:new Map(),aids:{},retired:false});
}
function practiceState(run,now,requested) {
  const {answers,questions,million,aids,retired}=run;
  if (run.q && !run.q.paused && run.q.deadline<=now) finishAnswer(run,-1,now);
  const done=answers.size, hits=[...answers.values()].filter(x=>x.correct).length;
  const last=answers.get(requested) || run.last;
  return {total:questions.length,done,hits,score:courseScore(run.event,run.raw,questions.length),last,
    completed:[...answers.keys()],question:run.q,perfect:hits===questions.length,practice:true,million,aids,retired,
    finished:done===questions.length || (million && (retired || hits<done))};
}
function finishAnswer(run,choice,now) {
  const q=run.q, [,options,answer,explanation]=run.questions[q.index];
  const correct=choice===answer;
  const score = raw => courseScore(run.event,raw,run.questions.length);
  const before = score(run.raw);
  run.raw += coursePoints(correct,q.elapsed+now-q.startedAt);
  run.last={index:q.index,correct,points:score(run.raw)-before,answer:options[answer],explanation,expired:choice===-1};
  run.answers.set(q.index,run.last);
  run.q=null;
}
export async function courseRequest(path,edition,fields,keepalive=false) {
  const {key,action,index:requested}=route(path,edition);
  if (action!=='pause' && pendingPauses.has(key)) await pendingPauses.get(key).catch(()=>{});
  const run=replays.get(key);
  if (!run) return eventApi(path,fields ? 'POST':'GET',fields && {edition,...fields},keepalive);
  const now=Date.now(), index=fields?.index ?? requested;
  if(action && action!=='pause' && now>=run.closesAt) throw new Error('La actividad ya cerró.');
  const state=practiceState(run,now,index);
  if (!state.finished && action==='start' && !run.answers.has(index)) {
    if (!run.q) {
      const [title,options]=run.questions[index];
      run.q={index,title,options,startedAt:now,elapsed:0,deadline:Math.min(run.closesAt,now+COURSE_MS),paused:false};
    } else if (run.q.index===index && run.q.paused) Object.assign(run.q,{startedAt:now,deadline:Math.min(run.closesAt,now+COURSE_MS-run.q.elapsed),paused:false});
  } else if (run.q && run.q.index===index && !run.q.paused && !state.finished) {
    const q=run.q,elapsed=q.elapsed+now-q.startedAt;
    if (action==='pause' && q.selected==null && fields.startedAt===q.startedAt && elapsed<GRACE_MS) Object.assign(q,{paused:true,elapsed,deadline:Number.MAX_SAFE_INTEGER});
    if (action==='pick') q.selected=fields.choice;
    if (action==='answer') finishAnswer(run,fields.choice,now);
    if (action==='help' && !run.aids[fields.kind]) run.aids[fields.kind]=aidFor(fields.kind,run.questions[index],run.aids,index);
    if (action==='retire' && state.hits) { run.retired=true; run.q=null; }
  }
  return {now,progress:practiceState(run,now,index)};
}

// Un cierre y una reapertura rápida comparten el mismo acuse del servidor.
export function pauseQuestion(path,edition,q) {
  if (!q || q.paused || !edition) return;
  const {key,base,suffix}=route(path,edition);
  const task=courseRequest(base+'/pause'+suffix,edition,{index:q.index,startedAt:q.startedAt},true);
  pendingPauses.set(key,task);
  task.catch(()=>{}).finally(()=>{ if (pendingPauses.get(key)===task) pendingPauses.delete(key); });
  return task;
}
