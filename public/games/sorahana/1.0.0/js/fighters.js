// The cast: heads, painted faces, hair, outfits and weapons, all original.
'use strict';
const skullC = [0, .12, -.08], skullR = [.83, .87, .88];
const Hw = curve([[-1, .0], [-.975, .13], [-.88, .25], [-.7, .42], [-.5, .575], [-.3, .69], [-.05, .77], [.2, .80], [.5, .74], [.75, .57], [.9, .38], [.97, .2], [1, 0]]);
const Hf = curve([[-1, .47], [-.97, .57], [-.87, .635], [-.74, .625], [-.62, .655], [-.5, .655], [-.3, .665], [-.1, .69], [.1, .745], [.3, .77], [.5, .71], [.75, .5], [.9, .28], [1, -.05]]);
const Hb = curve([[-1, .46], [-.93, .28], [-.8, .02], [-.6, -.3], [-.3, -.68], [0, -.86], [.3, -.90], [.6, -.76], [.85, -.45], [1, -.05]]);

/* ---------- face painting ---------- */
function paintFace(g, F, ex) {
  const S = 512, X = x => S + S * x, Y = y => S - S * y; g.clearRect(0, 0, 1024, 1024); g.lineCap = 'round'; g.lineJoin = 'round';
  const E = { idle: { o: 1, m: 'line', b: 0 }, blink: { o: .04, m: 'line', b: 0 }, shout: { o: 1.05, m: 'shout', b: 1 }, grit: { o: .82, m: 'grit', b: 1 }, hurt: { o: .1, m: 'ow', b: -.7, w: 1 }, smile: { o: 1, m: 'smile', b: -.35 }, joy: { o: .02, m: 'open', b: -.5, up: 1 }, smirk: { o: .8, m: 'smirk', b: .5 }, glow: { o: 1.05, m: 'grit', b: 1.1, glow: 1 } }[ex] || { o: 1, m: 'line', b: 0 };
  const sk = F.skinShade;
  // shadow the fringe throws on the forehead
  g.fillStyle = sk; g.beginPath(); g.moveTo(X(-.95), Y(.9)); g.lineTo(X(-.95), Y(-.05)); const z = F.fringe || [[-.8, -.1], [-.66, .1], [-.5, .0], [-.34, .13], [-.18, .04], [0, .15], [.16, .05], [.36, .14], [.52, .02], [.68, .1], [.82, -.1]];
  for (const [x, y] of z) g.lineTo(X(x), Y(y + .035)); g.lineTo(X(.95), Y(-.05)); g.lineTo(X(.95), Y(.9)); g.fill();
  // blush: soft plate with two hatch lines
  for (const s of [-1, 1]) { const r = g.createRadialGradient(X(s * .43), Y(-.45), 4, X(s * .43), Y(-.45), 78); r.addColorStop(0, F.blush); r.addColorStop(1, F.blush.replace(/[\d.]+\)$/, '0)')); g.fillStyle = r; g.fillRect(X(s * .43) - 80, Y(-.45) - 60, 160, 120); }
  // nose
  g.fillStyle = sk; g.beginPath(); g.moveTo(X(.012), Y(-.47)); g.lineTo(X(-.045), Y(-.52)); g.lineTo(X(.02), Y(-.535)); g.fill();
  if (F.old) { g.strokeStyle = F.line; g.lineWidth = 4.5; g.globalAlpha = .75; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .13), Y(-.5)); g.quadraticCurveTo(X(s * .25), Y(-.58), X(s * .25), Y(-.7)); g.stroke(); g.beginPath(); g.moveTo(X(s * .24), Y(-.385)); g.quadraticCurveTo(X(s * .36), Y(-.43), X(s * .48), Y(-.375)); g.stroke(); for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(X(s * .6), Y(-.14 - k * .045)); g.lineTo(X(s * (.665 + (k === 1 ? .02 : 0))), Y(-.10 - k * .07)); g.stroke(); } } g.globalAlpha = 1; }
  // eyes
  const ey = F.eyeY ?? -.17, ex0 = F.eyeX ?? .345, W = (F.eyeW || .185) * S, H0 = (F.eyeH || .15) * S, H = H0 * E.o, tilt = (F.tilt || .1) * W;
  for (const s of [-1, 1]) {
    if (F.patch && s === F.patch) continue;
    g.save(); g.translate(X(s * ex0), Y(ey)); g.scale(s, 1);
    if (E.w || E.up) { // squeezed shut
      g.strokeStyle = F.lash; g.lineWidth = 13; g.beginPath();
      if (E.up) { g.moveTo(-W * .85, H0 * .2); g.quadraticCurveTo(0, -H0 * .75, W * .9, H0 * .15); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(W * .9, H0 * .15); g.lineTo(W * 1.12, -H0 * .02); g.stroke(); }
      else { g.moveTo(W * .75, -H0 * .5); g.lineTo(-W * .5, H0 * .02); g.lineTo(W * .7, H0 * .42); g.stroke(); }
    } else {
      const lid = () => { g.moveTo(-W, H * .28 + H0 * .06); g.bezierCurveTo(-W * .72, -H * .75, W * .15, -H * 1.22, W * .72, -H * .62 - tilt * .5); g.quadraticCurveTo(W * .95, -H * .35 - tilt * .6, W, -tilt * .5 - H * .05); };
      g.save(); g.beginPath(); lid(); g.bezierCurveTo(W * .9, H * .7, W * .3, H * 1.02, -W * .1, H * .98); g.bezierCurveTo(-W * .55, H * .92, -W * .85, H * .62, -W, H * .28 + H0 * .06); g.closePath(); g.fillStyle = '#fffefc'; g.fill(); g.clip();
      g.fillStyle = 'rgba(150,130,190,.38)'; g.fillRect(-W * 1.2, -H0 * 1.4, W * 2.4, H0 * 1.4 - H0 * .28);
      const ir = W * (F.iris || .62), iy = H0 * (F.irisH || .98), cx = -W * .04, cy = H0 * .04, gr = g.createLinearGradient(0, cy - iy, 0, cy + iy); F.eye.forEach((c, i) => gr.addColorStop(i / (F.eye.length - 1), c));
      g.beginPath(); g.ellipse(cx, cy, ir, iy, 0, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = 9; g.strokeStyle = F.eyeRing; g.stroke();
      g.save(); g.clip(); g.globalAlpha = .55; g.strokeStyle = F.eye[F.eye.length - 1]; g.lineWidth = 5; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(cx + k * ir * .1, cy + iy * .3); g.lineTo(cx + k * ir * .24, cy + iy * .92); g.stroke(); } g.globalAlpha = 1;
      if (F.pupil === 'moon') { g.fillStyle = F.eyeRing; g.beginPath(); g.arc(cx, cy - iy * .05, ir * .46, 0, 7); g.fill(); g.fillStyle = F.eye[2]; g.beginPath(); g.arc(cx + ir * .2, cy - iy * .16, ir * .36, 0, 7); g.fill(); }
      else if (F.pupil === 'bolt') { g.fillStyle = F.eyeRing; g.beginPath(); g.moveTo(cx + ir * .2, cy - iy * .6); g.lineTo(cx - ir * .35, cy + iy * .08); g.lineTo(cx - ir * .02, cy + iy * .06); g.lineTo(cx - ir * .2, cy + iy * .6); g.lineTo(cx + ir * .38, cy - iy * .12); g.lineTo(cx + ir * .05, cy - iy * .1); g.fill(); }
      else { g.fillStyle = F.eyeRing; g.beginPath(); g.ellipse(cx, cy - iy * .04, ir * .36, iy * (F.slit ? .62 : .42), 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(30,8,50,.42)'; g.beginPath(); g.ellipse(cx, cy - iy * .92, ir * 1.3, iy * .62, 0, 0, 7); g.fill(); g.restore();
      if (E.glow) { g.globalCompositeOperation = 'screen'; g.fillStyle = F.glow; g.fillRect(-W * 1.2, -H0 * 1.4, W * 2.4, H0 * 3); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - s * ir * .36, cy - iy * .42, ir * .3, iy * .25, -.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * ir * .42, cy + iy * .45, ir * .14, iy * .11, 0, 0, 7); g.fill(); g.restore();
      // lash line: a filled tapering shape
      const th = (F.lashT || .034) * S; g.fillStyle = F.lash; g.beginPath(); g.moveTo(-W * 1.04, H * .34 + H0 * .06); g.bezierCurveTo(-W * .78, -H * .82 - th * .4, W * .15, -H * 1.24 - th * 1.05, W * .78, -H * .68 - tilt * .5 - th * .95);
      const wg = F.wing ?? .3; g.quadraticCurveTo(W * 1.05, -H * .5 - tilt * .7, W * (1.08 + wg), -H * .42 - tilt - th * .7); g.lineTo(W * (1.02 + wg * .3), -H * .16 - tilt * .5); if (F.wing2) { g.lineTo(W * (1.1 + wg * .6), -H * .02 - tilt * .3); g.lineTo(W * 1.0, H * .12 - tilt * .3); }
      g.lineTo(W * .98, -tilt * .5 + H * .02); g.quadraticCurveTo(W * .92, -H * .36 - tilt * .5, W * .7, -H * .56 - tilt * .5); g.bezierCurveTo(W * .15, -H * 1.12, -W * .7, -H * .66, -W * .97, H * .34 + H0 * .06); g.fill();
      if (F.liner) { g.fillStyle = F.liner; g.beginPath(); g.moveTo(W * .45, H * .98); g.quadraticCurveTo(W * 1.05, H * .75, W * (1.2 + wg), -H * .3 - tilt); g.lineTo(W * 1.02, H * .02); g.quadraticCurveTo(W * .9, H * .7, W * .45, H * .98); g.fill(); }
      g.strokeStyle = F.lash; g.lineWidth = 5; g.beginPath(); g.moveTo(W * .86, H * .5); g.quadraticCurveTo(W * .4, H * 1.06, -W * .15, H * 1.04); g.stroke();
      g.strokeStyle = F.line; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-W * .62, -H * .92 - th); g.quadraticCurveTo(W * .1, -H * 1.42 - th, W * .85, -H * .9 - tilt * .6 - th); g.stroke();
    }
    // brow
    const by = (F.browY ?? .235) * S + (E.b < 0 ? 12 : -E.b * 10), bt = (F.browT || .028) * S, sl = (F.browTilt || 0) * W + E.b * W * .22; g.fillStyle = F.brow; g.beginPath(); g.moveTo(-W * .98, -by + sl * .9 + bt * .3); g.quadraticCurveTo(-W * .1, -by - bt * 1.6 - sl * .2, W * 1.12, -by - sl * .5 + bt * .1); g.quadraticCurveTo(-W * .05, -by - bt * .1 - sl * .2, -W * .94, -by + sl * .9 + bt * 1.25); g.closePath(); g.fill(); g.restore();
  }
  // mouth
  const my = F.mouthY ?? -.7, mw = F.mouthW || .13, L = F.line; g.strokeStyle = L; g.fillStyle = '#8e1f3f'; g.lineWidth = 8;
  const open = (w, h, u) => { g.beginPath(); g.moveTo(X(-w), Y(my + u)); g.quadraticCurveTo(X(0), Y(my + u + .02), X(w), Y(my + u)); g.quadraticCurveTo(X(w * .8), Y(my - h), X(0), Y(my - h)); g.quadraticCurveTo(X(-w * .8), Y(my - h), X(-w), Y(my + u)); g.closePath(); g.fillStyle = '#8e1f3f'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(X(-w), Y(my + u + .03), S * w * 2, S * .055); g.fillStyle = '#ff7d8f'; g.beginPath(); g.ellipse(X(0), Y(my - h), S * w * .6, S * h * .4, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 7; g.stroke(); };
  if (E.m === 'line') { g.beginPath(); g.moveTo(X(-mw * .8), Y(my)); g.quadraticCurveTo(X(0), Y(my - (F.mouthC ?? .02)), X(mw * .8), Y(my + .005)); g.stroke(); }
  if (E.m === 'smile') { g.beginPath(); g.moveTo(X(-mw), Y(my + .025)); g.quadraticCurveTo(X(0), Y(my - .06), X(mw), Y(my + .025)); g.stroke(); }
  if (E.m === 'smirk') { g.beginPath(); g.moveTo(X(-mw * .7), Y(my - .015)); g.quadraticCurveTo(X(mw * .5), Y(my - .035), X(mw * 1.15), Y(my + .05)); g.stroke(); }
  if (E.m === 'shout') open(mw * 1.25, .14, .06); if (E.m === 'open') open(mw * 1.15, .09, .04); if (E.m === 'ow') open(mw * .8, .06, .03);
  if (E.m === 'grit') { const w = mw * 1.15; g.beginPath(); g.moveTo(X(-w), Y(my + .035)); g.lineTo(X(w), Y(my + .035)); g.lineTo(X(w * .85), Y(my - .05)); g.lineTo(X(-w * .85), Y(my - .05)); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 7; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(X(-w * .9), Y(my - .005)); g.lineTo(X(w * .9), Y(my - .005)); g.stroke(); }
  if (F.extra) F.extra(g, X, Y, S);
}

const FACES_ = {}; // painted faces, shared between copies of a fighter
/* ---------- builder ---------- */
class Fighter3D {
  constructor(id) {
    const D = CAST[id], B = decodeBody(id); this.id = id; this.D = D; this.B = B; this.rig = new Rig(B); this.sh = sharedUniforms(); this.outer = new THREE.Group(); this.inner = new THREE.Group(); this.outer.add(this.inner); this.parts = []; this.rigid = []; this.HH = D.headH;
    const hb = B.bp('head'); this.C = [0, hb[1] + D.headH * (D.headUp ?? .93), hb[2] + D.headH * .02]; this.headW = [[this.rig.id.head, 1]];
    this.buildHead(); D.build(this, B); this.finish();
  }
  part(geo, o = {}) { this.parts.push({ geo, o }); return geo; }
  H(x, y, z) { const h = this.HH; return [this.C[0] + x * h, this.C[1] + y * h, this.C[2] + z * h]; }
  scalp(az, el, r = 1) { const a = az * D2R, e = el * D2R; return this.H(skullC[0] + Math.sin(a) * Math.cos(e) * skullR[0] * r, skullC[1] + Math.sin(e) * skullR[1] * r, skullC[2] + Math.cos(a) * Math.cos(e) * skullR[2] * r); }
  outD() { const c = this.H(...skullC); return p => [p.x - c[0], (p.y - c[1]) * .8, p.z - c[2]]; }
  buildHead() {
    const D = this.D, F = D.face, h = this.HH, g = new Geo(), sk = hex(D.skin), jw = F.jaw || 1, ch = F.chinW || 1, bk = this.headW;
    g.grid(44, 48, (u, v) => {
      const t = -Math.cos(u * Math.PI), a = v * Math.PI * 2, low = smooth(-.05, -.7, t); let w = Hw(t) * lerp(1, jw, smooth(0, -.4, t)) * lerp(1, ch, smooth(-.6, -.95, t)), f = Hf(t), b = Hb(t); const m = b + (f - b) * lerp(.45, .35, low), s = Math.sin(a), c = Math.cos(a);
      let x = w * Math.sign(s) * Math.pow(Math.abs(s), .92), z = c > 0 ? m + (f - m) * Math.pow(c, .78) : m + (m - b) * -Math.pow(-c, .95); const nose = Math.exp(-((x / .062) ** 2)) * (t > -.5 ? smooth(-.12, -.5, t) : smooth(-.6, -.5, t)); if (c > 0) z += nose * (F.nose || .085);
      const front = z > .02; return { p: this.H(x, t, z), c: sk, w: bk, uv: front ? [x * .5 + .5, t * .5 + .5] : [0, 0], ow: t < -.3 && c > .3 ? .8 : 1 };
    });
    // calmer normals: the face shades as one clean form
    for (let i = 0; i < g.o.length; i++) { const x = (g.p[i * 3] - this.C[0]) / h, y = (g.p[i * 3 + 1] - this.C[1]) / h, z = (g.p[i * 3 + 2] - this.C[2]) / h, n = V(x * 1.05, (y + .12) * .55, z + .15).normalize(), k = z > 0 ? .86 : .3; const q = V(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]).lerp(n, k).normalize(); g.n[i * 3] = q.x; g.n[i * 3 + 1] = q.y; g.n[i * 3 + 2] = q.z; }
    this.faceT = FACES_[this.id] ||= {}; const FF = { ...F, skinShade: F.skinShade || shadeHex(D.skin), glow: D.color }; this.mkFace = e => this.faceT[e] ||= canvasTex(1024, 1024, c => paintFace(c, FF, e)); this.mkFace('idle');
    this.headPart = this.part(g, { shade: 'skin', map: this.faceT.idle, face: 1, th: .43 });
    // ears and neck
    const e = new Geo(); for (const s of [-1, 1]) e.add(new THREE.SphereGeometry(1, 12, 10), M4(this.H(s * .79, -.17, -.08), [0, s * 25, s * -12], [h * .07, h * .2, h * .13]), sk, bk);
    const nb = this.rig.id.neck, np = this.B.bp('neck'), nr = D.neckR || .055; e.grid(6, 20, (u, v) => { const a = v * Math.PI * 2, y = lerp(np[1] - .05, this.C[1] - h * .55, u), r = nr * (1 + .35 * (1 - u) ** 3); return { p: [Math.sin(a) * r, y, lerp(np[2], this.C[2] - h * .12, u) + Math.cos(a) * r], c: sk, w: [[nb, 1 - u * .6], [this.rig.id.head, u * .6 + .001]] }; }); this.part(e, { shade: 'skin' });
  }
  // hair pieces
  cap(col, r = 1.03, front = 34, side = -8, back = -42, col2) { const g = new Geo(); g.grid(36, 14, (u, v) => { const az = u * 360 - 180, a = Math.abs(az), lo = a < 90 ? lerp(front, side, smooth(40, 90, a)) : lerp(side, back, smooth(90, 140, a)); return { p: this.scalp(az, lerp(90, lo, v), r - (v > .93 ? .03 : 0)), c: col2 ? mixc(col, col2, v) : col, w: this.headW }; }); this.sphN(g); return g; }
  sphN(g, k = .75, from = 0) { const c = this.H(...skullC); for (let i = from; i < g.o.length; i++) { const n = V(g.p[i * 3] - c[0], g.p[i * 3 + 1] - c[1], g.p[i * 3 + 2] - c[2]).normalize(), q = V(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]).lerp(n, k).normalize(); g.n[i * 3] = q.x; g.n[i * 3 + 1] = q.y; g.n[i * 3 + 2] = q.z; } return g; }
  // strand over the skull from (az,el) to (az,el), r = lift; extra = free points after it
  strand(g, a0, e0, a1, e1, w, o = {}) {
    const pts = [], h = this.HH; for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push(this.scalp(lerp(a0, a1, Math.pow(t, o.bend || 1)), lerp(e0, e1, t), lerp(o.r0 || 1.02, o.r1 || 1.1, t) + (o.lift || .05) * Math.sin(t * Math.PI))); } if (o.extra) for (const e of o.extra) pts.push(this.H(...e));
    const f = g.o.length; lock(g, pts, taper(w * h, o.k || .45, o.p || .75), taper(w * h * (o.th || .38), .4), this.outD(), o.col, this.headW, { n: o.n || 10, twist: o.twist || 0 }); this.sphN(g, o.sn ?? .5, f); return g;
  }
  // hanging hair/ribbon on a spring chain; pts in metres
  hang(g, parent, pts, w, th, col, o = {}) {
    const ids = this.rig.chain(parent, pts, o), n = ids.length, W = t => { const x = clamp(t * n - .35, 0, n - 1), i = Math.floor(x), f = x - i; return i >= n - 1 ? [[ids[n - 1], 1]] : [[ids[i], 1 - f], [ids[i + 1], f + .0001]]; };
    const c = this.H(...skullC); lock(g, pts, typeof w === 'function' ? w : taper(w, o.k || .4, o.p || .7), typeof th === 'function' ? th : taper(th, .4), o.out ? () => o.out : p => [p.x - c[0], .05, p.z - c[2] - .02], col, W, { n: o.n || n * 4, flat: o.flat, ow: o.ow }); return ids;
  }
  // horizontal outline of the torso at height y: r(angle), angle 0 = front
  girdle(y, dy = .025, legs = true) { const n = 48, r = new Float32Array(n), B = this.B, cz = this.gz ?? 0; for (let i = 0; i < B.n; i++) { if (Math.abs(B.pos[i * 3 + 1] - y) > dy || B.reg[i] === 1 || (!legs && B.reg[i] === 2)) continue; const x = B.pos[i * 3], z = B.pos[i * 3 + 2] - cz, a = Math.atan2(x, z), d = Math.hypot(x, z), k = Math.round((a / 6.28318 + 1) * n) % n; for (const e of [-1, 0, 1]) { const q = (k + e + n) % n; r[q] = Math.max(r[q], d); } } let m = Math.max(...r); for (let k = 0; k < n; k++) if (!r[k]) r[k] = m * .9; const s = r.map((_, k) => (r[(k + n - 2) % n] + 2 * r[(k + n - 1) % n] + 3 * r[k] + 2 * r[(k + 1) % n] + r[(k + 2) % n]) / 9); return a => { const x = ((a / 6.28318 % 1) + 1) % 1 * n, i = Math.floor(x) % n; return lerp(s[i], s[(i + 1) % n], x - Math.floor(x)); }; }
  // skirt or coat tails on spring chains: angles in degrees, from height y0 down len(angle)
  skirt(o) {
    const g = new Geo(), rr = this.girdle(o.y), cz = this.gz ?? 0, n = o.chains, segs = o.segs, full = !o.arc, a0 = full ? 0 : o.arc[0], a1 = full ? 360 : o.arc[1], ids = [];
    const pt = (deg, t) => { const a = deg * D2R, L = typeof o.len === 'function' ? o.len(deg) : o.len, r = rr(a) + (o.off || .02) + o.flare * Math.pow(t, o.fp || .8) + (o.pleat ? Math.sin(a * o.pleat) * (o.pd || .012) * (.25 + t) : 0); return [Math.sin(a) * r, o.y - L * t, cz + Math.cos(a) * r]; };
    for (let k = 0; k < n; k++) { const d = full ? k / n * 360 : lerp(a0, a1, k / (n - 1)), p = []; for (let s = 0; s <= segs; s++) p.push(pt(d, s / segs)); ids.push(this.rig.chain('hips', p, { stiff: o.stiff ?? .10, grav: o.grav ?? .006, drag: o.drag ?? .82, col: o.col ?? 1.15, wave: o.wave ?? .0008 })); }
    const hips = this.rig.id.hips;
    g.grid(o.nu || 72, o.nv || 14, (u, v) => {
      const d = lerp(a0, a1, u), c = full ? u * n : u * (n - 1), i = full ? Math.floor(c) % n : Math.min(Math.floor(c), n - 2), f = c - Math.floor(c) * (full ? 1 : 0) - (full ? 0 : i), j = (i + 1) % n, x = clamp(v * segs - .5, 0, segs - 1), q = Math.floor(x), e = x - q, w = [];
      const top = smooth(.12, 0, v); if (top > 0) w.push([hips, top + .001]); for (const [k, m] of [[i, 1 - f], [j, f]]) { w.push([ids[k][q], m * (1 - e) * (1 - top)]); if (q + 1 < segs) w.push([ids[k][q + 1], m * e * (1 - top)]); }
      w.sort((x, y) => y[1] - x[1]); return { p: pt(d, v), c: typeof o.color === 'function' ? o.color(u, v, d) : o.color, w, uv: [u * (o.ru || 1), 1 - v] };
    }); return this.part(g, o.mat || {});
  }
  // band around the torso
  band(y0, y1, off, col, mat = {}, bone) { const r0 = this.girdle(y0, .03, false), r1 = this.girdle(y1, .03, false), cz = this.gz ?? 0, g = new Geo(), h = this.rig.id, b0 = bone ? h[bone] : null; g.grid(6, 48, (u, v) => { const a = v * Math.PI * 2, y = lerp(y0, y1, u), r = lerp(r0(a), r1(a), u) + off * (.55 + .45 * Math.sin(u * Math.PI) ** .4), t = clamp((y - this.B.bp('hips')[1] + .05) / (this.B.bp('spine')[1] - this.B.bp('hips')[1])); return { p: [Math.sin(a) * r, y, cz + Math.cos(a) * r], c: typeof col === 'function' ? col(a, u) : col, w: b0 != null ? [[b0, 1]] : [[h.hips, 1 - t * .8], [h.spine, t * .8 + .001]], uv: [v, u] }; }); return this.part(g, mat); }
  finish() {
    const skel = this.rig.skeleton(), sh = this.sh, merged = new Geo();
    this.rig.bones.forEach(b => this.inner.add(b));
    const bs = new THREE.Sphere(V(0, 1, 0), 6);
    for (const { geo, o } of this.parts) { const g = geo.out(), m = new THREE.SkinnedMesh(g, toon(sh, o)); m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; g.boundingSphere = bs; this.inner.add(m); if (o.face) this.faceMesh = m; if (!o.noInk) merged.join(geo); }
    const mg = merged.out(); mg.boundingSphere = bs; this.ink = new THREE.SkinnedMesh(mg, inkMat(sh)); this.shadow = new THREE.SkinnedMesh(mg, shadowMat(sh)); for (const m of [this.ink, this.shadow]) { m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; this.inner.add(m); } this.shadow.renderOrder = 2;
    this.weapon = new THREE.Group(); this.D.weapon(this, this.weapon); this.inner.add(this.weapon); this.parts = null; this.expr = 'idle'; this.pt = 0; this._m = new THREE.Matrix4(); this._i = new THREE.Matrix4(); this.cur = null;
  }
  // rigid toon mesh with ink, for weapons and props
  solid(parent, geo, o = {}) { const g = geo instanceof Geo ? geo.out() : geo, m = new THREE.Mesh(g, toon(this.sh, o)); const k = new THREE.Mesh(g, inkMat(this.sh, o.ink ?? 1)), s = new THREE.Mesh(g, shadowMat(this.sh)); s.renderOrder = 2; const G = new THREE.Group(); G.add(m); if (o.ink !== 0) G.add(k); if (!o.noShadow) G.add(s); [m, k, s].forEach(x => x.frustumCulled = false); parent.add(G); return G; }
  face(e) { if (e !== this.expr) { this.expr = e; this.faceMesh.material.uniforms.map.value = this.mkFace(e); } }
  // pose p, facing +1 or -1, world x and y
  update(p, x, y, face, time, yaw = 62, wind = 1) {
    this.outer.position.set(x + (p.root[2] || 0) * face, y + (p.root[1] || 0), p.root[0] || 0); this.outer.scale.set(face * (this.sx || 1), this.sy || 1, this.sx || 1); this.inner.rotation.set(0, yaw * D2R, 0); this.outer.updateMatrixWorld(true);
    this.rig.pose(p); this._m.copy(this.inner.matrixWorld); this._i.copy(this._m).invert(); this.rig.springs(this._m, this._i, time, wind); this.rig.apply();
    const h = this.rig.P[this.rig.id.hand_r], q = this.rig.Q[this.rig.id.hand_r], w = this.rig.wdir, f = V(...(this.D.grip || [0, 0, 0])); const palm = this.rig.rest[this.rig.id.middle_1_r].clone().sub(this.rig.rest[this.rig.id.hand_r]).multiplyScalar(.85).applyQuaternion(q);
    this.weapon.position.copy(h).add(palm); const side = Math.abs(w.y) > .9 ? V(0, 0, 1) : V(0, 1, 0); this.weapon.quaternion.copy(basisQ(w.clone(), side)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), p.wr[0] * D2R)); if (this.D.anim) this.D.anim(this, time);
  }
  tip(k = 1) { this.weapon.updateMatrixWorld(true); return this.weapon.localToWorld(V(0, this.D.reach * k, 0)); }
  boneW(n) { return this.rig.P[this.rig.id[n]].clone().applyMatrix4(this.inner.matrixWorld); }
  uni(k, v) { const u = this.sh[k]; if (v instanceof Array) u.value.set(...v); else u.value = v; }
}
const shadeHex = h => { const c = hex(h); const s = SHADE.skin; return `rgb(${c.map((v, i) => Math.round(v * s[i] * 255 * 1.0)).join()})`; };
const cyl = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n, 1), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), tor = (R, r, a = 8, b = 28, arc) => new THREE.TorusGeometry(R, r, a, b, arc);

/* ---------- print patterns ---------- */
const PAT = {
  waves: (bg, a, b, n = 8) => canvasTex(512, 512, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); const s = w / n; for (let y = -1; y < n * 2 + 1; y++) for (let x = -1; x <= n; x++) { const X = x * s + (y % 2 ? s / 2 : 0) + s / 2, Y = y * s / 2 + s / 2; for (const [r, c] of [[.5, a], [.41, bg], [.32, b], [.22, bg], [.12, a]]) { g.fillStyle = c; g.beginPath(); g.arc(X, Y, s * r, 0, 7); g.fill(); } } }, true),
  flames: (bg, a, b) => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (const [c, o, s] of [[a, 0, 1], [b, 40, .62]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); const n = 8; for (let k = 0; k < n; k++) { const x = k * w / n, W = w / n, H = h * (.5 + .2 * (k % 2)) * s; g.lineTo(x + W * .06, h - H * .25); g.bezierCurveTo(x - W * .1, h - H * .6, x + W * .5, h - H * .6, x + W * .32, h - H); g.bezierCurveTo(x + W * .9, h - H * .75, x + W * .95, h - H * .4, x + W * .8, h - H * .3); g.quadraticCurveTo(x + W * .95, h - H * .2, x + W, h - H * .28); } g.lineTo(w, h); g.fill(); } }, true),
  blossoms: (bg, a, b, n = 16) => canvasTex(512, 512, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < n; k++) { const x = (k % 4 + .5 + (Math.floor(k / 4) % 2) * .5) * w / 4, y = (Math.floor(k / 4) + .5) * w / 4, r = 30 + R() * 16, q = R() * 6; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0]]) { for (let e = 0; e < 5; e++) { const t = q + e * 1.2566; g.save(); g.translate(x + ox, y + oy); g.rotate(t); g.fillStyle = k % 3 ? a : b; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .6, -r * .4, -r * .5, -r * 1.05, -r * .12, -r); g.lineTo(0, -r * .84); g.lineTo(r * .12, -r); g.bezierCurveTo(r * .5, -r * 1.05, r * .6, -r * .4, 0, 0); g.fill(); g.restore(); } g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(x + ox, y + oy, r * .2, 0, 7); g.fill(); } } }, true),
  stripes: (cs, n, ang) => canvasTex(512, 512, (g, w) => { const k = n * cs.length; for (let i = 0; i < k; i++) { g.fillStyle = cs[i % cs.length]; ang ? g.fillRect(i * w / k, 0, w / k + 1, w) : g.fillRect(0, i * w / k, w, w / k + 1); } }, true),
  plaid: (bg, a, b) => canvasTex(512, 512, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); for (let k = 0; k < 4; k++) { g.globalAlpha = .55; g.fillStyle = a; g.fillRect(k * 128 + 20, 0, 44, w); g.fillRect(0, k * 128 + 20, w, 44); g.globalAlpha = 1; g.fillStyle = b; g.fillRect(k * 128 + 90, 0, 8, w); g.fillRect(0, k * 128 + 90, w, 8); } }, true),
  bolts: (bg, a, b) => canvasTex(512, 512, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); for (let k = 0; k < 8; k++) { const x = (k % 4) * 128 + (k > 3 ? 64 : 0), y = Math.floor(k / 4) * 256; for (const ox of [0, w]) { g.fillStyle = k % 2 ? a : b; g.beginPath(); const P = [[70, 20], [20, 130], [58, 120], [34, 225], [104, 90], [66, 98], [98, 20]]; P.forEach(([p, q], i) => i ? g.lineTo(x + p - ox, y + q) : g.moveTo(x + p - ox, y + q)); g.fill(); } } }, true),
  ink: () => canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#fbfaff'; g.fillRect(0, 0, w, w); let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; const blob = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 6.283, q = r * (.75 + .35 * Math.sin(a * 3 + x) * Math.sin(a * 5 + y)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }; for (let k = 0; k < 26; k++) { const x = R() * w, y = w - R() * R() * w * .72, r = 14 + R() * 70 * (y / w); blob(x, y, r, R() > .45 ? '#11b8c4' : '#152046'); } g.fillStyle = '#152046'; g.beginPath(); g.moveTo(0, w); for (let k = 0; k <= 24; k++) g.lineTo(k / 24 * w, w * (.90 - .1 * Math.abs(Math.sin(k * 1.7)))); g.lineTo(w, w); g.fill(); g.fillStyle = '#11b8c4'; for (let k = 0; k < 40; k++) blob(R() * w, w * (.75 + R() * .16), 5 + R() * 12, R() > .5 ? '#11b8c4' : '#152046'); }, true),
  scales: (bg, a, b) => canvasTex(512, 512, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); g.lineWidth = 7; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * 64, Y = y * 64; g.strokeStyle = (x + y) % 2 ? a : b; g.beginPath(); g.moveTo(X + 32, Y + 6); g.lineTo(X + 58, Y + 32); g.lineTo(X + 32, Y + 58); g.lineTo(X + 6, Y + 32); g.closePath(); g.stroke(); } }, true),
};
