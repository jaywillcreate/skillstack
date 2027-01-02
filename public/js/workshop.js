import { day, el } from './catalog.js';
import { fromDrop, fromFiles } from './unpack.js';

const shop = document.getElementById('shop'), COLORS = ['mint', 'lemon', 'violet', 'pink', 'sky', 'orange'], MAX = 3 * 1024 * 1024;
let pass = '', cat = null, kind = '', pick = 0, note = null; // the pass lives only in this page: closing it signs you out

async function ask(body) {
  let r; try { r = await fetch('/api/workshop', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + pass }, body: JSON.stringify(body) }); } catch { throw new Error('The workshop did not answer. Check your connection.'); }
  const d = await r.json().catch(() => ({ error: 'The workshop did not answer properly. Try again.' }));
  if (!r.ok) { const e = new Error(d.error); e.signIn = d.signIn; e.status = r.status; throw e; }
  return d;
}
const b64 = bytes => new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = n; f.readAsDataURL(new Blob([bytes])); });
const upload = async bytes => (await ask({ do: 'upload', data: await b64(bytes) })).sha;
const size = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const goesLive = () => kind === 'local' ? 'Saved on this computer. Commit and push to put it online.' : 'Players get it as soon as Vercel finishes deploying.';

function gate(message, bad) {
  const box = el('input', { type: 'password', autocomplete: 'current-password', required: true }), say = el('p', { class: 'say' + (bad ? ' bad' : ''), role: 'status' }, message || '');
  const b = el('button', { class: 'btn' }, 'Sign in');
  shop.replaceChildren(el('form', { class: 'tile gate', onsubmit: async e => { e.preventDefault(); b.disabled = true; try { pass = (await ask({ do: 'sign-in', password: box.value })).pass; await look(); } catch (x) { gate(x.message, true); } } }, el('h2', {}, 'Owner only'), el('label', { class: 'f' }, 'Workshop password', box), say, b));
}
async function look() { const d = await ask({ do: 'look' }); cat = d.catalog; kind = d.kind; draw(); }
const failed = x => { if (x.signIn) return gate(x.message, true); note = { bad: true, text: x.message }; draw(); };

function versions(g) {
  return el('section', { class: 'tile' }, el('h2', {}, g.title), note && el('p', { class: 'say' + (note.bad ? ' bad' : ''), role: 'status', style: 'margin-bottom:14px' }, note.text),
    g.versions.map(v => el('div', { class: 'ver' }, el('span', { class: 'sq' }, v.version), el('div', {}, v.notes, el('small', {}, `${day(v.date)}, ${v.files} files, ${size(v.bytes)}`)),
      v.version === g.live ? el('span', { class: 'tag' }, 'Players get this') : el('button', { class: 'btn line', type: 'button', onclick: async e => { e.currentTarget.disabled = true; try { cat = (await ask({ do: 'switch', game: g.id, version: v.version })).catalog; note = { text: `Switched to ${v.version}. ${goesLive()}` }; draw(); } catch (x) { failed(x); } } }, 'Switch to this'))));
}
function adder(g) {
  let files = null, poster = null;
  const top = g?.versions[0]?.version.split('.').map(Number), field = (name, label, value = '', more = {}, hint) => el('label', { class: 'f' }, label, hint && el('small', {}, hint), el('input', { type: 'text', name, value, required: true, ...more }));
  const say = el('p', { class: 'say', role: 'status' }), tell = (t, bad) => { say.textContent = t; say.className = 'say' + (bad ? ' bad' : ''); };
  const seen = el('strong', {}, 'Drop a zip, a folder or an HTML file here'), one = el('input', { type: 'file', accept: '.zip,.html,.htm', hidden: true }), dir = el('input', { type: 'file', webkitdirectory: true, hidden: true });
  const got = async p => {
    tell(''); seen.textContent = 'Reading';
    try {
      files = await p; const big = files.find(f => f.bytes.length > MAX);
      if (big) throw new Error(`${big.path} is ${size(big.bytes.length)}. The workshop takes files up to 3 MB. Add this version from the terminal instead: npm run game`);
      seen.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'}, ${size(files.reduce((n, f) => n + f.bytes.length, 0))}`;
    } catch (x) { files = null; seen.textContent = 'Drop a zip, a folder or an HTML file here'; tell(x.message, true); }
  };
  one.onchange = () => one.files.length && got(fromFiles(one.files)); dir.onchange = () => dir.files.length && got(fromFiles(dir.files));
  const drop = el('div', { class: 'drop', ondragover: e => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'), ondrop: e => { e.preventDefault(); drop.classList.remove('over'); got(fromDrop(e.dataTransfer.items)); } }, seen, el('div', { class: 'acts' }, el('button', { class: 'btn line', type: 'button', onclick: () => one.click() }, 'Choose a file'), el('button', { class: 'btn line', type: 'button', onclick: () => dir.click() }, 'Choose a folder')), one, dir);
  const art = el('input', { type: 'file', accept: 'image/*' }), button = el('button', { class: 'btn' }, g ? 'Add version' : 'Add game');
  art.onchange = async () => { poster = null; if (!art.files[0]) return; try { const im = await createImageBitmap(art.files[0]), c = document.createElement('canvas'); c.width = 1600; c.height = 900; const s = Math.max(1600 / im.width, 900 / im.height); c.getContext('2d').drawImage(im, (1600 - im.width * s) / 2, (900 - im.height * s) / 2, im.width * s, im.height * s); const b = await new Promise(y => c.toBlob(y, 'image/webp', .86)); if (b?.type !== 'image/webp') throw 0; poster = new Uint8Array(await b.arrayBuffer()); } catch { tell('This browser could not turn that picture into a poster. Try Chrome or Edge.', true); } };
  return el('form', { class: 'tile c-' + (g ? 'pink' : 'violet'), onsubmit: async e => {
    e.preventDefault(); if (!files) return tell('Choose the game files first.', true);
    const d = new FormData(e.currentTarget), v = k => String(d.get(k) || '').trim();
    button.disabled = true;
    try {
      const list = []; let n = 0;
      const queue = [...files]; // four at a time keeps GitHub happy
      await Promise.all(Array.from({ length: 4 }, async () => { for (let f; (f = queue.shift());) { list.push({ path: f.path, size: f.bytes.length, sha: await upload(f.bytes) }); tell(`Sent ${++n} of ${files.length} files`); } }));
      list.sort((a, b) => a.path < b.path ? -1 : 1);
      const body = { do: 'publish', files: list, version: v('version'), notes: v('notes'), live: !g || d.has('live') };
      if (g) body.game = g.id; else body.newGame = { id: v('id'), title: v('title'), line: v('line'), kind: v('kind'), poster: poster && await upload(poster) };
      cat = (await ask(body)).catalog; if (!g) pick = cat.games.length - 1;
      note = { text: `Added ${body.version}. ${body.live ? goesLive() : 'Players stay on the current version until you switch.'}` }; draw();
    } catch (x) { button.disabled = false; if (x.signIn) return gate(x.message, true); tell(x.message, true); }
  } }, el('h2', {}, g ? 'Add a version' : 'Add a game'), drop,
    !g && [field('title', 'Title', '', { maxlength: 40 }), field('id', 'Web name', '', { pattern: '[a-z0-9]+(-[a-z0-9]+)*' }, 'Small letters, numbers and dashes, like moon-golf'), field('line', 'One sentence about it', '', { maxlength: 160 }), field('kind', 'Kind of game', '', { maxlength: 60, required: false }, 'For example: puzzle'), el('label', { class: 'f' }, 'Poster picture', art)],
    field('version', 'Version number', g ? `${top[0]}.${top[1] + 1}.0` : '1.0.0', { pattern: '\\d+\\.\\d+\\.\\d+', inputmode: 'decimal' }), field('notes', 'What changed', g ? '' : 'First version on Skillstack', { maxlength: 300 }, g && 'Players see this'),
    g && el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'live', checked: true }), 'Give it to players right away'), say, button);
}
function draw() {
  const g = cat.games[pick], c = (x, i) => COLORS.includes(x.color) ? x.color : COLORS[i % 4], to = i => () => { pick = i; note = null; draw(); };
  shop.replaceChildren(el('div', { class: 'tabs' }, cat.games.map((x, i) => el('button', { type: 'button', class: 'c-' + c(x, i), 'aria-pressed': String(i === pick), onclick: to(i) }, x.title)), el('button', { type: 'button', class: 'new', 'aria-pressed': String(!g), onclick: to(cat.games.length) }, 'Add a game')), el('div', { class: g ? 'shop' : 'gate' }, g && versions(g), adder(g)));
}
try { await look(); } catch (x) { x.status === 401 ? gate() : shop.replaceChildren(el('p', { class: 'tile say' }, x.message)); }
