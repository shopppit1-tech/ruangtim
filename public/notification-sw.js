// Penangan klik notifikasi untuk service worker Ruang Tim.
// Diimpor oleh service worker hasil generate Workbox (lihat vite.config.ts).
self.addEventListener('notificationclick', function (event) {
  event.notification.close()
  var targetUrl = (event.notification.data && event.notification.data.url) || self.registration.scope
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i]
        if ('focus' in client) {
          client.postMessage({ type: 'ruangtim-open-chat' })
          return client.focus()
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl)
      return undefined
    })
  )
})
