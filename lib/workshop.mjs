// What the workshop can do. The same code answers online (api/workshop.js) and on your computer (scripts/dev.mjs).
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { addGame, addVersion, checkFiles, print, Refused, setLive, versionDir } from './catalog.mjs';

export const MAX_FILE = 3 * 1024 * 1024; // Vercel accepts requests up to 4.5 MB, and base64 adds a third
const HOURS = 2, SHA = /^[0-9a-f]{40}$/;
const hash = s => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const sign = (until, password) => createHmac('sha256', hash('skillstack workshop ' + password)).update(String(until)).digest('hex');

export function signIn(given, password, now = Date.now()) {
  if (!same(given ?? '', password)) return null;
  const until = now + HOURS * 3600e3;
  return `${until}.${sign(until, password)}`;
}
export function signedIn(pass, password, now = Date.now()) {
  const [until, mark] = String(pass || '').split('.');
  return Number(until) > now && same(mark, sign(until, password));
}

const reply = (status, body) => ({ status, body });

/** `password: null` means the local workshop, which only this computer can reach. */
export async function workshop({ body, pass, store, password, wait = ms => new Promise(r => setTimeout(r, ms)) }) {
  try {
    if (!body || typeof body !== 'object') return reply(400, { error: 'Nothing was sent.' });
    if (password !== null) {
      if (body.do === 'sign-in') {
        const p = signIn(body.password, password);
        if (p) return reply(200, { pass: p });
        await wait(1200); // slows guessing
        return reply(401, { error: 'That password is not right.' });
      }
      if (!signedIn(pass, password)) return reply(401, { error: 'Sign in again to carry on.', signIn: true });
    }
    if (body.do === 'look') return reply(200, { ...(await store.read()), kind: store.kind });
    if (body.do === 'upload') {
      if (typeof body.data !== 'string') return reply(400, { error: 'The file arrived empty.' });
      const bytes = Buffer.from(body.data, 'base64');
      if (bytes.length > MAX_FILE) return reply(413, { error: 'That file is over 3 MB.' });
      return reply(200, { sha: await store.hold(bytes) });
    }
    if (body.do === 'switch') {
      const { catalog, at } = await store.read(), next = setLive(catalog, body.game, body.version);
      await store.commit({ files: [], catalog: print(next), at, message: `${body.game}: switch players to ${body.version}` });
      return reply(200, { catalog: next });
    }
    if (body.do === 'publish') {
      let { catalog, at } = await store.read();
      const files = checkFiles(body.files).map(f => {
        if (!SHA.test(f.sha || '')) throw new Refused('An upload did not finish. Try again.');
        return { path: f.path, sha: f.sha, size: Math.max(0, Number(f.size) || 0) };
      });
      const out = [], id = body.newGame ? body.newGame.id : body.game;
      if (body.newGame) {
        const poster = SHA.test(body.newGame.poster || '') ? `/art/${id}.webp` : null;
        catalog = addGame(catalog, { ...body.newGame, poster });
        if (poster) out.push({ path: 'public' + poster, sha: body.newGame.poster });
      }
      const next = addVersion(catalog, id, { version: body.version, notes: body.notes, live: body.live !== false, files, date: new Date().toISOString().slice(0, 10) });
      out.push(...files.map(f => ({ path: `${versionDir(id, body.version)}/${f.path}`, sha: f.sha })));
      await store.commit({ files: out, catalog: print(next), at, message: `${id}: add version ${body.version}` });
      return reply(200, { catalog: next });
    }
    return reply(400, { error: 'The workshop does not know how to do that.' });
  } catch (e) {
    if (e instanceof Refused) return reply(400, { error: e.message });
    console.error(e);
    return reply(500, { error: 'Something broke while saving. Nothing changed for players. Try again.' });
  }
}
