// Doppler Scrub service worker: keeps the app and its engine on the device, so after
// one visit the app works with the network off. It never sends anything anywhere.
//
// - The engine (Pyodide, numpy, scipy) sits under a versioned path, so it is cached
//   once and served from the cache from then on.
// - Everything else is fetched fresh when online, and served from the cache when not.
// - A video shared from another app (manifest share_target) arrives here as a POST to
//   /share. It is kept in the Cache API on this device and handed to /app.
const SHELL = 'shell-v1';               // bump when SHELL_FILES changes
const ENGINE = 'engine-pyodide-0.27.7'; // matches the folder name
const INBOX = 'share-inbox';
const SHELL_FILES = [
  '/', '/app', '/brand.css', '/pwa.js', '/field.js', '/landing.js', '/inspect.js', '/app.js',
  '/media.js', '/py-worker.js', '/scrub.py', '/manifest.webmanifest', '/icon-192.png',
  '/vendor/three-r128.min.js', '/vendor/mediabunny.min.mjs', '/vendor/fonts/fonts.css',
];
const ENGINE_FILES = [
  'pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json',
  'numpy-2.0.2-cp312-cp312-pyodide_2024_0_wasm32.whl',
  'scipy-1.14.1-cp312-cp312-pyodide_2024_0_wasm32.whl', 'openblas-0.3.26.zip',
].map((f) => `/vendor/pyodide-0.27.7/${f}`);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    // Each file on its own, so one failure doesn't stop the others.
    await Promise.all(SHELL_FILES.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = new Set([SHELL, ENGINE, INBOX]);
    for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

// The app asks for the whole engine once it has loaded, so a later offline run has every file.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-engine') return;
  e.waitUntil((async () => {
    const c = await caches.open(ENGINE);
    for (const u of ENGINE_FILES) if (!(await c.match(u))) await c.add(u).catch(() => {});
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.method === 'POST' && url.pathname === '/share') { e.respondWith(receiveShare(req)); return; }
  if (req.method !== 'GET' || url.pathname.startsWith('/_vercel/')) return;
  if (url.pathname.startsWith('/vendor/pyodide-')) { e.respondWith(cacheFirst(req, ENGINE)); return; }
  e.respondWith(networkFirst(req));
});

async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await c.put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  const c = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') await c.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await c.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    throw err;
  }
}

async function receiveShare(req) {
  const form = await req.formData();
  const file = form.getAll('media').find((f) => f && f.size);
  const c = await caches.open(INBOX);
  for (const k of await c.keys()) await c.delete(k);
  if (file) {
    await c.put('/__shared', new Response(file, { headers: {
      'content-type': file.type || 'application/octet-stream',
      'x-name': encodeURIComponent(file.name || 'shared-video'),
    } }));
  }
  return Response.redirect(file ? '/app?shared=1' : '/app', 303);
}
