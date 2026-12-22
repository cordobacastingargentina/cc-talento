// CC Talento v0.1 — permite instalar la app y abrirla con mala conexión.
// Siempre busca primero la versión nueva en internet. No guarda perfiles ni datos privados.
const CAJA = 'cct-v0.1';
const BASE = ['./', 'css/app.css', 'manifest.webmanifest', 'assets/logo-camara.png', 'assets/icono-192.png', 'fonts/poppins-latin-400-normal.woff2', 'fonts/poppins-latin-600-normal.woff2', 'fonts/poppins-latin-700-normal.woff2',
  'js/supabase.js', 'js/config.js', 'js/datos.js', 'js/base.js', 'js/publico.js', 'js/cuenta.js', 'js/admin.js', 'js/app.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('cct-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate';
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !pagina) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(e.request, copia)); } return r; })
    .catch(async () => (await caches.match(pagina ? './' : e.request)) || Response.error()));
});
