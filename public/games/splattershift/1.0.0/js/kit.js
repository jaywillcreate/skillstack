// Splattershift model kit: small builder that merges toon parts into one geometry,
// plus the ink-and-paint materials (stepped light, hatching, grime patches, outlines).
import * as T from 'three';
const C = new T.Color(), V = new T.Vector3(), N3 = new T.Matrix3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- shared lettering atlas (signs, faces, stripes) ---------- */
export const atlas = { cv: null, x: 0, y: 0, rowH: 0, map: {}, tex: null, S: 2048 }; // drawn at twice this size on computers
export function initAtlas() {
  atlas.cv = document.createElement('canvas'); const z = DET.hi ? 2 : 1; atlas.cv.width = atlas.cv.height = atlas.S * z; atlas.g = atlas.cv.getContext('2d'); atlas.g.scale(z, z);
  atlas.tex = new T.CanvasTexture(atlas.cv); atlas.tex.colorSpace = T.SRGBColorSpace; atlas.tex.anisotropy = DET.ani;
}
export function cell(key, w, h, draw) {
  if (atlas.map[key]) return atlas.map[key];
  if (atlas.x + w + 4 > atlas.S) { atlas.x = 0; atlas.y += atlas.rowH + 4; atlas.rowH = 0; }
  if (atlas.y + h > atlas.S) { console.warn('atlas full', key); return [0, 0, .01, .01]; }
  const g = atlas.g; g.save(); g.translate(atlas.x, atlas.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
  const S = atlas.S, r = [(atlas.x + 1) / S, 1 - (atlas.y + h - 1) / S, (atlas.x + w - 1) / S, 1 - (atlas.y + 1) / S];
  atlas.x += w + 4; atlas.rowH = Math.max(atlas.rowH, h); atlas.tex.needsUpdate = true; return atlas.map[key] = r;
}
export function signCell(text, bg = '#e9dcb4', fg = '#1a1412', o = {}) {
  const w = o.w || 256, h = o.h || 96;
  return cell('s|' + text + bg + fg + w + h + (o.neon || ''), w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = o.neon ? fg : '#1a1412'; g.lineWidth = o.neon ? 5 : 8; g.strokeRect(5, 5, w - 10, h - 10);
    const lines = text.split('|'); let fs = h * .78 / lines.length;
    g.textAlign = 'center'; g.textBaseline = 'middle'; const f = z => g.font = `900 ${z}px SSX, Impact, sans-serif`; f(fs);
    const mw = Math.max(...lines.map(l => g.measureText(l).width)); if (mw > w - 30) f(fs *= (w - 30) / mw);
    if (o.neon) { g.shadowColor = fg; g.shadowBlur = 16; }
    lines.forEach((l, i) => { g.fillStyle = fg; g.fillText(l, w / 2, h * (i + .5) / lines.length * .9 + h * .06); });
    g.shadowBlur = 0; if (!o.neon) { g.fillStyle = 'rgba(70,35,15,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 12, 2 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); } }
  });
}

/* ---------- builder ---------- */
const box0 = {};
function roundBox(w, h, d, r) {
  const n = r > 0 ? 3 : 1, g = new T.BoxGeometry(w, h, d, n, n, n); if (!r) return g;
  const p = g.attributes.position, nn = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * .9, H[1] * .9, H[2] * .9);
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], inn = [], dir = [];
    for (let k = 0; k < 3; k++) { const s = Math.sign(a[k]), lim = H[k] - r; inn[k] = s * lim; dir[k] = Math.abs(a[k]) > H[k] * .9 ? s : 0; }
    const l = Math.hypot(...dir) || 1;
    for (let k = 0; k < 3; k++) { dir[k] /= l; a[k] = inn[k] + dir[k] * r; }
    p.setXYZ(i, ...a); nn.setXYZ(i, ...dir);
  }
  return g;
}
export class B {
  constructor(rig) { this.P = []; this.N = []; this.O = []; this.K = []; this.A = []; this.I = []; this.P1 = []; this.P2 = []; this.rig = rig; this.cur = [0, 0, 0, 0]; this.cur2 = [0, 0, 0, 0]; this.stack = [new T.Matrix4()]; this.def = {}; this.SP = []; this.SN = []; this.SU = []; this.SE = []; this.SI = []; this.S1 = []; this.S2 = []; }
  part(id, p = [0, 0, 0], k) { this.cur = [...p, id]; this.cur2 = k ? [...k, 1] : [0, 0, 0, 0]; return this; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); this.stack.push(this.stack.at(-1).clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  add(geo, col, o = {}) {
    const d = this.def, s = o.s == null ? 1 : o.s, loc = new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    this._put(geo, col, o, loc);
    if (o.m) { const q = new T.Matrix4().makeScale(-1, 1, 1).multiply(loc); const sv = [this.cur, this.cur2]; if (o.mid != null) { this.cur = [-this.cur[0], this.cur[1], this.cur[2], o.mid]; this.cur2 = [-this.cur2[0], this.cur2[1], this.cur2[2], this.cur2[3]]; } this._put(geo, col, o, q); [this.cur, this.cur2] = sv; }
    geo.dispose?.(); return this;
  }
  _put(geo, col, o, loc) {
    const d = this.def, m = M.multiplyMatrices(this.stack.at(-1), loc), flip = m.determinant() < 0; N3.getNormalMatrix(m);
    const p = geo.attributes.position, n = geo.attributes.normal, base = this.P.length / 3;
    C.set(col); const cr = C.r, cg = C.g, cb = C.b, g = o.g ?? d.g ?? 0, k = o.k ?? d.k ?? 0, e = o.e ?? 0, sh = o.sh ?? d.sh ?? 0, ow = o.ow ?? 1;
    const acc = new Map(), keys = [];
    for (let i = 0; i < p.count; i++) { const ky = Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500); keys.push(ky); let a = acc.get(ky); if (!a) acc.set(ky, a = [0, 0, 0, []]); const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); if (!a[3].some(q => q[0] * nx + q[1] * ny + q[2] * nz > .98)) { a[3].push([nx, ny, nz]); a[0] += nx; a[1] += ny; a[2] += nz; } }
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(m); this.P.push(V.x, V.y, V.z);
      V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); this.N.push(V.x, V.y, V.z);
      const a = acc.get(keys[i]); V.set(a[0], a[1], a[2]).applyMatrix3(N3).normalize().multiplyScalar(ow); this.O.push(V.x, V.y, V.z);
      let sd = 1; if (o.grad) { const t = clamp((p.getY(i) - o.grad[0]) / (o.grad[1] - o.grad[0]), 0, 1); sd = lerp(o.grad[2], 1, t); }
      this.K.push(cr * sd, cg * sd, cb * sd); this.A.push(g, k, e, sh);
      if (this.rig) { this.P1.push(...this.cur); this.P2.push(...this.cur2); }
    }
    const ix = geo.index; const cnt = ix ? ix.count : p.count;
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; flip ? this.I.push(base + a, base + c, base + b) : this.I.push(base + a, base + b, base + c); }
  }
  box(w, h, d, col, o = {}) {
    const g = roundBox(w, h, d, o.rd ?? Math.min(w, h, d) * .18);
    if (o.t) { const p = g.attributes.position, [tx, tz, sz = 0] = o.t; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + .5; p.setX(i, p.getX(i) * lerp(1, tx, t)); p.setZ(i, p.getZ(i) * lerp(1, tz, t) + sz * t); } g.computeVertexNormals(); }
    return this.add(g, col, o);
  }
  cyl(r1, r2, h, col, o = {}) { return this.add(new T.CylinderGeometry(r1, r2, h, o.n || 10, 1, !!o.open), col, o); }
  cone(r, h, col, o = {}) { return this.add(new T.ConeGeometry(r, h, o.n || 7), col, o); }
  ball(r, col, o = {}) { const g = new T.SphereGeometry(1, o.n || 10, o.n2 || Math.max(5, (o.n || 10) * .7 | 0), 0, TAU, o.t0 || 0, o.t1 || Math.PI); const a = Array.isArray(r) ? r : [r, r, r]; g.scale(...a); return this.add(g, col, o); }
  tor(R, r, col, o = {}) { return this.add(new T.TorusGeometry(R, r, o.n2 || 6, o.n || 14, o.arc || TAU), col, o); }
  tube(pts, r, col, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed, 'catmullrom', o.ten ?? .5), g = new T.TubeGeometry(c, o.seg || pts.length * 3, r, o.n || 7, !!o.closed);
    if (o.tap != null) { const p = g.attributes.position, sg = o.seg || pts.length * 3, rn = (o.n || 7) + 1; for (let i = 0; i <= sg; i++) { const q = c.getPointAt(i / sg), s = lerp(1, o.tap, i / sg); for (let j = 0; j < rn; j++) { const k = i * rn + j; V.fromBufferAttribute(p, k).sub(q).multiplyScalar(s).add(q); p.setXYZ(k, V.x, V.y, V.z); } } }
    this.add(g, col, o); if (!o.closed && !o.nocap) { const s = o; this.ball(r * .98, col, { ...o, p: pts[0], r: undefined, n: 6, n2: 4 }); if ((o.tap ?? 1) > .2) this.ball(r * .98 * (o.tap ?? 1), col, { ...o, p: pts.at(-1), r: undefined, n: 6, n2: 4 }); } return this;
  }
  bar(a, b, r, col, o = {}) { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()); const e = new T.Euler().setFromQuaternion(q); const mid = A.addScaledVector(D, L / 2); return this.cyl(o.r2 ?? r, r, L, col, { n: 6, ...o, p: [mid.x, mid.y, mid.z], r: [e.x, e.y, e.z] }); }
  lathe(pts, col, o = {}) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), o.n || 12), col, o); }
  // flat outline extruded along z (centred)
  ext(pts, d, col, o = {}) { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bv, bevelSize: o.bv || 0, bevelThickness: o.bv || 0, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -d / 2); return this.add(g, col, o); }
  spike(p, dir, h, r, col = '#8d8a86', o = {}) { const D = new T.Vector3(...dir).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D), e = new T.Euler().setFromQuaternion(q); return this.cone(r, h, col, { n: 5, sh: .6, ...o, p: [p[0] + D.x * h / 2, p[1] + D.y * h / 2, p[2] + D.z * h / 2], r: [e.x, e.y, e.z] }); }
  // smooth hull through stations [z, yBottom, yTop, halfWidth, crown]
  hull(st, col, o = {}) {
    const prof = o.prof || [[0, 0], [.8, 0], [.97, .14], [1, .42], [.98, .7], [.88, .92], [.6, 1], [0, 1.0]], n = prof.length, ring = [];
    for (const [z, y0, y1, w, cr = .03] of st) { const r = []; for (let i = 0; i < n; i++) { const [x, y] = prof[i]; r.push([x * w, lerp(y0, y1, y) + (i == n - 1 ? cr : i == n - 2 ? cr * .6 : 0), z]); } for (let i = n - 2; i > 0; i--) r.push([-r[i][0], r[i][1], z]); ring.push(r); }
    const R = ring[0].length, pos = [], idx = []; for (const r of ring) for (const q of r) pos.push(...q);
    for (let s = 0; s < ring.length - 1; s++) for (let i = 0; i < R; i++) { const a = s * R + i, b = s * R + (i + 1) % R, c = a + R, d = b + R; idx.push(a, b, c, b, d, c); }
    const cap = (s, f) => { const b = pos.length / 3; let cy = 0; for (const q of ring[s]) { pos.push(...q); cy += q[1]; } pos.push(0, cy / R, ring[s][0][2]); for (let i = 0; i < R; i++) f ? idx.push(b + R, b + (i + 1) % R, b + i) : idx.push(b + R, b + i, b + (i + 1) % R); };
    const up = st.at(-1)[0] > st[0][0]; cap(0, up); cap(ring.length - 1, !up);
    if (!up) for (let i = 0; i < (ring.length - 1) * R * 6; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.add(g, col, o);
  }
  // slab from a quad a,b,c,d (counter-clockwise seen from outside)
  plate(q, th, col, o = {}) {
    const v = q.map(p => new T.Vector3(...p)), n = new T.Vector3().crossVectors(v[1].clone().sub(v[0]), v.at(-1).clone().sub(v[0])).normalize(), N = v.length, pos = [], idx = [];
    const top = v.map(p => p.clone().addScaledVector(n, th)), tri = (a, b, c) => { const k = pos.length / 3; pos.push(...a, ...b, ...c); idx.push(k, k + 1, k + 2); };
    for (let i = 1; i < N - 1; i++) { tri(top[0], top[i], top[i + 1]); tri(v[0], v[i + 1], v[i]); }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(v[i], v[j], top[j]); tri(v[i], top[j], top[i]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.add(g, col, o);
  }
  // lettered panel; uv from atlas cell; faces +z before rotation
  sign(uv, w, h, o = {}) {
    const loc = new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(1, 1, 1)); const m = M.multiplyMatrices(this.stack.at(-1), loc); N3.getNormalMatrix(m);
    const put = (fl) => { const b = this.SP.length / 3; for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { V.set(x * w * (fl ? -1 : 1), y * h, fl ? -.02 : 0).applyMatrix4(m); this.SP.push(V.x, V.y, V.z); V.set(0, 0, fl ? -1 : 1).applyMatrix3(N3).normalize(); this.SN.push(V.x, V.y, V.z); this.SU.push(lerp(uv[0], uv[2], x + .5), lerp(uv[1], uv[3], y + .5)); this.SE.push(o.e || 0); if (this.rig) { this.S1.push(...this.cur); this.S2.push(...this.cur2); } } this.SI.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    put(0); if (o.both) put(1); return this;
  }
  // soft contact shade: a coarse occupancy grid is asked what stands in front of each point
  shade() {
    const P = this.P, I = this.I, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
    const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), h = Math.max(.07, big / 46), n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 3), G = new Uint8Array(n[0] * n[1] * n[2]), id = (x, y, z) => ((x - lo[0]) / h + 1 | 0) + n[0] * (((y - lo[1]) / h + 1 | 0) + n[1] * ((z - lo[2]) / h + 1 | 0));
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, L = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2])), m = Math.min(24, Math.ceil(L / h)); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m || 0, v = j / m || 0, w = 1 - u - v; G[id(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v)] = 1; } }
    const dirs = [[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]];
    for (let i = 0; i < P.length; i += 3) { const nx = this.N[i], ny = this.N[i + 1], nz = this.N[i + 2]; let tx = Math.abs(ny) < .9 ? nz : 0, ty = Math.abs(ny) < .9 ? 0 : -nz, tz = Math.abs(ny) < .9 ? -nx : ny; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let o = 0, w = 0;
      for (const [u, v] of dirs) for (let s = 1.7; s < 4.5; s += 1.2) { const x = P[i] + (nx + tx * u + bx * v) * s * h, y = P[i + 1] + (ny + ty * u + by * v) * s * h, z = P[i + 2] + (nz + tz * u + bz * v) * s * h, q = 1 / s; w += q; if (x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2] && G[id(x, y, z)]) o += q; else if (y < lo[1] - h) o += q * .6; }
      const e = this.A[i / 3 * 4 + 2], f = Math.max(e, 1 - .62 * Math.min(1, o / w * 1.5)); this.K[i] *= f; this.K[i + 1] *= f; this.K[i + 2] *= f * .5 + f * f * .5; }
  }
  done() {
    if (!this.rig && this.P.length) this.shade();
    const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    f('position', this.P, 3); f('normal', this.N, 3); f('aO', this.O, 3); f('color', this.K, 3); f('aM', this.A, 4); if (this.rig) { f('aP1', this.P1, 4); f('aP2', this.P2, 4); } g.setIndex(this.I); g.computeBoundingSphere();
    let sg = null; if (this.SP.length) { sg = new T.BufferGeometry(); const h = (n, a, s) => sg.setAttribute(n, new T.Float32BufferAttribute(a, s)); h('position', this.SP, 3); h('normal', this.SN, 3); h('uv', this.SU, 2); h('aE', this.SE, 1); if (this.rig) { h('aP1', this.S1, 4); h('aP2', this.S2, 4); } sg.setIndex(this.SI); sg.computeBoundingSphere(); }
    return { geo: g, sign: sg };
  }
}

/* ---------- materials ---------- */
const grad = (() => { const n = 64, a = new Uint8Array(n * 4), st = (x, e, w) => { const t = Math.min(1, Math.max(0, (x - e + w) / (2 * w))); return t * t * (3 - 2 * t); }; for (let i = 0; i < n; i++) { const x = i / (n - 1), v = .2 + .3 * st(x, .46, .05) + .26 * st(x, .64, .09) + .24 * st(x, .86, .13); a.set([v * 255, v * 255, v * 255, 255], i * 4); } const t = new T.DataTexture(a, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
export const DET = { hi: 1, phone: 0, ani: 8 }; // how much detail the shaders may spend
export const U = { uCar: { value: new T.Vector3() }, uSkA: { value: new T.Color('#7fa8c8') }, uSkH: { value: new T.Color('#d8e0d8') }, uGrd: { value: new T.Color('#4a4438') }, uT: { value: 0 }, uSun: { value: new T.Vector3(.4, .8, .3) }, uRim: { value: new T.Color('#ffffff') }, uInk: { value: new T.Color('#130e0d') }, uInkW: { value: 1 }, uHi: { value: 1 } };
export const NOISE = `
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
`;
const RIG_V = `
attribute vec4 aP1,aP2,iA;varying float vFl,vCl,vDs;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void rig(inout vec3 p,inout vec3 n,inout vec3 o){
 float id=floor(aP1.w+.0001),w1=id>.5?clamp(fract(aP1.w+.0001)/.98,0.,1.):0.,t=iA.x,md=mod(iA.y,100.),am=iA.z;vFl=iA.w;vCl=floor(iA.y*.01+.001);float a=0.,k=0.,z=0.,y=0.,lean=0.,by=0.,bz=0.;
 bool arm=id>1.5&&id<3.5,leg=id>3.5&&id<5.5,head=id>.5&&id<1.5;float sd=(id<2.5||abs(id-4.)<.5)?1.:-1.;float ph=t+(sd>0.?0.:3.1416);
 if(md<.5){if(arm){a=-.12+sin(t*.4+sd)*.07;k=-.3;z=sd*.06;}if(head){y=sin(t*.23)*.28;z=sin(t*.31)*.05;}by=sin(t*.4)*.008;}
 else if(md<1.5){if(leg){a=-sin(ph)*.5*am;k=max(0.,cos(ph))*.8*am;}if(arm){a=-1.25+sin(t+sd)*.16;k=-.2+sin(t*.7+sd)*.15;}if(head){z=sin(t*.5)*.2;a=-.1;}lean=.14;by=abs(sin(t))*.05;bz=sin(t)*.07;}
 else if(md<2.5){if(leg){a=-.15-sin(ph)*.95;k=max(0.,cos(ph))*1.4;}if(arm){a=-.2+sin(ph)*1.;k=-1.2;}if(head){a=-.2;}lean=.28;by=abs(sin(t))*.1;}
 else if(md<3.5){if(arm){a=sin(ph)*.45;y=sin(ph)*.3;}if(head){y=sin(t*.5)*.2;}}
 else if(md<4.5){float s=sin(t);if(leg){a=-.5*max(0.,-s);k=1.*max(0.,-s);}if(arm){a=-1.9-.6*s;k=-.3;z=sd*.3;}by=0.;}
 else if(md<5.5){if(arm){a=-1.2+sin(t*.9+sd)*.07+am*sd*.25;k=-.35;}if(leg){a=-1.45;k=1.25;}if(head){y=-am*.5;z=sin(t*.7)*.06;}bz=-am*.16+sin(t*.6)*.02;by=abs(sin(t*1.3))*.02;}
 else if(md<6.5){if(arm||leg){float q=t+(arm?0.:2.2)+(sd>0.?0.:.7);a=-sin(q)*.85;k=max(0.,cos(q))*.9*(arm?1.:-1.);}if(head){a=sin(t)*.12;}if(id>5.5)z=sin(t*2.)*.5;by=abs(sin(t))*.12;}
 else if(md<7.5){p.x+=sin(p.z*3.+t)*.12*smoothstep(.6,0.,p.y);if(id<1.5)p.y*=1.+sin(t)*.05;}
 else if(md<8.5){if(arm){bool rt=id<2.5;a=(rt?-.42:-.16)+sin(t*.4+sd)*.05;k=rt?-.55:-.32;z=sd*(.1+sin(t*.4)*.02);}if(head){y=sin(t*.22)*.34;z=sin(t*.37)*.05;a=sin(t*.3)*.04;}by=sin(t*.4)*.006;bz=sin(t*.2)*.018;}
 else if(md<9.5){if(leg){a=-sin(ph)*.5;k=max(0.,cos(ph))*.6;}if(arm){a=-.35+sin(ph)*.55;k=-.35;z=sd*.12;}if(head){y=sin(t*.5)*.12;}lean=.2;by=abs(sin(t))*.08;bz=sin(t)*.06;}
 else if(md<10.5){if(leg){a=-sin(ph)*.45*am;k=max(0.,cos(ph))*.7*am;}if(head){z=sin(t*.5)*.16;a=-.06;}lean=.08;by=abs(sin(t))*.05;bz=sin(t)*.05;}
 a*=w1;y*=w1;z*=w1;k*=aP2.w;if(aP2.w>.001){mat3 m=rx(k);p=m*(p-aP2.xyz)+aP2.xyz;n=m*n;o=m*o;}
 if(id>.5){mat3 m=ry(y)*rz(z)*rx(a);p=m*(p-aP1.xyz)+aP1.xyz;n=m*n;o=m*o;}
 {float lw=leg?1.-w1:1.;mat3 m=rz(bz*lw)*rx(lean*lw);vec3 h=vec3(0,.8,0);p=m*(p-h)+h;n=m*n;o=m*o;}
 p.y+=by;
}`;
function inject(mat, { rig, car, ink, decal, ch }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, mat.userData.u || {});
    let v = s.vertexShader, f = s.fragmentShader;
    v = v.replace('#include <common>', `#include <common>\n${ch ? 'attribute vec2 aE;varying vec2 vE;attribute vec3 aO;' + (car ? 'attribute float aT;varying float vT;' : '') : decal ? 'attribute float aE;varying float vE;' : 'attribute vec4 aM;attribute vec3 aO;varying vec4 vM;'}varying vec3 vOb;uniform float uInkW;${rig ? RIG_V : ''}`);
    if (rig) v = v.replace('#include <common>', '#include <common>\nuniform float uHi;'); const pre = `${ch ? 'vec3 aOx=aO;vE=aE;' + (car ? 'vT=aT;' : '') : decal ? 'vec3 aOx=normal;vE=aE;' : 'vec3 aOx=aO;vM=aM;'}vOb=position;vec3 rp=position,rn=normal;${rig ? 'rig(rp,rn,aOx);' : ''}`;
    if (ink) v = v.replace('#include <begin_vertex>', `${pre}vec3 transformed=rp;{vec4 q=vec4(rp,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nfloat ds=length((modelViewMatrix*q).xyz);${rig ? 'vDs=ds;float fo=step(.5,vCl)*uHi;transformed+=aOx*uInkW*(.006+.0017*min(ds,42.)+fo*.00022*min(ds,95.)*smoothstep(14.,30.,ds));' : 'transformed+=aOx*uInkW*(.006+.0017*min(ds,42.));'}}`);
    if (rig) f = f.replace('#include <common>', '#include <common>\nvarying float vCl,vDs;uniform float uHi;const vec3 ZK1=vec3(.69,1.,.04),ZK2=vec3(1.,.40,.02),ZK3=vec3(1.,.07,.035),ZK4=vec3(.58,.25,1.);vec3 zk(){return vCl<1.5?ZK1:vCl<2.5?ZK2:vCl<3.5?ZK3:ZK4;}').replace('#include <fog_fragment>', '#ifdef USE_FOG\n{float ff=smoothstep(fogNear,fogFar,vFogDepth)*(vCl>.5?.3:1.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);}\n#endif');
    if (rig && ink) f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif(vCl>.5)diffuseColor.rgb=mix(diffuseColor.rgb,zk()*.62,smoothstep(24.,42.,vDs)*uHi);');
    else { v = v.replace('#include <beginnormal_vertex>', `${pre}vec3 objectNormal=rn;`).replace('#include <begin_vertex>', 'vec3 transformed=rp;'); }
    if (!ink) {
      f = f.replace('#include <common>', `#include <common>\n${ch ? 'varying vec2 vE;' + (car ? 'varying float vT;' : '') : decal ? 'varying float vE;' : 'varying vec4 vM;'}varying vec3 vOb;${rig ? 'varying float vFl;uniform float uT;' : ''}uniform vec3 uSun,uRim,uSkA,uSkH,uGrd;${!decal && !ch ? 'float gH=0.;' : ''}${car ? 'uniform float uGoo,uHurt;uniform vec3 uPB;uniform vec4 uPC;' : ''}${NOISE}`);
      if (ch && car) f = f.replace('#include <color_fragment>', `#include <color_fragment>
        {if(uPC.a>0.){vec3 pc=diffuseColor.rgb;float pw=vT*(1.-smoothstep(.12,.26,distance(normalize(pc+.004),normalize(uPB+.004))));float pl=dot(pc,vec3(.33))/max(.004,dot(uPB,vec3(.33)));pw*=smoothstep(.03,.15,pl);diffuseColor.rgb=mix(pc,uPC.rgb*min(pl,1.3)*.86,pw);}
         float gn=fb(vOb*3.1+11.);float gt=.86-uGoo*.42;float gp=smoothstep(gt,gt+.015,gn)*step(.01,uGoo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.5,.02)*(1.+.8*step(gt+.06,gn)),gp);}`);
      if (!decal && !ch) f = f.replace('#include <color_fragment>', `#include <color_fragment>
        {${car ? 'if(uPC.a>0.){vec3 pc=diffuseColor.rgb;float pw=1.-smoothstep(.1,.2,distance(normalize(pc+.004),normalize(uPB+.004)));float pl=dot(pc,vec3(.33))/max(.004,dot(uPB,vec3(.33)));pw*=smoothstep(.12,.3,pl)*(1.-smoothstep(2.6,3.4,pl));diffuseColor.rgb=mix(pc,uPC.rgb*clamp(pl,.3,1.5),pw);}' : ''}if(vM.y>3.5){vec3 fn=normalize(cross(dFdx(vOb),dFdy(vOb)));vec2 q=abs(fn.y)>.75?vOb.xz:abs(fn.x)>abs(fn.z)?vOb.zy:vOb.xy;float kk=vM.y,ln=0.,tn=0.,fq=fwidth(q.x)+fwidth(q.y);
          if(kk<4.5){vec2 b=q/vec2(.56,.24);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b),e=min(f,1.-f)*vec2(.56,.24);ln=1.-smoothstep(.008,.022+fq*.5,min(e.x,e.y));tn=h31(vec3(floor(b),3.))-.5;tn+=step(.9,h31(vec3(floor(b),9.)))*-.7;ln*=.75;}
          else if(kk<5.5){float b=q.y/.27;float f=fract(b);ln=smoothstep(.86,.97,f)*.8+(1.-smoothstep(.0,.03+fq*2.,abs(fract(q.x/2.6+h31(vec3(floor(b),1.,2.)))-.5)*2.6))*.5;tn=(h31(vec3(floor(b),5.,1.))-.5)*.35+(f-.5)*-.25;}
          else if(kk<6.5){vec2 b=vec2(q.x/.42,(abs(fn.y)>.75?q.y:q.y*1.25)/.34);if(abs(fn.x)>.4&&abs(fn.y)>.3)b=vec2(vOb.z/.42,vOb.y/.24);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float ed=.12*sin(f.x*3.14);ln=max(1.-smoothstep(.02,.12+fq,f.y-ed*.6),1.-smoothstep(.0,.05+fq,min(f.x,1.-f.x)));tn=(h31(vec3(floor(b),3.))-.5)*.8;ln*=.7;}
          else if(kk<7.5){float f=abs(fract(q.x/.34)-.5)*2.;ln=smoothstep(.55,.9,f)*.45;tn=(1.-smoothstep(.0,.4,f))*.35;float j=abs(fract(q.y/2.2)-.5)*4.4;ln=max(ln,(1.-smoothstep(.01,.05+fq,j))*.7);}
          else{vec2 b=q/vec2(1.9,1.15);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b),e=min(f,1.-f)*vec2(1.9,1.15);ln=(1.-smoothstep(.01,.03+fq*.6,min(e.x,e.y)))*.55;tn=(h31(vec3(floor(b),3.))-.5)*.22;}
          float fd=clamp(1.25-fq*5.,0.,1.);diffuseColor.rgb*=1.+tn*.42*fd;diffuseColor.rgb*=1.-ln*.62*fd;}
         float g=vM.x;float n=fb(vOb*${rig ? '7.' : '2.6'}+3.7);
         if(g>0.){float th=.72-g*.3;vec3 rc=vM.y<.5?vec3(.20,.075,.03):vM.y<1.5?vec3(.16,.42,.03):vM.y<2.5?vec3(.30,.02,.015):diffuseColor.rgb*.42;
          float pt=smoothstep(th,th+.012,n);float ed=smoothstep(th-.03,th-.012,n)-pt;float n2=fb(vOb*${rig ? '16.' : '7.'});
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(rc,rc*1.9+.01,step(.5,n2)),pt*.9);diffuseColor.rgb*=1.-ed*.55;diffuseColor.rgb*=1.-.16*step(.56,n2);}
         ${DET.hi && !rig ? `{float nz=length(vViewPosition);float dq=smoothstep(60.,14.,nz)*(1.-vM.z);if(dq>.01){float fw0=fwidth(vOb.x)+fwidth(vOb.y)+fwidth(vOb.z);float s1=vn(vec3(vOb.x*9.,vOb.y*1.1,vOb.z*9.)+5.);float s2=vn(vec3(vOb.x*4.,vOb.y*52.,vOb.z*4.)+2.);float s3=vn(vOb*33.);float f3=smoothstep(.05,.012,fw0);float w0=.35+min(g,1.)*1.1;
           diffuseColor.rgb*=1.-dq*w0*(smoothstep(.56,.8,s1)*.17+smoothstep(.72,.86,s2)*.14*f3);diffuseColor.rgb*=1.+dq*w0*f3*((s3-.5)*.17+smoothstep(.8,.9,s2)*.0);diffuseColor.rgb+=dq*w0*f3*smoothstep(.82,.9,vn(vOb*vec3(14.,60.,14.)+40.))*.045;
           gH=(n*.05*step(.01,g)+s3*.006)*f3*dq;}}` : ''}
         ${car ? `float gn=fb(vOb*3.1+11.);float gt=.86-uGoo*.42;float gp=smoothstep(gt,gt+.015,gn)*step(.01,uGoo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.5,.02)*(1.+.8*step(gt+.06,gn)),gp);` : ''}
        }`);
      if (DET.hi && !decal && !ch) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
         {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dh=vec2(dFdx(gH),dFdy(gH));vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-clamp(gr,-abs(dt)*.38,abs(dt)*.38));}`);
      const env = `vec3 wr=inverseTransformDirection(reflect(-vd,nn),viewMatrix);vec3 ev=mix(uGrd,uSkH,smoothstep(-.12,.03,wr.y));ev=mix(ev,uSkA,smoothstep(.05,.6,wr.y));ev*=1.-.55*smoothstep(.05,.0,abs(wr.y-.01));`;
      const E1 = ch ? `vec3 vd=normalize(vViewPosition),nn=normalize(normal);float fr=clamp(1.-dot(vd,nn),0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=diffuseColor.rgb*uRim*(smoothstep(.55,.85,fr)*.75*(.45+.55*max(0.,dot(nn,up))));
         vec3 sl=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nh=max(0.,dot(nn,normalize(sl+vd)));${DET.hi ? `{float hz=(gl_FragCoord.x+gl_FragCoord.y)*.0;float lt=dot(reflectedLight.directDiffuse,vec3(1.))/max(.001,dot(diffuseColor.rgb*.32,vec3(1.)));float hq=(vOb.x+vOb.y*1.3+vOb.z*.8)*${car ? '24.' : rig ? '62.' : '20.'};float hf=fwidth(hq);outgoingLight*=1.-smoothstep(.5,.8,sin(hq))*.17*smoothstep(1.2,.6,lt)*clamp(1.3-hf*.6,0.,1.);${env}outgoingLight=mix(outgoingLight,ev,vE.y*pow(fr,3.)*.45);}` : ''}outgoingLight+=vE.y*(smoothstep(.5,.62,pow(nh,mix(14.,70.,vE.y)))*.42*vE.y+pow(nh,8.)*.07);outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.35,vE.x);` : decal ? `vec3 L=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.25,vE);`
        : `float lit=dot(reflectedLight.directDiffuse,vec3(1.))/max(.001,dot(diffuseColor.rgb*.32,vec3(1.)));
         float hx=(vOb.x+vOb.y*1.25+vOb.z*.8)*${rig ? '46.' : '17.'};float fw=fwidth(hx);float ht=smoothstep(.55,.8,sin(hx))*clamp(1.2-fw*.55,0.,1.);
         outgoingLight*=1.-ht*.26*smoothstep(1.35,.75,lit)*step(.02,1.-vM.z);
         vec3 vd=normalize(vViewPosition),nn=normalize(normal);float fr=clamp(1.-dot(vd,nn),0.,1.);outgoingLight+=uRim*(smoothstep(.66,.7,fr)*.16);
         vec3 sl=normalize((viewMatrix*vec4(uSun,0.)).xyz);float sp=pow(max(0.,dot(nn,normalize(sl+vd))),40.);outgoingLight+=vM.w*(smoothstep(.45,.5,sp)*.95+smoothstep(.1,.13,sp)*.16);{${env}outgoingLight=mix(outgoingLight,ev*(.35+.65*clamp(lit*.6,0.,1.))+diffuseColor.rgb*.25,clamp(vM.w*(.16+.6*pow(fr,2.6)),0.,.75)*(1.-vM.z));}
         outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.15,vM.z);`;
      f = f.replace('#include <opaque_fragment>', `${E1}${rig && ch ? `if(vCl>.5){ // zombies carry their own light, so no stage can swallow them
         vec3 al=diffuseColor.rgb;al=mix(al,sqrt(al)*.55,.12);float kl=.5+.5*smoothstep(-.25,.55,dot(nn,normalize(vd*.55+up+vec3(.35,0.,0.))));
         vec3 cap=al*1.75+.05;outgoingLight=min(outgoingLight,cap);outgoingLight=mix(outgoingLight,al*1.28*kl+vE.y*.05,.66);
         outgoingLight=mix(outgoingLight,al*1.5,vE.x);outgoingLight+=zk()*pow(fr,3.)*.13*uHi;}` : ''}${rig ? 'if(vFl<-.5){vec3 tc=vFl<-3.5?vec3(.35,1.,.2):vFl<-2.5?vec3(.72,.32,1.):vFl<-1.5?vec3(1.,.22,.12):vec3(1.,.72,.16);float tl=dot(outgoingLight,vec3(.34,.5,.16));outgoingLight=mix(outgoingLight,tc*(tl*2.3+.05),.62);outgoingLight+=tc*pow(1.-max(0.,dot(normalize(vViewPosition),normalize(normal))),2.)*(.55+.25*sin(vFl*0.+uT*7.));}else outgoingLight=mix(outgoingLight,vec3(1.,.95,.8),clamp(vFl,0.,1.));' : ''}${car ? 'outgoingLight=mix(outgoingLight,vec3(1.,.15,.08),uHurt*.6);' : ''}\n#include <opaque_fragment>`);
    }
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'ss' + DET.hi + [rig, car, ink, decal, ch].map(Number).join('');
  return mat;
}
const toon = o => new T.MeshToonMaterial({ gradientMap: grad, ...o });
export const mats = {
  main: inject(toon({ vertexColors: true }), {}), rig: inject(toon({ vertexColors: true }), { rig: 1 }),
  ink: inject(new T.MeshBasicMaterial({ color: '#130e0d', side: T.BackSide }), { ink: 1 }), rigInk: inject(new T.MeshBasicMaterial({ color: '#130e0d', side: T.BackSide }), { ink: 1, rig: 1 }),
};
export function lateMats() { mats.sign = inject(toon({ map: atlas.tex, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -2 }), { decal: 1 }); mats.rigSign = inject(toon({ map: atlas.tex, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -2 }), { decal: 1, rig: 1 }); }
// characters throw true shadows: the same limb bending inside the depth pass
export const rigDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); rigDepth.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aO;${RIG_V}`).replace('#include <begin_vertex>', 'vec3 transformed=position;{vec3 q=normal,o=aO;rig(transformed,q,o);}'); }; rigDepth.customProgramCacheKey = () => 'rigd';
export function carMat() { const m = toon({ vertexColors: true }); m.userData.u = { uGoo: { value: 0 }, uHurt: { value: 0 }, uPB: { value: new T.Color() }, uPC: { value: new T.Vector4(0, 0, 0, 0) } }; return inject(m, { car: 1 }); }

/* ---------- holders ---------- */
export function solid(built, mat = mats.main, shadow = true) {
  const g = new T.Group(), a = new T.Mesh(built.geo, mat); a.castShadow = shadow; a.receiveShadow = shadow; g.add(a, new T.Mesh(built.geo, mats.ink)); if (built.sign) g.add(new T.Mesh(built.sign, mats.sign)); return g;
}
const ZERO = new T.Matrix4().makeScale(0, 0, 0);
export class Inst { // instanced prop / creature with outline
  constructor(built, n, { rig = false, shadow = true, color = false, ink = true, mat, cast = false } = {}) {
    this.n = n; this.rig = rig; this.g = new T.Group(); this.im = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16); this.im.setUsage(T.DynamicDrawUsage); this.parts = [];
    const geos = [[built.geo, mat || (rig ? mats.rig : mats.main)]]; if (ink) geos.push([built.geo, rig ? mats.rigInk : mats.ink]); if (built.sign) geos.push([built.sign, rig ? mats.rigSign : mats.sign]);
    if (rig) this.iA = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage);
    if (color) { this.ic = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.ic.setUsage(T.DynamicDrawUsage); }
    const shared = new Map();
    if (built.geo.userData.dome) geos.push([built.geo.userData.dome, mats.glass ||= inject(toon({ color: '#a8e4ee', transparent: true, opacity: .3, depthWrite: false }), { rig: 1, ch: 1 })]);
    geos.forEach(([geo, m], i) => { let gg = geo; if (rig) { gg = shared.get(geo); if (!gg) { gg = geo.clone(); gg.setAttribute('iA', this.iA); shared.set(geo, gg); } } const x = new T.InstancedMesh(gg, m, n); x.instanceMatrix = this.im; if (color && i == 0) x.instanceColor = this.ic; x.frustumCulled = false; x.castShadow = i == 0 && shadow && (!rig || cast); if (rig && cast && i == 0) x.customDepthMaterial = rigDepth; x.receiveShadow = i == 0 && !rig; x.count = 0; this.g.add(x); this.parts.push(x); });
    this.c = 0;
  }
  swap(l) { this.lv = l; this.parts.forEach((p, i) => { if (i == 0) { p.geometry = l.geo; p.material = l.pm ||= inject(toon({ map: l.map, ...(l.nrm ? { normalMap: l.nrm, normalScale: new T.Vector2(1.2, 1.2) } : {}) }), { ch: 1 }); } else if (i == 1 && p.material == mats.ink) p.geometry = l.geo; else p.visible = false; }); }
  begin() { this.c = 0; }
  put(m, a, col) { if (this.c >= this.n) return -1; m.toArray(this.im.array, this.c * 16); if (a && this.rig) this.iA.array.set(a, this.c * 4); if (col && this.ic) col.toArray(this.ic.array, this.c * 3); return this.c++; }
  end() { for (const p of this.parts) p.count = this.c; this.g.visible = this.c > 0; this.im.needsUpdate = true; if (this.iA) this.iA.needsUpdate = true; if (this.ic) this.ic.needsUpdate = true; }
  dispose() { this.g.removeFromParent(); for (const p of this.parts) { p.dispose(); if (this.rig) p.geometry.dispose(); } }
}

/* ---------- sculpted characters: baked colour + relief, GPU-bent limbs ---------- */
import { unpack } from './unpack.js';
const TL = new T.TextureLoader(), chars = {};
const tx = (u, col) => TL.loadAsync(u).then(t => { if (DET.phone && t.image.width > 1024) { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(t.image, 0, 0, 1024, 1024); t.image = c; } if (col) t.colorSpace = T.SRGBColorSpace; t.anisotropy = DET.ani; t.needsUpdate = true; return t; });
const PROPS = {}; export const pend = []; // sculpted scenery, fetched the first time a stage uses it
export function propSculpt(id, inst) { const near = !(inst.far || (DET.phone && !inst.hero)), p = PROPS[id + near] ||= loadChar('p_' + id, 1, [near ? 0 : 1]).catch(e => { console.warn('prop', id, e); return 0; }), q = p.then(c => { if (c) { inst.swap(inst.far && c.lv[1] || (DET.phone && !inst.hero && c.lv[1]) || c.lv[0]); inst.ready?.(); } }); pend.push(q); return q; }
const CARS = {}; export const carSculpt = id => CARS[id];
export async function loadCar(...ids) { const lo = DET.phone ? [0, 1] : [0]; await Promise.all(ids.flatMap(i => [i, 'w_' + i]).map(async k => { if (!CARS[k]) try { CARS[k] = await loadChar(k, 1, lo); } catch (e) { console.warn('car', k, e); } })); }
export function skinMat(l) { const m = toon(l.nrm ? { map: l.map, normalMap: l.nrm, normalScale: new T.Vector2(1.15, 1.15) } : { map: l.map }); m.userData.u = { uGoo: { value: 0 }, uHurt: { value: 0 }, uPB: { value: new T.Color() }, uPC: { value: new T.Vector4(0, 0, 0, 0) } }; return inject(m, { car: 1, ch: 1 }); }
// A model comes in two parts, near and far, each with its own pictures. Only the parts that will be seen are fetched.
const NEARONLY = new Set('billy brainiac clown clutch crust decay goreilla maxie meatball nurse ron sister slime tammy undertaker'.split(' '));
const part = (id, car, li) => {
  const ch = chars[id] ||= { id, lv: [], h: 0, a: {}, got: [] };
  return ch.got[li] ||= (async () => {
    const at_ = `chars/${id}`, [B, c, n, f] = await Promise.all([fetch(at_ + (li ? '_f.br' : '.br')).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), li ? null : tx(at_ + '_c.webp', 1), li ? null : tx(at_ + '_n.webp'), li ? tx(at_ + '_f.webp', 1) : null]);
    const hl = new DataView(B).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, hl))), m = d, q = unpack(new Uint8Array(B, 4 + hl)); d.car = car; ch.h = d.h; ch.a = d.a || {};
    ch.lv[li] = (() => {
      const g = new T.BufferGeometry(), N = q.n, p = q.p, nn = q.N, w = q.w, P = new Float32Array(N * 3), NN = new Float32Array(N * 3), E = new Float32Array(N * 2), P1 = new Float32Array(N * 4), P2 = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = m.lo[k] + p[i * 3 + k] / 65535 * (m.hi[k] - m.lo[k]); NN[i * 3 + k] = nn[i * 4 + k] / 127; } E[i * 2] = w[i * 4 + 3] / 255; E[i * 2 + 1] = nn[i * 4 + 3] / 254 + .5; const id = Math.round(w[i * 4] / 20), pv = d.piv?.[id]; if (pv) { P1.set([...pv[0], id + w[i * 4 + 1] / 255 * .98], i * 4); if (pv[1]) P2.set([...pv[1], w[i * 4 + 2] / 255], i * 4); } }
      // outline directions: average normals over welded points
      const O = new Float32Array(N * 3), W = new Float64Array(N * 3), r = q.r; for (let i = 0; i < N; i++) { const a = r[i] * 3; W[a] += NN[i * 3]; W[a + 1] += NN[i * 3 + 1]; W[a + 2] += NN[i * 3 + 2]; } for (let i = 0; i < N; i++) { const a = r[i] * 3, l = Math.hypot(W[a], W[a + 1], W[a + 2]) || 1; for (let k = 0; k < 3; k++) O[i * 3 + k] = W[a + k] / l; }
      const at = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(a, s)); at('position', P, 3); at('normal', NN, 3); at('aO', O, 3); g.setAttribute('uv', new T.BufferAttribute(q.u, 2, true)); at('aE', E, 2); at('aP1', P1, 4); at('aP2', P2, 4);
      g.setIndex(new T.BufferAttribute(q.i, 1)); g.computeBoundingSphere();
      if (g.userData) { const Tn = new Float32Array(N); for (let i = 0; i < N; i++) Tn[i] = w[i * 4 + 1] / 255; if (d.car) at('aT', Tn, 1); }
      if (d.car) { g.deleteAttribute('aP1'); g.deleteAttribute('aP2'); g.computeBoundingBox(); return { geo: g, map: li ? f : c, nrm: li ? null : n }; }
      if (d.a?.dome && d.piv[1]) { const [x, y, z, r, h] = d.a.dome, L = new T.LatheGeometry([[r, 0], [r, h * .45], [r * .96, h * .62], [r * .82, h * .8], [r * .55, h * .94], [r * .25, h * .99], [0, h]].map(q => new T.Vector2(...q)), 24), n = L.attributes.position.count; L.translate(x, y, z); L.setAttribute('aO', L.attributes.normal.clone()); L.setAttribute('aE', new T.Float32BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? 1 : .15), 2)); L.setAttribute('aP1', new T.Float32BufferAttribute(Array.from({ length: n }, () => [...d.piv[1][0], 1.98]).flat(), 4)); L.setAttribute('aP2', new T.Float32BufferAttribute(new Float32Array(n * 4), 4)); g.userData.dome = L; }
      const mat = inject(toon(li ? { map: f } : { map: c, normalMap: n, normalScale: new T.Vector2(1.35, 1.35) }), { rig: 1, ch: 1 }); return { geo: g, mat };
    })();
    return ch;
  })();
};
export const loadChar = (id, car = 0, want = [0, 1]) => Promise.all(want.filter(l => !l || !NEARONLY.has(id)).map(l => part(id, car, l))).then(a => a[0]);
