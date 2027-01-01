const MUSLEN80 = {"map": 36.92308, "menu": 60.0, "cozy": 45.71429, "sneak": 38.4, "panic": 34.28571, "eerie": 50.52633, "power": 41.14286, "menace": 41.73914, "finale": 45.71429, "boss": 38.4, "play0": 65.08474, "play1": 61.93549, "play2": 71.11111, "play3": 58.18181};
const MUSLEN = {"menu": 51.42857, "cozy": 45.71429, "map": 36.92308, "sneak": 38.4, "panic": 33.48837, "eerie": 50.52633, "power": 38.91891, "menace": 43.63637, "finale": 38.4, "boss": 35.12195, "play0": 61.93549, "play1": 60.0, "play2": 65.08474, "play3": 55.65218};
// Sound effects are synthesised here. The score is original music, rendered once and looped without a seam (m/*.js).
window.MUS = window.MUS || {};
const Snd = {
  ctx: null, sfxOn: true, musOn: true, timer: 0, step: 0, mode: 'menu',
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.out = this.ctx.createDynamicsCompressor(); this.out.connect(this.ctx.destination);
    this.fx = this.ctx.createGain(); this.fx.gain.value = .5; this.fx.connect(this.out);
    this.mus = this.ctx.createGain(); this.mus.gain.value = .50; this.mus.connect(this.out);
    const n = this.ctx.sampleRate * .6, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
    const c = this.ctx, L = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const e = ir.getChannelData(q); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * .45; e[i] = y * Math.pow(1 - i / L, 3.2); } } const cv = c.createConvolver(), w = c.createGain(); cv.buffer = ir; w.gain.value = .34; this.fx.connect(cv).connect(w).connect(this.out);
    if (this.name) this.track(this.name);
  },
  tone(f0, f1, dur, type = 'square', vol = .3, at = 0, dest) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(dest || this.fx); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, f0, f1, vol = .3, at = 0, q = 1, dest) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(dest || this.fx); s.start(t); s.stop(t + dur);
  },
  meow(p = 1, long = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, d = .42 * long, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; const b = 430 * p; o.frequency.setValueAtTime(b * .8, t); o.frequency.linearRampToValueAtTime(b * 1.45, t + d * .3); o.frequency.linearRampToValueAtTime(b * .7, t + d);
    f.type = 'bandpass'; f.Q.value = 3.5; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + d * .35); f.frequency.linearRampToValueAtTime(600, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(f).connect(g).connect(this.fx); o.start(t); o.stop(t + d + .02);
  },
  play(n, a) {
    if (!this.sfxOn || !this.ctx || this.tale) return; // the story is music only
    const T = this.tone.bind(this), N = this.noise.bind(this);
    switch (n) {
      case 'jump': T(260, 620, .16, 'square', .14); break;
      case 'land': N(.08, 300, 120, .18); break;
      case 'scratch': N(.12, 2500, 700, .34, 0, 2); break;
      case 'bite': N(.05, 900, 300, .4); T(190, 70, .12, 'square', .25, .03); break;
      case 'hit': T(210, 80, .1, 'square', .24); N(.07, 1500, 500, .22); break;
      case 'hairball': N(.2, 260, 900, .4, 0, 4); T(120, 240, .16, 'sawtooth', .16); break;
      case 'splat': N(.16, 700, 160, .4, 0, 2); break;
      case 'infect': T(110, 440, .34, 'triangle', .34); T(165, 660, .30, 'sine', .22, .05); [0, .07, .13, .18].forEach((q, i) => T(300 + i * 130, 620 + i * 170, .07, 'sine', .2, q)); N(.34, 300, 1800, .20, 0, 2.5); break;
      case 'coin': T(980, 980, .06, 'square', .11); T(1320, 1320, .16, 'square', .11, .06); break;
      case 'item': [523, 659, 784, 1046].forEach((f, i) => T(f, f, .12, 'square', .13, i * .06)); break;
      case 'hurt': T(420, 130, .28, 'sawtooth', .28); break;
      case 'ko': [440, 370, 311, 220].forEach((f, i) => T(f, f * .95, .2, 'triangle', .32, i * .15)); break;
      case 'tag': N(.18, 500, 2600, .2, 0, 2); T(500, 900, .12, 'triangle', .2, .04); break;
      case 'power': T(110, 880, .45, 'sawtooth', .22); T(220, 1760, .45, 'square', .08); break;
      case 'laser': T(1500, 260, .3, 'sawtooth', .17); T(90, 70, .3, 'square', .18); break;
      case 'boom': N(1.1, 900, 60, .8, 0, .6); N(.10, 3200, 700, .5, 0, .7); T(120, 28, .9, 'sine', .95); T(74, 24, .6, 'triangle', .5, .02); break;
      case 'freeze': [1568, 2093, 2637, 3136, 2349].forEach((f, i) => T(f, f * .995, .5, 'sine', .11, i * .045)); N(.35, 5200, 8200, .07, 0, 2); break;
      case 'port': T(300, 1500, .13, 'sine', .3); T(1500, 280, .13, 'sine', .3, .13); break;
      case 'spin': N(.3, 500, 1300, .22, 0, 3); break;
      case 'bounce': T(170, 780, .24, 'triangle', .4); break;
      case 'break': N(.2, 1100, 180, .42); T(160, 60, .14, 'square', .2); break;
      case 'step': N(.05, 260, 110, .20); break;
      case 'whoosh': N(.30, 350, 2400, .26, 0, 1.6); break;
      case 'glug': [0, .13, .26].forEach((q, i) => T(150 + i * 26, 330 + i * 34, .10, 'sine', .34, q)); break;
      case 'sip': for (let i = 0; i < 9; i++) N(.07, 900 + i * 90, 1700 + i * 130, .20, i * .085, 7); T(190, 420, .12, 'sine', .22, .92); break;
      case 'click': T(620, 760, .06, 'square', .12); break;
      case 'alert': T(880, 880, .08, 'square', .15); T(880, 880, .08, 'square', .15, .12); break;
      case 'shot': T(620, 300, .12, 'triangle', .22); break;
      case 'full': [660, 880, 1100].forEach((f, i) => T(f, f, .1, 'triangle', .22, i * .07)); break;
      case 'win': [[523, 0], [659, .1], [784, .2], [1046, .32], [784, .52], [1046, .64]].forEach(([f, a], i) => { const d = i > 3 ? .8 : .3; T(f, f, d, 'triangle', .24, a); T(f * 2, f * 2, d * .7, 'sine', .10, a); T(f / 2, f / 2, d, 'triangle', .16, a); }); break;
      case 'meow': this.meow(a || 1); break;
      case 'yowl': this.meow(a || 1.2, 3); N(1, 900, 1900, .2, .05, 4); break;
    }
  },
  /* ---- the score */
  style: '80', want: null, now: null, bufs: {}, loops: {},
  music(mode, key = 0) { this.mode = mode; this.track(mode === 'off' ? null : mode === 'play' ? 'play' + Math.min(3, Math.floor(key / 2)) : mode === 'win' ? 'finale' : mode); },
  /** crossfade to a track; loads it the first time */
  restyle(s) { if (s === this.style) return; this.style = s; const n = this.name; if (n) this.track(n); },
  async track(m) {
    this.name = m; const e8 = this.tale || this.style === '80', n = m && (e8 ? 'e_' + m : m); this.want = n; const c = this.ctx; if (!c) return; if (this.now && this.now.n === n) return; const old = this.now; this.now = null; if (old) { const t = c.currentTime; old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + (n ? 1.1 : .5)); old.s.stop(t + 1.3); }
    if (!n) return; const b = await this.load(n); if (!b || this.want !== n || this.now) return; const s = c.createBufferSource(), g = c.createGain(), L = (e8 ? MUSLEN80 : MUSLEN)[m]; s.buffer = b; s.loop = true; s.loopStart = .12 + (b.duration > L + .30 ? .025 : 0); s.loopEnd = s.loopStart + L; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + (old ? .9 : .25)); s.connect(g).connect(this.mus); s.start(0, s.loopStart); this.now = { n, s, g }; this.vol();
  },
  load(n) { return this.bufs[n] || (this.bufs[n] = new Promise(res => { const go = () => { try { const q = atob(MUS[n]), a = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) a[i] = q.charCodeAt(i); delete MUS[n]; this.ctx.decodeAudioData(a.buffer, res, () => res(null)); } catch (e) { res(null); } }; if (MUS[n]) return go(); const s = document.createElement('script'); s.src = n.startsWith('e_') ? 'm8/' + n.slice(2) + '.js' : 'm/' + n + '.js'; s.onload = go; s.onerror = () => res(null); document.head.append(s); const k = Object.keys(this.bufs); if (k.length > 6) for (const o of k.slice(0, k.length - 5)) if (o !== this.want) delete this.bufs[o]; })); },
  vol() { if (this.mus) this.mus.gain.setTargetAtTime(this.musOn ? .50 : 0, this.ctx.currentTime, .08); }
};
