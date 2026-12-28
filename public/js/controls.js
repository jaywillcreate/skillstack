// The controls list: keyboard, touch or gamepad, whichever this device most likely uses.
import { el } from './catalog.js';
const SETS = [['controls', 'Keyboard'], ['touch', 'Touch'], ['pad', 'Gamepad']];
const padIn = () => { try { return [...(navigator.getGamepads?.() || [])].some(Boolean); } catch { return false; } };

export function controls(g) {
  const sets = SETS.filter(([k]) => g[k]?.length);
  if (!sets.length) return null;
  const list = el('dl', { class: 'keys' }), tabs = el('div', { class: 'seg', role: 'group', 'aria-label': 'Show controls for' });
  const show = key => { list.replaceChildren(...g[key].flatMap(([k, d]) => [el('dt', {}, k), el('dd', {}, d)])); for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.k === key)); };
  tabs.append(...sets.map(([k, name]) => el('button', { type: 'button', 'data-k': k, onclick: () => show(k) }, name)));
  const has = k => sets.some(s => s[0] === k);
  show(padIn() && has('pad') ? 'pad' : matchMedia('(pointer: coarse)').matches && has('touch') ? 'touch' : sets[0][0]);
  return [sets.length > 1 && tabs, list];
}
/** A small window over the page. Closes with Escape, its button, or a click outside. */
export function sheet(title, ...body) {
  const d = el('dialog', { class: 'sheet', 'aria-label': title, onclose: () => d.remove(), onclick: e => { if (e.target === d) d.close(); } }, el('div', {}, el('h2', {}, title), body, el('button', { class: 'btn done', type: 'button', onclick: () => d.close() }, 'Close')));
  document.body.append(d); d.showModal();
  return d;
}
