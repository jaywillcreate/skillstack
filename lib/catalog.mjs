// The rules for the game catalog. Pure functions: they take a catalog and return a new one.
// The command line, the local workshop and the online workshop all go through here.

export const CATALOG = 'public/games/catalog.json';
export const versionDir = (id, v) => `public/games/${id}/${v}`;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

export class Refused extends Error {}
const refuse = m => { throw new Refused(m); };

export function compare(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
export const findGame = (cat, id) => cat.games.find(g => g.id === id) || refuse(`There is no game called "${id}".`);

function text(v, name, max, needed) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (needed && !s) refuse(`Add ${name}.`);
  if (s.length > max) refuse(`Shorten ${name} to ${max} characters.`);
  return s;
}

/** Only plain relative paths may be written, so an upload can never land outside its own version folder. */
export function safePath(p) {
  if (typeof p !== 'string' || !p || p.length > 240) refuse('A file in the upload has no usable name.');
  if (/[\\\x00-\x1f:*?"<>|]/.test(p) || p.startsWith('/')) refuse(`This file name can't be used: ${p}`);
  if (p.split('/').some(s => !s || s.startsWith('.') || s !== s.trim())) refuse(`This file name can't be used: ${p}`);
  return p;
}
export function checkFiles(files) {
  if (!Array.isArray(files) || !files.length) refuse('Choose the game files first.');
  if (files.length > 2000) refuse('That is more than 2,000 files. Pack the game into fewer files.');
  const seen = new Set();
  for (const f of files) {
    const k = safePath(f.path).toLowerCase();
    if (seen.has(k)) refuse(`Two files share the name ${f.path}.`);
    seen.add(k);
  }
  if (!files.some(f => f.path === 'index.html')) refuse('The game needs an index.html at the top level.');
  return files;
}

/** Adds a version. A version that exists is never overwritten: that is what makes switching back safe. */
export function addVersion(cat, id, { version, notes, files, live = true, date }) {
  const next = structuredClone(cat), g = findGame(next, id);
  if (!VERSION.test(version || '')) refuse('Write the version as three numbers, like 1.2.0.');
  if (g.versions.some(v => v.version === version)) refuse(`${g.title} already has a version ${version}. Pick a new number.`);
  checkFiles(files);
  g.versions.push({ version, date, notes: text(notes, 'a note on what changed', 300, true), files: files.length, bytes: files.reduce((n, f) => n + (f.size || 0), 0) });
  g.versions.sort((a, b) => compare(b.version, a.version));
  if (live || !g.live) g.live = version;
  return next;
}
export function setLive(cat, id, version) {
  const next = structuredClone(cat), g = findGame(next, id);
  if (!g.versions.some(v => v.version === version)) refuse(`${g.title} has no version ${version}.`);
  if (g.live === version) refuse(`Players already get version ${version}.`);
  g.live = version;
  return next;
}
export function addGame(cat, { id, title, line, kind, poster }) {
  if (!ID.test(id || '') || id.length > 50) refuse('Use small letters, numbers and dashes for the web name, like moon-golf.');
  if (cat.games.some(g => g.id === id)) refuse(`A game called "${id}" is already here.`);
  const next = structuredClone(cat);
  next.games.push({ id, title: text(title, 'a title', 40, true), line: text(line, 'a sentence about the game', 160, true), kind: text(kind, 'the kind of game', 60) || 'Game',
    poster: poster || null, posterAlt: '', focus: '50% 50%', controls: [], modes: [], save: { keys: [], show: [] }, live: null, versions: [] });
  return next;
}
export function checkCatalog(cat) {
  const bad = [], ids = new Set();
  for (const g of cat.games || []) {
    if (!ID.test(g.id)) bad.push(`${g.id}: unusable id`);
    if (ids.has(g.id)) bad.push(`${g.id}: listed twice`);
    ids.add(g.id);
    if (!g.versions.length) bad.push(`${g.id}: has no versions`);
    if (!g.versions.some(v => v.version === g.live)) bad.push(`${g.id}: current version ${g.live} is missing`);
    for (const v of g.versions) if (!VERSION.test(v.version)) bad.push(`${g.id}: bad version ${v.version}`);
    for (const s of g.save?.stamps || []) if (!s.name || !s.how || !g.save.keys?.includes(s.key) || !(s.at > 0) || !['count', 'filled', 'sum', 'number'].includes(s.as)) bad.push(`${g.id}: stamp "${s.name || 'without a name'}" needs name, how, as, at, and a key listed in save.keys`);
  }
  return bad;
}
export const print = cat => JSON.stringify(cat, null, 2) + '\n';
