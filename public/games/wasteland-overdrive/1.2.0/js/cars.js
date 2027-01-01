// Cars: modelled machines. Panels cut out of a hull measured on the side views, with engines, cabins, lamps and running gear of their own.
// cars/<id>_g.br holds the full model, _l a light one for the rest of the field, _w* / _v* the wheels, packed by meshpack.js.
import * as THREE from 'three';
import { SHAPES, CARS } from './cardata.js';
import { tex, texReady, chamfer, Q, NOISE } from './gfx.js';
import { packed } from './chars.js';
import { unpackMesh } from './meshpack.js';
const META = { kage: { ex: [[1102, 360, .92]] }, skitch: { ex: [[1110, 820, .62]] }, jax: { ex: [[700, 1215, .28]] }, baron: { ex: [[1022, 82, 1.1]], up: 1 }, fang: { ex: [[1325, 785, .6]] }, ziggy: { ex: [[1290, 1132, 1.1]] }, gideon: { ex: [[1362, 342, .6]] }, vera: { ex: [[1054, 545, .98]], up: 1 }, elena: { ex: [[1306, 1242, .22]], prop: [712, 1212] }, silas: { ex: [[1262, 272, .28]] }, freya: { ex: [[1105, 700, .94]] }, roxy: { ex: [[772, 1048, .98]] } };
function unpack(raw, M) {
  const n = M.n, { I, p, nr, c, j, uv } = unpackMesh(raw, { ...M, uv: 1 });
  const P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = i % 3; P[i] = M.lo[k] + p[i] / 65535 * (M.hi[k] - M.lo[k]); }
  const C = new Uint8Array(n * 4), m = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) C[i * 4 + k] = c[i * 5 + k]; m[i * 4] = c[i * 5 + 4] & 31; m[i * 4 + 1] = (c[i * 5 + 4] >> 5) * 36; m[i * 4 + 2] = j[i * 4]; }
  const mk = ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', A.p); g.setAttribute('normal', A.n); g.setAttribute('uv', A.u); g.setAttribute('cc', A.c); g.setAttribute('mid', A.m); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.1; return g; }, A = { p: new THREE.BufferAttribute(P, 3), n: new THREE.BufferAttribute(new Int8Array(nr.buffer), 3, true), u: new THREE.BufferAttribute(uv, 2, true), c: new THREE.BufferAttribute(C, 4, true), m: new THREE.BufferAttribute(m, 4) };
  const S = [], H = []; for (let i = 0; i < I.length; i += 3) { const q = m[I[i] * 4]; (q === 5 || q === 13 ? H : S).push(I[i], I[i + 1], I[i + 2]); } return { solid: mk(S), over: H.length ? mk(H) : null };
}
const cache = {}, wait = {}, atlas = id => tex(`cars/${id}_a.webp`, { rep: 0 });
const key = (id, hd) => id + (hd && Q.level > 0 ? '' : '_l');
export async function carReady(id, hd) {
  const k = key(id, hd), M = CARS[id]; if (cache[k]) return; await (wait[k] ||= (async () => { const big = k === id, L = [packed(`cars/${id}_${big ? 'g' : 'l'}.br`), ...M.w.map((_, i) => packed(`cars/${id}_${big ? 'w' : 'v'}${i}.br`))]; if (M.atlas) await texReady(atlas(id)); const R = await Promise.all(L), W = big ? M.w : M.lw; cache[k] = { b: unpack(R[0], big ? M.g : M.l), w: W.map((q, i) => unpack(R[i + 1], q).solid) }; })()); delete wait[k];
}
export const carDrop = id => { const c = cache[id]; if (!c || Q.level < 1) return; c.b.solid.dispose(); c.b.over?.dispose(); c.w.forEach(g => g.dispose()); delete cache[id]; };
// Surfaces. Paint that lets go in ragged patches, steel under it, rust that starts in the corners, dark lines where panels meet, as on the sheets.
const HEAD = NOISE + `varying vec3 vR,vRn; varying vec4 vCc; varying vec3 vMi; uniform vec3 uDc; uniform float uDk,uGlow; vec2 cq; float kN,kB; float mk(float a){ return step(abs(vMi.x-a),.5); } bool isM(float a){ return abs(vMi.x-a)<.5; }
 vec2 pq(){ vec3 n=abs(vRn); return n.x>=n.y&&n.x>=n.z?vec2(vR.z,vR.y)+sign(vR.x)*3.:n.y>=n.z?vec2(vR.x,vR.z)+11.:vR.xy+23.; }
 float bH(vec2 q,float r){ if(isM(0.)||isM(1.)||isM(2.)) return (nn(q*46.)*.5+nn(q*130.)*.5)*(.10+r*1.0)+nn(q*7.)*.25; if(isM(6.)) return nn(q*120.)*.5+nn(q*260.)*.5; if(isM(8.)) return sin(q.x*900.)*sin(q.y*900.)*.3+nn(q*50.)*.7; if(isM(9.)) return nn(vec2(q.x*12.,q.y*170.)); if(isM(12.)) return nn(q*60.)*.6; if(isM(4.)) return nn(q*80.)*.5; return 0.; }
`, MATS = {};
function mat(id, over) {
  const low = Q.level < 1, k = id + !!over + low; if (MATS[k]) return MATS[k];
  const o = { roughness: 1, metalness: 1, side: THREE.DoubleSide }, m = new THREE.MeshStandardMaterial(over ? { ...o, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...(CARS[id].atlas ? { map: atlas(id) } : {}) } : o); if (m.map) m.map.flipY = false;
  m.userData.glow = { value: 2.1 }; m.onBeforeCompile = s => {
    s.uniforms.uDc = Q.dustC; s.uniforms.uDk = Q.dustK; s.uniforms.uGlow = m.userData.glow;
    s.vertexShader = 'attribute vec4 cc; attribute vec4 mid; varying vec3 vR,vRn; varying vec4 vCc; varying vec3 vMi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=position; vRn=normal; vCc=cc; vMi=vec3(mid.x,mid.y/255.,mid.z/255.);');
    s.fragmentShader = (low ? '#define LOW\n' : '') + HEAD + s.fragmentShader.replace('#include <map_fragment>', over && CARS[id].atlas ? 'if(isM(13.)){ vec4 sT=texture2D(map,vMapUv); if(sT.a<.02) discard; diffuseColor=vec4(sT.rgb,sT.a); }' : '').replace('#include <color_fragment>', `
  vec3 tint=${over ? 'vec3(1.)' : 'diffuseColor.rgb'};
  cq=pq(); float fw=length(fwidth(vR)); kN=smoothstep(.0060,.0016,fw); kB=smoothstep(.016,.005,fw); float aoV=clamp(vCc.a,.03,1.), ru=vMi.z, g=nf(cq*2.3), h=nf(cq*8.7+4.), f=nf(cq*37.+9.), W=smoothstep(.40,.80,vMi.y+(f-.5)*.34+(h-.5)*.2), cav=smoothstep(.26,.03,vMi.y);
  vec3 c=pow(clamp(vCc.rgb,0.,1.),vec3(2.2)), em=vec3(0.); float me=0., ro=.8, rs=0., al=1.;
  float met=mk(0.)+mk(1.)+mk(2.)+mk(3.), low=smoothstep(.75,.15,vR.y);
  if(met>.5){ float q=g*.50+h*.33+f*.17, t=q+(ru-.5)*.34+(1.-aoV)*.16+low*.05+cav*.10-W*.06; rs=smoothstep(.560,.585,t)*step(.01,ru); float rim=smoothstep(.545,.56,t)*(1.-smoothstep(.60,.66,t));
   vec3 rc=mix(vec3(.120,.060,.037),vec3(.058,.029,.019),smoothstep(.35,.7,nf(cq*13.+2.))); rc=mix(rc,vec3(.215,.105,.055),rim*.6+smoothstep(.62,.72,f)*.3); rc*=.72+.6*f;
   float sc=smoothstep(.87,.97,nn(vec2(cq.x*9.+cq.y*74.,cq.y*5.-cq.x*2.)))*kB, sd=smoothstep(.90,.98,nn(vec2(cq.x*58.-cq.y*23.,cq.y*4.+cq.x*3.)))*kB;
   if(isM(0.)){ c*=.84+.30*h; c=mix(c,c*1.32+.010,smoothstep(.50,.53,nf(cq*4.1+17.))*.55); c*=1.-.35*smoothstep(.55,.85,nn(vec2(cq.x*13.,cq.y*.8+4.)))*(1.-abs(vRn.y)); me=.35; ro=.40+.26*h; float ch=max(W*.95,(sc*.8+sd*.55)*smoothstep(.45,.6,g)); c=mix(c,vec3(.34,.335,.325)*(.7+.5*f),ch*.85); me=mix(me,1.,ch); ro=mix(ro,.34,ch); }
   else if(isM(3.)){ c*=.86+.26*h; me=1.; ro=.16+.24*smoothstep(.4,.7,h)+.12*f; rs*=.85; c=mix(c,c*1.25,W*.6); }
   else { c*=(.80+.36*h)*(isM(1.)?1.18:1.05); me=isM(1.)?1.:.8; ro=isM(1.)?.34+.26*h:.52+.25*h; float br=clamp(W*.9+(sc+sd)*.5,0.,1.); c=mix(c,c*1.7+.07,br); ro=mix(ro,.26,br*.8); }
   c=mix(c,rc,rs); me*=1.-rs*.9; ro=mix(ro,.90,rs); c*=1.-cav*.55; }
  else if(isM(4.)){ c*=.75+.5*f; ro=.86; c=mix(c,c*1.9+.012,W*.35); float mu=smoothstep(.42,.72,h*.6+f*.4+(1.-aoV)*.25); c=mix(c,uDc*.34,mu*.34*min(1.,uDk*2.+.4)); }
  else if(isM(6.)){ c*=.75+.45*h; ro=.52+.2*f; c=mix(c,c*1.8+.02,W*.4); } else if(isM(8.)){ c*=.72+.5*h; ro=.94; } else if(isM(9.)){ c*=.55+.8*nn(vec2(cq.x*9.,cq.y*110.)); ro=.72; }
  else if(isM(10.)){ c*=.8+.4*h; ro=.88; } else if(isM(11.)){ me=1.; ro=.3+.3*h; c*=.75+.4*h; c=mix(c,c*1.5+.03,W*.6); } else if(isM(12.)){ c*=.72+.45*h; c=mix(c,c*vec3(.55,.42,.30),smoothstep(.52,.75,g*.5+h*.5)); ro=.62; }
  else if(isM(7.)||isM(17.)){ float a=abs(fract(vR.x*30.)-.5)*2., b=abs(fract(vR.y*16.)-.5)*2.; float rb=(.35+.65*a*a)*(.75+.25*smoothstep(.1,.3,b)); em=c*rb*(isM(7.)?.95:.42); c*=.4; ro=.10; }
  else if(isM(14.)){ float rb=.65+.35*smoothstep(.15,.4,abs(fract(vR.y*34.)-.5)); em=c*rb*uGlow*.36; c*=.5; ro=.15; } else if(isM(15.)){ em=c*(1.15+.9*h); ro=.4; }
  else if(isM(16.)){ vec2 u=vec2(vR.x,vR.z)*8.2, v=abs(fract(u)-.5), w=abs(fract(u*vec2(6.,1.))-.5); float l=max(smoothstep(.455,.475,max(v.x,v.y)),smoothstep(.45,.49,w.x)*.35); c=mix(c*(.7+.6*nn(floor(u))),vec3(.42,.46,.50),l*.7); me=.4; ro=.16+l*.2; }
  else if(isM(5.)){ float di=smoothstep(.42,.75,g*.5+h*.3+f*.2+(1.-aoV)*.2); c=mix(c*.35,uDc*.30,di*.7); ro=mix(.06,.75,di); al=mix(.34,.72,di); float cr=smoothstep(.985,1.,1.-abs(nn(cq*3.1)-.5)*1.4)*kB; c+=cr*.25; al=max(al,cr*.8); }
  else if(isM(13.)){ float t=g*.45+h*.35+f*.20; al=1.-smoothstep(.60,.625,t+(1.-aoV)*.1); al*=.95; c=pow(clamp(diffuseColor.rgb,0.,1.),vec3(1.))*(.80+.34*h); ro=.55; }
  float up=max(vRn.y,0.), du=clamp(low*.55*(.5+h)+up*smoothstep(.46,.66,g*.6+h*.4)*.34,0.,1.)*min(1.,uDk*1.6)*(1.-mk(7.))*(1.-mk(5.))*(1.-mk(14.))*(1.-mk(17.))*(1.-mk(15.)); c=mix(c,uDc*(.34+.4*f),du*.62); me*=1.-du*.8; ro=mix(ro,.95,du); c*=mix(.42,1.,smoothstep(.02,.62,aoV)); diffuseColor.rgb=c*tint; em*=min(tint,vec3(1.)); if(!gl_FrontFacing&&met>.5) diffuseColor.rgb*=.35;`)
      .replace('#include <alphatest_fragment>', over ? (CARS[id].atlas ? 'diffuseColor.a=isM(13.)?diffuseColor.a*al:al;' : 'diffuseColor.a=al;') : '#include <alphatest_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;')
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('vec3 normal = normalize( vNormal );', 'vec3 normal = dot( vNormal, vNormal ) > 1e-8 ? normalize( vNormal ) : normalize( vViewPosition );'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef LOW
 if(kN>0.){ float e=.003, b0=bH(cq,rs), dx=bH(cq+vec2(e,0.),rs)-b0, dy=bH(cq+vec2(0.,e),rs)-b0; vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition); vec2 d1=dFdx(cq),d2=dFdy(cq); float de=d1.x*d2.y-d1.y*d2.x; if(abs(de)>1e-14){ vec3 U=p1*d2.y-p2*d1.y, V=p2*d1.x-p1*d2.x; U*=inversesqrt(dot(U,U)+1e-16); V*=inversesqrt(dot(V,V)+1e-16); normal=normalize(normal-(U*dx+V*dy)*sign(de)*kN*(met*(.22+rs*.75)+(1.-met)*.30)*min(aoV*2.,1.)); } }
#endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(2.2)); reflectedLight.indirectSpecular*=mix(.15,1.,smoothstep(.1,.8,aoV)); reflectedLight.indirectDiffuse*=aoV; reflectedLight.directSpecular*=mix(.3,1.,aoV);${over ? ' if(isM(5.)){ float fr=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),4.); diffuseColor.a=clamp(diffuseColor.a+fr*.6,0.,1.); }' : ''}`)
      .replace('#include <opaque_fragment>', 'outgoingLight=min(max(outgoingLight,vec3(0.)),vec3(9.));\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'car3' + !!over + low + !!CARS[id].atlas; return MATS[k] = m;
}
const ghostable = (m) => { const u = m.userData; m.userData = {}; const g = m.clone(); m.userData = g.userData = u; g.onBeforeCompile = m.onBeforeCompile; g.customProgramCacheKey = m.customProgramCacheKey; g.userData = { ...u, glow: { value: u.glow.value }, dents: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }; const f = m.onBeforeCompile; g.onBeforeCompile = s => { f(s); s.uniforms.uGlow = g.userData.glow; s.uniforms.uDn = { value: g.userData.dents }; s.vertexShader = 'uniform vec4 uDn[6];\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
 vec3 dnt=vec3(0.); for(int i=0;i<6;i++){ vec4 d=uDn[i]; if(d.w<=0.) continue; vec3 v=position-d.xyz; float l=length(v*vec3(1.,.8,1.)); float k=smoothstep(.75,.0,l)*d.w; if(k<=0.) continue; vec3 o=normalize(vec3(d.x*1.4,.12,d.z)); float cr=.72+.5*sin(position.y*23.+position.z*17.)*sin(position.x*19.+position.z*11.); dnt-=o*k*cr*1.15; objectNormal=normalize(objectNormal+v/max(l,.05)*k*2.6+o.zxy*sin(position.y*31.+position.z*27.+position.x*13.)*k*1.6); }`).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed+=dnt;'); }; return g; };
const spot = (id, q) => { const s = SHAPES[id]; return [q[2] || 0, (s.ground - q[1]) / s.ppm, s.dir * (s.cx - q[0]) / s.ppm]; };
function parts(id, hd) {
  const g = cache[key(id, hd)] || cache[id] || cache[id + '_l'], s = SHAPES[id], M = CARS[id], m = META[id], [lo, hi] = M.box;
  return { body: g.b.solid, over: g.b.over, lamps: M.lamps, wheels: g.w, axles: s.wheels.map((w, i) => { const p = spot(id, w); return { x: w[4] - w[3] / 2, y: w[2] / s.ppm, z: p[2], r: w[2] / s.ppm, g: M.wi[i], front: p[2] > 0 }; }), ex: m.ex.map(q => spot(id, q)), up: m.up, prop: m.prop && new THREE.Vector3(...spot(id, m.prop)), seat: M.seat, len: hi[2] - lo[2], wid: Math.max(...s.wheels.map(w => w[4])), hgt: hi[1], zc: (hi[2] + lo[2]) / 2 };
}
// plain hulls for the roadside, body and wheels in one buffer; only cars that are already loaded
const hk = {}; export function husks() { const L = []; for (const id in CARS) { if (!cache[id + '_l']) continue; if (!hk[id]) { const p = parts(id), P = [], N = [], U = [], add = (g, m) => { const h = g.toNonIndexed(), f = h.attributes; f.normal = new THREE.BufferAttribute(Float32Array.from({ length: f.normal.count * 3 }, (_, i) => f.normal.array[i] / 127), 3); h.deleteAttribute('cc'); h.deleteAttribute('mid'); if (m) h.applyMatrix4(m); P.push(h.attributes.position.array); N.push(h.attributes.normal.array); U.push(new Float32Array(h.attributes.position.count * 2)); }; add(p.body); p.axles.forEach((a, i) => { for (const s of [1, -1]) if ((i * 2 + s) % 3) add(p.wheels[a.g], new THREE.Matrix4().makeRotationZ(s * .18).setPosition(s * a.x, a.y - .1, a.z)); }); const g = hk[id] = new THREE.BufferGeometry(), J = A => { const o = new Float32Array(A.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of A) { o.set(a, i); i += a.length; } return o; }; g.setAttribute('position', new THREE.BufferAttribute(J(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(J(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(J(U), 2)); g.computeBoundingSphere(); } L.push(hk[id]); } return L.slice(0, 5); }
const haloT = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.07, 'rgba(255,255,255,.75)'); r.addColorStop(.22, 'rgba(255,255,255,.16)'); r.addColorStop(.55, 'rgba(255,255,255,.035)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'lighter'; r = g.createLinearGradient(0, 0, 128, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 63, 128, 2); return new THREE.CanvasTexture(c); };
let hT; const hM = {}; const haloM = col => hM[col] ||= new THREE.SpriteMaterial({ map: hT ||= haloT(), color: new THREE.Color(col).multiplyScalar(1.6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .8, fog: false }); export const haloLevel = k => { for (const c in hM) hM[c].opacity = k; };
export function makeCar(id, hd) {
  const p = parts(id, hd), g = new THREE.Group(), mt = ghostable(mat(id)), tilt = new THREE.Group(); g.add(tilt);
  const b = new THREE.Mesh(p.body, mt); b.castShadow = true; b.receiveShadow = true; tilt.add(b); if (p.over) { const o = new THREE.Mesh(p.over, mat(id, 1)); o.receiveShadow = true; o.renderOrder = 2; tilt.add(o); g.userData.over = o; } const wheels = [], halo = []; for (const [x, y, z, r, col] of p.lamps) { const h = new THREE.Sprite(haloM(col)); h.position.set(x, y, z + .03); h.scale.setScalar(r * 9); h.userData.s = r * 9; h.raycast = () => {}; tilt.add(h); halo.push(h); }
  for (const a of p.axles) for (const s of [1, -1]) { const h = new THREE.Group(), w = new THREE.Group(), q = new THREE.Mesh(p.wheels[a.g], mt); q.castShadow = true; q.receiveShadow = true; if (s < 0) q.rotation.y = Math.PI; w.add(q); h.position.set(s * a.x, a.y, a.z); h.add(w); g.add(h); wheels.push({ h, w, r: a.r, front: a.front, s, y: a.y }); }
  let prop; if (p.prop) { prop = new THREE.Group(); const bl = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(chamfer(.13, .82, .035, .012).translate(0, .46, 0), new THREE.MeshStandardMaterial({ color: '#7d8283', metalness: .8, roughness: .35 })), t = new THREE.Mesh(chamfer(.134, .14, .039, .012).translate(0, .84, 0), new THREE.MeshStandardMaterial({ color: '#e0a02a', roughness: .45 })); m.rotation.z = t.rotation.z = i * 2.0944; prop.add(m, t); } prop.position.copy(p.prop); tilt.add(prop); }
  return { g, tilt, wheels, prop, over: g.userData.over, mat: mt, p, id, halo };
}
