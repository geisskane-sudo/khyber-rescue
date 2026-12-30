// A small workshop for solid shapes. Parts are added one after another, each with its own colour and stuff, and baked into
// one mesh, so that a whole rifle or a man's whole kit is drawn as a single piece. Normals are worked out here.
import { MeshBuilder } from './gl';

export type V = [number, number, number];
/** red, green, blue, and what it is made of (see STUFF). Below 0: takes the colour and stuff given when it is drawn, times this one */
export type Col = [number, number, number, number];
/** what the shader knows how to draw */
export const STUFF = { cloth: 0, camo: 1, glow: 2, steel: 3, skin: 4, poly: 5, glass: 6 };
export const TINT: Col = [1, 1, 1, -1], shade = (k: number): Col => [k, k, k, -1];
type Paint = Col | ((p: V) => Col);
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  mesh = new MeshBuilder(10);
  /** `fine`: for a man close by; otherwise small parts are left out and round things have fewer sides */
  constructor(readonly fine: boolean) {}
  private n(k: number) { return this.fine ? k : Math.max(5, Math.round(k * 0.45)); }
  /** any solid: corners and triangles. Edges flatter than `crease` (as a cosine) are smoothed over */
  solid(P: V[], T: number[], col: Paint, crease = 0.6) {
    const key = P.map(p => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`), F: { n: V; u: V; t: number[] }[] = []; let vol = 0;
    for (let i = 0; i < T.length; i += 3) { const t = [T[i], T[i + 1], T[i + 2]], n = crs(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); if (Math.hypot(...n) < 1e-12) continue; vol += dot(P[t[0]], n); F.push({ n, u: nrm(n), t }); }
    if (vol < 0) for (const f of F) { f.n = [-f.n[0], -f.n[1], -f.n[2]]; f.u = [-f.u[0], -f.u[1], -f.u[2]]; f.t.reverse(); }
    const at = new Map<string, typeof F>(), made = new Map<string, number>(); for (const f of F) for (const i of f.t) { const l = at.get(key[i]); if (l) l.push(f); else at.set(key[i], [f]); }
    for (const f of F) { const id = f.t.map(i => { const s: V = [0, 0, 0]; for (const g of at.get(key[i])!) if (dot(g.u, f.u) > crease) { s[0] += g.n[0]; s[1] += g.n[1]; s[2] += g.n[2]; } const n = nrm(s), k = `${key[i]}|${n.map(x => Math.round(x * 200))}`; let v = made.get(k); if (v === undefined) { v = this.mesh.vertex(...P[i], ...n, ...(typeof col === 'function' ? col(P[i]) : col)); made.set(k, v); } return v; }); this.mesh.tri(id[0], id[1], id[2]); }
  }
  /** rings of equal count joined one to the next, closed at both ends */
  loft(R: V[][], col: Paint, crease = 0.35, caps = true) {
    const P = R.flat(), n = R[0].length, T: number[] = [];
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; T.push(a, b, a + n, b, b + n, a + n); }
    if (caps) for (const j of [0, R.length - 1]) { const c = P.length; P.push(R[j].reduce((s, p): V => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0] as V)); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j) T.push(a, b, c); else T.push(b, a, c); } }
    this.solid(P, T, col, crease);
  }
  /** turned on a lathe: [how far along from a to b in metres, radius]; `cut` alternates the radius to make a knurled knob */
  lathe(a: V, b: V, pr: [number, number][], col: Paint, seg = 14, cut = 0) {
    const u = nrm(sub(b, a)), x = nrm(crs(Math.abs(u[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], u)), y = crs(u, x), n = this.n(seg);
    if (!this.fine) { const top = Math.max(...pr.map(q => q[1])); pr = pr.filter((q, i) => !i || i === pr.length - 1 || Math.abs(q[1] - pr[i - 1][1]) > top * 0.2 || Math.abs(q[1] - pr[i + 1][1]) > top * 0.2); }
    this.loft(pr.map(([t, r]) => Array.from({ length: n }, (_, i): V => { const q = i / n * Math.PI * 2 + Math.PI / n, R = r * (i % 2 && this.fine ? 1 - cut : 1), c = Math.cos(q) * R, s = Math.sin(q) * R; return [0, 1, 2].map(k => a[k] + u[k] * t + x[k] * c + y[k] * s) as V; })), col, cut ? 0.9 : 0.75);
  }
  rod(a: V, b: V, r: number, col: Paint, seg = 10) { const l = Math.hypot(...sub(b, a)), e = Math.min(r * 0.25, l * 0.2); this.lathe(a, b, [[0, r - e], [e, r], [l - e, r], [l, r - e]], col, seg); }
  /** a box with its edges taken off */
  box(c: V, s: V, col: Paint, bevel = 0.004, turn = 0) {
    const h = s.map(x => x / 2), b = Math.min(bevel, h[0] * 0.9, h[1] * 0.9, h[2] * 0.9), ct = Math.cos(turn), st = Math.sin(turn), put = (x: number, y: number, z: number): V => [c[0] + x, c[1] + y * ct + z * st, c[2] + z * ct - y * st];
    if (!this.fine) { const P: V[] = []; for (const z of [-1, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(put(x * h[0], y * h[1], z * h[2])); this.solid(P, [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7], col, 0.9); return; }
    const ring = (z: number, i: number): V[] => { const X = h[0] - i, Y = h[1] - i; return ([[-X + b, -Y], [X - b, -Y], [X, -Y + b], [X, Y - b], [X - b, Y], [-X + b, Y], [-X, Y - b], [-X, -Y + b]] as [number, number][]).map(([x, y]) => put(x, y, z)); };
    const cap = (z: number): V[] => { const X = h[0] - b, Y = h[1] - b; return ([[-X, -Y], [X, -Y], [X, -Y], [X, Y], [X, Y], [-X, Y], [-X, Y], [-X, -Y]] as [number, number][]).map(([x, y]) => put(x, y, z)); };
    this.loft([cap(-h[2]), ring(-h[2] + b, 0), ring(h[2] - b, 0), cap(h[2])], col, 0.68);
  }
  /** a side view, as [forward, up] corners, cut from a plank of this width */
  plank(side: [number, number][], width: number, col: Paint, bevel = 0.004, x = 0) {
    const n = side.length, area = side.reduce((s, p, i) => s + p[0] * side[(i + 1) % n][1] - side[(i + 1) % n][0] * p[1], 0), S = area < 0 ? [...side].reverse() : side, b = this.fine ? bevel : 0;
    const inset = S.map((p, i): [number, number] => { const q = S[(i + n - 1) % n], r = S[(i + 1) % n], e = (a: number[], c: number[]) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; }, m = e(q, p), k = e(p, r), d = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + (m[0] + k[0]) / d * b, p[1] + (m[1] + k[1]) / d * b]; });
    const w = width / 2, P: V[] = [], T: number[] = []; for (const [q, X] of (b ? [[inset, -w], [S, -w + b], [S, w - b], [inset, w]] : [[S, -w], [S, w]]) as [[number, number][], number][]) for (const [z, y] of q) P.push([x + X, y, z]);
    const L = P.length / n; for (let j = 0; j + 1 < L; j++) for (let i = 0; i < n; i++) { const a = j * n + i, c = j * n + (i + 1) % n; T.push(a, a + n, c, c, a + n, c + n); }
    // the flat sides, by cutting off one ear after another
    const I = S.map((_, i) => i), o = (a: number, c: number, d: number) => (S[c][0] - S[a][0]) * (S[d][1] - S[a][1]) - (S[c][1] - S[a][1]) * (S[d][0] - S[a][0]);
    for (let guard = 0; I.length > 2 && guard < 400; guard++) for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], c = I[i], d = I[(i + 1) % I.length]; if (I.length > 3 && (o(a, c, d) <= 0 || I.some(k => k !== a && k !== c && k !== d && o(a, c, k) >= 0 && o(c, d, k) >= 0 && o(d, a, k) >= 0))) continue; T.push(a, c, d, a + n * (L - 1), d + n * (L - 1), c + n * (L - 1)); I.splice(i, 1); break; }
    this.solid(P, T, col, 0.68);
  }
  ball(c: V, r: V, col: Paint, seg = 12) { const n = this.n(seg), m = Math.max(4, Math.round(n * 0.6)); this.loft(Array.from({ length: m + 1 }, (_, j) => { const a = j / m * Math.PI, s = Math.max(0.002, Math.sin(a)), y = -Math.cos(a); return Array.from({ length: n }, (_, i): V => { const q = i / n * Math.PI * 2; return [c[0] + Math.sin(q) * s * r[0], c[1] + y * r[1], c[2] + Math.cos(q) * s * r[2]]; }); }), col, -0.2); }
  /** a round bar bent through these points, with rounded ends: fingers, straps, wires. `flat` presses it thin along x, y or z */
  bend(pts: V[], r: number | number[], col: Paint, seg = 8, steps = 3, round = true) {
    const N = pts.length, R = (i: number) => typeof r === 'number' ? r : r[i], C: [V, number][] = [], q = this.fine ? steps : 1;
    for (let i = 0; i + 1 < N; i++) for (let s = 0; s < q || (i === N - 2 && s === q); s++) { const t = s / q, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(N - 1, i + 2)], t2 = t * t, t3 = t2 * t; C.push([[0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)) as V, R(i) + (R(i + 1) - R(i)) * t]); }
    const n = this.n(seg), rings: V[][] = [], u0 = nrm(sub(C[1][0], C[0][0])); let x = nrm(crs(Math.abs(u0[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], u0)); const M = C.length;
    const ring = (o: V, u: V, w: number, push: number) => { const y = crs(u, x); rings.push(Array.from({ length: n }, (_, i): V => { const a = i / n * Math.PI * 2; return [0, 1, 2].map(k => o[k] + u[k] * push + (x[k] * Math.cos(a) + y[k] * Math.sin(a)) * w) as V; })); };
    C.forEach(([o, w], i) => { const u = nrm(sub(C[Math.min(M - 1, i + 1)][0], C[Math.max(0, i - 1)][0])), d = dot(x, u); x = nrm([x[0] - u[0] * d, x[1] - u[1] * d, x[2] - u[2] * d]); if (!i && round) { ring(o, u, w * 0.35, -w * 0.9); ring(o, u, w * 0.8, -w * 0.55); } ring(o, u, w, 0); if (i === M - 1 && round) { ring(o, u, w * 0.8, w * 0.55); ring(o, u, w * 0.35, w * 0.9); } });
    this.loft(rings, col, 0.2);
  }
  /** a strap of this width across x, lying through these points of [y, z] */
  strap(x: number, pts: [number, number][], width: number, thick: number, col: Paint, lean = 0) {
    const n = pts.length, R = pts.map(([y, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = -(b[1] - a[1]) / l * thick, nz = (b[0] - a[0]) / l * thick, X = x + lean * i / (n - 1), w = width / 2; return [[X - w, y - ny, z - nz], [X + w, y - ny, z - nz], [X + w, y + ny, z + nz], [X - w, y + ny, z + nz]] as V[]; }); this.loft(R, col, 0.7);
  }
}
