import { castOf, digits, el, loadCatalog, nameOf, pinned } from './catalog.js';
import { progress, stamps, started } from './saves.js';
import './app.js';

const $ = id => document.getElementById(id), COLORS = ['mint', 'lemon', 'violet', 'pink', 'sky', 'orange'], TILT = [-7, 5, -3, 8, -5, 4];
const tick = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 34 34'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M3 18L9 12L15 18L27 5L32 10L15 29Z'); p.setAttribute('fill', 'currentColor'); s.append(p); return s; };
let games = [];
function draw() {
  const all = games.flatMap(stamps), got = all.filter(s => s.got).length, played = games.filter(started).length;
  $('sum').hidden = false;
  $('sum').replaceChildren(el('div', { class: 'num' }, digits(got), el('i', {}, '/' + all.length)), el('p', {}, el('b', {}, 'Stamps collected.'), ` ${played ? `You have progress in ${played} of ${games.length} games.` : 'Play any game and your first stamps show up here.'}`));
  $('cards').replaceChildren(...games.map(g => {
    const color = COLORS.includes(g.color) ? g.color : COLORS[(g.floor - 1) % 4], on = started(g), p = pinned(g), list = stamps(g);
    return el('section', { class: `tile ticket fold c-${color}`, 'aria-label': g.title },
      el('header', {}, el('span', { class: 'sq' }, digits(g.floor)), el('h2', {}, nameOf(g)), el('span', { class: 'peek' }, castOf(g))),
      el('div', { class: 'in' },
        on ? progress(g).map(s => el('div', { class: 'stat' }, el('span', {}, s.label), el('b', {}, s.of ? `${s.n} of ${s.of}` : s.n.toLocaleString()))) : el('p', {}, 'Not started yet.'),
        list.length > 0 && el('div', { class: 'stamps', role: 'list' }, list.map((s, i) => el('div', { class: 'stamp' + (s.got ? ' got' : ''), role: 'listitem', style: `--tilt:${TILT[i % TILT.length]}deg` }, el('span', {}, s.got ? [tick(), el('b', { class: 'sr' }, 'Collected')] : s.at > 1 ? `${s.n}/${s.at}` : ''), s.name, el('small', {}, s.how)))),
        el('div', { class: 'acts' }, el('a', { class: 'btn', href: `/play?game=${g.id}${p ? `&v=${p}` : ''}` }, on ? 'Continue' : 'Play'))));
  }));
}
try { games = await loadCatalog(); draw(); addEventListener('storage', draw); addEventListener('pageshow', e => { if (e.persisted) draw(); }); } catch (e) { console.error(e); $('cards').replaceChildren(el('p', { class: 'tile' }, 'The list of games did not load. Check your connection, then reload the page.')); }
