// Trees with leaves (owner, 2026-12-22). Close to, a crown is a dark core with sprays of leaves about it: flat cards
// that turn to face the eye, cut out by a small texture worked out at start-up (nothing to download). Further off it
// is the plain crown of meshes.ts, dappled by the same texture, and far off a few faces. The shapes themselves, by
// species, are in meshes.ts (buildSpecies), so all three levels agree.
import { MeshBuilder } from './gl';
import { buildBare, buildSpecies, type Canopy, type TreeSpecies } from './meshes';

/** floats per vertex: position, normal, colour, then (corner x, corner y, code, share of the crown's width or phase) */
export const LEAF_STRIDE = 13;
/** the code of a vertex that is not a leaf card: bark, a crown drawn plain, and the core behind the cards */
const BARK = -1, PLAIN = -2, CORE = -3;
export const LEAF_SIZE = 128, LEAF_LAYERS = 5;
/** texture layers: broad leaves, small leaves, hanging strands, feathery plumes, needles */
const LAYER: Record<TreeSpecies, number> = { chinar: 0, walnut: 0, mulberry: 0, fruit: 1, poplar: 1, oak: 1, olive: 1, willow: 2, tamarisk: 3, pine: 4 };

const rand = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

/** one layer: r = brightness, g = how yellow, b = unused, a = leaf or gap */
function layer(k: number): Uint8Array {
  const N = LEAF_SIZE, out = new Uint8Array(N * N * 4), rnd = rand(91 + k * 37);
  for (let i = 0; i < N * N; i++) { out[i * 4] = 105; out[i * 4 + 1] = 128; out[i * 4 + 2] = 0; out[i * 4 + 3] = 0; }
  // a leaf: a pointed ellipse with a paler midrib, laid over what is there
  const leaf = (x: number, y: number, a: number, len: number, wid: number, tone: number, hue: number) => {
    const c = Math.cos(a), s = Math.sin(a), R = Math.ceil(len) + 1;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const px = Math.round(x) + i, py = Math.round(y) + j; if (px < 1 || py < 1 || px >= N - 1 || py >= N - 1) continue;
      const u = (i * c + j * s) / len, v = (-i * s + j * c) / wid; if (Math.abs(u) > 1) continue;
      const e = (1 - u * u) * (1 - 0.25 * u); if (Math.abs(v) > e) continue;
      const o = (py * N + px) * 4, t = tone * (0.86 + 0.2 * v) + (Math.abs(v) < 0.14 ? 0.1 : 0);
      out[o] = Math.max(0, Math.min(255, t * 128)); out[o + 1] = 128 + hue * 60; out[o + 3] = 255;
    }
  };
  const disc = (): [number, number, number] => { const r = Math.sqrt(rnd()) * 0.86, a = rnd() * 6.283; return [N / 2 + Math.cos(a) * r * N / 2, N / 2 + Math.sin(a) * r * N / 2, r]; };
  if (k === 0 || k === 1) {
    const n = k ? 150 : 62, len = k ? 7 : 12, wid = k ? 3 : 6.5;
    for (let i = 0; i < n; i++) { const [x, y, r] = disc(); leaf(x, y, Math.atan2(y - N / 2, x - N / 2) + (rnd() - 0.5) * 2, len * (0.8 + rnd() * 0.5), wid * (0.8 + rnd() * 0.4), 0.62 + 0.5 * i / n - r * 0.05 + rnd() * 0.12, rnd() - 0.4); }
  } else if (k === 2) {
    // willow: strands hanging from the top, thinning as they fall
    for (let q = 0; q < 13; q++) { const f = q / 12 * 2 - 1, x0 = N / 2 + f * N * 0.42 + (rnd() - 0.5) * 7, top = 4 + f * f * N * 0.3 + rnd() * 14, end = N * (0.96 - f * f * 0.22 - rnd() * 0.32), tone = 0.72 + rnd() * 0.42;
      for (let y = top; y < end; y += 4.4) for (const e of [-1, 1]) leaf(x0 + Math.sin(y * 0.045 + q) * 5 + e * 2.6, y, Math.PI / 2 - e * 0.55, 5.8, 1.8, tone + rnd() * 0.15, rnd() - 0.4); }
  } else if (k === 3) {
    // tamarisk: fine plumes fanning up and out from the bottom
    for (let q = 0; q < 24; q++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.5, L = N * (0.45 + rnd() * 0.45), tone = 0.7 + rnd() * 0.45;
      for (let d = 8; d < L; d += 3.6) leaf(N / 2 + Math.cos(a) * d + (rnd() - 0.5) * 5, N * 0.93 + Math.sin(a) * d + (rnd() - 0.5) * 5, a + (rnd() - 0.5) * 1.3, 5, 1.5, tone + rnd() * 0.15, rnd() - 0.5); }
  } else {
    // pine: a bough seen side on, tufts of long needles along it
    for (let q = 0; q < 26; q++) { const x = 12 + q / 25 * (N - 24), droop = Math.pow(Math.abs(x - N / 2) / (N / 2), 2) * 26, tone = 0.68 + rnd() * 0.45;
      for (let i = 0; i < 13; i++) { const a = Math.PI * (0.08 + 0.84 * rnd()) * (rnd() < 0.3 ? -1 : 1), l = 9 + rnd() * 7; leaf(x + Math.cos(a) * l, N * 0.38 + droop + Math.sin(a) * l, a, l, 1.3, tone + rnd() * 0.15, rnd() - 0.5); } }
  }
  return out;
}

/** every layer with its smaller copies, largest first; the gaps are kept the same share of each, so far crowns do not thin out */
export function leafTexture(): Uint8Array[] {
  const mips: Uint8Array[][] = [];
  for (let k = 0; k < LEAF_LAYERS; k++) {
    let N = LEAF_SIZE, src = layer(k), l = 0;
    const share = src.reduce((n, v, i) => n + (i % 4 === 3 && v > 127 ? 1 : 0), 0) / (N * N);
    (mips[l] ??= []).push(src);
    while (N > 1) {
      const M = N / 2, d = new Uint8Array(M * M * 4);
      for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let c = 0; c < 4; c++) { let s = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += src[((y * 2 + j) * N + x * 2 + i) * 4 + c]; d[(y * M + x) * 4 + c] = s / 4; }
      const out = d.slice(), a = Array.from({ length: M * M }, (_, i) => d[i * 4 + 3]).sort((p, q) => q - p), cut = Math.max(24, a[Math.min(a.length - 1, Math.floor(share * a.length))]);
      for (let i = 0; i < M * M; i++) out[i * 4 + 3] = Math.min(255, d[i * 4 + 3] * 128 / cut);
      l++; (mips[l] ??= []).push(out); src = d; N = M;
    }
  }
  return mips.map(ls => { const o = new Uint8Array(ls[0].length * ls.length); ls.forEach((v, i) => o.set(v, i * v.length)); return o; });
}

/** a tree at one level of detail: 0 with its leaves, 1 plain crowns, 2 far off; or bare in winter */
export function buildTree(sp: TreeSpecies, lod: 0 | 1 | 2, bare = false): MeshBuilder {
  const mb = new MeshBuilder(LEAF_STRIDE), canopy: Canopy[] = [], lay = LAYER[sp];
  const base = bare ? buildBare(sp) : buildSpecies(sp, canopy);
  for (let i = 0; i < base.data.length; i += base.stride) mb.vertex(...base.data.slice(i, i + 9), 0, 0, BARK, 0);
  mb.idx.push(...base.idx);
  const rnd = rand(sp.length * 131 + sp.charCodeAt(0) * 17);
  // the crowns: spheres, or cones for the pine
  const shell = (c: Canopy, code: number, seg: number, ring: number, shade: number, k: number) => {
    const b = mb.count; if (c.cone) { ring = lod === 2 ? 1 : 2; seg = Math.min(seg, 6); } // (point, rim and underside)
    for (let j = 0; j <= ring; j++) for (let i = 0; i <= seg; i++) {
      const v = j / ring, phi = v * Math.PI, th = i / seg * Math.PI * 2, up = c.cone ? [0.8, 0.35, -1][j] : Math.cos(phi), fl = Math.sqrt(1 - up * up), n = [fl * Math.cos(th), up, fl * Math.sin(th)];
      const q = 1 + Math.sin(i % seg * 12.9 + j * 7.3) * 0.5 * c.jitter, s = shade * (0.8 + 0.22 * n[1]);
      const w = c.cone ? [0, 1, 0.12][j] : Math.sin(phi), h = c.cone ? [1, -1, -0.55][j] : Math.cos(phi);
      mb.vertex(c.x + Math.cos(th) * w * c.rx * q * k, c.y + h * c.ry * (c.cone ? 1 : q * k), c.z + Math.sin(th) * w * c.rz * q * k, n[0], n[1], n[2],
        c.col[0] * s, c.col[1] * s, c.col[2] * s, code === CORE ? c.rx * q * (1 - k) : 0, code === CORE && !c.cone ? c.ry * q * (1 - k) : 0, code, lay);
    }
    for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) { const a = b + j * (seg + 1) + i, d = a + seg + 1; mb.tri(a, a + 1, d); mb.tri(a + 1, d + 1, d); }
  };
  for (const c of canopy) {
    if (lod === 2) { shell(c, PLAIN, 5, 3, 1, 1); continue; }
    if (lod === 1) { shell(c, PLAIN, 8, 5, 1, 1); continue; }
    shell(c, CORE, 7, 5, 1, c.cone ? 0.4 : sp === 'poplar' ? 0.78 : 0.66);
    // the cards, spread evenly over the crown (a spiral), each a little in or out, the lower and inner ones darker
    const size = CARD[lay] * Math.min(1, 0.55 + c.rx), tall = c.ry / c.rx * ASPECT[sp], n = Math.round(Math.min(sp === 'poplar' ? 120 : 72, Math.max(10, (sp === 'poplar' ? 5.2 : 4.2) * c.rx * c.rx * (0.4 + 0.6 * tall) / (size * size) * (c.cone ? 2.1 : 1))));
    for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + c.x * 9, r = Math.sqrt(1 - u * u), out = (c.cone ? 0.5 : 0.68) + rnd() * (c.cone ? 0.5 : 0.42), w = c.cone ? (1 - u) / 2 * 0.95 : r;
      const nx = Math.cos(a) * r, nz = Math.sin(a) * r, x = c.x + Math.cos(a) * w * c.rx * out, y = c.y + u * c.ry * (c.cone ? 0.92 : out), z = c.z + Math.sin(a) * w * c.rz * out;
      const s = (0.86 + 0.2 * u) * (0.55 + 0.5 * out) * (0.92 + rnd() * 0.22), half = size * (0.8 + rnd() * 0.45) * (c.cone ? 0.45 + 0.75 * w : 1);
      const roll = lay >= 2 ? (rnd() - 0.5) * 0.35 : rnd() * 6.283, cr = Math.cos(roll) * half, sr = Math.sin(roll) * half, b = mb.count, ny = u * 0.8 + 0.25, l = Math.hypot(nx, ny, nz);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => mb.vertex(x, y, z, nx / l, ny / l, nz / l, c.col[0] * s, c.col[1] * s, c.col[2] * s, p * cr - q * sr, p * sr + q * cr, lay * 4 + k, rnd()));
      mb.tri(b, b + 1, b + 2); mb.tri(b, b + 2, b + 3);
    }
  }
  return mb;
}
/** half a card's width, as a share of the tree's, by texture layer; and how tall each kind stands to its width */
const CARD = [0.13, 0.115, 0.13, 0.15, 0.19];
const ASPECT: Record<TreeSpecies, number> = { chinar: 1.1, walnut: 1.1, mulberry: 0.9, poplar: 4, willow: 1, fruit: 0.9, tamarisk: 1, pine: 2, oak: 0.9, olive: 0.9 };
