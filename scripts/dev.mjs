#!/usr/bin/env node
// The site on your computer, workshop included. It only answers this computer.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workshop } from '../lib/workshop.mjs';
import { fsStore } from '../lib/store-fs.mjs';

const root = resolve(process.env.SKILLSTACK_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..')), pub = join(root, 'public');
const port = Number(process.env.PORT) || 4173, store = fsStore(root), PAGES = ['/play', '/coat-check', '/workshop'];
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8' };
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
    let file = resolve(pub, '.' + (PAGES.includes(path) ? path + '.html' : path.endsWith('/') ? path + 'index.html' : path));
    let s = file.startsWith(pub + sep) ? await stat(file).catch(() => null) : null, status = 200;
    if (!s?.isFile()) { file = join(pub, '404.html'); s = await stat(file); status = 404; }
    res.writeHead(status, { 'content-type': TYPE[extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': s.size, 'cache-control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: 'The local site hit a problem.' }); else res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Skillstack is open at http://localhost:${port}\nWorkshop: http://localhost:${port}/workshop`));
