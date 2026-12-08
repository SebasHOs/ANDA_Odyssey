import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { calendar, isOpen } from '../server/calendar.js';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { BANK } from '../server/millionBank.js';
import { prizeWon } from '../src/services/millionRules.js';
import { QUESTIONS } from '../server/tuesdayQuestions.js';
import { dispatchOpenings } from '../server/push.js';
import { clockLabel, FINAL_COUNT, FINAL_SECONDS, finalQuestions } from '../src/finale/questions.js';

const monday = '2026-11-23';
const tuesday = Date.parse('2026-11-24T15:00:00-06:00');
const wednesday = Date.parse('2026-11-25T11:00:00-06:00');
const thursday = Date.parse('2026-11-26T17:00:00-06:00');
const close = Date.parse('2026-11-26T22:00:00-06:00');
const midnight = Date.parse('2026-11-27T00:00:00-06:00');
const origin = 'https://pilot.example';
function fixture(t) {
  const DB = localDatabase(':memory:');
  t.after(() => DB.close());
  const env = { DB, EVENT_MONDAY:monday };
  const call = (path,now,cookie='',method='GET',data,wall=now) => handleApi(new Request(origin+'/api/'+path,{
    method, headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:data && JSON.stringify(data)
  }),env,now,wall);
  async function register(i, time=thursday) {
    const res = await call('profile',time,'','POST',{name:'QA '+i,email:'qa'+i+'@example.org'});
    assert.equal(res.status,200);
    return res.headers.get('set-cookie').split(';')[0];
  }
  return {env,call,register};
}
test('horarios de la sede y dos ventanas independientes el jueves',() => {
  const {events,expiresAt} = calendar({EVENT_MONDAY:monday});
  const course = events[2], final = events[3];
  assert.equal(course.opens,thursday);
  const oldConfig=calendar({EVENT_MONDAY:monday,EVENT_OPENINGS:'15:00,15:00,15:00,16:00'});
  assert.equal(oldConfig.events[3].opens,Date.parse('2026-11-26T15:00:00-06:00'));
  assert.equal(isOpen(course,thursday-1),false);
  assert.equal(isOpen(course,close-1),true);
  assert.equal(isOpen(course,close),false);
  assert.equal(isOpen(final,midnight-1),true);
  assert.equal(final.scoringCloses,midnight);
  assert.equal(isOpen(final,midnight),true);
  assert.equal(isOpen(final,midnight+86_400_000-1),true);
  assert.equal(isOpen(final,midnight+86_400_000),false);
  assert.equal(expiresAt,Date.parse('2026-12-03T00:00:00-06:00'));
  assert.throws(() => calendar({EVENT_MONDAY:'2026-11-24'}));
  assert.throws(() => calendar({EVENT_MONDAY:monday,EVENT_OPENINGS:'09:00'}));
});
test('la agenda de Ciudad de México abre cada dinámica al terminar su curso', async t => {
  const {env,call,register}=fixture(t);
  const user=await register('Agenda',tuesday-3600000);
  const {program,events}=await (await call('events',tuesday,user)).json();
  const local=(date,hour)=>Date.parse('2026-11-'+date+'T'+hour+':00:00-06:00');
  assert.deepEqual(program.map(s=>[s.starts,s.ends]),[
    [local(23,'15'),local(23,'16')], [local(24,'13'),tuesday], [local(25,'09'),wednesday],
    [local(26,'14'),thursday], [local(27,'14'),local(27,'15')]
  ]);
  assert.equal(program[4].tentative,true);
  const rehearsal=calendar({...env,REHEARSAL:true});
  assert.equal(rehearsal.events[0].opens,program[0].starts);
  for(const [id,opens,closes] of [['vision',tuesday,local(24,'22')],['datos',wednesday,local(25,'22')],['modelos',thursday,close]]) {
    const start=time=>call('events/'+id+'/start',time,user,'POST',{edition:monday,index:0});
    assert.equal(events.find(e=>e.id===id).opens,opens);
    assert.equal((await start(opens-1)).status,409);
    assert.equal((await start(opens)).status,200);
    assert.equal((await start(closes)).status,409);
  }
  assert.equal(isOpen(events.find(e=>e.id==='final'),program[4].ends),true);
});
test('el jueves desempata por aciertos; el viernes permite terminar o empezar con cero puntos',async t => {
  const {call,register} = fixture(t);
  const leader = await register(1), early = await register(2), late = await register(3,midnight);
  const post = async (cookie,event,action,time,index,choice) => {
    const res = await call('events/'+event+'/'+action,time,cookie,'POST',{edition:monday,index,choice});
    assert.equal(res.status,200);
    return (await res.json()).progress;
  };
  await post(leader,'modelos','start',thursday,0);
  await post(leader,'modelos','answer',thursday+1,0,0);
  // Dos jugadores completan el jueves sin puntos del curso. Uno falla su primer diagnóstico.
  const miss = await register(4);
  for (const player of [early,miss]) {
    assert.equal((await call('events/final/start',thursday,player,'POST',{edition:monday,index:0})).status,409);
    for(let i=0;i<10;i++) {
      await post(player,'modelos','start',thursday,i);
      await post(player,'modelos','answer',thursday+1,i,(i+1)%3);
    }
    assert.equal((await (await call('final-access',thursday+900000,player)).json()).eligible,false);
    assert.equal((await (await call('final-access',thursday+900001,player)).json()).eligible,true);
    assert.equal((await (await call('final-access',midnight,player)).json()).completedAt,thursday+1);
  }
  await post(early,'final','start',midnight-5000,0);
  assert.equal((await post(early,'final','answer',midnight-2,0,0)).score,1);
  await post(early,'final','start',midnight-1,1);
  assert.equal((await post(early,'final','answer',midnight,1,1)).score,1);
  assert.equal((await post(early,'final','answer',midnight,0,0)).score,1);
  assert.equal((await post(early,'final','start',midnight+1,2)).question.deadline,midnight+1+25_000);
  const finished = await post(early,'final','answer',midnight+2,2,2);
  assert.deepEqual([finished.done,finished.hits,finished.score],[3,3,1]);
  await post(late,'final','start',midnight,0);
  const friday = await post(late,'final','answer',midnight+1,0,0);
  assert.deepEqual([friday.hits,friday.score,friday.done],[1,0,1]);
  const saturday = midnight+86_400_000;
  assert.equal((await post(late,'final','start',saturday-20000,1)).question.deadline,saturday);
  assert.equal((await call('events/final/answer',saturday,late,'POST',{edition:monday,index:1,choice:1})).status,409);
  assert.equal((await call('events/final/start',saturday,late,'POST',{edition:monday,index:2})).status,409);
  await post(miss,'final','start',thursday+901000,0);
  assert.equal((await post(miss,'final','answer',thursday+901001,0,1)).score,0);
  const clock=await post(early,'final','start',midnight+3,3);
  assert.equal(clock.question.options.length,4);
  assert.equal(new Set(clock.question.options).size,4);
  assert.equal((await post(early,'final','start',midnight+4,3)).question.clockMinutes,clock.question.clockMinutes);
  const answer=finalQuestions(clock.question.clockMinutes)[3][2];
  assert.equal(clock.question.options[answer],clockLabel(clock.question.clockMinutes));
  await post(early,'final','answer',midnight+5,3,answer);
  await post(early,'final','start',midnight+6,4);
  const ending=await post(early,'final','answer',midnight+7,4,1);
  assert.deepEqual([ending.done,ending.hits,ending.score],[5,5,1]);
  for (const [cookie,position,points,tiebreak] of [[leader,1,690,0],[early,2,0,1],[late,3,0,0],[miss,3,0,0]]) {
    assert.deepEqual(await (await call('standing',saturday,cookie)).json(),{position,points,tiebreak});
  }
  assert.equal((await call('simulation',thursday,early,'POST',{day:4,time:'16:00'})).status,404);
});
test('70 participantes concurrentes, reenvíos, recuperación y cierre al instante exacto',async t => {
  const {call,register} = fixture(t);
  const cookies = await Promise.all(Array.from({length:70},(_,i)=>register(i)));
  await Promise.all(cookies.map(async cookie => {
    const fields = { edition:monday,index:0 };
    const url = 'events/modelos/';
    const start = await (await call(url+'start',thursday,cookie,'POST',fields)).json();
    assert.equal(start.progress.question.deadline,thursday+20_000);
    const scores = await Promise.all([0,0].map(async choice=> (await (await call(url+'answer',thursday+19000,cookie,'POST',{...fields,choice})).json()).progress.score));
    assert.deepEqual(scores,[362,362]);
    const restored = await (await call('events/modelos',thursday+55000,cookie)).json();
    assert.equal(restored.progress.done,1);
    const late = await (await call(url+'start',close-20000,cookie,'POST',{...fields,index:1})).json();
    assert.equal(late.progress.question.deadline,close);
    const expired = await (await call(url+'answer',close,cookie,'POST',{...fields,index:1,choice:1})).json();
    assert.equal(expired.progress.score,362);
    assert.equal(expired.progress.last.expired,true);
    assert.equal((await call(url+'start',close,cookie,'POST',{...fields,index:2})).status,409);
  }));
});
test('Copilot conserva el primer intento y calcula el bono incluso si el cierre acorta el plazo', async t => {
  const {call,register}=fixture(t);
  const open=tuesday, end=close-2*86400000;
  for (const [delay,expected] of [[4999,175],[5000,175],[14999,125],[15000,125],[20000,0]]) {
    const cookie=await register(delay,open), fields={edition:monday,index:0};
    const post=async (action,now,extra={})=>(await (await call('events/vision/'+action,now,cookie,'POST',{...fields,...extra})).json()).progress;
    const started=await post('start',open);
    assert.equal(started.question.title,QUESTIONS[0].q);
    await post('start',open+1000);
    const result=await post('answer',open+delay,{choice:0});
    assert.equal(result.score,expected);
    assert.equal((await post('answer',open+delay+1,{choice:0})).score,expected);
  }
  const cookie=await register('cierre',open), data={edition:monday,index:0};
  await call('events/vision/start',end-8000,cookie,'POST',data);
  const result=await (await call('events/vision/answer',end-1000,cookie,'POST',{...data,choice:0})).json();
  assert.equal(result.progress.score,165);
  assert.equal(result.progress.last.answer,QUESTIONS[0].options[QUESTIONS[0].answer]);
});
test('el martes preserva los intentos del banco anterior', async t => {
  const {env,call,register}=fixture(t), now=tuesday;
  const cookie=await register('anterior',now);
  env.DB.prepare('INSERT INTO attempts(token,event,question,deadline) VALUES(?,?,?,?)')
    .bind(cookie.split('=')[1],'vision',0,now+60000).run();
  const previous=await (await call('events/vision',now,cookie)).json();
  assert.match(previous.progress.question.title,/cámara/);
  const result=await (await call('events/vision/answer',now+21000,cookie,'POST',{edition:monday,index:0,choice:1})).json();
  assert.equal(result.progress.score,100);
  assert.equal(result.progress.done,1);
  const sample=await register('muestra',now);
  env.DB.prepare('INSERT INTO attempts(token,event,question,deadline,started_at) VALUES(?,?,?,?,?)')
    .bind(sample.split('=')[1],'copilot',0,now+20000,now).run();
  const active=(await (await call('events/vision',now+100,sample)).json()).progress.question;
  assert.match(active.title,/sistema de IA/);
  assert.equal(active.deadline,now+20000);
  const saved=await (await call('events/vision/answer',now+200,sample,'POST',{edition:monday,index:0,choice:1})).json();
  assert.equal(saved.progress.score,199);
});
test('los cinco personajes puntúan en cualquier orden y las 35 preguntas de ensayo se juegan sin alterar el puesto',async t=>{
  const {call,register,env}=fixture(t), now=tuesday;
  const cookie=await register('cuestionario',now);
  assert.equal((await call('events/vision/preview',now,cookie)).status,404);
  const post=async (action,index,extra={})=>(await (await call('events/vision/'+action,now+index,cookie,'POST',{edition:monday,index,...extra})).json()).progress;
  // Del último personaje al primero, cada uno con sus siete preguntas.
  const order=[4,3,2,1,0].flatMap(set=>Array.from({length:7},(_,k)=>set*7+k));
  assert.equal(QUESTIONS.length,35);
  for (const [move,i] of order.entries()) {
    const q=QUESTIONS[i];
    const {question}=await post('start',i);
    assert.equal(question.title,q.q);
    assert.deepEqual(question.options,q.options);
    assert.equal(question.answer,undefined);
    const result=await post('answer',i,{choice:q.answer});
    assert.equal(result.last.explanation,q.explain);
    assert.deepEqual([...result.completed].sort(),order.slice(0,move+1).sort());
    assert.equal(result.last.index,i);
    assert.equal(result.perfect,move===order.length-1);
  }
  env.REHEARSAL=true;
  const sim=await register('ensayo',now);
  const progress=async ()=>(await (await call('events/vision',now,sim)).json()).progress;
  const before=await progress();
  for (const [i,q] of QUESTIONS.entries()) {
    const fields={edition:monday,index:i};
    const start=await (await call('events/vision/start?practica=1',now,sim,'POST',fields)).json();
    assert.equal(start.progress.question.title,q.q);
    const answer=await (await call('events/vision/answer?practica=1',now+1,sim,'POST',{...fields,choice:q.answer})).json();
    assert.equal(answer.progress.hits,i+1);
    assert.equal(answer.progress.score,(i+1)*200);
  }
  assert.deepEqual(await progress(),before);
});
test('dos Super Powers abiertas simultáneamente conservan un solo plazo y cada respuesta puntúa una vez',async t=>{
  const {call,register}=fixture(t), now=tuesday;
  const cookie=await register('estaciones',now);
  const post=async(action,index,time,extra={})=>(await (await call('events/vision/'+action,time,cookie,'POST',{edition:monday,index,...extra})).json()).progress;
  const both=await Promise.all([post('start',8,now),post('start',5,now)]);
  const index=both[0].question.index;
  assert.equal(index,both[1].question.index);
  const again=await post('start',index,now+10000);
  assert.equal(again.question.deadline,now+20000);
  const choice=QUESTIONS[index].answer;
  assert.equal((await post('answer',index,now+11000,{choice})).score,145);
  assert.equal((await post('answer',index,now+12000,{choice})).score,145);
  await post('start',0,now+12500);
  const expired=await (await call('events/vision?index=0',now+32500,cookie)).json();
  assert.equal(expired.progress.last.index,0);assert.ok(expired.progress.last.expired);
  assert.equal((await post('start',4,now+32501)).question.index,4);
});
test('el registro guarda nombre y apellido juntos hasta 40 caracteres', async t => {
  const {call} = fixture(t), save = name => call('profile',thursday,'','POST',{name,email:'qa@example.org'});
  assert.equal((await (await save('María Fernanda de la Garza')).json()).player.name,'María Fernanda de la Garza');
  assert.equal((await save('a'.repeat(40))).status,200);
  assert.equal((await save('a'.repeat(41))).status,400);
});
test('cada pregunta del final tiene su tiempo y se acorta desde la tercera', () => {
  assert.equal(FINAL_SECONDS.length,FINAL_COUNT);
  assert.deepEqual(FINAL_SECONDS.slice(0,2),[60,60]);
  assert.ok(FINAL_SECONDS.slice(2).every((s,i,a) => s < 60 && s >= 15 && (!i || s <= a[i-1])));
});
test('volver a abrir conserva el reloj y una respuesta en el segundo 20 ya expiró', async t => {
  const { call, register } = fixture(t);
  const cookie = await register(1);
  const attempt = { edition: monday, index: 0 };
  const post = async (action, time, data) => (await (await call(
    'events/modelos/' + action, time, cookie, 'POST', data
  )).json()).progress;
  const initial = await post('start', thursday, attempt);
  const resumed = await post('start', thursday + 15_000, attempt);
  assert.equal(resumed.question.deadline, initial.question.deadline);
  const expired = await post('answer', thursday + 20_000, { ...attempt, choice: 0 });
  assert.equal(expired.last.expired, true);
  assert.equal(expired.score, 0);
  assert.equal(expired.done, 1);
});
test('diez aciertos rápidos dan 6866 puntos y la insignia al recuperar el perfil',async t => {
  const {call,register} = fixture(t);
  const cookie = await register(1);
  for (let i=0;i<10;i++) {
    const attempt = {edition:monday,index:i};
    await call('events/modelos/start',thursday+i*1000,cookie,'POST',attempt);
    await call('events/modelos/answer',thursday+i*1000+250,cookie,'POST',{...attempt,choice:i%3});
  }
  const {progress} = await (await call('events/modelos',thursday+10000,cookie)).json();
  assert.deepEqual([progress.done,progress.score,progress.perfect],[10,6866,true]);
  assert.equal((await call('events/modelos',thursday,'')).status,401);
});
test('Web Push cifra la apertura del curso, reintenta y respeta baja, expiración y purga',async t => {
  const {env,call,register} = fixture(t);
  const key = createECDH('prime256v1'); key.generateKeys();
  Object.assign(env,{VAPID_PUBLIC_KEY:key.getPublicKey().toString('base64url'),VAPID_PRIVATE_KEY:key.getPrivateKey().toString('base64url'),VAPID_SUBJECT:'mailto:qa@example.org'});
  const cookies = await Promise.all([1,2,3,4].map(i => register(i,thursday-10000)));
  const subscribe = async (i,endpoint) => {
    const browser = createECDH('prime256v1'); browser.generateKeys();
    const keys = {p256dh:browser.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')};
    return call('subscription',thursday-5000,cookies[i],'POST',{endpoint,keys});
  };
  const base = 'https://fcm.googleapis.com/fcm/send/test-';
  for (const i of [0,1,2,3]) assert.equal((await subscribe(i,base+i)).status,200);
  assert.equal((await subscribe(3,'http://localhost/test')).status,400);
  await call('subscription',thursday-1000,cookies[3],'DELETE',{endpoint:base+3});
  const delivered = [];
  async function transport(url,payload) {
    assert.ok(payload.body.byteLength > 0);
    delivered.push(url);
    if (url===base+1) return new Response(null,{status:410});
    if (url===base+2 && delivered.filter(v=>v===url).length===1) return new Response(null,{status:503});
    return new Response(null,{status:201});
  }
  await dispatchOpenings(env,thursday,transport);
  await dispatchOpenings(env,thursday+10,transport);
  await dispatchOpenings(env,thursday+120001,transport);
  assert.deepEqual(delivered,[base+0,base+1,base+2,base+2]);
  const {expiresAt} = calendar(env);
  await dispatchOpenings(env,expiresAt,transport);
  assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM subscriptions').bind().first()).n,0);
});

test('adelantar la agenda o recargar conserva los quince minutos de pared',async t=>{
  const {call,register}=fixture(t), cookie=await register(1), wall=10000000;
  for(let index=0;index<10;index++){
    for(const action of ['start','answer']){
      await call('events/modelos/'+action,thursday,cookie,'POST',{edition:monday,index,choice:0},wall);
    }
  }
  const status=async(day,time)=>(await (await call('final-access',day,cookie,'GET',undefined,time)).json());
  const first=await status(thursday,wall);
  assert.equal(first.completedAt,wall);
  assert.equal((await status(midnight,wall+899999)).eligible,false);
  const ready=await status(midnight,wall+900000);
  assert.equal(ready.eligible,true);
  assert.equal(ready.slot,first.slot);
  assert.equal((await status(midnight+86400000,wall+900001)).eligible,false);
});
test('la última pregunta vencida fija la espera aun con la pestaña cerrada',async t=>{
  const {call,register}=fixture(t),cookie=await register(1);
  for(let index=0;index<10;index++){
    await call('events/modelos/start',thursday,cookie,'POST',{edition:monday,index});
    if(index<9)await call('events/modelos/answer',thursday,cookie,'POST',{edition:monday,index,choice:0});
  }
  const access=await (await call('final-access',thursday+1000000,cookie)).json();
  assert.equal(access.completedAt,thursday+20000);
  assert.equal(access.eligible,true);
});
test('el test AGI ofrece cuatro opciones distintas y una sola hora correcta en los 144 relojes',() => {
  const places = new Set();
  for (let minutes=0;minutes<720;minutes+=5) {
    const questions = finalQuestions(minutes);
    assert.equal(questions.length,5);
    for (const [title,options,answer] of questions) {
      assert.ok(title && options[answer]);
      assert.equal(new Set(options).size,4);
    }
    const [, options, answer] = questions[3];
    assert.equal(options[answer],clockLabel(minutes));
    places.add(answer);
  }
  assert.equal(places.size,4);
});

test('salir antes de 10 s conserva tiempo y bono, sin acumular gracia ni reabrir una respuesta',async t=>{
  const {call,register}=fixture(t), user=await register('Leo8');
  const req=async(action,time,extra={})=>(await (await call('events/modelos/'+action,thursday+time,user,'POST',{edition:monday,index:0,...extra})).json()).progress;
  const start=await req('start',0);
  assert.ok((await req('pause',6000,{startedAt:start.question.startedAt})).question.paused);
  assert.equal((await req('answer',35000,{choice:0})).done,0);
  const resumed=await req('start',40000);
  assert.equal(resumed.question.deadline,thursday+54000);
  assert.equal((await req('pause',41000,{startedAt:start.question.startedAt})).question.paused,false);
  assert.equal((await req('pause',44000,{startedAt:resumed.question.startedAt})).question.paused,false);
  assert.equal((await req('answer',45000,{choice:0})).score,500);
  assert.equal((await req('pause',46000,{startedAt:resumed.question.startedAt})).done,1);
});
test('la revisión visual exige un cierre oficial y no modifica el puesto',async t=>{
  const {call,register}=fixture(t),user=await register('Ana9');
  assert.equal((await call('events/modelos/review',thursday,user)).status,409);
  for(let i=0;i<10;i++) {
    for(const action of ['start','answer']) await call('events/modelos/'+action,thursday+i,user,'POST',{edition:monday,index:i,choice:i%3});
  }
  const review=await (await call('events/modelos/review',thursday+100,user)).json();
  assert.equal(review.questions.length,10);
  assert.equal((await (await call('standing',thursday+101,user)).json()).points,6900);
});
test('un apodo alfanumérico o nombre compuesto es válido y los símbolos se rechazan', async t=>{
  const {call}=fixture(t);
  for(const [name,status] of [['Andrés8',200],['Luna',200],['Sol 23',200],['Ana-M',400],['A_B',400],['🌻',400],['',400]]) {
    assert.equal((await call('profile',thursday,'','POST',{name,email:'qa@example.org'})).status,status);
  }
});
test('el miércoles conserva mazo y comodines; el retiro o el primer error cierran la primera partida',async t=>{
  const {call,register,env}=fixture(t),now=wednesday;
  for(const retire of [true,false]){
    const user=await register('Oxxo'+Number(retire),now);
    const req=async(action,index,extra={})=>(await (await call('events/datos/'+action,now+100,user,'POST',{edition:monday,index,...extra})).json()).progress;
    const state=await req('start',0);
    assert.equal(state.total,7);
    const {aids}=await req('help',0,{kind:'fifty'});
    assert.equal(aids.fifty.hidden.length,2);
    assert.deepEqual((await req('help',0,{kind:'fifty'})).aids,aids);
    assert.equal((await req('start',0)).question.title,state.question.title);
    const deck=JSON.parse(env.DB.prepare("SELECT deck FROM course_rounds WHERE token=? AND event='millon'").bind(user.split('=')[1]).first().deck);
    const correct=deck[0][1].indexOf(0);
    let result=await req('answer',0,{choice:retire ? correct : aids.fifty.hidden[0]});
    if(retire) {
      assert.equal(result.finished,false);
      await req('start',1);
      result=await req('retire',1);
      assert.equal(result.retired,true);
      const late=(await (await call('events/datos',now+30000,user)).json()).progress;
      assert.equal(late.done,1);
    }
    assert.equal(result.finished,true);
    assert.equal(result.score,retire ? 1000 : 0);
    assert.equal((await req('start',1)).question,undefined);
    assert.equal((await call('events/datos/review',now+500,user)).status,200);
  }
});

test('el jueves Touch Point acredita la primera partida, la recalcula en el servidor y cierra a las 22 h',async t=>{
  const {call,register}=fixture(t),user=await register('Tactil',wednesday);
  const post=(action,time,data={})=>call('touch/'+action,time,user,'POST',{edition:monday,...data});
  // Partida perfecta: cinco aciertos al instante, siete peldaños sin errores ni pistas.
  const perfecta=()=>({
    trivia:{answers:Array.from({length:5},()=>({correct:true,seconds:1}))},
    flow:{slots:Array.from({length:7},(_,i)=>({slot:'s'+i,placed:true,errors:0})),
      errors:0,hints:0,timeMs:9000,completed:true}
  });
  assert.equal((await post('start',thursday-1)).status,409);          // antes de que abra el jueves
  assert.equal((await post('start',thursday)).status,200);
  // Faltan preguntas o peldaños: el servidor no acepta el resultado.
  assert.equal((await post('finish',thursday+9000,{trivia:{answers:[]},flow:perfecta().flow})).status,400);
  assert.equal((await post('finish',thursday+9000,{...perfecta(),flow:{...perfecta().flow,slots:[]}})).status,400);
  // La nota la calcula el servidor: trivia 25 + flujo 50 + velocidad 25 = 100.
  const fin=await (await post('finish',thursday+9000,perfecta())).json();
  assert.equal(fin.official,100);
  assert.equal(fin.hits,12);                                           // 5 de trivia + 7 peldaños
  // Una segunda partida, peor, no toca la acreditada.
  const floja=perfecta();
  floja.trivia.answers=floja.trivia.answers.map(()=>({correct:false,seconds:30}));
  floja.flow.errors=3;
  assert.equal((await (await post('finish',thursday+10000,floja)).json()).official,100);
  assert.equal((await (await call('standing',thursday+10000,user)).json()).points,100);
  assert.equal((await post('start',close)).status,409);                // después de las 22:00
});

test('Touch Point ignora la puntuación que mande el cliente y la rehace con los datos crudos',async t=>{
  const {call,register}=fixture(t),user=await register('Tramposo',thursday-86400000);
  const post=(action,time,data={})=>call('touch/'+action,time,user,'POST',{edition:monday,...data});
  await post('start',thursday);
  // Falla todo, pero se declara un 100: el servidor sólo mira aciertos, errores y tiempos.
  const mentira={
    score:100,maxScore:100,rank:'S',
    trivia:{answers:Array.from({length:5},()=>({correct:false,seconds:30}))},
    flow:{slots:Array.from({length:7},(_,i)=>({slot:'s'+i,placed:false,errors:2})),
      errors:9,hints:4,timeMs:8000,completed:false}
  };
  // Un tiempo de juego mayor que lo que lleva abierta la partida se rechaza antes de nada.
  assert.equal((await post('finish',thursday+9000,{...mentira,flow:{...mentira.flow,timeMs:600000}})).status,400);
  // Con datos coherentes pero todo fallado, la nota recalculada es cero pese al score enviado.
  assert.equal((await (await post('finish',thursday+9000,mentira)).json()).official,0);
  assert.equal((await (await call('standing',thursday+9000,user)).json()).points,0);
});

test('el miércoles confirma la selección, completa siete peldaños y solo acredita la primera partida', async t=>{
  const {call,register,env}=fixture(t), now=wednesday,user=await register('Suerte',now);
  const req=async(action,index,extra={})=>(await (await call('events/datos/'+action,now+index,user,'POST',{edition:monday,index,...extra})).json()).progress;
  let result;
  for(let i=0;i<7;i++){
    const {question}=await req('start',i);
    const deck=JSON.parse(env.DB.prepare("SELECT deck FROM course_rounds WHERE token=? AND event='millon'").bind(user.split('=')[1]).first().deck);
    assert.equal(new Set(deck.map(([id])=>id)).size,7);
    assert.deepEqual(deck.slice(0,6).map(([id])=>BANK[id].t),[0,0,1,1,2,2]);
    const choice=deck[i][1].indexOf(0);
    await req('pick',i,{choice});
    const afterExit=await req('pause',i,{startedAt:question.startedAt});
    assert.equal(afterExit.question.paused,false);assert.equal(afterExit.question.selected,choice);
    result=await req('answer',i,{choice});
  }
  assert.equal(result.finished,true);assert.equal(result.perfect,true);
  assert.deepEqual([result.hits,result.score],[7,7000]);
  const review=await (await call('events/datos/review',now+20,user)).json();
  assert.equal(review.questions.length,7);assert.ok(review.million);
  assert.equal((await (await call('standing',now+22,user)).json()).points,7000);
});

test('el autocobro conserva los intentos de quince y convierte los mazos aún sin jugar',async t=>{
  const {call,register,env}=fixture(t), now=wednesday;
  const oldDeck=JSON.stringify(Array.from({length:15},(_,i)=>[i,[0,1,2,3]]));
  for(const started of [false,true]){
    const user=await register('Anterior'+Number(started),now), token=user.split('=')[1];
    env.DB.prepare("INSERT INTO course_rounds(token,event,deck) VALUES(?,'millon',?)").bind(token,oldDeck).run();
    if(started)env.DB.prepare("INSERT INTO attempts(token,event,question,started_at,deadline) VALUES(?,'millon',0,?,?)").bind(token,now,now+20000).run();
    const {progress}=await (await call('events/datos',now,user)).json();
    assert.equal(progress.total,started?15:7);
    if(started)assert.equal(progress.question.title,BANK[0].q);
  }
  assert.deepEqual([0,1,2,3,4,5,6,7].map(h=>prizeWon(h,false)),[0,0,5000,5000,100000,100000,100000,1000000]);
  assert.equal(prizeWon(6,true),500000);
  assert.equal(prizeWon(10,false,15),32000);
});

test('clasifica respuestas guardadas por el tamaño del banco del miércoles sin alterar el historial', async t => {
  const {call,register,env}=fixture(t);
  for (const [event,total] of [['datos',10],['millon',15],['millon',7]]) {
    const cookie=await register('Banco'+total,wednesday), token=cookie.split('=')[1];
    if(event==='millon'){
      const deck=JSON.stringify(Array.from({length:total},(_,i)=>[i,[0,1,2,3]]));
      env.DB.prepare('INSERT INTO course_rounds(token,event,deck) VALUES(?,?,?)').bind(token,event,deck).run();
    }
    const insert=env.DB.prepare('INSERT INTO attempts(token,event,question,deadline,points,choice) VALUES(?,?,?,?,?,?)');
    const read=async path=>(await call(path,wednesday,cookie)).json();
    insert.bind(token,event,0,wednesday+20000,150,event==='datos'?1:0).run();
    const state=(await read('events/datos')).progress;
    const weighted=Math.round(150*7000/(200*total));
    assert.equal(state.score,weighted);
    assert.equal((await read('standing')).points,weighted);
    assert.equal((await read('leaderboard')).mine.points,weighted);
    assert.deepEqual((await read('navigation')).finished,[]);
    for(let i=1;i<total;i++) insert.bind(token,event,i,wednesday+20000,200,0).run();
    const completed=(await read('events/datos')).progress;
    assert.ok(completed.finished);
    assert.equal(completed.score,Math.round((150+200*(total-1))*7000/(200*total)));
    assert.equal((await read('standing')).points,completed.score);
    assert.deepEqual((await read('navigation')).finished,['datos']);
    assert.equal(env.DB.prepare('SELECT points FROM attempts WHERE token=? AND event=? AND question=0').bind(token,event).first().points,150);
  }
});

test('la guía consulta pendientes sin crear intentos ni mazos y reconoce una partida vencida',async t=>{
  const {call,register,env}=fixture(t), cookie=await register('Guia',wednesday);
  const nav=async now=>(await (await call('navigation',now,cookie)).json()).finished;
  assert.deepEqual(await nav(wednesday),[]);
  for(const table of ['attempts','course_rounds','reto01_runs','touch_runs','egg_days'])
    assert.equal(env.DB.prepare('SELECT COUNT(*) AS n FROM '+table).bind().first().n,0);
  await call('events/datos/start',wednesday,cookie,'POST',{edition:monday,index:0});
  assert.deepEqual(await nav(wednesday+19999),[]);
  assert.deepEqual(await nav(wednesday+20000),['datos']);
});
