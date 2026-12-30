// The solid world as a man or a bullet meets it: the ground exactly as it is drawn, walls and houses as boxes, boulders
// as rough ellipsoids. Khyber 1879 worked sight and cover out on a 4 m grid, which is too coarse for one man and one bullet.
import type { Box, Rock, Terrain } from '../terrain/terrain';
import { clamp } from '../core/math';

export interface Hit { t: number; x: number; y: number; z: number; kind: 'ground' | 'box' | 'rock'; box?: Box }
const BUCKET = 16;

export class Space {
  private rocks = new Map<number, Rock[]>();
  private bases = new Map<Box, number>();
  constructor(readonly t: Terrain) {
    for (const r of t.rocks) if (r.s > 0.7) {
      const k = Math.floor(r.z / BUCKET) * 4096 + Math.floor(r.x / BUCKET); let l = this.rocks.get(k); if (!l) this.rocks.set(k, l = []); l.push(r);
    }
  }
  /** height of the drawn ground: each 4 m cell is two triangles, split as the renderer splits it */
  y(x: number, z: number): number {
    const t = this.t, fx = clamp((x - t.minX) / t.res, 0, t.nx - 1.001), fz = clamp((z - t.minZ) / t.res, 0, t.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * t.nx + i, h = t.heights;
    const a = h[k], b = h[k + 1], c = h[k + t.nx], d = h[k + t.nx + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  /** where a man's feet are: the ground, or the top of a rubble heap he is crossing */
  walkY(x: number, z: number): number {
    let up = 0;
    this.t.boxesNear(x, z, 1, b => {
      if (b.kind !== 'rubble') return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = Math.abs((x - b.x) * c - (z - b.z) * s) / (b.w / 2), lz = Math.abs((x - b.x) * s + (z - b.z) * c) / (b.d / 2);
      up = Math.max(up, b.h * 0.7 * clamp((1 - Math.max(lx, lz)) * 2.5, 0, 1));
    });
    return this.y(x, z) + up;
  }
  /** a structure stands on the lowest ground under it (as drawn) */
  base(b: Box): number {
    let y = this.bases.get(b);
    if (y === undefined) {
      y = Infinity;
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.min(y, this.t.heightAt(b.x + ox * b.w / 2 * Math.cos(b.yaw), b.z + oz * b.d / 2));
      this.bases.set(b, y);
    }
    return y;
  }
  private rocksNear(x: number, z: number, r: number, fn: (q: Rock) => void) {
    for (let j = Math.floor((z - r) / BUCKET); j <= Math.floor((z + r) / BUCKET); j++) for (let i = Math.floor((x - r) / BUCKET); i <= Math.floor((x + r) / BUCKET); i++) for (const q of this.rocks.get(j * 4096 + i) ?? []) fn(q);
  }
  /** the first thing a straight line from a to b strikes */
  ray(ax: number, ay: number, az: number, bx: number, by: number, bz: number, /** a bullet: canvas does not stop it */ bullet = false): Hit | null {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-6) return null;
    let best = 2, kind: Hit['kind'] = 'ground', box: Box | undefined;
    // the ground: strides as long as the clearance allows, then halving in
    let s = 0, prev = 0;
    while (s < L) {
      const k = s / L, gap = ay + dy * k - this.y(ax + dx * k, az + dz * k);
      if (gap < 0) {
        let lo = prev / L, hi = k;
        for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ay + dy * m < this.y(ax + dx * m, az + dz * m)) hi = m; else lo = m; }
        best = hi; break;
      }
      prev = s; s += clamp(gap * 0.45, 0.4, 14); if (s >= L && prev < L - 1e-3) s = Math.min(s, L);
      if (s === L) { if (by < this.y(bx, bz)) best = 1; break; }
    }
    // structures and boulders along the way
    const n = Math.max(1, Math.ceil(L / 14)), half = L / n / 2 + 1;
    for (let q = 0; q < n; q++) {
      const m = (q + 0.5) / n; if (m - 1 / n > best) break;
      const mx = ax + dx * m, mz = az + dz * m;
      this.t.boxesNear(mx, mz, half, b => {
        if (b.kind === 'abatis' || (bullet && b.kind === 'tent')) return;
        const c = Math.cos(b.yaw), sn = Math.sin(b.yaw), y0 = this.base(b), H = b.h * (b.kind === 'rubble' ? 0.7 : b.kind === 'sangar' ? 0.85 : 1);
        const lx = (ax - b.x) * c - (az - b.z) * sn, lz = (ax - b.x) * sn + (az - b.z) * c, ux = dx * c - dz * sn, uz = dx * sn + dz * c;
        let t0 = 0, t1 = 1;
        for (const [p, u, lo, hi] of [[lx, ux, -b.w / 2, b.w / 2], [lz, uz, -b.d / 2, b.d / 2], [ay, dy, y0 - 1, y0 + H]]) {
          if (Math.abs(u) < 1e-9) { if (p < lo || p > hi) return; continue; }
          let e = (lo - p) / u, f = (hi - p) / u; if (e > f) { const w = e; e = f; f = w; }
          t0 = Math.max(t0, e); t1 = Math.min(t1, f); if (t0 > t1) return;
        }
        if (t0 < best) { best = t0; kind = 'box'; box = b; }
      });
      this.rocksNear(mx, mz, half + 2, r => {
        const R = 0.52 * r.s, V = 0.36 * r.s, cy = this.y(r.x, r.z) + 0.09 * r.s;
        const ox = (ax - r.x) / R, oy = (ay - cy) / V, oz = (az - r.z) / R, ex = dx / R, ey = dy / V, ez = dz / R;
        const A = ex * ex + ey * ey + ez * ez, B = ox * ex + oy * ey + oz * ez, C = ox * ox + oy * oy + oz * oz - 1, D = B * B - A * C;
        if (D < 0 || C < 0) return; const t = (-B - Math.sqrt(D)) / A;
        if (t >= 0 && t <= 1 && t < best) { best = t; kind = 'rock'; box = undefined; }
      });
    }
    return best <= 1 ? { t: best, x: ax + dx * best, y: ay + dy * best, z: az + dz * best, kind, box } : null;
  }
  /** how clearly b is seen from a: 0 hidden … 1 clear; bushes, trees and crops thin it out */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    const h = this.ray(ax, ay, az, bx, by, bz); if (h && h.t < 0.995) return 0;
    const t = this.t, dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dz), n = Math.ceil(L / 3); let v = 1;
    for (let i = 1; i < n; i++) {
      const k = i / n, x = ax + dx * k, z = az + dz * k, q = t.idxAt(x, z);
      if (!t.veg[q] && !t.crop[q]) continue;
      const up = ay + dy * k - t.heights[q];
      if (t.veg[q] && up < 5) v *= 1 - Math.min(0.8, t.veg[q] * 3);
      if (t.crop[q] && up < 1.3) v *= 0.75;
      if (v < 0.05) return 0;
    }
    return v;
  }
  /** keep a man of radius r out of walls, houses and boulders */
  push(p: { x: number; z: number }, r: number): Box | null {
    let hit: Box | null = null;
    for (let it = 0; it < 2; it++) {
      this.t.boxesNear(p.x, p.z, 1.5, b => {
        if (b.kind === 'rubble' || b.kind === 'abatis' || b.h < 0.6) return;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw); let lx = (p.x - b.x) * c - (p.z - b.z) * s, lz = (p.x - b.x) * s + (p.z - b.z) * c;
        const hw = b.w / 2, hd = b.d / 2, qx = clamp(lx, -hw, hw), qz = clamp(lz, -hd, hd), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d >= r) return; hit = b;
        if (d > 1e-5) { lx = qx + ex / d * r; lz = qz + ez / d * r; }
        else if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx || 1) * (hw + r); else lz = Math.sign(lz || 1) * (hd + r);
        p.x = b.x + lx * c + lz * s; p.z = b.z - lx * s + lz * c;
      });
    }
    this.rocksNear(p.x, p.z, 2, q => {
      if (q.s < 1.25) return; const R = 0.46 * q.s + r, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
      if (d < R) { const k = d > 1e-4 ? R / d : 0; p.x = q.x + (k ? dx * k : R); p.z = q.z + dz * k; }
    });
    return hit;
  }
}
