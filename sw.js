const CACHE = 'doctor-x-japanese-v24';
const CORE = ['./doctor-200.js', './doctor-s4-preview.js?v=2', './narration.js?v=13', './narration.css?v=13', './courses.js', './travel.js', './travel.svg', './unit.js', './plane.svg', './doctor-more.js', './common-words.js', './word-levels.js', './words.js', './words.css', './full-script.js', './full-script.css', './study.css', './cafe.jpg', './doctor-x.jpg', './', './index.html', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.map(path => new Request(path, {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all(['doctor-x-japanese-v6', 'doctor-x-japanese-v7', 'doctor-x-japanese-v8', 'doctor-x-japanese-v9', 'doctor-x-japanese-v10', 'doctor-x-japanese-v11', 'doctor-x-japanese-v12', 'doctor-x-japanese-v13', 'doctor-x-japanese-v14', 'doctor-x-japanese-v15', 'doctor-x-japanese-v16', 'doctor-x-japanese-v17', 'doctor-x-japanese-v18', 'doctor-x-japanese-v19', 'doctor-x-japanese-v20', 'doctor-x-japanese-v21', 'doctor-x-japanese-v22', 'doctor-x-japanese-v23'].map(name => caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode !== 'navigate') return (await cache.match(request)) || fetch(request);
    let page;
    try {
      page = await fetch(request, {cache:'no-store'});
    } catch {
      return (await cache.match('./')) || Response.error();
    }
    if (page.ok) await cache.put('./', page.clone()).catch(() => {});
    return page;
  })());
});
