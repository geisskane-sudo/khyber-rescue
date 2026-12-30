// Battlefield terrain: heightfield + ground types + cover + vegetation + obstacles.
// Pure data/queries: no rendering code here.
import { clamp } from '../core/math';
import type { Mobility } from './mobility';

export enum Ground { Dirt = 0, Scree = 1, Cliff = 2, Track = 3, Field = 4, Village = 5, Gravel = 6, Scrub = 7, Water = 8, Ford = 9, Orchard = 10,
  Crop = 11, Ploughed = 12, Flooded = 13, Bank = 14, Ditch = 15, Forest = 16, Nullah = 17, Vineyard = 18, Karez = 19, Green = 20 }
export const GROUND_NAMES = ['Open ground', 'Scree & boulders', 'Rock face', 'Track', 'Fallow fields', 'Village', 'Stream bed', 'Scrub', 'Deep water', 'Ford', 'Orchard',
  'Standing crops', 'Ploughed field', 'Flooded field', 'Field bank', 'Irrigation ditch', 'Pine forest', 'Nullah (dry ravine)', 'Vineyard (deep trenches)', 'Karez (well mounds)', 'Green crops'];

export interface Box { x: number; z: number; w: number; d: number; h: number; yaw: number; kind: 'house' | 'wall' | 'sangar' | 'tower' | 'emplacement' | 'rubble' | 'abatis' | 'tent';
  /** burnt brick rather than mud (drawing only) */
  brick?: boolean;
  /** seconds of work done clearing it (felled trees; sim/abatis.ts) */
  work?: number;
  /** remaining strength against shellfire (set when first hit; see sim/demolition.ts) */
  hp?: number;
  /** query stamp (Terrain.boxesNear) */
  _q?: number; }
/** protection a structure gives men behind it (and standing on its stamped cells) */
export const BOX_COVER: Record<Box['kind'], number> = { wall: 0.6, house: 0.75, tower: 0.75, sangar: 0.7, emplacement: 0.7, rubble: 0.4, abatis: 0.3, tent: 0.1 };
const BOX_BUCKET = 16;
/** a wall this high (m) stops everyone: men must climb it, horses and guns find a gate or a breach (owner, 2026-12-27) */
export const HIGH_WALL = 2;
export const isHighWall = (b: Box) => b.kind === 'wall' && b.h >= HIGH_WALL;
export interface Tree { x: number; z: number; h: number; r: number; kind: 'tree' | 'scrub' | 'pine';
  /** which tree it is, for drawing (render/meshes.ts TreeSpecies; terrain/flora.ts) */
  sp?: string; }
/** broad-leaved trees stand bare in winter; blue pine, holm oak and wild olive are evergreen, scrub keeps its tangle */
export function bareInWinter(tr: Tree) { return tr.kind === 'tree' && tr.sp !== 'pine' && tr.sp !== 'oak' && tr.sp !== 'olive'; }
export interface Rock { x: number; z: number; s: number; yaw: number; }

/** something that can attenuate line of sight (black-powder smoke) */
export interface Obscurant { density(x: number, z: number): number; }

// base movement multipliers per ground type
// crops: wading through standing grain; ploughland: heavy clods; flooded: knee-deep mud and water;
// banks and ditches: the raised edges and irrigation channels between plots
// forest: pine woods with fallen timber and undergrowth; nullah: the stony bed of a dry ravine
// vineyard: Kandahar vines grow on high mud ridges with trenches between them – slow going, strong cover, near
// impassable to horses and guns; karez: the spoil mounds round the shafts of an underground water channel
const GROUND_SPEED = [1.0, 0.72, 0.4, 1.05, 0.88, 0.8, 0.85, 0.85, 0.1, 0.45, 0.8, 0.85, 0.78, 0.55, 0.8, 0.7, 0.72, 0.85, 0.55, 0.85, 0.9];
// standing crops hide men but stop nothing (cover 0); a bank or ditch gives a little real protection
const GROUND_COVER = [0.0, 0.3, 0.35, 0.0, 0.08, 0.45, 0.15, 0.2, 0.0, 0.0, 0.3, 0.0, 0.0, 0.0, 0.3, 0.35, 0.3, 0.2, 0.5, 0.35, 0.0];
/** extra slowing for horses and gun teams (mules, wheels) on soft or broken ground */
// 2026-11-18 (owner's video: cavalry bogged down on farmland): horses step over field banks and irrigation
// channels; flooded plots, vineyards and walls still hold them up
const HEAVY_SPEED: Partial<Record<Ground, number>> = { 12: 0.7, 13: 0.5, 14: 0.92, 15: 0.8, 16: 0.6, 17: 0.8, 18: 0.35, 19: 0.85 };
/** height of standing crops (m): lines of sight lower than this through a crop field are attenuated */
export const CROP_HEIGHT = 1.5;
const CROP_ATTEN = 0.1;
export const MAX_SLOPE: Record<Mobility, number> = { foot: 0.95, hillfoot: 1.2, mounted: 0.55, guns: 0.8 };

export class Terrain {
  /** water surface height, for maps with a river */
  waterLevel = -Infinity;
  /** true ground under a bridge's arches, by cell: `heights` holds the roadway there, which is what men walk on (drawing only) */
  under = new Map<number, number>();
  readonly nx: number; readonly nz: number;
  readonly minX: number; readonly minZ: number;
  heights: Float32Array;
  ground: Uint8Array;
  cover: Float32Array;   // 0..1 protection for troops standing here from the ground itself (banks, scrub, rocks, trees)
  hard: Float32Array;    // 0..1 protection from structures stamped here (walls, houses, sangars and the ground just behind them)
  veg: Float32Array;     // LOS attenuation per metre
  block: Float32Array;   // obstacle height above ground (buildings, walls)
  solid: Uint8Array;     // 1 = impassable (building)
  nearHigh: Uint8Array;  // 1 = within 4 m or so of a high wall (saves looking the walls up)
  nohorse: Uint8Array;   // 1 = felled trees (abatis): men climb through, horses cannot
  /** tents of a camp: drawn only (men walk between and through them); kind 0 ridge tent, 1 bell tent */
  tents: { x: number; z: number; yaw: number; kind: 0 | 1 }[] = [];
  /** a camp's picketed horses and its baggage, drawn only: loads piled ('bales') or stacked ('boxes') */
  picketed: { x: number; z: number; yaw: number }[] = [];
  stores: { x: number; z: number; yaw: number; kind: 'bales' | 'boxes' }[] = [];
  /** 1 = among tent lines: guy-ropes and pegs slow everyone (horses and guns most), the canvas screens sight */
  tentGround: Uint8Array;
  sheer: Uint8Array;     // 1 = a sheer rock face: nobody climbs or passes it, not even scrambling (owner, 2026-12-09)
  crop: Float32Array;    // 1 = standing crop (conceals low lines of sight)
  /** lone walled farmsteads (centre and radius), for spawn clearance and the AI */
  qalas: { x: number; z: number; r: number }[] = [];
  /** direction the field plots (and crop rows) run, radians */
  cropYaw = 0;
  /** winter: standing grain and green crops become bare fallow (stubble), with nothing to screen a kneeling man */
  winterFields() {
    for (let i = 0; i < this.ground.length; i++) {
      const g = this.ground[i];
      if (g === Ground.Crop || g === Ground.Green) { this.ground[i] = Ground.Field; this.crop[i] = 0; }
    }
    for (const p of this.plots) if (p.type === Ground.Crop || p.type === Ground.Green) p.type = Ground.Field;
    // the leaves are down: orchards and the broad-leaved trees screen far less (pines, holm oak and olive keep theirs)
    for (let i = 0; i < this.ground.length; i++) if (this.ground[i] === Ground.Orchard) this.veg[i] *= 0.4;
    for (const tr of this.trees) {
      if (!bareInWinter(tr)) continue;
      for (let oz = -tr.r; oz <= tr.r; oz += this.res) for (let ox = -tr.r; ox <= tr.r; ox += this.res) {
        const i = this.idxAt(tr.x + ox, tr.z + oz);
        if (this.ground[i] !== Ground.Forest) this.veg[i] = Math.min(this.veg[i], 0.02);
      }
    }
  }
  /** rectangular field plots laid by the patchwork (centre, size along / across the rows, type) */
  plots: { x: number; z: number; w: number; d: number; yaw: number; type: Ground }[] = [];
  boxes: Box[] = [];
  trees: Tree[] = [];
  rocks: Rock[] = [];

  constructor(readonly width: number, readonly depth: number, readonly res: number) {
    this.nx = Math.round(width / res) + 1;
    this.nz = Math.round(depth / res) + 1;
    this.minX = -width / 2; this.minZ = -depth / 2;
    const n = this.nx * this.nz;
    this.heights = new Float32Array(n);
    this.ground = new Uint8Array(n);
    this.cover = new Float32Array(n);
    this.hard = new Float32Array(n);
    this.veg = new Float32Array(n);
    this.block = new Float32Array(n);
    this.solid = new Uint8Array(n); this.nearHigh = new Uint8Array(n); this.nohorse = new Uint8Array(n); this.tentGround = new Uint8Array(n); this.sheer = new Uint8Array(n);
    this.crop = new Float32Array(n);
  }

  inBounds(x: number, z: number, margin = 0) {
    return x >= this.minX + margin && x <= -this.minX - margin && z >= this.minZ + margin && z <= -this.minZ - margin;
  }
  vx(x: number) { return clamp(Math.round((x - this.minX) / this.res), 0, this.nx - 1); }
  vz(z: number) { return clamp(Math.round((z - this.minZ) / this.res), 0, this.nz - 1); }
  idxAt(x: number, z: number) { return this.vz(z) * this.nx + this.vx(x); }

  heightAt(x: number, z: number): number {
    const fx = clamp((x - this.minX) / this.res, 0, this.nx - 1.001);
    const fz = clamp((z - this.minZ) / this.res, 0, this.nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz);
    const tx = fx - ix, tz = fz - iz;
    const i = iz * this.nx + ix, h = this.heights;
    const a = h[i], b = h[i + 1], c = h[i + this.nx], d = h[i + this.nx + 1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  }
  /** slope magnitude (rise/run) */
  slopeAt(x: number, z: number): number {
    const e = this.res;
    const dx = (this.heightAt(x + e, z) - this.heightAt(x - e, z)) / (2 * e);
    const dz = (this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e);
    return Math.hypot(dx, dz);
  }
  groundAt(x: number, z: number): Ground { return this.ground[this.idxAt(x, z)]; }
  /** cover here from any direction (ground and nearby structures): the interface, the AI and concealment use this */
  coverAt(x: number, z: number): number { const i = this.idxAt(x, z); return Math.max(this.cover[i], this.hard[i]); }

  /**
   * Cover of a man at (x,z) against fire coming from direction (dx,dz) (unit vector toward the shooter):
   * the ground's own cover, or a wall, house, sangar or heap of rubble that stands between him and the
   * shooter within a few metres (2026-11-18: before this a man was covered by a wall at his back)
   */
  coverFrom(x: number, z: number, dx: number, dz: number): number {
    return Math.max(this.cover[this.idxAt(x, z)], this.shieldFrom(x, z, dx, dz));
  }
  /** the best structure between (x,z) and a shooter in direction (dx,dz), within `reach` metres */
  shieldFrom(x: number, z: number, dx: number, dz: number, reach = 3.5): number {
    let best = 0;
    this.boxesNear(x, z, reach + 1, b => {
      if (b.h < 0.5) return;
      const v = BOX_COVER[b.kind] * clamp(b.h / 1.6, 0.6, 1);
      if (v <= best) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      const ux = dx * c - dz * s, uz = dx * s + dz * c;
      let t0 = 0, t1 = reach;
      for (const [p, u, h] of [[lx, ux, b.w / 2 + 0.2], [lz, uz, b.d / 2 + 0.2]]) {
        if (Math.abs(u) < 1e-6) { if (Math.abs(p) > h) return; continue; }
        let a = (-h - p) / u, e = (h - p) / u;
        if (a > e) { const q = a; a = e; e = q; }
        t0 = Math.max(t0, a); t1 = Math.min(t1, e);
        if (t0 > t1) return;
      }
      best = v;
    });
    return best;
  }
  /** a point lies inside (or within `pad` m of) a wall, house or other structure */
  insideBox(x: number, z: number, pad = 0.3): Box | null {
    let hit: Box | null = null;
    this.boxesNear(x, z, 1, b => {
      if (hit) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      if (Math.abs(lx) <= b.w / 2 + pad && Math.abs(lz) <= b.d / 2 + pad) hit = b;
    });
    return hit;
  }

  // ---- spatial index of structures (rebuilt lazily after a change) ----
  private boxGrid: Map<number, Box[]> | null = null;
  private boxQ = 0;
  boxesNear(x: number, z: number, r: number, fn: (b: Box) => void) {
    if (!this.boxGrid) {
      const g = new Map<number, Box[]>();
      for (const b of this.boxes) {
        const R = Math.hypot(b.w, b.d) / 2;
        for (let j = Math.floor((b.z - R) / BOX_BUCKET); j <= Math.floor((b.z + R) / BOX_BUCKET); j++)
          for (let i = Math.floor((b.x - R) / BOX_BUCKET); i <= Math.floor((b.x + R) / BOX_BUCKET); i++) {
            const k = j * 4096 + i; let l = g.get(k); if (!l) g.set(k, l = []); l.push(b);
          }
      }
      this.boxGrid = g;
    }
    const q = ++this.boxQ;
    for (let j = Math.floor((z - r) / BOX_BUCKET); j <= Math.floor((z + r) / BOX_BUCKET); j++)
      for (let i = Math.floor((x - r) / BOX_BUCKET); i <= Math.floor((x + r) / BOX_BUCKET); i++) {
        const l = this.boxGrid.get(j * 4096 + i);
        if (l) for (const b of l) if (b._q !== q) { b._q = q; fn(b); }
      }
  }
  isSolid(x: number, z: number) { return this.solid[this.idxAt(x, z)] === 1; }

  /** the weather's going by ground type (rain, snow; `sim/conditions.ts`), null in fair weather */
  going: number[] | null = null;
  /** movement multiplier for travelling from (x,z) in direction (dx,dz) (unit vector) */
  speedFactor(x: number, z: number, dx: number, dz: number, mob: Mobility, familiarity: number): number {
    const g = this.groundAt(x, z);
    let f = GROUND_SPEED[g];
    if (this.going) f *= this.going[g] ?? 1;
    if (f < 1) f = f + (1 - f) * familiarity * 0.6;
    if (mob === 'mounted' && (g === Ground.Scree || g === Ground.Cliff)) f *= 0.6;
    if ((mob === 'mounted' || mob === 'guns') && HEAVY_SPEED[g] !== undefined) f *= HEAVY_SPEED[g]!;
    const h0 = this.heightAt(x, z), h1 = this.heightAt(x + dx * 3, z + dz * 3);
    const grade = (h1 - h0) / 3;
    const climb = Math.max(grade, 0), descend = Math.max(-grade - 0.25, 0);
    // hill-men climb far faster than laden regulars (2026-11-18 review: was 3.2 − 1.2 × familiarity)
    const k = mob === 'mounted' ? 4.5 : mob === 'guns' ? 4 : 3.6 - familiarity * 2.0;
    f /= 1 + k * climb + 1.5 * descend;
    // crossing walls / sangars: men climb over; horses and guns cannot take a wall of a metre or more in their
    // stride and must find a gap (2026-11-18: cavalry charged straight through field walls)
    const blk = this.block[this.idxAt(x, z)];
    // (a high wall is not crossed in stride at all, so the ground at its foot is no slower: highWallBetween, wallHit)
    if (blk > 0.5 && blk < HIGH_WALL && !this.isSolid(x, z)) f *= (mob === 'mounted' || mob === 'guns') && blk > 1.0 ? 0.25 : 0.6;
    if (this.tentGround[this.idxAt(x, z)]) f *= mob === 'mounted' ? 0.5 : mob === 'guns' ? 0.55 : 0.75;
    return clamp(f, 0.08, 1.1);
  }

  /** a face too steep (or a building or deep water) for a man of this kind to set foot on; the map edge is not counted */
  stepBlocked(x: number, z: number, mob: Mobility): boolean {
    return this.isSolid(x, z) || this.groundAt(x, z) === Ground.Water || this.isSheer(x, z) || this.slopeAt(x, z) > MAX_SLOPE[mob]
      || (mob === 'mounted' && this.nohorse[this.idxAt(x, z)] === 1);
  }
  /** pitch a tent: drawn by the renderer; its ground is slow going and the canvas screens low lines of sight
   *  (a man standing among the tent lines is half hidden from 20 m off, hidden behind two or three rows) */
  addTent(x: number, z: number, yaw: number, kind: 0 | 1) {
    this.tents.push({ x, z, yaw, kind });
    const r = kind === 1 ? 2.6 : 3;
    for (let oz = -r; oz <= r; oz += this.res / 2) for (let ox = -r; ox <= r; ox += this.res / 2) {
      if (!this.inBounds(x + ox, z + oz)) continue;
      const i = this.idxAt(x + ox, z + oz);
      this.tentGround[i] = 1; this.veg[i] = Math.max(this.veg[i], 0.035);
    }
  }
  /** the high wall that a straight step or line from a to b would cross, if any. Reckoned from the wall itself, not the grid,
   *  so that a gateway is as wide as it is built; `pad` keeps the line that far (m) clear of the wall's ends */
  highWallBetween(ax: number, az: number, bx: number, bz: number, pad = 0.1): Box | null {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 3));
    let hit: Box | null = null, px = ax, pz = az, pn = this.nearHigh[this.idxAt(ax, az)];
    for (let k = 1; k <= n && !hit; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, q = this.nearHigh[this.idxAt(x, z)];
      if (pn || q) this.boxesNear((px + x) / 2, (pz + z) / 2, 2, b => {
        if (hit || !isHighWall(b)) return;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw), z0 = (px - b.x) * s + (pz - b.z) * c, z1 = (x - b.x) * s + (z - b.z) * c;
        if (z0 > 0 === z1 > 0) return;
        const t = z0 / (z0 - z1), lx = (px + (x - px) * t - b.x) * c - (pz + (z - pz) * t - b.z) * s;
        if (Math.abs(lx) <= b.w / 2 + pad) hit = b;
      });
      px = x; pz = z; pn = q;
    }
    return hit;
  }
  /** a man's step that would bring him into or through a high wall; he may always step away from it. `room`: how far he keeps off its face */
  wallHit(x0: number, z0: number, x1: number, z1: number, room = 0.25): Box | null {
    if (!this.nearHigh[this.idxAt(x1, z1)]) return null;
    let hit: Box | null = null;
    this.boxesNear(x1, z1, 1, b => {
      if (hit || !isHighWall(b)) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), l1 = (x1 - b.x) * c - (z1 - b.z) * s; if (Math.abs(l1) > b.w / 2 + 0.2) return;
      const a = (x0 - b.x) * s + (z0 - b.z) * c, e = (x1 - b.x) * s + (z1 - b.z) * c, m = b.d / 2 + room;
      if (a > 0 !== e > 0 ? Math.abs((x0 - b.x) * c - (z0 - b.z) * s) <= b.w / 2 + 0.2 || Math.abs(e) < m : Math.abs(e) < m && Math.abs(e) < Math.abs(a)) hit = b;
    });
    return hit;
  }
  isSheer(x: number, z: number) { return this.sheer[this.idxAt(x, z)] === 1; }

  /**
   * A sheer rock face along a→b, the high side on the left looking from a to b: the ground there is raised
   * h metres within 2 m, held up for a shelf behind, and falls back to the hillside further on; the face
   * tapers away over 18 m at each end. The face is marked sheer (impassable to all). Call it on the raw
   * heights, before the ground is classified, so the face comes out as cliff.
   */
  addCliff(ax: number, az: number, bx: number, bz: number, h: number, shelf = 40) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    const reach = shelf + 70;
    const x0 = Math.min(ax, bx) - reach, x1 = Math.max(ax, bx) + reach, z0 = Math.min(az, bz) - reach, z1 = Math.max(az, bz) + reach;
    const ss = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
    const face: number[] = [];
    for (let j = this.vz(z0); j <= this.vz(z1); j++) for (let i = this.vx(x0); i <= this.vx(x1); i++) {
      const x = this.minX + i * this.res, z = this.minZ + j * this.res;
      const u = (x - ax) * ux + (z - az) * uz, sd = (x - ax) * nx + (z - az) * nz;
      if (u < -2 || u > L + 2 || sd < -1) continue;
      const along = ss(-2, 18, u) * ss(L + 2, L - 18, u);
      const raise = sd < 2 ? h * Math.max(0, sd) / 2 : sd < shelf ? h : h * (1 - ss(shelf, reach, sd));
      this.heights[j * this.nx + i] += raise * along;
      if (sd < 5 && along > 0.5) face.push(j * this.nx + i);
    }
    // the face: steep cells along the line (the tapered ends stay passable, so the cliff can be gone round)
    for (const k of face) {
      const x = this.minX + (k % this.nx) * this.res, z = this.minZ + Math.floor(k / this.nx) * this.res;
      if (this.slopeAt(x, z) > 1.4) this.sheer[k] = 1;
    }
  }
  /** mark as sheer every steep cell (slope above minSlope) where keep(x, z) says so */
  markSheer(minSlope: number, keep: (x: number, z: number) => boolean) {
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.minX + i * this.res, z = this.minZ + j * this.res;
      if (keep(x, z) && this.slopeAt(x, z) > minSlope) this.sheer[j * this.nx + i] = 1;
    }
  }

  passable(x: number, z: number, mob: Mobility): boolean {
    if (!this.inBounds(x, z, 2)) return false;
    if (this.isSolid(x, z)) return false;
    if (this.groundAt(x, z) === Ground.Water) return false;
    if (mob === 'mounted' && this.nohorse[this.idxAt(x, z)] === 1) return false; // felled trees (abatis)
    if (this.isSheer(x, z)) return false;
    return this.slopeAt(x, z) <= MAX_SLOPE[mob];
  }

  /**
   * Line of sight from A to B (points include eye heights). Returns 0 (blocked) .. 1 (clear),
   * attenuated by vegetation and smoke. Terrain and buildings block completely.
   */
  los(ax: number, ay: number, az: number, bx: number, by: number, bz: number, smoke?: Obscurant): number {
    const dx = bx - ax, dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1) return 1;
    const step = Math.min(6, Math.max(3, d / 120));
    const n = Math.ceil(d / step);
    let vis = 1;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = ax + dx * t, z = az + dz * t;
      const ry = ay + (by - ay) * t;
      const idx = this.idxAt(x, z);
      const gy = this.heightAt(x, z) + this.block[idx];
      if (gy > ry) return 0;
      const v = this.veg[idx];
      if (v > 0 && ry - gy < 6) vis *= 1 - Math.min(0.9, v * step);
      // standing crops: a line of sight skimming the grain is screened, one well above it is not
      if (this.crop[idx] > 0 && ry - gy < CROP_HEIGHT) vis *= 1 - Math.min(0.6, CROP_ATTEN * step * Math.min(1, (CROP_HEIGHT - (ry - gy)) / 0.5));
      if (smoke && ry - gy < 12) vis *= 1 - Math.min(0.5, smoke.density(x, z) * step);
      if (vis < 0.05) return 0;
    }
    return vis;
  }

  /**
   * How far (0..1) along the sight line from A to B one can see before it is blocked (by ground, a wall or
   * building, or enough vegetation, grain and smoke). 1 means B is in sight.
   */
  sightReach(ax: number, ay: number, az: number, bx: number, by: number, bz: number, smoke?: Obscurant): number {
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    if (d < 1) return 1;
    const step = Math.min(6, Math.max(3, d / 120)), n = Math.ceil(d / step);
    let vis = 1;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = ax + dx * t, z = az + dz * t, ry = ay + (by - ay) * t;
      const idx = this.idxAt(x, z), gy = this.heightAt(x, z) + this.block[idx];
      if (gy > ry) return t;
      const v = this.veg[idx];
      if (v > 0 && ry - gy < 6) vis *= 1 - Math.min(0.9, v * step);
      if (this.crop[idx] > 0 && ry - gy < CROP_HEIGHT) vis *= 1 - Math.min(0.6, CROP_ATTEN * step * Math.min(1, (CROP_HEIGHT - (ry - gy)) / 0.5));
      if (smoke && ry - gy < 12) vis *= 1 - Math.min(0.5, smoke.density(x, z) * step);
      if (vis < 0.12) return t;
    }
    return 1;
  }

  /** stamp a static obstacle into the grids */
  addBox(b: Box) {
    this.boxes.push(b);
    this.boxGrid = null;
    this.stampBox(b);
  }

  /** write a structure into the block / solid / cover grids, optionally only inside a rectangle */
  private stampBox(b: Box, clip?: { x0: number; z0: number; x1: number; z1: number }) {
    const inClip = (x: number, z: number) => !clip || (x >= clip.x0 && x <= clip.x1 && z >= clip.z0 && z <= clip.z1);
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const r = Math.hypot(b.w, b.d) / 2 + this.res;
    const cov = BOX_COVER[b.kind];
    for (let z = b.z - r; z <= b.z + r; z += this.res / 2)
      for (let x = b.x - r; x <= b.x + r; x += this.res / 2) {
        const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
        if (Math.abs(lx) > b.w / 2 + 0.5 || Math.abs(lz) > b.d / 2 + 0.5) continue;
        if (!inClip(x, z)) continue;
        const i = this.idxAt(x, z);
        // a wall's thin side is widened to the grid so it always registers, but not its length: the grid
        // point itself must lie along the wall (keeps gateways and breaches open; 2026-11-18)
        if (b.kind === 'wall') {
          const X = this.minX + this.vx(x) * this.res, Z = this.minZ + this.vz(z) * this.res;
          if (Math.abs((X - b.x) * c - (Z - b.z) * s) > b.w / 2 + 0.6) continue;
        }
        this.block[i] = Math.max(this.block[i], b.h);
        if (b.kind === 'house' || b.kind === 'tower') { this.solid[i] = 1; this.ground[i] = Ground.Village; }
        if (b.kind === 'tent') this.solid[i] = 1;
        this.hard[i] = Math.max(this.hard[i], cov);
        if (b.kind === 'abatis') this.nohorse[i] = 1;
      }
    if (isHighWall(b)) for (let z = b.z - r - 4; z <= b.z + r + 4; z += this.res) for (let x = b.x - r - 4; x <= b.x + r + 4; x += this.res) {
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      if (Math.abs(lx) < b.w / 2 + 4 && Math.abs(lz) < b.d / 2 + 4) this.nearHigh[this.idxAt(x, z)] = 1;
    }
    // ground just behind a wall/sangar benefits from it too (from the front: see coverFrom for fire)
    if (b.kind === 'sangar' || b.kind === 'wall' || b.kind === 'emplacement') {
      for (let k = -1; k <= 1; k += 2) {
        const ox = s * k * 2.5, oz = c * k * 2.5;
        for (let t = -b.w / 2; t <= b.w / 2; t += this.res / 2) {
          const x = b.x + t * c + ox, z = b.z - t * s + oz;
          if (!inClip(x, z)) continue;
          const i = this.idxAt(x, z);
          this.hard[i] = Math.max(this.hard[i], 0.55);
        }
      }
    }
  }

  /**
   * Replace structures (a wall breached, a house brought down): clears the grids round them and stamps
   * what is left back in. Returns the rectangle that changed, for the route grids.
   */
  replaceBoxes(remove: Box[], add: Box[]): { x0: number; z0: number; x1: number; z1: number } {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const b of [...remove, ...add]) {
      const R = Math.hypot(b.w, b.d) / 2 + 4;
      x0 = Math.min(x0, b.x - R); x1 = Math.max(x1, b.x + R); z0 = Math.min(z0, b.z - R); z1 = Math.max(z1, b.z + R);
    }
    const rect = { x0, z0, x1, z1 };
    this.boxes = this.boxes.filter(b => !remove.includes(b));
    this.boxes.push(...add);
    this.boxGrid = null;
    for (let z = z0; z <= z1; z += this.res)
      for (let x = x0; x <= x1; x += this.res) { const i = this.idxAt(x, z); this.block[i] = 0; this.solid[i] = 0; this.hard[i] = 0; this.nohorse[i] = 0; }
    this.boxesNear((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 30, b => this.stampBox(b, { x0: x0 - this.res / 2, z0: z0 - this.res / 2, x1: x1 + this.res / 2, z1: z1 + this.res / 2 }));
    this.version++;
    return rect;
  }
  /** bumped whenever a structure changes (renderer and garrisons watch it) */
  version = 0;

  finalizeCover() {
    for (let i = 0; i < this.ground.length; i++) this.cover[i] = Math.max(this.cover[i], GROUND_COVER[this.ground[i]]);
    for (const r of this.rocks) {
      if (r.s < 1.6) continue;
      const i = this.idxAt(r.x, r.z);
      this.cover[i] = Math.max(this.cover[i], 0.5);
    }
  }
}
