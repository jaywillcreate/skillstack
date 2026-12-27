// Block lettering drawn from bars, so a letter can stretch as tall as a tile while its strokes keep their weight.
// L R T B M C: left, right, top, bottom, middle and centre bars. lu ld ru rd: half-height sides.
// The second part names the outer corners that are cut: a top left, b top right, c bottom right, d bottom left.
const G = {
  A: 'L R T M/ab', B: 'L R T M B/bc', C: 'L T B rt rb/ac', D: 'L R T B/bc', E: 'L T M B/d', F: 'L T M/a', G: 'L T B rd mh/ad', H: 'L R M/', I: 'C/', J: 'R B ld/cd',
  K: 'L ku kd/', L: 'L B/d', M: 'L R T Ch/ab', N: 'L R nd/', O: 'L R T B/abcd', P: 'L T M ru/b', Q: 'L R T B q/abd', R: 'L T M ru leg/b', S: 'lu T M B rd/ac', T: 'T C/',
  U: 'L R B/cd', V: 'v/', W: 'L R B Cl/cd', X: 'nd zd/', Y: 'lu ru M cd/', Z: 'T B zd/',
  0: 'L R T B/abcd', 1: 'C cf/', 2: 'T M B ru ld/bd', 3: 'T M B R/bc', 4: 'lu R M/', 5: 'lu T M B rd/ac', 6: 'L T M B rd/ac', 7: 'T R/b', 8: 'L R T M B/abcd', 9: 'lu T M B R/ac',
  '-': 'M/', '.': 'dot/', '&': 'L T M B rd/ac', "'": 'ap/', '!': 'ex dot/'
};
export function letter(ch, x, y, w, h, s, t, mid = .5) {
  const [bars, cuts] = (G[ch] || 'L R T B/').split('/'), k = Math.min(s, t, h / 3) * .85, m = (h - t) * mid, out = [];
  const poly = p => out.push('M' + p.map(([a, b]) => (x + a).toFixed(1) + ' ' + (y + b).toFixed(1)).join('L') + 'Z');
  const bar = (l, u, r, d) => {
    const p = [];
    if (cuts.includes('a') && l === 0 && u === 0) p.push([0, k], [k, 0]); else p.push([l, u]);
    if (cuts.includes('b') && r === w && u === 0) p.push([w - k, 0], [w, k]); else p.push([r, u]);
    if (cuts.includes('c') && r === w && d === h) p.push([w, h - k], [w - k, h]); else p.push([r, d]);
    if (cuts.includes('d') && l === 0 && d === h) p.push([k, h], [0, h - k]); else p.push([l, d]);
    poly(p);
  };
  const c0 = (w - s) / 2, c1 = (w + s) / 2, e = s * 1.12;
  const B = {
    L: () => bar(0, 0, s, h), R: () => bar(w - s, 0, w, h), T: () => bar(0, 0, w, t), B: () => bar(0, h - t, w, h), M: () => bar(0, m, w, m + t), C: () => bar(c0, 0, c1, h),
    Ch: () => bar(c0 + s * .12, 0, c1 - s * .12, h * .62), Cl: () => bar(c0 + s * .12, h * .38, c1 - s * .12, h), mh: () => bar(w * .5, m, w, m + t),
    lu: () => bar(0, 0, s, m + t), ld: () => bar(0, m, s, h), ru: () => bar(w - s, 0, w, m + t), rd: () => bar(w - s, m, w, h), rt: () => bar(w - s, 0, w, Math.max(t, h * .3)), rb: () => bar(w - s, h - Math.max(t, h * .3), w, h),
    leg: () => poly([[w * .36, m + t * .5], [w * .36 + e, m + t * .5], [w, h], [w - e, h]]), cd: () => bar(c0, m, c1, h), cf: () => poly([[c0 - s * .7, t * .8], [c0, 0], [c0 + 1, t * 1.7], [c0 - s * .7, t * 1.7]]),
    nd: () => poly([[0, 0], [e, 0], [w, h], [w - e, h]]), zd: () => poly([[w - e, 0], [w, 0], [e, h], [0, h]]),
    ku: () => poly([[w - e, 0], [w, 0], [s + s * .5, h / 2], [s * .6, h / 2]]), kd: () => poly([[s * .6, h / 2], [s * 1.5, h / 2], [w, h], [w - e, h]]),
    v: () => poly([[0, 0], [s, 0], [w / 2, h - t * 1.3], [w - s, 0], [w, 0], [w / 2 + s * .55, h], [w / 2 - s * .55, h]]),
    q: () => poly([[w - s * 1.3, h - t * 1.6], [w - s * .5, h - t * 1.6], [w, h], [w - s, h]]), dot: () => bar(c0, h - t, c1, h), ap: () => bar(c0, 0, c1, t * 1.3), ex: () => bar(c0, 0, c1, h - t * 1.6)
  };
  for (const b of bars.split(' ')) B[b]?.();
  return out.join('');
}
/** One path that fills a w by h box, one line per word. `grow` from 0 to 1 is how far the letters have stretched. */
export function wordPath(text, w, h, { grow = 1, gap = .1, lead = 10, mid = .5 } = {}) {
  let words = text.toUpperCase().normalize('NFD').replace(/[^A-Z0-9 .&'!-]/g, '').split(/\s+/).filter(Boolean);
  const all = words.join(' ');
  if (words.length > 1 && all.length <= 16 && w / h > 1.5) words = [all]; // a wide box takes one line of very tall letters
  if (!words.length || w <= 0 || h <= 0) return '';
  const full = (h - lead * (words.length - 1)) / words.length;
  return words.map((word, i) => {
    const narrow = c => 'I.\'!'.includes(c), wide = c => c === ' ' ? .3 : narrow(c) ? .42 : c === '1' ? .74 : 1, units = [...word].reduce((n, c) => n + wide(c), 0) + gap * (word.length - 1), u = w / units;
    const s = Math.min(u * .34, full * .3), t = Math.min(s * .92, full * .24), lh = Math.max(t * 3.2, full * grow), y = i * (full + lead) + (full - lh);
    let x = 0, d = '';
    for (const c of word) { const lw = wide(c) * u; if (c !== ' ') d += letter(c, x, y, lw, lh, narrow(c) ? lw * .92 : s, t, mid); x += lw + gap * u; }
    return d;
  }).join('');
}
