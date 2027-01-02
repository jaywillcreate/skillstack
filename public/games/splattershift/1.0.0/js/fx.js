// Flying bits, splats, puffs, tracers and comic words.
import * as T from 'three';
import { B, Inst, rng, TAU, cell, atlas, U, NOISE } from './kit.js';
const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), Eu = new T.Euler(), rr = (a, b) => a + Math.random() * (b - a), C = new T.Color();
const geo = f => { const b = new B(); b.shade = () => {}; f(b); return b.done(); };
class Pool {
  constructor(g, built, n, o = {}) { this.i = new Inst(built, n, { color: true, ...o }); g.add(this.i.g); this.a = []; this.n = n; this.o = o; }
  add(p) { if (this.a.length >= this.n) this.a.shift(); this.a.push(p); return p; }
}
// drawn smoke, fire, flashes and shock rings: flat cards whose picture is painted by the shader
const BF = `varying vec2 q;varying vec3 c;varying float f,sd,ty;uniform vec3 sky;${NOISE}
void main(){float r=length(q);if(ty<.5){ // smoke
  vec2 p=q*1.25;float n=fb(vec3(p*1.5+sd*7.,sd+f*1.1));float e=1.-length(p*vec2(1.,1.06))+(n-.5)*.95;float er=(1.-f);float th=.12+smoothstep(.45,1.,er)*.75;float a=smoothstep(th,th+.03,e);if(a<.02)discard;float ink=1.-smoothstep(th+.035,th+.085,e);
  float l=e+p.y*.45+p.x*.2+(fb(vec3(p*2.6+sd*3.,f*2.))-.5)*.9;vec3 k=c*(.62+.3*step(.42,l)+.28*step(.72,l));k=mix(k,c*.16,ink*.85);gl_FragColor=vec4(k,a*(.93-.35*er));}
 else if(ty<1.5){ // fire
  vec2 p=q;p.y+=.25;float er=1.-f;float n=fb(vec3(p.x*2.2+sd*5.,p.y*1.6-sd*3.-er*3.2,sd*9.));float w=mix(.78,.1,smoothstep(-.7,1.15,p.y));float e=w-abs(p.x+(n-.5)*.75*(p.y+.9))*.95+(n-.5)*.8;e-=smoothstep(-.45,-.95,p.y)*1.2;e-=er*er*.75;if(e<.0)discard;vec3 k=mix(c*.5,c,step(.1,e));k=mix(k,mix(c,vec3(1.,.9,.35),.6)*1.35,step(.27,e));k=mix(k,vec3(1.5,1.4,.95),step(.5,e));k=mix(vec3(.14,.04,.02),k,smoothstep(.02,.05,e));gl_FragColor=vec4(k*1.25,1.);}
 else if(ty<2.5){ // shock ring
  float er=1.-f;float R=.25+.72*pow(er,.5);float w=.13*f+.015;float e=w-abs(r-R)+(fb(vec3(q*3.,sd))-.5)*.07;if(e<0.)discard;gl_FragColor=vec4(mix(c*.3,c*1.5,smoothstep(.01,.03,e)),f*.95);}
 else { // flash star
  float an=atan(q.y,q.x)+sd*6.;float s=.38+.62*pow(abs(sin(an*3.5)),5.);float e=s*(.35+.65*f)-r;if(e<0.)discard;gl_FragColor=vec4(mix(c,vec3(2.2,2.1,1.7),step(.16,e)),1.);}
 #include <colorspace_fragment>
}`;
class Cards {
  constructor(g, n) { this.n = n; this.a = []; const b = new T.InstancedBufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); b.setIndex([0, 1, 2, 0, 2, 3]); const A = k => { const x = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); b.setAttribute(k, x); return x; }; this.p = A('iP'); this.c = A('iC'); this.x = A('iX'); b.instanceCount = 0; this.g = b;
    this.m = new T.Mesh(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sky: U.uSkH }, vertexShader: 'attribute vec4 iP,iC,iX;varying vec2 q;varying vec3 c;varying float f,sd,ty;void main(){q=position.xy;c=iC.rgb;f=iC.w;sd=iX.x;ty=iX.y;float a=iX.z,s=iP.w;vec2 k=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;if(ty>1.5&&ty<2.5){gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+vec3(position.x,0.,position.y)*s,1.);}else{vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=k*(ty>.5&&ty<1.5?vec2(.8,1.25):vec2(1.));v.z+=s*.35;gl_Position=projectionMatrix*v;}}', fragmentShader: BF })); this.m.frustumCulled = false; this.m.renderOrder = 8; g.add(this.m); }
  add(p) { if (this.a.length >= this.n) this.a.shift(); this.a.push(p); }
  step(dt, cam) { const a = this.a; let w = 0; for (const p of a) { p.t -= dt; if (p.t <= 0) continue; a[w++] = p; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.max(0, 1 - (p.ty == 1 ? 1.2 : 2) * dt)); p.z = cam ? p.p.distanceToSquared(cam.position) : 0; } a.length = w; a.sort((x, y) => y.z - x.z); for (let i = 0; i < w; i++) { const p = a[i], f = p.t / p.T, s = p.s * (p.ty == 0 ? .55 + .75 * Math.sqrt(1 - f) + .1 : p.ty == 1 ? .6 + .5 * Math.sin(Math.min(1, (1 - f) * 2.2) * 1.57) : 1); this.p.array.set([p.p.x, p.p.y, p.p.z, s], i * 4); this.c.array.set([p.c.r, p.c.g, p.c.b, f], i * 4); this.x.array.set([p.sd, p.ty, p.r || 0, 0], i * 4); } this.g.instanceCount = w; this.p.needsUpdate = this.c.needsUpdate = this.x.needsUpdate = true; }
  dispose() { this.g.dispose(); this.m.material.dispose(); }
}
export class FX {
  constructor(scene, ground, q = 1) {
    this.g = new T.Group(); scene.add(this.g); this.ground = ground; this.q = q; const k = Math.max(.4, q);
    this.glob = new Pool(this.g, geo(b => b.ball(.15, '#ffffff', { n: 9, n2: 7, sh: .25, e: .45, ow: .6 })), 260 * k | 0, { shadow: false });
    this.bit = new Pool(this.g, geo(b => b.box(.3, .12, .22, '#ffffff', { rd: .03 })), 120 * k | 0, { shadow: false });
    this.bone = new Pool(this.g, geo(b => { b.cyl(.045, .045, .4, '#efe3bd', { n: 6 }); for (const s of [1, -1]) { b.ball(.07, '#efe3bd', { p: [.035, s * .2, 0], n: 6 }); b.ball(.07, '#efe3bd', { p: [-.035, s * .2, 0], n: 6 }); } }), 60, { shadow: false });
    this.cards = new Cards(this.g, 460 * k | 0);
    this.spark = new Pool(this.g, geo(b => b.box(.05, .05, .6, '#ffffff', { e: 1, rd: 0, ow: 0 })), 160 * k | 0, { shadow: false, ink: false });
    const R = rng(3), pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; pts.push([Math.cos(a) * (i % 4 == 1 ? 1.15 + R() * .5 : .62 + R() * .2), Math.sin(a) * (i % 4 == 1 ? 1.15 + R() * .5 : .62 + R() * .2)]); }
    this.splat = new Pool(this.g, geo(b => { b.ext(pts, .03, '#ffffff', { r: [-1.57, 0, 0], sh: 1, ow: .35 }); b.ball([.25, .07, .18], '#ffffff', { p: [.2, .02, .15], n: 7, sh: 1, ow: 0 }); for (let i = 0; i < 5; i++) b.ball([.12, .03, .12], '#ffffff', { p: [Math.cos(i * 1.4) * 1.7, .01, Math.sin(i * 1.4) * 1.6], n: 7, sh: 1, ow: .3 }); }), 140 * k | 0, { shadow: false });
    this.words = []; this.wcache = {};
    for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); s.visible = false; s.renderOrder = 20; this.g.add(s); this.words.push({ s, t: 0 }); }
  }
  burst(p, v, n, col = '#86d420', k = 1) { n = Math.ceil(n * this.q); for (let i = 0; i < n; i++) this.glob.add({ p: p.clone().add(V.set(rr(-.3, .3), rr(0, .6), rr(-.3, .3))), v: new T.Vector3(v.x * rr(.2, .9) + rr(-6, 6) * k, rr(3, 10) * k + v.y, v.z * rr(.2, .9) + rr(-6, 6) * k), s: rr(.25, .85) * k, c: new T.Color(col).multiplyScalar(rr(.7, 1.25)), t: rr(1, 1.9), sp: Math.random() < .25 }); }
  bits(p, v, n, cols, k = 1) { for (let i = 0; i < n; i++) this.bit.add({ p: p.clone().add(V.set(rr(-.5, .5), rr(0, .8), rr(-.5, .5))), v: new T.Vector3(v.x * rr(.3, 1) + rr(-5, 5), rr(3, 9), v.z * rr(.3, 1) + rr(-5, 5)), r: new T.Vector3(rr(0, 6), rr(0, 6), 0), w: rr(-9, 9), s: rr(.6, 1.9) * k, c: new T.Color(cols[i % cols.length]), t: rr(.9, 1.7) }); }
  bones(p, v, n) { for (let i = 0; i < n; i++) this.bone.add({ p: p.clone(), v: new T.Vector3(v.x * rr(.3, 1) + rr(-5, 5), rr(4, 9), v.z * rr(.3, 1) + rr(-5, 5)), r: new T.Vector3(rr(0, 6), rr(0, 6), 0), w: rr(-9, 9), s: rr(.8, 1.5), c: new T.Color('#ffffff'), t: rr(1, 1.8) }); }
  smoke(p, n, col = '#8a8580', k = 1, up = 2, v) { n = Math.ceil(n * this.q * .75); for (let i = 0; i < n; i++) { const t = rr(.5, 1.05); this.cards.add({ ty: 0, sd: Math.random(), r: rr(-.7, .7), p: p.clone().add(V.set(rr(-.4, .4) * k, rr(-.1, .4) * k, rr(-.4, .4) * k)), v: new T.Vector3(rr(-1.4, 1.4) * k + (v ? v.x * .3 : 0), rr(.4, 1) * up, rr(-1.4, 1.4) * k + (v ? v.z * .3 : 0)), s: rr(.6, 1.15) * k, c: new T.Color(col).multiplyScalar(rr(.85, 1.15)), t, T: t }); } }
  flame(p, n, k = 1, v, cols = ['#ffb03a', '#ff8a26', '#f2601c']) { n = Math.ceil(n * this.q * .7); for (let i = 0; i < n; i++) { const t = rr(.25, .6); this.cards.add({ ty: 1, sd: Math.random(), r: rr(-.25, .25), p: p.clone().add(V.set(rr(-.3, .3) * k, rr(0, .35) * k, rr(-.3, .3) * k)), v: new T.Vector3((v ? v.x : 0) + rr(-1, 1) * k, (v ? v.y : 0) + rr(1, 3) * k, (v ? v.z : 0) + rr(-1, 1) * k), s: rr(.55, 1.05) * k, c: new T.Color(cols[Math.random() * cols.length | 0]), t, T: t }); } }
  ring(p, s, col = '#fff0c0', t = .5) { this.cards.add({ ty: 2, sd: Math.random(), p: p.clone(), v: new T.Vector3(), s, c: new T.Color(col), t, T: t }); }
  flash(p, s, col = '#ffd24a', t = .14) { this.cards.add({ ty: 3, sd: Math.random(), p: p.clone(), v: new T.Vector3(), s, c: new T.Color(col), t, T: t }); }
  sparks(p, n, v, col = '#ffd24a') { for (let i = 0; i < n * this.q; i++) this.spark.add({ p: p.clone(), v: new T.Vector3((v ? v.x * .6 : 0) + rr(-9, 9), rr(1, 9), (v ? v.z * .6 : 0) + rr(-9, 9)), s: rr(.5, 1.2), c: new T.Color(Math.random() < .4 ? '#fff2b0' : col), t: rr(.2, .5) }); }
  tracer(a, b, col = '#ffe27a') { const d = b.clone().sub(a), L = d.length(); this.spark.add({ p: a.clone().addScaledVector(d, .5), v: new T.Vector3(), q: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize()), L: L / .6, s: 1, c: new T.Color(col), t: .06 }); }
  bolt(a, b, col = '#8fe8ff') { let p = a.clone(); const n = 6; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V.set(rr(-.6, .6), rr(-.5, .6), rr(-.6, .6))); this.tracer(p, q, i % 2 ? col : '#ffffff'); this.spark.a.at(-1).t = .14; this.spark.a.at(-1).w = 2.4; p = q; } }
  mark(p, s, col = '#6fbf1c') { this.splat.add({ p: p.clone(), s, r: Math.random() * TAU, c: new T.Color(col).multiplyScalar(rr(.75, 1.1)), t: 14, g: 0 }); }
  boom(p, k = 1, goo) { this.flash(p, 3.4 * k, goo ? '#c8ff6a' : '#ffb03a', .16); this.ring(p, 6.5 * k, goo ? '#b8f060' : '#ffd890', .55); this.flame(p, 18, 2.2 * k, null, goo ? ['#d8ff8a', '#9be83a', '#5fb81c'] : undefined); this.smoke(p, 10, goo ? '#7fae3a' : '#4a4240', 1.8 * k, 5); this.sparks(p, 22); this.mark(p, 2.4 * k, goo ? '#7fd321' : '#2a2422'); }
  word(t, p, size = 1, col = '#ffd24a', edge = '#7a1f1c') {
    const k = t + col; const tex = this.wcache[k] ||= (() => { const c = document.createElement('canvas'); c.width = 384; c.height = 192; const g = c.getContext('2d'); g.translate(192, 100); g.rotate(-.08); g.fillStyle = edge; g.strokeStyle = '#130e0d'; g.lineWidth = 7; g.beginPath(); const R = rng(t.length * 7 + t.charCodeAt(0)); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 1 : .66 + R() * .12; g.lineTo(Math.cos(a) * 180 * r, Math.sin(a) * 88 * r); } g.closePath(); g.fill(); g.stroke(); let f = 92; g.font = `900 ${f}px SSX, Impact`; while (g.measureText(t).width > 250) g.font = `900 ${f -= 4}px SSX, Impact`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeText(t, 0, 4); g.fillStyle = col; g.fillText(t, 0, 4); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x; })();
    const w = this.words.reduce((a, b) => b.t < a.t ? b : a); w.s.material.map = tex; w.s.material.needsUpdate = true; w.s.position.copy(p); w.t = w.T = .75; w.k = size; w.s.visible = true; w.s.material.rotation = rr(-.2, .2);
  }
  clear() { this.cards.a.length = 0; for (const k of ['glob', 'bit', 'bone', 'spark', 'splat']) this[k].a.length = 0; }
  step(dt) {
    const phys = (P, tum) => { const I = P.i; I.begin(); let w = 0; for (const p of P.a) { p.t -= dt; if (p.t <= 0) continue; P.a[w++] = p; p.v.y -= 24 * dt; p.p.addScaledVector(p.v, dt); const gy = this.ground(p.p); if (p.p.y < gy + .06) { p.p.y = gy + .06; if (p.sp) { this.mark(p.p, p.s * .5, '#' + p.c.getHexString()); p.t = 0; continue; } p.v.y *= -.35; p.v.x *= .6; p.v.z *= .6; if (p.w) p.w *= .5; } const s = p.s * Math.min(1, p.t * 3); if (tum) { p.r.x += p.w * dt; p.r.y += p.w * .7 * dt; Q.setFromEuler(Eu.set(p.r.x, p.r.y, 0)); S.set(s, s, s); } else { Q.identity(); const sp = Math.min(1.35, 1 + p.v.length() * .02); S.set(s / Math.sqrt(sp), s * sp, s / Math.sqrt(sp)); } I.put(M.compose(p.p, Q, S), null, p.c); } P.a.length = w; I.end(); };
    phys(this.glob); phys(this.bit, 1); phys(this.bone, 1);
    this.cards.step(dt, this.cam);
    { const I = this.spark.i; I.begin(); let w = 0; const a = this.spark.a; for (const p of a) { p.t -= dt; if (p.t <= 0) continue; a[w++] = p; if (p.q) { I.put(M.compose(p.p, p.q, S.set(p.w || 1.3, p.w || 1.3, p.L)), null, p.c); continue; } p.v.y -= 20 * dt; p.p.addScaledVector(p.v, dt); Q.setFromUnitVectors(V.set(0, 0, 1), p.v.clone().normalize()); I.put(M.compose(p.p, Q, S.set(p.s, p.s, p.s * 1.3)), null, p.c); } a.length = w; I.end(); }
    { const I = this.splat.i; I.begin(); let w = 0; const a = this.splat.a; for (const p of a) { p.t -= dt; if (p.t <= 0) continue; a[w++] = p; p.g = Math.min(1, p.g + dt * 9); Q.setFromEuler(Eu.set(0, p.r, 0)); const s = p.s * p.g * Math.min(1, p.t); V.copy(p.p); V.y = this.ground(p.p) + .03; I.put(M.compose(V, Q, S.set(s, 1, s)), null, p.c); } a.length = w; I.end(); }
    for (const w of this.words) if (w.t > 0) { w.t -= dt; const f = 1 - w.t / w.T, s = w.k * (f < .16 ? f / .16 * 1.25 : 1.25 - Math.min(.25, (f - .16) * 2)); w.s.scale.set(3.4 * s, 1.7 * s, 1); w.s.position.y += dt * 2.2; w.s.material.opacity = Math.min(1, w.t * 5); if (w.t <= 0) w.s.visible = false; }
  }
  dispose() { this.g.removeFromParent(); this.cards.dispose(); for (const k of ['glob', 'bit', 'bone', 'spark', 'splat']) this[k].i.dispose(); for (const k in this.wcache) this.wcache[k].dispose(); }
}
export const shotGeo = {
  goo: () => geo(b => { b.ball(.3, '#a8f03a', { e: .5, sh: 1 }); b.ball(.16, '#d8ff8a', { p: [0, .05, -.35], e: .5 }); b.ball(.1, '#d8ff8a', { p: [.05, 0, -.6], e: .5 }); }),
  cleaver: () => geo(b => { b.cyl(.04, .04, .3, '#5a3a24', { p: [0, -.2, 0] }); b.box(.03, .4, .26, '#d0d4d6', { p: [0, .12, .08], sh: 1, rd: .01 }); }),
  paper: () => geo(b => { for (let i = 0; i < 3; i++) b.box(.4, .02, .3, '#f4eedc', { p: [i * .05, i * .07, 0], r: [.1, i * .3, .1], rd: 0 }); }),
  bowl: () => geo(b => { b.ball(.42, '#2b2a33', { sh: 1, n: 14, n2: 10 }); [[.08, .3], [-.08, .3], [0, .18]].forEach(([x, y]) => b.ball(.05, '#08070a', { p: [x, y, .33], n: 5, ow: 0 })); }),
  spark: () => geo(b => { b.ball(.16, '#fff2b0', { e: 1 }); for (let i = 0; i < 7; i++) b.spike([0, 0, 0], [Math.cos(i), Math.sin(i * 2.1), Math.sin(i)], .42, .05, i % 2 ? '#ffd24a' : '#ff8a2a', { e: 1 }); }),
  hook: () => geo(b => { b.tube([[0, .3, 0], [0, 0, 0], [.02, -.18, .1], [0, -.1, .24]], .05, '#a6a9ad', { sh: 1, tap: .4 }); b.cyl(.01, .01, 1, '#f0eee4', { p: [0, .75, 0], ow: .3 }); }),
  thorn: () => geo(b => { b.spike([0, 0, -.5], [0, 0, 1], 1.3, .14, '#dcc69a'); }),
  harpoon: () => geo(b => { b.cyl(.045, .045, 2, '#8a5a34', { r: [1.57, 0, 0] }); b.ext([[0, 0], [-.18, -.42], [0, -.28], [.18, -.42]], .06, '#c9ccd0', { p: [0, 0, 1.35], r: [1.57, 0, 0], sh: 1 }); }),
  rib: () => geo(b => b.tube([[-.35, 0, 0], [0, 0, .25], [.35, 0, 0]], .08, '#efe3bd', { tap: .3, sh: .5 })),
  scoop: () => geo(b => { b.cone(.24, .6, '#d49a4e', { p: [0, -.25, 0], r: [Math.PI, 0, 0], n: 9 }); b.ball(.3, '#f0a8c0', { p: [0, .15, 0], sh: 1 }); b.ball(.08, '#d9281f', { p: [0, .46, 0], sh: 1 }); }),
  bat: () => geo(b => { b.ball([.13, .12, .18], '#26232c'); for (const s of [1, -1]) { b.ext([[0, 0], [.35, .22], [.75, .1], [.6, -.06], [.42, .0], [.25, -.1]].map(([x, y]) => [x * s, y]), .03, '#3a3544', { r: [-1.2, 0, 0] }); b.ball(.03, '#ff4a3a', { p: [s * .05, .04, .16], e: 1, n: 5 }); } }),
};
