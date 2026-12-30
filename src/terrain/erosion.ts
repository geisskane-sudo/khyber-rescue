// Water-shaped ground: a quick stream-power erosion pass run once when a map is built (2026-12-20, owner: the Kotal
// looked made of smooth curves with features pasted on). Water is routed over the heightfield (priority flood from
// the map's edges, so hollows fill and drain), each cell's drainage area summed, and every cell lowered towards the
// cell it drains into by the implicit stream-power rule (Braun & Willett 2013): big streams cut deep, hillsides
// barely change, so slopes break into spurs and gullies. A little hillslope creep rounds the edges. Deterministic.
import type { Terrain } from './terrain';

export interface ErodeOptions {
  /** passes of routing + incision */
  iters: number;
  /** incision rate per pass (A in cells, distances in cells) */
  k: number;
  /** drainage-area exponent (0.4–0.6) */
  m?: number;
  /** hillslope creep per pass (0–0.25) */
  creep?: number;
  /** how easily the ground at (x, z) wears (0 = hard rock, 1 = normal); default 1 everywhere */
  erodibility?: (x: number, z: number) => number;
  /** fill hollows (lakes silt up) */
  fill?: boolean;
}

export interface Drainage { order: Int32Array; rcv: Int32Array; area: Float32Array; key: Float32Array; flood: Int32Array }

const DX = [1, -1, 0, 0, 1, -1, 1, -1], DZ = [0, 0, 1, -1, 1, 1, -1, -1];

/** route water over the heights: pop order from the edges inwards, each cell's receiver, and drainage area in cells */
export function drainage(h: Float32Array, nx: number, nz: number, prev?: Drainage): Drainage {
  const n = nx * nz;
  if (prev) return route(h, nx, nz, prev.order, prev.flood, prev.key);
  const order = new Int32Array(n), rcv = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const key = new Float32Array(n); // flood level (filled height)
  // binary heap of cell indices keyed by flood level (keys held alongside, not looked up)
  const heap = new Int32Array(n), hk = new Float32Array(n); let hn = 0;
  const push = (i: number) => {
    const ki = key[i]; let c = hn++;
    while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= ki) break; heap[c] = heap[p]; hk[c] = hk[p]; c = p; }
    heap[c] = i; hk[c] = ki;
  };
  const pop = () => {
    const top = heap[0]; hn--;
    const li = heap[hn], lk = hk[hn]; let c = 0;
    for (;;) {
      let s = 2 * c + 1; if (s >= hn) break;
      if (s + 1 < hn && hk[s + 1] < hk[s]) s++;
      if (hk[s] >= lk) break;
      heap[c] = heap[s]; hk[c] = hk[s]; c = s;
    }
    heap[c] = li; hk[c] = lk;
    return top;
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue;
    const idx = j * nx + i; key[idx] = h[idx]; done[idx] = 1; push(idx);
  }
  let k = 0;
  while (hn > 0) {
    const c = pop(); order[k++] = c;
    const ci = c % nx, cj = (c - ci) / nx;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const nb = nj * nx + ni; if (done[nb]) continue;
      done[nb] = 1; rcv[nb] = c; key[nb] = Math.max(h[nb], key[c] + 1e-4); push(nb);
    }
  }
  return route(h, nx, nz, order, rcv, key);
}

/** drainage area and wear-down receivers over a flooded surface (the flood is reused between passes: it changes little) */
function route(h: Float32Array, nx: number, nz: number, order: Int32Array, flood: Int32Array, key: Float32Array): Drainage {
  const n = nx * nz, rcv = flood.slice(), area = new Float32Array(n).fill(1);
  // drainage area spread over every lower neighbour by its fall (multiple flow directions): single-direction routing
  // drew the gullies as long straight and diagonal lines
  const w = new Float32Array(8);
  for (let o = n - 1; o >= 0; o--) {
    const c = order[o]; if (rcv[c] < 0) continue;
    const ci = c % nx, cj = (c - ci) / nx; let sum = 0;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q]; w[q] = 0;
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const dk = key[c] - key[nj * nx + ni];
      if (dk > 0) { w[q] = q < 4 ? dk : dk * 0.7071; sum += w[q]; }
    }
    if (sum <= 0) { area[rcv[c]] += area[c]; continue; }
    for (let q = 0; q < 8; q++) if (w[q] > 0) area[(cj + DZ[q]) * nx + ci + DX[q]] += area[c] * w[q] / sum;
  }
  // the cell each one wears down towards: its steepest lower neighbour, else where the flood came from
  for (let c = 0; c < n; c++) {
    if (rcv[c] < 0) continue;
    const ci = c % nx, cj = (c - ci) / nx; let best = 0, bi = -1;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const s = (h[c] - h[nj * nx + ni]) / (q < 4 ? 1 : 1.4142);
      if (s > best) { best = s; bi = nj * nx + ni; }
    }
    if (bi >= 0) rcv[c] = bi;
  }
  return { order, rcv, area, key, flood };
}

export function erode(t: Terrain, o: ErodeOptions): Drainage {
  const { nx, nz } = t, n = nx * nz, h = t.heights, m = o.m ?? 0.5, creep = o.creep ?? 0.1;
  const kf = new Float32Array(n).fill(1);
  if (o.erodibility) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) kf[j * nx + i] = o.erodibility(t.minX + i * t.res, t.minZ + j * t.res);
  const tmp = new Float32Array(n);
  let d = drainage(h, nx, nz);
  for (let it = 0; it < o.iters; it++) {
    if (it > 0) d = drainage(h, nx, nz, it % 3 === 0 ? undefined : d);
    const { order, rcv, area } = d;
    for (let k = 0; k < n; k++) {
      const c = order[k], r = rcv[c]; if (r < 0) continue;
      const dist = (c % nx !== r % nx && Math.abs(c - r) !== nx) ? 1.4142 : 1;
      if (h[c] > h[r]) {
        const F = o.k * kf[c] * (m === 0.5 ? Math.sqrt(area[c]) : Math.pow(area[c], m)) / dist;
        h[c] = (h[c] + F * h[r]) / (1 + F);
      } else if (o.fill) h[c] = h[r] + 1e-4;
    }
    // hillslope creep, scaled by erodibility (rock faces keep their edges)
    if (creep > 0) {
      tmp.set(h);
      for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const c = j * nx + i;
        const lap = tmp[c - 1] + tmp[c + 1] + tmp[c - nx] + tmp[c + nx] - 4 * tmp[c];
        h[c] += creep * kf[c] * lap * 0.25;
      }
    }
  }
  return drainage(h, nx, nz);
}
