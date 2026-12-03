import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { calendar, isOpen } from '../server/calendar.js';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { dispatchOpenings } from '../server/push.js';
import { clockLabel, FINAL_COUNT, FINAL_SECONDS, finalQuestions } from '../src/finale/questions.js';
import { levelStatus } from '../src/levels/flowFactoryGate.js';

const monday = '2026-11-23';
const thursday = Date.parse('2026-11-26T15:00:00-06:00');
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
  assert.equal(oldConfig.events[3].opens,thursday);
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
test('Flow Factory abre el jueves a medianoche de la sede y la pantalla del mezzanine lo refleja',() => {
  const {levels,expiresAt} = calendar({EVENT_MONDAY:monday});
  const level = levels.find(l => l.id === 'flow-factory');
  assert.equal(level.opens,Date.parse('2026-11-26T00:00:00-06:00'));
  assert.equal(level.closes,expiresAt);
  assert.equal(levelStatus(level,level.opens-1),'locked');
  assert.equal(levelStatus(level,level.opens),'open');
  assert.equal(levelStatus(level,thursday),'open');
  assert.equal(levelStatus(level,expiresAt),'closed');
  assert.equal(levelStatus(null,thursday),'unknown');
  const demo = calendar({}).levels[0];
  assert.equal(demo.opens,0);
  assert.equal(levelStatus(demo,0),'open');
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
  for (const [cookie,position,points,tiebreak] of [[leader,1,10,0],[early,2,0,1],[late,3,0,0],[miss,3,0,0]]) {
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
    assert.equal(start.progress.question.deadline,thursday+60_000);
    const scores = await Promise.all([0,0].map(async choice=> (await (await call(url+'answer',thursday+54000,cookie,'POST',{...fields,choice})).json()).progress.score));
    assert.deepEqual(scores,[10,10]);
    const restored = await (await call('events/modelos',thursday+55000,cookie)).json();
    assert.equal(restored.progress.done,1);
    const late = await (await call(url+'start',close-20000,cookie,'POST',{...fields,index:1})).json();
    assert.equal(late.progress.question.deadline,close);
    const expired = await (await call(url+'answer',close,cookie,'POST',{...fields,index:1,choice:1})).json();
    assert.equal(expired.progress.score,10);
    assert.equal(expired.progress.last.expired,true);
    assert.equal((await call(url+'start',close,cookie,'POST',{...fields,index:2})).status,409);
  }));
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
test('volver a abrir conserva el reloj y una respuesta en el segundo 60 ya expiró', async t => {
  const { call, register } = fixture(t);
  const cookie = await register(1);
  const attempt = { edition: monday, index: 0 };
  const post = async (action, time, data) => (await (await call(
    'events/modelos/' + action, time, cookie, 'POST', data
  )).json()).progress;
  const initial = await post('start', thursday, attempt);
  const resumed = await post('start', thursday + 55_000, attempt);
  assert.equal(resumed.question.deadline, initial.question.deadline);
  const expired = await post('answer', thursday + 60_000, { ...attempt, choice: 0 });
  assert.equal(expired.last.expired, true);
  assert.equal(expired.score, 0);
  assert.equal(expired.done, 1);
});
test('diez aciertos dan 100 puntos y una insignia al recuperar el perfil',async t => {
  const {call,register} = fixture(t);
  const cookie = await register(1);
  for (let i=0;i<10;i++) {
    const attempt = {edition:monday,index:i};
    await call('events/modelos/start',thursday+i*1000,cookie,'POST',attempt);
    await call('events/modelos/answer',thursday+i*1000+250,cookie,'POST',{...attempt,choice:i%3});
  }
  const {progress} = await (await call('events/modelos',thursday+10000,cookie)).json();
  assert.deepEqual([progress.done,progress.score,progress.perfect],[10,100,true]);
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
  assert.equal(access.completedAt,thursday+60000);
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
