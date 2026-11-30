// Adaptador de desarrollo para ejecutar las mismas consultas de D1 en SQLite local.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { calendar } from './calendar.js';
import { handleApi } from './worker.js';
import { dispatchOpenings } from './push.js';

export function localDatabase(filename) {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec(readFileSync(new URL('./migrations/0001_pilot.sql',import.meta.url),'utf8'));
  return { close: () => sqlite.close(), prepare(sql) {
    const query = sqlite.prepare(sql);
    return { bind(...values) { return {
      run: () => ({ meta:query.run(...values) }), first: () => query.get(...values),
      all: () => ({ results:query.all(...values) })
    }; } };
  } };
}

export function pilotApi(settings, rehearsal) {
  function configure(server) {
    const dir = resolve('.anda-local');
    mkdirSync(dir,{recursive:true});
    const keys = resolve(dir,'vapid.json');
    const localKeys = existsSync(keys) ? JSON.parse(readFileSync(keys,'utf8')) : {};
    const env = { ...localKeys, ...settings, REHEARSAL:rehearsal, DB:localDatabase(resolve(dir,rehearsal ? 'ensayo.sqlite' : 'eventos.sqlite')) };
    if (rehearsal) env.EVENT_MONDAY = '2030-01-07';
    const agenda = calendar(env);
    let offset = 0;
    let started = false;
    const now = () => Date.now()+offset;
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
          offset = agenda.events.find(e => e.id==='modelos').opens - 30_000 - Date.now();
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
        const response = await handleApi(request,env,now());
        res.writeHead(response.status,Object.fromEntries(response.headers));
        res.end(await response.text());
      } catch { res.writeHead(503); res.end('Servicio local no disponible'); }
    });
  }
  return { name:'anda-pilot-api', configureServer:configure, configurePreviewServer:configure };
}
