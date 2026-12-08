// La red sigue sirviendo el juego. Este worker gestiona exclusivamente Web Push.
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    const data = event.data?.json();
    if (!Array.isArray(data?.events)) return;
    const active = data.events.filter(e => typeof e.title === 'string' && e.closes > Date.now());
    if (!active.length) return;
    const names = active.map(e => e.title).join(' y ');
    await self.registration.showNotification('ANDA · Actividad abierta', {
      body:names + (active.length === 1 && active[0].id !== 'final' ? ' · Cierra a las 22:00' :
        active.length === 1 ? ' · Final hasta el viernes a las 23:59. Desempate hasta el jueves a las 23:59.' :
          ' · Misión 3 hasta las 22:00 del jueves. Final hasta las 23:59 del viernes; desempate hasta las 23:59 del jueves.'),
      icon:'/icon-192.png',tag:'anda-'+data.edition+'-'+data.opening,
      data:{ edition:data.edition, event:active.length===1 ? active[0].id : '' }
    });
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const { edition, event:id } = event.notification.data;
    const url = new URL('/',self.location.origin);
    url.searchParams.set('agenda',edition);
    if (id) url.searchParams.set('evento',id);
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab = windows.find(c => new URL(c.url).pathname==='/');
    if (tab) { await tab.focus(); tab.postMessage({ type:'open-agenda', edition, id }); }
    else await self.clients.openWindow(url.href);
  })());
});
