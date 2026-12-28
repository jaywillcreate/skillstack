// Progress. Games keep their own saves in this browser's storage; this file reads, copies and moves them.
// All versions of a game share one save, so an update or a rollback never starts anyone over.
// Before a save meets a different version, a copy is kept, in case that version can't read it.
const MINE = 'skillstack.', KEEP = 8;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(MINE + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(MINE + k, JSON.stringify(v)); return true; } catch { return false; } };

/** Keys named in the catalog, plus any this browser has seen the game write. */
export const keysOf = g => [...new Set([...(g.save?.keys || []), ...read('keys.' + g.id, [])])];
export function learn(g, key) {
  if (!key || key.startsWith(MINE) || keysOf(g).includes(key)) return;
  write('keys.' + g.id, [...read('keys.' + g.id, []), key]);
}
export function current(g) {
  const data = {};
  for (const k of keysOf(g)) { let v = null; try { v = localStorage.getItem(k); } catch { /* storage is off */ } if (v !== null) data[k] = v; }
  return Object.keys(data).length ? data : null;
}
export const copies = g => read('copies.' + g.id, []);
export function keepCopy(g, version, why) {
  const data = current(g);
  if (!data) return false;
  const list = copies(g);
  if (list[0] && JSON.stringify(list[0].data) === JSON.stringify(data)) return true;
  const at = new Date(Math.max(Date.now(), list[0] ? Date.parse(list[0].at) + 1 : 0)).toISOString(); // `at` names the copy, so it must be unique
  const next = [{ at, version, why, data }, ...list].slice(0, KEEP);
  while (next.length && !write('copies.' + g.id, next)) next.pop(); // storage full: let the oldest go
  return next.length > 0;
}
function put(g, data) {
  for (const k of keysOf(g)) if (!(k in data)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(data)) { learn(g, k); localStorage.setItem(k, v); }
}
export const lastVersion = g => read('last.' + g.id, null);
export function restore(g, at) {
  const c = copies(g).find(x => x.at === at);
  if (!c) return false;
  keepCopy(g, lastVersion(g), 'Before putting back an older copy');
  put(g, c.data);
  return true;
}
/** Called when a game is about to open. */
export function arriving(g, version) {
  const last = lastVersion(g);
  if (last && last !== version) keepCopy(g, last, `Before moving to version ${version}`);
  write('last.' + g.id, version);
  write('plays.' + g.id, read('plays.' + g.id, 0) + 1);
  write('seen.' + g.id, Date.now());
  navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear progress when space runs low
}
export function ticket(g) {
  const data = current(g);
  return data && { skillstack: 1, game: g.id, version: lastVersion(g), at: new Date().toISOString(), data };
}
const mark = g => { const s = JSON.stringify(current(g)); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
/** Remembers which progress is already safe in a ticket. */
export const ticketTaken = g => write('ticket.' + g.id, { mark: mark(g), plays: read('plays.' + g.id, 0) });
export const notNow = (g, days = 14) => write('later.' + g.id, Date.now() + days * 864e5);
/** True when a player has real progress, has come back a few times, and has no ticket for it. */
export function wantsTicket(g, now = Date.now()) {
  if (!current(g) || !(g.save?.show?.length ? progress(g).some(s => s.n > 0) : true) || read('later.' + g.id, 0) > now) return false;
  const t = read('ticket.' + g.id, null);
  return read('plays.' + g.id, 0) - (t?.plays || 0) >= 3 && t?.mark !== mark(g);
}
export function handIn(games, text) {
  let t; try { t = JSON.parse(text); } catch { throw new Error('That file is not a Skillstack ticket.'); }
  if (t?.skillstack !== 1 || typeof t.data !== 'object' || !t.data) throw new Error('That file is not a Skillstack ticket.');
  const g = games.find(x => x.id === t.game);
  if (!g) throw new Error('That ticket is for a game that is not here.');
  const e = Object.entries(t.data);
  if (!e.length || e.some(([k, v]) => typeof v !== 'string' || k.startsWith(MINE))) throw new Error('That ticket is damaged.');
  // A ticket may only touch this game's own saves.
  const theirs = games.filter(x => x !== g).flatMap(keysOf);
  if (e.some(([k]) => theirs.includes(k))) throw new Error('That ticket is damaged.');
  keepCopy(g, lastVersion(g), 'Before handing in a ticket');
  put(g, t.data);
  ticketTaken(g);
  return g;
}
/** The numbers worth showing, following the `save.show` list in the catalog. */
export function progress(g) {
  return (g.save?.show || []).map(s => ({ label: s.label, n: amount(s), of: s.of || null }));
}
/** Reads one number out of a save. */
function amount(s) {
  let v; try { v = JSON.parse(localStorage.getItem(s.key)); } catch { v = null; }
  for (const p of (s.path || '').split('.').filter(Boolean)) v = v?.[p];
  const list = v && typeof v === 'object' ? Object.values(v) : [];
  return s.as === 'count' ? list.length : s.as === 'filled' ? list.filter(Boolean).length : s.as === 'sum' ? list.reduce((a, b) => a + (Number(b) || 0), 0) : Number(v) || 0;
}
/** Milestones from the catalog. They are worked out from the save each time, so they always match it. */
export const stamps = g => (g.save?.stamps || []).map(s => ({ name: s.name, how: s.how, n: Math.min(amount(s), s.at), at: s.at, got: amount(s) >= s.at }));
/** The number that says the most about a game: the first one with an end to reach. */
export const lead = g => { const all = progress(g); return all.find(s => s.of) || all[0] || null; };
export const started = g => progress(g).some(s => s.n > 0);
export const lastPlayed = games => games.map(g => [read('seen.' + g.id, lastVersion(g) ? 1 : 0), g]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
/** Versions that came out since this player last opened the game, newest first. Empty for new players, and after going back to an older version. */
export function news(g) {
  const last = g.versions.findIndex(v => v.version === lastVersion(g)), live = g.versions.findIndex(v => v.version === g.live);
  return last > live && live >= 0 ? g.versions.slice(live, last) : [];
}
