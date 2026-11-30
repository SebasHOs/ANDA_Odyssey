import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { calendar, isOpen } from '../server/calendar.js';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { dispatchOpenings } from '../server/push.js';

const monday = '2026-11-23';
const thursday = Date.parse('2026-11-26T15:00:00-06:00');
const close = Date.parse('2026-11-26T22:00:00-06:00');
const midnight = Date.parse('2026-11-27T00:00:00-06:00');
const origin = 'https://pilot.example';
function fixture(t) {
  const DB = localDatabase(':memory:');
  t.after(() => DB.close());
  const env = { DB, EVENT_MONDAY:monday };
  const call = (path,now,cookie='',method='GET',data) => handleApi(new Request(origin+'/api/'+path,{
    method, headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:data && JSON.stringify(data)
  }),env,now);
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
  assert.equal(isOpen(course,thursday-1),false);
  assert.equal(isOpen(course,close-1),true);
  assert.equal(isOpen(course,close),false);
  assert.equal(isOpen(final,midnight-1),true);
  assert.equal(isOpen(final,midnight),false);
  assert.equal(expiresAt,Date.parse('2026-12-03T00:00:00-06:00'));
  assert.throws(() => calendar({EVENT_MONDAY:'2026-11-24'}));
  assert.throws(() => calendar({EVENT_MONDAY:monday,EVENT_OPENINGS:'09:00'}));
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
test('Web Push cifra, agrupa dos aperturas, reintenta y respeta baja, expiración y purga',async t => {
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
