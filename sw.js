// Guarda la "carcasa" de la app para que abra rápido; el tiempo y las cámaras siempre van en directo.
const C = 'menorca-v25', SHELL = ['./', 'index.html', 'app.js', 'data.js', 'i18n.js', 'iconos.js', 'astro.js', 'tiempo.js', 'plan.js', 'compartir.js', 'lugares.js', 'capas.js', 'collage.js', 'flujo.js', 'noche.js', 'galeria.js', 'viaje.js', 'planes.js', 'agenda.js', 'guia.js', 'about.js', 'icon.svg', 'manifest.json', 'media/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
