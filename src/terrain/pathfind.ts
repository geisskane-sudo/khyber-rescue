// Coarse-grid A* pathfinding over the terrain, one cost grid per mobility class.
import type { Terrain } from './terrain';
import type { Mobility } from './mobility';

// 4 m cells: fine enough to see a 10 m bridge deck, a village gateway or a goat path
const CELL = 4;
/** how much dearer it is to cross in front of our own guns while they fire: a way round of some hundreds of metres is taken */
const SHUN = 7;
/** climbing a high wall counts as a way round of some 160 m, for men on foot; horses and guns cannot (owner, 2026-12-27) */
const CLIMB = 40;
const climbs = (_m: Mobility) => false; // (nobody climbs a high wall in this game)

export class Heap {
  private ids: number[] = []; private f: number[] = [];
  get size() { return this.ids.length; }
  push(id: number, f: number) {
    const a = this.ids, b = this.f; a.push(id); b.push(f);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (b[p] <= b[i]) break; [a[p], a[i]] = [a[i], a[p]]; [b[p], b[i]] = [b[i], b[p]]; i = p; }
  }
  pop(): number {
    const a = this.ids, b = this.f; const top = a[0];
    const la = a.pop()!, lb = b.pop()!;
    if (a.length) {
      a[0] = la; b[0] = lb; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && b[l] < b[m]) m = l;
        if (r < a.length && b[r] < b[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; [b[m], b[i]] = [b[i], b[m]]; i = m;
      }
    }
    return top;
  }
}

export class PathFinder {
  readonly gx: number; readonly gz: number;
  private cost = new Map<Mobility, Float32Array>();
  private gScore?: Float32Array; private came?: Int32Array; private stamp?: Uint32Array; private closedStamp?: Uint32Array; private gen = 0;
  constructor(private t: Terrain) {
    this.gx = Math.floor(t.width / CELL); this.gz = Math.floor(t.depth / CELL);
  }
  private cx(x: number) { return Math.max(0, Math.min(this.gx - 1, Math.floor((x - this.t.minX) / CELL))); }
  private cz(z: number) { return Math.max(0, Math.min(this.gz - 1, Math.floor((z - this.t.minZ) / CELL))); }
  cell(x: number, z: number) { return this.cz(z) * this.gx + this.cx(x); }
  /** cells to keep out of if there is a way round (in front of our own guns), for the search now running */
  private shun: Uint8Array | null = null;
  private wx(i: number) { return this.t.minX + (i + 0.5) * CELL; }
  private wz(j: number) { return this.t.minZ + (j + 0.5) * CELL; }

  /** build every cost grid up front so no grid is built mid-battle (that caused 100 ms+ hitches) */
  prebuild() { for (const m of ['foot', 'hillfoot', 'mounted', 'guns'] as Mobility[]) this.regions(m); }

  /** for each cell, which of its eight neighbours lie beyond a high wall: a bit each, by (dj + 1) * 3 + di + 1 */
  private walls?: Uint16Array;
  private wallEdges(): Uint16Array {
    if (!this.walls) { this.walls = new Uint16Array(this.gx * this.gz); this.markEdges(0, this.gx - 1, 0, this.gz - 1); }
    return this.walls;
  }
  private markEdges(i0: number, i1: number, j0: number, j1: number) {
    const t = this.t, W = this.gx;
    for (let j = Math.max(0, j0); j <= Math.min(this.gz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W - 1, i1); i++) {
      let e = 0; const x = this.wx(i), z = this.wz(j);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if ((di || dj) && t.highWallBetween(x, z, x + di * CELL, z + dj * CELL)) e |= 1 << ((dj + 1) * 3 + di + 1);
      this.walls![j * W + i] = e;
    }
  }

  private region = new Map<Mobility, Int32Array>();
  /** connected regions of the route grid (8-neighbour): lets an unreachable goal be answered without flooding the map */
  private regions(m: Mobility): Int32Array {
    let r = this.region.get(m);
    if (r) return r;
    const g = this.grid(m), W = this.gx, H = this.gz;
    r = new Int32Array(g.length).fill(-1);
    const stack: number[] = [], walls = climbs(m) ? null : this.wallEdges();
    let id = 0;
    for (let c0 = 0; c0 < g.length; c0++) {
      if (r[c0] !== -1 || g[c0] === Infinity) continue;
      r[c0] = id; stack.push(c0);
      while (stack.length) {
        const c = stack.pop()!, ci = c % W, cj = (c / W) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
          const nb = nj * W + ni;
          if (r[nb] === -1 && g[nb] !== Infinity && !(walls && walls[c] >> ((dj + 1) * 3 + di + 1) & 1)) { r[nb] = id; stack.push(nb); }
        }
      }
      id++;
    }
    this.region.set(m, r);
    return r;
  }

  /** whether one can get from a to b at all with this mobility (same connected region) */
  connected(ax: number, az: number, bx: number, bz: number, m: Mobility): boolean {
    const r = this.regions(m), ia = this.near(ax, az, m), ib = this.near(bx, bz, m);
    return r[ia] >= 0 && r[ia] === r[ib];
  }
  /** the point nearest (x,z) that can actually be reached from region `reg` */
  private nearestInRegion(x: number, z: number, m: Mobility, reg: number): { x: number; z: number } | null {
    const r = this.regions(m), W = this.gx, i0 = this.cx(x), j0 = this.cz(z);
    for (let rad = 0; rad < 120; rad++) {
      let best = -1, bd = Infinity;
      for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== rad) continue;
        const i = i0 + di, j = j0 + dj;
        if (i < 0 || j < 0 || i >= W || j >= this.gz) continue;
        const c = j * W + i;
        if (r[c] === reg) { const d = di * di + dj * dj; if (d < bd) { bd = d; best = c; } }
      }
      if (best >= 0) return { x: this.wx(best % W), z: this.wz((best / W) | 0) };
    }
    return null;
  }

  private cellCost(m: Mobility, i: number, j: number): number {
    const x = this.wx(i), z = this.wz(j);
    let blocked = !this.t.passable(x, z, m);
    // sample corners too, so narrow cliffs are respected
    if (!blocked) for (const [ox, oz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) if (!this.t.passable(x + ox, z + oz, m)) { blocked = true; break; }
    if (blocked) return Infinity;
    const sl = this.t.slopeAt(x, z);
    const sp = this.t.speedFactor(x, z, 0, 0, m, 0.3);
    return (1 + sl * 4) / Math.max(0.15, sp);
  }

  private grid(m: Mobility): Float32Array {
    let g = this.cost.get(m);
    if (g) return g;
    g = new Float32Array(this.gx * this.gz);
    for (let j = 0; j < this.gz; j++)
      for (let i = 0; i < this.gx; i++) g[j * this.gx + i] = this.cellCost(m, i, j);
    this.cost.set(m, g);
    return g;
  }

  /**
   * a structure has changed (a wall breached, a house brought down): recost the cells in the rectangle
   * and redo the connected regions (a few milliseconds; happens a handful of times a battle)
   */
  patch(r: { x0: number; z0: number; x1: number; z1: number }) {
    const i0 = this.cx(r.x0) - 1, i1 = this.cx(r.x1) + 1, j0 = this.cz(r.z0) - 1, j1 = this.cz(r.z1) + 1;
    if (this.walls) this.markEdges(i0 - 1, i1 + 1, j0 - 1, j1 + 1);
    for (const [m, g] of this.cost)
      for (let j = Math.max(0, j0); j <= Math.min(this.gz - 1, j1); j++)
        for (let i = Math.max(0, i0); i <= Math.min(this.gx - 1, i1); i++) g[j * this.gx + i] = this.cellCost(m, i, j);
    const ms = [...this.region.keys()];
    this.region.clear(); this.mainReg.clear(); this.regSize.clear();
    for (const m of ms) this.regions(m);
  }

  /** clear width (m) of the passage at (x,z) across the direction (dx,dz), measured on the route grid */
  passageWidth(x: number, z: number, dx: number, dz: number, m: Mobility, max = 60): number {
    const px = -dz, pz = dx, open = (lat: number, along: number) => {
      const qx = x + px * lat + dx * along, qz = z + pz * lat + dz * along;
      return this.isPassable(qx, qz, m) && !this.t.highWallBetween(qx - dx * 3, qz - dz * 3, qx + dx * 3, qz + dz * 3);
    };
    let w = 0;
    for (const sgn of [-1, 1]) {
      let d = 0;
      while (d < max / 2) {
        if (this.t.highWallBetween(x + px * sgn * d, z + pz * sgn * d, x + px * sgn * (d + 2), z + pz * sgn * (d + 2))) break;
        if (open(sgn * (d + 2), 0)) { d += 2; w += 2; continue; }
        // a rock, a house or a short wall with open ground beyond it and before and behind it: the body passes on both sides
        let far = d + 2; while (far < d + 26 && !open(sgn * (far + 2), 0)) far += 2;
        const mid = sgn * (d + far + 2) / 2;
        if (far >= d + 26 || !open(sgn * (far + 6), 0) || !open(mid, 26) || !open(mid, -26)) break;
        d = far;
      }
    }
    return Math.min(max, w) + 2;
  }

  isPassable(x: number, z: number, m: Mobility) { return this.grid(m)[this.cz(z) * this.gx + this.cx(x)] !== Infinity; }

  /** straight segment check on the coarse grid */
  clearLine(ax: number, az: number, bx: number, bz: number, m: Mobility): boolean {
    const g = this.grid(m);
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / Math.max(1, n);
      if (g[this.cz(az + (bz - az) * t) * this.gx + this.cx(ax + (bx - ax) * t)] === Infinity) return false;
    }
    return !this.t.highWallBetween(ax, az, bx, bz, 0.6); // (room for his shoulders at the end of a wall)
  }

  /**
   * a straight run that is not only passable but no slower going than its own ends: route shortcuts use this,
   * so a march or a charge goes round flooded plots, ditches and field walls by the lanes and gateways
   * instead of straight across them (2026-11-18: cavalry bogged down crossing the farmland on a straight line)
   */
  easyLine(ax: number, az: number, bx: number, bz: number, m: Mobility): boolean {
    const g = this.grid(m);
    const at = (x: number, z: number) => { const c = this.cz(z) * this.gx + this.cx(x); return this.shun?.[c] ? g[c] * SHUN : g[c]; };
    const lim = Math.max(at(ax, az), at(bx, bz)) * 1.3 + 0.15;
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / Math.max(1, n);
      const c = at(ax + (bx - ax) * t, az + (bz - az) * t);
      if (c === Infinity || c > lim) return false;
    }
    return !this.t.highWallBetween(ax, az, bx, bz, 1);
  }

  private mainReg = new Map<Mobility, number>();
  /** the largest connected region for this mobility: the open battlefield, not a cut-off ledge or hilltop */
  mainRegion(m: Mobility): number {
    let id = this.mainReg.get(m);
    if (id === undefined) {
      const r = this.regions(m), n = new Map<number, number>();
      for (let i = 0; i < r.length; i++) if (r[i] >= 0) n.set(r[i], (n.get(r[i]) ?? 0) + 1);
      let best = -1, bn = 0; for (const [k, v] of n) if (v > bn) { bn = v; best = k; }
      id = best; this.mainReg.set(m, id);
    }
    return id;
  }
  private regSize = new Map<Mobility, Map<number, number>>();
  /** nearest point to (x,z) on the main battlefield for this mobility (a spawn for horse or guns), or where he is if that
   *  is itself a wide stretch of open ground (the country behind the Kotal, cut off from the valley only by the felled
   *  trees: the Sardar and his staff were put out in front of their own lines, 2026-12-22) */
  nearestMain(x: number, z: number, m: Mobility): { x: number; z: number } {
    const reg = this.mainRegion(m), r = this.regions(m);
    const own = r[this.cz(z) * this.gx + this.cx(x)];
    if (own === reg) return { x, z };
    let n = this.regSize.get(m);
    if (!n) { n = new Map(); for (let i = 0; i < r.length; i++) if (r[i] >= 0) n.set(r[i], (n.get(r[i]) ?? 0) + 1); this.regSize.set(m, n); }
    if (own >= 0 && n.get(own)! > 0.2 * n.get(reg)!) return { x, z };
    return this.nearestInRegion(x, z, m, reg) ?? this.nearestPassable(x, z, m);
  }
  /** nearest passable point to (x,z) */
  nearestPassable(x: number, z: number, m: Mobility): { x: number; z: number } {
    if (this.isPassable(x, z, m)) return { x, z };
    for (let r = CELL; r < 200; r += CELL)
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos(a / 16 * Math.PI * 2) * r, pz = z + Math.sin(a / 16 * Math.PI * 2) * r;
        if (this.t.inBounds(px, pz, 4) && this.isPassable(px, pz, m)) return { x: px, z: pz };
      }
    return { x, z };
  }

  find(ax: number, az: number, bx: number, bz: number, m: Mobility, shun: Uint8Array | null = null): { x: number; z: number }[] {
    this.shun = shun; try { return this.search(ax, az, bx, bz, m); } finally { this.shun = null; }
  }
  /** the cell to reckon a route from at (x, z): his own, unless its middle lies beyond a high wall from him */
  private near(x: number, z: number, m: Mobility): number {
    const own = this.cell(x, z), W = this.gx, i0 = this.cx(x), j0 = this.cz(z);
    if (!this.t.highWallBetween(x, z, this.wx(i0), this.wz(j0))) return own;
    let best = own, bd = Infinity;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(this.gz - 1, j0 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(W - 1, i0 + 1); i++) {
      const d = Math.hypot(this.wx(i) - x, this.wz(j) - z);
      if (d < bd && this.grid(m)[j * W + i] !== Infinity && !this.t.highWallBetween(x, z, this.wx(i), this.wz(j))) { bd = d; best = j * W + i; }
    }
    return best;
  }
  private search(ax: number, az: number, bx: number, bz: number, m: Mobility): { x: number; z: number }[] {
    // starting on impassable ground (a house, a cliff edge): step off to open ground first
    if (!this.isPassable(ax, az, m)) {
      const st = this.nearestPassable(ax, az, m);
      if (st.x !== ax || st.z !== az) return [st, ...this.search(st.x, st.z, bx, bz, m)];
    }
    const end = this.nearestPassable(bx, bz, m);
    bx = end.x; bz = end.z;
    // goal in a region we cannot reach (a cut-off ledge, the far side of a cliff): aim for the nearest reachable point
    const reg = this.regions(m), rs = reg[this.near(ax, az, m)];
    if (rs >= 0 && reg[this.near(bx, bz, m)] !== rs) {
      const alt = this.nearestInRegion(bx, bz, m, rs);
      if (alt) { bx = alt.x; bz = alt.z; }
    }
    if (this.easyLine(ax, az, bx, bz, m)) return [{ x: bx, z: bz }];
    const g = this.grid(m), W = this.gx, shun = this.shun, walls = this.wallEdges(), over = climbs(m) ? CLIMB : Infinity;
    const s = this.near(ax, az, m), e = this.near(bx, bz, m);
    // search buffers are reused between calls; a generation stamp marks which entries are current
    if (!this.gScore || this.gScore.length !== g.length) {
      this.gScore = new Float32Array(g.length); this.came = new Int32Array(g.length);
      this.stamp = new Uint32Array(g.length); this.closedStamp = new Uint32Array(g.length);
    }
    const gen = ++this.gen;
    const gScore = this.gScore, came = this.came!, stamp = this.stamp!, closedStamp = this.closedStamp!;
    const heap = new Heap();
    gScore[s] = 0; came[s] = -1; stamp[s] = gen; heap.push(s, 0);
    const ex = e % W, ez = (e / W) | 0;
    let iter = 0, found = false, best = s, bestH = Infinity;
    while (heap.size && iter++ < 250000) {
      const cur = heap.pop();
      if (cur === e) { found = true; break; }
      if (closedStamp[cur] === gen) continue;
      closedStamp[cur] = gen;
      const ci = cur % W, cj = (cur / W) | 0;
      const hh = Math.hypot(ci - ex, cj - ez);
      if (hh < bestH) { bestH = hh; best = cur; }
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= W || nj >= this.gz) continue;
          const nb = nj * W + ni;
          if (closedStamp[nb] === gen || g[nb] === Infinity) continue;
          const step = (di && dj ? 1.414 : 1) * (g[cur] + g[nb]) * 0.5 * (shun?.[nb] ? SHUN : 1) + (walls[cur] >> ((dj + 1) * 3 + di + 1) & 1 ? over : 0);
          if (step === Infinity) continue;
          const ng = gScore[cur] + step;
          if (stamp[nb] !== gen || ng < gScore[nb]) {
            stamp[nb] = gen; gScore[nb] = ng; came[nb] = cur;
            // slightly greedy heuristic: routes stay sensible and the search visits far fewer cells
            heap.push(nb, ng + Math.hypot(ni - ex, nj - ez) * 1.25);
          }
        }
    }
    // no complete route: go to the reachable cell nearest the goal rather than straight through an obstacle
    const last = found ? e : best;
    if (last === s) return [{ x: ax, z: az }];
    if (!found) { bx = this.wx(last % W); bz = this.wz((last / W) | 0); }
    const cells: number[] = [];
    for (let c = last; c !== -1 && c !== s; c = stamp[c] === gen ? came[c] : -1) cells.push(c);
    cells.reverse();
    const pts = cells.map(c => ({ x: this.wx(c % W), z: this.wz((c / W) | 0) }));
    // (the last leg, and the first, not across the end of a wall)
    if (walls[last] && this.t.highWallBetween(pts[pts.length - 2]?.x ?? ax, pts[pts.length - 2]?.z ?? az, bx, bz)) pts.push({ x: bx, z: bz }); else pts[pts.length - 1] = { x: bx, z: bz };
    if (walls[s] && this.t.highWallBetween(ax, az, pts[0].x, pts[0].z)) pts.unshift({ x: this.wx(s % W), z: this.wz((s / W) | 0) });
    // string-pull
    const out: { x: number; z: number }[] = [];
    let px = ax, pz = az, k = 0;
    while (k < pts.length) {
      let far = k;
      // look at most ~240 m ahead: keeps string-pulling linear in route length
      for (let j = Math.min(pts.length - 1, k + 60); j > k; j--) if (this.easyLine(px, pz, pts[j].x, pts[j].z, m)) { far = j; break; }
      out.push(pts[far]); px = pts[far].x; pz = pts[far].z; k = far + 1;
    }
    return out;
  }
}
