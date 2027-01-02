import { el, loadCatalog, pinned } from './catalog.js';
import { wordPath } from './block.js';
import { arriving, current, learn } from './saves.js';
import { takeTicket } from './ticket.js';
import { controls, sheet } from './controls.js';
import { isKept, keepOffline } from './app.js';

const $ = id => document.getElementById(id), frame = $('frame'), q = new URLSearchParams(location.search), COLORS = ['mint', 'lemon', 'violet', 'pink', 'sky', 'orange'];
const mb = n => (n / 1e6).toFixed(1);
const again = () => location.reload();
function oops(title, text, ...more) {
  frame.classList.remove('shut');
  frame.replaceChildren(el('div', { class: 'oops' }, el('h1', { style: 'font-size:64px' }, title), el('p', {}, text), el('div', { class: 'acts' }, more, el('a', { class: 'btn', href: $('back').getAttribute('href') }, 'Back to the elevator'))));
  for (const b of ['full', 'menu']) $(b).hidden = true;
}

/** Fetches what the game starts with, counting bytes. The browser keeps the files, so the game then opens from them. */
async function fetchStart(base, start, onBytes) {
  const queue = [...start];
  const one = async path => {
    let got = 0;
    const r = await fetch(base + path);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    if (!r.body) { onBytes((await r.arrayBuffer()).byteLength); return; }
    const read = r.body.getReader();
    try { for (;;) { const { done, value } = await read.read(); if (done) return; got += value.length; onBytes(value.length); } } catch (e) { onBytes(-got); throw e; }
  };
  await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = queue.shift());) await one(f[0]).catch(() => one(f[0])); })); // one more try each
}

/** Mature games say what is in them before anything loads. Asked once per visit, so the next person on a shared computer is asked too. */
function warn(g) {
  const key = 'skillstack.ok.' + g.id;
  try { if (sessionStorage.getItem(key)) return; } catch { /* ask */ }
  return new Promise(yes => {
    for (const b of ['full', 'menu']) $(b).hidden = true;
    const box = el('div', { class: 'crash', role: 'alertdialog', 'aria-labelledby': 'wt', 'aria-describedby': 'wd' }, el('span', { class: 'tag mature' }, 'Mature'), el('h2', { id: 'wt' }, 'Before you go in'), el('p', { id: 'wd' }, g.warning), el('p', {}, 'This game is meant for adults.'),
      el('div', { class: 'acts' }, el('a', { class: 'btn', href: $('back').getAttribute('href') }, 'Take me back'), el('button', { class: 'btn line', type: 'button', onclick: () => { try { sessionStorage.setItem(key, 1); } catch { /* asked again next time */ } box.remove(); $('menu').hidden = false; $('full').hidden = !document.fullscreenEnabled; yes(); } }, 'I am an adult, let me in')));
    frame.append(box); box.querySelector('a').focus();
  });
}

/** Watches the game from outside. Calls `broke` for failures a player would notice, not for every stray error. */
function watch(game, base, broke) {
  let seen = null, errors = [], done = false;
  const report = why => { if (!done) { done = true; broke(why); } };
  const attach = w => {
    seen = w.document; errors = []; done = false;
    const started = performance.now();
    w.addEventListener('error', e => {
      if (e.target?.tagName === 'SCRIPT') return report(`a file did not load: ${e.target.src}`);
      if (e.target !== w) return; // a missing picture is not a crash
      const now = performance.now(); errors = errors.filter(t => now - t < 4000); errors.push(now);
      if (now - started < 4000 && w.document.readyState !== 'complete') report(e.message); // broke while starting
      else if (errors.length >= 6) report(e.message); // broke on every frame
    }, true);
    w.addEventListener('webglcontextlost', e => { const c = e.target; setTimeout(() => { const g = c.isConnected && (c.getContext('webgl2') || c.getContext('webgl')); if (g?.isContextLost()) report('graphics stopped'); }, 4000); }, true);
  };
  // The game's window only exists once its page starts, and again after a restart.
  const t = setInterval(() => { try { const w = game.contentWindow; if (w && w.document !== seen && w.location.pathname.startsWith(base)) attach(w); } catch { /* the game moved to another site */ } }, 8);
  game.addEventListener('load', () => { clearInterval(t); try { if (game.contentWindow.document !== seen) attach(game.contentWindow); } catch { /* same */ } });
}

try {
  const g = (await loadCatalog()).find(x => x.id === q.get('game')), want = q.get('v') || (g && (pinned(g) || g.live)), v = g?.versions.find(x => x.version === want);
  if (g) $('back').href = '/floor/' + g.id;
  if (!g) oops('No such floor', 'That game is not in this building.');
  else if (!v) oops('That version is gone', `${g.title} has no version ${want}.`);
  else {
    const color = COLORS.includes(g.color) ? g.color : COLORS[(g.floor - 1) % 4], base = `/games/${g.id}/${v.version}/`;
    document.title = `${g.title} on Skillstack`; $('name').textContent = g.title; $('bar').classList.add('c-' + color);
    $('ver').textContent = v.version === g.live ? `Version ${v.version}` : `Version ${v.version}, older`;
    $('saved').textContent = 'Progress saves by itself';
    frame.style.setProperty('--next', `var(--${color})`);
    for (const s of frame.querySelectorAll('.door svg')) { s.setAttribute('viewBox', '0 0 100 160'); s.firstElementChild.setAttribute('d', wordPath(String(g.floor), 100, 160)); }

    if (g.turn) { $('turn').hidden = false; $('turn').querySelector('button').onclick = () => { $('turn').hidden = true; }; }

    if (g.warning) await warn(g);
    const game = el('iframe', { title: g.title, allow: 'fullscreen; gamepad; autoplay' });
    const load = $('load'), fill = load.querySelector('i'), says = load.querySelector('span');
    if (!navigator.onLine && !await isKept(g.id, v.version)) throw new Error('No connection, and this game is not kept on the device.');
    const list = await fetch(`/built/${g.id}-${v.version}.json`).then(r => r.ok ? r.json() : null); // a missing list is fine, no connection is not
    if (list) {
      const total = list.start.reduce((n, f) => n + f[1], 0) || 1;
      let got = 0, last = performance.now();
      load.hidden = false; says.textContent = `Loading ${g.title}`;
      const slow = setInterval(() => { if (performance.now() - last > 12000) says.replaceChildren('Your connection is slow. Still trying. ', el('button', { class: 'link', type: 'button', onclick: again }, 'Start over')); }, 2000);
      try {
        await fetchStart(base, list.start, n => { got += n; last = performance.now(); fill.style.width = Math.min(100, got / total * 100) + '%'; says.textContent = `Loading ${mb(Math.min(got, total))} of ${mb(total)} MB`; });
        says.textContent = `Starting ${g.title}`;
      } finally { clearInterval(slow); }
    }
    arriving(g, v.version); // only once the files are here, so a failed load never counts as a visit

    const open = () => { load.hidden = true; frame.classList.remove('shut'); if (!document.querySelector('dialog[open]')) game.focus(); };
    game.addEventListener('load', () => { setTimeout(open, 250); setTimeout(() => keepOffline(g.id, v.version), 6000); });
    setTimeout(open, 9000); // never trap anyone behind the doors

    const older = g.versions[g.versions.indexOf(v) + 1]?.version, other = v.version !== g.live ? g.live : older;
    const go = to => `/play?game=${g.id}` + (to === g.live ? '' : `&v=${to}`);
    watch(game, base, why => {
      console.warn('The game stopped:', why);
      open();
      const box = el('div', { class: 'crash', role: 'alertdialog', 'aria-label': 'The game stopped' }, el('h2', {}, 'The game stopped'), el('p', {}, 'Your saved progress is safe. Starting again usually fixes it.'),
        el('div', { class: 'acts' }, el('button', { class: 'btn', type: 'button', onclick: again }, 'Try again'), other && el('a', { class: 'btn line', href: go(other) }, v.version !== g.live ? `Play the current version, ${other}` : `Play version ${other}`), el('button', { class: 'link', type: 'button', onclick: () => { box.remove(); game.focus(); } }, 'Keep playing')));
      frame.querySelector('.crash')?.remove(); frame.append(box); box.querySelector('button').focus();
    });
    game.src = base + 'index.html';
    frame.prepend(game);

    // The game writes its save, the browser tells this page. A new save key is remembered, so games never have to register.
    let t; addEventListener('storage', e => { if (!e.key || !e.url || !new URL(e.url).pathname.startsWith(base)) return; learn(g, e.key); $('saved').textContent = 'Progress saved'; clearTimeout(t); t = setTimeout(() => { $('saved').textContent = 'Progress saves by itself'; }, 2500); });
    const full = () => frame.requestFullscreen().then(() => game.focus(), () => {});
    if (!document.fullscreenEnabled) $('full').hidden = true;
    $('full').onclick = full;
    $('menu').onclick = () => {
      const btn = (label, onclick, cls = 'btn line') => el('button', { class: cls, type: 'button', onclick }, label), help = controls(g);
      const save = current(g) && btn('Take a ticket', () => { if (takeTicket(g)) save.textContent = 'Ticket downloaded'; });
      const d = sheet(g.title, el('div', { class: 'menu' }, document.fullscreenEnabled && btn('Full screen', () => { d.close(); full(); }), save, btn('Restart', again), el('a', { class: 'btn line', href: $('back').getAttribute('href') }, 'Leave')), help && [el('h3', {}, 'Controls'), help]);
      const keep = d.querySelector('.done'); keep.textContent = 'Back to the game'; keep.focus();
      d.addEventListener('close', () => { if (!document.fullscreenElement) game.focus(); });
      // Games pause themselves when they lose focus. Some phones never move the focus, so say it outright.
      // Asked again while the menu is open, because games refuse to pause during a countdown.
      const hold = () => { try { game.contentWindow.dispatchEvent(new Event('blur')); } catch { /* still loading */ } }, every = setInterval(hold, 300);
      hold(); d.addEventListener('close', () => clearInterval(every));
    };
  }
} catch (e) {
  console.error(e);
  const retry = el('button', { class: 'btn', type: 'button', onclick: again }, 'Try again');
  if (navigator.onLine) oops('The game did not load', 'Part of it did not arrive. Your saved progress is safe.', retry);
  else {
    const ready = []; try { for (const g of await loadCatalog()) if (await isKept(g.id, pinned(g) || g.live)) ready.push(g); } catch { /* no catalog either */ }
    oops('You are offline', ready.length ? 'This game needs a connection. These are ready to play without one.' : 'This game needs a connection. Your saved progress is safe.', ready.map(g => el('a', { class: 'btn', href: `/play?game=${g.id}` }, g.title)), retry);
  }
}
