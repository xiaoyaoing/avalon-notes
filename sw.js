const version = "1100d3a8167759"
const files = ["app.webmanifest","assets/index-CWrDxy74.css","assets/index-D5QhBfYA.js","avalon-qr.png","icon-192.png","icon-512.png","icon.svg","index.html","lights.svg","snow.svg","winter.jpg"]
const root = self.registration.scope
const prefix = 'avalon-notes:' + root + ':'
const cacheName = prefix + version
const urls = files.map(file => new URL(file, root).href)
const home = new URL('index.html', root).href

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
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  const target = url.href === root ? home : url.href
  if (!urls.includes(target)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(event.request, { signal: AbortSignal.timeout(3500) })
        if (response.ok) return response
      } catch { /* Treat a stalled or offline connection as a request for the cached copy. */ }
    }
    return (await cache.match(target)) || fetch(event.request)
  })())
})
