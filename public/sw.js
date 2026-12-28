// Keeps Skillstack opening without a connection. Pages always come from the network when there is one, so updates arrive as before.
// A game's files never change within a version, so a kept game is served from the device.
const SHELL = 'shell-2', BIG = 15e6;
const PAGES = ['/', '/play', '/coat-check', '/card'], BASICS = [...PAGES, '/css/site.css', '/favicon.svg', '/fonts/squada.woff2', '/fonts/atkinson.woff2', '/games/catalog.json', '/manifest.webmanifest', ...['app', 'block', 'card', 'catalog', 'coat-check', 'controls', 'home', 'play', 'saves', 'ticket'].map(n => `/js/${n}.js`)];
const good = r => r && r.ok && !r.redirected && r.type === 'basic' && r.status === 200;
const inGame = p => p.match(/^\/games\/([^/]+)\/(\d+\.\d+\.\d+)\//);

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.all(BASICS.map(async u => { try { const r = await fetch(u, { cache: 'reload' }); if (good(r)) await c.put(u, r); } catch { /* picked up on a later visit */ } }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('shell-') && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

const pageKey = p => p.startsWith('/floor/') ? '/' : p;
async function shell(req, url) {
  const key = req.mode === 'navigate' ? pageKey(url.pathname) : url.pathname, c = await caches.open(SHELL);
  try {
    const r = await fetch(req);
    if (good(r) && !(req.mode === 'navigate' && url.pathname.startsWith('/floor/'))) c.put(key, r.clone()).catch(() => {});
    return r;
  } catch (x) { const kept = await c.match(key) || (key.startsWith('/built/') && await caches.match(key)); if (kept) return kept; throw x; }
}
async function gameFile(req, [, id, version], path) {
  const name = `game:${id}:${version}`;
  if (await caches.has(name)) { const kept = await (await caches.open(name)).match(path); if (kept) return kept; }
  return fetch(req);
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/workshop' || e.request.headers.has('range')) return;
  const g = inGame(url.pathname);
  e.respondWith(g ? gameFile(e.request, g, decodeURI(url.pathname)) : shell(e.request, url));
});

let busy = Promise.resolve();
async function keep({ id, version }) {
  if (!/^[a-z0-9-]+$/.test(id) || !/^\d+\.\d+\.\d+$/.test(version)) return;
  const listUrl = `/built/${id}-${version}.json`, r = await fetch(listUrl);
  if (!good(r)) return;
  const list = await r.clone().json();
  if (list.bytes > BIG) return;
  const name = `game:${id}:${version}`, c = await caches.open(name);
  if (await c.match(listUrl)) return;
  try {
    for (const f of list.files) { const p = `/games/${id}/${version}/${f}`; if (await c.match(p)) continue; const x = await fetch(encodeURI(p)); if (!good(x)) throw new Error(p); await c.put(p, x); }
    await c.put(listUrl, r); // last, so its presence means the game is complete
    for (const k of await caches.keys()) if (k.startsWith(`game:${id}:`) && k !== name) await caches.delete(k);
  } catch { await caches.delete(name); }
}
self.addEventListener('message', e => { if (e.data?.keep) { busy = busy.then(() => keep(e.data.keep)).catch(() => {}); e.waitUntil(busy); } });
