#!/usr/bin/env node
// The site on your computer, workshop included. It only answers this computer.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workshop } from '../lib/workshop.mjs';
import { fsStore } from '../lib/store-fs.mjs';
import { fileList, sharePage } from '../lib/build.mjs';

const root = resolve(process.env.SKILLSTACK_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..')), pub = join(root, 'public');
const port = Number(process.env.PORT) || 4173, store = fsStore(root), PAGES = ['/play', '/coat-check', '/card', '/workshop'];
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8' };
const json = (res, status, body) => res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));

createServer(async (req, res) => {
  try {
    // Refuse other hosts and non-JSON posts, so a web page open in your browser can't reach the workshop.
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return json(res, 403, { error: 'Open this on localhost.' });
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/api/workshop') {
      if (req.method !== 'POST' || !(req.headers['content-type'] || '').startsWith('application/json')) return json(res, 415, { error: 'Send JSON.' });
      let n = 0; const parts = [];
      for await (const c of req) { if ((n += c.length) > 6e6) return json(res, 413, { error: 'Too big.' }); parts.push(c); }
      let body = null; try { body = JSON.parse(Buffer.concat(parts)); } catch { /* handled as empty */ }
      const r = await workshop({ body, store, password: null });
      return json(res, r.status, r.body);
    }
    // Vercel makes these when it deploys. Here they are made when asked for.
    const floor = path.match(/^\/floor\/([a-z0-9-]+)$/), list = path.match(/^\/built\/([a-z0-9-]+)-(\d+\.\d+\.\d+)\.json$/);
    if (floor || list) {
      const g = (await store.read()).catalog.games.find(x => x.id === (floor || list)[1]);
      if (floor && g) return res.writeHead(200, { 'content-type': TYPE['.html'], 'cache-control': 'no-cache' }).end(sharePage(await readFile(join(pub, 'index.html'), 'utf8'), g, `http://localhost:${port}`));
      if (list && g?.versions.some(v => v.version === list[2])) return json(res, 200, await fileList(root, g.id, list[2]));
    }
    let file = resolve(pub, '.' + (PAGES.includes(path) ? path + '.html' : path.endsWith('/') ? path + 'index.html' : path));
    let s = file.startsWith(pub + sep) ? await stat(file).catch(() => null) : null, status = 200;
    if (!s?.isFile()) { file = join(pub, '404.html'); s = await stat(file); status = 404; }
    // A .br file is stored packed and the browser unpacks it (vercel.json says the same for the live site).
    res.writeHead(status, { 'content-type': TYPE[extname(file).toLowerCase()] || 'application/octet-stream', ...(extname(file) === '.br' && { 'content-encoding': 'br' }), 'content-length': s.size, 'cache-control': status === 200 && /^\/games\/[^/]+\/\d+\.\d+\.\d+\//.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: 'The local site hit a problem.' }); else res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Skillstack is open at http://localhost:${port}\nWorkshop: http://localhost:${port}/workshop`));
