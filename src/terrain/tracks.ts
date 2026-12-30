// Shaping tools shared by the water-shaped maps (the Kotal, the Khyber): paths cut into hillsides, tracks routed by
// grade, stream beds laid where the water gathers. Moved out of forestMap.ts unchanged, 2026-12-22.
import type { Terrain } from './terrain';
import { fbm } from '../core/rng';
import { smoothstep, clamp } from '../core/math';

export function segDist(px: number, pz: number, a: { x: number; z: number }, b: { x: number; z: number }) {
  const vx = b.x - a.x, vz = b.z - a.z;
  const t = clamp(((px - a.x) * vx + (pz - a.z) * vz) / (vx * vx + vz * vz), 0, 1);
  return { d: Math.hypot(px - (a.x + vx * t), pz - (a.z + vz * t)), t };
}

/**
 * Cut a path into the hillside: every cell within hw of the polyline is set to the path's height there (cut on the
 * uphill side, built up on the downhill), blending back to the ground over the next 4 m. Heights at the vertices
 * are given, or the ground's own. Returns the cells on the path.
 */
export function carvePath(t: Terrain, pts: { x: number; z: number }[], hw: number, hs?: number[], blend = 4): number[] {
  const H = hs ?? pts.map(p => t.heightAt(p.x, p.z));
  const x0 = Math.min(...pts.map(p => p.x)) - hw - blend - 2, x1 = Math.max(...pts.map(p => p.x)) + hw + blend + 2;
  const z0 = Math.min(...pts.map(p => p.z)) - hw - blend - 2, z1 = Math.max(...pts.map(p => p.z)) + hw + blend + 2;
  const cells: number[] = [], set: [number, number, number][] = [];
  for (let z = z0; z <= z1; z += t.res) for (let x = x0; x <= x1; x += t.res) {
    if (!t.inBounds(x, z, 1)) continue;
    let best = Infinity, target = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const r = segDist(x, z, pts[k], pts[k + 1]);
      if (r.d < best) { best = r.d; target = H[k] + (H[k + 1] - H[k]) * r.t; }
    }
    const w = 1 - smoothstep(hw, hw + blend, best);
    if (w <= 0) continue;
    const idx = t.idxAt(x, z);
    set.push([idx, target, w]);
    if (best <= hw) cells.push(idx);
  }
  for (const [idx, target, w] of set) t.heights[idx] += (target - t.heights[idx]) * w;
  return cells;
}

/** a smooth maximum: k is the width of the blend (−smax(−a, −b, k) is the smooth minimum) */
export const smax = (a: number, b: number, k: number) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };

/**
 * Stream beds where the water gathers: a channel wherever the drainage area passes ~5 ha, its bed levelled to the
 * channel and widening as the stream grows and the ground flattens, so the big ones run out over the valley floor as
 * broad gravel beds. Returns per cell 0 (none), 1 (a narrow bed) or 2 (a broad bed, with bars).
 */
export function streamBeds(t: Terrain, area: Float32Array, seed: number, maxHalf = 34): Uint8Array {
  const { nx, nz, res } = t, h = t.heights, out = new Uint8Array(nx * nz), nh = h.slice();
  const A0 = 3000;
  for (let j = 2; j < nz - 2; j++) for (let i = 2; i < nx - 2; i++) {
    const c = j * nx + i, a = area[c]; if (a < A0) continue;
    const x = t.minX + i * res, z = t.minZ + j * res;
    const sl = Math.hypot(h[c + 1] - h[c - 1], h[c + nx] - h[c - nx]) / (2 * res);
    const flat = smoothstep(0.16, 0.04, sl);
    const hw = Math.min(maxHalf, (1.5 + 0.03 * Math.sqrt(a * res * res)) * (0.35 + 0.65 * flat)) * (0.8 + 0.4 * (fbm(x / 120, z / 120, seed + 83, 2) + 0.5));
    const r = Math.ceil((hw + 6) / res), floor = h[c] + 0.15;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const q = jj * nx + ii, d = Math.hypot(di, dj) * res;
      const w = 1 - smoothstep(hw * 0.8, hw + 6, d); if (w <= 0) continue;
      const v = h[q] + (floor - h[q]) * w;
      if (v < nh[q]) nh[q] = v;
      if (d <= hw) out[q] = Math.max(out[q], hw > 9 ? 2 : 1);
    }
  }
  h.set(nh);
  return out;
}

/**
 * Lay a track over the ground as a muleteer would: A* on the height grid (16 directions, so it can hold a gentle
 * line across a slope) where steep going costs dearly and climbs over ~0.3 are refused, then smoothed. The bends come
 * where the land forces them. Returns the polyline, start to end.
 */
export type TrackPt = { x: number; z: number; h: number };
export function routeTrack(t: Terrain, from: { x: number; z: number }, to: { x: number; z: number }, maxG = 0.3, avoid: (idx: number) => number = () => 0, turnK = 1): TrackPt[] {
  const { nx, nz, res } = t, h = t.heights;
  const ci = (x: number) => clamp(Math.round((x - t.minX) / res), 0, nx - 1), cj = (z: number) => clamp(Math.round((z - t.minZ) / res), 0, nz - 1);
  // routed on an 8 m lattice (every other height cell): the search is over (cell, heading) so that turning costs
  // something, and a track holds its line and turns in proper hairpins, not in a stair of little zig-zags (2026-12-20)
  const S = 2, R = res * S, cx = (x: number) => Math.round(ci(x) / S), cz = (z: number) => Math.round(cj(z) / S);
  const H = (a: number, b: number) => h[Math.min(nz - 1, b * S) * nx + Math.min(nx - 1, a * S)];
  const DI = [1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1, 0, 1, 1, 2], DJ = [0, 1, 1, 2, 1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1];
  const ANG = DI.map((d, q) => Math.atan2(DJ[q], d));
  const bx0 = Math.max(1, Math.min(cx(from.x), cx(to.x)) - 40), bx1 = Math.min(Math.floor((nx - 2) / S), Math.max(cx(from.x), cx(to.x)) + 40);
  const bz0 = Math.max(1, Math.min(cz(from.z), cz(to.z)) - 30), bz1 = Math.min(Math.floor((nz - 2) / S), Math.max(cz(from.z), cz(to.z)) + 30);
  const bw = bx1 - bx0 + 1, bh = bz1 - bz0 + 1, NS = bw * bh * 16;
  const sid = (a: number, b: number, d: number) => (((b - bz0) * bw + (a - bx0)) << 4) | d;
  const cost = new Float32Array(NS).fill(Infinity), prev = new Int32Array(NS).fill(-1), done = new Uint8Array(NS);
  const heap: number[] = [], hk: number[] = [];
  const push = (i: number, k: number) => { let c = heap.length; heap.push(i); hk.push(k); while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= k) break; heap[c] = heap[p]; hk[c] = hk[p]; c = p; } heap[c] = i; hk[c] = k; };
  const pop = () => { const top = heap[0], li = heap.pop()!, lk = hk.pop()!; const m = heap.length; if (m) { let c = 0; for (;;) { let q = 2 * c + 1; if (q >= m) break; if (q + 1 < m && hk[q + 1] < hk[q]) q++; if (hk[q] >= lk) break; heap[c] = heap[q]; hk[c] = hk[q]; c = q; } heap[c] = li; hk[c] = lk; } return top; };
  const ga = cx(to.x), gb = cz(to.z), sa = cx(from.x), sb = cz(from.z);
  const hEst = (a: number, b: number) => Math.hypot(a - ga, b - gb) * R;
  for (let d = 0; d < 16; d++) { const st = sid(sa, sb, d); cost[st] = 0; push(st, hEst(sa, sb)); }
  let end = -1;
  const sheerAt = (a: number, b: number) => t.sheer[Math.min(nz - 1, b * S) * nx + Math.min(nx - 1, a * S)] === 1;
  while (heap.length) {
    const st = pop(); if (done[st]) continue; done[st] = 1;
    const cell = st >> 4, d0 = st & 15, a = (cell % bw) + bx0, b = Math.floor(cell / bw) + bz0;
    if (a === ga && b === gb) { end = st; break; }
    const h0 = H(a, b);
    for (let q = 0; q < 16; q++) {
      const ai = a + DI[q], bj = b + DJ[q]; if (ai < bx0 || bj < bz0 || ai > bx1 || bj > bz1) continue;
      const ns = sid(ai, bj, q); if (done[ns]) continue;
      if (sheerAt(ai, bj)) continue;
      const h1 = H(ai, bj);
      // the ground between must not stand up as a wall or drop as a ravine
      const hm = (H(a + (DI[q] > 0 ? 1 : DI[q] < 0 ? -1 : 0) * (Math.abs(DI[q]) > 1 ? 1 : 0), b + (DJ[q] > 0 ? 1 : DJ[q] < 0 ? -1 : 0) * (Math.abs(DJ[q]) > 1 ? 1 : 0)));
      if ((q & 1) && Math.abs(hm - (h0 + h1) / 2) > 2) continue;
      const len = Math.hypot(DI[q], DJ[q]) * R, g = Math.abs(h1 - h0) / len;
      if (g > maxG) continue;
      const k = Math.min(nz - 2, bj * S) * nx + Math.min(nx - 2, ai * S);
      // across-slope: a shelf on a steep side costs a cutting
      const side = Math.abs(h[k + 1] - h[k - 1] + h[k + nx] - h[k - nx]) / (4 * res);
      let turn = Math.abs(ANG[q] - ANG[d0]); if (turn > Math.PI) turn = 2 * Math.PI - turn;
      const step = len * (1 + (g / (maxG * 0.43)) ** 4 + 0.6 * Math.max(0, side - 0.45) + avoid(k)) + turnK * (30 * turn * turn + (turn > 1.2 ? 90 : 0)); // (turnK: how dear a hairpin is)
      const nc = cost[st] + step;
      if (nc < cost[ns]) { cost[ns] = nc; prev[ns] = st; push(ns, nc + hEst(ai, bj)); }
    }
  }
  // (the heights are the route cells' own, so the grade it was found on is kept however the line is eased)
  const pts: TrackPt[] = [];
  for (let st = end; st >= 0; st = prev[st]) { const cell = st >> 4, a = (cell % bw) + bx0, b = Math.floor(cell / bw) + bz0; pts.push({ x: t.minX + a * R, z: t.minZ + b * R, h: H(a, b) }); }
  pts.reverse();
  if (pts.length) { pts[0] = { ...from, h: t.heightAt(from.x, from.z) }; pts[pts.length - 1] = { ...to, h: t.heightAt(to.x, to.z) }; }
  // no way at this grade: take the steeper way (there is always one in the end)
  if (pts.length < 2) return maxG < 0.6 ? routeTrack(t, from, to, maxG + 0.06, avoid, turnK) : [{ ...from, h: t.heightAt(from.x, from.z) }, { ...to, h: t.heightAt(to.x, to.z) }];
  // smooth the stair-steps of the grid, keeping the ends
  let P = pts;
  for (let it = 0; it < 2; it++) P = P.map((p, i) => i === 0 || i === P.length - 1 ? p : { x: (P[i - 1].x + 2 * p.x + P[i + 1].x) / 4, z: (P[i - 1].z + 2 * p.z + P[i + 1].z) / 4, h: (P[i - 1].h + 2 * p.h + P[i + 1].h) / 4 });
  // thin to about every 8 m
  // (by distance along the line: thinning by straight distance cut the corners off the hairpins)
  const out = [P[0]]; let run = 0;
  for (let i = 1; i < P.length; i++) { run += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (run >= 6) { out.push(P[i]); run = 0; } }
  if (out[out.length - 1] !== P[P.length - 1]) out.push(P[P.length - 1]);
  return out;
}

/** cut a routed track in as a shallow shelf: its heights the ground's own, eased along its length */
export function layTrack(t: Terrain, pts: TrackPt[], hw: number, blend = 6): number[] {
  const raw = pts.map(p => p.h);
  const hs = raw.map((_, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const v = raw[i + k]; if (v === undefined) continue; const wk = 4 - Math.abs(k); s += v * wk; w += wk; } return s / w; });
  return carvePath(t, pts, hw, hs, blend);
}


/** level the ground within r0 of a point to height h, blending back to the slope by r1 */
export function levelTo(t: Terrain, x0: number, z0: number, r0: number, r1: number, h: number) {
  for (let j = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++) {
    const d = Math.hypot(t.minX + i * t.res - x0, t.minZ + j * t.res - z0);
    if (d < r1) t.heights[j * t.nx + i] += (h - t.heights[j * t.nx + i]) * smoothstep(r1, r0, d);
  }
}
