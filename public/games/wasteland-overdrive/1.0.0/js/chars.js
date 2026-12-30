// Drivers: solid figures. The height field of each figure was sculpted offline from the concept art
// (silhouette inflated, then form, folds, plates and seams from a depth network and the ink lines).
import * as THREE from 'three';
import { CHARS } from './chardata.js';
import { tex, texReady, sculpt, Q, NOISE } from './gfx.js';
export const T = { value: 0 };
const cache = {}, field = {}, D = { rep: 0, data: 1 };
export const pixels = async url => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; };
export async function charReady(id) { field[id] ||= pixels(`chars/${id}_h.png`).then(f => field[id] = f); await Promise.all([field[id], texReady(tex(`chars/${id}.webp`, { rep: 0 })), texReady(tex(`chars/${id}_n.webp`, D)), texReady(tex(`chars/${id}_o.webp`, D))]); await field[id]; }
export const charDrop = id => ['.webp', '_n.webp', '_o.webp'].forEach((e, i) => tex(`chars/${id}${e}`, i ? D : { rep: 0 }).dispose());
function geo(id, step, cut) {
  const k = id + step + cut; if (cache[k]) return cache[k]; const c = CHARS[id], F = field[id], W = F.w / 2, H = F.h, S = c.height, nx = Math.floor(W / step), ny = Math.floor(H * cut / step), P = [], U = [], I = [];
  const at = (s, x, y) => { x = Math.min(W - 1, Math.max(0, x | 0)); y = Math.min(H - 1, Math.max(0, y | 0)); return F.d[(y * F.w + x + s * W) * 4]; };
  for (const side of [0, 1]) { const base = P.length / 3, zz = []; const id2 = (i, j) => base + j * (nx + 1) + i;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny * cut, x = u * W, y = v * H, z = (at(side, x, y) * 2 + at(side, x - 1, y) + at(side, x + 1, y) + at(side, x, y - 1) + at(side, x, y + 1)) / 6 / 255 * c.zm * S; zz.push(z); P.push((u - c.cx) * c.aspect * S, (1 - v) * S, side ? -z : z); U.push(u * .5 + side * .5, 1 - v); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id2(i, j), b = id2(i + 1, j), e = id2(i + 1, j + 1), f = id2(i, j + 1); if (zz[a - base] + zz[b - base] + zz[e - base] + zz[f - base] <= 0) continue; if (!side) I.push(a, f, e, a, e, b); else I.push(a, e, f, a, b, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return cache[k] = g;
}
export function makeChar(id, o = {}) {
  // cloth weave, skin grain and grime at the scale the eye expects up close
  const near = s => { s.vertexShader = 'varying vec3 vCp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCp=position;'); s.fragmentShader = NOISE + 'varying vec3 vCp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { float nk=smoothstep(12.,3.,length(vViewPosition)); vec2 q=vCp.xy; float f=nf(q*90.), h=nf(q*24.+4.), l=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb*=1.+((f-.5)*.34+(h-.5)*.22)*nk; diffuseColor.rgb*=1.-.35*smoothstep(.52,.75,nf(q*vec2(5.,3.)))*smoothstep(.9,.0,vCp.y); }`).replace('#include <clearcoat_normal_fragment_begin>', ` { float nk=smoothstep(9.,2.5,length(vViewPosition)); if(nk>0.){ vec2 q=vCp.xy*110.; float a=nn(q)+.6*nn(q*.37), dx=nn(q+vec2(.5,0.))+.6*nn((q+vec2(.5,0.))*.37)-a, dy=nn(q+vec2(0.,.5))+.6*nn((q+vec2(0.,.5))*.37)-a; normal=normalize(normal-(viewMatrix*vec4(dx,dy,0.,0.)).xyz*nk*.32); } }\n#include <clearcoat_normal_fragment_begin>`); };
  const m = sculpt({ map: tex(`chars/${id}.webp`, { rep: 0 }), nrm: tex(`chars/${id}_n.webp`, D), orm: tex(`chars/${id}_o.webp`, D), alphaTest: .5, side: THREE.DoubleSide, glow: 3 }), sp = m.userData.patch; m.onBeforeCompile = s => { sp(s); near(s); }; m.customProgramCacheKey = () => 'chs';
  if (!o.still) m.onBeforeCompile = s => { sp(s); near(s); s.uniforms.uT = T; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float hh=smoothstep(.5,1.5,position.y), br=sin(uT*1.7), sw=smoothstep(.0,1.,position.y); float an=sin(uT*.42)*.05*hh; float cs=cos(an), sn=sin(an); transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz; transformed.x+=sin(uT*.85)*.016*sw*sw; transformed.z*=1.+br*.035*smoothstep(.9,1.2,position.y)*(1.-smoothstep(1.4,1.55,position.y)); transformed.y+=br*.006*hh; transformed.x+=sin(uT*1.7+1.)*.007*smoothstep(.22,.5,abs(position.x))*hh; float hd=smoothstep(.86,.90,position.y/${CHARS[id].height.toFixed(2)}); float ha=(sin(uT*.31)*.16+sin(uT*.77)*.05)*hd; cs=cos(ha); sn=sin(ha); transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;`); };
  if (!o.still) m.customProgramCacheKey = () => 'ch' + id;
  const g = new THREE.Mesh(geo(id, o.step || (Q.level > 1 ? 1 : 1.5), o.cut || 1), m); g.castShadow = g.receiveShadow = true; g.userData.h = CHARS[id].height; return g;
}
