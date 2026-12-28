// Notificaciones push del panel del árbitro. Lo importa el service worker de la app
// (vite.config.js → workbox.importScripts). El back manda { titulo, cuerpo, url }.

self.addEventListener('push', (evento) => {
  let datos = {}
  try {
    datos = evento.data ? evento.data.json() : {}
  } catch {
    datos = { cuerpo: evento.data ? evento.data.text() : '' }
  }

  const titulo = datos.titulo || 'AAAB'
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: datos.cuerpo || '',
      icon: '/android-chrome-192x192.png',
      badge: '/android-chrome-192x192.png',
      lang: 'es',
      data: { url: datos.url || '/panel-arbitro' }
    })
  )
})

// Al tocar la notificación: si la app ya está abierta se lleva a esa pantalla; si no, se abre
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const destino = new URL(evento.notification.data?.url || '/panel-arbitro', self.location.origin).href

  evento.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const abierta = ventanas.find(v => new URL(v.url).origin === self.location.origin)
    if (abierta) {
      try {
        await abierta.focus()
        return await abierta.navigate(destino)
      } catch {
        // El celular no deja mover esa ventana (o todavía no la maneja esta versión de la app): se abre aparte
      }
    }
    return self.clients.openWindow(destino)
  })())
})
