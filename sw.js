// Guarda la "carcasa" de la app para que abra rÃ¡pido; el tiempo y las cÃ¡maras siempre van en directo.
const C = 'menorca-v5', SHELL = ['./', 'index.html', 'app.js', 'data.js', 'i18n.js', 'astro.js', 'plan.js', 'lugares.js', 'capas.js', 'flujo.js', 'noche.js', 'viaje.js', 'icon.svg', 'manifest.json', 'media/intro.jpg', 'media/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
