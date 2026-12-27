// Cel shading, geometry building and the character rig. Colours are plain sRGB all the way through.
'use strict';
THREE.ColorManagement.enabled = false;
const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// smooth curve through [t, value] pairs
const curve = pts => t => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
    const p0 = pts[Math.max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[Math.min(pts.length - 1, i + 1)], h = p2[0] - p1[0], s = (t - p1[0]) / h;
    const m1 = i > 1 ? (p2[1] - p0[1]) / (p2[0] - p0[0]) * h : (p2[1] - p1[1]), m2 = i < pts.length - 1 ? (p3[1] - p1[1]) / (p3[0] - p1[0]) * h : (p2[1] - p1[1]);
    return (2 * s ** 3 - 3 * s * s + 1) * p1[1] + (s ** 3 - 2 * s * s + s) * m1 + (-2 * s ** 3 + 3 * s * s) * p2[1] + (s ** 3 - s * s) * m2;
  }
  return pts[pts.length - 1][1];
};
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t;
}

// canvas textures are premultiplied; basic materials must not multiply by alpha again
const preA = m => { m.premultipliedAlpha = true; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb *= opacity;'); }; return m; };
/* ---------- shaders ---------- */
const VS = `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 color; varying vec3 vC,vN,vW; varying vec2 vU; uniform float uOut; uniform vec2 uShadow; attribute float ow;
void main(){ vU=uv; vC=color; vec3 objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 transformed=position;
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.); vN=normalize(mat3(modelMatrix)*objectNormal);
#ifdef SHADOW
 float hh=max(wp.y,0.); wp.x+=hh*uShadow.x; wp.z+=hh*uShadow.y; wp.y=.012;
#endif
#ifdef OUTLINE
 float d=distance(cameraPosition,wp.xyz); wp.xyz+=vN*uOut*ow*clamp(d,1.2,14.)*.00118;
#endif
vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp;
#ifdef OUTLINE
 gl_Position.z+=.00006*gl_Position.w;
#endif
}`;
const FS = `
precision highp float; varying vec3 vC,vN,vW; varying vec2 vU;
uniform vec3 uCol,uShade,uTint,uRim,uFlashC,uL; uniform float uFlash,uGray,uHue,uTh,uGloss,uRing,uGlow,uAlpha,uBloom; uniform sampler2D map;
void main(){
#ifdef SHADOW
 gl_FragColor=vec4(uShade,uAlpha); return;
#endif
#ifdef GHOST
 float gf=1.-max(dot(normalize(vN),normalize(cameraPosition-vW)),0.); gl_FragColor=vec4(mix(uShade,vec3(1.),smoothstep(.6,.9,gf)*.6),uAlpha*(.28+.72*smoothstep(.15,.75,gf))); return;
#endif
 vec3 b=vC*uCol;
#ifdef USE_MAP
 vec4 t=texture2D(map,vU); b=b*(1.-t.a)+t.rgb*uCol;
#endif
#ifndef SKIN
 if(uHue!=0.){float ch=cos(uHue),shh=sin(uHue);vec3 kx=vec3(.57735);b=b*ch+cross(kx,b)*shh+kx*dot(kx,b)*(1.-ch);b=clamp(b,0.,1.);}
#endif
#ifdef OUTLINE
 vec3 o=b*vec3(.20,.13,.24)*mix(1.,.8,uGray); o=mix(o,uFlashC,uFlash*.6); o=mix(o,vec3(dot(o,vec3(.3,.5,.2))),uGray); gl_FragColor=vec4(o,uAlpha); return;
#endif
 vec3 N=normalize(vN); bool back=!gl_FrontFacing; if(back)N=-N; vec3 E=normalize(cameraPosition-vW);
 float nl=dot(N,uL)*.5+.5; float aa=.014; float s1=smoothstep(uTh-aa,uTh+aa,nl); float s2=smoothstep(uTh-.24-aa,uTh-.24+aa,nl);
 vec3 sh=b*uShade; float l=dot(sh,vec3(.3,.55,.15)); sh=mix(vec3(l),sh,1.18);
 vec3 c=mix(sh*vec3(.80,.74,.88),mix(sh,b,s1),s2); 
#ifndef NOBACK
 if(back)c=sh*.72;
#endif

 vec3 H=normalize(uL+E); float sp=pow(max(dot(N,H),0.),mix(18.,60.,uGloss)); c+=step(.55,sp)*uGloss*.55*(vec3(.5)+b*.6);
 if(uRing>0.){ float a=atan(N.x,N.z); float z=sin(a*17.)*.035+sin(a*41.)*.02; float r=N.y+z; float g=smoothstep(.50,.515,r)*(1.-smoothstep(.62,.635,r)); c=mix(c,min(b*1.35+.22,vec3(1.)),g*uRing*s1); }
 float f=1.-max(dot(N,E),0.); float rim=smoothstep(.62,.66,f)*smoothstep(.1,.16,dot(N,normalize(vec3(-uL.x,.55,-.25)))); c+=uRim*rim*.55; 
 c=mix(c*uTint,b*1.12,uGlow); c+=uBloom*uFlashC*(.10+.5*pow(f,2.5));
 c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(.93,.95,1.05),uGray); c=mix(c,uFlashC,uFlash); gl_FragColor=vec4(c,uAlpha); }`;
const LIGHT = V(.42, .72, .56).normalize();
function sharedUniforms() {
  return { uTint: { value: V(1, 1, 1) }, uRim: { value: V(1, 1, 1) }, uFlashC: { value: V(1, 1, 1) }, uFlash: { value: 0 }, uGray: { value: 0 }, uHue: { value: 0 }, uL: { value: LIGHT }, uAlpha: { value: 1 }, uBloom: { value: 0 }, uShadow: { value: new THREE.Vector2(-.45, -.35) } };
}
const SHADE = { skin: [.93, .66, .66], cloth: [.66, .57, .80], hair: [.72, .52, .74], metal: [.55, .50, .74], white: [.74, .76, .95] };
function toon(sh, o = {}) {
  const u = { ...sh, uCol: { value: V(1, 1, 1) }, uShade: { value: V(...(SHADE[o.shade || 'cloth'])) }, uTh: { value: o.th ?? .52 }, uGloss: { value: o.gloss || 0 }, uRing: { value: o.ring || 0 }, uGlow: { value: o.glow || 0 }, uOut: { value: 1 }, map: { value: o.map || null } };
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, side: o.double === false ? THREE.FrontSide : THREE.DoubleSide, defines: { ...(o.map ? { USE_MAP: '' } : {}), ...(o.noBack ? { NOBACK: '' } : {}), ...(o.shade === 'skin' ? { SKIN: '' } : {}) } });
}
const inkMat = (sh, w = 1) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...sh, uCol: { value: V(1, 1, 1) }, uOut: { value: w }, uShade: { value: V(1, 1, 1) } }, side: THREE.BackSide, defines: { OUTLINE: '' } });
const shadowMat = sh => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...sh, uShade: { value: V(.16, .08, .32) }, uAlpha: { value: .34 }, uCol: { value: V(1, 1, 1) } }, transparent: true, depthWrite: false, defines: { SHADOW: '' }, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

/* ---------- mesh builder ---------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.j = []; this.w = []; this.o = []; this.i = []; }
  v(p, n, uv, c, bw, ow = 1) {
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); this.o.push(ow);
    const s = bw.slice(0, 4); let t = 0; for (const e of s) t += e[1]; for (let k = 0; k < 4; k++) { this.j.push(s[k] ? s[k][0] : 0); this.w.push(s[k] ? s[k][1] / (t || 1) : 0); }
    return this.o.length - 1;
  }
  // average normals of vertices that share a position, from vertex `from` on
  weld(from = 0) {
    const N = this.o.length, acc = new Float32Array(N * 3), P = this.p, I = this.i;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k], b = I[k + 1], c = I[k + 2]; if (a < from) continue;
      const x1 = P[b * 3] - P[a * 3], y1 = P[b * 3 + 1] - P[a * 3 + 1], z1 = P[b * 3 + 2] - P[a * 3 + 2], x2 = P[c * 3] - P[a * 3], y2 = P[c * 3 + 1] - P[a * 3 + 1], z2 = P[c * 3 + 2] - P[a * 3 + 2];
      const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const q of [a, b, c]) { acc[q * 3] += nx; acc[q * 3 + 1] += ny; acc[q * 3 + 2] += nz; }
    }
    const m = new Map(); for (let q = from; q < N; q++) { const key = Math.round(P[q * 3] * 5e3) + ',' + Math.round(P[q * 3 + 1] * 5e3) + ',' + Math.round(P[q * 3 + 2] * 5e3); const e = m.get(key); if (e) { e[0] += acc[q * 3]; e[1] += acc[q * 3 + 1]; e[2] += acc[q * 3 + 2]; e[3].push(q); } else m.set(key, [acc[q * 3], acc[q * 3 + 1], acc[q * 3 + 2], [q]]); }
    for (const e of m.values()) { const l = Math.hypot(e[0], e[1], e[2]) || 1; for (const q of e[3]) { this.n[q * 3] = e[0] / l; this.n[q * 3 + 1] = e[1] / l; this.n[q * 3 + 2] = e[2] / l; } }
    return this;
  }
  // grid of (nu+1)x(nv+1) from f(u,v) -> {p,c,w,ow}
  grid(nu, nv, f, flip) {
    const s = this.o.length;
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const r = f(a / nu, b / nv); this.v(r.p, [0, 1, 0], r.uv || [a / nu, b / nv], r.c, r.w, r.ow); }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const q = s + a * (nv + 1) + b, r = q + nv + 1; this.i.push(q, r, q + 1, q + 1, r, r + 1); }
    // face outwards: the signed volume around the middle decides
    const P = this.p, m = [0, 0, 0], N = this.o.length, i0 = this.i.length - nu * nv * 6; for (let k = s; k < N; k++) for (let d = 0; d < 3; d++) m[d] += P[k * 3 + d] / (N - s); let vol = 0;
    for (let k = i0; k < this.i.length; k += 3) { const q = [0, 1, 2].map(e => [0, 1, 2].map(d => P[this.i[k + e] * 3 + d] - m[d])); vol += q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]); }
    if (vol < 0 !== !!flip) for (let k = i0; k < this.i.length; k += 3) { const x = this.i[k]; this.i[k] = this.i[k + 1]; this.i[k + 1] = x; }
    return this.weld(s);
  }
  // merge a three.js primitive, transformed
  add(g, m, c, w, ow = 1) {
    g = g.index ? g : g.clone(); const P = g.attributes.position, U = g.attributes.uv, s = this.o.length, t = V(), hs = this.o.length;
    for (let k = 0; k < P.count; k++) { t.fromBufferAttribute(P, k).applyMatrix4(m); const cc = typeof c === 'function' ? c(t, k) : c; this.v([t.x, t.y, t.z], [0, 1, 0], U ? [U.getX(k), U.getY(k)] : [0, 0], cc, w, ow); }
    if (g.index) for (const k of g.index.array) this.i.push(s + k); else for (let k = 0; k < P.count; k++) this.i.push(s + k);
    if (m.determinant() < 0) for (let k = this.i.length - (g.index ? g.index.count : P.count); k < this.i.length; k += 3) { const x = this.i[k]; this.i[k] = this.i[k + 1]; this.i[k + 1] = x; }
    return this.weld(hs);
  }
  // hard-edged version: outline follows welded normals, shading stays faceted is not needed here
  join(g) { const s = this.o.length; for (const k of 'p n u c j w o'.split(' ')) for (const x of g[k]) this[k].push(x); for (const x of g.i) this.i.push(x + s); return this; }
  out() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('ow', f(this.o, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.j), 4)); g.setAttribute('skinWeight', f(this.w, 4)); g.setIndex(this.i); return g;
  }
}
const M4 = (p, r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R)), typeof s === 'number' ? V(s, s, s) : V(...s));

/* ---------- body ---------- */
function decodeBody(id) {
  const B = BODIES[id]; if (B.pos) return B;
  const dec = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), n = B.n;
  const q = dec(B.p, Int16Array); B.pos = Float32Array.from(q, x => x / 1e4); B.J = dec(B.j, Uint8Array); B.Wt = dec(B.w, Uint8Array); B.idx = dec(B.i, Uint16Array);
  B.id = {}; B.bones.forEach((b, i) => B.id[b[0]] = i); const id_ = B.id, bp = nm => B.bones[id_[nm]][2];
  for (let i = 0; i < n * 4; i++) { if (B.J[i] === id_.lower_arm_twist_l) B.J[i] = id_.lower_arm_l; if (B.J[i] === id_.lower_arm_twist_r) B.J[i] = id_.lower_arm_r; }
  // normals
  const N = B.nor = new Float32Array(n * 3), P = B.pos, I = B.idx;
  for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3]; const x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2]; const q = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (const e of [a, b, c]) for (let d = 0; d < 3; d++) N[e + d] += q[d]; }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let d = 0; d < 3; d++) N[i * 3 + d] /= l; }
  // limb coordinates: a = along the arm (0 shoulder, 1 elbow, 2 wrist, 3 finger tips), l = along the leg (0 hip, 1 knee, 2 ankle, 3 toes)
  B.a = new Float32Array(n); B.l = new Float32Array(n); B.ang = new Float32Array(n); B.reg = new Uint8Array(n);
  const isArm = i => /arm|hand|thumb|index|middle|ring|pinky/.test(B.bones[i][0]), isLeg = i => /leg|foot|toes/.test(B.bones[i][0]);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const along = (p, js) => { let best = 0, bd = 1e9; for (let s = 0; s < js.length - 1; s++) { const d = sub(js[s + 1], js[s]), L = dot(d, d); let t = dot(sub(p, js[s]), d) / L; const c = clamp(t, s ? 0 : -1, s === js.length - 2 ? 2 : 1), q = [js[s][0] + d[0] * c, js[s][1] + d[1] * c, js[s][2] + d[2] * c], e = sub(p, q), m = dot(e, e); if (m < bd) { bd = m; best = s + c; } } return best; };
  for (let i = 0; i < n; i++) {
    let aw = 0, lw = 0; for (let k = 0; k < 4; k++) { const w = B.Wt[i * 4 + k] / 255, b = B.J[i * 4 + k]; if (isArm(b)) aw += w; else if (isLeg(b)) lw += w; }
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], s = p[0] >= 0 ? '_l' : '_r', mj = [bp('upper_arm' + s), bp('lower_arm' + s), bp('hand' + s), bp('middle_3' + s)], lj = [bp('upper_leg' + s), bp('lower_leg' + s), bp('foot' + s), bp('toes' + s)];
    B.a[i] = aw > .02 ? along(p, mj) * aw - .4 * (1 - aw) : -.4; B.l[i] = lw > .02 ? along(p, lj) * lw - .4 * (1 - lw) : -.4;
    B.reg[i] = aw > .5 ? 1 : lw > .5 ? 2 : 0;
    if (aw > .5) { const s0 = B.a[i] > 1 ? 1 : 0, ax = V(...sub(mj[s0 + 1], mj[s0])).normalize(), e = V(...sub(p, mj[s0])); e.addScaledVector(ax, -e.dot(ax)); const u = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), w = ax.clone().cross(u); B.ang[i] = Math.atan2(e.dot(w), e.dot(u)); }
    else if (lw > .5) { const c = B.l[i] > 1 ? lerp(lj[1][0], lj[2][0], clamp(B.l[i] - 1)) : lerp(lj[0][0], lj[1][0], clamp(B.l[i])); B.ang[i] = Math.atan2(p[0] - c, p[2] - lerp(lj[0][2], lj[2][2], .5)); }
    else B.ang[i] = Math.atan2(p[0], p[2] + .02);
  }
  B.bp = bp;
  B.weights = i => { const r = []; for (let k = 0; k < 4; k++) { const w = B.Wt[i * 4 + k]; if (w) r.push([B.J[i * 4 + k], w / 255]); } return r.sort((x, y) => y[1] - x[1]); };
  B.near = (p, ok) => { let b = 0, m = 1e9; for (let i = 0; i < n; i++) { if (ok && !ok(i)) continue; const x = P[i * 3] - p[0], y = P[i * 3 + 1] - p[1], z = P[i * 3 + 2] - p[2], d = x * x + y * y + z * z; if (d < m) { m = d; b = i; } } return b; };
  return B;
}
// Cut a garment (or bare skin) out of the body surface and push it out by off(i).
// keep(i) returns one signed value or a list: every value must be positive, each edge is cut exactly.
function shell(B, keep, off, col, o = {}) {
  const g = new Geo(), n = B.n, P = B.pos, N = B.nor, F = [], cc = typeof col === 'function' ? col : () => col, O = new Float32Array(n), C = [], ids = new Map(); for (let i = 0; i < n; i++) { const k = keep(i); F.push(k instanceof Array ? k : [k]); }
  const m = F[0].length, uvOf = i => { const r = B.reg[i]; if (o.legs && r !== 1) return [B.ang[i] / 6.2832, Math.min(2.98, 3 - B.l[i])]; if (o.planar) return [P[i * 3] * o.planar + P[i * 3 + 2] * .35 * (P[i * 3] > 0 ? -1 : 1), P[i * 3 + 1] * o.planar]; return r === 1 ? [B.ang[i] / 6.2832, B.a[i]] : r === 2 ? [B.ang[i] / 6.2832, 3 - B.l[i]] : [B.ang[i] / 6.2832, P[i * 3 + 1] * 1.6]; };
  const done = new Uint8Array(n), prep = i => { if (!done[i]) { done[i] = 1; O[i] = off(i); C[i] = cc(i); } };
  const emit = (t, bc, uvs) => {
    const p = [0, 0, 0], nn = [0, 0, 0], c = [0, 0, 0], uv = [0, 0], w = new Map(); let tag = 0;
    for (let e = 0; e < 3; e++) { const i = t[e], b = bc[e]; if (b < 1e-6) continue; for (let d = 0; d < 3; d++) { p[d] += b * (P[i * 3 + d] + N[i * 3 + d] * O[i]); nn[d] += b * N[i * 3 + d]; c[d] += b * C[i][d]; } uv[0] += b * uvs[e][0]; uv[1] += b * uvs[e][1]; for (const [k, x] of B.weights(i)) w.set(k, (w.get(k) || 0) + x * b); }
    const key = p.map(x => Math.round(x * 2e4)).join() + '|' + Math.round(uv[0] * 50); if (ids.has(key)) return ids.get(key); const l = Math.hypot(...nn) || 1, id = g.v(p, nn.map(x => x / l), uv, c, [...w].sort((x, y) => y[1] - x[1]), o.ow ?? 1); ids.set(key, id); return id;
  };
  const I = B.idx;
  for (let k = 0; k < I.length; k += 3) {
    const t = [I[k], I[k + 1], I[k + 2]]; let poly = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let q = 0; q < m && poly.length; q++) { const f = t.map(i => F[i][q]); if (f[0] > 0 && f[1] > 0 && f[2] > 0) continue; if (f[0] <= 0 && f[1] <= 0 && f[2] <= 0) { poly = []; break; } const ev = b => b[0] * f[0] + b[1] * f[1] + b[2] * f[2], r = []; for (let e = 0; e < poly.length; e++) { const a = poly[e], b = poly[(e + 1) % poly.length], x = ev(a), y = ev(b); if (x > 0) r.push(a); if (x > 0 !== y > 0) { const s = x / (x - y); r.push(a.map((v, d) => v + (b[d] - v) * s)); } } poly = r; }
    if (poly.length < 3) continue; t.forEach(prep); const uvs = t.map(uvOf); if (!o.planar) { const mx = Math.max(...uvs.map(u => u[0])); uvs.forEach(u => { if (mx - u[0] > .5) u[0]++; }); }
    const v = poly.map(b => emit(t, b, uvs)); for (let e = 1; e < v.length - 1; e++) if (v[0] !== v[e] && v[e] !== v[e + 1] && v[0] !== v[e + 1]) g.i.push(v[0], v[e], v[e + 1]);
  }
  return g;
}
// One hair lock or ribbon: a swept lens section. pts: [[x,y,z],...], width(t), thick(t), out(p) = outward direction
function lock(g, pts, width, thick, outDir, col, weights, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = o.n || 10, s = g.o.length;
  const sec = o.flat ? [[-1, 0], [0, 1], [1, 0], [0, -1]] : [[-1, 0], [-.55, .75], [0, 1], [.55, .75], [1, 0], [.45, -.45], [-.45, -.45]], m = sec.length;
  for (let a = 0; a <= n; a++) {
    const t = a / n, p = c.getPoint(t), T = c.getTangent(t), O = V(...outDir(p, t)); O.addScaledVector(T, -O.dot(T)).normalize(); const S = T.clone().cross(O); if (o.twist) { const q = new THREE.Quaternion().setFromAxisAngle(T, o.twist * t); O.applyQuaternion(q); S.applyQuaternion(q); }
    const w = Math.max(width(t), .0004), h = Math.max(thick(t), .0003), k = typeof col === 'function' ? col(t, p) : col;
    for (let b = 0; b < m; b++) { const q = p.clone().addScaledVector(S, sec[b][0] * w).addScaledVector(O, sec[b][1] * h); g.v([q.x, q.y, q.z], [0, 1, 0], [b / m, t], k, typeof weights === 'function' ? weights(t, p) : weights, o.ow ?? 1); }
  }
  for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const q = s + a * m + b, r = s + a * m + (b + 1) % m; g.i.push(q, r, q + m, r, r + m, q + m); }
  for (let b = 1; b < m - 1; b++) { g.i.push(s, s + b + 1, s + b); const e = s + n * m; g.i.push(e, e + b, e + b + 1); }
  return g.weld(s);
}
const taper = (w, k = .55, p = .8) => t => w * (t < k ? lerp(.55, 1, Math.sin(t / k * Math.PI / 2)) : Math.pow(Math.max(0, 1 - (t - k) / (1 - k)), p));

/* ---------- rig: flat bones in character space, posed by targets ---------- */
const POSE0 = { hip: [0, 0, 0], hr: [0, 0, 0], sp: [0, 0, 0], hd: [0, 0, 0], hL: [.1, -.7, .35], hR: [-.1, -.7, .35], eL: [.6, -.7, -.5], eR: [-.6, -.7, -.5], fL: [.12, 0, .1], fR: [-.12, 0, -.1], aL: [0, 0], aR: [0, 0], kL: [.15, 0, 1], kR: [-.15, 0, 1], w: [0, 1, 0], wr: [0], g: [0, 0], fg: [.8, 1], root: [0, 0, 0] };
class Rig {
  constructor(B) {
    this.B = B; this.names = B.bones.map(b => b[0]); this.par = B.bones.map(b => b[1]); this.rest = B.bones.map(b => V(...b[2])); this.id = { ...B.id };
    this.chains = []; this.P = this.rest.map(p => p.clone()); this.Q = this.rest.map(() => new THREE.Quaternion());
    const d = (a, b) => this.rest[this.id[a]].distanceTo(this.rest[this.id[b]]);
    this.LU = d('upper_leg_l', 'lower_leg_l'); this.LL = d('lower_leg_l', 'foot_l'); this.L = this.LU + this.LL; this.AU = d('upper_arm_l', 'lower_arm_l'); this.AL = d('lower_arm_l', 'hand_l'); this.A = this.AU + this.AL;
    this.ank = this.rest[this.id.foot_l].y; this.lean = 0; this.scaleHead = 1;
  }
  chain(parent, pts, o = {}) { // spring chain; returns its bone indices (one per segment)
    const ids = []; let pb = typeof parent === 'string' ? this.id[parent] : parent;
    for (let i = 0; i < pts.length - 1; i++) { const k = this.names.length; this.names.push('c' + k); this.par.push(pb); this.rest.push(V(...pts[i])); this.P.push(V(...pts[i])); this.Q.push(new THREE.Quaternion()); ids.push(k); pb = k; }
    this.chains.push({ ids, root: typeof parent === 'string' ? this.id[parent] : parent, end: V(...pts[pts.length - 1]), stiff: o.stiff ?? .12, grav: o.grav ?? .004, drag: o.drag ?? .86, col: o.col || 0, wave: o.wave ?? .0012, base: o.base || 0, tail: null, prev: null, ph: Math.random() * 6 });
    return ids;
  }
  skeleton() {
    this.bones = this.rest.map(p => { const b = new THREE.Bone(); b.position.copy(p); return b; });
    this.skel = new THREE.Skeleton(this.bones, this.rest.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))); return this.skel;
  }
  fk(i, lq) { const p = this.par[i], Q = this.Q[p], P = this.P[p]; this.P[i].copy(this.rest[i]).sub(this.rest[p]).applyQuaternion(Q).add(P); this.Q[i].copy(Q); if (lq) this.Q[i].multiply(lq); }
  limb(i0, i1, i2, target, pole, l1, l2, restPole) {
    const A = this.P[i0], d = target.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * .9995; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } const mn = Math.abs(l1 - l2) + .02; if (L < mn) { d.setLength(mn); L = mn; }
    const dir = d.clone().normalize(), pp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pp.lengthSq() < 1e-6) pp.set(0, 0, 1).addScaledVector(dir, -dir.z); pp.normalize();
    const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca), mid = A.clone().addScaledVector(dir, l1 * ca).addScaledVector(pp, l1 * sa), end = A.clone().add(d);
    const n = dir.clone().cross(pp).normalize(), rn = restPole;
    const aim = (i, from, to, ra, rb) => { const y = to.clone().sub(from).normalize(), ry = this.rest[rb].clone().sub(this.rest[ra]).normalize(); this.Q[i].copy(basisQ(y, n)).multiply(basisQ(ry, rn).invert()); };
    aim(i0, A, mid, i0, i1); this.P[i1].copy(mid); aim(i1, mid, end, i1, i2); this.P[i2].copy(end); this.Q[i2].copy(this.Q[i1]);
  }
  pose(p) {
    const id = this.id, E = (e, k = 1) => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] * D2R * k, e[1] * D2R * k, e[2] * D2R * k, 'YXZ')), L = this.L, A = this.A;
    this.P[id.root].set(0, 0, 0); this.Q[id.root].identity(); const h = id.hips;
    this.P[h].copy(this.rest[h]).add(V(p.hip[0] * L, p.hip[1] * L, p.hip[2] * L)); this.Q[h].copy(E(p.hr));
    this.fk(id.spine, E(p.sp, .5)); this.fk(id.chest, E(p.sp, .5)); this.fk(id.neck); this.Q[id.neck].slerp(E(p.hd), .45); this.fk(id.head); this.Q[id.head].copy(E([p.hd[0], p.hd[1] + (this.look || 0), p.hd[2]]));
    const wd = V(...p.w).normalize();
    for (const s of ['_r', '_l']) {
      const l = s === '_l', sh = id['shoulder' + s], ua = id['upper_arm' + s], la = id['lower_arm' + s], ha = id['hand' + s], t = l ? p.hL : p.hR, raise = clamp((t[1] + .1) * .35 + .05, -.05, .42);
      this.fk(sh, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (l ? 1 : -1) * raise)); this.fk(ua);
      const tgt = V(t[0] * A, t[1] * A, t[2] * A).add(this.P[ua]); if (l && p.g[1] > 0) tgt.lerp(this.P[id.hand_r].clone().addScaledVector(wd, p.g[0]), p.g[1]);
      const e = l ? p.eL : p.eR; this.limb(ua, la, ha, tgt, V(...e), this.AU, this.AL, this['rn' + s] ||= this.rest[la].clone().sub(this.rest[ua]).cross(this.rest[ha].clone().sub(this.rest[la])).normalize().multiplyScalar(-1));
      this.fk(id['lower_arm_twist' + s]);
      // hand: fist axis follows the weapon in the grip hand
      const R = this.hr ||= {}; if (!R[s]) { const f = this.rest[id['middle_1' + s]].clone().sub(this.rest[ha]).normalize(), g = this.rest[id['index_1' + s]].clone().sub(this.rest[id['pinky_1' + s]]); g.addScaledVector(f, -g.dot(f)).normalize(); R[s] = { f, g }; }
      const { f, g } = R[s], hold = l ? p.g[1] : (p.fg[1] > .9 ? 1 : 0), fd = tgt.copy(this.P[ha]).sub(this.P[la]).normalize();
      if (hold > .5) { const ax = wd.clone(); let ff = fd.clone().addScaledVector(ax, -fd.dot(ax)); if (ff.lengthSq() < .05) ff.set(0, -1, 0).addScaledVector(ax, ax.y); ff.normalize(); this.Q[ha].copy(basisQ(ff, ax)).multiply(basisQ(f, g).invert()); }
      else { const gg = g.clone().applyQuaternion(this.Q[la]); this.Q[ha].copy(basisQ(fd, gg.addScaledVector(fd, -gg.dot(fd)).normalize())).multiply(basisQ(f, g).invert()); }
      const curl = l ? Math.max(p.fg[0], p.g[1]) : p.fg[1];
      for (const fn of ['index', 'middle', 'ring', 'pinky']) for (let k = 1; k < 4; k++) this.fk(id[fn + '_' + k + s], new THREE.Quaternion().setFromAxisAngle(g, (l ? -1 : 1) * curl * [1.25, 1.45, .9][k - 1]));
      const nn = f.clone().cross(g).multiplyScalar(l ? 1 : -1), th = [f.clone().multiplyScalar(.75).addScaledVector(nn, .65).addScaledVector(g, .15), f.clone().multiplyScalar(.45).addScaledVector(nn, .55).addScaledVector(g, -.6), f.clone().multiplyScalar(.1).addScaledVector(nn, .25).addScaledVector(g, -.95)];
      for (let k = 1; k < 4; k++) { const i = id['thumb_' + k + s]; this.fk(i); const r = k < 3 ? this.rest[id['thumb_' + (k + 1) + s]].clone().sub(this.rest[i]).normalize() : this.rest[i].clone().sub(this.rest[id['thumb_2' + s]]).normalize(); this.Q[i].copy(this.Q[ha]).multiply(new THREE.Quaternion().setFromUnitVectors(r, r.clone().lerp(th[k - 1].normalize(), curl).normalize())); }
    }
    for (const s of ['_l', '_r']) {
      const l = s === '_l', ul = id['upper_leg' + s], ll = id['lower_leg' + s], ft = id['foot' + s], f = l ? p.fL : p.fR, a = l ? p.aL : p.aR, k = V(...(l ? p.kL : p.kR)); this.fk(ul);
      const up = Math.max(0, f[1]), tgt = V(f[0] * L, up * L + this.ank + Math.max(0, Math.sin(Math.max(0, a[0]) * D2R)) * .12, f[2] * L);
      this.limb(ul, ll, ft, tgt, k, this.LU, this.LL, this['kn' + s] ||= this.rest[ft].clone().sub(this.rest[ul]).cross(V(0, 0, 1)).normalize());
      const yw = Math.atan2(k.x, Math.max(.2, k.z)) / D2R * .8; this.Q[ft].copy(E([a[0], yw + (a[1] || 0), 0])); this.fk(id['toes' + s]); if (f[1] <= 0 && a[0] > 0) this.Q[id['toes' + s]].copy(E([a[0] * .15, yw + (a[1] || 0), 0]));
    }
    this.wdir = wd;
  }
  // springs, in character space but with inertia taken from world motion
  springs(m, inv, time, wind = 1) {
    const cap = this.cap ||= [['upper_leg_l', 'lower_leg_l', .085], ['upper_leg_r', 'lower_leg_r', .085], ['lower_leg_l', 'foot_l', .07], ['lower_leg_r', 'foot_r', .07]], t = V(), g = (this.B.girth || 1);
    for (const c of this.chains) {
      const n = c.ids.length; if (!c.tail) { c.tail = []; c.prev = []; for (let k = 0; k < n; k++) { c.tail.push(V(0, 0, 0)); c.prev.push(V(0, 0, 0)); } c.fresh = 1; }
      for (let k = 0; k < n; k++) {
        const i = c.ids[k], rn = k < n - 1 ? this.rest[c.ids[k + 1]] : c.end, r = rn.clone().sub(this.rest[i]), len = r.length(); this.fk(i); const want = r.clone().applyQuaternion(this.Q[i]).normalize(), o = this.P[i];
        if (c.fresh) { t.copy(o).addScaledVector(want, len).applyMatrix4(m); c.tail[k].copy(t); c.prev[k].copy(t); }
        const cur = c.tail[k].clone().applyMatrix4(inv), pre = c.prev[k].clone().applyMatrix4(inv), nx = cur.clone().add(cur.clone().sub(pre).multiplyScalar(c.drag).clampLength(0, .16)).addScaledVector(want, (k < c.base ? .9 : c.stiff) * len); nx.y -= c.grav; nx.z -= c.wave * wind * (1 + Math.sin(time * 3.1 + c.ph + k)) * 1.2; nx.x += Math.sin(time * 2.3 + c.ph + k * .8) * c.wave * wind;
        const d = nx.clone().sub(o); if (d.lengthSq() < 1e-8) d.copy(want); d.setLength(len); nx.copy(o).add(d);
        if (c.col) for (const [a, b, rad] of cap) { const A = this.P[this.id[a]], Bp = this.P[this.id[b]], ab = Bp.clone().sub(A), q = clamp(nx.clone().sub(A).dot(ab) / ab.lengthSq()), cp = A.clone().addScaledVector(ab, q), e = nx.clone().sub(cp), R = rad * c.col * g; if (e.lengthSq() < R * R) { e.setLength(R); nx.copy(cp).add(e); } }
        if (nx.y < .02) nx.y = .02; d.copy(nx).sub(o).normalize(); const an = d.angleTo(want), mx = k < c.base ? .35 : k ? .62 : .95; if (an > mx) d.lerp(want, 1 - mx / an).normalize(); d.setLength(len); nx.copy(o).add(d);
        c.prev[k].copy(c.tail[k]); c.tail[k].copy(nx.clone().applyMatrix4(m)); this.Q[i].premultiply(new THREE.Quaternion().setFromUnitVectors(want, d.normalize()));
      }
      c.fresh = 0;
    }
  }
  apply() { for (let i = 0; i < this.bones.length; i++) { this.bones[i].position.copy(this.P[i]); this.bones[i].quaternion.copy(this.Q[i]); } }
}
const _x = V(), _z = V(), _m = new THREE.Matrix4();
function basisQ(y, n) { _z.copy(n).addScaledVector(y, -n.dot(y)).normalize(); _x.copy(y).cross(_z); _m.makeBasis(_x, y, _z); return new THREE.Quaternion().setFromRotationMatrix(_m); }
