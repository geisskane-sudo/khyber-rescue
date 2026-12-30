// Rule-based terrain features placed on top of a map's base ground: field patchworks (stubble,
// standing crops, ploughland, flooded plots) divided by banks, irrigation ditches and low mud walls,
// and lone qalas (walled farmsteads with corner towers). Used by both set maps and by skirmish,
// where the seed and density vary so the ground differs from game to game.
import { Terrain, Ground } from './terrain';
import { Rng, fbm } from '../core/rng';
import { pickSp } from './flora';

export interface FeatureOptions {
  /** 0 = none (plain fields, no qalas), 1 = normal, 2 = dense */
  density: number;
  seed: number;
  /** override the number of lone qalas (testing) */
  qalas?: number;
}
export const DEFAULT_FEATURES: FeatureOptions = { density: 1, seed: 1 };

/** a circle to keep qalas away from (landmarks, objectives, crossings) */
export interface Keep { x: number; z: number; r: number; }

/** integer hash → [0,1) */
function hash01(a: number, b: number, s: number) {
  let h = (a * 374761393 + b * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** jittered boundaries along one axis of the plot lattice */
function lattice(rng: Rng, lo: number, hi: number, min: number, max: number) {
  const out = [lo];
  while (out[out.length - 1] < hi) out.push(out[out.length - 1] + rng.range(min, max));
  return out;
}
function findCell(b: number[], v: number) {
  let lo = 0, hi = b.length - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (b[m] <= v) lo = m; else hi = m - 1; }
  return lo;
}

const isFieldish = (g: number) => g === Ground.Field;
const isOpen = (g: number) => g === Ground.Dirt || g === Ground.Scrub || g === Ground.Field;
const isPlot = (g: number) => g === Ground.Field || g === Ground.Green || g === Ground.Crop || g === Ground.Ploughed || g === Ground.Flooded || g === Ground.Bank || g === Ground.Ditch;

/** value noise in [0,1) on a grid of `cell` metres: neighbouring plots get related crops, so colours run in patches */
function valueNoise(x: number, z: number, cell: number, s: number) {
  const fx = x / cell, fz = z / cell, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const sm = (k: number) => k * k * (3 - 2 * k), a = sm(tx), b = sm(tz);
  const h = (i: number, j: number) => hash01(i, j, s);
  return (h(ix, iz) * (1 - a) + h(ix + 1, iz) * a) * (1 - b) + (h(ix, iz + 1) * (1 - a) + h(ix + 1, iz + 1) * a) * b;
}

/**
 * The way a block of fields runs (owner, 2026-12-09: fields parallel to the road, not one tilt for the whole map):
 * along the main line of the road near it; else along the river; else along the contour; else at random.
 * Returns the yaw of the plots' long (u) axis, which points along (cos yaw, -sin yaw).
 */
function clusterYaw(t: Terrain, cells: number[], rng: Rng) {
  const { nx, res } = t;
  let cx = 0, cz = 0;
  for (const k of cells) { cx += t.minX + (k % nx) * res; cz += t.minZ + Math.floor(k / nx) * res; }
  cx /= cells.length; cz /= cells.length;
  let ext = 0;
  for (const k of cells) ext = Math.max(ext, Math.hypot(t.minX + (k % nx) * res - cx, t.minZ + Math.floor(k / nx) * res - cz));
  const axis = (want: (g: number) => boolean) => {
    const R = ext + 90, i0 = t.vx(cx - R), i1 = t.vx(cx + R), j0 = t.vz(cz - R), j1 = t.vz(cz + R);
    let sw = 0, mx = 0, mz = 0; const pts: [number, number, number][] = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!want(t.ground[j * nx + i])) continue;
      const x = t.minX + i * res, z = t.minZ + j * res, d = Math.hypot(x - cx, z - cz);
      if (d > R) continue;
      const w = 1 / (1 + (d / Math.max(80, ext)) ** 2);
      pts.push([x, z, w]); sw += w; mx += x * w; mz += z * w;
    }
    if (pts.length < 15) return null;
    mx /= sw; mz /= sw;
    let sxx = 0, szz = 0, sxz = 0;
    for (const [x, z, w] of pts) { sxx += w * (x - mx) ** 2; szz += w * (z - mz) ** 2; sxz += w * (x - mx) * (z - mz); }
    const tr = sxx + szz, det = sxx * szz - sxz * sxz, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr - l1;
    if (l1 < 3 * Math.max(l2, 1e-6)) return null; // no clear line
    return -0.5 * Math.atan2(2 * sxz, sxx - szz);
  };
  const road = axis(g => g === Ground.Track);
  if (road !== null) return road;
  const river = axis(g => g === Ground.Water || g === Ground.Ford);
  if (river !== null) return river;
  // square with the walls about (Kandahar's gardens): the mean of the walls' bearings within reach, folded to a quarter turn
  {
    let sx = 0, sz = 0;
    for (const b of t.boxes) {
      if (b.kind !== 'wall' || Math.hypot(b.x - cx, b.z - cz) > ext + 150) continue;
      sx += Math.cos(4 * b.yaw) * b.w; sz += Math.sin(4 * b.yaw) * b.w;
    }
    if (Math.hypot(sx, sz) > 200) return Math.atan2(sz, sx) / 4;
  }
  // along the contour: across the mean slope
  let gx = 0, gz = 0;
  for (const k of cells) { const x = t.minX + (k % nx) * res, z = t.minZ + Math.floor(k / nx) * res; gx += t.heightAt(x + res, z) - t.heightAt(x - res, z); gz += t.heightAt(x, z + res) - t.heightAt(x, z - res); }
  if (Math.hypot(gx, gz) / cells.length > 0.02 * res) return -Math.atan2(gx, -gz);
  return rng.range(-0.5, 0.5);
}

/**
 * Turn the map's field areas into a patchwork of whole rectangular plots, each edged by banks or irrigation
 * ditches and some partly walled. A plot is laid only where the whole rectangle is open farmland (no road,
 * water, building or orchard inside it), so every plot has a clean, readable outline; field ground that
 * no whole plot covers stays as fallow. Call after rocks and vegetation are scattered, before `finalizeCover`.
 *
 * Since 2026-12-09 (owner's photos of Afghan fields; the old lattice looked like a checkerboard): each block of
 * fields is laid out on its own, running along its road (`clusterYaw`); plots are strips longer along the road
 * than across, set out row by row with each row's divisions staggered (no grid of squares); a plot too big for
 * the ground is halved; crops run in patches (value noise) rather than at random from plot to plot.
 */
export function addFieldPatchwork(t: Terrain, o: FeatureOptions) {
  if (o.density <= 0) return;
  const rng = new Rng(o.seed * 31 + 7);
  const { nx, nz, res } = t;
  const seed = o.seed * 101 + 3;
  const plotType = (x: number, z: number, k: number) => {
    // owner (2026-11-18): mostly green crops in several shades, some standing grain, fallow and ploughland
    // (no flooded plots since 2026-12-08); patches of the same crop, with some odd plots among them
    const h = 0.8 * valueNoise(x, z, 140, seed + 5) + 0.2 * hash01(k, 3, seed);
    return h < 0.2 ? Ground.Field : h < 0.55 ? Ground.Green : h < 0.72 ? Ground.Crop : Ground.Ploughed;
  };
  const bankH = 0.6, ditchD = 0.9, edge = res * 0.55;
  const field = new Uint8Array(nx * nz);
  for (let i = 0; i < field.length; i++) field[i] = isFieldish(t.ground[i]) ? 1 : 0;
  // keep plots clear of the buildings already on the map (villages, hamlets, qalas, forts): 8 m round houses
  // and towers, 4 m from walls (owner, 2026-12-09: settlements sat on fields)
  const built = new Uint8Array(nx * nz);
  for (const b of t.boxes) {
    const pad = b.kind === 'house' || b.kind === 'tower' ? 8 : b.kind === 'wall' ? 4 : 0;
    if (!pad) continue;
    const R = Math.hypot(b.w, b.d) / 2 + pad, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    for (let z = b.z - R; z <= b.z + R; z += res) for (let x = b.x - R; x <= b.x + R; x += res) {
      if (!t.inBounds(x, z)) continue;
      const dx = x - b.x, dz = z - b.z, u = dx * c - dz * s, v = dx * s + dz * c;
      if (Math.abs(u) <= b.w / 2 + pad && Math.abs(v) <= b.d / 2 + pad) built[t.idxAt(x, z)] = 1;
    }
  }
  // blocks of field ground (8-connected)
  const comp = new Int32Array(nx * nz).fill(-1), clusters: number[][] = [];
  for (let i0 = 0; i0 < field.length; i0++) {
    if (!field[i0] || comp[i0] >= 0) continue;
    const id = clusters.length, cells = [i0]; comp[i0] = id;
    for (let q = 0; q < cells.length; q++) {
      const k = cells[q], ci = k % nx, cj = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const kk = jj * nx + ii; if (field[kk] && comp[kk] < 0) { comp[kk] = id; cells.push(kk); }
      }
    }
    clusters.push(cells);
  }
  // a big block is laid out in tiles about 240 m across, each running along its own stretch of road or river
  {
    const TILE = 240, split: number[][] = [], key = new Map<string, number>();
    for (const cells of clusters) {
      key.clear();
      for (const k of cells) {
        const x = t.minX + (k % nx) * res, z = t.minZ + Math.floor(k / nx) * res;
        const kk = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
        let id = key.get(kk);
        if (id === undefined) { id = split.length; key.set(kk, id); split.push([]); }
        split[id].push(k);
      }
    }
    clusters.length = 0;
    split.forEach((cells, id) => { clusters.push(cells); for (const k of cells) comp[k] = id; });
  }
  const plotOf = new Int32Array(nx * nz).fill(-1);
  const sides: [number, number, number, number][] = []; // per plot: edge kind for sides u0, u1, v0, v1 (0 none, 1 bank, 2 ditch)
  const dh = new Float32Array(nx * nz);
  // plots already on the map (Kandahar's vineyards) are not this patchwork's: walls and tree rows skip them
  const first0 = t.plots.length;
  let firstYaw = true;
  for (let cid = 0; cid < clusters.length; cid++) {
    const cells = clusters[cid];
    if (cells.length < 12) continue;
    const yaw = clusterYaw(t, cells, rng), c = Math.cos(yaw), s = Math.sin(yaw);
    if (firstYaw) { t.cropYaw = yaw; firstYaw = false; }
    // world point from plot coordinates (u along the road, v across), and back
    const W = (u: number, v: number) => ({ x: u * c + v * s, z: -u * s + v * c });
    let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
    for (const k of cells) {
      const x = t.minX + (k % nx) * res, z = t.minZ + Math.floor(k / nx) * res, u = x * c - z * s, v = x * s + z * c;
      umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v);
    }
    const fits = (u0: number, u1: number, v0: number, v1: number) => {
      let n = 0, nf = 0;
      for (let u = u0 + 1; u <= u1 - 1; u += res / 2)
        for (let v = v0 + 1; v <= v1 - 1; v += res / 2) {
          const p = W(u, v);
          if (!t.inBounds(p.x, p.z, 6)) return false;
          const idx = t.idxAt(p.x, p.z);
          if (!isOpen(t.ground[idx]) || t.solid[idx] || t.block[idx] > 0 || built[idx] || t.slopeAt(p.x, p.z) > 0.18 || plotOf[idx] >= 0) return false;
          n++; if (comp[idx] === cid) nf++;
        }
      return n >= 4 && nf >= n * 0.4;
    };
    // rows across the road's line, each divided along it at its own places
    const chosen: [number, number, number, number][] = [];
    const V = lattice(rng, vmin - rng.range(0, 20) - 4, vmax + 4, 14, 30);
    for (let iv = 0; iv < V.length - 1; iv++) {
      const v0 = V[iv], v1 = V[iv + 1];
      const U = lattice(rng, umin - rng.range(0, 60) - 4, umax + 4, 30, 85);
      for (let iu = 0; iu < U.length - 1; iu++) {
        const u0 = U[iu], u1 = U[iu + 1];
        if (fits(u0, u1, v0, v1)) { chosen.push([u0, u1, v0, v1]); continue; }
        // too big for the ground here: try either half along the road, then across
        const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
        let any = false;
        if (u1 - u0 > 34) for (const [a, b] of [[u0, um], [um, u1]]) if (fits(a, b, v0, v1)) { chosen.push([a, b, v0, v1]); any = true; }
        if (!any && v1 - v0 > 22) for (const [a, b] of [[v0, vm], [vm, v1]]) if (fits(u0, u1, a, b)) chosen.push([u0, u1, a, b]);
      }
    }
    // second pass: lay the chosen plots (done separately so one plot's banks, ditches and new ground
    // don't disqualify its neighbours)
    for (const [u0, u1, v0, v1] of chosen) {
      const id = t.plots.length;
      const mid = W((u0 + u1) / 2, (v0 + v1) / 2);
      const type = plotType(mid.x, mid.z, id);
      const sd = [0, 1, 2, 3].map(k => { const h = hash01(id * 4 + k, cid, seed + 17); return h < 0.45 ? 1 : h < 0.8 ? 2 : 0; }) as [number, number, number, number];
      sides.push(sd);
      t.plots.push({ x: mid.x, z: mid.z, w: u1 - u0, d: v1 - v0, yaw, type });
      for (let u = u0 + 0.5; u < u1; u += res / 2)
        for (let v = v0 + 0.5; v < v1; v += res / 2) {
          const p = W(u, v), idx = t.idxAt(p.x, p.z);
          if (plotOf[idx] >= 0 || !isOpen(t.ground[idx]) || t.block[idx] > 0) continue;
          // the cell's own centre decides which plot (and which edge) it belongs to
          const ci = idx % nx, cj = (idx / nx) | 0;
          const cx = t.minX + ci * res, cz = t.minZ + cj * res;
          const cu = cx * c - cz * s, cv = cx * s + cz * c;
          if (cu < u0 || cu >= u1 || cv < v0 || cv >= v1) continue;
          plotOf[idx] = id;
          const d = [cu - u0, u1 - cu, cv - v0, v1 - cv], m = Math.min(...d);
          let g = type;
          if (m < edge) {
            const e = sd[d.indexOf(m)];
            if (e === 1) { g = Ground.Bank; dh[idx] = bankH; }
            else if (e === 2) { g = Ground.Ditch; dh[idx] = -ditchD; }
          }
          t.ground[idx] = g; t.veg[idx] = 0;
          if (g === Ground.Crop) t.crop[idx] = 1;
        }
    }
  }
  for (let i = 0; i < dh.length; i++) t.heights[i] += dh[i];
  // a plot's corners (inset from its edge), in order round it: u0v0, u1v0, u1v1, u0v1
  const cornersOf = (pl: { x: number; z: number; w: number; d: number; yaw: number }, inset: number) => {
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), hu = pl.w / 2 - inset, hv = pl.d / 2 - inset;
    const P = (u: number, v: number) => ({ x: pl.x + u * c + v * s, z: pl.z - u * s + v * c });
    return [P(-hu, -hv), P(hu, -hv), P(hu, hv), P(-hu, hv)];
  };
  // nothing growing wild or lying loose in a worked plot
  t.rocks = t.rocks.filter(r => plotOf[t.idxAt(r.x, r.z)] < 0);
  t.trees = t.trees.filter(tr => tr.kind !== 'scrub' || plotOf[t.idxAt(tr.x, tr.z)] < 0);
  // low mud walls bounding some plots on one to three sides (standing crops most often), each with a gateway
  const dense = o.density >= 2;
  const wallSide = (ax: number, az: number, bx: number, bz: number, gate: boolean) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
    const gate0 = gate ? 0.5 - 3 / L : 2, gate1 = gate ? 0.5 + 3 / L : 2;
    let start = -1;
    const flush = (k: number) => {
      if (start >= 0 && (k - start) * L / n >= 6) {
        const t0 = start / n, t1 = k / n;
        const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        t.addBox({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.hypot(x1 - x0, z1 - z0), d: 0.6, h: 1.3, yaw: Math.atan2(-(z1 - z0), x1 - x0), kind: 'wall' });
      }
      start = -1;
    };
    for (let k = 0; k <= n; k++) {
      const f = k / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      const idx = t.idxAt(x, z), g = t.ground[idx];
      const ok = plotOf[idx] >= 0 && (f < gate0 || f > gate1) && g !== Ground.Track && g !== Ground.Water && g !== Ground.Ford && !t.solid[idx];
      if (ok && start < 0) start = k;
      else if (!ok) flush(k);
    }
    flush(n);
  };
  t.plots.forEach((pl, id) => {
    if (id < first0) return;
    const pWall = pl.type === Ground.Crop ? (dense ? 0.6 : 0.42) : pl.type === Ground.Field ? 0 : (dense ? 0.3 : 0.18);
    const r = hash01(id, 7, seed + 41);
    if (r >= pWall) return;
    const nSides = 1 + Math.floor(hash01(id, 11, seed + 43) * 3); // 1–3 sides, never fully enclosed
    const first = Math.floor(hash01(id, 13, seed + 47) * 4);
    const corners = cornersOf(pl, 1);
    for (let k = 0; k < nSides; k++) {
      const a = corners[(first + k) % 4], b = corners[(first + k + 1) % 4];
      wallSide(a.x, a.z, b.x, b.z, k === 0);
    }
  });
  // rows of poplars and mulberries along some field edges (owner, 2026-11-18), most often beside a channel
  const rng2 = new Rng(o.seed * 77 + 5);
  const plantTree = (x: number, z: number, h: number, r: number, sp = 'poplar') => {
    const idx = t.idxAt(x, z);
    if (!t.inBounds(x, z, 3) || t.solid[idx] || t.block[idx] > 0.3) return;
    const g = t.ground[idx];
    if (g === Ground.Track || g === Ground.Water || g === Ground.Ford || g === Ground.Village) return;
    t.trees.push({ x, z, h, r, kind: 'tree', sp });
    for (let oz = -r; oz <= r; oz += res) for (let ox = -r; ox <= r; ox += res) {
      const i = t.idxAt(x + ox, z + oz); t.veg[i] = Math.max(t.veg[i], 0.04); t.cover[i] = Math.max(t.cover[i], 0.12);
    }
  };
  t.plots.forEach((pl, id) => {
    if (id < first0) return;
    const sd = sides[id - first0];
    const corners = cornersOf(pl, 0.5);
    // edges: u0 (corners 3→0), u1 (1→2), v0 (0→1), v1 (2→3)
    const edges: [number, number, number][] = [[3, 0, sd[0]], [1, 2, sd[1]], [0, 1, sd[2]], [2, 3, sd[3]]];
    for (const [a, b, kind] of edges) {
      if (hash01(id * 4 + a, b, seed + 61) > (kind === 2 ? 0.2 : 0.07) * (dense ? 1.5 : 1)) continue;
      const A = corners[a], B = corners[b], L = Math.hypot(B.x - A.x, B.z - A.z);
      const gap = rng2.range(5, 7.5);
      for (let d = gap / 2; d < L; d += gap) {
        const f = d / L;
        // mostly poplars; a mulberry here and there (drawn lower and rounder; same footprint on the grid)
        const px = A.x + (B.x - A.x) * f + rng2.range(-0.6, 0.6), pz = A.z + (B.z - A.z) * f + rng2.range(-0.6, 0.6), ph = rng2.range(7, 11), pr = rng2.range(1.0, 1.5);
        if (pickSp(px, pz, ['p', 'p', 'p', 'm']) === 'm') plantTree(px, pz, ph, pr, 'mulberry'); else plantTree(px, pz, ph, pr);
      }
    }
  });
  addRiverside(t, o);
  addHomesteads(t, o);
}

/** green banks and willows along the river (owner, 2026-11-18): trees on the low ground beside the water */
function addRiverside(t: Terrain, o: FeatureOptions) {
  if (t.waterLevel < -1e8) return;
  const rng = new Rng(o.seed * 91 + 17);
  const { nx, nz, res } = t;
  for (let j = 8; j < nz - 8; j++) for (let i = 8; i < nx - 8; i++) {
    const idx = j * nx + i, g = t.ground[idx];
    if (g === Ground.Water || g === Ground.Ford || g === Ground.Track || g === Ground.Village || isPlot(g) || t.block[idx] > 0) continue;
    const h = t.heights[idx] - t.waterLevel;
    if (h < 0.3 || h > 2.7) continue;
    // within a few cells of open water
    let near = false;
    for (let dj = -5; dj <= 5 && !near; dj++) for (let di = -5; di <= 5 && !near; di++) if (t.ground[(j + dj) * nx + i + di] === Ground.Water) near = true;
    // clear of the fords, the bridge and the roads down to them
    for (let dj = -8; dj <= 8 && near; dj += 2) for (let di = -8; di <= 8 && near; di += 2) { const q = t.ground[(j + dj) * nx + i + di]; if (q === Ground.Ford || q === Ground.Track) near = false; }
    // (thick belts with gaps between them: owner's photos, 2026-12-22)
    if (!near || !rng.chance(fbm((i * res) / 70, (j * res) / 70, o.seed + 5, 2) > -0.08 ? 0.22 : 0.02)) continue;
    const x = t.minX + i * res + rng.range(-1.5, 1.5), z = t.minZ + j * res + rng.range(-1.5, 1.5);
    const r = rng.range(2, 3.2);
    // tamarisk and willow scrub between the trees, on the stones by the water
    if (g === Ground.Gravel ? !rng.chance(0.3) : rng.chance(0.3)) { t.trees.push({ x, z, h: rng.range(1.2, 2.4), r: rng.range(1, 1.9), kind: 'scrub' }); continue; }
    t.trees.push({ x, z, h: rng.range(4.5, 8), r, kind: 'tree', sp: 'willow' });
    for (let oz = -r; oz <= r; oz += res) for (let ox = -r; ox <= r; ox += res) {
      const k = t.idxAt(x + ox, z + oz); t.veg[k] = Math.max(t.veg[k], 0.05); t.cover[k] = Math.max(t.cover[k], 0.15);
    }
  }
}

/**
 * Homesteads (owner, 2026-11-18: where there are fields there should be a building nearby): walled mud-brick
 * courtyards on open ground beside the fields, a house or two against the back wall, sometimes a second yard
 * built on, sometimes an empty walled yard. Registered in `t.qalas` so units never spawn inside.
 */
function addHomesteads(t: Terrain, o: FeatureOptions) {
  if (!t.plots.length) return;
  const rng = new Rng(o.seed * 113 + 29);
  const built = (x: number, z: number, r: number) =>
    t.qalas.some(q => Math.hypot(x - q.x, z - q.z) < r + q.r) || t.boxes.some(b => (b.kind === 'house' || b.kind === 'tower') && Math.hypot(x - b.x, z - b.z) < r);
  const freeRect = (x: number, z: number, w: number, d: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let u = -w / 2 - 3; u <= w / 2 + 3; u += 3) for (let v = -d / 2 - 3; v <= d / 2 + 3; v += 3) {
      const px = x + u * c + v * s, pz = z - u * s + v * c;
      if (!t.inBounds(px, pz, 30)) return false;
      const idx = t.idxAt(px, pz), g = t.ground[idx];
      if (isPlot(g) || t.block[idx] > 0 || t.solid[idx] || t.slopeAt(px, pz) > 0.12) return false;
      if (g === Ground.Track || g === Ground.Water || g === Ground.Ford || g === Ground.Gravel || g === Ground.Nullah || g === Ground.Orchard || g === Ground.Vineyard || g === Ground.Village) return false;
    }
    return true;
  };
  const yard = (x: number, z: number, w: number, d: number, yaw: number, houses: number, gateSide: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u: number, v: number) => ({ x: x + u * c + v * s, z: z - u * s + v * c });
    const H = 2.3, gate = 4.5;
    const side = (u0: number, v0: number, u1: number, v1: number, g: boolean) => {
      const L = Math.hypot(u1 - u0, v1 - v0);
      const parts: [number, number][] = g ? [[0, 0.5 - gate / 2 / L], [0.5 + gate / 2 / L, 1]] : [[0, 1]];
      for (const [a, b] of parts) {
        const A = P(u0 + (u1 - u0) * a, v0 + (v1 - v0) * a), B = P(u0 + (u1 - u0) * b, v0 + (v1 - v0) * b);
        t.addBox({ x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, w: Math.hypot(B.x - A.x, B.z - A.z), d: 0.7, h: H, yaw: Math.atan2(-(B.z - A.z), B.x - A.x), kind: 'wall' });
      }
    };
    side(-w / 2, -d / 2, w / 2, -d / 2, gateSide === 0); side(w / 2, -d / 2, w / 2, d / 2, gateSide === 1);
    side(w / 2, d / 2, -w / 2, d / 2, gateSide === 2); side(-w / 2, d / 2, -w / 2, -d / 2, gateSide === 3);
    // flat-roofed rooms against the wall opposite the gate
    const back = (gateSide + 2) % 4;
    for (let k = 0; k < houses; k++) {
      const hw = rng.range(7, 10), hd = rng.range(5, 6.5);
      const along = (k - (houses - 1) / 2) * (hw + 1.5);
      const pos = back === 0 ? P(along, -d / 2 + hd / 2 + 0.5) : back === 2 ? P(along, d / 2 - hd / 2 - 0.5) : back === 1 ? P(w / 2 - hd / 2 - 0.5, along) : P(-w / 2 + hd / 2 + 0.5, along);
      const ry = back === 1 || back === 3 ? yaw + Math.PI / 2 : yaw;
      t.addBox({ x: pos.x, z: pos.z, w: hw, d: hd, h: rng.range(3.0, 3.6), yaw: ry, kind: 'house' });
    }
    // bare beaten earth inside
    for (let u = -w / 2 + 1; u <= w / 2 - 1; u += t.res / 2) for (let v = -d / 2 + 1; v <= d / 2 - 1; v += t.res / 2) {
      const p = P(u, v), i = t.idxAt(p.x, p.z);
      if (!t.solid[i]) { t.ground[i] = Ground.Village; t.veg[i] = 0; }
    }
  };
  const order = t.plots.map((_, i) => i).sort(() => rng.next() - 0.5);
  const cap = 2 + o.density * 6;
  let n = 0;
  for (const id of order) {
    if (n >= cap) break;
    const pl = t.plots[id];
    if (built(pl.x, pl.z, 150)) continue;
    const yaw = pl.yaw + (rng.chance(0.5) ? 0 : Math.PI / 2) + rng.range(-0.05, 0.05);
    const w = rng.range(22, 34), d = rng.range(18, 28);
    let spot: { x: number; z: number } | null = null;
    for (let tries = 0; tries < 24 && !spot; tries++) {
      const a = rng.range(0, Math.PI * 2), r = rng.range(30, 80);
      const x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r;
      if (freeRect(x, z, w, d, yaw)) spot = { x, z };
    }
    if (!spot) continue;
    const empty = rng.chance(0.2);
    yard(spot.x, spot.z, w, d, yaw, empty ? 0 : 1 + rng.int(0, 1), rng.int(0, 3));
    let R = Math.hypot(w, d) / 2;
    // a second yard built on beside the first
    if (!empty && rng.chance(0.35)) {
      const w2 = rng.range(16, 24), c = Math.cos(yaw), s = Math.sin(yaw), off = w / 2 + w2 / 2;
      const x2 = spot.x + off * c, z2 = spot.z - off * s;
      if (freeRect(x2 + 2 * c, z2 - 2 * s, w2 - 4, d - 2, yaw)) { yard(x2, z2, w2, d, yaw, rng.int(0, 1), rng.chance(0.5) ? 0 : 2); R += w2 * 0.6; }
    }
    t.qalas.push({ x: spot.x, z: spot.z, r: R });
    n++;
  }
  if (n) clearClutter(t);
}

/** half-width of a qala's walled square (m) */
export const QALA_HALF = 17;

/**
 * Place up to `count` lone qalas on flat open ground, clear of `keep` circles, tracks and water.
 * Each is surrounded by its own fields (made Ground.Field here, so call before addFieldPatchwork).
 */
export function placeQalas(t: Terrain, o: FeatureOptions, count: number, keep: Keep[], area?: (x: number, z: number) => boolean) {
  if (o.qalas !== undefined) count = o.qalas;
  if (o.density <= 0 || count <= 0) return;
  const rng = new Rng(o.seed * 57 + 11);
  const placed: Keep[] = [];
  const margin = 110;
  for (let tries = 0; tries < 900 && placed.length < count; tries++) {
    const x = rng.range(t.minX + margin, -t.minX - margin), z = rng.range(t.minZ + margin, -t.minZ - margin);
    if (area && !area(x, z)) continue;
    if (keep.some(k => Math.hypot(x - k.x, z - k.z) < k.r) || placed.some(p => Math.hypot(x - p.x, z - p.z) < 230)) continue;
    // flat, open, dry ground all round, and no road through it
    let ok = true;
    for (let r = 0; r <= 27 && ok; r += 9)
      for (let a = 0; a < 6.28 && ok; a += r ? 0.5 : 7) {
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const g = t.groundAt(px, pz);
        if (!isOpen(g) || t.slopeAt(px, pz) > 0.15 || t.isSolid(px, pz)) ok = false;
      }
    for (let r = 0; r <= 26 && ok; r += 4)
      for (let a = 0; a < 6.28 && ok; a += 0.3) { const g = t.groundAt(x + Math.cos(a) * r, z + Math.sin(a) * r); if (g === Ground.Track || g === Ground.Water || g === Ground.Ford || g === Ground.Gravel) ok = false; }
    if (!ok) continue;
    buildQala(t, x, z, rng.range(-0.6, 0.6), rng);
    placed.push({ x, z, r: QALA_HALF * 1.5 });
    // the farmstead's own fields round about
    const fr = rng.range(70, 110);
    for (let dz = -fr; dz <= fr; dz += t.res)
      for (let dx = -fr; dx <= fr; dx += t.res) {
        const d = Math.hypot(dx, dz);
        if (d < QALA_HALF * 1.6 || d > fr) continue;
        const px = x + dx, pz = z + dz;
        if (!t.inBounds(px, pz, 2)) continue;
        const i = t.idxAt(px, pz);
        if ((t.ground[i] === Ground.Dirt || t.ground[i] === Ground.Scrub) && t.slopeAt(px, pz) < 0.12) { t.ground[i] = Ground.Field; t.veg[i] = 0; }
      }
  }
  if (placed.length) clearClutter(t);
}

/**
 * Features are laid over a map after its rocks and vegetation are scattered (so the hand-made parts of a
 * set map stay exactly as they were); this clears what the new farmsteads and their fields now sit on:
 * any rock, bush or tree inside a qala, and rocks and bushes on the newly cleared fields.
 */
function clearClutter(t: Terrain) {
  const inQala = (x: number, z: number, pad: number) => t.qalas.some(q => Math.hypot(x - q.x, z - q.z) < q.r + pad);
  const cleared = (x: number, z: number) => t.groundAt(x, z) === Ground.Field;
  t.rocks = t.rocks.filter(r => !inQala(r.x, r.z, 4) && !cleared(r.x, r.z));
  const removed = t.trees.filter(tr => inQala(tr.x, tr.z, tr.r + 2) || (tr.kind === 'scrub' && cleared(tr.x, tr.z)));
  if (!removed.length) return;
  t.trees = t.trees.filter(tr => !removed.includes(tr));
  for (const tr of removed) if (tr.kind === 'tree')
    for (let oz = -tr.r; oz <= tr.r; oz += t.res) for (let ox = -tr.r; ox <= tr.r; ox += t.res) {
      const i = t.idxAt(tr.x + ox, tr.z + oz);
      if (t.block[i] > 0) continue; // a wall or tower stamped its own cover here
      t.veg[i] = 0; t.cover[i] = 0;
    }
}

/** a qala: a square of high mud walls with corner towers, one gate, living quarters against the back wall */
export function buildQala(t: Terrain, x: number, z: number, yaw: number, rng: Rng) {
  const h = QALA_HALF, c = Math.cos(yaw), s = Math.sin(yaw);
  // local (lx, lz) → world, matching Terrain.addBox's rotation convention
  const P = (lx: number, lz: number) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
  // level the site
  const y0 = t.heightAt(x, z);
  for (let dz = -h - 10; dz <= h + 10; dz += t.res / 2)
    for (let dx = -h - 10; dx <= h + 10; dx += t.res / 2) {
      const d = Math.max(Math.abs(dx), Math.abs(dz));
      const k = d < h + 4 ? 1 : 1 - (d - h - 4) / 6;
      const i = t.idxAt(x + dx, z + dz);
      t.heights[i] += (y0 - t.heights[i]) * Math.max(0, k);
      if (d < h + 1) { t.ground[i] = Ground.Village; t.crop[i] = 0; t.veg[i] = 0; }
    }
  const wallH = 3.2;
  const wall = (lx: number, lz: number, w: number, along: 'x' | 'z') => {
    const p = P(lx, lz);
    t.addBox({ x: p.x, z: p.z, w, d: 0.9, h: wallH, yaw: yaw + (along === 'x' ? 0 : Math.PI / 2), kind: 'wall' });
  };
  // gate in the front (+z local) wall
  const gate = 6, side = (2 * h - gate) / 2;
  wall(0, -h, 2 * h, 'x');
  wall(-h + side / 2, h, side, 'x'); wall(h - side / 2, h, side, 'x');
  wall(-h, 0, 2 * h, 'z'); wall(h, 0, 2 * h, 'z');
  for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const p = P(ax * h, az * h);
    t.addBox({ x: p.x, z: p.z, w: 4.5, d: 4.5, h: 7 + rng.range(0, 1.5), yaw, kind: 'tower' });
  }
  // living quarters along the back wall
  for (const lx of [-8.5, 7]) {
    const p = P(lx, -h + 4);
    t.addBox({ x: p.x, z: p.z, w: 11, d: 6, h: 3.4, yaw, kind: 'house' });
  }
  t.qalas.push({ x, z, r: h * Math.SQRT2 + 2 });
}
