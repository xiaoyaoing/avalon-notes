const version = "b91beb543deadd"
const files = ["app.webmanifest","assets/index-BN9qwdhE.js","assets/index-DWZ3RcVF.css","avalon-qr.png","icon-192.png","icon-512.png","icon.svg","index.html","lights.svg","roles/assassin.png","roles/loyal.png","roles/merlin.png","roles/minion.png","roles/mordred.png","roles/morgana.png","roles/oberon.png","roles/percival.png","seat-me.png","snow.svg","winter.jpg"]
const root = self.registration.scope
const prefix = 'avalon-notes:' + root + ':'
const cacheName = prefix + version
const urls = files.map(file => new URL(file, root).href)
const home = new URL('index.html', root).href
const assets = new URL('assets/', root).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const store = await caches.open(cacheName)
    await store.addAll(urls.map(url => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    // A navigation handled by the previous worker can still be loading its
    // fingerprinted bundles when this worker claims the page.
    const older = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName)
    // An interrupted install can leave an empty cache behind.
    let keptPrevious = false
    for (const key of older.reverse()) {
      if (!keptPrevious && await caches.match(home, { cacheName: key })) keptPrevious = true
      else await caches.delete(key)
    }
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  const target = url.href === root ? home : url.href
  if (!urls.includes(target)) {
    if (target.startsWith(assets) && /\.(js|css)$/.test(target)) {
      event.respondWith(caches.match(target).then(saved => saved || fetch(event.request)))
    }
    return
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(event.request, { cache: 'no-cache', signal: AbortSignal.timeout?.(3500) })
        if (response.ok) return response
      } catch { /* Treat a stalled or offline connection as a request for the cached copy. */ }
    }
    return (await cache.match(target)) || fetch(event.request)
  })())
})
