// Exact mesh packing for the drivers. Every point is guessed from the triangles already next to it, and only the miss is stored.
// Whole numbers go in and the same whole numbers come out, so a packed driver is the same driver.
const uz = z => (z >>> 1 ^ -(z & 1));
function adj(I, n) { const m = I.length, head = new Int32Array(n + 1), at = new Int32Array(m); for (let i = 0; i < m; i++) head[I[i] + 1]++; for (let i = 0; i < n; i++) head[i + 1] += head[i]; const f = head.slice(0, n); for (let i = 0; i < m; i++) at[f[I[i]]++] = i; return { head, at }; }
// the third corner across edge a-b, if it is known before v
function across(I, A, a, b, t, v) { for (let k = A.head[a]; k < A.head[a + 1]; k++) { const u = (A.at[k] / 3 | 0) * 3; if (u === t) continue; const x = I[u], y = I[u + 1], z = I[u + 2], o = x !== a && x !== b ? x : y !== a && y !== b ? y : z; if (o < v && (x === b || y === b || z === b)) return o; } return -1; }
const G = new Int32Array(3), cl = (x, m) => x < 0 ? 0 : x > m ? m : x;
// guess point v of P (k numbers each) into G; returns a known neighbour or -1
function guess(I, A, P, k, v) {
  let g = 0, e = -1; G[0] = G[1] = G[2] = 0;
  for (let q = A.head[v]; q < A.head[v + 1]; q++) { const c = A.at[q], t = (c / 3 | 0) * 3, j = c - t, a = I[t + (j + 1) % 3], b = I[t + (j + 2) % 3]; if (e < 0) { if (a < v) e = a; else if (b < v) e = b; } if (g < 4 && a < v && b < v) { const o = across(I, A, a, b, t, v); if (o >= 0) { for (let i = 0; i < k; i++) G[i] += P[a * k + i] + P[b * k + i] - P[o * k + i]; g++; } } }
  if (g) for (let i = 0; i < k; i++) G[i] = cl(Math.round(G[i] / g), 65535); else { const f = e >= 0 ? e : v - 1; if (f >= 0) for (let i = 0; i < k; i++) G[i] = P[f * k + i]; } return e;
}
// smooth directions worked out from the shape itself
function shape(I, n, p, ext) { const S = new Float64Array(n * 3), [X, Y, Z] = ext; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = (p[b] - p[a]) * X, uy = (p[b + 1] - p[a + 1]) * Y, uz = (p[b + 2] - p[a + 2]) * Z, vx = (p[c] - p[a]) * X, vy = (p[c + 1] - p[a + 1]) * Y, vz = (p[c + 2] - p[a + 2]) * Z, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { S[q] += x; S[q + 1] += y; S[q + 2] += z; } } const R = new Int8Array(n * 3); for (let i = 0; i < n * 3; i += 3) { const l = Math.sqrt(S[i] * S[i] + S[i + 1] * S[i + 1] + S[i + 2] * S[i + 2]) || 1; for (let k = 0; k < 3; k++) R[i + k] = Math.round(S[i + k] / l * 127); } return R; }
const near = (I, A, v) => { for (let q = A.head[v]; q < A.head[v + 1]; q++) { const c = A.at[q], t = (c / 3 | 0) * 3, j = c - t, a = I[t + (j + 1) % 3], b = I[t + (j + 2) % 3]; if (a < v) return a; if (b < v) return b; } return -1; };
// streams: triangles, repeats, places, skin, colours, directions, map places
export function unpackMesh(B, M) {
  const n = M.n, t = M.t * 3, ext = [0, 1, 2].map(k => M.hi[k] - M.lo[k]); let o = 0; const by = m => B.subarray(o, o += m);
  const I = new Uint32Array(t); { const a = by(t), b = by(t), e = by(t); let hi = 0; for (let i = 0; i < t; i++) { const x = hi - (a[i] | b[i] << 8 | e[i] << 16); I[i] = x; if (x === hi) hi++; } }
  const ga = by(n), gb = by(n); let u = 0; for (let v = 0; v < n; v++) if (!ga[v] && !gb[v]) u++; const L = [by(u), by(u), by(u)], H = [by(u), by(u), by(u)], J = [0, 1, 2, 3, 4, 5, 6, 7].map(() => by(u));
  const A = adj(I, n), E = new Int32Array(n), p = new Uint16Array(n * 3), j = new Uint8Array(n * 4), w = new Uint8Array(n * 4);
  for (let v = 0, s = 0; v < n; v++) { const g = ga[v] | gb[v] << 8; if (g) { E[v] = near(I, A, v); const q = v - g; for (let k = 0; k < 3; k++) p[v * 3 + k] = p[q * 3 + k]; for (let k = 0; k < 4; k++) { j[v * 4 + k] = j[q * 4 + k]; w[v * 4 + k] = w[q * 4 + k]; } continue; }
    const e = E[v] = guess(I, A, p, 3, v), f = e >= 0 ? e : v - 1; for (let k = 0; k < 3; k++) p[v * 3 + k] = G[k] + uz(L[k][s] | H[k][s] << 8); for (let k = 0; k < 4; k++) { j[v * 4 + k] = J[k][s] + (f < 0 ? 0 : j[f * 4 + k]); w[v * 4 + k] = J[k + 4][s] + (f < 0 ? 0 : w[f * 4 + k]); } s++; }
  const c = new Uint8Array(n * 5); for (let k = 0; k < 5; k++) { const a = by(n); let x = 0; for (let v = 0; v < n; v++) c[v * 5 + k] = x = x + a[v] & 255; }
  const nr = new Int8Array(n * 3), Y = by(32), R = shape(I, n, p, ext), at = new Int32Array(33); for (let v = 0; v < n; v++) at[(c[v * 5 + 4] & 31) + 1]++; for (let i = 0; i < 32; i++) at[i + 1] += at[i];
  const N = [by(n), by(n), by(n)]; for (let v = 0; v < n; v++) { const q = c[v * 5 + 4] & 31, i = at[q]++, y = Y[q], f = y === 0 || E[v] < 0 ? v - 1 : E[v]; for (let k = 0; k < 3; k++) nr[v * 3 + k] = uz(N[k][i]) + (y === 2 ? R[v * 3 + k] : f < 0 ? 0 : nr[f * 3 + k]); }
  let uv = null; if (M.uv) { const a = [by(n), by(n)], b = [by(n), by(n)]; uv = new Uint16Array(n * 2); for (let v = 0; v < n; v++) { guess(I, A, uv, 2, v); for (let k = 0; k < 2; k++) uv[v * 2 + k] = G[k] + uz(a[k][v] | b[k][v] << 8); } }
  return { I, p, nr: new Uint8Array(nr.buffer), c, j, w, uv, end: o };
}
