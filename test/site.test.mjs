import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addVersion, setLive, safePath, compare, checkCatalog, print, CATALOG } from '../lib/catalog.mjs';
import { workshop, signIn, signedIn } from '../lib/workshop.mjs';
import { sharePage, startFiles } from '../lib/build.mjs';
import { fsStore } from '../lib/store-fs.mjs';
import { githubStore } from '../lib/store-github.mjs';

const cat = () => ({ games: [{ id: 'demo', title: 'Demo', live: '1.0.0', save: { keys: ['demo'] }, versions: [{ version: '1.0.0', date: '2026-01-01', notes: 'First', files: 1, bytes: 5 }] }] });
const files = [{ path: 'index.html', sha: 'a'.repeat(40), size: 5 }], date = '2026-01-02';
const PASSWORD = 'a long enough password';

test('an update goes live, and the old version stays', () => {
  const c = addVersion(cat(), 'demo', { version: '1.1.0', notes: 'New', files, date });
  assert.equal(c.games[0].live, '1.1.0');
  assert.deepEqual(c.games[0].versions.map(v => v.version), ['1.1.0', '1.0.0']);
  assert.equal(setLive(c, 'demo', '1.0.0').games[0].live, '1.0.0');
  assert.deepEqual(checkCatalog(c), []);
});
test('an update can wait', () => assert.equal(addVersion(cat(), 'demo', { version: '2.0.0', notes: 'x', files, date, live: false }).games[0].live, '1.0.0'));
test('a version is never overwritten', () => assert.throws(() => addVersion(cat(), 'demo', { version: '1.0.0', notes: 'x', files, date }), /already has/));
test('bad input is refused', () => {
  assert.throws(() => addVersion(cat(), 'demo', { version: '1.1', notes: 'x', files, date }));
  assert.throws(() => addVersion(cat(), 'demo', { version: '1.1.0', notes: '', files, date }));
  assert.throws(() => addVersion(cat(), 'demo', { version: '1.1.0', notes: 'x', files: [{ path: 'a.js' }], date }), /index\.html/);
  assert.throws(() => setLive(cat(), 'demo', '9.9.9'));
  for (const p of ['../x', '/etc/passwd', 'a/../../b', 'a\\b', '.env', 'a/.git/x', '', 'a//b', 'x\0']) assert.throws(() => safePath(p), undefined, p);
  assert.equal(safePath('art/My pic (1).webp'), 'art/My pic (1).webp');
});
test('versions sort by number, not by letter', () => assert.ok(compare('1.10.0', '1.9.0') > 0));

test('sign-in passes expire and cannot be forged', () => {
  const p = signIn(PASSWORD, PASSWORD, 1000);
  assert.ok(signedIn(p, PASSWORD, 2000));
  assert.ok(!signedIn(p, PASSWORD, 1000 + 3 * 3600e3));
  assert.ok(!signedIn(p, 'another password here'));
  assert.ok(!signedIn(p.replace(/^\d+/, '99999999999999'), PASSWORD));
  assert.ok(!signedIn('', PASSWORD));
  assert.equal(signIn('wrong', PASSWORD), null);
});
test('nothing works online without signing in', async () => {
  const store = { read() { throw new Error('reached the store'); } };
  for (const d of ['look', 'upload', 'switch', 'publish']) assert.equal((await workshop({ body: { do: d }, store, password: PASSWORD })).status, 401);
  assert.equal((await workshop({ body: { do: 'sign-in', password: 'no' }, store, password: PASSWORD, wait: async () => {} })).status, 401);
});

async function site() {
  const root = await mkdtemp(join(tmpdir(), 'skillstack-'));
  await mkdir(join(root, 'public/games/demo/1.0.0'), { recursive: true });
  await writeFile(join(root, CATALOG), print(cat()));
  return root;
}
test('publish and switch back on disk', async () => {
  const root = await site(), store = fsStore(root), go = body => workshop({ body, store, password: null });
  const { sha } = (await go({ do: 'upload', data: Buffer.from('hello').toString('base64') })).body;
  const r = await go({ do: 'publish', game: 'demo', version: '1.1.0', notes: 'New', files: [{ path: 'index.html', sha, size: 5 }, { path: 'js/a.js', sha, size: 5 }] });
  assert.equal(r.status, 200, r.body.error);
  assert.equal(await readFile(join(root, 'public/games/demo/1.1.0/js/a.js'), 'utf8'), 'hello');
  assert.equal((await go({ do: 'switch', game: 'demo', version: '1.0.0' })).body.catalog.games[0].live, '1.0.0');
  await access(join(root, 'public/games/demo/1.1.0/index.html'));
  assert.equal((await go({ do: 'publish', game: 'demo', version: '1.2.0', notes: 'x', files: [{ path: '../../../x', sha, size: 1 }, { path: 'index.html', sha, size: 1 }] })).status, 400);
});
test('publish to GitHub is one commit on top of what was read', async () => {
  const calls = [], answer = { 'git/ref/heads/main': { object: { sha: 'HEAD' } }, 'git/commits/HEAD': { tree: { sha: 'BASE' } }, 'git/trees': { sha: 'TREE' }, 'git/commits': { sha: 'NEW' }, 'git/refs/heads/main': {} };
  answer[`contents/${CATALOG}?ref=HEAD`] = { content: Buffer.from(print(cat())).toString('base64') };
  const fetch = async (url, o) => { const p = url.split('/repos/me/site/')[1]; calls.push([o.method, p, o.body && JSON.parse(o.body)]); return { ok: true, json: async () => answer[p] }; };
  const r = await workshop({ body: { do: 'publish', game: 'demo', version: '1.1.0', notes: 'New', files }, pass: signIn(PASSWORD, PASSWORD), password: PASSWORD, store: githubStore({ repo: 'me/site', token: 't', fetch }) });
  assert.equal(r.status, 200, r.body.error);
  const tree = calls.find(c => c[1] === 'git/trees')[2];
  assert.equal(tree.base_tree, 'BASE');
  assert.deepEqual(tree.tree.map(t => t.path), ['public/games/demo/1.1.0/index.html', CATALOG]);
  assert.deepEqual(calls.find(c => c[1] === 'git/commits')[2].parents, ['HEAD']);
  assert.deepEqual(calls.at(-1), ['PATCH', 'git/refs/heads/main', { sha: 'NEW', force: false }]);
});
test('the online workshop is off until it is set up', async () => {
  for (const k of ['WORKSHOP_PASSWORD', 'GITHUB_TOKEN', 'GITHUB_REPO']) delete process.env[k];
  const { POST } = await import('../api/workshop.js');
  assert.equal((await POST(new Request('http://x/api/workshop', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }))).status, 503);
});

test('loading lists what the first page asks for, and only that', () => {
  const html = '<link rel="stylesheet" href="./s.css"><link rel="icon" href="i.png"><script src="js/a.js"></script><script src=\'https://cdn.example/x.js\'></script><!-- <script src="old.js"></script> --><script>1</script>';
  const files = [['index.html', 9], ['s.css', 1], ['i.png', 2], ['js/a.js', 3], ['old.js', 4], ['late.js', 5]];
  assert.deepEqual(startFiles(html, files), [['index.html', 9], ['s.css', 1], ['js/a.js', 3]]);
});
test('a shared floor shows its own game, safely', async () => {
  const home = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const page = sharePage(home, { id: 'demo', title: 'A "B" <C> $& D', line: 'Fun', poster: '/art/demo.webp' }, 'https://x.test');
  assert.match(page, /<title>A &quot;B&quot; &lt;C&gt; \$&amp; D on Skillstack<\/title>/);
  assert.match(page, /og:image" content="https:\/\/x\.test\/art\/demo\.webp"/);
  assert.match(page, /og:url" content="https:\/\/x\.test\/floor\/demo"/);
  assert.match(sharePage(home, null, 'https://x.test'), /art\/share\/skillstack\.jpg/);
});
test('the ticket reminder waits for real progress, and stops once it is safe', async () => {
  globalThis.localStorage = new Store();
  const s = await import('../public/js/saves.js'), g = { id: 'demo', save: { keys: ['demo'], show: [{ label: 'Level', key: 'demo', path: 'level', as: 'number' }] } };
  const play = n => { for (let i = 0; i < n; i++) s.arriving(g, '1.0.0'); };
  play(3); localStorage.setItem('demo', '{"level":0}'); assert.equal(s.wantsTicket(g), false);
  localStorage.setItem('demo', '{"level":2}'); assert.equal(s.wantsTicket(g), true);
  s.notNow(g); assert.equal(s.wantsTicket(g), false); assert.equal(s.wantsTicket(g, Date.now() + 15 * 864e5), true);
  s.ticketTaken(g); play(3); assert.equal(s.wantsTicket(g, Date.now() + 15 * 864e5), false);
  localStorage.setItem('demo', '{"level":3}'); assert.equal(s.wantsTicket(g, Date.now() + 15 * 864e5), true);
});

test('news shows what came out since the last visit, and never to new players', async () => {
  globalThis.localStorage = new Store();
  const s = await import('../public/js/saves.js'), v = n => ({ version: n, notes: n }), g = { id: 'demo', live: '1.2.0', versions: [v('2.0.0'), v('1.2.0'), v('1.1.0'), v('1.0.0')], save: { keys: ['demo'] } };
  assert.deepEqual(s.news(g), []);
  s.arriving(g, '1.0.0'); assert.deepEqual(s.news(g).map(x => x.version), ['1.2.0', '1.1.0']);
  s.arriving(g, '1.2.0'); assert.deepEqual(s.news(g), []);
  assert.deepEqual(s.news({ ...g, live: '1.0.0' }), []);
});
test('stamps follow the save, and the last game played comes first', async () => {
  globalThis.localStorage = new Store();
  const s = await import('../public/js/saves.js'), g = { id: 'demo', save: { keys: ['demo'], stamps: [{ name: 'A', how: 'a', key: 'demo', path: 'stars', as: 'filled', at: 2 }] } }, h = { id: 'other' };
  assert.equal(s.stamps(g)[0].got, false); assert.equal(s.lastPlayed([g, h]), null);
  localStorage.setItem('demo', '{"stars":[1,0,3,1]}'); assert.deepEqual(s.stamps(g)[0], { name: 'A', how: 'a', n: 2, at: 2, got: true });
  s.arriving(h, '1.0.0'); assert.equal(s.lastPlayed([g, h]), h);
  const c = cat(); c.games[0].save.stamps = [{ name: 'A', how: 'a', key: 'nope', as: 'count', at: 1 }]; assert.equal(checkCatalog(c).length, 1);
});

// A stand-in for the browser's storage, to test the save rules.
class Store { m = new Map(); getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
test('progress numbers follow the catalog', async () => {
  globalThis.localStorage = new Store();
  const { progress } = await import('../public/js/saves.js');
  localStorage.setItem('k', '{"stars":[3,2,0,0],"done":[1,2],"best":{"run":7}}');
  const show = [['stars', 'filled'], ['stars', 'sum'], ['done', 'count'], ['best.run', 'number'], ['gone', 'sum']].map(([path, as]) => ({ label: path, key: 'k', path, as }));
  assert.deepEqual(progress({ save: { show } }).map(s => s.n), [2, 5, 2, 7, 0]);
});
test('progress survives an update, a rollback and a bad version', async () => {
  globalThis.localStorage = new Store();
  const s = await import('../public/js/saves.js'), g = cat().games[0], other = { id: 'other', title: 'Other', save: { keys: ['other'] } };
  s.arriving(g, '1.0.0'); localStorage.setItem('demo', '{"level":5}');
  s.arriving(g, '1.1.0');
  assert.equal(localStorage.getItem('demo'), '{"level":5}');
  assert.equal(s.copies(g).length, 1);
  localStorage.setItem('demo', 'broken by 1.1.0');
  s.arriving(g, '1.0.0');
  assert.ok(s.restore(g, s.copies(g).at(-1).at));
  assert.equal(localStorage.getItem('demo'), '{"level":5}');
  const t = JSON.stringify(s.ticket(g));
  localStorage.removeItem('demo');
  assert.equal(s.handIn([g, other], t).id, 'demo');
  assert.equal(localStorage.getItem('demo'), '{"level":5}');
  s.learn(g, 'demo2'); localStorage.setItem('demo2', '1');
  assert.deepEqual(Object.keys(s.current(g)), ['demo', 'demo2']);
  for (const data of [{ other: 'x' }, { 'skillstack.pin.demo': 'x' }, { demo: 5 }, {}]) assert.throws(() => s.handIn([g, other], JSON.stringify({ skillstack: 1, game: 'demo', data })));
  assert.throws(() => s.handIn([g], 'nonsense'));
});
