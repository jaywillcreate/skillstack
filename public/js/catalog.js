// Reads the catalog and answers small questions about it.
import { wordPath } from './block.js';
export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'class') n.className = v; else if (k === 'style') n.style.cssText = v; else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return n;
};
export async function loadCatalog() {
  const r = await fetch('/games/catalog.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('catalog ' + r.status);
  const cat = await r.json();
  cat.games.forEach((g, i) => { g.floor = i + 1; });
  return cat.games;
}
const pinKey = id => 'skillstack.pin.' + id;
export const pinned = g => { try { const v = localStorage.getItem(pinKey(g.id)); return v && v !== g.live && g.versions.some(x => x.version === v) ? v : null; } catch { return null; } };
export const pin = (g, v) => { try { v && v !== g.live ? localStorage.setItem(pinKey(g.id), v) : localStorage.removeItem(pinKey(g.id)); } catch { /* storage is off: the choice lasts for this visit */ } };
export const day = d => new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A number in the block lettering, sized by the font size around it. */
export function digits(n) {
  const text = String(n), w = [...text].reduce((a, c) => a + (c === '1' ? 46 : 62), 0) + 7 * (text.length - 1), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', `0 0 ${w} 100`); s.setAttribute('class', 'digits'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', text);
  p.setAttribute('d', wordPath(text, w, 100)); s.append(p);
  return s;
}
export const castOf = (g, cls = '') => g.cast && el('span', { class: 'cast ' + cls, style: `--r:${g.cast.ratio}` }, g.cast.cast.map((c, i) => el('img', { src: c.src, alt: '', style: `left:${c.x}%;width:${c.w}%;bottom:${c.y}%;--i:${i}` })));
/** A game's own logo, or its name in plain letters when it has none. */
export const nameOf = g => g.logo ? el('img', { class: 'logo', src: g.logo, alt: g.title }) : g.title;
