/* ZOMBIE KITTENS prototype: world, player, enemies, horde, bosses, rendering */
let VW = 1280; const VH = 720, TAU = Math.PI * 2, A = DATA.atlas;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const slugId = n => n.toLowerCase();

/* ---------- the nine kittens ---------- */
const KITS = [
  { n: 'CeCe', c: '#c65cff', sp: 4.9, hp: 5, pw: 'Mind Freeze', d: 'Blind, and never misses. Freezes every creature on screen; frozen prey takes triple damage.', p: .95 },
  { n: 'Winky', c: '#ff5a4a', sp: 5.1, hp: 5, pw: 'Laser Eye', d: 'One eye, one enormous laser. Burns through everything in a line.', p: 1.05 },
  { n: 'Zoink', c: '#ffd23f', sp: 5, hp: 5, pw: 'Boom Whine', d: 'Whines so loud that everything nearby explodes.', p: 1.35 },
  { n: 'Lola', c: '#fff36b', sp: 6.4, hp: 4, pw: 'Lightning Zoom', d: 'Lightning speed for 7 seconds, triple jumps, and shocks all she touches.', p: 1.2, jumps: 3 },
  { n: 'Roscoe', c: '#2fd4bd', sp: 5.2, hp: 5, pw: 'Teleport', d: 'Vanishes, appears beside his prey, and strikes. Up to six in a row.', p: 1 },
  { n: 'MooMoo', c: '#ff9a1f', sp: 4.4, hp: 7, pw: 'Brute Force', d: 'Invincible for 20 seconds. Runs straight through his prey.', p: .72, dmg: 1.4 },
  { n: 'Tucker', c: '#aab6d6', sp: 5.1, hp: 5, pw: 'Claw-nado', d: 'Becomes a tornado of claws. Hold jump to fly.', p: .85 },
  { n: 'Gypsy', c: '#ff7a3d', sp: 5.1, hp: 5, pw: 'Giant Claws', d: 'Scratches launch giant claws across the screen for 9 seconds.', p: 1.1 },
  { n: 'Finnie', c: '#8ee02a', sp: 5, hp: 5, pw: 'Acid Hairball', d: 'Hairballs turn acidic, pierce prey, and leave burning pools.', p: 1.12 }
];

/* ---------- images ---------- */
const IMG = {};
const packed = {};
/** the online build ships art in packs (js/art-*.js) listed in window.PACKS; the offline build uses single files */
function getPacks(names) {
  return Promise.all([...new Set(names.map(n => window.PACKS && PACKS[n]).filter(Boolean))].map(p => packed[p] = packed[p] || new Promise(res => { const s = document.createElement('script'); s.src = 'js/art-' + p + '.js'; s.onload = res; s.onerror = () => { packed[p] = null; res(); }; document.head.append(s); })));
}
async function load(names, onp) {
  let done = 0; const list = [...new Set(names)].filter(n => !IMG[n] && !Extras.has(n) && !Boss.has(n) && !Boss.wild(n));
  if (!list.length) { onp && onp(1); return; }
  await getPacks(list);
  return Promise.all(list.map(n => new Promise(res => {
    const i = new Image(); i.onload = i.onerror = () => { if (i.width) IMG[n] = i; onp && onp(++done / list.length); res(); };
    i.src = (window.EMBED && EMBED[n]) || 'a/' + n + '.webp';
  })));
}
const url = n => (window.EMBED && EMBED[n]) || 'a/' + n + '.webp';
const ANCHOR = { k: [250, 462], c: [250, 462], p: [232, 640], b: [250, 462], CL: [330, 420], q: [250, 462] };
let cv, ctx;
/** draw one trimmed frame. k = world pixels per 512-unit design pixel */
function spr(atl, st, i, x, y, k, flip = false, sx = 1, sy = 1) {
  if (Boss.wild(atl)) return Boss.small(ctx, atl, st, i, x, y, k, flip, sx, sy); if (Extras.has(atl)) return Extras.draw(ctx, atl, st, i, x, y, k, flip, sx, sy); if (Boss.has(atl)) return Boss.portrait(ctx, atl, performance.now() / 16.667, x, y, k * 1.1);
  const a = A[atl], s = a && a.s[st]; if (!s || !IMG[atl]) return; const f = s[clamp(Math.floor(i * s.length / 8 + 1e-4), 0, s.length - 1)]; if (!f) return;
  let an = atl === 'b_zombieturnedpeople' ? ANCHOR.p : atl === 'b_meltdown' ? [256, 462] : ANCHOR[atl[0]]; if (st === 'climb') an = ANCHOR.CL;
  ctx.save(); ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * k * sx, k * sy);
  ctx.drawImage(IMG[atl], f[0], f[1], f[2], f[3], f[4] / a.px - an[0], f[5] / a.px - an[1], f[2] / a.px, f[3] / a.px); ctx.restore();
}
/** draw a loose sprite (props, items, projectiles, fx) centred on x,y; size = width of its full design box */
function img(atl, st, i, x, y, size, rot = 0, flip = false, src = A[atl], im = IMG[atl]) {
  const f = src && src.s ? src.s[st] && src.s[st][i] : null; if (!f || !im) return; const k = size / 512;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip ? -k : k, k); ctx.drawImage(im, f[0], f[1], f[2], f[3], f[4] / src.px - 256, f[5] / src.px - 256, f[2] / src.px, f[3] / src.px); ctx.restore();
}

/* ---------- light on the drawn cast: a bright edge from above, a shaded underside, and a breath of the place's own colour. The ink line stays untouched ---------- */
const Lit = {
  k: '', on: 0, key: '#fff0c4', sh: '#5a3a9a', amb: '#a9b8ea', dir: 1, a: null, b: null,
  set(W) { const k = W ? W.key + W.sh : ''; if (k === this.k) return false; this.k = k; this.on = W ? 1 : 0; if (W) { this.key = W.key; this.rim = W.rim; this.sh = W.sh; this.amb = W.amb; this.dir = W.dir[0] < 0 ? -1 : 1; } return true; },
  buf(n, w, h) { let c = this[n]; if (!c) c = this[n] = document.createElement('canvas'); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w + 2, h + 2); return x; },
  /** keep what lies inside shift A but outside shift B, filled with one colour */
  band(g, c, w, h, ax, ay, bx, by, col, alpha) { const x = this.buf('a', w, h); x.drawImage(c, 0, 0, w, h, ax, ay, w, h); x.globalCompositeOperation = 'destination-out'; x.drawImage(c, 0, 0, w, h, bx, by, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.drawImage(this.a, 0, 0, w, h, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
  /** light one finished frame. k = canvas pixels per drawing unit, ow = ink width in units, dx = sideways lean of the light */
  paint(g, c, w, h, k, ow = 5, dx = 0) { if (!this.on) return; const r = (ow + 1.2) * k, W = ow * 3.6 * k; this.band(g, c, w, h, 0, 0, dx * W * .7, -W, this.sh, .20); this.band(g, c, w, h, 0, 0, dx * W * 1.5, -W * 2.3, this.sh, .13); this.band(g, c, w, h, -dx * r * .7, r, -dx * (r + 5 * k) * .7, r + 4.2 * k, this.rim, .50); }
};
/* ---------- input ---------- */
const Keys = { left: 0, right: 0, up: 0, down: 0, jump: 0, scratch: 0, bite: 0, hairball: 0, power: 0, dash: 0, sic: 0 }, Hit = {};
const KEYDEF = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], jump: ['Space'], scratch: ['KeyJ', 'KeyZ'], bite: ['KeyK', 'KeyX'], hairball: ['KeyL', 'KeyC'], dash: ['ShiftLeft', 'ShiftRight', 'KeyU'], power: ['KeyI', 'KeyV'], sic: ['KeyF', 'KeyH'], next: ['KeyE'], prev: ['KeyQ'], pause: ['KeyP', 'Escape'] }, MAP = {};
/** first key of an action can be rebound by the player; the others stay as spares unless something else claims them */
function mapKeys(own = {}) { for (const k in MAP) delete MAP[k]; for (const a in KEYDEF) KEYDEF[a].forEach((c, i) => { if (i || !own[a]) MAP[c] = MAP[c] || a; }); for (const a in own) MAP[own[a]] = a; }
const keyOf = (a, own = {}) => own[a] || KEYDEF[a][0], keyName = c => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Escape: 'Esc', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter', Tab: 'Tab', Comma: ',', Period: '.', Slash: '/', Semicolon: ';' })[c] || c.replace(/^Key|^Digit|^Numpad/, '');
mapKeys();
const press = k => { if (!Keys[k]) Hit[k] = 9; Keys[k] = 1; if (k === 'up') { if (!Keys.jumpU) Hit.jump = 8; Keys.jumpU = 1; } }, release = k => { Keys[k] = 0; if (k === 'up') Keys.jumpU = 0; };
const took = k => { if (Hit[k] > 0) { Hit[k] = 0; return true; } return false; };

/* ---------- game state ---------- */
let G = null;
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
function newGame(lvl, lead, rush, brush) {
  const S = SETS[lvl], map = rush === 'night' ? ['rush', 'rush'] : rush ? ['rush', 'rush', 'rush'] : brush ? ['start', 'arena'] : S.map, L = buildLevel(map, lvl + 1), D = DATA.levels[lvl];
  G = {
    lvl, rush, S, D, L, t: 0, hitstop: 0, shake: 0, cam: { x: 0, y: 0 }, ents: [], shots: [], fx: [], items: [], props: [], movers: [], coinsOnMap: [], horde: [], texts: [], pools: [],
    score: 0, coins: 0, combo: 0, comboT: 0, best: 0, infected: 0, total: 0, kos: 0, time: rush ? 90 * 60 : 0, over: 0, boss: null, bossOn: 0, freeze: 0, used: new Set(),
    kits: KITS.map((k, i) => { const h = Math.max(2, k.hp + Save.up.hp + Math.floor(lvOf(i) / 3) + DIFF[Save.diff].hp); return { hp: h, max: h, power: 35, ko: false }; }), cur: lead, check: null, hints: {}, sic: 0, sicCd: 0, slow: 0, fish: 0, quests: questsFor(lvl), diff: DIFF[Save.diff], stat: { scratch: 0, finish: 0, cured: 0, sic: 0, bite: 0, hairball: 0, freeze: 0, laser: 0, spin: 0, couch: 0, yarn: 0 }
  };
  const P = G.p = { x: 160, y: 560, vx: 0, vy: 0, w: 52, h: 80, face: 1, ground: 0, jumps: 0, st: 'idle', af: 0, atk: null, inv: 60, ammo: 5 + Save.up.hair, ammoT: 0, pw: null, pwT: 0, grow: 0, shrink: 0, zoom: 0, yarn: 0, climb: 0, dash: 0, dashCd: 0, airDash: 0, slam: 0, sq: 0, coyote: 0, safe: { x: 160, y: 560 }, slip: 0, stun: 0, tag: 0, koT: 0, chain: 0 };
  let crew = 0, lastP = ''; const wild = S.w, mut = S.e, people = S.folk;
  L.sp.forEach((s, i) => {
    const x = s.x * T + 32, y = Y0 + (s.y + 1) * T; const r = L.rnd();
    switch (s.ch) {
      case 'n': { let q = Math.floor(r * people.length); if (people[q] === lastP) q = (q + 1) % people.length; lastP = people[q]; spawn('n', people[q], x, y); if (L.rnd() < .5) spawn('n', people[(q + 1 + Math.floor(L.rnd() * (people.length - 1))) % people.length], x + 70, y); } break;
      case 'w': spawn('w', wild[Math.floor(r * wild.length)], x, y); if (L.rnd() < .4) spawn('w', wild[Math.floor(L.rnd() * wild.length)], x - 80, y); break;
      case 'e': if (lvl >= 2 && (++crew) % 3 === 0) spawn('h', 'hazmat', x, y); else spawn('e', mut[Math.floor(r * mut.length)], x, y); break;
      case 'f': spawn('e', mut[Math.floor(r * mut.length)], x, y - 150, { fly: 1 }); break;
      case 'b': spawn('e', mut[Math.floor(r * mut.length)], x, y, { baby: 1 }); break;
      case 'z': spawn('z', people[Math.floor(r * people.length)], x, y, { rise: 1 }); break;
      case 'C': G.coinsOnMap.push({ x, y: y - 32 }); break;
      case 'i': G.items.push(mkItem(pick(['deadfishheads', 'rottenmeat', 'spoiledmilk', 'yarnballs', 'zoomiezombiezooms']), x, y - 34)); break;
      case 'p': G.props.push({ k: D.pn[Math.floor(r * D.pn.length)], x, y, hp: 2, w: 100, sh: 0 }); break;
      case 'c': G.props.push({ k: 'couch', x, y, hp: 6, w: 130, sh: 0 }); break;
      case 't': G.props.push({ k: 'post', x, y, hp: 99, w: 90, sh: 0 }); break;
      case 'h': G.props.push(mkHaz(D.hn[Math.floor(r * D.hn.length)], x, y)); break;
      case 'k': G.props.push({ k: '_flag', x, y, on: 0 }); break;
      case 'M': G.movers.push({ x: x + 32, y: y - 34, ox: x + 32, oy: y - 34, ax: 150, ay: 0, t: r * 6, w: 128, dx: 0, dy: 0 }); break;
      case 'V': G.movers.push({ x: x + 32, y: y - 34, ox: x + 32, oy: y - 90, ax: 0, ay: 120, t: r * 6, w: 128, dx: 0, dy: 0 }); break;
      case '^': if (!L.sp.some(q => q.ch === '^' && q.x === s.x - 1 && q.y === s.y)) G.props.push({ k: '_pad', x: x + 32, y, sq: 0 }); break;
      case 'X': spawnBoss(x, y); break;
    }
  });
  if (!rush) G.total = G.ents.filter(e => !e.boss).length;
  if (!rush) { // three golden fish, tucked away on high coins in each third of the level
    for (let q = 0; q < 3; q++) { const a = L.w * (.06 + q * .27), b = a + L.w * .25, c = G.coinsOnMap.filter(o => o.x > a && o.x < b).sort((m, n) => m.y - n.y)[0]; if (c) { c.fish = q; c.got = (Save.fish[lvl] || 0) >> q & 1; } }
  }
  G.brush = brush ? 1 : 0; Toys.setup(); More.setup(map); Wild.setup(map, brush); if (brush) { G.devs = []; G.amb = []; if (brush.kits) G.kits.forEach((k, i) => { const o = brush.kits[i]; if (!o) return; k.hp = o.ko ? 1 : Math.min(k.max, o.hp + 1); k.power = o.power; }); G.bt = brush.bt || 0; }
  G.cam.x = 0; HUD.reset(); return G;
}
const mkItem = (k, x, y, vy = 0) => ({ k, x, y, vy, t: R(0, 6), got: 0, life: vy ? 900 : 1e9, ry: y });
function mkHaz(k, x, y) {
  const n = k.slice(3), slip = /spill|slick|wet_floor|mud/.test(n), mv = /vacuum|gator|beehive/.test(n), cyc = /steam|fire|live|short|sprinkler/.test(n), shr = /spray|bubbles/.test(n);
  return { k, x, y, haz: 1, slip, mv, cyc, shr, ox: x, w: slip ? 150 : 84, t: R(0, 200) };
}
const HPW = { n: 1, w: 2.6, e: 4, z: 5, h: 5 };
const DIFF = [{ n: 'Cozy', hp: 2, foe: .75, cd: 1.5, coin: 1, d: 'More hearts, gentler foes.' }, { n: 'Normal', hp: 0, foe: 1, cd: 1, coin: 1, d: 'As the fumes intended.' }, { n: 'Feral', hp: -1, foe: 1.45, cd: .62, coin: 2, d: 'Fewer hearts, meaner foes, double coins.' }];
const needXP = l => Math.round(14 * Math.pow(l, 1.45)), lvOf = i => { let x = Save.xp[i] || 0, l = 1; while (l < 10 && x >= needXP(l)) { x -= needXP(l); l++; } return l; }, xpIn = i => { let x = Save.xp[i] || 0, l = 1; while (l < 10 && x >= needXP(l)) { x -= needXP(l); l++; } return l >= 10 ? 1 : x / needXP(l); };
function gainXP(n) { const i = G.cur, a = lvOf(i); Save.xp[i] = (Save.xp[i] || 0) + n; const b = lvOf(i); if (b > a) { HUD.toast(KITS[i].n + ' is now level ' + b + '! Stronger claws' + (b % 3 === 0 ? ', and one more heart.' : '.')); Snd.play('full'); FXN('item_sparkle', G.p.x, G.p.y - 50, 240); if (b % 3 === 0) { G.kits[i].max++; G.kits[i].hp++; } store(); } }
/* three jobs per level, worth coins */
const QUEST = { fish: ['Find the 3 golden fish', 3, g => g.fish], bite: ['Infect 8 with a bite', 8, g => g.stat.bite], hair: ['Infect 8 with hairballs', 8, g => g.stat.hairball], fin: ['Land 6 finishing bites', 6, g => g.stat.finish], combo: ['Reach a 12 combo', 12, g => g.best], kit: ['Infect prey with 5 different kittens', 5, g => g.used.size], horde: ['Send the horde in 3 times', 3, g => g.stat.sic], crew: ['Infect 2 of the cleanup crew', 2, g => g.stat.crew || 0], sofa: ['Shred 2 couches', 2, g => g.stat.couch], slam: ['Slam 5 creatures', 5, g => g.stat.slam || 0] };
const QL = [['fish', 'bite', 'combo'], ['fish', 'fin', 'hair'], ['fish', 'kit', 'horde'], ['fish', 'crew', 'slam'], ['fish', 'hair', 'fin'], ['fish', 'combo', 'crew'], ['fish', 'horde', 'slam'], ['fish', 'kit', 'fin']];
const questsFor = l => QL[l].map(k => ({ k, done: 0 }));
const finishable = e => !e.boss && (!e.alpha || e.hp <= e.max * .14) && e.max >= 2.4 && e.hp > 0 && e.hp <= e.max * .42 && alive(e) && e.ai !== 'baby';
function spawn(kind, name, x, y, o = {}) {
  const hp = (HPW[kind] + (kind === 'n' ? 0 : G.lvl * (kind === 'w' ? .25 : .6))) * (o.baby ? .5 : 1) * (kind === 'n' ? 1 : G.diff.foe), pp = kind === 'n' || kind === 'z' || kind === 'h';
  const e = { kind, name, atl: (kind === 'z' ? 'pz_' : pp ? 'p_' : 'c_') + name, x, y, vx: 0, vy: 0, w: pp ? 48 : 52, h: pp ? 142 : name === 'skeletonsnakes' || /bird|parakeet|fish/.test(name) ? 82 : 70, face: Math.random() < .5 ? -1 : 1, hp, max: hp, st: 'idle', ai: 'idle', t: R(0, 90), af: R(0, 8), k: pp ? .272 : .295, cd: R(40, 140), hurt: 0, ice: 0, ...o };
  if (/bird|parakeet/.test(name) && !o.baby && Math.random() < .45) e.fly = 1; if (e.fly) { e.hy = y - (o.fly ? 0 : 130); e.y = e.hy; }
  if (o.baby) e.ai = 'baby'; if (o.rise) e.ai = 'hidden'; if (kind === 'n' && !Extras.shy.has(name)) e.ai = Math.random() < .5 ? 'stroll' : 'idle';
  G.ents.push(e); return e;
}
function spawnBoss(x, y) {
  const n = G.S.boss, m = n === 'b_meltdown', pp = n === 'b_zombieturnedpeople', hp = (215 + G.lvl * 46 + (m ? 110 : 0)) * (/snake/.test(n) ? .72 : 1) * G.diff.foe;
  G.boss = { boss: 1, kind: 'e', name: n, atl: n, x, y, vx: 0, vy: 0, w: m ? 230 : pp ? 112 : 182, h: m ? 246 : pp ? 280 : 206, face: -1, hp, max: hp, st: 'idle', ai: 'sleep', t: 0, af: 0, k: m ? .84 : pp ? .62 : /raccoon|dog|hamster/.test(n) ? .74 : .92, cd: 90, hurt: 0, ice: 0, phase: 1, fly: /parakeet/.test(n) ? 1 : 0, hy: y - 90 };
  G.ents.push(G.boss);
}

/* ---------- tiles ---------- */
const cell = (x, y) => { const r = Math.floor((y - Y0) / T), c = Math.floor(x / T); if (c < 0 || c >= G.L.W) return '#'; if (r < 0 || r >= ROWS) return '.'; return G.L.g[r][c]; };
const SOLID = new Set(['#', 'B', 'S', '?', 'G', 'W', 'x']), ONE = new Set(['=', '_']);
const setCell = (x, y, v) => { const r = Math.floor((y - Y0) / T), c = Math.floor(x / T); if (G.L.g[r]) G.L.g[r][c] = v; };
/** move an entity against tiles, slopes and moving platforms */
function move(e, drop) {
  const hw = e.w / 2; e.wall = 0; const wasG = e.ground, px = e.x, foot = e.y;
  e.x += e.vx; const side = e.vx > 0 ? 1 : -1;
  if (e.vx) {
    const lim = e.y - (e.slope ? 44 : 6);
    for (let y = e.y - e.h + 4; y <= lim + .1; y += Math.min(30, Math.max(4, lim - y))) { const ch = cell(e.x + side * hw, y); if (SOLID.has(ch)) { if (e === G.p && !wasG && e.vy > -3 && y > e.y - 24) { const top = Y0 + Math.floor((y - Y0) / T) * T; if (e.y - top < 22 && !SOLID.has(cell(e.x + side * hw, top - 8)) && !SOLID.has(cell(e.x + side * hw, top - e.h + 6))) { e.y = top - .01; e.vy = Math.max(e.vy, 0); break; } } const c = Math.floor((e.x + side * hw) / T); e.x = side > 0 ? c * T - hw - .01 : (c + 1) * T + hw + .01; e.wall = side; e.wallCh = ch; e.vx = 0; break; } if (y >= lim) break; }
  }
  e.x = clamp(e.x, hw, G.L.w - hw); if (G.lock && !e.freeRoam && (e === G.p || e.x > G.lock[0] - 90 && e.x < G.lock[1] + 90)) e.x = clamp(e.x, G.lock[0] + hw, G.lock[1] - hw);
  e.ground = 0; e.on = null; const prev = e.y; e.y += e.vy; e.bump = null;
  if (e.vy < 0) {
    if (e === G.p && !SOLID.has(cell(e.x, e.y - e.h))) { const L = SOLID.has(cell(e.x - hw + 8, e.y - e.h)), Q = SOLID.has(cell(e.x + hw - 8, e.y - e.h)); if (L !== Q) { const s = L ? 1 : -1, edge = L ? (Math.floor((e.x - hw + 8) / T) + 1) * T + hw - 7 : Math.floor((e.x + hw - 8) / T) * T - hw + 7; if (Math.abs(edge - e.x) < 17 && !SOLID.has(cell(edge + s * hw, e.y - e.h / 2))) e.x = edge; } }
    for (const dx of [0, -hw + 8, hw - 8]) { const ch = cell(e.x + dx, e.y - e.h); if (SOLID.has(ch)) { const r = Math.floor((e.y - e.h - Y0) / T); e.bump = { x: e.x + dx, y: e.y - e.h, ch }; e.y = Y0 + (r + 1) * T + e.h + .01; e.vy = 0; break; } }
  } else {
    // slopes first
    const cx = e.x; let sl = 0;
    for (const dy of [0, -20, 18]) {
      const ch = cell(cx, e.y + dy); if (ch !== '/' && ch !== '\\') continue; const c = Math.floor(cx / T), r = Math.floor((e.y + dy - Y0) / T), fx = cx - c * T, sy = Y0 + r * T + (ch === '/' ? T - fx : fx);
      if (e.y >= sy - (wasG && e.slope ? 18 : 1) && e.y < sy + 52) { e.y = sy; e.vy = 0; e.ground = 1; sl = 1; } break;
    }
    e.slope = sl;
    if (!sl) {
      let hit = null; for (const dx of [-hw + 6, hw - 6, 0]) {
        const ch = cell(e.x + dx, e.y), r = Math.floor((e.y - Y0) / T), top = Y0 + r * T;
        const ladTop = ch === 'H' && cell(e.x + dx, top - 8) !== 'H';
        if (SOLID.has(ch) ? prev <= top + 14 : (ONE.has(ch) || ladTop) && !drop && prev <= top + 1) { hit = top; e.gch = ch; break; }
      }
      if (hit === null && wasG && !drop) { const ch = cell(e.x, e.y + 22); if (ch === '/' || ch === '\\') { e.slope = 1; e.y += 10; } }
      if (hit !== null) { e.y = hit; e.landed = e.vy > 7; e.vy = 0; e.ground = 1; }
      if (!e.fly) for (const m of G.movers) if (Math.abs(e.x - m.x) < m.w / 2 + hw - 8 && prev <= m.y - m.dy + 6 && e.y >= m.y - 2 && !drop) { e.y = m.y; e.vy = 0; e.ground = 1; e.on = m; }
    }
  }
  return e;
}
function smash(x, y, by) { // break or open a block
  const ch = cell(x, y), cx = Math.floor(x / T) * T + 32, cy = Y0 + Math.floor((y - Y0) / T) * T + 32;
  if (ch === 'B') { setCell(x, y, '.'); Snd.play('break'); for (let i = 0; i < 8; i++) bit(cx, cy, '#c9b48a'); addScore(20, cx, cy); if (Math.random() < .3) dropCoins(cx, cy, 2); return true; }
  if (ch === '?') { setCell(x, y, 'x'); Snd.play('item'); G.items.push(mkItem(pick(['deadfishheads', 'rottenmeat', 'spoiledmilk', 'yarnballs', 'zoomiezombiezooms']), cx, cy - 50, -9)); dropCoins(cx, cy - 40, 4); return true; }
  return false;
}

/* ---------- effects ---------- */
const FXN = (n, x, y, s, fps = 24, o = {}) => G.fx.push({ n, x, y, s, f: 0, fps, ...o });
const bit = (x, y, c, o = {}) => { if (G.fx.length < 260) G.fx.push({ bit: 1, x, y, vx: R(-6, 6), vy: R(-9, 1), c, r: R(3, 9), life: R(20, 40), max: 40, g: .45, ...o }); };
const puffs = (x, y, n, c = '#e9ff9a') => { for (let i = 0; i < n; i++) bit(x + R(-24, 24), y + R(-30, 0), c, { vx: R(-3, 3), vy: R(-3, 0), g: -.03, r: R(8, 20) }); };
const clear_ = (x, y, w) => { for (let n = 0; n < 6; n++) { const o = G.texts.find(t => t.s !== undefined && t.t < 34 && Math.abs(t.x - x) < w + 50 && Math.abs(t.y - t.t - y) < 32); if (!o) break; y = o.y - o.t - 34; } return y; };
const text = (s, x, y, c = '#fff', z = 26) => G.texts.push({ s, x, y: clear_(x, y, String(s).length * z * .28), c, z, t: 0 });
/** damage numbers for the same creature add up instead of piling up */
const dmgText = (e, d, c) => { const o = e.dn; if (o && o.t < 26 && G.texts.includes(o)) { o.v += d; o.t = Math.min(o.t, 5); o.c = c; o.y = e.y - e.h; } else { e.dn = { v: d, x: e.x + R(-12, 12), y: clear_(e.x, e.y - e.h, 30), c, t: 0 }; G.texts.push(e.dn); } const n = e.dn; n.s = String(Math.max(1, Math.round(n.v * 10))); n.z = Math.min(46, 22 + n.v * 2.4); };
const shake = n => { if (!reduce && Save.opt.shake) G.shake = Math.max(G.shake, n); };
const dropCoins = (x, y, n) => { if (More.has('lucky')) n *= 2; for (let i = 0; i < n; i++) G.coinsOnMap.push({ x, y, vx: R(-4, 4), vy: R(-9, -4), t: 0 }); };
function addScore(n, x, y) { const m = 1 + Math.floor(G.combo / 5) * .5; G.score += Math.round(n * m); if (x !== undefined && n >= 50) text('+' + Math.round(n * m), x, y - 30, '#fff3a8'); }
function combo() {
  G.combo++; G.comboT = 170; G.best = Math.max(G.best, G.combo); const c = G.combo;
  const p = { 2: 'combo_x2', 3: 'nice_swipe', 5: 'combo_x5', 7: 'claw_some', 10: 'combo_x10', 15: 'purrfect', 20: 'cat_tastrophe' }[c]; if (p) HUD.pop('pop_' + p);
  if (c >= 20) badge('combo_king');
}

/* ---------- combat ---------- */
const alive = e => e.hp > 0 && e.ai !== 'hidden' && e.ai !== 'turn' && e.ai !== 'sleep';
const near = (e, x, y, r) => Math.hypot(e.x - x, (e.y - e.h / 2) - y) < r + e.w / 3;
function hurtEnemy(e, d, dir, o = {}) {
  if (!alive(e) || e.safe) return false; if (e.aff) { d = More.guard(e, d, dir, o); if (d <= 0) return true; } d = Wild.hit(e, d, dir, o); More.style(o.by || 'hit', o.quiet ? .4 : 1); if (More.has('snack') && !o.quiet && (G.snack = (G.snack || 0) + 1) % 14 === 0) { heal(.5); text('+', G.p.x, G.p.y - 110, '#ff5a6a', 34); } if (e.ice > 0) d *= e.boss || e.alpha ? 1.4 : 3; if (e.boss && e.dz) d *= 1.6; if (e.boss && !o.raw) d = Math.min(d, 8);
  e.hp -= d; e.hurt = 12; if (!e.alpha) e.t = 0; if (e.ai === 'baby') e.hp = 0; if (e.ai === 'idle' || e.ai === 'stroll') e.ai = 'react';
  if (!e.boss && !e.alpha) { e.vx = dir * (o.kb || 5); if (e.air > 0) { e.vy = -6.5; e.vx = dir * 1.4; e.air = Math.max(e.air, 50); } else if (!e.fly) e.vy = -3.5; }
  Snd.play('hit'); for (let i = 0; i < 5; i++) bit(e.x, e.y - e.h * .55, pick(['#c8ff3a', '#8ee02a', '#fff'])); if (d >= .5) dmgText(e, d, e.boss ? e.dz ? '#ff5a4a' : '#ffb02e' : e.ice > 0 ? '#8fe2ff' : '#fff');
  if (!o.quiet) { G.hitstop = Math.max(G.hitstop, e.boss ? 2 : 3); shake(4); }
  const k = G.kits[G.cur]; if (!o.pw) k.power = Math.min(100, k.power + (e.boss ? 2.2 : 2.6) * (1 + Save.up.power * .25));
  if (o.by === 'slam') G.stat.slam = (G.stat.slam || 0) + 1; if (e.hp <= 0) infect(e, o); return true;
}
function infect(e, o = {}) {
  e.hp = 0; e.ice = 0; e.ai = 'turn'; e.st = 'turn'; e.af = 0; e.t = 0; e.vx = 0; FXN('infection_burst', e.x, e.y - e.h * .5, e.boss ? 640 : 300); Snd.play('infect'); shake(e.boss ? 18 : 6); G.hitstop = e.boss ? 14 : 5;
  if (e.boss) { bossDown(e); return; }
  More.infected(e); G.infected++; Wild.infected(e, o); G.zcount = (G.zcount || 0) + 1; Save.stat.infected++; combo(); gainXP({ n: 1, w: 2, e: 3, z: 3, h: 4 }[e.kind]); if (e.kind === 'h') G.stat.crew = (G.stat.crew || 0) + 1; addScore({ n: 100, w: 150, e: 200, z: 200, h: 300 }[e.kind], e.x, e.y - e.h); dropCoins(e.x, e.y - 60, Math.round((e.elite ? 6 : 2) * G.diff.coin * More.bonus()));
  const k = G.kits[G.cur]; if (!o.pw) k.power = Math.min(100, k.power + 8 * (1 + Save.up.power * .25)); G.used.add(G.cur);
  if (o.by === 'bite') { heal(1); G.stat.bite++; badge('first_bite'); } if (o.by === 'hairball' && ++G.stat.hairball >= 10) badge('hairball_hero'); if (o.by === 'laser' && ++G.stat.laser >= 5) badge('laser_focus'); if (o.by === 'spin' && ++G.stat.spin >= 6) badge('claw_nado'); if (o.by === 'yarn' && ++G.stat.yarn >= 5) badge('yarn_master');
  if (Math.random() < .13) G.items.push(mkItem(pick(['deadfishheads', 'deadfishheads', 'spoiledmilk', 'yarnballs', 'rottenmeat', 'zoomiezombiezooms']), e.x, e.y - 60, -8));
}
function heal(n) { const k = G.kits[G.cur]; k.hp = Math.min(k.max, k.hp + n); }
function hurtPlayer(d, dir, o = {}) {
  const P = G.p, k = G.kits[G.cur]; if (P.inv > 0 || P.dash > 0 || P.koT || G.over || P.pw === 'MooMoo' || P.pw === 'Tucker' || P.pw === 'Lola' || P.grow > 0 && !o.pit) { if (P.dash > 0 && !P.pw && !G.over && !P.koT && !(P.perf > G.t)) { P.perf = G.t + 70; G.slow = Math.max(G.slow, 26); More.style('dodge', 2.2); k.power = Math.min(100, k.power + 14); P.dashCd = 0; text('PAW-FECT DODGE!', P.x, P.y - 110, '#8ff0ff', 34); G.fx.push({ ring: 1, x: P.x, y: P.y - 46, r: 20, v: 15, c: '#8ff0ff', life: 15, max: 15 }); Snd.play('full'); G.stat.dodge = (G.stat.dodge || 0) + 1; } if (P.pw === 'MooMoo' && P.inv <= 0) Snd.play('bounce'); return; }
  if (More.has('spike') && !o.pit) area(P.x, P.y - 40, 120, 3, { quiet: 1, by: 'spike', kb: 8 }); if (G.sty) G.sty.v *= .45; P.chg = 0;
  k.hp -= d; G.hurts = (G.hurts || 0) + 1; P.inv = 80; P.stun = 16; P.dash = P.slam = 0; P.vx = dir * 6; P.vy = -6; P.atk = null; P.climb = 0; G.combo = Math.floor(G.combo / 2); Snd.play('hurt'); shake(9); HUD.flash('hurt'); if (o.shrink) { P.shrink = 300; HUD.toast('Shrunk! Wait it out.'); }
  if (k.hp <= 0 && !Wild.saved()) knockout();
}
function knockout() {
  const P = G.p, k = G.kits[G.cur]; k.hp = 0; k.ko = true; G.kos++; P.koT = 1; P.vx = 0; endPower(); P.grow = P.shrink = P.zoom = 0; Snd.play('ko'); G.combo = 0;
}
function tag(i, forced) {
  const P = G.p; if (!G || G.over || i === G.cur && !forced || G.kits[i].ko || (P.tag > 0 && !forced)) return; if (P.pw && !forced) return;
  G.cur = i; P.tag = 25; P.koT = 0; P.atk = null; P.st = 'idle'; P.inv = Math.max(P.inv, forced ? 110 : 30); puffs(P.x, P.y, 12, KITS[i].c); Snd.play('tag'); setTimeout(() => Snd.play('meow', KITS[i].p), 60); if (!forced && !(G.tagHit > G.t)) { G.tagHit = G.t + 150; const c = KITS[i].c; G.fx.push({ ring: 1, x: P.x, y: P.y - 46, r: 24, v: 10, c, life: 14, max: 14 }); area(P.x, P.y - 40, 118, 1.4 * (KITS[i].dmg || 1), { kb: 10, by: 'tag', quiet: 1 }); } HUD.roster();
}
const cycle = d => { for (let n = 1; n < 9; n++) { const i = (G.cur + d * n + 18) % 9; if (!G.kits[i].ko) return tag(i); } };

/* ---------- player ---------- */
const scaleP = () => G.p.grow > 0 ? 1.55 : G.p.shrink > 0 ? .55 : 1;
function stepPlayer() {
  const P = G.p, K = KITS[G.cur], kt = G.kits[G.cur]; P.af++; P.sq *= .78; if (P.dashCd > 0) P.dashCd--; if (P.ground) P.airDash = 0; if (P.inv > 0) P.inv--; if (P.tag > 0) P.tag--; if (P.stun > 0) P.stun--;
  for (const k of ['grow', 'shrink', 'zoom']) if (P[k] > 0 && --P[k] === 0) { puffs(P.x, P.y, 10); }
  P.ws = 0; const big = scaleP(); P.w = 52 * Math.min(big, 1.2); P.h = (P.crouch ? 50 : 80) * Math.min(big, 1.45); if (P.skid > 0) P.skid--; if (P.wj > 0) P.wj--;
  if (P.koT) { P.koT++; P.vy = Math.min(P.vy + .7, 15); P.vx *= .9; move(P); if (P.koT === 75) { const n = G.kits.findIndex((k, i) => !k.ko && i !== G.cur); if (n < 0) return endGame(false); for (let d = 1; d < 9; d++) { const i = (G.cur + d) % 9; if (!G.kits[i].ko) { tag(i, true); HUD.toast(KITS[i].n + ' jumps in!'); break; } } } if (P.y > 800) { P.x = P.safe.x; P.y = P.safe.y - 10; P.vy = 0; } return; }
  if (G.over) { P.vy = Math.min(P.vy + .7, 15); P.vx = 0; move(P); P.st = 'win'; return; }
  const maxA = 5 + Save.up.hair; if (P.ammo < maxA && ++P.ammoT > 85) { P.ammo++; P.ammoT = 0; } kt.power = Math.min(100, kt.power + .02);
  // --- power in progress
  if (P.pw && P.pwT-- <= 0) endPower(); if (P.pw && stepPower(P, K)) return;
  const fast = (P.pw === 'Lola' ? 1.95 : 1) * (P.zoom > 0 ? 1.5 : 1), sp = K.sp * fast * Wild.spd() * (P.shrink > 0 ? 1.15 : 1); let ax = P.wj > 0 ? P.face : (Keys.right ? 1 : 0) - (Keys.left ? 1 : 0); const slip = P.slip > 0; if (slip) P.slip--;
  { const low = P.crouch && SOLID.has(cell(P.x, P.y - 70)), c = P.ground && (Keys.down && !P.atk && P.stun <= 0 && P.grow <= 0 || low); if (c) { P.crouch = (P.crouch || 0) + 1; if (P.crouch === 34 && !low) { Snd.play('coin'); G.fx.push({ ring: 1, x: P.x, y: P.y - 6, r: 14, v: 3, c: K.c, life: 10, max: 10 }); } } else P.crouch = 0; }
  if (P.crouch) { ax *= .42; } P.tvx = ax * sp;
  if (took('sic')) sicEm();
  if (took('dash') && !P.climb && P.dashCd <= 0 && !P.atk && P.stun <= 0 && (P.ground || !P.airDash)) { P.dash = 14; P.dashCd = More.has('swift') ? 19 : 38; P.airDash = 1; P.slam = 0; P.crouch = 0; P.ws = 0; if (ax) P.face = Math.sign(ax); Snd.play('jump'); puffs(P.x - P.face * 20, P.y - 10, 5, '#e9dcc3'); }
  if (P.dash > 0) { // quick dash: slips through attacks, and a bite out of it turns into a pounce
    P.dash--; P.vx = P.face * 15.5 * (P.shrink > 0 ? .8 : 1); P.vy = 0; move(P); P.st = 'jump'; if (P.dash % 3 === 0) G.fx.push({ ghost: 1, x: P.x, y: P.y, st: 'run', af: P.af, face: P.face, k: G.cur, life: 12, max: 12, s: big, f: 1 });
    smash(P.x + P.face * (P.w / 2 + 14), P.y - 40); if (Hit.bite > 0) { Hit.bite = 0; P.dash = 0; P.atk = { k: 'bite', t: 6, pounce: 1 }; P.vx = P.face * 13; } if (Hit.jump > 0) P.dash = 0; if (!P.dash) P.vx = P.face * 7; return;
  }
  if (!P.ground && Keys.down && !P.slam && !P.climb && Hit.scratch > 0) { Hit.scratch = 0; P.slam = 1; P.atk = null; P.vy = -6; Snd.play('scratch'); }
  if (P.slam) { P.slam++; P.vx *= .86; P.vy = P.slam < 9 ? P.vy + .6 : 20; move(P); P.st = 'jump'; if (P.y > 860) P.slam = 0; else { if (P.slam % 3 === 0) bit(P.x + R(-20, 20), P.y - 60, '#fff3a8', { g: 0, vy: -4 }); if (P.bump) smash(P.bump.x, P.bump.y - 4); for (const dx of [-20, 20]) smash(P.x + dx, P.y + 6); if (P.ground || P.slam > 90) { P.slam = 0; P.landed = 0; P.sq = .34; shake(13); Snd.play('boom'); G.fx.push({ ring: 1, x: P.x, y: P.y - 8, r: 20, v: 11, c: KITS[G.cur].c, life: 14, max: 14 }); puffs(P.x, P.y, 12, '#e9dcc3'); area(P.x, P.y - 24, 128 * Math.min(1.4, big) * (More.has('bell') ? 1.33 : 1), 1.8 * (K.dmg || 1), { by: 'slam', kb: 9 }); More.hitDev(P.x, P.y - 40, 60, 3); P.inv = Math.max(P.inv, 12); } return; } }
  // --- climbing
  const onLad = cell(P.x, P.y - 24) === 'H' || cell(P.x, P.y - 2) === 'H';
  if (P.climb) {
    P.vy = ((Keys.down ? 1 : 0) - (Keys.up || Keys.jump && P.climb !== 1 ? 1 : 0)) * 4.4; P.vx = 0;
    if (P.climb === 1) { P.x = lerp(P.x, Math.floor(P.x / T) * T + 32, .3); if (!onLad) P.climb = 0; if (took('jump') && !Keys.up) { P.climb = 0; P.vy = -11; } if (ax && Math.abs(P.vy) < .1 && P.af % 6 === 0) { P.climb = 0; P.vx = ax * 4; } }
    else { const w = cell(P.x + P.climb * (P.w / 2 + 6), P.y - 30); if (w !== 'W') { P.climb = 0; P.vy = -7.5; P.vx = P.face * 4; } else if (ax === -P.face) { P.climb = 0; P.vx = ax * 6; P.vy = -11; P.face = ax; Hit.jump = 0; } else { P.vx = P.climb * .5; if (!Keys.up && !Keys.down && !Keys.jump) P.vy = .6; } Hit.jump = 0; }
    move(P); if (P.ground && Keys.down) P.climb = 0; P.st = 'climb'; if (P.vy === 0 || Math.abs(P.vy) < 1) P.af -= .8; P.jumps = 0; return;
  }
  if (onLad && (Keys.up || Keys.down && !P.ground) && !P.atk && P.vy >= -2 && (cell(P.x, P.y - 24) === 'H')) { P.climb = 1; P.face = 1; Hit.jump = 0; return; }
  if (P.ground && Keys.down && cell(P.x, P.y + 8) === 'H') { P.y += 10; P.climb = 1; return; }
  // --- run & jump
  if (P.stun <= 0) { const target = ax * sp, turn = ax && P.vx * ax < 0, over = Math.abs(P.vx) > Math.abs(target) + .1 && P.vx * ax > 0, rate = slip ? .10 : over ? .22 : !ax ? (P.ground ? sp / 8 : sp / 20) : turn ? (P.ground ? sp / 4.5 : sp / 7) : P.ground ? sp / 8 : sp / 12, d = target - P.vx; if (turn && P.ground && Math.abs(P.vx) > 4) P.skid = 5; if (turn && P.ground && !slip && Math.abs(P.vx) > 3.2 && P.af % 3 === 0) puffs(P.x + P.face * 14, P.y, 2, '#e9dcc3'); P.vx = Math.abs(d) <= rate ? target : P.vx + Math.sign(d) * rate; if (ax && !(P.atk && P.atk.k !== 'hairball')) P.face = Math.sign(ax); }
  // claws in any wall: slide, then kick off it
  { const w = P.wall; P.ws = !P.ground && w && Math.sign(ax) === w && P.vy > -2 && P.wallCh !== 'W' && !P.atk && P.stun <= 0 && P.wj <= 0 ? w : 0; if (P.ws) { P.face = w; P.vy = Math.min(P.vy, 2.5); P.wsT = 7; P.wsD = w; if (P.af % 5 === 0) bit(P.x + w * (P.w / 2), P.y - 46, '#ffe9a0', { r: 3, vy: -2, vx: -w * 2 }); if (P.af % 9 === 0) puffs(P.x + w * 24, P.y - 10, 1, '#e9dcc3'); } else if (P.wsT > 0) P.wsT--;
    if (P.wsT > 0 && !P.ground && P.coyote <= 0 && Hit.jump > 0) { const d = -P.wsD; Hit.jump = 0; P.ws = 0; P.wsT = 0; P.wj = 11; P.face = d; P.vx = d * 9.2; P.vy = -14.2; P.jumps = 1; P.airDash = 0; P.sq = -.2; Snd.play('jump'); puffs(P.x - d * 22, P.y - 20, 6, '#e9dcc3'); G.fx.push({ ring: 1, x: P.x - d * 22, y: P.y - 26, r: 8, v: 5, c: '#fff3a8', life: 9, max: 9 }); More.style('wall', .8); } }
  if (P.ground) { P.coyote = 8; P.jumps = 0; if (!P.on && !G.props.some(h => h.haz && Math.abs(h.x - P.x) < 110)) { const gl = cell(P.x - 40, P.y + 6), gr = cell(P.x + 40, P.y + 6); if (gl === '#' && gr === '#') P.safe = { x: P.x, y: P.y }; } } else if (P.coyote > 0) P.coyote--;
  const maxJ = (P.pw === 'Lola' ? 4 : K.jumps || 2) + (More.has('feather') ? 1 : 0) + Wild.jumps(); let drop = false;
  if (Hit.jump > 0) {
    if (Keys.down && P.ground && ONE.has(P.gch)) { drop = true; P.y += 4; Hit.jump = 0; P.dropT = 10; }
    else if (P.coyote > 0) { const hi = P.crouch >= 34; P.crouch = 0; P.vy = hi ? -20.2 : -15.4; P.sq = hi ? -.34 : -.16; if (hi) { P.bounced = 1; Snd.play('bounce'); puffs(P.x, P.y, 9, K.c); G.fx.push({ ring: 1, x: P.x, y: P.y - 4, r: 16, v: 9, c: K.c, life: 12, max: 12 }); } P.coyote = 0; P.jumps = 1; P.ground = 0; Hit.jump = 0; Snd.play('jump'); P.on = null; puffs(P.x, P.y, 3, '#e9dcc3'); }
    else if (P.jumps < maxJ) { if (!P.jumps) P.jumps = 1; P.jumps++; P.vy = -13.2; Hit.jump = 0; Snd.play('jump'); FXN('item_sparkle', P.x, P.y, 90, 30); }
  }
  if (P.dropT > 0) { P.dropT--; drop = true; }
  if (P.vy < -5 && !Keys.jump && !Keys.jumpU && !P.bounced) P.vy += .9; P.vy = Math.min(P.vy + (!P.ground && Math.abs(P.vy) < 2.4 && (Keys.jump || Keys.jumpU) ? .42 : P.vy > 0 ? .80 : .70), 16.5); if (P.vy > 0) P.bounced = 0;
  if (P.on) { P.x += P.on.dx; if (P.vy >= 0) P.y += P.on.dy; }
  move(P, drop); if (P.bump) { smash(P.bump.x, P.bump.y - 4); if (P.bump.ch === 'G') hurtPlayer(1, -P.face); } if (P.ground && P.gch === 'G') hurtPlayer(1, -P.face);
  if (P.landed) { P.landed = 0; P.sq = .20; Snd.play('land'); puffs(P.x, P.y, 4, '#e9dcc3'); if (P.grow > 0) { shake(8); area(P.x, P.y - 20, 150, 1, { pw: 1 }); } }
  if (P.wall && P.wallCh === 'W' && !P.ground && ax === P.wall) { P.climb = P.wall; P.face = P.wall; }
  if (P.y > 860) { if (G.kits[G.cur].hp > 0) { P.inv = 0; hurtPlayer(1, 0, { pit: 1 }); P.x = P.safe.x; P.y = P.safe.y - 20; P.vx = P.vy = 0; P.inv = 100; } }
  // --- attacks
  if (P.atk) stepAttack(P, K); else if (P.stun <= 0 && !More.charge(P)) {
    if (took('power')) startPower(P, K, kt); else if (Hit.scratch > 0 && Keys.up && !P.pw && (P.ground || P.vy > -13 && P.coyote > 0 || P.jumps === 1 && P.vy < -9)) { Hit.scratch = 0; More.launch(P); } else if (took('scratch')) { P.chain = P.chainT > G.t ? (P.chain + 1) % 3 : 0; P.atk = { k: 'scratch', t: 0 }; Snd.play('scratch'); if (P.pw === 'Gypsy') { shoot('claw', P.x + P.face * 40, P.y - 50 * big, P.face * 15, 0, { dmg: 2.6, pierce: 9, size: 118, by: 'claw' }); P.atk.pf = 1; } }
    else if (took('bite')) { P.atk = { k: 'bite', t: 0 }; if (P.ground) P.vx = P.face * 8; const f = G.ents.filter(e => finishable(e) && near(e, P.x + P.face * 60, P.y - 44, 78)).sort((p, q) => Math.abs(p.x - P.x) - Math.abs(q.x - P.x))[0]; if (f) { P.atk.fin = f; G.slow = 34; P.inv = Math.max(P.inv, 50); P.face = Math.sign(f.x - P.x) || P.face; f.ice = 0; f.hurt = 40; } }
    else if (took('hairball')) { if (P.yarn > 0 || P.ammo > 0 || P.pw === 'Finnie') { P.atk = { k: 'hairball', t: 0 }; if (P.pw !== 'Finnie') P.yarn > 0 ? 0 : P.ammo--; Snd.play('hairball'); } else { HUD.toast('Out of hairballs. Give it a second!'); } }
  }
  // --- animation state
  P.st = P.stun > 0 ? 'hurt' : P.atk ? P.atk.k : !P.ground ? 'jump' : Math.abs(P.vx) > 3.4 ? 'run' : Math.abs(P.vx) > .5 ? 'walk' : 'idle';
}
function stepAttack(P, K) {
  const a = P.atk, big = scaleP(), dm = (K.dmg || 1) * (1 + Save.up.claw * .2) * (1 + (lvOf(G.cur) - 1) * .05) * (a.pounce ? 1.6 : 1) * (P.grow > 0 ? 2.2 : 1) * (P.shrink > 0 ? .5 : 1) * (P.pw === 'MooMoo' ? 3 : 1); a.t++;
  if (a.k === 'scratch') {
    if (a.up || a.big) { if (a.t === 6) { const rr = 90 * big; More.reflect(P, P.x + P.face * 54 * big, P.y - 46 * big, rr); a.up ? More.launchHit(P, dm, big) : More.chargeHit(P, dm, big); } } else if (a.t === 6) { let hit = 0; More.reflect(P, P.x + P.face * 54 * big, P.y - 46 * big, 62 * big); const r = 62 * big, x = P.x + P.face * 54 * big, y = P.y - 46 * big, d = [1, 1, 1.8][P.chain] * dm; G.ents.forEach(e => { if (alive(e) && near(e, x, y, r)) { hurtEnemy(e, d, P.face, { kb: P.chain === 2 ? 11 : 4, by: 'scratch' }); hit = 1; if (!P.ground && P.chain === 2 && alive(e) && !e.boss && !e.alpha) { e.vy = 15; e.vx = P.face * 2; e.air = 60; e.spk = 1; } } }); hitProps(x, y, r, 1); smash(P.x + P.face * (P.w / 2 + 18), P.y - 40); smash(P.x + P.face * (P.w / 2 + 18), P.y - 70 * big); for (const s of G.shots) if (s.foe && Math.hypot(s.x - x, s.y - y) < r + 14) { s.dead = 1; puffs(s.x, s.y, 4); badge2('swat'); } if (hit && !P.ground) { P.vy = Math.min(P.vy, -4.6); G.stat.air = (G.stat.air || 0) + 1; } }
    if (a.t > 15) { P.atk = null; P.chainT = G.t + 26; }
  } else if (a.k === 'bite' && a.fin) { // finishing bite, in slow motion
    const e = a.fin; P.vx = 0; if (a.t < 14 && alive(e)) { P.x = lerp(P.x, e.x - P.face * (e.w / 2 + 34), .25); if (!e.fly) P.y = P.ground ? P.y : lerp(P.y, e.y, .1); }
    if (a.t === 16 && alive(e)) { Snd.play('bite'); shake(12); G.stat.finish++; const m = e.max; HUD.flash('boom'); hurtEnemy(e, 99, P.face, { by: 'bite', kb: 2 }); addScore(150, e.x, e.y - e.h - 30); G.kits[G.cur].power = Math.min(100, G.kits[G.cur].power + 6); G.fx.push({ ring: 1, x: e.x, y: e.y - 50, r: 20, v: 9, c: '#c8ff3a', life: 18, max: 18 }); }
    if (a.t > 32) P.atk = null;
  } else if (a.k === 'bite') {
    if (a.t === 12) { Snd.play('bite'); const x = P.x + P.face * 50 * big, y = P.y - 44 * big; let e = G.ents.filter(e => alive(e) && near(e, x, y, 52 * big)).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]; if (e) { hurtEnemy(e, 3 * dm, P.face, { kb: 3, by: 'bite' }); if (e.boss) heal(.5); } hitProps(x, y, 50, 2); }
    if (a.t > 24) P.atk = null;
  } else if (a.k === 'hairball') {
    if (a.t === 12) {
      const x = P.x + P.face * 46 * big, y = P.y - 46 * big, up = Keys.up ? -6 : 0;
      if (P.pw === 'Finnie') shoot('acid', x, y, P.face * 13, up - 2, { dmg: 2.4, g: .16, pierce: 5, size: 86, by: 'hairball', pool: 1, spin: .3 });
      else if (P.yarn > 0) { P.yarn--; shoot('yarn', x, y, P.face * 10, -3, { dmg: 2, g: .5, bounce: 1, pierce: 6, size: 74, by: 'yarn', spin: .25, life: 200 }); }
      else shoot('hairball', x, y, P.face * 12, up - 2, { dmg: 1.2 * dm, g: .22, size: 60, by: 'hairball', spin: .25 }), Wild.spit(x, y, big, up, dm);
    }
    if (a.t > (P.pw === 'Finnie' ? 15 : 20)) P.atk = null;
  }
}
function hitProps(x, y, r, d) {
  More.hitDev(x, y, r * .6, d); Toys.hit(x, y, r * .7, d);
  for (const o of G.props) {
    if (o.haz || o.k[0] === '_' || o.dead || Math.abs(o.x - x) > r + o.w * .45 || Math.abs(o.y - 45 - y) > r + 50) continue;
    o.hp -= d; o.sh = 10; Snd.play('hit'); for (let i = 0; i < 4; i++) bit(o.x, o.y - 50, '#fff3d6');
    if (o.k === 'post') { G.p.ammo = 5 + Save.up.hair; if (!o.used) { o.used = 1; dropCoins(o.x, o.y - 80, 6); G.kits[G.cur].power = Math.min(100, G.kits[G.cur].power + 25); HUD.toast('Claws sharpened! Hairballs refilled, power up.'); } }
    else if (o.hp <= 0) { o.dead = 1; Snd.play('break'); shake(5); for (let i = 0; i < 12; i++) bit(o.x, o.y - 50, pick(['#d9a56b', '#fff3d6', '#c9d0de'])); dropCoins(o.x, o.y - 60, o.k === 'couch' ? 12 : 3); addScore(o.k === 'couch' ? 250 : 50, o.x, o.y - 60); if (o.k === 'couch') { G.stat.couch++; badge('couch_crusher'); G.items.push(mkItem('deadfishheads', o.x, o.y - 60, -9)); } else if (Math.random() < .2) G.items.push(mkItem('deadfishheads', o.x, o.y - 60, -8)); }
  }
}
function sicEm() {
  if (Wild.stampede()) return;
  if (!G.horde.length) return HUD.toast('No horde yet. Infect somebody first!'); if (G.sicCd > 0) return HUD.toast('The horde is catching its breath: ' + Math.ceil(G.sicCd / 60) + ' s');
  G.sic = 260; G.sicCd = 900; G.stat.sic++; G.horde.forEach(h => { h.cd = 0; h.life = Math.max(h.life, 700); h.vy = -8; }); Snd.play('yowl', 1.2); HUD.pop2("SIC 'EM!"); G.fx.push({ ring: 1, x: G.p.x, y: G.p.y - 50, r: 30, v: 26, c: '#ff5a4a', life: 24, max: 24 });
}
function area(x, y, r, d, o = {}) { G.ents.forEach(e => { if (alive(e) && near(e, x, y, r)) hurtEnemy(e, d, e.x < x ? -1 : 1, { quiet: 1, ...o }); }); hitProps(x, y, r * .8, 1); }

/* ---------- the nine powers ---------- */
function startPower(P, K, kt) {
  if (kt.power < 100) { HUD.toast(K.pw + ' is ' + Math.floor(kt.power) + '% charged'); return; }
  kt.power = 0; P.pw = K.n; P.pt = 0; P.aim = 0; G.hitstop = Math.max(G.hitstop, 5); P.atk = null; P.inv = Math.max(P.inv, 20); Snd.play('power'); HUD.power(K); shake(7);
  P.pwT = { CeCe: 60, Winky: 85, Zoink: 70, Lola: 420, Roscoe: 170, MooMoo: 1200, Tucker: 330, Gypsy: 540, Finnie: 480 }[K.n]; P.pwM = P.pwT;
  if (K.n === 'CeCe') { G.freeze = 260; Snd.play('freeze'); let n = 0; G.ents.forEach(e => { if (alive(e) && Math.abs(e.x - G.cam.x - VW / 2) < VW / 2 + 60) { e.ice = e.boss ? 130 : 260; n++;  } }); G.shots.forEach(s => { if (s.foe) s.dead = 1; }); G.stat.freeze += n; if (n >= 5) badge('brain_freeze'); }
  if (K.n === 'Roscoe') P.tele = G.ents.filter(e => alive(e) && Math.abs(e.x - P.x) < 760 && Math.abs(e.y - P.y) < 520).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x)).slice(0, 6);
}
function endPower() { const P = G.p; if (P.pw === 'Tucker' || P.pw === 'MooMoo') P.inv = 50; if (P.pw && ['Lola', 'MooMoo', 'Gypsy', 'Finnie', 'Tucker'].includes(P.pw)) puffs(P.x, P.y, 14, KITS[G.cur].c); P.pw = null; P.pwT = 0; }
/** returns true when the power takes over all movement this frame */
function stepPower(P, K) {
  const t = P.pt++, big = scaleP(), still = () => { P.vx *= .8; P.vy = Math.min(P.vy + .5, 6); move(P); P.st = 'power'; };
  switch (P.pw) {
    case 'CeCe': still(); return true;
    case 'Winky': {
      P.vx = -P.face * .6; P.vy = 0; move(P); P.st = 'power'; P.inv = 10; if (t < 12) return true; if (t % 12 === 0) Snd.play('laser'); shake(5);
      P.aim = lerp(P.aim || 0, ((Keys.down ? 1 : 0) - (Keys.up ? 1 : 0)) * .42, .09); const tn = Math.tan(P.aim), y = P.y - 62 * big, yat = d => y + (d - 40) * tn, x0 = P.x + P.face * 40; let len = 900; for (let d = 40; d < 900; d += 32) { const ch = cell(P.x + P.face * d, yat(d)); if (SOLID.has(ch)) { if (!smash(P.x + P.face * d, yat(d))) { len = d; break; } } } P.beam = { x: x0, y, a: P.aim, len: (len - 40) / Math.cos(P.aim) };
      if (t % 7 === 0) { G.ents.forEach(e => { if (alive(e) && (e.x - P.x) * P.face > 0 && Math.abs(e.x - P.x) < len + 30 && yat(Math.abs(e.x - P.x)) > e.y - e.h - 40 && yat(Math.abs(e.x - P.x)) < e.y + 34) hurtEnemy(e, e.boss ? 2.1 : 2.2, P.face, { pw: 1, quiet: 1, kb: 2, by: 'laser' }); }); for (let d = 90; d < len; d += 90) hitProps(P.x + P.face * d, yat(d), 40, 1); }
      return true;
    }
    case 'Zoink': still(); P.inv = 10; if (t === 14) { Snd.play('yowl', K.p); HUD.flash('boom'); } if (t >= 16 && t % 12 === 4 && t < 60) { Snd.play('boom'); shake(16); const r = 150 + (t - 16) * 9; G.fx.push({ ring: 1, x: P.x, y: P.y - 50, r: 40, v: 24, c: '#ffd23f', life: 26, max: 26 }); G.ents.forEach(e => { if (alive(e) && near(e, P.x, P.y - 50, r)) { FXN('boom', e.x, e.y - 50, 200); hurtEnemy(e, e.boss ? 4 : 3.4, e.x < P.x ? -1 : 1, { pw: 1, kb: 14, quiet: 1 }); } }); hitProps(P.x, P.y - 50, r, 3); G.shots.forEach(s => { if (s.foe) s.dead = 1; }); for (let a = 0; a < 16; a++) smash(P.x + Math.cos(a / 16 * TAU) * r * .7, P.y - 50 + Math.sin(a / 16 * TAU) * r * .7); } return true;
    case 'Lola': if (t % 3 === 0) G.fx.push({ ghost: 1, x: P.x, y: P.y, st: P.st, af: P.af, face: P.face, k: G.cur, life: 12, max: 12, c: '#fff36b', s: big }); if (Math.abs(P.vx) > 3 && t % 6 === 0) G.ents.forEach(e => { if (alive(e) && near(e, P.x, P.y - 45, 66)) { hurtEnemy(e, 2.4, P.face, { pw: 1, quiet: 1, kb: 8 }); Snd.play('spin'); } }); if (t % 22 === 0) { const q = G.ents.filter(e => alive(e) && near(e, P.x, P.y - 45, 300)).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x)).slice(0, 2); q.forEach(e => { FXN('zap', P.x, P.y - 50, 0, 30, { x1: e.x, y1: e.y - e.h * .5 }); hurtEnemy(e, 1.2, Math.sign(e.x - P.x) || 1, { pw: 1, quiet: 1, kb: 3 }); }); if (q.length) Snd.play('laser'); } return false;
    case 'MooMoo': if (t % 9 === 0 && Math.abs(P.vx) > 1.5) { G.ents.forEach(e => { if (alive(e) && near(e, P.x + P.face * 20, P.y - 45, 74)) { hurtEnemy(e, 2.6, P.face, { pw: 1, kb: 15 }); shake(7); } }); smash(P.x + P.face * 54, P.y - 40); hitProps(P.x + P.face * 30, P.y - 45, 50, 2); } return false;
    case 'Gypsy': case 'Finnie': return false;
    case 'Tucker': {
      const ax = (Keys.right ? 1 : 0) - (Keys.left ? 1 : 0); if (ax) P.face = ax; P.vx = lerp(P.vx, (ax || P.face * .35) * 8.6, .12); P.vy = Keys.jump || Keys.up ? lerp(P.vy, -5.5, .12) : Math.min(P.vy + .35, 7); move(P); if (P.wall) P.face = -P.wall; if (P.y > 800) { P.y = 780; P.vy = -9; } P.st = 'power'; if (t % 14 === 0) Snd.play('spin'); Hit.jump = 0;
      if (t % 7 === 0) { G.ents.forEach(e => { if (alive(e) && near(e, P.x, P.y - 70, 104)) hurtEnemy(e, e.boss ? 1.5 : 1.9, P.face, { pw: 1, quiet: 1, kb: 7, by: 'spin' }); }); hitProps(P.x, P.y - 60, 80, 2); for (const [a, b] of [[60, 30], [-60, 30], [60, 90], [-60, 90], [0, 130]]) smash(P.x + a, P.y - b); G.shots.forEach(s => { if (s.foe && Math.hypot(s.x - P.x, s.y - P.y + 60) < 130) s.dead = 1; }); bit(P.x + R(-50, 50), P.y - R(0, 120), '#c9d0de'); }
      return true;
    }
    case 'Roscoe': {
      P.inv = 20; const n = Math.floor(t / 24), ph = t % 24, e = P.tele[n]; P.vx = P.vy = 0; P.st = 'power';
      if (!e || !e.hp && ph === 0 && !P.tele.slice(n).some(alive)) { P.pwT = 0; return true; } if (!alive(e) && ph < 10) { P.pt += 24 - ph - 1; return true; }
      if (ph === 0) { FXN('port', P.x, P.y - 50, 170); Snd.play('port'); P.hide = 1; }
      if (ph === 9) { const s = e.x >= P.x ? -1 : 1; P.x = clamp(e.x + s * (e.w / 2 + 40), 40, G.L.w - 40); P.y = e.y - 2; P.face = -s; P.hide = 0; P.ts = t; FXN('port', P.x, P.y - 50, 170); }
      if (ph === 14 && alive(e)) { Snd.play('scratch'); hurtEnemy(e, e.boss ? 6 : 5, P.face, { pw: 1, kb: 9 }); }
      return true;
    }
  }
}

/* ---------- projectiles ---------- */
const shoot = (k, x, y, vx, vy, o = {}) => { G.shots.push({ k, x, y, vx, vy, g: 0, dmg: 1, size: 56, life: 110, rot: 0, spin: 0, pierce: 1, hit: new Set(), ...o }); };
function stepShots() {
  for (const s of G.shots) {
    s.life--; s.vy += s.g; if (s.back && s.life < 70) s.vx += s.back; s.x += s.vx; s.y += s.vy; s.rot += s.spin * Math.sign(s.vx || 1); if (s.wob) s.y += Math.sin(G.t * .12 + s.x * .01) * 1.6;
    if (s.life <= 0) { s.dead = 1; if (s.foe) puffs(s.x, s.y, 2); }
    if (!s.ghost && SOLID.has(cell(s.x, s.y))) { if (s.bounce) { if (s.vy > 0) { s.y -= s.vy; s.vy *= -.72; } else s.vx *= -1; } else if (s.roll) { s.y = Math.floor((s.y - Y0) / T) * T + Y0 - 1; s.vy = 0; } else { if (!s.foe) smash(s.x, s.y); s.dead = 1; if (s.bomb) Toys.landed(s); land(s); } }
    if (s.foam) for (const h of G.horde) if (!h.dead && Math.abs(h.x - s.x) < 34 && Math.abs(h.y - 45 - s.y) < 60) { h.dead = 1; s.dead = 1; G.stat.cured++; text('CURED', h.x, h.y - 90, '#8fe9ff', 24); puffs(h.x, h.y - 40, 10, '#dff8ff'); Snd.play('freeze'); break; }
    if (s.foe) { const P = G.p, b = scaleP(); if (Math.abs(s.x - P.x) < s.size * .32 + P.w / 2 && Math.abs(s.y - (P.y - P.h / 2)) < s.size * .32 + P.h / 2) { if (!P.koT) hurtPlayer(s.dmg, Math.sign(s.vx) || 1, s); if (!s.stay) s.dead = 1; } }
    else for (const e of G.ents) if (alive(e) && !s.hit.has(e) && near(e, s.x, s.y, s.size * .42)) { s.hit.add(e); hurtEnemy(e, s.dmg, Math.sign(s.vx) || 1, { by: s.by, pw: s.by === 'claw' || s.k === 'acid' ? 1 : 0 }); if (--s.pierce <= 0) { s.dead = 1; land(s); break; } if (s.pool) land(s); }
    if (!s.foe && !s.dead) hitPropsOnce(s);
  }
  G.shots = G.shots.filter(s => !s.dead);
  for (const p of G.pools) { p.t--; if (p.t % 20 === 0) area(p.x, p.y - 20, 74, .9, { pw: 1, by: 'hairball' }); } G.pools = G.pools.filter(p => p.t > 0);
}
function hitPropsOnce(s) { if (!s.hit.has('toy') && Toys.hit(s.x, s.y, 8, 1)) { s.hit.add('toy'); if (--s.pierce <= 0) s.dead = 1; } if (!s.hit.has('dev') && More.hitDev(s.x, s.y, 10, 1)) { s.hit.add('dev'); if (--s.pierce <= 0) s.dead = 1; } for (const o of G.props) if (!o.haz && o.k[0] !== '_' && !o.dead && !s.hit.has(o) && Math.abs(o.x - s.x) < o.w * .4 && Math.abs(o.y - 45 - s.y) < 55) { s.hit.add(o); hitProps(s.x, s.y, 10, 1); if (o.k !== 'post') s.pierce--; if (s.pierce <= 0) s.dead = 1; } }
function land(s) { if (s.k === 'hairball') { FXN('hairball_splat', s.x, s.y, 150, 26, { from: 2 }); Snd.play('splat'); } if (s.pool) { let y = s.y; for (let i = 0; i < 8 && !SOLID.has(cell(s.x, y + 8)) && !ONE.has(cell(s.x, y + 8)); i++) y += 32; if (G.pools.length < 14) G.pools.push({ x: s.x, y: Y0 + Math.floor((y + 8 - Y0) / T) * T, t: 210 }); Snd.play('splat'); } if (s.quake) shake(4); }

/* ---------- enemy brains ---------- */
const RANGED = {
  hazmat: (e, d) => [0, 1, 2].forEach(i => shoot('bubble', e.x + d * 44, e.y - 92, d * (6.5 + i * 1.1), -.6 + i * .5, { foe: 1, foam: 1, size: 40 + i * 8, life: 62, ghost: 1 })),
  raccoons: (e, d) => shoot('lid', e.x, e.y - 50, d * 8, 0, { foe: 1, back: -d * .22, spin: .1, size: 66, life: 130, ghost: 1 }),
  skunks: (e, d) => { for (let i = 0; i < 3; i++) shoot('puff', e.x + d * 20, e.y - 40 - i * 14, d * (1.4 + i * .8), -.3, { foe: 1, size: 92, life: 120, ghost: 1, stay: 1 }); },
  birds: (e, d) => shoot('egg', e.x, e.y - 30, e.fly ? 0 : d * 6, e.fly ? 1 : -5, { foe: 1, g: .3, size: 46, spin: .1 }),
  chipmunks: (e, d) => [0, 1, 2].forEach(i => setTimeout(() => G && !G.over && alive(e) && shoot('acorn', e.x + d * 30, e.y - 42, d * 9, -1 - i, { foe: 1, g: .12, size: 38, spin: .3 }), i * 110)),
  squirrels: (e, d) => shoot('acorn', e.x + d * 30, e.y - 56, d * 7, -7, { foe: 1, g: .34, size: 66, spin: .2 }),
  micerats: (e, d) => shoot('cheese', e.x + d * 30, e.y - 24, d * 6.5, 0, { foe: 1, g: .4, roll: 1, size: 60, spin: .16, life: 140 }),
  deformedfish: (e, d) => [0, 1, 2].forEach(i => shoot('bubble', e.x + d * 40, e.y - 60, d * (3 + i * .9), -.5 + i * .4, { foe: 1, wob: 1, size: 44 + i * 10, life: 170, ghost: 1 })),
  feraldogs: (e, d) => shoot('wave', e.x + d * 50, e.y - 50, d * 9, 0, { foe: 1, size: 110, life: 46, ghost: 1, flip: d < 0 }),
  skeletonsnakes: (e, d) => [-1, 0, 1].forEach(i => shoot('bone', e.x + d * 40, e.y - 80, d * 7.5, i * 1.7, { foe: 1, spin: .22, size: 54 })),
  barelypluckedparakeets: (e, d) => { const P = G.p, a = Math.atan2(P.y - 40 - (e.y - 60), P.x - e.x);[-.2, 0, .2].forEach(i => shoot('feather', e.x, e.y - 60, Math.cos(a + i) * 7.5, Math.sin(a + i) * 7.5, { foe: 1, size: 56, face: 1, ghost: 1 })); },
  rancidrabbits: (e, d) => { shake(4); Snd.play('boom');[-1, 1].forEach(s => shoot('rock', e.x + s * 30, e.y - 18, s * 7, 0, { foe: 1, g: .4, roll: 1, size: 54, life: 60, spin: .2 })); }
};
function stepEnemy(e) {
  const P = G.p; e.t++; e.af++; if (e.hurt > 0) e.hurt--; if (e.cd > 0) e.cd--;
  if (e.ice > 0) { e.ice--; e.af--; if (!e.ice) { Snd.play('break'); for (let i = 0; i < 12; i++) bit(e.x + R(-e.w * .5, e.w * .5), e.y - R(0, e.h), pick(['#8fe2ff', '#dff8ff', '#5fb4ee']), { r: R(4, 11) }); } return; }
  if (e.ai === 'turn') return stepTurn(e);
  if (e.boss) return stepBoss(e); if (e.alpha) return Wild.alphaStep(e);
  if (More.tickEnemy(e)) return; if (e.stunT > 0) { e.stunT--; e.st = 'idle'; e.vx *= .8; if (!e.fly) { e.vy = Math.min(e.vy + .7, 15); move(e); } return; }
  const dx = P.x - e.x, ad = Math.abs(dx), dy = Math.abs(P.y - e.y), d = Math.sign(dx) || 1, near_ = ad < 420 && dy < 260, pp = e.kind === 'n';
  if (e.ai === 'hidden') { if (ad < 340) { e.ai = 'rise'; e.t = 0; e.st = 'turn'; Snd.play('alert'); } return; }
  if (e.ai === 'rise') { e.af = Math.min(e.t / 8 * 1, 7.9) * 6; if (e.t > 64) { e.ai = 'chase'; e.t = 0; } e.hold = Math.min(7, e.t / 8); return; } e.hold = null;
  if (e.ai === 'baby') { e.st = 'small'; e.vy = Math.min(e.vy + .7, 14); move(e); if (ad < 330 && dy < 200) { e.ai = 'eat'; e.t = 0; } return; }
  if (e.ai === 'eat') { e.st = e.t < 50 ? 'glow' : 'growth'; e.hold = e.t < 50 ? Math.floor(e.t / 6) % 8 : Math.min(7, (e.t - 50) / 7); e.kk = e.t < 50 ? .55 : 1.1; if (e.t > 106) { e.ai = 'chase'; e.elite = 1; e.k = .40; e.w = 68; e.h = 92; e.hp = e.max = HPW.e * 2 + G.lvl; e.hold = null; e.kk = 0; Snd.play('alert'); } return; }
  let sp = 0, st = 'idle'; if (finishable(e) && e.ai === 'chase' && e.t % 90 < 34) { e.st = 'idle'; e.vx *= .8; if (!e.fly) { e.vy = Math.min(e.vy + .7, 15); move(e); } return; }
  if (e.hurt > 0) { st = 'idle'; if (e.fly) { e.x += e.vx; e.vx *= .9; } }
  else if (pp) {
    if (Extras.shy.has(e.name)) { if (near_ || e.ai === 'react') { if (!e.scared) { e.scared = 1; G.texts.push({ alert: 1, x: e.x, y: e.y - e.h - 16, t: 0 }); if (Math.random() < .5) Snd.tone && Snd.sfxOn && Snd.tone(900, 1300, .22, 'triangle', .1); } e.face = -d; sp = 3.5 + G.lvl * .06; st = 'run'; if (ad > 640) { e.scared = 0; e.ai = 'idle'; } } else if (e.t % 240 > 130) { sp = 1.1; st = 'walk'; } }
    else { if (e.ai === 'react') { sp = 3; st = 'run'; e.face = -d; if (e.t > 120) e.ai = 'stroll'; } else if (e.ai === 'stroll') { sp = 1.2; st = 'walk'; } }
  } else if (e.kind === 'w') {
    if (e.ai === 'cast') { st = 'power'; if (e.t === 26) { RANGED[e.name](e, e.face); Snd.play('shot'); } if (e.t > 46) { e.ai = 'react'; e.cd = (110 + R(0, 80)) * G.diff.cd; } }
    else if (near_ && (e.ai === 'react' || ad < 360)) { e.face = d; if (e.cd <= 0 && ad > 110) { e.ai = 'cast'; e.t = 0; } else if (ad < 200) { e.face = -d; sp = 2.7; st = 'run'; } else st = 'idle'; } else if (e.t % 260 > 110) { sp = 1.2; st = 'walk'; }
  } else {
    if (e.ai === 'cast') { st = 'power'; if (e.name === 'mutatedhamsters') { e.vx = e.face * 6.2; sp = 6.2; if (e.t > 80 || e.wall) { e.ai = 'chase'; e.cd = 120; } } else { if (e.t === 26) { RANGED[e.name](e, e.face); Snd.play('shot'); } if (e.t > 48) { e.ai = 'chase'; e.cd = (120 + R(0, 60)) * G.diff.cd; } } }
    else if (e.ai === 'lunge') { st = 'bite'; e.hold = Math.min(7, e.t / 4); if (e.t < 14) sp = 0; else if (e.t < 24) { sp = 6; } if (e.t === 18 && ad < 84 * Math.max(1, e.k / .295) && dy < 100) hurtPlayer(e.elite ? 2 : 1, e.face); if (e.t > 34) { e.ai = 'chase'; e.cd = Math.max(e.cd, 40); } }
    else if (near_ || e.ai === 'react' || e.ai === 'chase' && ad < 760) { if (e.ai !== 'chase') { e.ai = 'chase'; G.texts.push({ alert: 1, x: e.x, y: e.y - e.h - 16, t: 0 }); } e.face = d; if (ad < 78 && dy < 90 && e.cd < 70) { e.ai = 'lunge'; e.t = 0; } else if (e.cd <= 0 && ad > 130 && ad < 460 && e.kind !== 'z' && !(e.kind === 'h' && ad > 330)) { e.ai = 'cast'; e.t = 0; } else if (ad > 52) { sp = e.kind === 'z' ? 2 : e.kind === 'h' ? 2.2 : 2.7 + G.lvl * .09; st = sp > 2.6 ? 'run' : 'walk'; } if (e.wall && e.ground && !e.fly) { e.vy = -14; } if (P.y < e.y - 120 && e.ground && ad < 200 && Math.random() < .015 && !e.fly) e.vy = -16; }
    else if (e.t % 240 > 120) { sp = 1.1; st = 'walk'; }
  }
  if (e.fly) { // hoverers swoop
    if (e.hurt <= 0) { const chase = e.kind === 'e' && (e.ai === 'chase' || e.ai === 'lunge'); e.x += sp * e.face * .8; const ty = chase ? P.y - 20 - (e.ai === 'lunge' ? 0 : 110) : e.hy; e.y = lerp(e.y, ty, .03) + Math.sin(e.t * .07) * .9; e.x = clamp(e.x, 40, G.L.w - 40); } if (st !== 'power' && st !== 'bite') st = 'fly'; if (e.kind === 'w' && ad < 60 && e.cd <= 0) { e.ai = 'cast'; e.t = 20; } e.st = st; return;
  }
  if (e.hurt <= 0) e.vx = sp * e.face * More.speed(e); e.vy = Math.min(e.vy + .7, 15);
  if (e.ground && sp && !(e.kind === 'e' && e.ai !== 'idle')) { const fx = e.x + e.face * (e.w / 2 + 12), ch = cell(fx, e.y + 10), c2 = cell(fx, e.y + 70); if (ch === '.' && c2 === '.' && !e.slope) { e.face *= -1; e.vx = 0; if (st === 'run') { st = 'idle'; } } }
  move(e); if (e.wall && st !== 'run') e.face *= -1; else if (e.wall && e.ground && (pp || e.kind === 'w')) e.vy = -12.5; if (!e.ground && e.vy < 2 && !pp && st !== 'power') st = 'jump';
  if (e.y > 900) { e.y = 500; e.x = clamp(e.x - e.face * 200, 60, G.L.w - 60); e.vy = 0; if (SOLID.has(cell(e.x, e.y - 20))) e.y = 0; } e.st = st;
}
function stepTurn(e) { // infected! play the change, then join the horde
  e.st = 'turn'; e.hold = Math.min(7.9, e.t / 7); if (e.t === 34 && !e.boss) FXN('infection_burst', e.x, e.y - e.h * .5, 220); if (!e.fly) { e.vy = Math.min(e.vy + .7, 14); e.vx = 0; move(e); }
  if (e.kind === 'z' && !e.boss) { e.st = 'inter'; }
  if (e.t > 56 && !e.boss) { e.dead = 1; if (!G.over) joinHorde(e); }
}
function joinHorde(e) {
  const max = 6 + Save.up.horde * 2 + (More.has('moon') ? 3 : 0), h = { atl: e.atl, name: e.name, x: e.x, y: e.y, vx: 0, vy: 0, w: e.w * .8, h: e.h * .8, face: 1, k: e.k * .86, fly: e.fly, af: R(0, 8), t: 0, life: More.has('moon') ? 4050 : 2700, off: 0, cd: 30, st: 'zidle', pp: e.kind === 'n' || e.kind === 'z' || e.kind === 'h', z: e.kind === 'z', freeRoam: 1 };
  if (G.horde.length >= max) { const o = G.horde.reduce((a, b) => a.life < b.life ? a : b); o.life = 0; } G.horde.push(h); Save.stat.horde = Math.max(Save.stat.horde, G.horde.length); if (G.horde.length >= 8) badge('pack_leader');
}
function stepHorde() {
  const P = G.p; G.horde.forEach((h, i) => {
    h.t++; h.af++; h.life--; if (h.cd > 0) h.cd--; if (h.life <= 0) { h.dead = 1; puffs(h.x, h.y - 30, 8); return; }
    let tx = P.x - P.face * (60 + i * 34), run = 0, foe = null, bd = G.sic > 0 ? 1100 : 330; for (const e of G.ents) if (alive(e) && e.ai !== 'baby') { const q = Math.abs(e.x - h.x) + Math.abs(e.y - h.y) * 1.2; if (q < bd && Math.abs(e.x - P.x) < 700) { bd = q; foe = e; } }
    if (h.bite > 0) { h.bite--; h.st = 'zbite'; h.hold = Math.min(7, (28 - h.bite) / 3.6); h.vx *= .8; if (h.bite === 12 && h.foe && alive(h.foe) && Math.abs(h.foe.x - h.x) < h.foe.w / 2 + 80) hurtEnemy(h.foe, (h.foe.boss ? .5 : .8) * (G.sic > 0 ? 2.2 : 1), h.face, { quiet: 1, pw: 1, kb: 2, by: 'horde' }); }
    else {
      h.hold = null; if (foe) tx = foe.x - Math.sign(foe.x - h.x) * (foe.w / 2 + 20); const d = tx - h.x, ad = Math.abs(d); if (ad > 14) { h.face = Math.sign(d); run = (ad > 190 ? 6.2 : ad > 50 ? 4 : 2) * (G.sic > 0 ? 1.6 : 1); h.vx = lerp(h.vx, h.face * run, .2); } else h.vx *= .7;
      if (foe && Math.abs(foe.x - h.x) < foe.w / 2 + 52 && h.cd <= 0) { h.bite = 28; h.cd = G.sic > 0 ? 8 : 55; h.foe = foe; h.face = Math.sign(foe.x - h.x) || 1; }
      h.st = h.fly ? 'zfly' : Math.abs(h.vx) > 3 ? 'zrun' : Math.abs(h.vx) > .6 ? 'zwalk' : h.pp ? 'zwalk' : 'zidle'; if (h.pp && Math.abs(h.vx) <= .6) h.af -= .7;
    }
    if (h.fly) { h.x += h.vx; h.y = lerp(h.y, (foe ? foe.y : P.y) - 90 + Math.sin(h.t * .08 + i) * 16, .06); }
    else { h.vy = Math.min(h.vy + .7, 15); move(h, P.y > h.y + 90 && Math.abs(P.x - h.x) < 240); if (h.ground && (h.wall || P.y < h.y - 90 && Math.abs(P.x - h.x) < 260 && h.t % 50 === 0 || cell(h.x + h.face * 40, h.y + 10) === '.' && cell(h.x + h.face * 40, h.y + 80) === '.' && run)) h.vy = -15.5; }
    if (Math.abs(h.x - P.x) > 900 || h.y > 850) { h.x = P.x - P.face * R(40, 160); h.y = P.y - 60; h.vy = 0; if (SOLID.has(cell(h.x, h.y - 20))) h.x = P.x; puffs(h.x, h.y, 5); }
  }); G.horde = G.horde.filter(h => !h.dead); if (G.sic > 0) G.sic--; if (G.sicCd > 0) G.sicCd--;
}

/* ---------- bosses ---------- */
function stepBoss(b) {
  const P = G.p, d = Math.sign(P.x - b.x) || 1, ad = Math.abs(P.x - b.x), L = Toys.own[b.name], rage = b.hp < b.max * .45 ? 1.45 : 1; if (b.ai === 'sleep') { b.st = 'idle'; if (!b.fly) { b.vy = 6; move(b); } return; }
  if (rage > 1 && b.phase === 1 && b.hp > 0) { b.phase = 2; b.ai = 'rage'; b.t = 0; b.warn = 0; b.land = b.cut = null; b.sl = 0; }
  if (b.phase === 2 && b.t % 9 === 0) bit(b.x + R(-80, 80), b.y - R(20, b.h), pick(['#8ee02a', '#c8ff3a']), { g: -.05, vy: -2 });
  if (!b.safe && Math.abs(b.x - P.x) < b.w / 2 + 16 && P.y > b.y - b.h && P.y - P.h < b.y - 14 && b.hurt < 8) hurtPlayer(1, -Math.sign(b.x - P.x) || 1);
  const fall = () => { if (b.fly) { b.y = lerp(b.y, b.hy + Math.sin(b.t * .05) * 18, .05); b.x = clamp(b.x + b.vx, G.lock[0] + 100, G.lock[1] - 100); } else { b.vy = Math.min(b.vy + .75, 18); move(b); } };
  const done = c => { b.ai = 'think'; b.t = 0; b.cd = c / rage; b.vx = 0; b.hold = null; };
  if (Toys.boss(b, { P, d, rage, fall, done })) return;
  switch (b.ai) {
    case 'think': b.face = d; b.vx = ad > 230 ? d * 1.9 * rage : 0; b.st = b.vx ? 'walk' : 'idle'; if (b.fly) b.st = 'fly'; fall(); if (b.cd <= 0 && b.t > 20) { b.i = ((b.i ?? -1) + 1) % L.length; b.ai = L[b.i]; b.t = 0; b.vx = 0; } break;
    case 'charge': b.st = b.t < 40 ? 'idle' : 'run'; if (b.t < 40) { b.face = d; b.warn = 1; b.x += Math.sin(b.t * 1.4) * 2.5; if (b.t === 5) Snd.play('alert'); } else { b.warn = 0; b.vx = b.face * 9.5 * rage; if (b.name === 'b_mutatedhamsters') b.st = 'power'; if (b.t % 5 === 0) puffs(b.x - b.face * 70, b.y, 2, '#e9dcc3'); } fall(); if (b.t > 45 && (b.wall || b.x <= G.lock[0] + b.w / 2 + 4 || b.x >= G.lock[1] - b.w / 2 - 4) || b.t > 150) { shake(14); Snd.play('boom'); b.ai = 'dazed'; b.t = 0; b.vx = 0; } break;
    case 'dazed': b.st = 'idle'; b.dz = 1; fall(); if (b.t > (b.phase === 2 ? 60 : 95)) { b.dz = 0; done(30); } break;
    case 'leap': b.st = 'jump'; b.hold = b.t < 26 ? Math.min(1, b.t / 13) : b.ground ? 6 : b.vy < 0 ? 3 : 5; if (b.t === 26) { b.land = P.x; b.vy = -20; b.vx = clamp((P.x - b.x) / 46, -13, 13); b.ground = 0; Snd.play('bounce'); } if (b.fly) { done(40); break; } fall(); if (b.t > 30 && b.ground) { b.land = null; shake(18); Snd.play('boom'); b.vx = 0;[-1, 1].forEach(s => { shoot('rock', b.x + s * 70, b.y - 24, s * 8 * rage, 0, { foe: 1, roll: 1, g: .4, size: 74, life: 90, spin: .2 }); }); puffs(b.x, b.y, 14, '#e9dcc3'); done(60); } break;
    case 'dive': b.st = 'fly'; if (b.t < 40) { b.y = lerp(b.y, b.hy - 130, .06); b.x = lerp(b.x, P.x, .03); b.face = d; if (b.t === 5) Snd.play('alert'); } else if (b.t < 72) { b.y = Math.min(b.y + 17, 572); b.x += b.face * 4; if (b.y >= 570 && !b.sl) { b.sl = 1; shake(16); Snd.play('boom');[-1, 1].forEach(s => shoot('rock', b.x + s * 60, b.y - 24, s * 8, 0, { foe: 1, roll: 1, g: .4, size: 66, life: 80, spin: .2 })); } } else if (b.t < 130) b.dz = 1; else { b.sl = b.dz = 0; done(50); } break;
    case 'summon': b.st = 'bite'; b.hold = Math.min(7, b.t / 6); fall(); if (b.t === 24) { Snd.play('yowl', .7); const n = G.ents.filter(e => !e.boss && alive(e) && Math.abs(e.x - b.x) < 1400).length; for (let i = 0; i < Math.min(3, 5 - n); i++) { const w = Math.random() < .55, e = spawn(w ? 'w' : 'e', pick(w ? G.S.w : G.S.e), clamp(b.x + R(-420, 420), G.lock[0] + 80, G.lock[1] - 80), -20); e.fly = 0; e.ai = 'react'; e.extra = 1; } } if (b.t > 60) done(70); break;
    case 'rain': b.st = 'power'; b.hold = 4; fall(); if (b.t % Math.round(13 / rage) === 0 && b.t < 110) shoot(b.name === 'b_meltdown' ? 'gob' : 'bone', G.lock[0] + R(60, G.lock[1] - G.lock[0] - 60), G.cam.y - 20, 0, 3, { foe: 1, g: .12, size: 60, spin: b.name === 'b_meltdown' ? 0 : .2, rot: b.name === 'b_meltdown' ? Math.PI / 2 : 0, life: 200 }); if (b.t > 130) done(60); break;
    default: { // aimed volleys
      b.st = 'power'; if (b.fly) b.st = b.t < 60 ? 'power' : 'fly'; b.face = d; fall(); const W = { lids: [3, 'lid', 16], bubbles: [6, 'bubble', 9], pizza: [4, 'pizza', 14], bark: [3, 'wave', 20], feathers: [6, 'feather', 9], bones: [5, 'bone', 11], gobs: [7, 'gob', 9] }[b.ai], n = Math.round(W[0] * rage); b.hold = b.t < 24 ? b.t / 8 : 3 + (b.t >> 3) % 2;
      if (b.t >= 26 && (b.t - 26) % W[2] === 0 && (b.t - 26) / W[2] < n) { const i = (b.t - 26) / W[2], y = b.y - b.h * .55, x = b.x + b.face * b.w * .4, a = Math.atan2(P.y - 40 - y, P.x - x); Snd.play('shot'); const o = { foe: 1, size: 78, spin: .18, life: 150 };
        if (b.ai === 'lids') shoot('lid', x, y + i * 26, b.face * 10, 0, { ...o, back: -b.face * .24, ghost: 1 }); else if (b.ai === 'bubbles') shoot('bubble', x, y, b.face * R(2.5, 6), R(-2, 1), { ...o, wob: 1, ghost: 1, spin: 0, life: 190 }); else if (b.ai === 'pizza') shoot('pizza', x, y, b.face * (6 + i * 1.6), -8, { ...o, g: .34 });
        else if (b.ai === 'bark') shoot('wave', x, b.y - 60 - (i % 2) * 90, b.face * 9.5, 0, { ...o, size: 150, ghost: 1, spin: 0, flip: b.face < 0, life: 90 }); else if (b.ai === 'feathers') shoot('feather', x, y, Math.cos(a + R(-.25, .25)) * 9, Math.sin(a + R(-.25, .25)) * 9, { ...o, ghost: 1, spin: 0, face: 1 }); else if (b.ai === 'bones') shoot('bone', x, y, Math.cos(a + (i - 2) * .16) * 9, Math.sin(a + (i - 2) * .16) * 9, o); else shoot('gob', x, y - 40, b.face * (3 + i * 1.7), -9, { ...o, g: .32, spin: 0, face: 1 }); }
      if (b.t > 26 + W[2] * n + 20) done(55);
    }
  }
}
function dropBossItem(b) { G.items.push(mkItem(pick(['deadfishheads', 'rottenmeat', 'spoiledmilk']), b.x, b.y - 180, -10)); }
function bossDown(b) {
  G.shots = []; b.hold = null; addScore(2500 + G.lvl * 500, b.x, b.y - 200); dropCoins(b.x, b.y - 120, 24); G.over = 1; G.won = true; HUD.boss(null); Snd.music('off'); Snd.play('boom'); setTimeout(() => Snd.play('win'), 500);
  for (let i = 0; i < 6; i++) setTimeout(() => G && FXN('infection_burst', b.x + R(-110, 110), b.y - R(20, 220), 340), i * 160); G.ents.forEach(e => { if (!e.boss && alive(e) && Math.abs(e.x - b.x) < 1000) { e.hp = 0; infect(e, { pw: 1 }); } }); setTimeout(() => endGame(true), 3300);
}
let ended = 0;
function endGame(win) { if (!G || G.done) return; G.done = 1; G.over = 1; if (!win) Snd.music('off'); setTimeout(() => UI.result(win), win ? 0 : 500); }

/* ---------- items, props, pickups ---------- */
const ITEM = {
  deadfishheads: ['Dead fish head: +2 hearts', () => heal(2)], rottenmeat: ['ROTTEN MEAT! Giant kitten!', () => { G.p.shrink = 0; G.p.grow = 600; G.p.growF = 0; }], spoiledmilk: ['Spoiled milk: power charged!', () => { G.kits[G.cur].power = Math.min(100, G.kits[G.cur].power + 60); }],
  yarnballs: ['Yarn balls: 5 bouncing shots', () => { G.p.yarn += 5; }], zoomiezombiezooms: ['ZOOMIES!', () => { G.p.zoom = 540; }]
};
function stepThings() {
  const P = G.p, mag = 70 + Save.up.magnet * 70;
  Toys.step(); for (const m of G.movers) { if (m.toy) continue; m.t += .018; const nx = m.ox + Math.sin(m.t) * m.ax, ny = m.oy + Math.sin(m.t) * m.ay; m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny; }
  for (const c of G.coinsOnMap) {
    if (Math.abs(c.x - P.x) > 1100) continue; if (c.vy !== undefined) { c.t++; c.vy = Math.min(c.vy + .5, 10); c.x += c.vx; c.y += c.vy; c.vx *= .97; if (SOLID.has(cell(c.x, c.y + 14)) || ONE.has(cell(c.x, c.y + 14)) && c.vy > 0) { c.y -= c.vy; c.vy *= -.5; if (Math.abs(c.vy) < 1.5) { c.vy = 0; c.vx *= .5; } } if (c.t > 900 || c.y > 800) c.dead = 1; if (c.t < 16) continue; }
    const d = Math.hypot(c.x - P.x, c.y - P.y + 40); if (d < mag) { c.x = lerp(c.x, P.x, .2); c.y = lerp(c.y, P.y - 40, .2); } if (d < 46 && c.fish !== undefined) { c.dead = 1; if (c.got) { G.coins += 5; Snd.play('coin'); } else { Save.fish[G.lvl] = (Save.fish[G.lvl] || 0) | 1 << c.fish; store(); Snd.play('full'); HUD.toast('Golden fish! ' + (G.fish + 1) + ' of 3'); addScore(500, c.x, c.y); } G.fish++; FXN('item_sparkle', c.x, c.y, 240); } else if (d < 46) { c.dead = 1; G.coins++; Save.stat.coins++; addScore(10); Snd.play('coin'); FXN('item_sparkle', c.x, c.y, 70, 34); if (Save.stat.coins >= 300) badge('coin_hoarder'); }
  } G.coinsOnMap = G.coinsOnMap.filter(c => !c.dead);
  for (const i of G.items) { i.t += .06; i.life--; if (i.got) { i.got += .35; if (i.got > 8) i.dead = 1; continue; } if (i.vy || i.life < 1e8) { i.vy = Math.min(i.vy + .5, 9); i.y += i.vy; if (i.vy > 0 && (SOLID.has(cell(i.x, i.y + 30)) || ONE.has(cell(i.x, i.y + 30)))) { i.y -= i.vy; i.vy = 0; } if (i.life <= 0 || i.y > 850) i.dead = 1; } if (Math.abs(i.x - P.x) < 52 && Math.abs(i.y - P.y + 40) < 70 && !P.koT) { i.got = 1; const q = ITEM[i.k]; q[1](); HUD.toast(q[0]); Snd.play('item'); addScore(50, i.x, i.y); } } G.items = G.items.filter(i => !i.dead);
  for (const o of G.props) {
    if (o.sh > 0) o.sh--; if (Math.abs(o.x - P.x) > 900) continue;
    if (o.haz) { o.t++; if (o.mv) { const v = Math.cos(o.t * .02); o.x = o.ox + Math.sin(o.t * .02) * 110; o.face = v < 0 ? -1 : 1; } o.off = o.cyc && o.t % 220 > 130; const hit = Math.abs(P.x - o.x) < o.w * .4 + 14 && P.y > o.y - (o.slip ? 10 : 74) && P.y <= o.y + 12; if (hit && !o.off) { if (o.slip) { P.slip = 10; } else hurtPlayer(1, Math.sign(P.x - o.x) || 1, { shrink: o.shr }); } }
    else if (o.k === '_pad') { if (o.sq > 0) o.sq--; if (Math.abs(P.x - o.x) < 70 && P.vy >= 0 && P.y > o.y - 34 && P.y < o.y + 8) { P.y = o.y - 34; P.vy = -21.5; P.bounced = 1; P.jumps = 1; P.ground = 0; o.sq = 14; Snd.play('bounce'); } }
    else if (o.k === '_flag' && !o.on && Math.abs(P.x - o.x) < 70 && Math.abs(P.y - o.y) < 160) { o.on = 1; Snd.play('full'); HUD.toast('Checkpoint! Fainted kittens feel better.'); G.kits.forEach(k => { if (k.ko) { k.ko = false; k.hp = 2; } }); heal(2); FXN('item_sparkle', o.x, o.y - 70, 260); HUD.roster(); G.offerT = 70; }
  } G.props = G.props.filter(o => !o.dead);
}

/* ---------- main step ---------- */
function step() {
  if (G.hitstop > 0) { G.hitstop--; return; } if (G.slow > 0) { G.slow--; if (G.slow % 3) return; }
  if (G.intro > 0) { G.intro--; for (const k in Hit) Hit[k] = 0; const b = G.boss; b.af++; b.st = G.intro > 60 ? 'idle' : 'power'; b.hold = G.intro > 60 ? null : Math.min(7.9, (60 - G.intro) / 7); if (G.intro === 60) { Snd.play('yowl', .5); shake(18); } G.cam.x = clamp(lerp(G.cam.x, b.x - VW * .62, .06), 0, G.L.w - VW); G.cam.y = lerp(G.cam.y, 0, .08); if (G.shake > 0) G.shake *= .9; if (!b.fly) { b.vy = 6; move(b); } G.p.vx *= .8; G.p.vy = Math.min(G.p.vy + .7, 15); move(G.p); G.p.st = 'idle'; G.p.af++; if (!G.intro) b.hold = null; G.t++; return; } G.t++; for (const k in Hit) if (Hit[k] > 0) Hit[k]--; if (G.freeze > 0) G.freeze--; if (G.comboT > 0 && --G.comboT === 0) { if (G.combo >= 8) HUD.pop('pop_streak_broken'); G.combo = 0; }
  const P = G.p; stepThings(); stepPlayer(); if (!G) return; More.step(); Wild.step(); if (!G) return; if (G.brush && !G.over) G.bt++;
  for (const e of G.ents) if (e.boss || Math.abs(e.x - P.x) < 1150 || e.ai === 'turn') stepEnemy(e); G.ents = G.ents.filter(e => !e.dead); stepHorde(); stepShots();
  for (const f of G.fx) { if (f.bit) { f.x += f.vx; f.y += f.vy; f.vy += f.g; if (--f.life <= 0) f.dead = 1; } else if (f.ring) { f.r += f.v; if (--f.life <= 0) f.dead = 1; } else if (f.gear) { f.x += f.vx; f.y += f.vy; f.vy += .7; f.rot += .3; if (--f.life <= 0) f.dead = 1; } else if (f.ghost) { if (--f.life <= 0) f.dead = 1; } else { f.f += f.fps / 60; if (f.f >= 8) f.dead = 1; } } G.fx = G.fx.filter(f => !f.dead); G.texts.forEach(t => t.t++); G.texts = G.texts.filter(t => t.t < 50);
  // boss arena
  if (!G.rush && !G.bossOn && G.boss && P.x > G.L.arenaX + 330) { G.bossOn = 1; G.lock = [G.L.arenaX + 10, G.L.w - 6]; G.boss.ai = 'think'; G.boss.t = 0; G.boss.cd = 170; G.intro = 150; P.inv = Math.max(P.inv, 150); HUD.boss(G.boss); Snd.music('boss', G.lvl); Snd.play('yowl', .55); shake(16); P.vx = 0; }
  // rush mode
  if (G.rush === true && !G.over) { G.time--; const n = G.ents.filter(alive).length; if (n < 13 && G.t % 22 === 0) { const k = Math.random(), x = clamp(P.x + pick([-1, 1]) * R(420, 900), 80, G.L.w - 80), e = k < .5 ? spawn('n', pick(G.S.folk), x, 200) : k < .8 ? spawn('w', pick(G.S.w), x, 200) : spawn('e', pick(G.S.e), x, 200, Math.random() < .25 ? { baby: 1 } : {}); e.vy = 5; } if (G.time <= 0) { G.won = true; endGame(true); Snd.play('win'); } }
  // camera
  const c = G.cam; if (P.ground || P.climb) c.fy = P.y; if (c.fy === undefined || P.y > c.fy || P.y < c.fy - 210) c.fy = P.y < (c.fy ?? P.y) - 210 ? P.y + 210 : P.y; c.look = lerp(c.look || 0, clamp(P.face * 70 + P.vx * 15, -210, 210), Math.abs(P.vx) > 1 ? .040 : .018); let tx = P.x - VW / 2 + c.look, ty = clamp(c.fy - 470, -210, 0); if (G.lock) tx = clamp(tx, G.lock[0], G.lock[1] - VW); c.x = clamp(lerp(c.x, tx, .16), 0, G.L.w - VW); c.y = lerp(c.y, ty, P.y > c.fy - 4 && P.vy > 8 ? .16 : .075); if (G.shake > 0) G.shake *= .86; if (G.shake < .4) G.shake = 0;
  if (G.t % 20 === 0) for (const q of G.quests) if (!q.done && !G.rush && QUEST[q.k][2](G) >= QUEST[q.k][1]) { q.done = 1; G.coins += 20 * G.diff.coin; Snd.play('full'); HUD.toast('Job done: ' + QUEST[q.k][0] + '. +' + 20 * G.diff.coin + ' coins'); }
  HUD.tick();
}
function badge(id) { if (Save.badges[id]) return; Save.badges[id] = 1; store(); HUD.badge(id); }
const badge2 = () => { };

/* ---------- rendering ---------- */
let drawT = 0;
function anim(e, st, n) { return e.hold != null ? Math.min(7.99, e.hold) : cyc(e, st, n); }
/** walk and run cycles advance with the distance covered, so paws never skate */
const STRIDE = { walk: 74, zwalk: 74, run: 150, zrun: 150, mega: 118 };
function cyc(e, st, n, k = 1) { if (STRIDE[st] && !e.fly) { const d = Math.max(0, Math.min(6, G.t - (e.lt ?? G.t))); e.lt = G.t; e.ph = ((e.ph ?? Math.random()) + d * Math.max(.35, Math.abs(e.vx || 0)) / (STRIDE[st] * k * ((e.pp || e.kind === 'n') ? 1.15 : 1))) % 1; return e.ph * 8; } return (e.af / 60 * n) % 8; }
const FPSM = { idle: 5, walk: 10, run: 15, fly: 13, climb: 11, power: 12, small: 10, glow: 10, zwalk: 9, zrun: 13, zidle: 6, zfly: 13, bite: 12, jump: 12, win: 11, hurt: 14 };
/** what is on this kitten's mind: danger close by, down to the last heart, or on a roll */
function kitMood(P, i) { const k = P.kk; if (!k || G.t === k.mt) return; k.mt = G.t; if (G.t % 6 === 0) { let b = null, d = 460; for (const e of G.ents) if (e.hp > 0 && e.ai !== 'hidden' && !e.zed) { const q = Math.abs(e.x - P.x) + Math.abs(e.y - P.y) * .7; if (q < d) { d = q; b = e; } } const L = P.eyeOn || (P.eyeOn = { x: P.x, y: P.y, on: 0 }); L.on = b ? 1 : 0; if (b) { L.x = b.x; L.y = b.y - (b.h || 70) * .3; } } if (G.t % 12) return; const h = G.kits[i]; k.mood = h && h.hp <= 1 ? 'weak' : G.boss && G.boss.hp > 0 && G.lock ? 'mad' : G.combo > 7 ? 'happy' : G.ents.some(e => e.hp > 0 && !e.zed && Math.abs(e.x - P.x) < 210 && Math.abs(e.y - P.y) < 130) ? 'mad' : 0; }
/** True while the kittens are drawn live (kit.js). The big flipbook sheets (a/k_*) are only a fallback, so they are fetched when a device needs them, not before. */
const kitsLive = () => typeof Kit !== 'undefined' && !!Kit && !window.ZKFLIP && Kit.boot();
const sheetAsked = {}, needSheet = n => { if (!IMG[n] && !sheetAsked[n] && !kitsLive()) { sheetAsked[n] = 1; load([n]); } };
function drawKitten(P, i, o = {}) {
  const K = KITS[i], full = 'k_' + slugId(K.n), atl = IMG[full] ? full : 'q_' + slugId(K.n), lite = atl[0] === 'q', big = o.s || scaleP(), mega = P.grow > 0 && !o.st; let st = o.st || P.st, f, k = .345 * big, fl = P.face < 0, y = P.y + 2; const af = o.af ?? P.af;
  if (P.hide && !o.st) return; if (typeof Kit !== 'undefined' && Kit && !window.ZKFLIP) { if (P.ghost) { if (P.im === undefined) P.im = Kit.last && Kit.last.n === i ? Kit.snap() : null; if (P.im) return Kit.ghost(ctx, P.im, P.x, y); } else if (!o.st) { if (P === G.p) kitMood(P, i); if (Kit.draw(ctx, P, i, P.x + (P.climb === 1 ? 6 : P.climb ? P.face * -4 : 0), P.climb ? P.y + 6 : y, { s: P.grow > 0 ? 1.05 : big, full: P === G.p && G.kits[i].power >= 100, plain: o.plain })) return; } } needSheet(full); if (mega) k = .36;
  if (P.koT && !o.st) { spr(atl, lite ? 'idle' : 'ko', Math.min(7.9, P.koT / 5), P.x, P.y, .345, fl); return; }
  if (mega && P.growF < 48) { P.growF++; spr(atl, lite ? 'roar' : 'growth', P.growF / 6, P.x, y, k, fl); return; }
  if (P.slam && !o.st) { st = 'jump'; f = 7.6; k *= 1.04; }
  else if (P.dash > 0 && !o.st) { st = 'jump'; f = 2.6 + (14 - P.dash) * .16; }
  else if (P.atk && !o.st) { const a = P.atk; st = a.k; f = a.k === 'scratch' ? a.t / 2 : a.k === 'bite' ? a.t / 3.1 : 3 + a.t / 4.2; if (a.fin) f = clamp(a.t / 4.2, 0, 7.9); if (mega) st = 'megax'; }
  else if (st === 'jump') { f = clamp(4 + P.vy * .26, .2, 7.8); if (mega) st = 'mega'; }
  else if (st === 'power') { const t = P.pt; f = P.pw === 'Tucker' ? (t / 2.2) % 8 : P.pw === 'Roscoe' ? clamp((t % 24 - 9) / 1.9, 0, 7.9) : t < 14 ? t / 9 : 1.6 + (t / 5) % 4.6; if (P.pw === 'Tucker') { k *= 1.1; y -= 14; } }
  else if (mega) { f = Math.abs(P.vx) > .6 ? cyc(P, 'mega', 10) : (af / 60 * 5) % 8; st = Math.abs(P.vx) > .6 ? 'mega' : 'megai'; }
  else if (P.shrink > 0 && st === 'idle') { st = 'small'; k = .30; f = (af / 60 * 10) % 8; }
  else f = o.f ?? cyc(P, st, FPSM[st] || 10, big);
  if (lite && !A[atl].s[st]) st = { scratch: 'roar', bite: 'roar', hairball: 'roar', jump: 'run', climb: 'win', mega: 'walk', megax: 'roar', megai: 'idle' }[st] || 'idle';
  const sq = P.sq || 0, lean = (st === 'run' || st === 'walk') && !o.st ? clamp((P.tvx || 0) - P.vx, -3, 3) * .018 : 0;
  ctx.save(); if (st === 'climb') { spr(atl, st, f, P.x + (P.climb === 1 ? 6 : P.face * -4), P.y + 6, k, P.climb < 0); }
  else { ctx.translate(P.x, y); if (lean) ctx.rotate(lean); if (P.dash > 0 && !o.st) ctx.rotate(P.face * .22); spr(atl, st, f, 0, 0, k, fl, 1 + sq * .5, 1 - sq); } ctx.restore();
}
function tileImg(n, x, y, w = T, h = T) { const t = G.D.tiles[n]; if (t) ctx.drawImage(IMG[`l${G.lvl}_tiles`], t[0] + .3, t[1] + .3, t[2] - .6, t[3] - .6, x, y, w + .5, h + .5); }
const CAPS = ['#6cc84a', '#6f7890', '#e0484f', '#e0484f', '#eafcff', '#4fae3a', '#8ee02a', '#5fa8a8'];
function drawTiles() {
  const g = G.L.g, c0 = Math.max(0, Math.floor(G.cam.x / T) - 2), c1 = Math.min(G.L.W, c0 + 25), at = (r, c) => c < 0 || c >= G.L.W ? '#' : (g[r] || [])[c] || '.', sol = ch => ch === '#' || ch === 's' || ch === '/' || ch === '\\', edges = [];
  for (let r = 0; r < ROWS; r++) for (let c = c0; c < c1; c++) {
    const ch = g[r][c]; if (ch === '.' || ch === 's') { if (ch === 's') { } else continue; } const x = c * T, y = Y0 + r * T;
    switch (ch) {
      case 's': tileImg('ground_mid_center', x, y); break;
      case '#': { const up = at(r - 1, c), l = sol(at(r, c - 1)) || at(r, c - 1) === 'W', q = sol(at(r, c + 1)) || at(r, c + 1) === 'W', v = sol(up) || up === '/' || up === '\\' ? 'mid' : 'top'; tileImg(!l && !q ? 'column_' + v : `ground_${v}_${l && q ? 'center' : l ? 'right' : 'left'}`, x, y); break; }
      case '=': tileImg('oneway_' + (at(r, c - 1) !== '=' ? 'left' : at(r, c + 1) !== '=' ? 'right' : 'middle'), x, y); break;
      case '_': { const l = at(r, c - 1) === '_', q = at(r, c + 1) === '_'; tileImg(!l && !q ? 'platform_single' : 'platform_' + (!l ? 'left' : !q ? 'right' : 'middle'), x, y); break; }
      case '/': case '\\': { // a wedge of the level's own ground with a painted edge
        const a = ch === '/' ? y + T : y, b = ch === '/' ? y : y + T; ctx.save(); ctx.beginPath(); ctx.moveTo(x - .5, a); ctx.lineTo(x + T + .5, b); ctx.lineTo(x + T + .5, y + T + .5); ctx.lineTo(x - .5, y + T + .5); ctx.clip(); tileImg('ground_mid_center', x, y); ctx.restore(); edges.push([x, a, x + T, b]); break; }
      case 'B': tileImg('block_breakable', x, y); break; case '?': tileImg('block_mystery', x, y + Math.sin(G.t * .08) * 2); break; case 'x': tileImg('block_mystery_used', x, y); break; case 'S': tileImg('block_solid', x, y); break; case 'G': tileImg('block_goo', x, y); break;
      case 'H': tileImg('ladder_' + (at(r - 1, c) !== 'H' ? 'top' : at(r + 1, c) !== 'H' ? 'bottom' : 'mid'), x, y); break;
      case 'W': tileImg('scratchwall_' + (at(r - 1, c) !== 'W' ? 'top' : at(r + 1, c) !== 'W' ? 'bottom' : 'mid'), x, y); break;
    }
  }
  ctx.lineCap = 'round'; for (const [w, col, dy] of [[24, '#2a1638', 9], [16, CAPS[G.lvl], 9], [3, 'rgba(255,255,255,.6)', 4]]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); edges.forEach(e => { ctx.moveTo(e[0], e[1] + dy); ctx.lineTo(e[2], e[3] + dy); }); ctx.stroke(); }
}
function prop(o) {
  const a = { s: G.D.props, px: (o.haz ? 170 : 200) / 512 }, im = IMG[`l${G.lvl}_props`], x = o.x + (o.sh ? Math.sin(o.sh * 2) * 4 : 0);
  if (o.k === '_flag') { tileImg('checkpoint_flag', x - 32, o.y - 128, 64, 128); if (o.on) img('fx', 'item_sparkle', Math.floor(G.t / 6) % 8, x + 10, o.y - 90, 120); return; }
  if (o.k === '_pad') { const s = o.sq ? .6 : 1; tileImg('bounce_pad', x - 64, o.y - 64 * s, 128, 64 * s); return; }
  const f = a.s[o.k] && a.s[o.k][0]; if (!f) return; const z = o.haz ? (o.slip ? 150 : 120) : o.k === 'couch' ? 170 : 138, k = z / 512; ctx.save(); ctx.translate(x, o.y + 4); if (o.face === -1) ctx.scale(-1, 1); if (o.off) ctx.globalAlpha = .35; ctx.scale(k, k); ctx.drawImage(im, f[0], f[1], f[2], f[3], f[4] / a.px * 1 - 256, f[5] / a.px - 488, f[2] / a.px, f[3] / a.px); ctx.restore();
}
function shadow(x, y, w) { ctx.fillStyle = 'rgba(31,15,61,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 2, w, 7, 0, 0, TAU); ctx.fill(); }
function drawEnemy(e) {
  if (e.ai === 'hidden') { const j = Math.sin(G.t * .2) * 2; ctx.fillStyle = '#7a5438'; ctx.strokeStyle = '#2a1638'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, 46 + j, 13, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
  let st = e.st; const s = A[e.atl].s; if (!s[st]) st = st === 'run' ? 'walk' : 'idle'; if (!s[st]) st = 'walk'; const n = FPSM[st] || 10; let i = anim(e, st, n); if (e.boss && !e.hold && st === 'idle') i = (e.af / 9) % 8; if (e.ai === 'turn' && e.boss) i = Math.min(7.9, e.t / 9);
  if (st === 'power' && !e.boss && e.name !== 'mutatedhamsters') i = clamp(e.t / 6, 0, 7.9); if (st === 'jump' && e.hold == null) i = clamp(4 + e.vy * .25, .3, 7.7); if (st === 'inter') i = Math.min(7.9, e.t / 7);
  if (e.sqz || e.shk) { ctx.save(); ctx.translate(e.x + (e.shk ? Math.sin(G.t * 1.9) * 3 : 0), e.y); ctx.scale(1 + (e.sqz || 0) * .8, 1 - (e.sqz || 0)); ctx.translate(-e.x, -e.y); const q = e.sqz, z = e.shk; e.sqz = e.shk = 0; drawEnemy(e); e.sqz = q; e.shk = z; ctx.restore(); return; }
  const k = e.kk ? e.kk * (e.k / .295) * .355 : e.k, fl = e.face < 0; if (e.fly) shadow(e.x, groundY(e.x, e.y), 26);
  ctx.save(); if (e.hurt > 6 && Math.floor(e.hurt / 2) % 2 && !e.boss) ctx.globalAlpha = .55; if (e.boss && e.dz) { ctx.translate(e.x, e.y);  ctx.translate(-e.x, -e.y); } if (e.ai === 'turn' && !e.boss && e.t > 34) { st = A[e.atl].s.zidle ? 'zidle' : st; i = (e.t / 5) % 8; } if (e.hurt > 0 && !e.boss) { ctx.translate(e.x, e.y); const q = Math.sin(e.hurt / 12 * Math.PI) * .12; ctx.scale(1 + q, 1 - q); ctx.translate(-e.x, -e.y); } e.boss ? drawBoss(e) : spr(e.atl, st, i, e.x, e.y + 2, k, fl); ctx.restore(); if (finishable(e)) { const y = e.y - e.h - 40 + Math.sin(G.t * .15) * 5; for (let q = 0; q < 3; q++) { const a = G.t * .08 + q * TAU / 3; star(e.x + Math.cos(a) * 34, e.y - e.h - 6 + Math.sin(a) * 9, 9); } if (Math.abs(e.x - G.p.x) < 260) { ctx.font = '26px "Luckiest Guy", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a1638'; const l = 'BITE!'; ctx.strokeText(l, e.x, y); ctx.fillStyle = '#c8ff3a'; ctx.fillText(l, e.x, y); } }
  if (e.boss && e.dz) for (let q = 0; q < 3; q++) { const a = G.t * .07 + q * TAU / 3; img('fx', 'coin_spin', 0, 0, 0, 0); star(e.x + Math.cos(a) * 90, e.y - e.h - 26 + Math.sin(a) * 18, 16); }
  if (e.ice > 0) Fx.ice(ctx, e.x, e.y, Math.max(e.w * 1.5, e.h * .95), e.h * 1.06, ((e.boss ? 130 : 260) - e.ice) / 13, e.ice, G.ta ?? G.t);
  if (!e.boss && e.hp > 0 && e.hp < e.max) { const w = 54; ctx.fillStyle = '#2a1638'; rrect(e.x - w / 2 - 3, e.y - e.h - 27, w + 6, 12, 6); ctx.fill(); ctx.fillStyle = '#8ee02a'; rrect(e.x - w / 2, e.y - e.h - 24, w * (1 - e.hp / e.max), 6, 3); ctx.fill(); }
}
/** the boss is drawn on its own sheet first, so the light of the place can fall on it */
function drawBoss(e) {
  const gx = clamp((G.p.x - e.x) * e.face / 300, -.4, .6), t = G.ta ?? G.t; if (!Lit.on) return Boss.draw(ctx, e, t, gx); const m = ctx.getTransform(), k = Math.hypot(m.a, m.b), W = Math.ceil(760 * k), H = Math.ceil(620 * k), x = Lit.buf('b', W, H), c = Lit.b; x.setTransform(k, 0, 0, k, W / 2 - e.x * k, H - 90 * k - e.y * k); Boss.draw(x, e, t, gx); x.setTransform(1, 0, 0, 1, 0, 0); Lit.paint(x, c, W, H, k, 7, Lit.dir * .8); ctx.drawImage(c, 0, 0, W, H, e.x - 380, e.y - 530, 760, 620);
}
function goldfish(o) { const y = o.y + Math.sin(G.t * .06) * 6; ctx.save(); if (o.got) ctx.globalAlpha = .4; glow(o.x, y, 60, '#ffd23f', .7); ctx.translate(o.x, y); ctx.scale(Math.cos(G.t * .04) * .9 || .01, .9); ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#2a1638'; ctx.fillStyle = '#ffc93a'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.bezierCurveTo(14, -20, -10, -18, -18, -2); ctx.lineTo(-34, -15); ctx.lineTo(-29, 0); ctx.lineTo(-34, 15); ctx.lineTo(-18, 3); ctx.bezierCurveTo(-10, 18, 14, 20, 26, 0); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.ellipse(4, -7, 11, 4, -.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1638'; ctx.beginPath(); ctx.arc(14, -2, 3.4, 0, TAU); ctx.fill(); ctx.restore(); }
/** claw marks that follow a scratch */
function slashes(P) {
  const a = P.atk; if (!a || a.k !== 'scratch' || a.t < 5 || a.t > 14) return; const t = (a.t - 5) / 9, b = Math.min(1.5, scaleP()), n = P.chain === 2 ? 4 : 3, up = P.chain === 1; ctx.save(); ctx.translate(P.x + P.face * (44 + 26 * t) * b, P.y - 46 * b); ctx.scale(P.face * b * (P.chain === 2 ? 1.35 : 1), (up ? -1 : 1) * b * (P.chain === 2 ? 1.35 : 1)); ctx.rotate(-.5 + t * .5); ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, t * 1.1 + .1));
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 17, l = 40 - Math.abs(i - 1) * 5; for (const [w, c] of [[9, '#2a1638'], [5, KITS[G.cur].c], [2, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(o - 14, -l); ctx.quadraticCurveTo(o + 22 + w, 0, o - 10, l); ctx.quadraticCurveTo(o + 14 - w * .6, 0, o - 14, -l); ctx.fill(); } } ctx.restore();
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#2a1638'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill(); }
const groundY = (x, y) => { for (let q = y; q < 640; q += 32) { const ch = cell(x, q); if (SOLID.has(ch) || ONE.has(ch)) return Y0 + Math.floor((q - Y0) / T) * T; } return 9999; };
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, Math.max(0, w), h, r) : ctx.rect(x, y, w, h); }
function render() {
  if (!G) return; const n = G.lvl, c = G.cam, P = G.p, sky = IMG[`l${n}_sky`], mid = IMG[`l${n}_mid`], fg = IMG[`l${n}_fg`]; ctx.save(); ctx.scale(cv.width / VW, cv.height / VH);
  const sh = G.shake, ox = sh ? R(-sh, sh) : 0, oy = sh ? R(-sh, sh) * .6 : 0;
  const W3 = typeof World !== 'undefined' && World && World.on; if (W3) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); World.size(cv.width, cv.height); World.render(c.x, c.y, G.ta ?? G.t, { g: G.L.g, movers: G.movers.filter(m => !m.toy), devs: G.devs, sx: -ox, sy: oy, lights: glowLights() }); } else {
  if (sky) { const w = 1700, h = w * 1152 / 2048, p = c.x / Math.max(1, G.L.w - VW); ctx.drawImage(sky, -p * (w - VW), -176 - c.y * .12, w, h); }
  if (mid) { const w = 1520, h = 855, x = -(c.x * .45) % w; for (let q = x; q < VW; q += w) ctx.drawImage(mid, q, -168 - c.y * .45, w, h); }
  ctx.fillStyle = 'rgba(48,30,92,.28)'; ctx.fillRect(0, 0, VW, VH);
  }
  ctx.translate(-(W3 ? c.x : Math.round(c.x * 2) / 2) + ox, -c.y + oy);
  const vis = (o, m = 160) => o.x > c.x - m && o.x < c.x + VW + m;
  G.props.forEach(o => { if (vis(o)) prop(o); }); if (!W3) { drawTiles(); if (n === 0 && !G.rush) tileImg('direction_sign', 60, 448, 64, 128); }
  if (!W3) G.movers.forEach(m => { if (!m.toy && vis(m)) tileImg('moving_platform', m.x - 64, m.y - 15, 128, 64); });
  const now = G.ta ?? G.t; Toys.drawBack(now); G.pools.forEach(p => Fx.pool(ctx, p, now));
  const cf = Math.floor(G.t / 5); G.coinsOnMap.forEach(o => { if (!vis(o)) return; if (o.fish !== undefined) return goldfish(o); img('fx', 'coin_spin', (cf + (o.x >> 6)) % 8, o.x, o.y, 58); });
  const bz = G.boss; if (bz && bz.hp > 0 && bz.warn) { ctx.save(); ctx.globalAlpha = .28 + .22 * Math.sin(G.t * .5); ctx.fillStyle = '#ff3b30'; const x = bz.face > 0 ? bz.x : G.lock[0]; ctx.fillRect(x, bz.y - 26, bz.face > 0 ? G.lock[1] - bz.x : bz.x - G.lock[0], 30); ctx.restore(); } if (bz && bz.land && bz.ai === 'leap') { ctx.save(); ctx.globalAlpha = .45; ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.ellipse(bz.land, bz.gy0 || 576, 120, 16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  G.items.forEach(i => { if (!vis(i)) return; if (i.got) img('items', i.k, Math.min(7, Math.floor(i.got)), i.x, i.y - i.got * 5, 150); else { ctx.save(); if (i.life < 180 && Math.floor(i.life / 8) % 2) ctx.globalAlpha = .4; glow(i.x, i.y, 48, '#ffe14d', .5); img('items', 'i_' + i.k, 0, i.x, i.y + Math.sin(i.t) * 5, 80); ctx.restore(); } });
  for (const L of [G.ents, G.horde]) for (const e of L) if (vis(e) && !e.fly && e.ai !== 'hidden' && !e.dead && e.ground !== 0) { const w = e.boss ? e.w * .62 : e.pp || /^p/.test(e.atl) ? 42 : 40; ctx.save(); ctx.globalAlpha = W3 ? .34 : .28; ctx.fillStyle = W3 ? Lit.sh : '#1f0f3d'; ctx.beginPath(); ctx.ellipse(e.x - Lit.dir * w * .22, e.y + 3, w, e.boss ? 15 : 8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  G.horde.forEach(h => { if (!vis(h)) return; let i = h.hold != null ? Math.min(7.99, h.hold) : cyc(h, h.st, FPSM[h.st] || 9), st = h.st; if (h.z) st = st.replace(/^z/, ''); if (!A[h.atl].s[st]) st = h.z ? (st === 'idle' ? 'idle' : 'walk') : h.fly ? 'zfly' : 'zwalk'; if (!A[h.atl].s[st]) st = 'walk'; ctx.save(); if (h.life < 120 && Math.floor(h.life / 8) % 2) ctx.globalAlpha = .5; if (G.sic > 0) glow(h.x, h.y - 40, 60, '#ff5a4a', .5); spr(h.atl, st, i, h.x, h.y + 2, h.k, h.face < 0); ctx.restore(); });
  More.drawBack(); G.ents.forEach(e => { if (vis(e, 260)) { if (e.sink > 0) { ctx.save(); ctx.beginPath(); ctx.rect(e.x - 500, e.y - 700, 1000, 703); ctx.clip(); ctx.translate(0, e.sink * 330); drawEnemy(e); ctx.restore(); } else if (e.tilt) { ctx.save(); const pv = e.boss ? 122 : e.h / 2, kb = e.boss ? .84 : 1; ctx.translate(e.x, e.y - (e.boss ? 112 : pv)); ctx.rotate(e.tilt); ctx.scale(kb, kb); ctx.translate(-e.x, -e.y + (e.boss ? 138 : pv)); drawEnemy(e); ctx.restore(); } else drawEnemy(e); if (e.aff) More.drawGear(e); } });
  G.fx.forEach(f => { if (f.ghost) { ctx.save(); ctx.globalAlpha = f.life / f.max * .4; drawKitten(f, f.k, { st: f.st === 'power' ? 'run' : f.st, af: f.af, s: f.s, f: f.f ?? (f.af / 60 * 15) % 8 }); ctx.restore(); } });
  // player
  if (P.pw) Fx.behind(ctx, P, now, KITS[G.cur], scaleP()); if (!(P.beam && P.pw === 'Winky' && P.pt > 12)) P.beam = null;
  if (P.zoom > 0) { glow(P.x, P.y - 40, 70, '#59d8ff', .5); if (Math.abs(P.vx) > 2) for (let i = 0; i < 4; i++) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; const yy = P.y - 18 - i * 20, xx = P.x - P.face * (50 + (G.t * 9 + i * 37) % 60); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - P.face * 40, yy); ctx.stroke(); } }
  glow(P.x, P.y - 46, 86, '#fff3d6', W3 ? .20 : .38); { const gy = P.ground ? P.y : groundY(P.x, P.y - 10), d = clamp(1 - (gy - P.y) / 420, .25, 1), b = scaleP(); if (gy < 2000) { ctx.fillStyle = W3 ? Lit.sh : '#1f0f3d'; ctx.globalAlpha = .42 * d; ctx.beginPath(); ctx.ellipse(P.x - Lit.dir * 9, gy + 4, 58 * b * d, 10 * d, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .8 * d; ctx.strokeStyle = KITS[G.cur].c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, gy + 3, 46 * b * d, 8 * d, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
  ctx.save(); if (P.inv > 0 && !P.pw && Math.floor(P.inv / 4) % 2 && !P.koT) ctx.globalAlpha = .45; drawKitten(P, G.cur); ctx.restore(); slashes(P);
  if (P.beam) Fx.beam(ctx, P, now); if (P.pw) Fx.front(ctx, P, now, KITS[G.cur], scaleP());
  G.shots.forEach(s => { if (!vis(s)) return; if (Fx.PROJ[s.k]) { ctx.save(); ctx.translate(s.x, s.y); Fx.proj(ctx, s, now); ctx.restore(); return; } ctx.save(); if (s.k === 'puff') ctx.globalAlpha = Math.min(.9, s.life / 40); img('proj', s.k, 0, s.x, s.y, s.size, s.face ? Math.atan2(s.vy, s.vx) : s.rot, s.k === 'wave' ? s.flip : s.k === 'claw' && s.vx < 0); ctx.restore(); });
  G.fx.forEach(f => {
    if (f.gear) return More.drawFx(f); if (f.bit) { ctx.globalAlpha = Math.min(1, f.life / 16); ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (.4 + .6 * f.life / f.max), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (f.ring) { Fx.inkRing(ctx, f.x, f.y, f.r, 22 * f.life / f.max, f.c, f.x); ctx.globalAlpha = 1; }
    else if (f.n === 'port') Fx.portal(ctx, f.x, f.y, now, f.f / 8);
    else if (f.n === 'boom') Fx.blast(ctx, f.x, f.y, f.s * .5, f.f / 8, undefined, (f.x | 0) % 7);
    else if (f.n === 'freeze') return;
    else if (f.n === 'zap') Fx.bolt(ctx, f.x, f.y, f.x1, f.y1, 9 * (1 - f.f / 8), now, '#fff36b', (f.x1 | 0) % 9);
    else if (!f.ghost) img('fx', f.n, Math.floor(Math.max(f.f, f.from || 0)), f.x, f.y, f.s);
  });
  Toys.drawFront(now); Wild.draw(now); More.drawFront(); bossWhere(now); G.texts.forEach(t => { if (t.alert) { img('proj', 'alert', 0, t.x, t.y - Math.sin(Math.min(1, t.t / 12) * Math.PI) * 14, 54); return; } if (!t.s) return; ctx.globalAlpha = 1 - Math.max(0, (t.t - 30) / 20); const pz = t.z * (t.t < 7 ? 1 + .5 * (1 - t.t / 7) : 1); ctx.font = `${pz}px "Luckiest Guy", sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a1638'; ctx.strokeText(t.s, t.x, t.y - t.t); ctx.fillStyle = t.c; ctx.fillText(t.s, t.x, t.y - t.t); ctx.globalAlpha = 1; });
  ctx.restore(); ctx.save(); ctx.scale(cv.width / VW, cv.height / VH);
  // drifting fumes + foreground frame
  for (let i = 0; i < 5; i++) { const w = 420, x = ((i * 367 - c.x * 1.1 + drawT * .35) % 1900 + 1900) % 1900 - 320; glow(x, 690 + Math.sin(drawT * .01 + i) * 18, w * .5, '#a8f032', .16); }
  if (fg && !W3) { if (n === 6) { ctx.globalAlpha = .9; ctx.drawImage(fg, -60, -40, VW + 120, VH + 110); ctx.globalAlpha = 1; } else { const w = 1500, h = w * 9 / 16, x = -(c.x * 1.18) % w; for (let q = x; q < VW; q += w) { ctx.drawImage(fg, 0, 0, fg.width, fg.height * .3, q, -34 - c.y * .3, w, h * .3); ctx.drawImage(fg, 0, fg.height * .72, fg.width, fg.height * .28, q, 640 - c.y * .9, w, h * .28); } } }
  Fx.screen(ctx, G, KITS[G.cur], VW, VH); Wild.screen(); ctx.restore();
}
/** on a narrow screen the boss can be out of sight: a face and an arrow at the edge say where */
function bossWhere(t) { const b = G.boss; if (!b || !(b.hp > 0) || !G.bossOn || G.intro > 0) return; const x = b.x - G.cam.x, d = x < -30 ? -1 : x > VW + 30 ? 1 : 0; if (!d) return; ctx.save(); ctx.translate(G.cam.x + (d > 0 ? VW - 52 : 52), G.cam.y + 330); const q = 1 + .06 * Math.sin(t * .2); ctx.scale(q, q); ctx.fillStyle = '#ff5a4a'; ctx.strokeStyle = '#1f1430'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(d * 30, -20); ctx.lineTo(d * 48, 0); ctx.lineTo(d * 30, 20); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.stroke(); ctx.fillStyle = '#6a2a5c'; ctx.fill(); ctx.clip(); bossFace(ctx, b.name, t, 0, 0, 64, b.phase > 1); ctx.restore(); }
/** powers and blasts throw coloured light onto the scenery */
function glowLights() {
  const L = [], P = G.p, c = (h, k) => { const n = parseInt(h.slice(1), 16); return { r: (n >> 16) / 255 * k, g: (n >> 8 & 255) / 255 * k, b: (n & 255) / 255 * k }; }; if (P.pw) L.push([P.x / 64, -P.y / 64 + 1, 1.6, c(KITS[G.cur].c, 1.1), 8, 1]);
  for (const f of G.fx) if (f.n === 'boom' && L.length < 3) L.push([f.x / 64, -f.y / 64, 1.4, c('#ffb04a', 1.6 * (1 - f.f / 8)), 7]); if (P.beam) L.push([P.beam.x1 / 64 || P.x / 64, -P.y / 64 + 1, 1.5, c('#ff4a3a', 1.3), 9]); return L;
}
function glow(x, y, r, col, a) { const n = parseInt(col.slice(1), 16), k = `${n >> 16},${n >> 8 & 255},${n & 255}`, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${k},${a})`); g.addColorStop(1, `rgba(${k},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }


/** remember where everything was before a step ... */
const kin = () => [G.p, G.cam, ...Wild.kin(), ...G.ents, ...G.horde, ...G.shots, ...G.movers, ...G.toys.filter(o => o.k === 'ball'), ...G.fx.filter(f => f.bit)];
function stepSmooth() { for (const o of kin()) { o.x0 = o.x; o.y0 = o.y; } step(); }
/** ... and draw it part-way to where it is now, so motion matches the screen instead of the clock */
function renderAt(a) {
  if (!G) return; const L = kin(), S = []; for (const o of L) { if (o.x0 === undefined || Math.abs(o.x - o.x0) > 70 || Math.abs(o.y - o.y0) > 70) continue; S.push(o, o.x, o.y); o.x = o.x0 + (o.x - o.x0) * a; o.y = o.y0 + (o.y - o.y0) * a; }
  G.ta = G.t - 1 + a; try { render(); } finally { for (let i = 0; i < S.length; i += 3) { S[i].x = S[i + 1]; S[i].y = S[i + 2]; } }
}
