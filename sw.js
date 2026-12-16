const CACHE = 'bts-pagina-v1';
const LEAFLET = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    c.add(new Request('./', { cache: 'reload' })),
    ...LEAFLET.map(u => c.add(new Request(u, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })))
  ])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bts-pagina-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function pagina(req) {
  const c = await caches.open(CACHE);
  const red = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put('./', r.clone()); return r; });
  const espera = new Promise(ok => setTimeout(ok, 4000));
  try {
    const r = await Promise.race([red, espera]);
    if (r && r.ok) return r;
  } catch (e) {  }
  const guardada = await c.match('./');
  if (guardada) return guardada;
  return red;
}

async function libreria(req) {
  const c = await caches.open(CACHE), g = await c.match(req.url);
  if (g) return g;
  const r = await fetch(req);
  if (r && r.ok) c.put(req.url, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate' && new URL(req.url).origin === self.location.origin) { e.respondWith(pagina(req)); return; }
  if (LEAFLET.includes(req.url)) { e.respondWith(libreria(req)); return; }
});
