import { calm, castOf, day, digits, el, loadCatalog, nameOf, pin, pinned } from './catalog.js';
import { wordPath } from './block.js';
import { lastPlayed, lead, news, notNow, progress, started, wantsTicket } from './saves.js';
import { controls } from './controls.js';
import { takeTicket } from './ticket.js';
import { installButton, isKept } from './app.js';

const $ = id => document.getElementById(id), cab = $('cab'), shaft = $('shaft'), giant = shaft.querySelector('.giant'), COLORS = ['mint', 'lemon', 'violet', 'pink', 'sky', 'orange'];
const wait = ms => new Promise(r => setTimeout(r, ms)), svg = (t, a) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) n.setAttribute(k, a[k]); return n; };
let floors = [], at = 0, busy = false, queued = null, grow = 1, raf = 0;

const color = f => COLORS.includes(f.color) ? f.color : COLORS[(f.floor - 1) % 4];
const versionFor = g => pinned(g) || g.live;
const playUrl = (g, v = versionFor(g)) => `/play?game=${g.id}` + (v === g.live ? '' : `&v=${v}`);

function letters() {
  const w = giant.clientWidth, h = giant.clientHeight, f = floors[at];
  giant.setAttribute('viewBox', `0 0 ${w} ${h}`);
  giant.firstElementChild.setAttribute('d', f?.cast || !f?.poster ? wordPath(f?.title || '', w, h, { grow, lead: Math.max(10, h * .03), mid: f?.cast ? .34 : .5 }) : '');
}
function stretch(from, to, ms) {
  cancelAnimationFrame(raf);
  if (calm()) { grow = to; return letters(); }
  const t0 = performance.now(), step = t => { const q = Math.min(1, (t - t0) / ms), e = 1 - (1 - q) ** 3; grow = from + (to - from) * e; letters(); if (q < 1) raf = requestAnimationFrame(step); };
  grow = from; letters(); raf = requestAnimationFrame(step);
}
function doorNumber(f) {
  for (const s of cab.querySelectorAll('.door svg')) { s.setAttribute('viewBox', '0 0 100 160'); s.firstElementChild.setAttribute('d', wordPath(String(f.floor), 100, 160)); }
  cab.style.setProperty('--next', `var(--${color(f)})`);
}
function scene(f) {
  cab.className = cab.className.replace(/c-\w+/, 'c-' + color(f));
  const box = $('scene');
  if (f.cast) box.replaceChildren(castOf(f, 'hop' + (f.cast.ratio > 1.5 ? ' wide' : '')));
  else if (f.poster) box.replaceChildren(el('img', { class: 'poster', src: f.poster, alt: f.posterAlt || f.title, style: `object-position:${f.focus || '50% 50%'}` }));
  else box.replaceChildren();
  const go = $('go');
  if (f.vacant) { go.removeAttribute('href'); go.className = 'go off'; go.textContent = 'Opening one day'; }
  else { const p = pinned(f); go.href = playUrl(f); go.className = 'go'; const s = started(f) && lead(f), note = p ? `Version ${p}, your choice` : s && s.n ? `${s.label}: ${s.n.toLocaleString()}${s.of ? ` of ${s.of}` : ''}` : ''; go.replaceChildren((started(f) ? 'Continue ' : 'Play ') + f.title, ...(note ? [el('small', {}, note)] : [])); }
}
/** An update is only news to someone who gets it, so not to players who chose another version. */
const fresh = f => !f.vacant && !pinned(f) && news(f).length > 0;
/** The floor buttons: a sign with the game's logo above a keypad. Floors that don't fit go on more pages, so the building can keep growing. */
let page = 0, perPage = 0;
function sign(f) {
  const box = $('floors').querySelector('.sign'); if (!box) return;
  box.className = 'sign c-' + color(f); box.replaceChildren(...[f.vacant ? el('span', { class: 'sq' }, 'Vacant') : nameOf(f), fresh(f) && el('i', { class: 'tag' }, 'New')].filter(Boolean));
}
function fitKeys() {
  const box = $('floors'), st = getComputedStyle(box), k = parseFloat(st.getPropertyValue('--k')) || 48, g = parseFloat(st.rowGap) || 8, w = box.clientWidth - parseFloat(st.paddingLeft) * 2, h = box.clientHeight - parseFloat(st.paddingTop) * 2;
  const cols = Math.max(4, Math.floor((w + g) / (k + g))), sg = box.querySelector('.sign'), room = h - (sg && sg.offsetParent ? 60 + g : 0), free = getComputedStyle(box).overflowY !== 'hidden';
  const rows = r => free ? 2 : Math.max(1, Math.floor((r + g) / (k + g)));
  let per = cols * rows(room); if (floors.length > per) per = cols * rows(room - 44 - g);
  box.style.setProperty('--cols', cols); return per;
}
function keys() {
  const box = $('floors').querySelector('.keypad'), n = Math.ceil(floors.length / perPage), set = floors.slice(page * perPage, (page + 1) * perPage), here = floors[at];
  box.replaceChildren(...set.map(f => el('button', { class: `fl c-${color(f)}${f.vacant ? ' empty' : ''}`, type: 'button', title: f.title, 'aria-pressed': String(f === here), 'aria-label': `Floor ${f.floor}, ${f.title}${fresh(f) ? ', updated' : ''}`, onclick: () => ride(floors.indexOf(f)), onmouseenter: () => sign(f), onfocus: () => sign(f), onmouseleave: () => sign(floors[at]), onblur: () => sign(floors[at]) }, digits(f.floor), fresh(f) && el('i', { class: 'dot' }))));
  const more = $('floors').querySelector('.pages'); more.hidden = n < 2; if (n < 2) return;
  const step = (d, label, path) => { const s = svg('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }); s.append(svg('path', { d: path, fill: 'none', stroke: 'currentColor', 'stroke-width': 3.5, 'stroke-linecap': 'square' })); const b = el('button', { type: 'button', 'aria-label': label, 'data-d': d, onclick: () => { page += d; keys(); ($('floors').querySelector(`.pages [data-d="${d}"]:not([disabled])`) || $('floors').querySelector('.pages button:not([disabled])'))?.focus(); } }, s); b.disabled = page + d < 0 || page + d >= n; return b; };
  more.replaceChildren(step(-1, 'Lower floors', 'M13 4L6 10L13 16'), el('span', { 'aria-live': 'polite' }, set.length > 1 ? `Floors ${set[0].floor} to ${set.at(-1).floor}` : `Floor ${set[0].floor}`), step(1, 'Higher floors', 'M7 4L14 10L7 16'));
}
function panel() {
  const box = $('floors');
  if (!box.firstChild) box.append(el('div', { class: 'sign', 'aria-hidden': 'true' }), el('div', { class: 'keypad' }), el('div', { class: 'pages', hidden: true }));
  const had = box.contains(document.activeElement) && document.activeElement.classList.contains('fl');
  perPage = fitKeys(); page = Math.floor(at / perPage); keys(); sign(floors[at]);
  if (had) box.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
}
const spread = () => Math.min(66, 22 * (floors.length - 1) || 0), angle = i => floors.length < 2 ? 0 : -spread() + 2 * spread() * i / (floors.length - 1);
function dial() {
  const s = svg('svg', { viewBox: '0 0 240 128' });
  s.append(svg('path', { d: 'M8 128A112 112 0 0 1 232 128H176A56 56 0 0 0 64 128Z', fill: '#fff' }));
  const every = floors.length < 10 ? 1 : Math.ceil(floors.length / 6); // a tall building numbers every second or third floor
  floors.forEach((f, i) => { if (i % every) return; const a = (angle(i) - 90) * Math.PI / 180, t = svg('text', { x: 120 + 84 * Math.cos(a), y: 128 + 84 * Math.sin(a) + 11, 'text-anchor': 'middle', 'font-family': 'Squada', 'font-size': floors.length < 10 ? 34 : 29, fill: '#100C18' }); t.textContent = f.floor; s.append(t); });
  const n = svg('g', { class: 'needle' }); n.style.transformOrigin = '120px 128px'; n.append(svg('path', { d: 'M108 128L120 66L132 128Z', fill: '#100C18' })); s.append(n);
  $('dial').replaceChildren(s, el('p', { class: 'sq' }, el('span', {}, 'Floor'), el('em', { style: 'font-style:normal' })));
}
function point(i) { const n = $('dial').querySelector('.needle'); n.style.transform = `rotate(${angle(i)}deg)`; $('dial').querySelector('em').replaceChildren(digits(floors[i].floor)); }

function about(f) {
  document.title = f.vacant ? 'Skillstack: every floor is another game' : `${f.title} on Skillstack`;
  const box = $('about');
  if (f.vacant) return box.replaceChildren(el('div', { class: 'tile a1' }, el('h1', {}, 'Vacant'), el('p', {}, 'Nobody has moved in yet. The next game opens on this floor.')));
  const stats = progress(f), any = stats.some(s => s.n), main = stats.find(s => s.of) || stats[0], rest = stats.filter(s => s !== main), chosen = versionFor(f);
  const tile = c => ({ class: 'tile ' + c }), help = controls(f), offline = el('p', { class: 'kind', hidden: true }, 'Ready to play offline.');
  isKept(f.id, chosen).then(y => { offline.hidden = !y; });
  box.replaceChildren(...[
    fresh(f) && el('div', tile('news'), el('h2', {}, 'New since you last played'), news(f).map(v => el('div', { class: 'stat' }, el('span', {}, v.notes), el('b', {}, `Version ${v.version}`))), el('p', {}, 'Your progress carries over.')),
    el('div', tile('a1'), el('h1', {}, f.title), el('p', {}, f.line), el('p', { class: 'kind' }, [f.kind, f.players].filter(Boolean).join('. ') + '.'), f.warning && el('p', { class: 'content' }, el('span', { class: 'tag mature' }, 'Mature'), f.warning), offline),
    el('div', tile('a2 c-pink'), any && main ? [
      el('div', { class: 'num' }, digits(main.n), main.of && el('i', {}, '/' + main.of)),
      main.of && el('div', { class: 'bars', 'aria-hidden': 'true' }, Array.from({ length: main.of }, (_, i) => el('i', { class: i < main.n ? 'on' : '' }))),
      el('p', { style: 'font-weight:750' }, main.label), rest.map(s => el('div', { class: 'stat' }, el('span', {}, s.label), el('b', {}, s.of ? `${s.n} of ${s.of}` : s.n.toLocaleString()))), el('a', { class: 'more', href: '/card' }, 'See your player card')
    ] : [el('h2', {}, 'Your progress'), el('p', {}, 'Nothing here yet. Play once and your progress shows up on this tile.')]),
    help && el('div', tile('a3'), el('h2', {}, 'Controls'), help),
    f.modes?.length && el('div', tile('a5'), el('h2', {}, 'Ways to play'), el('ul', { class: 'modes' }, f.modes.map(m => el('li', {}, m)))),
    el('div', tile('a6'), el('h2', {}, 'Versions'), el('p', { style: 'margin-bottom:14px;max-width:58ch' }, 'Liked it better before? Older versions stay playable, and your progress comes with you.'), f.versions.map(v => el('div', { class: 'ver' }, el('span', { class: 'sq' }, v.version), el('div', {}, v.notes, el('small', {}, day(v.date) + (v.version === f.live ? ', current version' : ''))),
      v.version === chosen ? el('span', { class: 'tag' }, 'You play this one') : el('button', { class: 'btn line', type: 'button', onclick: () => { pin(f, v.version); scene(f); panel(); about(f); $('about').querySelector('.tag')?.scrollIntoView({ block: 'nearest' }); } }, 'Use this version'))))
  ].filter(Boolean));
}
function directory() {
  $('rows').replaceChildren(...floors.filter(f => !f.vacant).reverse().map(f => el('button', { class: `tile fold row c-${color(f)}`, type: 'button', onclick: () => { $('lift').scrollIntoView(); ride(floors.indexOf(f)); } },
    el('span', { class: 'sq' }, digits(f.floor)), el('h3', {}, nameOf(f)), el('span', { class: 'kind' }, f.kind, el('br'), f.players || '', f.warning && [el('br'), 'Mature']), el('span', { class: 'peek' }, castOf(f)), el('span', { class: 'btn' }, 'Visit'))));
}
/** One reminder at a time, only for progress that exists nowhere else. */
function nudge() {
  const g = floors.find(f => !f.vacant && wantsTicket(f)), box = $('nudge');
  if (!g) return box.replaceChildren();
  box.replaceChildren(el('div', { class: 'tile nudge' }, el('p', {}, el('b', {}, `Your ${g.title} progress is only in this browser.`), ' Take a ticket, a small file that brings it back if this browser is ever cleared.'),
    el('button', { class: 'btn', type: 'button', onclick: () => { takeTicket(g); box.replaceChildren(el('p', { class: 'tile nudge' }, 'Ticket downloaded. Keep it somewhere safe. You can hand it in at the coat check.')); } }, 'Take a ticket'),
    el('button', { class: 'link', type: 'button', onclick: () => { notNow(g); nudge(); } }, 'Not now')));
}
/** The floor in the address: /floor/sorahana, or the older /#sorahana. */
const wanted = () => location.pathname.match(/^\/floor\/([a-z0-9-]+)/)?.[1] || location.hash.slice(1);
async function ride(i, first) {
  if (busy) { queued = i; return; }
  if (i === at && !first) return;
  busy = true;
  const f = floors[i];
  doorNumber(f);
  if (!first) { cab.classList.add('shut'); stretch(1, 0, 420); if (!calm()) await wait(520); }
  at = i; panel(); point(i); scene(f); about(f); grow = 0; letters();
  if (!calm()) await wait(first ? 260 : 460);
  cab.classList.remove('shut'); stretch(0, 1, 760);
  if (!first || wanted() === f.id) history.replaceState(null, '', f.vacant ? '/' : '/floor/' + f.id);
  if (!calm()) await wait(420);
  busy = false;
  if (queued != null) { const q = queued; queued = null; ride(q); }
}

try {
  const games = await loadCatalog();
  floors = [...games, { id: '', floor: games.length + 1, title: 'Vacant', vacant: true, color: 'mint' }];
  dial(); directory();
  nudge(); installButton($('install'));
  const want = floors.findIndex(f => f.id && f.id === wanted());
  const back = lastPlayed(games); // no floor asked for: open where this player left off
  await ride(want >= 0 ? want : back ? floors.indexOf(back) : 0, true);
  new ResizeObserver(letters).observe(shaft);
  new ResizeObserver(() => { if (fitKeys() !== perPage) panel(); }).observe($('floors'));
  addEventListener('hashchange', () => { const i = floors.findIndex(f => f.id && f.id === location.hash.slice(1)); if (i >= 0) ride(i); });
  $('go').addEventListener('click', e => { if (!e.currentTarget.hasAttribute('href') || calm() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); const to = e.currentTarget.href; doorNumber(floors[at]); cab.classList.add('shut'); setTimeout(() => { location.href = to; }, 480); });
  addEventListener('pageshow', e => { if (e.persisted) { cab.classList.remove('shut'); scene(floors[at]); panel(); about(floors[at]); nudge(); } });
} catch (e) {
  console.error(e);
  $('about').replaceChildren(el('div', { class: 'tile a1' }, el('h1', {}, 'The elevator is stuck'), el('p', {}, 'The list of games did not load. Check your connection, then reload the page.')));
}
