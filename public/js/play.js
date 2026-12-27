import { el, loadCatalog, pinned } from './catalog.js';
import { wordPath } from './block.js';
import { arriving, learn } from './saves.js';

const $ = id => document.getElementById(id), frame = $('frame'), q = new URLSearchParams(location.search);
const oops = (title, text) => { frame.classList.remove('shut'); frame.replaceChildren(el('div', { class: 'oops' }, el('h1', { style: 'font-size:64px' }, title), el('p', {}, text), el('a', { class: 'btn', href: '/' }, 'Back to the elevator'))); for (const b of ['restart', 'full']) $(b).hidden = true; };

try {
  const g = (await loadCatalog()).find(x => x.id === q.get('game')), want = q.get('v') || (g && (pinned(g) || g.live)), v = g?.versions.find(x => x.version === want);
  if (!g) oops('No such floor', 'That game is not in this building.');
  else if (!v) oops('That version is gone', `${g.title} has no version ${want}.`);
  else {
    const color = ['mint', 'lemon', 'violet', 'pink', 'sky'].includes(g.color) ? g.color : ['mint', 'lemon', 'violet', 'pink'][(g.floor - 1) % 4];
    document.title = `${g.title} on Skillstack`; $('name').textContent = g.title; $('back').href = '/#' + g.id; $('bar').classList.add('c-' + color);
    $('ver').textContent = v.version === g.live ? `Version ${v.version}` : `Version ${v.version}, older`;
    $('saved').textContent = 'Progress saves by itself';
    frame.style.setProperty('--next', `var(--${color})`);
    for (const s of frame.querySelectorAll('.door svg')) { s.setAttribute('viewBox', '0 0 100 160'); s.firstElementChild.setAttribute('d', wordPath(String(g.floor), 100, 160)); }
    arriving(g, v.version);

    const base = `/games/${g.id}/${v.version}/`, game = el('iframe', { title: g.title, allow: 'fullscreen; gamepad; autoplay', src: base + 'index.html' });
    const open = () => { frame.classList.remove('shut'); game.focus(); };
    game.addEventListener('load', () => setTimeout(open, 250)); setTimeout(open, 9000); // never trap anyone behind the doors
    frame.prepend(game);

    // The game writes its save, the browser tells this page. A new save key is remembered, so games never have to register.
    let t; addEventListener('storage', e => { if (!e.key || !e.url || !new URL(e.url).pathname.startsWith(base)) return; learn(g, e.key); $('saved').textContent = 'Progress saved'; clearTimeout(t); t = setTimeout(() => { $('saved').textContent = 'Progress saves by itself'; }, 2500); });
    $('restart').onclick = () => { frame.classList.add('shut'); setTimeout(() => game.contentWindow.location.reload(), 450); };
    if (!document.fullscreenEnabled) $('full').hidden = true;
    $('full').onclick = () => frame.requestFullscreen().then(() => game.focus(), () => {});
  }
} catch (e) { console.error(e); oops('The elevator is stuck', 'The game did not load. Check your connection, then reload the page.'); }
