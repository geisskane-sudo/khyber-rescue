// Standing crops: ripe wheat and barley, and young green wheat or clover. Each plot is a low block whose top follows the
// ground, painted by the shader (ears, irrigation beds, thin and thick patches, gusts crossing it), with a ragged fringe
// round its edge. Close to the camera the block sinks and tufts of real stalks stand in its place, so men wade through it.
import { MeshBuilder } from './gl';
import { Ground, type Terrain } from '../terrain/terrain';
import { Rng } from '../core/rng';

/** position; normal; along the plot, across it, height above the ground (m), what it is (CROP); colour */
export const CROP_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 4 }, { loc: 3, size: 3 }];
/** foot of the tile and its turn; height of the crop, slope of the ground (x, z), ripe 0 or green 1; colour */
export const CROP_INST = [{ loc: 4, size: 4 }, { loc: 5, size: 4 }, { loc: 6, size: 3 }];
export const CROP_N = 11, TILE = 3;
const TOP = 0, SIDE = 1, CARD = 2;

export interface CropPlot { x: number; z: number; r: number; tiles: Float32Array }

const GREENS = [[0.36, 0.45, 0.22], [0.42, 0.49, 0.26], [0.31, 0.41, 0.2], [0.47, 0.52, 0.3], [0.39, 0.47, 0.27], [0.35, 0.43, 0.25]];
const RIPE = [[0.68, 0.54, 0.32], [0.64, 0.53, 0.33], [0.7, 0.58, 0.37], [0.6, 0.53, 0.31]];

export function buildCrops(t: Terrain, snow: boolean): { block: MeshBuilder; plots: CropPlot[] } | null {
  const mb = new MeshBuilder(13), plots: CropPlot[] = [], inset = t.res * 0.55 + 0.4;
  for (const pl of t.plots) {
    if (pl.type !== Ground.Crop && pl.type !== Ground.Green) continue;
    const green = pl.type === Ground.Green, h = Math.abs(Math.sin(pl.x * 0.71 + pl.z * 1.37) * 43758.5453) % 1, H = green ? 0.45 : 1.2;
    let col = (green ? GREENS : RIPE)[Math.floor(h * (green ? GREENS : RIPE).length)];
    const tint = 0.95 + 0.1 * ((h * 17.3) % 1); col = col.map(v => v * tint);
    if (snow) col = col.map(v => v + (0.86 - v) * 0.45);
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), cu = pl.x * c - pl.z * s, cv = pl.x * s + pl.z * c;
    const hu = pl.w / 2 - inset, hv = pl.d / 2 - inset;
    if (hu < 2 || hv < 2) continue;
    const W = (u: number, v: number): [number, number] => [(cu + u) * c + (cv + v) * s, -(cu + u) * s + (cv + v) * c];
    const kind = green ? 10 : 0;
    // the top, on a grid of about 4 m
    const nu = Math.max(1, Math.ceil(hu / 2)), nv = Math.max(1, Math.ceil(hv / 2)), base = mb.count;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu * 2 - 1) * hu, v = (j / nv * 2 - 1) * hv, [x, z] = W(u, v), y = t.heightAt(x, z);
      const nx = (t.heightAt(x - 2, z) - t.heightAt(x + 2, z)) / 4, nz = (t.heightAt(x, z - 2) - t.heightAt(x, z + 2)) / 4, l = Math.hypot(nx, 1, nz);
      mb.vertex(x, y + H, z, nx / l, 1 / l, nz / l, u + cu, v + cv, H, kind + TOP, col[0], col[1], col[2]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + nu + 1; mb.tri(a, b, a + 1); mb.tri(a + 1, b, b + 1); }
    // the edge: a wall of stalks, and a ragged fringe of ears standing above it
    const q: [number, number][] = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]];
    for (let e = 0; e < 4; e++) {
      const [ua, va] = q[e], [ub, vb] = q[(e + 1) % 4], L = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.ceil(L / 4));
      const nl = [(vb - va) / L, -(ub - ua) / L], ox = nl[0] * c + nl[1] * s, oz = -nl[0] * s + nl[1] * c;
      for (const [part, y0, y1] of [[SIDE, -0.2, H], [CARD, 0, H * 1.16]]) {
        const at = mb.count;
        for (let i = 0; i <= n; i++) {
          const f = i / n, [x, z] = W(ua + (ub - ua) * f, va + (vb - va) * f), y = t.heightAt(x, z), out = part === CARD ? 0.12 : 0;
          for (const k of [0, 1]) mb.vertex(x + ox * out, y + (k ? y1 : y0), z + oz * out, ox * 0.25, 0.97, oz * 0.25, f * L, k, Math.max(0, k ? y1 : y0), kind + part, col[0], col[1], col[2]);
        }
        for (let i = 0; i < n; i++) { const a = at + i * 2; mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); }
      }
    }
    // where the tufts go when the camera is near
    const mu = Math.max(1, Math.round(hu * 2 / TILE)), mv = Math.max(1, Math.round(hv * 2 / TILE)), tiles = new Float32Array(mu * mv * CROP_N);
    for (let j = 0, o = 0; j < mv; j++) for (let i = 0; i < mu; i++, o += CROP_N) {
      const [x, z] = W(((i + 0.5) / mu * 2 - 1) * hu, ((j + 0.5) / mv * 2 - 1) * hv), y = t.heightAt(x, z), k = 0.93 + 0.14 * (Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1);
      // (turned by quarters, so the same tile does not show itself)
      tiles.set([x, y, z, pl.yaw + Math.PI / 2 * ((i * 7 + j * 13) % 4), H * (0.92 + 0.16 * k), (t.heightAt(x + 1.5, z) - t.heightAt(x - 1.5, z)) / 3, (t.heightAt(x, z + 1.5) - t.heightAt(x, z - 1.5)) / 3, green ? 1 : 0, col[0] * k, col[1] * k, col[2] * k], o);
    }
    plots.push({ x: pl.x, z: pl.z, r: Math.hypot(hu, hv), tiles });
  }
  return plots.length ? { block: mb, plots } : null;
}

/** a tile of tufts, TILE metres square: upright cards of stalks, turned every way */
export function buildTuft(n: number): MeshBuilder {
  const mb = new MeshBuilder(13), rng = new Rng(4711);
  for (let k = 0; k < n; k++) {
    // spread evenly but not in ranks
    const x = (((k * 0.7548777) % 1) - 0.5) * TILE, z = (((k * 0.5698403) % 1) - 0.5) * TILE, a = rng.next() * Math.PI, w = 0.55, top = 0.85 + rng.next() * 0.3, b = mb.count, u0 = Math.floor(rng.next() * 8) / 8;
    for (const [e, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) mb.vertex(x + Math.cos(a) * w * e, y * top, z + Math.sin(a) * w * e, 0, 1, 0, (u0 + (e + 1) / 2 * 0.75) * 1.5, y, y, CARD, 1, 1, 1);
    mb.tri(b, b + 1, b + 2); mb.tri(b + 2, b + 1, b + 3);
  }
  return mb;
}

export const CROP_SIZE = 256;
/** two sheets of stalks (ripe ears, green blades: r light, a cover) and one seen from above (r ears and gaps, g clumps),
 *  each with its smaller copies; the cover is kept up in those, or distant crops would thin away */
export function cropTexture(): Uint8Array[] {
  const S = CROP_SIZE, L = 3, d = new Float32Array(S * S * L * 4), rng = new Rng(977);
  const dot = (l: number, x: number, y: number, v: number) => {
    const j = Math.floor(y); if (j < 0 || j >= S) return;
    const o = (l * S * S + j * S + (((Math.floor(x) % S) + S) % S)) * 4; d[o] = v; d[o + 3] = 1;
  };
  for (let l = 0; l < 2; l++) for (let k = 0, n = l ? 105 : 120; k < n; k++) {
    // stalks from the back of the sheet (dark) to the front; row 0 is the foot
    const x0 = rng.next() * S, tall = S * (l ? 0.55 + rng.next() * 0.42 : 0.7 + rng.next() * 0.2), lean = (rng.next() - 0.5) * (l ? 60 : 22), v = 0.45 + 0.5 * (k / n), ear = 21 + rng.next() * 9;
    for (let y = 0; y < tall; y += 0.5) {
      const f = y / tall, x = x0 + lean * f * f, w = l ? 3.4 * (1 - f) + 0.6 : 0.8;
      for (let e = -w; e <= w; e += 0.7) dot(l, x + e, y, v * (0.42 + 0.58 * f) * (l && Math.abs(e) < 0.6 ? 1.15 : 1));
    }
    if (!l) {
      // a drooping ear with its beard, and a dry leaf
      const tip = x0 + lean, way = lean > 0 ? 1 : -1;
      for (let q = 0; q < ear; q += 0.5) { const f = q / ear, w = 2.1 * Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.15)) + 0.5; for (let e = -w; e <= w; e += 0.7) dot(l, tip + way * f * f * 12 + e, tall + q, v * (1.05 + 0.18 * Math.sin(q * 1.3 + Math.abs(e)))); }
      for (let b = -2; b <= 2; b++) for (let q = 0; q < 15; q += 0.5) dot(l, tip + way * 9 + b * (1 + q * 0.16), tall + ear * 0.7 + q, v * 1.1);
      if (k % 3 === 0) { const at = tall * (0.3 + rng.next() * 0.4); for (let q = 0; q < 34; q += 0.4) for (let e = 0; e < 2.4; e += 0.7) dot(l, x0 - way * q * 0.7, at + q * 0.5 - q * q * 0.013 + e, v * 0.72); }
    }
  }
  // from above: ears and tips against the shade between them; clumps
  const o2 = 2 * S * S * 4;
  for (let i = 0; i < S * S; i++) d[o2 + i * 4] = 0.25;
  for (let k = 0; k < 5200; k++) { const x = rng.next() * S, y = rng.next() * S, a = rng.next() * 6.28, v = 0.45 + rng.next() * 0.55; for (let q = 0; q < 6; q += 0.6) d[o2 + ((((Math.floor(y + Math.sin(a) * q) % S) + S) % S) * S + (((Math.floor(x + Math.cos(a) * q) % S) + S) % S)) * 4] = v; }
  const waves = Array.from({ length: 14 }, () => [Math.floor(rng.next() * 7) - 3, Math.floor(rng.next() * 7) - 3, rng.next() * 6.28]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [a, b, p] of waves) v += Math.sin((a * x + b * y) / S * 6.2832 + p); d[o2 + (y * S + x) * 4 + 1] = Math.min(1, Math.max(0, 0.5 + v * 0.11)); d[o2 + (y * S + x) * 4 + 3] = 1; }
  // colour runs out past the stalks, so their edges are not dark
  const out: Uint8Array[] = []; let cur = d, n = S;
  for (;;) {
    const b = new Uint8Array(n * n * L * 4);
    for (let l = 0; l < L; l++) {
      const o = l * n * n * 4; let gain = 1;
      if (n < S && l < 2) { // as much of the sheet covered as at full size
        const want = l ? 0.5 : 0.42; let lo = 1, hi = 6;
        for (let q = 0; q < 12; q++) { const g = (lo + hi) / 2; let c = 0; for (let i = 0; i < n * n; i++) if (cur[o + i * 4 + 3] * g > 0.5) c++; if (c / (n * n) < want) lo = g; else hi = g; }
        gain = hi;
      }
      for (let i = 0; i < n * n; i++) { const p = o + i * 4, a = cur[p + 3]; b[p] = Math.min(255, (l < 2 ? (a > 0.004 ? cur[p] / a : 0.55) : cur[p]) * 200); b[p + 1] = cur[p + 1] * 255; b[p + 3] = Math.min(255, a * gain * 255); }
    }
    out.push(b); if (n === 1) break;
    const m = n / 2, next = new Float32Array(m * m * L * 4);
    for (let l = 0; l < L; l++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) { const p = (l * n * n + y * 2 * n + x * 2) * 4 + k; next[(l * m * m + y * m + x) * 4 + k] = (cur[p] + cur[p + 4] + cur[p + n * 4] + cur[p + n * 4 + 4]) / 4; }
    cur = next; n = m;
  }
  return out;
}
