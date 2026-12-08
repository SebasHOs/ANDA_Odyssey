// Adaptador de desarrollo para ejecutar las mismas consultas de D1 en SQLite local.
import { attachLocalPlant } from './localPlant.js';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { calendar, instant } from './calendar.js';
import { handleApi } from './worker.js';
import { dispatchOpenings } from './push.js';

export function localDatabase(filename) {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec(readFileSync(new URL('./migrations/0001_pilot.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0002_final.sql',import.meta.url),'utf8'));
  if (!sqlite.prepare('PRAGMA table_info(attempts)').all().some(column => column.name === 'started_at'))
    sqlite.exec(readFileSync(new URL('./migrations/0003_course_clock.sql',import.meta.url),'utf8'));
  if (!sqlite.prepare('PRAGMA table_info(attempts)').all().some(column => column.name === 'paused'))
    sqlite.exec(readFileSync(new URL('./migrations/0004_course_rounds.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0007_touch_runs.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0008_reto01.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0009_eggs.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0010_egg_clock.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('./migrations/0006_menu.sql',import.meta.url),'utf8'));
  return { close: () => sqlite.close(), prepare(sql) {
    const query = sqlite.prepare(sql);
    return { bind(...values) { return {
      run: () => ({ meta:query.run(...values) }), first: () => query.get(...values),
      all: () => ({ results:query.all(...values) })
    }; } };
  } };
}

export function pilotApi(settings, mode) {
  function configure(server) {
    const rehearsal = mode === 'ensayo' || mode === 'martes' || (mode === 'development' && !settings.EVENT_MONDAY);
    const dir = resolve('.anda-local');
    mkdirSync(dir,{recursive:true});
    const keys = resolve(dir,'vapid.json');
    const localKeys = existsSync(keys) ? JSON.parse(readFileSync(keys,'utf8')) : {};
    const filename = mode === 'martes' ? 'martes.sqlite' : mode === 'ensayo' ? 'ensayo.sqlite' : rehearsal ? 'simulador.sqlite' : 'eventos.sqlite';
    const env = { ...localKeys, ...settings, REHEARSAL:rehearsal, DB:localDatabase(resolve(dir,filename)) };
    if (rehearsal) {
      env.EVENT_MONDAY = '2030-01-07';
      env.DB.prepare('CREATE TABLE IF NOT EXISTS rehearsal_clock (id INTEGER PRIMARY KEY, offset_ms INTEGER NOT NULL)').bind().run();
    }
    const agenda = calendar(env);
    let offset = 0;
    let started = false;
    const now = () => Date.now()+offset;
    attachLocalPlant(server.httpServer,env,now);
    const timer = setInterval(() => {
      if (rehearsal && !started) return;
      dispatchOpenings(env,now()).catch(() => console.warn('No se pudo completar la tarea de avisos.'));
    },rehearsal ? 5000 : 60000);
    timer.unref();
    server.httpServer?.once('close',() => { clearInterval(timer); env.DB.close(); });
    server.middlewares.use(async (req,res,next) => {
      if (!req.url.startsWith('/api/')) return next();
      try {
        if (rehearsal && !started) {
          const initial = mode === 'ensayo' ? agenda.events.find(e => e.id==='modelos').opens - 30_000 :
            mode === 'martes' ? agenda.events.find(e => e.id==='vision').opens : agenda.program[0].starts;
          const saved = env.DB.prepare('SELECT offset_ms FROM rehearsal_clock WHERE id=1').bind().first();
          offset = saved?.offset_ms ?? initial - Date.now();
          setClock(initial);
          started = true;
        }
        const parts = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 6000) { res.writeHead(413); res.end(); return; }
          parts.push(chunk);
        }
        const protocol = req.socket.encrypted ? 'https' : 'http';
        const request = new Request(protocol+'://'+req.headers.host+req.url, {
          method:req.method,headers:req.headers,body:parts.length ? Buffer.concat(parts) : undefined
        });
        const response = rehearsal && new URL(request.url).pathname === '/api/simulation'
          ? await changeClock(request) : await handleApi(request,env,now(),Date.now());
        res.writeHead(response.status,Object.fromEntries(response.headers));
        res.end(await response.text());
      } catch { res.writeHead(503); res.end('Servicio local no disponible'); }
    });
    async function changeClock(request) {
      const reply = (body,status) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
      if (request.method !== 'POST' || request.headers.get('Origin') !== new URL(request.url).origin ||
        !request.headers.get('Content-Type')?.startsWith('application/json')) return reply({error:'Solicitud de ensayo inválida.'},400);
      const data = await request.json().catch(() => null);
      if (!Number.isInteger(data?.day) || data.day < 0 || data.day > 4 ||
        typeof data.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)) return reply({error:'Elige un día y una hora válidos.'},400);
      const [h,m] = data.time.split(':').map(Number);
      const target = instant(env.EVENT_MONDAY,data.day,h,m);
      setClock(target);
      return reply({now:target},200);
    }
    function setClock(target) {
      const previous = now();
      // Los intentos ya resueltos se conservan. Retroceder el reloj nunca amplía los 60 segundos.
      const cutoff = Math.max(previous,target);
      env.DB.prepare(`UPDATE attempts SET
        choice=CASE WHEN deadline<=? THEN -1 ELSE choice END,
        points=CASE WHEN deadline<=? THEN 0 ELSE NULL END,
        deadline=CASE WHEN deadline<=? THEN deadline ELSE MIN(deadline+?,?) END,
        started_at=started_at+?
        WHERE points IS NULL AND paused=0`).bind(cutoff,cutoff,cutoff,Math.min(0,target-previous),target+60_000,Math.min(0,target-previous)).run();
      offset = target - Date.now();
      env.DB.prepare('INSERT OR REPLACE INTO rehearsal_clock(id,offset_ms) VALUES(1,?)').bind(offset).run();
      env.clockRevision = Date.now();
    }
  }
  return { name:'anda-pilot-api', configureServer:configure, configurePreviewServer:configure };
}
