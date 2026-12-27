import { castOf, day, digits, el, loadCatalog } from './catalog.js';
import { copies, current, handIn, keepCopy, lastVersion, progress, restore, ticket } from './saves.js';

const $ = id => document.getElementById(id), COLORS = ['mint', 'lemon', 'violet', 'pink', 'sky'];
let games = [], hush;
const say = t => { $('toast').textContent = t; clearTimeout(hush); hush = setTimeout(() => { $('toast').textContent = ''; }, 5000); };
const when = d => `${day(d)}, ${new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;

function take(g) {
  const t = ticket(g), a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(t)], { type: 'application/json' })), download: `skillstack-${g.id}-ticket.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Ticket downloaded. Hand it in on any device.');
}
function draw() {
  $('tickets').replaceChildren(...games.map(g => {
    const has = !!current(g), list = copies(g), stats = progress(g), color = COLORS.includes(g.color) ? g.color : COLORS[(g.floor - 1) % 4];
    return el('section', { class: `tile ticket fold c-${color}`, 'aria-label': g.title },
      el('header', {}, el('span', { class: 'sq' }, digits(g.floor)), el('h2', {}, g.title), el('span', { class: 'peek' }, castOf(g))),
      el('div', { class: 'in' },
        has ? stats.length ? stats.map(s => el('div', { class: 'stat' }, el('span', {}, s.label), el('b', {}, s.of ? `${s.n} of ${s.of}` : s.n.toLocaleString()))) : el('p', {}, 'Your progress is saved.') : el('p', {}, 'Nothing hangs here yet. Play the game, or hand in a ticket from another device.'),
        el('div', { class: 'acts' },
          el('button', { class: 'btn', type: 'button', disabled: !has, onclick: () => take(g) }, 'Take a ticket'),
          el('button', { class: 'btn line', type: 'button', onclick: () => $('pick').click() }, 'Hand in a ticket'),
          has && el('button', { class: 'link', type: 'button', onclick: () => { keepCopy(g, lastVersion(g), 'Kept by you') ? say('Copy kept.') : say('This browser has no room for a copy. Take a ticket instead.'); draw(); } }, 'Keep a copy here')),
        list.length > 0 && [el('h3', {}, 'Kept copies'), list.map(c => el('div', { class: 'copy' }, el('div', {}, c.why, el('small', {}, when(c.at) + (c.version ? `, version ${c.version}` : ''))), el('button', { class: 'link', type: 'button', 'aria-label': `Put back the copy from ${when(c.at)}`, onclick: () => { if (restore(g, c.at)) say('Put back. What you had is kept as a copy.'); draw(); } }, 'Put back')))]));
  }));
}
$('pick').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { if (f.size > 5e6) throw new Error('That file is not a Skillstack ticket.'); say(`${handIn(games, await f.text()).title} is back where you left it.`); } catch (x) { say(x.name === 'QuotaExceededError' ? 'This browser has no room for that ticket.' : x.message); }
  draw();
};
try { games = await loadCatalog(); draw(); addEventListener('storage', draw); } catch (e) { console.error(e); $('tickets').replaceChildren(el('p', { class: 'tile' }, 'The list of games did not load. Check your connection, then reload the page.')); }
