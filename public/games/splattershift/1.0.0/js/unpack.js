// Exact model packing. Every number is guessed from the triangles and points already read, and only the miss is stored.
// Whole numbers go in and the same whole numbers come out, so a packed model is the same model.
const uz = z => (z >>> 1 ^ -(z & 1));
export function adj(I, n) { const m = I.length, head = new Int32Array(n + 1), at = new Int32Array(m); for (let i = 0; i < m; i++) head[I[i] + 1]++; for (let i = 0; i < n; i++) head[i + 1] += head[i]; const f = head.slice(0, n); for (let i = 0; i < m; i++) at[f[I[i]]++] = i; return { head, at }; }
// the third corner across edge a-b, if it is known before v
function across(I, A, a, b, t, v) { for (let k = A.head[a]; k < A.head[a + 1]; k++) { const u = (A.at[k] / 3 | 0) * 3; if (u === t) continue; const x = I[u], y = I[u + 1], z = I[u + 2], o = x !== a && x !== b ? x : y !== a && y !== b ? y : z; if (o < v && (x === b || y === b || z === b)) return o; } return -1; }
export const G = new Int32Array(3); const cl = (x, m) => x < 0 ? 0 : x > m ? m : x;
// guess point v of P (k numbers each) into G; returns a known neighbour or -1
export function guess(I, A, P, k, v) {
  let g = 0, e = -1; G[0] = G[1] = G[2] = 0;
  for (let q = A.head[v]; q < A.head[v + 1]; q++) { const c = A.at[q], t = (c / 3 | 0) * 3, j = c - t, a = I[t + (j + 1) % 3], b = I[t + (j + 2) % 3]; if (e < 0) { if (a < v) e = a; else if (b < v) e = b; } if (g < 4 && a < v && b < v) { const o = across(I, A, a, b, t, v); if (o >= 0) { for (let i = 0; i < k; i++) G[i] += P[a * k + i] + P[b * k + i] - P[o * k + i]; g++; } } }
  if (g) for (let i = 0; i < k; i++) G[i] = cl(Math.round(G[i] / g), 65535); else { const f = e >= 0 ? e : v - 1; if (f >= 0) for (let i = 0; i < k; i++) G[i] = P[f * k + i]; } return e;
}
export const near = (I, A, v) => { for (let q = A.head[v]; q < A.head[v + 1]; q++) { const c = A.at[q], t = (c / 3 | 0) * 3, j = c - t, a = I[t + (j + 1) % 3], b = I[t + (j + 2) % 3]; if (a < v) return a; if (b < v) return b; } return -1; };
// smooth directions worked out from the shape itself; r points at the first point in the same place
export function shape(I, n, p, r, X, Y, Z) { const S = new Float64Array(n * 3), R = new Int8Array(n * 3); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = (p[b] - p[a]) * X, uy = (p[b + 1] - p[a + 1]) * Y, uz = (p[b + 2] - p[a + 2]) * Z, vx = (p[c] - p[a]) * X, vy = (p[c + 1] - p[a + 1]) * Y, vz = (p[c + 2] - p[a + 2]) * Z, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const q = r[I[i + k]] * 3; S[q] += x; S[q + 1] += y; S[q + 2] += z; } } for (let v = 0; v < n; v++) { const i = r[v] * 3, l = Math.sqrt(S[i] * S[i] + S[i + 1] * S[i + 1] + S[i + 2] * S[i + 2]) || 1; for (let k = 0; k < 3; k++) R[v * 3 + k] = Math.round(S[i + k] / l * 127); } return R; }
// streams: header, triangles, repeats, places, map places, then one line per small number with the way it was guessed
export function unpack(B) {
  const dv = new DataView(B.buffer, B.byteOffset), n = dv.getUint32(0, true), t = dv.getUint32(4, true) * 3, X = dv.getFloat64(8, true), Y = dv.getFloat64(16, true), Z = dv.getFloat64(24, true), M = B.subarray(32, 40); let o = 40; const by = m => B.subarray(o, o += m);
  const i = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); { const a = by(t), b = by(t), e = n > 65535 && by(t); let hi = 0; for (let k = 0; k < t; k++) { const x = hi - (a[k] | b[k] << 8 | (e ? e[k] << 16 : 0)); i[k] = x; if (x === hi) hi++; } }
  const ga = by(n), gb = by(n), A = adj(i, n), E = new Int32Array(n), D = new Int32Array(n), r = new Int32Array(n), p = new Uint16Array(n * 3), u = new Uint16Array(n * 2); let c = 0; for (let v = 0; v < n; v++) if (!ga[v] && !gb[v]) c++; const L = [by(c), by(c), by(c)], H = [by(c), by(c), by(c)];
  for (let v = 0, s = 0; v < n; v++) { const g = ga[v] | gb[v] << 8; if (g) { const q = D[v] = v - g; E[v] = near(i, A, v); r[v] = r[q]; for (let k = 0; k < 3; k++) p[v * 3 + k] = p[q * 3 + k]; continue; } D[v] = -1; r[v] = v; E[v] = guess(i, A, p, 3, v); for (let k = 0; k < 3; k++) p[v * 3 + k] = G[k] + uz(L[k][s] | H[k][s] << 8); s++; }
  { const a = [by(n), by(n)], b = [by(n), by(n)]; for (let v = 0; v < n; v++) { guess(i, A, u, 2, v); for (let k = 0; k < 2; k++) u[v * 2 + k] = G[k] + uz(a[k][v] | b[k][v] << 8); } }
  const S = shape(i, n, p, r, X, Y, Z), N = new Int8Array(n * 4), w = new Uint8Array(n * 4);
  for (let k = 0; k < 8; k++) { const y = M[k], s = by(n), T = k < 4 ? N : w, q = k & 3; for (let v = 0; v < n; v++) { const f = y === 0 ? v - 1 : y === 2 && D[v] >= 0 ? D[v] : E[v] >= 0 ? E[v] : v - 1; T[v * 4 + q] = uz(s[v]) + (y === 3 ? S[v * 3 + q] : f < 0 ? 0 : T[f * 4 + q]); } }
  return { n, p, N, w, u, i, r, end: o };
}
