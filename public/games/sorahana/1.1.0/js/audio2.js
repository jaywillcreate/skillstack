// A tune for every new stage, and voices for the new powers.
'use strict';
Object.assign(Snd.chords, { Dm7: [2, 5, 12], Bb: [10, 14, 17], Gm: [7, 10, 14] }); Object.assign(Snd.notes, { D: 14, E: 16 });
Object.assign(Snd.songs, {
  onsen: { bpm: 104, ch: ['F', 'C', 'Dm', 'Am', 'F', 'G', 'C', 'C'], mel: 'c...a...g...a...|g.....e.........|f...a...c...d...|c.....a.........|a...c...D...C...|b.a.g...b.......|C.......g.......|................', lead: 'bell', dr: 'k.......s...k...', tk: 'x.....x...x.....', bass: 1, pad: 1, oct: 2 },
  bamboo: { bpm: 126, ch: ['Am', 'G', 'F', 'G', 'Am', 'Em', 'F', 'Am'], mel: 'e.a...g.a.....e.|d.g...e.g.......|c.f...a.c...b.a.|b.....g.d.......|e.a.b.C.b.a.g.a.|b...g...e.......|a.g.f.e.d.e.f...|e.......a.......', lead: 'koto', dr: 'k..k..s...k.s...', tk: 'x..x....x..x..x.', bass: 1, oct: 2 },
  forge: { bpm: 144, ch: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E'], mel: 'a...a.c.a...e...|a...a.c.d.c.a...|f...f.a.f...c...|g...g.b.d...b...|a.a.C.a.b.g.e...|a.a.C.a.D.C.b...|C.b.a.f.a.b.C...|b...e...b.......', lead: 'saw', dr: 'k...s...k.k.s...', tk: 'x.x.x.xxx.x.x.xx', bass: 2, oct: 1 },
  train: { bpm: 164, ch: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'], mel: 'e.g.C...b.g.e...|d.g.b...a.g.d...|c.e.a...g.e.c...|f.a.C...b.a.f...|e.g.C.D.C.b.g...|d.g.b.C.b.a.g...|a.C.b.a.g.f.e...|d.......g.a.b...', lead: 'koto', dr: 'k.ssk.s.k.ssk.s.', bass: 1, oct: 2 },
  kabuki: { bpm: 132, ch: ['Am', 'Am', 'G', 'G', 'F', 'F', 'E', 'E'], mel: 'a.......e...a...|b.a.g...e.......|d.......g...b...|a.g.e...d.......|c.......f...a...|C.b.a...f.......|e.......b...e...|b...............', lead: 'koto', dr: 'k.......s.......', tk: 'x...x.x.x.xxxxxx', bass: 1, oct: 2 },
  oasis: { bpm: 118, ch: ['Am', 'Am', 'E', 'Am', 'Dm', 'Am', 'E', 'Am'], mel: 'a..b.C..b..a.g..|a.......e.......|e..f.g..f..e.d..|e.......a.......|d..e.f..e..d.c..|a..b.C.....e....|b..C.D..C..b.g..|a...............', lead: 'saw', dr: 'k..kh.s.k.k.h.s.', tk: 'x..x..x.x.x...x.', bass: 1, oct: 1 },
  origami: { bpm: 140, ch: ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'], mel: 'g.e.g.C.....g...|a.f.a.C.....a...|b.g.b.D.....b...|C...g...e.......|C.a.e.a.C.a.e...|f.a.C.a.f.a.C...|g.b.D.b.g.a.b...|C.......C.......', lead: 'bell', dr: 'k...h...s...h.h.', bass: 1, oct: 2 },
  grove: { bpm: 108, ch: ['F', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'F'], mel: 'e.....c...a.....|b.....g.........|a...c...e...f...|d.....b.........|e.....C...b.a...|g.....b.........|a.....c...e.....|................', lead: 'bell', dr: 'k.....h...s...h.', bass: 1, pad: 1, oct: 2 },
  clock: { bpm: 136, ch: ['Am', 'F', 'Dm', 'E', 'Am', 'F', 'G', 'Am'], mel: 'a.e.a.e.c.e.a.e.|f.c.f.c.a.c.f.c.|d.a.d.a.f.a.d.a.|e.b.e.b.g.b.e.b.|C.a.e.a.C.a.e.a.|C.a.f.a.C.a.f.a.|D.b.g.b.D.b.g.b.|C...b...a.......', lead: 'bell', dr: 'h.h.k.h.h.h.s.h.', tk: 'x.......x.......', bass: 2, oct: 1 },
  harbor: { bpm: 148, ch: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], mel: 'a.C.a.f...a.C...|b.D.b.g...b.D...|C...g.e.g.C.....|C.b.a.e...a.....|a.C.a.f.a.b.C...|D...b.g.b.D.....|C.......g.a.b.C.|g...............', lead: 'koto', dr: 'k..ks..kk..ks.k.', tk: 'x..x..x.x..x..x.', bass: 1, oct: 2 },
  station: { bpm: 128, ch: ['F', 'G', 'Am', 'Am', 'F', 'G', 'A', 'A'], mel: 'c.......f...a...|d.......g...b...|C.......b...a...|e...............|a.......C...D...|b.......D...b...|C.........b.a...|................', lead: 'saw', dr: 'k...h...s...h...', four: 1, bass: 2, pad: 1, oct: 2 },
  dome: { bpm: 150, ch: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], mel: 'C.C.b.C.a.....a.|b.b.a.b.g.....g.|g.g.f.g.e.g.b...|a.....C.a.......|C.C.D.C.a...C.D.|D...b...g...b.C.|C.......g.a.b.C.|C...............', lead: 'saw', dr: 'k.hhs.hhk.hhs.hh', four: 1, bass: 2, oct: 2 },
});
// several voices take turns so the picture and the tune stay in step
const VOX = { fire: 'fire', bloom: 'petal', ink: 'ink', volt: 'bolt', moon: 'moon', ice: 'ice', note: 'chord', wind: 'gale', gear: 'cog', sand: 'sand', leaf: 'pon', ribbon: 'clap', water: 'splash', spore: 'poof', paper: 'fold' };
{ const f0 = Snd.fx; Snd.fx = function (k, p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime, O = (...a) => this.osc(...a), N = (...a) => this.noise(...a); switch (k) {
  case 'ice': for (const [i, f] of [2637, 3520, 2093].entries()) O('triangle', f, f * .98, t + i * .03, .3, .16); N(t, .25, .2, 7500, 3, 'bandpass', 4200); return;
  case 'chord': for (const f of [220, 277, 330, 440]) O('sawtooth', f, f * .995, t, .55, .10); N(t, .05, .3, 2600, 1); return;
  case 'gale': N(t, .5, .4, 600, .8, 'bandpass', 4200); O('sine', 420, 880, t, .3, .07); return;
  case 'cog': for (let i = 0; i < 6; i++) { N(t + i * .035, .02, .3, 4200, 6); O('square', 1300 - i * 90, 1200, t + i * .035, .02, .06); } O('triangle', 330, 660, t, .2, .14); return;
  case 'sand': N(t, .6, .36, 5200, .6, 'bandpass', 1400); O('sine', 180, 70, t, .3, .3); return;
  case 'pon': O('sine', 520, 210, t, .22, .8); O('triangle', 1040, 420, t, .10, .2); N(t + .02, .12, .16, 1200, 1); return;
  case 'clap': for (let i = 0; i < 4; i++) { O('square', 1500, 1300, t + i * i * .035, .03, .14); N(t + i * i * .035, .03, .3, 2400, 4); } O('sine', 120, 50, t + .3, .3, .6); return;
  case 'splash': N(t, .55, .5, 1800, .5, 'lowpass', 320); N(t + .05, .4, .22, 5200, .8, 'bandpass', 2200); O('sine', 260, 90, t, .25, .3); return;
  case 'poof': N(t, .4, .36, 900, .6, 'lowpass', 260); O('sine', 300, 620, t, .14, .22); return;
  case 'fold': for (let i = 0; i < 4; i++) N(t + i * .05, .035, .34, 3200 + i * 900, 2.4, 'bandpass', 6400); O('triangle', 880, 1320, t + .1, .12, .10); return;
  case 'snip': for (const d of [0, .07]) { N(t + d, .04, .4, 6800, 6); O('triangle', 2700, 1900, t + d, .06, .16); } return;
  case 'parry': for (const [i, f] of [988, 1319, 1976, 2637].entries()) O('triangle', f, f, t + i * .03, .5, .2); N(t, .18, .4, 6200, 2, 'bandpass', 3000); O('sine', 200, 60, t, .3, .5); return;
  case 'buff': for (const [i, f] of [392, 523, 659, 784, 1047].entries()) O('triangle', f, f, t + i * .055, .5, .17); return;
  case 'quake': O('sine', 88, 26, t, .7, 1); N(t, .6, .6, 420, .5, 'lowpass', 60); return;
  case 'bonk': O('triangle', 460, 200, t, .07, .22); N(t, .03, .16, 1600, 2); return; case 'tick': O('square', 1800, 1700, t, .025, .10); O('triangle', 700, 690, t + .05, .05, .12); return; case 'glug': for (let i = 0; i < 3; i++) O('sine', 240 + i * 50, 420 + i * 60, t + i * .11, .08, .3); return; case 'venom': O('sine', 330, 250, t, .10, .10); return;
} return f0.call(this, k, p); }; }
