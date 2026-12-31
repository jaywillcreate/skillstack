// Fight rules. Pure logic at 60 steps a second, no drawing, so the same code runs in the page and in tests.
'use strict';
const XM_ = typeof module !== 'undefined' ? require('./moves.js') : XM;
const WALL = 6.4, GRAV = .0092;
const STATS = {
  hibari: { hp: 1030, wf: .046, wb: .036, dash: .155, jump: .172, jx: .052, w: .30, h: 1.72, wt: 1.0, dmg: 1.15 },
  bonta: { hp: 1070, wf: .031, wb: .025, dash: .118, jump: .152, jx: .040, w: .47, h: 1.95, wt: 1.35, dmg: 0.78 },
  nagi: { hp: 900, wf: .037, wb: .034, dash: .145, jump: .165, jx: .046, w: .30, h: 2.05, wt: .95, dmg: 0.93 },
  ume: { hp: 850, wf: .043, wb: .040, dash: .165, jump: .178, jx: .056, w: .27, h: 1.22, wt: .88, dmg: 1.09 },
  amara: { hp: 990, wf: .038, wb: .029, dash: .138, jump: .160, jx: .045, w: .36, h: 1.92, wt: 1.15, dmg: 0.92 },
};
// measured from the posed models: how far each attack reaches from the fighter's centre
const REACH = {
  hibari: { L: .72, L2: .85, L3: 1.0, H: .92, dL: .80, dH: .72, dW: 1.86, W: 1.92, fW: 1.86, jL: .75, jH: .85, jW: 1.62, T: .80, A2: .75 },
  bonta: { L: 1.05, L2: 1.0, L3: 1.0, H: 1.35, dL: .95, dH: .95, dW: 1.88, W: 1.95, fW: 1.92, jL: 1.05, jH: 1.0, jW: 1.68, T: 1.1, A2: 1.5 },
  nagi: { L: .95, L2: 1.08, L3: 2.1, H: 1.12, dL: 1.0, dH: 1.0, dW: 2.12, W: 2.42, fW: 2.18, jL: .92, jH: 1.0, jW: 1.88, T: 1.0, A2: 1.75 },
  ume: { L: .62, L2: .62, L3: 1.45, H: .80, dL: .62, dH: .75, dW: 1.35, W: 1.40, fW: 1.36, jL: .65, jH: .60, jW: 1.2, T: .68, A2: 1.45 },
  amara: { L: .86, L2: .84, L3: .84, H: .95, dL: .86, dH: .80, dW: 1.6, W: 1.65, fW: 1.62, jL: .86, jH: .95, jW: 1.42, T: .96, A2: .8 },
};
Object.assign(STATS, XM_.stats); Object.assign(REACH, XM_.reach);
for (const id in REACH) REACH[id].fH = +(REACH[id].H + .16).toFixed(2);
const RANK = { fH: 4, L: 1, dL: 1, L2: 2, L3: 3, H: 4, dH: 4, W: 5, dW: 5, fW: 5, A1: 6, A2: 6, jL: 1, jH: 2, jW: 3, fA1: 6, fA2: 6, dA1: 6, dA2: 6, jA: 4 };
// s start-up, a active, r recovery, d damage, hs/bs stun, kb push, lv level, vy launch, kd knockdown, st stop, mv step in
const BASE = {
  L: { s: 5, a: 3, r: 9, d: 32, hs: 17, bs: 12, kb: .05, lv: 'mid', st: 6, y: [.55, 1.0], mv: .045 },
  L2: { s: 6, a: 3, r: 11, d: 36, hs: 19, bs: 13, kb: .055, lv: 'mid', st: 7, y: [.25, .9], mv: .07 },
  L3: { s: 9, a: 4, r: 18, d: 58, hs: 24, bs: 15, kb: .16, lv: 'mid', st: 10, y: [.2, .95], mv: .08, kd: 1, vy: .085 },
  H: { s: 10, a: 4, r: 18, d: 78, hs: 25, bs: 17, kb: .13, lv: 'mid', st: 10, y: [.3, 1.0], mv: .06 },
  fH: { s: 17, a: 4, r: 19, d: 88, hs: 28, bs: 19, kb: .13, lv: 'mid', st: 12, y: [.2, 1.05], mv: .10, vy: .10, kd: 1 },
  dL: { s: 5, a: 3, r: 9, d: 28, hs: 16, bs: 11, kb: .05, lv: 'low', st: 6, y: [0, .35], mv: .02 },
  dH: { s: 8, a: 6, r: 24, d: 72, hs: 30, bs: 16, kb: .035, lv: 'mid', st: 12, y: [.3, 1.35], mv: .03, vy: .185, kd: 1 },
  W: { s: 14, a: 4, r: 20, d: 92, hs: 26, bs: 18, kb: .17, lv: 'mid', st: 12, y: [.3, 1.0], mv: .05, chip: .1 },
  fW: { s: 21, a: 4, r: 21, d: 100, hs: 28, bs: 18, kb: .08, lv: 'over', st: 13, y: [0, 1.2], mv: .06, kd: 1, vy: .10, chip: .1 },
  dW: { s: 13, a: 4, r: 24, d: 74, hs: 26, bs: 15, kb: .06, lv: 'low', st: 10, y: [0, .3], mv: .02, kd: 1, vy: .075, chip: .1 },
  jL: { s: 5, a: 8, r: 8, d: 38, hs: 19, bs: 13, kb: .05, lv: 'over', st: 6, y: [-.3, .75], air: 1 },
  jH: { s: 8, a: 7, r: 12, d: 66, hs: 24, bs: 16, kb: .08, lv: 'over', st: 9, y: [-.35, .7], air: 1 },
  jW: { s: 11, a: 6, r: 16, d: 82, hs: 27, bs: 17, kb: .09, lv: 'over', st: 11, y: [-.4, .8], air: 1, kd: 1, vy: -.05, chip: .1 },
  T: { s: 5, a: 3, r: 22, d: 0, throw: 1, lv: 'throw', y: [0, 1], mv: .03 },
};
const SPECIAL = {
  hibari: { A1: { s: 15, a: 2, r: 22, d: 0, cd: 150, proj: 1, y: [0, 0] }, A2: { s: 6, a: 14, r: 30, d: 105, hs: 34, bs: 18, kb: .05, lv: 'mid', st: 13, y: [0, 1.5], vy: .20, kd: 1, cd: 200, inv: 9, rise: .19, chip: .15, multi: 2 } },
  bonta: { A1: { s: 19, a: 2, r: 24, d: 0, cd: 210, proj: 1, y: [0, 0] }, A2: { s: 22, a: 4, r: 26, d: 40, hs: 24, bs: 16, kb: .05, lv: 'mid', st: 9, y: [0, .8], cd: 230, proj: 1, chip: .15 } },
  nagi: { A1: { s: 16, a: 2, r: 22, d: 0, cd: 170, proj: 1, y: [0, 0] }, A2: { s: 26, a: 5, r: 22, d: 96, hs: 28, bs: 17, kb: .12, lv: 'mid', st: 12, y: [.1, 1.1], cd: 230, warp: 1, chip: .15, kd: 1, vy: .11 } },
  ume: { A1: { s: 20, a: 2, r: 22, d: 0, cd: 180, proj: 1, y: [0, 0] }, A2: { s: 10, a: 22, r: 20, d: 32, hs: 22, bs: 14, kb: .15, lv: 'mid', st: 5, y: [0, 1.0], cd: 190, slide: .15, multi: 4, ivl: 6, reflect: 1, chip: .15 } },
  amara: { A1: { s: 17, a: 3, r: 24, d: 44, hs: 34, bs: 18, kb: 0, lv: 'mid', st: 9, y: [.1, 1.1], cd: 220, pull: 1, reach: 4.4, chip: .15 }, A2: { s: 20, a: 2, r: 24, d: 0, cd: 260, proj: 1, y: [0, 0] } },
};
const TWEAK = {
  hibari: { fH: { lv: 'over', s: 20 }, L: { s: 4 }, H: { d: 72, s: 9 }, L3: { kb: .15 } },
  bonta: { fH: { arm: 1, s: 18, kb: .22, d: 96 }, L: { s: 7, d: 42 }, L2: { s: 8, d: 46 }, L3: { d: 74, kb: .2 }, H: { s: 14, d: 96, lv: 'low', y: [0, .5], kd: 1, vy: .11 }, W: { s: 17, d: 118 }, fW: { s: 24, d: 130, arm: 1 }, dW: { s: 16, d: 92 }, jH: { a: 14, d: 84 }, jW: { d: 100 } },
  nagi: { fH: { kb: .24, vy: 0, kd: 0, s: 15 }, L: { s: 6, d: 30 }, L3: { d: 54, kb: .17 }, W: { s: 15, d: 84, kb: .2 }, dH: { s: 9, y: [.4, 1.7] } },
  ume: { fH: { mv: .16, s: 14, d: 82 }, L: { s: 4, d: 30 }, H: { s: 11, d: 74, mv: .15, y: [.0, .9], kd: 1, vy: .10 }, W: { s: 11, d: 80 }, fW: { s: 19 }, dH: { s: 7, y: [.4, 2.0] }, jH: { a: 14 } },
  amara: { fH: { d: 104, s: 19, vy: .15 }, L: { d: 36 }, H: { s: 13, d: 98, arm: 1, kb: .2 }, L3: { d: 64 }, W: { s: 14, d: 102 }, fW: { d: 110 }, dH: { d: 80 } },
};
Object.assign(TWEAK, XM_.tweak);
const MOVES = {}; for (const id in STATS) { MOVES[id] = {}; for (const k in BASE) MOVES[id][k] = { ...BASE[k], ...(TWEAK[id][k] || {}), reach: REACH[id][k], k }; for (const k of XM_.KEYS) MOVES[id][k] = { reach: REACH[id][k] || 1, ...((SPECIAL[id] || {})[k] || {}), ...(XM_.specials[id][k] || {}), k }; }
const BTN = ['S', 'T', 'A1', 'A2', 'W', 'H', 'L', 'D'], NOIN = {};
const SUPER = { len: 168, ticks: [[46, 40], [62, 40], [78, 40], [94, 40], [126, 190]], range: 3.6 };

class Sim {
  constructor(a, b, o = {}) { this.o = { rounds: 2, time: 60, ...o }; this.ev = []; this.p = [this.mk(a, 0), this.mk(b, 1)]; this.round = 0; this.wins = [0, 0]; this.reset(); }
  mk(id, i) { return { id, i, S: STATS[id], M: MOVES[id], spark: 100, ty: 0, stat: { dmg: 0, hits: 0, max: 0, just: 0, blk: 0, sup: 0 }, in: {}, pin: {}, buf: {} }; }
  reset() {
    this.round++; this.t = 0; this.clock = this.o.time * 60; this.stop = 0; this.sky = 0; this.bloom = 0; this.bloomT = 0; this.pr = []; this.cine = this.fin = this.clash = null; this.clashed = 0; this.fromCine = 0; this.phase = 'intro'; this.pt = this.round > 1 ? 86 : 0; this.winner = -1;
    for (const p of this.p) Object.assign(p, { x: p.i ? 1.5 : -1.5, y: 0, vx: 0, vy: 0, face: p.i ? -1 : 1, st: 'idle', f: 0, mv: null, tr: 0, tn: 0, sl: 0, dot: 0, pw: 0, haste: 0, idleT: 0, lastK: '', fold: {}, ad: 0, ex: 0, armu: 0, hp: p.S.hp * (this.o.hpk ? this.o.hpk[p.i] : 1) * (p.i && this.o.boss ? 1.12 : 1) * (!p.i && this.o.hp0 && this.round === 1 ? this.o.hp0 : 1), max: p.S.hp * (this.o.hpk ? this.o.hpk[p.i] : 1) * (p.i && this.o.boss ? 1.12 : 1), red: 0, combo: 0, cdmg: 0, jug: 0, cd: { A1: 0, A2: 0 }, hitc: 0, hitn: 0, ln: 0, gb: 99, buf: {}, stun: 0, wall: 0, inv: 0, ctr: 0 });
    this.emit('round', { n: this.round });
  }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  set(p, st, o) { p.st = st; p.f = 0; if (st !== 'atk') p.mv = null; if (o) Object.assign(p, o); }
  neutral(p) { return p.st === 'idle' || p.st === 'walk' || p.st === 'crouch' || (p.st === 'dashF' && p.f > 7) || (p.st === 'dashB' && p.f > 14); }
  press(p, b) { return p.buf[b] > 0; } use(p, b) { p.buf[b] = 0; }
  step(i0 = NOIN, i1 = NOIN) {
    this.t++; const I = [i0, i1]; this.p.forEach((p, i) => { p.pin = p.in; p.in = I[i]; for (const b of BTN) { if (p.in[b] && !p.pin[b]) p.buf[b] = b === 'L' ? 9 : 8; else if (p.buf[b] > 0 && !this.stop) p.buf[b]--; } if (p.in.u && !p.pin.u) p.buf.u = 6; else if (p.buf.u > 0 && !this.stop) p.buf.u--; const bk = p.in[p.face > 0 ? 'l' : 'r'], g = bk || p.in.G; p.gb = g ? p.gb + 1 : 0; });
    if (this.cine) return this.stepCine(); if (this.fin) return this.stepFin(); if (this.clash) return this.stepClash();
    if (this.phase === 'intro') { if (++this.pt >= (this.o.fast ? 1 : 150)) { this.phase = 'fight'; this.pt = 0; this.emit('fight'); } return; }
    if (this.stop > 0) { this.stop--; return; }
    for (const p of this.p) { this.stepP(p, this.p[1 - p.i]); this.tick(p, this.p[1 - p.i]); }
    this.bodies(); if (this.meet()) return; for (const p of this.p) this.hits(p, this.p[1 - p.i]); this.projectiles();
    if (this.bloom) { if (--this.bloomT <= 0) { this.emit('bloomEnd', { who: this.bloom > 0 ? 0 : 1 }); this.bloom = 0; this.sky = 0; } else this.sky = this.bloom * this.bloomT / 480 * 100; }
    if (this.phase === 'fight') {
      if (!this.o.train) this.clock--; const [a, b] = this.p;
      if (this.o.train) { for (const p of this.p) { if (p.combo === 0 && this.neutral(p) && p.hp < p.max) p.hp = Math.min(p.max, p.hp + 12); p.spark = 300; p.cd.A1 = Math.min(p.cd.A1, 12); p.cd.A2 = Math.min(p.cd.A2, 12); } }
      const dead = this.p.filter(p => p.hp <= 0); if (dead.length === 1 && this.o.finish && !this.fromCine && this.wins[1 - dead[0].i] + 1 >= this.o.rounds) { this.phase = 'finish'; this.pt = 0; this.pr = []; this.emit('finish', { w: 1 - dead[0].i }); return; }
      if (dead.length || this.clock <= 0) this.end(dead);
    } else if (this.phase === 'finish' && !this.fin) { const q = this.p[0].hp <= 0 ? this.p[0] : this.p[1]; this.pt++; if (q.st === 'daze') q.was = 1; if ((q.was && q.st !== 'daze') || (q.st === 'daze' && q.f > 230) || this.pt > 520) { if (q.st === 'daze') this.set(q, 'air', { vy: .05, vx: -.03 * q.face, y: .02, bounced: 1 }); q.was = 0; this.end([q]); }
    } else if (this.phase === 'ko') { this.pt++; if (this.pt === 110 && this.winner >= 0) { const w = this.p[this.winner]; if (w.y <= 0) { this.set(w, 'win'); this.emit('win', { w: this.winner }); } } if (this.pt > 290) { this.phase = this.wins.some(w => w >= this.o.rounds) ? 'over' : 'next'; this.emit(this.phase === 'over' ? 'match' : 'next', { w: this.winner }); } }
  }
  end(dead) { const [a, b] = this.p; this.phase = 'ko'; this.pt = 0; this.pr = []; const w = dead.length === 2 ? -1 : dead.length ? 1 - dead[0].i : a.hp / a.max === b.hp / b.max ? -1 : a.hp / a.max > b.hp / b.max ? 0 : 1; this.winner = w; if (w >= 0) this.wins[w]++; else { this.wins[0]++; this.wins[1]++; } if (this.wins[0] >= this.o.rounds && this.wins[1] >= this.o.rounds) this.wins = [this.o.rounds - 1, this.o.rounds - 1]; this.emit(dead.length ? 'ko' : 'time', { w, perfect: w >= 0 && this.p[w].hp >= this.p[w].max }); }
  // two weapons meeting at the same moment lock together: whoever presses faster wins the clash
  meet() {
    const [a, b] = this.p, ok = p => p.st === 'atk' && p.mv && /^[fd]?W$/.test(p.mv.k) && p.y <= 0 && p.f >= p.mv.s - 4 && p.f <= p.mv.s + p.mv.a && !p.hitc; if (this.clashed || this.phase !== 'fight' || !ok(a) || !ok(b) || Math.abs(a.x - b.x) > Math.min(a.mv.reach, b.mv.reach) + .9) return false;
    this.clashed = 1; this.clash = { f: 0, n: [0, 0] }; const c = clampn((a.x + b.x) / 2, -WALL + 1.6, WALL - 1.6), s = a.x < b.x ? 1 : -1; a.x = c - .78 * s; b.x = c + .78 * s; a.face = s; b.face = -s; for (const p of this.p) { this.set(p, 'clash'); p.vx = 0; } this.pr = []; this.emit('clash2', { x: c }); return true;
  }
  stepClash() { const c = this.clash; c.f++; this.p.forEach((p, i) => { p.f = c.f; if (c.f > 24) for (const k of ['L', 'H', 'W']) if (p.in[k] && !p.pin[k]) { c.n[i]++; this.emit('mash', { who: i }); } }); if (c.f >= 114) { const w = c.n[0] === c.n[1] ? this.t % 2 : c.n[0] > c.n[1] ? 0 : 1, p = this.p[w], o = this.p[1 - w]; this.clash = null; this.set(p, 'idle'); p.combo = 1; p.buf = {}; o.buf = {}; this.damage(p, o, { d: 105 }); this.set(o, 'air', { vy: .12, vx: .19 * p.face, y: .05, jug: 1, bounced: 0 }); this.stop = 16; this.gain(p, 40); this.emit('hit', { who: w, x: o.x, y: 1.1, pow: 3, k: 'W', combo: 1, d: 105, launch: 1, face: p.face }); this.emit('clashEnd', { who: w }); } }
  stepFin() { const c = this.fin, p = this.p[c.who], o = this.p[1 - c.who]; c.f++; p.f = o.f = c.f; if (c.f === 46) this.emit('finUp', { who: c.who }); if (c.f === 118) this.emit('finBurst', { who: c.who, x: o.x }); if (c.f > 214) { this.fin = null; this.set(p, 'idle'); this.set(o, 'gone'); o.was = 0; this.end([o]); } }
  // running effects and the traits that change by themselves
  tick(p, o) {
    for (const k of ['sl', 'pw', 'haste']) if (p[k] > 0) p[k]--; if (p.dot > 0) { p.dot--; if (p.dot % 15 === 0 && p.hp > 6 && this.phase === 'fight') { p.hp -= 5; p.red = Math.min(p.red + 3, p.max - p.hp); if (p.dot % 30 === 0) this.emit('poison', { who: p.i }); } }
    if (p.id === 'amara') p.tr = (Math.sin(this.t / 70 + p.i * 2) + 1) / 2;
    if (p.id === 'nanami') p.tr = p.hp > p.max * .7 ? 0 : p.hp > p.max * .45 ? 1 : p.hp > p.max * .22 ? 2 : 3;
    if (p.id === 'zenmai') { if (p.st === 'idle' || p.st === 'crouch') { if (++p.idleT >= 38 && p.tr < 3) { p.idleT = 0; p.tr++; this.emit('wind', { who: p.i }); } } else p.idleT = 0; }
  }
  // the opponent's blow met a parry stance
  answer(o, p, proj) { const m = o.mv; this.emit('parry', { who: o.i, x: (o.x + p.x) / 2, y: 1.2, n: m.n }); this.gain(o, 25); if (o.id === 'mamezo') { o.x = clampn(p.x + (p.x >= o.x ? 1 : -1) * .9, -WALL + .4, WALL - .4); o.face = p.x >= o.x ? 1 : -1; this.emit('warp', { who: o.i, x: o.x, out: 1 }); } o.f = m.s; o.hitn = 9; if (proj && Math.abs(p.x - o.x) > 2.4) return true; const inv = p.inv; p.inv = 0; this.strike(o, p, { ...m, d: m.d * o.S.dmg, lv: 'mid', parry: 0, hs: m.hs + (m.fz ? 24 : 0), vy: m.fz ? 0 : m.vy }, { x: p.x, y: p.y + p.S.h * .6 }); p.inv = p.inv || inv; this.stop = 18; return true; }
  // each fighter's own trait, applied as a hit lands
  trait(p, o, m) {
    const W = /W/.test(m.k || ''), A = /A/.test(m.k || ''); m = { ...m }; if (p.pw > 0) m.d *= 1.15; if (p.ex && A) m.d *= 1.15;
    if (p.id === 'hibari') { if (A && p.tr >= 3) { p.tr = 0; m.d *= 1.45; m.vy = Math.max(m.vy || 0, .17); m.st += 4; this.emit('trait', { who: p.i, x: o.x, n: 'FUSE BLOWN' }); } else if (W && p.tr < 3) { p.tr++; } }
    if (p.id === 'nagi') { if (A && p.tr > 0) { m.d += 20 * p.tr; this.emit('trait', { who: p.i, x: o.x, n: 'INK BURST x' + p.tr }); p.tr = 0; } else if (W && p.tr < 3) p.tr++; }
    if (p.id === 'ume' && ++p.tr >= 7) { p.tr = 0; const n = p.ty++ % 3; if (n === 0) this.gain(p, 80); if (n === 1) { p.hp = Math.min(p.max, p.hp + p.red + 45); p.red = 0; } if (n === 2) this.pr.push({ own: p.i, id: p.id, type: 'bolt', x: o.x, y: 1.4, vx: 0, vy: 0, t: 0, delay: 14, life: 30, hits: 1, hl: -99, ivl: 10, r: .5, tall: 1, m: { hs: 24, bs: 15, kb: .03, lv: 'mid', st: 10, chip: .15, k: 'J', d: 60, vy: .12 } }); this.emit('trait', { who: p.i, x: p.x, n: ['JACKPOT: SPARK', 'JACKPOT: HEAL', 'JACKPOT: THUNDER'][n] }); }
    if (p.id === 'amara' && W && p.tr > .5) m.d *= 1.12; const T = n => this.emit('trait', { who: p.i, x: o.x, n });
    if (p.id === 'setsuna') { if (p.tr >= 3) { p.tr = 0; m.hs = (m.hs || 20) + 26; if (o.y <= 0) { m.vy = 0; } m.st = (m.st || 8) + 6; m.kb = .02; T('FROZEN'); } else if (W || A) p.tr++; }
    if (p.id === 'otowa') { const b = this.t % 24; if (b < 7 || b > 21) { if (p.tr < 3) p.tr++; else if (/[HWA]/.test(m.k)) { p.tr = 0; m.d *= 1.4; T('ON THE BEAT'); } } }
    if (p.id === 'futa' && A && p.tr > 0) { m.d += 16 * p.tr; m.kb = (m.kb || 0) + .03 * p.tr; if (p.tr === 3) T('TAILWIND'); p.tr = 0; }
    if (p.id === 'zenmai' && p.tr > 0 && (W || A)) { m.d *= 1 + .10 * p.tr; if (p.tr === 3) T('FULLY WOUND'); p.tr = 0; }
    if (p.id === 'safiya' && p.tr >= 3) { p.tr = 0; o.sl = Math.max(o.sl, 170); m.hs = (m.hs || 20) + 12; T('TIME DEBT'); }
    if (p.id === 'mamezo' && (W || /H/.test(m.k)) && ++p.tr >= 3) { p.tr = 0; const z = Math.min(45, o.spark); o.spark -= z; this.gain(p, z + 10); T('LIGHT FINGERS'); }
    if (p.id === 'ranju') { if (m.k !== p.lastK) { if (p.tr < 3) p.tr++; else if (++p.tn % 6 === 1) T('BRAVO!'); } else p.tr = 0; p.lastK = m.k; if (p.tr === 3) m.d *= 1.13; }
    if (p.id === 'nanami') m.d *= 1 + .07 * p.tr;
    if (p.id === 'soan') { if (W || /H/.test(m.k)) o.dot = Math.max(o.dot, 0) + 45; p.tr = Math.min(3, Math.ceil(o.dot / 60)); }
    if (p.id === 'orie') { const f = /W/.test(m.k) ? 'W' : /H/.test(m.k) ? 'H' : /L/.test(m.k) ? 'L' : ''; if (f) p.fold[f] = 1; p.tr = Object.keys(p.fold).length; if (p.tr >= 3) { p.fold = {}; p.tr = 0; T('FOLDED CRANE'); this.pr.push(this.shot(p, o, XM_.specials.orie.A1.pj[0], 0, { k: 'J' })); } }
    if (o.id === 'safiya' && ++o.tn % 3 === 0 && o.tr < 3) o.tr++;
    if (m.slow) o.sl = Math.max(o.sl, m.slow); if (m.dot) o.dot = Math.max(o.dot, m.dot); if (o.id === 'bonta') this.petal(o); return m;
  }
  petal(o) { if (++o.tn % 3 === 0 && o.tr < 3) o.tr++; }
  start(p, k, ex = 0) { const m = p.M[k]; p.ex = ex; p.mv = m; p.st = 'atk'; p.f = 0; p.hitc = 0; p.hitn = 0; p.hl = -99; p.fresh = 1; const sl = /A/.test(k) ? (k === 'jA' ? p.js || 'A1' : k.slice(-2)) : k; if (m.cd) p.cd[sl] = m.cd * (this.isBloom(p) ? .5 : 1); if (k !== 'L' && k !== 'dL') this.emit('swing', { who: p.i, k }); else this.emit('swing', { who: p.i, k, light: 1 }); }
  isBloom(p) { return this.bloom === (p.i ? -1 : 1); }
  tryAct(p, o, rank = 0) {
    const fin = this.phase === 'finish'; if (this.phase !== 'fight' && !(fin && p.hp > 0)) return false; if (fin && this.press(p, 'S')) { const q = this.p[1 - p.i]; if (q.st === 'daze' && p.y <= 0) { this.use(p, 'S'); this.pr = []; const s = q.x >= p.x ? 1 : -1; p.face = s; q.face = -s; q.x = clampn(q.x, -WALL + 1, WALL - 1); p.x = q.x - s * 1.5; if (Math.abs(p.x) > WALL - .4) { p.x = Math.sign(p.x) * (WALL - .4); q.x = p.x + s * 1.5; } this.set(p, 'cine'); this.set(q, 'cine'); this.fin = { who: p.i, f: 0 }; this.emit('finisher', { who: p.i }); return true; } } const air = p.y > 0, d = p.in.d, fw = p.in[p.face > 0 ? 'r' : 'l'], can = k => RANK[k] > rank;
    if (!air) {
      if (this.press(p, 'S') && p.spark >= 300) { this.use(p, 'S'); p.spark -= 300; this.set(p, 'super'); p.hitc = 0; this.emit('super', { who: p.i }); return true; }
      if (!rank && this.press(p, 'T')) { this.use(p, 'T'); this.start(p, 'T'); return true; }
      for (const k of ['A1', 'A2']) if (this.press(p, k) && can(k)) { const ex = p.in.G && p.spark >= 100 && !this.isBloom(p); if (p.cd[k] > 0 && !ex) continue; this.use(p, k); if (ex) { p.spark -= 100; this.emit('ex', { who: p.i }); } this.start(p, (d ? 'd' : fw ? 'f' : '') + k, ex ? 1 : 0); return true; }
      for (const [b, ks] of [['W', d ? 'dW' : fw ? 'fW' : 'W'], ['H', d ? 'dH' : fw ? 'fH' : 'H'], ['L', d ? 'dL' : 'L']]) if (this.press(p, b)) { let k = ks; if (b === 'L' && p.mv && p.st === 'atk') { if (p.mv.k === 'L' || p.mv.k === 'dL') k = 'L2'; else if (p.mv.k === 'L2') k = 'L3'; else continue; } if (can(k)) { this.use(p, b); this.start(p, k); return true; } }
    } else for (const b of ['A1', 'A2']) if (this.press(p, b) && can('jA') && p.cd[b] <= 0 && !p.ja) { this.use(p, b); p.js = b; p.ja = 1; this.start(p, 'jA'); return true; }
    if (air) for (const [b, k] of [['W', 'jW'], ['H', 'jH'], ['L', 'jL']]) if (this.press(p, b) && can(k)) { this.use(p, b); this.start(p, k); return true; }
    return false;
  }
  jump(p) { p.ad = 0; p.ja = 0; if (p.id === 'futa' && p.tr < 3) p.tr++; this.set(p, 'jump'); const f = p.in.r ? 1 : p.in.l ? -1 : 0; p.vy = 0; p.jx = f * p.S.jx; p.buf.u = 0; }
  stepP(p, o) {
    p.f++; for (const k of ['A1', 'A2']) if (p.cd[k] > 0) p.cd[k]--; if (p.inv > 0) p.inv--; if (p.ctr > 0) p.ctr--;
    const inp = p.in, fwd = inp[p.face > 0 ? 'r' : 'l'], bk = inp[p.face > 0 ? 'l' : 'r'], live = this.phase === 'fight' || (this.phase === 'finish' && p.hp > 0), n = this.neutral(p);
    if (n && p.y <= 0) { const f = o.x >= p.x ? 1 : -1; if (f !== p.face && Math.abs(o.x - p.x) > .05) p.face = f; if (o.st !== 'hit' && o.st !== 'air' && o.st !== 'bound') { if (o.combo && o.st !== 'down') o.combo = 0; } }
    if (n) {
      if (live && this.tryAct(p, o)) return; if (live && this.press(p, 'D')) { this.use(p, 'D'); if (p.id === 'futa' && p.tr < 3) p.tr++; if (bk) { this.set(p, 'dashB'); p.inv = 7; } else this.set(p, 'dashF'); this.emit('dash', { who: p.i }); return; }
      if (live && p.buf.u > 0) return this.jump(p);
      if (p.st === 'dashF' || p.st === 'dashB') { if (p.st === 'dashF' && fwd && !inp.d) { p.vx = p.S.dash * .62 * p.face; return this.move(p); } if (p.f < (p.st === 'dashF' ? 15 : 20)) { p.vx *= .8; return this.move(p); } }
      const go = live ? (inp.d ? 'crouch' : fwd ? 'F' : bk ? 'B' : '') : ''; if (go === 'crouch') { if (p.st !== 'crouch') this.set(p, 'crouch'); p.vx = 0; } else if (go) { if (p.st !== 'walk') this.set(p, 'walk'); p.dir = go === 'F' ? 1 : -1; p.vx = p.face * (go === 'F' ? p.S.wf : -p.S.wb) * (p.sl > 0 ? .55 : 1) * (p.haste > 0 ? 1.35 : 1); } else { if (p.st !== 'idle') this.set(p, 'idle'); p.vx *= .6; } return this.move(p);
    }
    switch (p.st) {
      case 'dashF': p.vx = p.S.dash * p.face * (1 - p.f / 20) * (p.sl > 0 ? .6 : 1); break; case 'dashB': p.vx = -p.S.dash * 1.1 * p.face * (1 - p.f / 18); break;
      case 'jump': if (p.f === 4) { p.vy = p.S.jump; p.vx = p.jx; p.y = .01; this.emit('jump', { who: p.i }); } if (p.f > 4) { if (p.f > 7 && this.tryAct(p, o)) return; if (p.f > 7 && !p.ad && live && this.press(p, 'D')) { this.use(p, 'D'); p.ad = bk ? -1 : 1; this.set(p, 'adash'); this.emit('dash', { who: p.i, air: 1 }); break; } p.vy -= GRAV; if (this.land(p)) return; } break;
      case 'atk': {
        const m = p.mv, e = m.s + m.a + m.r; if (m.inv && p.f < m.inv) p.inv = 2;
        if (m.air) { if (m.dive && p.f === m.s) { p.vx = m.dive[0] * p.face; p.vy = m.dive[1]; } if (m.dive && p.f < m.s) { p.vy *= .6; p.vx *= .8; } else if (m.hover && p.f < m.s + m.a) p.vy *= .9; else if (!(m.dive && p.f < m.s + m.a && m.dive[1] < 0)) p.vy -= GRAV; if (m.proj && p.f === m.s) this.spawn(p, o, m); if (m.dive && m.quake && p.y + p.vy <= 0 && p.vy < 0) this.emit('quake', { who: p.i, x: p.x }); if (this.land(p)) return; if (p.hitc && this.tryAct(p, o, RANK[m.k])) return; if (p.f > e) { p.st = 'jump'; p.f = 8; p.mv = null; } break; }
        if (m.mv && p.f > m.s * .45 && p.f < m.s + m.a) p.vx = m.mv * p.face; else if (!(m.leap && p.y > 0) && (!m.slide || p.f < m.s || p.f > m.s + m.a)) p.vx *= .72;
        if (m.slide && p.f >= m.s && p.f < m.s + m.a) p.vx = m.slide * p.face * (p.hitc ? .55 : 1);
        if (m.rise) { if (p.f === m.s) p.vy = m.rise; if (p.f >= m.s) { p.vx = .03 * p.face; p.vy -= GRAV; if (p.y > 0 || p.vy > 0) { p.y += p.vy; if (p.y <= 0 && p.vy < 0) { p.y = 0; p.vy = 0; p.f = Math.max(p.f, e - 12); } } } }
        if (m.leap || m.warp === 'up') { const t0 = m.warp ? 19 : Math.max(3, m.s - 9); if (m.leap && p.f === t0) { p.vy = m.leap[1]; p.y = .01; p.vx = m.leap[0] * p.face; this.emit('jump', { who: p.i }); } if (p.f > t0 && p.y > 0) { p.vy -= GRAV * (m.warp ? 1.6 : 1); p.y += p.vy; if (p.y <= 0) { p.y = 0; p.vy = 0; p.vx = 0; p.f = Math.max(p.f, m.s + m.a); this.emit(m.quake ? 'quake' : 'step', { who: p.i, x: p.x }); } else if (p.f > m.s + m.a - 2) p.f = m.s + m.a - 2; } }
        if (m.quake && !m.leap && m.warp !== 'up' && p.f === m.s) this.emit('quake', { who: p.i, x: p.x });
        if (m.buff && p.f === m.s) { const b = m.buff, x = p.ex ? 1.5 : 1; if (b.red) { p.hp += p.red; p.red = 0; } if (b.heal) p.hp = Math.min(p.max, p.hp + b.heal * x); if (b.spark) this.gain(p, b.spark * x); if (b.power) p.pw = b.power * x; if (b.haste) p.haste = b.haste * x; this.emit('buff', { who: p.i, n: m.n }); }
        if (m.warp === 'up') { if (p.f === 8) { p.inv = 14; this.emit('warp', { who: p.i, x: p.x }); } if (p.f === 18) { p.x = clampn(o.x, -WALL + .5, WALL - .5); p.y = 2.9; p.vy = .02; this.emit('warp', { who: p.i, x: p.x, out: 1 }); } }
        if (m.warp === 1) { if (p.f === 8) { p.inv = 16; this.emit('warp', { who: p.i, x: p.x }); } if (p.f === 18) { const s = o.x >= p.x ? 1 : -1; let nx = o.x + s * 1.15; if (Math.abs(nx) > WALL - .3) nx = o.x - s * 1.15; p.x = nx; p.face = o.x >= p.x ? 1 : -1; this.emit('warp', { who: p.i, x: p.x, out: 1 }); } }
        if (m.proj && p.f === m.s) this.spawn(p, o, m);
        if (p.hitc && p.f <= m.s + m.a + 11 && !m.throw) { if (this.press(p, 'D') && p.spark >= 100) { this.use(p, 'D'); p.spark -= 100; this.set(p, 'dashF'); p.f = 4; this.emit('cancel', { who: p.i }); return; } if (p.buf.u > 0 && m.k === 'dH' && p.hitc === 2) { this.jump(p); p.jx = p.face * p.S.jx * .8; p.f = 2; return; } if (this.tryAct(p, o, RANK[m.k])) return; }
        if (p.f > e && p.y <= 0) { this.set(p, inp.d ? 'crouch' : 'idle'); } break;
      }
      case 'adash': if (p.f > 3 && this.tryAct(p, o)) return; p.vy = 0; p.vx = p.S.dash * 1.05 * p.face * p.ad * (1 - p.f / 26); if (p.f > 13) { p.st = 'jump'; p.f = 8; p.vx *= .8; } break;
      case 'daze': case 'gone': case 'clash': p.vx = 0; break;
      case 'super': { p.vx = 0; if (p.f < 6) { p.inv = 3; this.stop = p.f === 2 ? 46 : 0; } if (p.f >= 6 && p.f < 26) { p.vx = .2 * p.face * (Math.abs(o.x - p.x) > .9 ? 1 : .1); p.inv = 2; if (Math.abs(o.x - p.x) < SUPER.range * .42 + .3 && o.y < 1.8 && !p.hitc) this.superHit(p, o); } if (p.f > 54) this.set(p, 'idle'); break; }
      case 'hit': p.vx *= .86; if (this.press(p, 'S') && this.brk(p, o)) return; if (p.f > p.stun) { this.set(p, 'idle'); o.combo = 0; p.jug = 0; } break;
      case 'block': p.vx *= .84; if (p.f > p.stun) this.set(p, 'idle'); break;
      case 'air': case 'bound': if (this.press(p, 'S') && this.brk(p, o)) return; p.vy -= GRAV * (.92 + p.jug * .10); p.y += p.vy; if (p.y <= 0 && p.vy < 0) { p.y = 0; this.emit('land', { who: p.i, hard: p.vy < -.14 }); if (p.hp <= 0 && p.f < 200 && !p.bounced) { p.bounced = 1; p.vy = .055; p.y = .01; p.vx *= .5; break; } p.vy = 0; this.set(p, 'down'); p.combo0 = o.combo; o.combo = 0; p.jug = 0; p.wall = 0; } break;
      case 'down': p.vx *= .82; p.inv = 3; if (p.hp > 0 && p.f > (['L', 'H', 'W', 'G', 'u'].some(b => p.in[b]) ? 13 : 26)) { this.set(p, 'getup'); } else if (p.hp <= 0 && this.phase === 'finish' && p.f > 22) this.set(p, 'daze'); break;
      case 'getup': p.vx = 0; p.inv = 9; if (p.f > 18) { this.set(p, 'idle'); p.tinv = 12; } break;
      case 'thrower': p.vx = 0; if (p.f === 22) { o.x = p.x + p.face * .7; this.damage(p, o, { d: ((p.tm && p.tm.d) || 105) * p.S.dmg, throw: 1 }); this.set(o, 'air', { vy: .13, vx: .12 * p.face, y: .3, jug: 3 }); this.stop = 10; this.emit('hit', { who: p.i, x: o.x, y: 1, pow: 3, k: 'T' }); } if (p.f > 42) this.set(p, 'idle'); break;
      case 'thrown': { p.vx = 0; const q = clamp01(p.f / 20); p.x = o.x + o.face * (.72 - q * .1); p.y = 0; break; }
      case 'breaker': p.vx *= .8; p.inv = 2; if (p.f > 24) this.set(p, 'idle'); break;
      case 'win': p.vx = 0; break;
    }
    if (p.tinv > 0) p.tinv--; this.move(p);
  }
  brk(p, o) { if (p.spark < 200 || p.hp <= 0 || this.phase !== 'fight') return false; this.use(p, 'S'); p.spark -= 200; p.y = 0; p.vy = 0; this.set(p, 'breaker'); p.jug = 0; o.combo = 0; this.emit('breaker', { who: p.i, x: p.x }); this.stop = 14; if (Math.abs(o.x - p.x) < 3 && o.inv <= 0) this.set(o, 'air', { vy: .10, vx: -.16 * o.face, y: Math.max(.02, o.y), jug: 4 }); return true; }
  land(p) { p.y += p.vy; if (p.y <= 0 && p.vy < 0) { p.y = 0; p.vy = 0; this.set(p, 'idle'); this.emit('step', { who: p.i }); return true; } return false; }
  move(p) { p.x += p.vx; const lim = WALL - p.S.w; if (Math.abs(p.x) > lim) { if (p.st === 'air' && Math.abs(p.vx) > .115 && !p.wall && p.y > .05) { p.wall = 1; p.vx = -Math.sign(p.x) * .045; p.vy = .125; this.stop = 9; this.emit('wall', { who: p.i, x: p.x, y: p.y + .8 }); } p.x = Math.sign(p.x) * lim; } }
  bodies() { const [a, b] = this.p, d = b.x - a.x, m = a.S.w + b.S.w - .06; if ([a, b].some(p => p.st === 'thrown' || p.st === 'down' || (p.mv && p.mv.warp && p.f > 8 && p.f < 19))) return; const ha = a.S.h * .8, hb = b.S.h * .8; if (a.y > hb || b.y > ha) return; if (Math.abs(d) < m) { const s = d >= 0 ? 1 : -1, q = (m - Math.abs(d)) / 2; a.x -= s * q; b.x += s * q; for (const [p, r] of [[a, b], [b, a]]) { const l = WALL - p.S.w; if (Math.abs(p.x) > l) { const e = Math.abs(p.x) - l; p.x = Math.sign(p.x) * l; r.x -= Math.sign(p.x) * e; } } } if (Math.abs(b.x - a.x) > 7.2) { const s = Math.sign(b.x - a.x), e = (Math.abs(b.x - a.x) - 7.2) / 2; a.x += s * e; b.x -= s * e; } }
  hurt(p) { const c = p.st === 'crouch' || (p.st === 'block' && p.low) || (p.mv && (/^d[LW]/.test(p.mv.k) || (p.mv.low && p.f > 5))); if (p.st === 'air' || p.st === 'bound') return { x: p.x, w: p.S.w + .16, y0: p.y, y1: p.y + p.S.h * .72 }; return { x: p.x, w: p.S.w + .05, y0: p.y + (p.y > 0 ? .15 : 0), y1: p.y + p.S.h * (c ? .64 : 1) }; }
  hits(p, o) {
    const m = p.mv; if (p.st !== 'atk' || !m || (m.proj && !m.d) || m.parry || m.buff || p.f < m.s || p.f >= m.s + m.a) return; const mult = m.multi || 1; if (p.hitn >= mult || p.f - p.hl < (m.ivl || 8)) return;
    if (m.throw) { if (Math.abs(o.x - p.x) < m.reach + o.S.w - .05 && o.y <= 0 && p.hitc === 0 && !['hit', 'block', 'air', 'bound', 'down', 'getup', 'thrown', 'thrower', 'jump', 'super', 'breaker'].includes(o.st) && !(o.tinv > 0) && o.inv <= 0) { p.hitc = 1; if (o.buf.T > 0 || (o.st === 'atk' && o.mv.throw)) { this.emit('tech', { x: (p.x + o.x) / 2 }); this.set(p, 'dashB'); this.set(o, 'dashB'); this.stop = 8; return; } p.tm = m; this.set(p, 'thrower'); this.set(o, 'thrown'); this.emit('throw', { who: p.i }); } return; }
    const h = this.hurt(o), a0 = p.x - (m.both ? m.reach : .1) * p.face, a1 = p.x + (m.reach + ((this.isBloom(p) || p.ex) && m.cd ? .3 : 0) + (p.id === 'amara' && /W/.test(m.k) && p.tr > .5 ? m.reach * .16 : 0)) * p.face, lo = Math.min(a0, a1), hi = Math.max(a0, a1), y0 = p.y + m.y[0] * p.S.h, y1 = p.y + m.y[1] * p.S.h; if (hi < h.x - h.w || lo > h.x + h.w || y1 < h.y0 || y0 > h.y1) return;
    if (this.strike(p, o, { ...m, d: m.d * p.S.dmg }, { x: clampn(a1 - .15 * p.face, h.x - h.w * .6, h.x + h.w * .6), y: clampn((y0 + y1) / 2 + (m.vy ? .1 : 0), h.y0 + .2, h.y1 - .1) })) { p.hitn++; p.hl = p.f; }
  }
  guards(o, m) { if (o.y > 0 || !(o.gb > 0)) return false; if (!(this.neutral(o) || o.st === 'block')) return false; if (this.phase !== 'fight') return false; if (o.in.G) return true; if (m.lv === 'low') return !!o.in.d; if (m.lv === 'over') return !o.in.d; return true; }
  strike(p, o, m, at, proj) {
    if (o.inv > 0 || ['down', 'getup', 'thrown', 'thrower', 'breaker', 'win'].includes(o.st)) return false; const dir = proj ? (proj.vx ? Math.sign(proj.vx) : (o.x >= proj.x ? 1 : -1)) : p.face, bl = this.isBloom(p);
    if (o.st === 'atk' && o.mv.parry && o.f >= o.mv.parry[0] && o.f <= o.mv.parry[1] && m.k !== 'S' && !m.parried) return this.answer(o, p, proj);
    if (this.guards(o, m)) {
      const just = o.gb <= 7 && o.st !== 'block', chip = just ? 0 : m.d * (m.chip || 0) * (bl ? 1.6 : 1) * (o.in.G ? 1.5 : 1); const c = Math.min(chip, o.hp - 1); o.hp -= c; o.red = Math.min(o.red + c, o.max - o.hp); o.low = !!o.in.d; this.set(o, 'block', { stun: just ? 5 : m.bs, vx: just ? 0 : dir * m.kb * .8 / o.S.wt }); if (!proj) { p.hitc = p.hitc || 1; if (Math.abs(o.x) > WALL - o.S.w - .05 || just) p.vx = -p.face * m.kb * .8; if (just) p.f = Math.max(p.f, m.s + m.a - 1) - 6; }
      this.stop = just ? 14 : Math.max(4, m.st - 3); this.gain(o, just ? 26 : m.d * .22); this.gain(p, m.d * .15); if (just) this.push(o, 7); if (just) o.stat.just++; else o.stat.blk++; if (o.id === 'bonta') this.petal(o); this.emit(just ? 'just' : 'block', { who: p.i, x: at.x, y: at.y, pow: m.d }); return true;
    }
    if ((o.st === 'atk' && (o.mv.arm || (o.id === 'bonta' && o.tr > 0 && /[HW]/.test(o.mv.k))) && o.f < o.mv.s + 2 && !o.armu) && m.k !== 'S') { o.armu = 1; if (!o.mv.arm) o.tr--; const d = m.d * .5; o.hp = Math.max(1, o.hp - d); this.stop = 8; if (!proj) p.hitc = 1; this.emit('armor', { who: o.i, x: at.x, y: at.y }); return true; }
    const ctr = o.st === 'atk' && o.f < o.mv.s + o.mv.a; m = this.trait(p, o, m); p.combo++; p.stat.hits++; p.stat.max = Math.max(p.stat.max, p.combo); this.damage(p, o, m, ctr); if (ctr) { o.ctr = 40; this.emit('counter', { who: p.i }); }
    if (!proj) p.hitc = 2; this.stop = m.st + (ctr ? 4 : 0) + (m.d > 90 ? 2 : 0); o.armu = 0; const air = o.y > 0 || o.st === 'air' || o.st === 'bound', kb = m.kb / o.S.wt;
    if (o.hp <= 0) this.set(o, 'air', { vy: .13, vx: dir * Math.max(.08, kb), y: Math.max(o.y, .02), bounced: 0 });
    else if (m.vy || air) { o.jug += air ? 1 : 0; const vy = air ? (m.vy > .15 ? .125 : m.vy < 0 ? -.14 : .088) - o.jug * .004 : Math.abs(m.vy); this.set(o, 'air', { vy, vx: dir * (air ? Math.min(kb, .09) + .012 : kb), y: Math.max(o.y, .02) }); if (m.kb >= .15) o.vx = dir * kb; }
    else { this.set(o, 'hit', { stun: Math.max(10, m.hs - Math.floor(p.combo * .7) + (ctr ? 7 : 0)), vx: dir * kb, high: m.lv !== 'low' && at.y > o.y + o.S.h * .55 }); }
    if (!proj && Math.abs(o.x) > WALL - o.S.w - .05 && !air) p.vx = -p.face * kb * .9; if (m.pull && !proj) { const tx = p.x + p.face * 1.0; this.set(o, 'hit', { stun: m.hs, vx: (tx - o.x) * .15, high: 1 }); }
    this.emit('hit', { who: p.i, x: at.x, y: at.y, pow: m.d > 85 ? 3 : m.d > 55 ? 2 : 1, k: m.k, combo: p.combo, d: Math.round(m.d), launch: m.vy > .15, face: dir, proj: proj && proj.type }); return true;
  }
  damage(p, o, m, ctr) { const n = p.combo, sc = Math.max(.3, 1 - .11 * Math.max(0, n - 2)), d = m.d * .9 * sc * (this.isBloom(p) ? 1.2 : 1) * (ctr ? 1.2 : 1) * (this.o.dmg ? this.o.dmg[p.i] : 1); if (n <= 1) p.cdmg = 0; p.cdmg += d; p.stat.dmg += d; o.hp = Math.max(0, o.hp - d); if (this.o.train && o.hp <= 1) o.hp = 1; if (o.hp < .5) o.hp = 0; o.red = Math.min(o.red * .5 + (m.throw ? 0 : d * .12), o.max - o.hp); const h = Math.min(p.red, d * .5); p.hp += h; p.red -= h; this.gain(p, d * .42); this.gain(o, d * .34); this.push(p, d * .24); }
  gain(p, v) { p.spark = Math.min(300, p.spark + v); }
  push(p, v) { if (this.bloom || this.phase !== 'fight') return; this.sky = clampn(this.sky + (p.i ? -v : v), -100, 100); if (Math.abs(this.sky) >= 100) { this.bloom = Math.sign(this.sky); this.bloomT = 480; this.emit('bloom', { who: this.bloom > 0 ? 0 : 1 }); p.cd.A1 = p.cd.A2 = 0; } }
  superHit(p, o) {
    if (o.inv > 0 || ['down', 'getup', 'thrown', 'breaker'].includes(o.st)) return; p.hitc = 1; const air = o.y > 0 || o.st === 'air';
    if (!air && this.guards(o, { lv: 'mid' })) { this.set(o, 'block', { stun: 26, vx: p.face * .2 }); const c = Math.min(o.hp - 1, 60); o.hp -= c; o.red += c; this.stop = 14; p.f = 26; this.emit('block', { who: p.i, x: o.x, y: 1.2, pow: 120 }); return; }
    this.cine = { who: p.i, f: 0 }; this.pr = []; p.y = 0; o.y = 0; p.vx = o.vx = 0; let c = clampn(p.x, -WALL + 2, WALL - 2); p.x = c - p.face * 0; o.x = c + p.face * 1.7; if (Math.abs(o.x) > WALL - .5) { o.x = Math.sign(o.x) * (WALL - .5); p.x = o.x - p.face * 1.7; } this.set(p, 'cine'); this.set(o, 'cine'); p.combo++; this.emit('cine', { who: p.i });
  }
  stepCine() {
    const c = this.cine, p = this.p[c.who], o = this.p[1 - c.who]; c.f++; p.f = o.f = c.f; for (const [t, d] of SUPER.ticks) if (c.f === t) { const x = d * p.S.dmg * Math.max(.55, 1 - .06 * (p.combo - 1)) * (this.o.dmg ? this.o.dmg[p.i] : 1); o.hp = Math.max(this.o.train ? 1 : 0, o.hp - x); p.cdmg = (p.combo > 1 ? p.cdmg : p.cdmg0 || 0) + x; p.combo++; this.emit('cinehit', { who: c.who, n: t, last: d > 100, x: o.x }); }
    if (c.f >= SUPER.len) { this.cine = null; if (o.hp <= 0) this.fromCine = 1; p.stat.sup++; p.stat.max = Math.max(p.stat.max, p.combo); this.set(p, 'idle'); this.set(o, 'air', { vy: .14, vx: .10 * p.face, y: .3, jug: 5, bounced: 0 }); this.stop = 0; }
  }
  /* ---------- powers that leave the hand ---------- */
  spawn(p, o, m) {
    const b = this.isBloom(p) || p.ex, f = p.face, D = p.S.dmg, add = q => { this.pr.push({ own: p.i, id: p.id, t: 0, vx: 0, vy: 0, hits: 1, hl: -99, ivl: 10, r: .3, ...q, m: { hs: 24, bs: 15, kb: .09, lv: 'mid', st: 8, chip: .15, k: m.k, ...q.m, d: q.m.d * D } }); };
    if (m.pj) { /* described in moves.js */ } else if (p.id === 'hibari') for (let k = 0; k < (b ? 3 : 1); k++) add({ type: 'rocket', x: p.x + f * .9, y: 1.35, vx: f * (.115 + k * .012), vy: b ? (k - 1) * .018 : 0, life: 74, r: .34, m: { d: b ? 52 : 74, kb: .13, vy: k === 2 ? .12 : 0, kd: 1 } });
    if (!m.pj && p.id === 'bonta') m.k === 'A1' ? add({ type: 'petals', x: p.x + f * 1.0, y: 1.0, vx: f * (b ? .062 : .048), life: b ? 190 : 150, hits: b ? 6 : 4, ivl: 11, r: b ? .78 : .62, m: { d: 24, kb: .035, st: 4, hs: 23 } }) : [0, 1, 2].slice(0, b ? 3 : 1).forEach(k => add({ type: 'roots', x: clampn(o.x + (o.vx || 0) * 8 + (k - (b ? 1 : 0)) * 1.1 * (b ? 1 : 0), -WALL, WALL), y: .7, delay: 20 + k * 5, life: 52 + k * 5, r: .62, m: { d: 88, vy: .16, kb: .02, st: 11, lv: 'low', kd: 1 } }));
    if (!m.pj && p.id === 'nagi') for (let k = 0; k < (b ? 2 : 1); k++) add({ type: 'koi', x: p.x + f * 1.1, y: 1.1, vx: f * .082, wave: k ? -1 : 1, life: 112, hits: 2, ivl: 14, r: .42, m: { d: 40, kb: .06, hs: 26, st: 7 } });
    if (!m.pj && p.id === 'ume') for (let k = 0; k < (b ? 3 : 1); k++) add({ type: 'bolt', x: clampn(o.x + (b ? (k - 1) * 1.2 : 0), -WALL, WALL), y: 1.4, delay: 24 + k * 7, life: 40 + k * 7, r: .5, tall: 1, m: { d: 86, kb: .03, vy: .12, st: 12, kd: 1 } });
    if (!m.pj && p.id === 'amara') add({ type: 'moon', x: p.x + f * (b ? 2.4 : 2.0), y: 3.1, vx: f * .022, vy: -.012, life: b ? 130 : 110, hits: 4, ivl: 14, r: b ? .95 : .74, well: b ? .034 : .02, m: { d: 32, kb: .01, hs: 24, st: 5 } });
    if (m.pj) for (const q of m.pj) for (let k = 0; k < q.n + (b && q.n < 5 && q.path !== 'mine' ? 1 : 0); k++) this.pr.push(this.shot(p, o, q, k, m, b));
    this.emit('cast', { who: p.i, k: m.k, x: p.x });
  }
  shot(p, o, q, k, m, b) {
    const f = p.face, air = p.y > 0, x = q.at ? clampn(o.x + (o.vx || 0) * 8 + (k ? (k % 2 ? 1 : -1) * 1.1 : 0), -WALL, WALL) : p.x + f * ((q.dx || .9) + k * (q.step || 0)), y = (air ? p.y : 0) + (q.y || 1), v = q.sp + (q.dsp || 0) * k;
    return { own: p.i, id: p.id, type: 'x', look: q.look, path: q.path, c: q.c, x, y: q.path === 'home' && q.n > 1 ? y + (k - 1) * (q.spread || .4) : y, y0: y, vx: ['pillar', 'mine'].includes(q.path) ? 0 : f * v, vy: q.path === 'line' ? (q.vy || 0) + (q.fan ? (k - 1) * q.fan : 0) : q.path === 'bounce' ? q.vy + k * .012 : 0, f, sp: v, ph: k * 2.1, amp: q.amp || 0, wall: q.wall, tall: q.tall, t: 0, life: q.life + (q.ddelay || 0) * k, delay: q.path === 'mine' ? q.arm : q.delay ? q.delay + (q.ddelay || 0) * k : 0, act: q.path === 'mine' ? 9999 : q.act || 7, hits: q.hits + (b && q.hits > 1 ? 1 : 0), hl: -99, ivl: q.ivl, r: q.r * (b ? 1.2 : 1), m: { ...q.m, k: m.k, d: q.m.d * p.S.dmg * (b ? 1.12 : 1) } };
  }
  fly(q, o) { // how each kind of shot travels
    const p = this.p[q.own]; switch (q.path) {
      case 'wave': q.y = q.y0 + Math.sin(q.t * .1 + q.ph) * q.amp; break;
      case 'boom': q.vx -= q.f * .0036; if (q.vx * q.f < 0 && !q.back) { q.back = 1; q.hl = -99; } if (q.back && (q.x - p.x) * q.f < .3) q.dead = 1; break;
      case 'home': { const a = Math.atan2(o.y + o.S.h * .55 - q.y, o.x - q.x), c = Math.atan2(q.vy, q.vx); let d = a - c; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; const n = c + clampn(d, -.045, .045); q.vx = Math.cos(n) * q.sp; q.vy = Math.sin(n) * q.sp; if (q.y < .25) { q.y = .25; q.vy = Math.abs(q.vy); } break; }
      case 'bounce': q.vy -= .0062; if (q.y < q.r && q.vy < 0) { q.y = q.r; q.vy = Math.max(.07, -q.vy * .86); this.emit('bonk', { x: q.x }); } if (q.wall && Math.abs(q.x) > WALL - .1 && q.x * q.vx > 0) { q.vx *= -1; q.hl = Math.min(q.hl, q.t - 6); } break;
    }
  }
  projectiles() {
    for (const q of this.pr) {
      const p = this.p[q.own], o = this.p[1 - q.own]; q.t++; q.x += q.vx; q.y += q.vy; if (q.path) this.fly(q, o); if (q.type === 'koi') q.y = .95 + Math.sin(q.t * .11) * .55 * q.wave; if (q.type === 'petals') q.y = 1.0 + Math.sin(q.t * .07) * .12; if (q.type === 'moon') { if (q.y < 1.0) { q.y = 1.0; q.vy = 0; } if (this.phase === 'fight' && !['down', 'getup'].includes(o.st) && Math.abs(o.x - q.x) < 2.6) o.x += Math.sign(q.x - o.x) * q.well * Math.min(1, Math.abs(q.x - o.x)); }
      if (q.dead) continue; if (q.path === 'line' && q.y < .05) { q.dead = 1; this.emit('pop', { x: q.x, y: .1, who: q.own }); continue; }
      if (Math.abs(q.x) > WALL + .6 || q.t > q.life) { q.dead = 1; if (q.type === 'rocket') this.emit('burst', { x: q.x, y: q.y, who: q.own }); continue; }
      if (q.delay) { if (q.t === q.delay) this.emit(q.type === 'bolt' ? 'bolt' : q.path ? 'erupt' : 'roots', { x: q.x, who: q.own, look: q.look }); if (q.t < q.delay || q.t > q.delay + (q.act || 7)) continue; }
      if (o.st === 'atk' && o.mv.reflect && o.f >= o.mv.s && o.f < o.mv.s + o.mv.a && !q.delay && Math.abs(q.x - o.x) < 1.6) { q.dead = 1; this.emit('clash', { x: q.x, y: q.y }); continue; }
      if (q.t - q.hl < q.ivl) continue; const h = this.hurt(o), dx = Math.max(0, Math.abs(h.x - q.x) - h.w), dy = q.tall ? 0 : Math.max(0, h.y0 - q.y, q.y - h.y1); if (dx * dx + dy * dy < q.r * q.r && this.strike(p, o, q.m, { x: (o.x + q.x) / 2, y: q.tall ? h.y1 * .6 : clampn(q.y, h.y0, h.y1) }, q)) { q.hl = q.t; if (--q.hits <= 0) { if (!(q.path === 'pillar')) q.dead = 1; else q.hl = 1e9; if (q.path && q.path !== 'pillar') this.emit('pop', { x: q.x, y: q.y, who: q.own }); if (q.type === 'rocket') this.emit('burst', { x: q.x, y: q.y, who: q.own }); } }
    }
    for (const a of this.pr) for (const b of this.pr) if (a.own < b.own && !a.dead && !b.dead && !a.delay && !b.delay && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) { this.emit('clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); for (const q of [a, b]) if (--q.hits <= 0 || q.type === 'rocket') q.dead = 1; else q.hl = q.t; }
    this.pr = this.pr.filter(q => !q.dead);
  }
}
const clampn = (x, a, b) => x < a ? a : x > b ? b : x, clamp01 = x => clampn(x, 0, 1);

/* ---------- computer opponent ---------- */
class Bot {
  constructor(i, lvl = 3, seed = 1) { this.i = i; this.lvl = lvl; this.s = seed * 7919 + 13; this.plan = []; this.wait = 20; this.hold = {}; this.seen = null; this.gu = 0; }
  R() { return (this.s = this.s * 48271 % 2147483647) / 2147483647; }
  think(S) {
    const p = S.p[this.i], o = S.p[1 - this.i], L = this.lvl, d = Math.abs(o.x - p.x), F = p.face > 0 ? 'r' : 'l', B = p.face > 0 ? 'l' : 'r', out = {}, R = () => this.R(), skill = [0, .12, .30, .52, .74, .92][L], M = p.M;
    this.sp = p.spark; if (S.clash) { const n = [0, 15, 12, 9, 7, 5][L]; return S.clash.f % n < n / 2 ? { L: 1 } : {}; } if (S.phase === 'finish' && p.hp > 0 && o.st === 'daze') { if (L >= 2 && o.f > 60) out.S = o.f % 20 < 4 ? 1 : 0; else if (L < 2 && d > 1.2) out[F] = 1; else if (L < 2 && o.f > 90) out.W = 1; return out; }
    if (S.phase !== 'fight' || S.cine) return out;
    // guard: notice an attack once, decide once
    const threat = (o.st === 'atk' && o.mv && !o.mv.proj && d < (o.mv.reach || 1) + 1.0 && o.f < o.mv.s + o.mv.a) ? o.mv : S.pr.some(q => q.own !== this.i && (q.delay ? Math.abs(q.x - p.x) < 1 && q.t < q.delay + 6 : Math.abs(q.x - p.x) < 1.9)) ? { lv: 'mid', k: 'proj' } : null, key = threat ? threat.k + (o.mv === threat ? o.hitn + '' + (o.f < 2) : '') : null;
    if (threat && this.seen !== key) { this.seen = key; if (R() < .18 + skill * .72) this.gu = 16 + R() * 8 | 0; } if (!threat) this.seen = null; if (o.st === 'super' && this.gu < 5 && R() < skill * .2) this.gu = 34;
    if (p.st === 'block') this.gu = Math.max(this.gu, 6); if (this.gu > 0) { this.gu--; if (threat && threat.throw) this.gu = 0; else { out[B] = 1; const low = threat && threat.lv === 'low', ov = threat && threat.lv === 'over'; if (low ? R() < .5 + skill * .5 : !ov && p.st === 'block' && p.low) out.d = 1; if (this.gu === 0 && R() < skill) { this.plan = this.pick(['dL', 'L', 'T'], S); } return out; } }
    if (['hit', 'air'].includes(p.st)) { if (p.spark >= 200 && o.combo > 3 && L >= 3 && R() < .012 * L) out.S = 1; this.plan = []; return out; }
    if (o.st === 'atk' && o.mv.throw && R() < skill * .25) out.T = 1;
    // confirm a hit into a string
    if (p.st === 'atk') { if (p.hitc === 2 && this.t0 !== p.mv.k) { this.t0 = p.mv.k; if (R() < .25 + skill * .75) { const k = p.mv.k; if (p.spark >= 300 && L >= 3 && R() < .5) out.S = 1; else if (k === 'dH' && R() < .4 + skill * .5) { out.u = 1; out[F] = 1; this.plan = ['w9', 'jL', 'w5', 'jH', 'w6', 'jW']; } else { const nx = { L: 'L', dL: 'L', L2: R() < .5 ? 'dH' : 'L', L3: 'A2', H: 'W', W: R() < .5 ? 'A1' : 'A2', dH: 'A2', dW: 'A1', fW: 'A1', jL: 'jH', jH: 'jW' }[k]; if (nx) this.plan = [nx]; } } } } else this.t0 = null;
    if (this.plan.length) { let q = this.plan[0]; if (q[0] === 'w') { const n = +q.slice(1) - 1; if (n <= 0) this.plan.shift(); else this.plan[0] = 'w' + n; return out; } this.plan.shift(); return this.key(q, out, F, B); }
    if (this.wait > 0) { this.wait--; return Object.assign(out, this.hold); }
    const spc = tag => { const L2 = XM_.KEYS.filter(k => M[k].u === tag && p.cd[k.slice(-2)] <= 0); return L2.length ? L2[Math.floor(R() * L2.length)] : null; }; { const far = d > M.W.reach + o.S.w, tag = o.st === 'atk' && d < 1.6 && R() < skill * .3 ? 'def' : o.y > .7 && d < 1.7 ? 'anti' : d < 1.1 + o.S.w ? (R() < .35 ? 'grab' : 'close') : far ? (R() < .12 && d > 3.4 && p.hp < p.max * .7 ? 'free' : 'far') : 'mid', k = R() < .24 + skill * .14 ? spc(tag) : null; if (k) { this.wait = 14; return this.key(k, out, F, B); } }
    this.hold = {}; const r = R(), close = d < M.L.reach + o.S.w + .25, mid = d < M.W.reach + o.S.w + .1; this.wait = Math.round((26 - L * 4) * (.4 + R()));
    if (o.st === 'down' || o.st === 'getup') { if (r < .5) this.hold = { [d > 1.3 ? F : B]: 1 }; else if (r < .6 && p.cd.A2 <= 0 && !['hibari', 'futa', 'orie'].includes(p.id)) return this.key('A2', out, F, B); this.wait = 10; return out; }
    if (p.spark >= 300 && d < 2.2 && L >= 2 && (o.st === 'atk' && o.f > o.mv.s) && r < skill) return this.key('S', out, F, B);
    if (o.y > .7 && d < 1.5 && r < .15 + skill * .6) return this.key(p.id === 'hibari' && p.cd.A2 <= 0 ? 'A2' : 'dH', out, F, B);
    if (close) { const k = r < .34 ? 'L' : r < .46 ? 'dL' : r < .52 ? 'H' : r < .58 ? 'fH' : r < .68 ? 'T' : r < .76 ? 'fW' : r < .84 ? 'dH' : r < .90 ? 'dW' : 'back'; if (k === 'back') { this.hold = { [B]: 1 }; return out; } return this.key(k, out, F, B); }
    if (mid) { const k = r < .28 ? 'W' : r < .38 ? 'dW' : r < .48 ? 'fW' : r < .68 ? 'dash' : r < .80 ? 'A2' : r < .88 ? 'jumpin' : 'F'; if (k === 'F') { this.hold = { [F]: 1 }; return out; } if (k === 'dash') { out.D = 1; this.plan = ['w9', R() < .3 ? 'T' : 'L']; return out; } if (k === 'jumpin') { out.u = 1; out[F] = 1; this.plan = ['w22', R() < .35 ? 'jA' : R() < .5 ? 'jH' : 'jW']; return out; } return this.key(k, out, F, B); }
    if (r < .14 && p.cd.A1 <= 0 && M.A1.u !== 'grab' && (p.id !== 'amara' || d < 4.6)) return this.key('A1', out, F, B); if (r < .24 && p.cd.A2 <= 0 && !['hibari', 'futa', 'orie'].includes(p.id)) return this.key('A2', out, F, B); if (r < .62) { out.D = 1; out[F] = 1; this.hold = { [F]: 1 }; this.wait = 12; return out; } if (r < .70) { out.u = 1; out[F] = 1; this.plan = R() < .5 ? ['w16', 'D', 'w7', 'jH'] : ['w28', 'jH']; return out; } this.hold = { [r < .93 ? F : B]: 1 }; this.wait = 14 + R() * 16 | 0; return out;
  }
  pick(a) { return [a[Math.floor(this.R() * a.length)]]; }
  key(k, out, F) { if (/A/.test(k) && this.sp >= 170 && this.R() < .28) out.G = 1; if (k[0] === 'd' && k !== 'dash') out.d = 1; if (k[0] === 'f') out[F] = 1; out[k.replace(/^j(?=A)/, '').replace(/^[dfj](?=[LHWA])/, '').replace(/^A$/, 'A1').replace(/^L\d/, 'L')] = 1; return out; }
}
if (typeof module !== 'undefined') module.exports = { Sim, Bot, MOVES, STATS, WALL, SUPER };
