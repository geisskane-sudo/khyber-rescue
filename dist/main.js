// src/core/math.ts
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;
var smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
var TAU = Math.PI * 2;
function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
var angleDiff = (a, b) => wrapAngle(b - a);
var mat4 = () => new Float32Array(16);
function perspective(out, fovy, aspect, near2, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near2 - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near2) * nf;
  out[11] = -1;
  out[14] = 2 * far * near2 * nf;
  return out;
}
function lookAt(out, ex, ey, ez, cx, cy, cz) {
  let zx = ex - cx, zy = ey - cy, zz = ez - cz;
  let l = Math.hypot(zx, zy, zz) || 1;
  zx /= l;
  zy /= l;
  zz /= l;
  let xx = zz, xy = 0, xz = -zx;
  l = Math.hypot(xx, xy, xz) || 1;
  xx /= l;
  xy /= l;
  xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;
  return out;
}
function multiply(out, a, b) {
  const r = new Float32Array(16);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      r[i * 4 + j] = s;
    }
  out.set(r);
  return out;
}
function invert(out, m) {
  const inv = new Float32Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  if (Math.abs(det) < 1e-12) return null;
  det = 1 / det;
  for (let i = 0; i < 16; i++) out[i] = inv[i] * det;
  return out;
}
function ortho(out, l, r, b, t, n, f) {
  out.fill(0);
  out[0] = 2 / (r - l);
  out[5] = 2 / (t - b);
  out[10] = -2 / (f - n);
  out[12] = -(r + l) / (r - l);
  out[13] = -(t + b) / (t - b);
  out[14] = -(f + n) / (f - n);
  out[15] = 1;
  return out;
}

// src/terrain/terrain.ts
var BOX_COVER = { wall: 0.6, house: 0.75, tower: 0.75, sangar: 0.7, emplacement: 0.7, rubble: 0.4, abatis: 0.3, tent: 0.1 };
var BOX_BUCKET = 16;
var HIGH_WALL = 2;
var isHighWall = (b) => b.kind === "wall" && b.h >= HIGH_WALL;
function bareInWinter(tr) {
  return tr.kind === "tree" && tr.sp !== "pine" && tr.sp !== "oak" && tr.sp !== "olive";
}
var GROUND_SPEED = [1, 0.72, 0.4, 1.05, 0.88, 0.8, 0.85, 0.85, 0.1, 0.45, 0.8, 0.85, 0.78, 0.55, 0.8, 0.7, 0.72, 0.85, 0.55, 0.85, 0.9];
var GROUND_COVER = [0, 0.3, 0.35, 0, 0.08, 0.45, 0.15, 0.2, 0, 0, 0.3, 0, 0, 0, 0.3, 0.35, 0.3, 0.2, 0.5, 0.35, 0];
var HEAVY_SPEED = { 12: 0.7, 13: 0.5, 14: 0.92, 15: 0.8, 16: 0.6, 17: 0.8, 18: 0.35, 19: 0.85 };
var CROP_HEIGHT = 1.5;
var CROP_ATTEN = 0.1;
var MAX_SLOPE = { foot: 0.95, hillfoot: 1.2, mounted: 0.55, guns: 0.8 };
var Terrain = class {
  constructor(width, depth, res) {
    this.width = width;
    this.depth = depth;
    this.res = res;
    /** water surface height, for maps with a river */
    this.waterLevel = -Infinity;
    /** true ground under a bridge's arches, by cell: `heights` holds the roadway there, which is what men walk on (drawing only) */
    this.under = /* @__PURE__ */ new Map();
    // 1 = felled trees (abatis): men climb through, horses cannot
    /** tents of a camp: drawn only (men walk between and through them); kind 0 ridge tent, 1 bell tent */
    this.tents = [];
    /** a camp's picketed horses and its baggage, drawn only: loads piled ('bales') or stacked ('boxes') */
    this.picketed = [];
    this.stores = [];
    // 1 = standing crop (conceals low lines of sight)
    /** lone walled farmsteads (centre and radius), for spawn clearance and the AI */
    this.qalas = [];
    /** direction the field plots (and crop rows) run, radians */
    this.cropYaw = 0;
    /** rectangular field plots laid by the patchwork (centre, size along / across the rows, type) */
    this.plots = [];
    this.boxes = [];
    this.trees = [];
    this.rocks = [];
    // ---- spatial index of structures (rebuilt lazily after a change) ----
    this.boxGrid = null;
    this.boxQ = 0;
    /** the weather's going by ground type (rain, snow; `sim/conditions.ts`), null in fair weather */
    this.going = null;
    /** bumped whenever a structure changes (renderer and garrisons watch it) */
    this.version = 0;
    this.nx = Math.round(width / res) + 1;
    this.nz = Math.round(depth / res) + 1;
    this.minX = -width / 2;
    this.minZ = -depth / 2;
    const n = this.nx * this.nz;
    this.heights = new Float32Array(n);
    this.ground = new Uint8Array(n);
    this.cover = new Float32Array(n);
    this.hard = new Float32Array(n);
    this.veg = new Float32Array(n);
    this.block = new Float32Array(n);
    this.solid = new Uint8Array(n);
    this.nearHigh = new Uint8Array(n);
    this.nohorse = new Uint8Array(n);
    this.tentGround = new Uint8Array(n);
    this.sheer = new Uint8Array(n);
    this.crop = new Float32Array(n);
  }
  /** winter: standing grain and green crops become bare fallow (stubble), with nothing to screen a kneeling man */
  winterFields() {
    for (let i = 0; i < this.ground.length; i++) {
      const g = this.ground[i];
      if (g === 11 /* Crop */ || g === 20 /* Green */) {
        this.ground[i] = 4 /* Field */;
        this.crop[i] = 0;
      }
    }
    for (const p of this.plots) if (p.type === 11 /* Crop */ || p.type === 20 /* Green */) p.type = 4 /* Field */;
    for (let i = 0; i < this.ground.length; i++) if (this.ground[i] === 10 /* Orchard */) this.veg[i] *= 0.4;
    for (const tr of this.trees) {
      if (!bareInWinter(tr)) continue;
      for (let oz = -tr.r; oz <= tr.r; oz += this.res) for (let ox = -tr.r; ox <= tr.r; ox += this.res) {
        const i = this.idxAt(tr.x + ox, tr.z + oz);
        if (this.ground[i] !== 16 /* Forest */) this.veg[i] = Math.min(this.veg[i], 0.02);
      }
    }
  }
  inBounds(x, z, margin = 0) {
    return x >= this.minX + margin && x <= -this.minX - margin && z >= this.minZ + margin && z <= -this.minZ - margin;
  }
  vx(x) {
    return clamp(Math.round((x - this.minX) / this.res), 0, this.nx - 1);
  }
  vz(z) {
    return clamp(Math.round((z - this.minZ) / this.res), 0, this.nz - 1);
  }
  idxAt(x, z) {
    return this.vz(z) * this.nx + this.vx(x);
  }
  heightAt(x, z) {
    const fx = clamp((x - this.minX) / this.res, 0, this.nx - 1.001);
    const fz = clamp((z - this.minZ) / this.res, 0, this.nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz);
    const tx = fx - ix, tz = fz - iz;
    const i = iz * this.nx + ix, h = this.heights;
    const a = h[i], b = h[i + 1], c = h[i + this.nx], d = h[i + this.nx + 1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  }
  /** slope magnitude (rise/run) */
  slopeAt(x, z) {
    const e = this.res;
    const dx = (this.heightAt(x + e, z) - this.heightAt(x - e, z)) / (2 * e);
    const dz = (this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e);
    return Math.hypot(dx, dz);
  }
  groundAt(x, z) {
    return this.ground[this.idxAt(x, z)];
  }
  /** cover here from any direction (ground and nearby structures): the interface, the AI and concealment use this */
  coverAt(x, z) {
    const i = this.idxAt(x, z);
    return Math.max(this.cover[i], this.hard[i]);
  }
  /**
   * Cover of a man at (x,z) against fire coming from direction (dx,dz) (unit vector toward the shooter):
   * the ground's own cover, or a wall, house, sangar or heap of rubble that stands between him and the
   * shooter within a few metres (2026-11-18: before this a man was covered by a wall at his back)
   */
  coverFrom(x, z, dx, dz) {
    return Math.max(this.cover[this.idxAt(x, z)], this.shieldFrom(x, z, dx, dz));
  }
  /** the best structure between (x,z) and a shooter in direction (dx,dz), within `reach` metres */
  shieldFrom(x, z, dx, dz, reach = 3.5) {
    let best = 0;
    this.boxesNear(x, z, reach + 1, (b) => {
      if (b.h < 0.5) return;
      const v = BOX_COVER[b.kind] * clamp(b.h / 1.6, 0.6, 1);
      if (v <= best) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      const ux = dx * c - dz * s, uz = dx * s + dz * c;
      let t0 = 0, t1 = reach;
      for (const [p, u, h] of [[lx, ux, b.w / 2 + 0.2], [lz, uz, b.d / 2 + 0.2]]) {
        if (Math.abs(u) < 1e-6) {
          if (Math.abs(p) > h) return;
          continue;
        }
        let a = (-h - p) / u, e = (h - p) / u;
        if (a > e) {
          const q = a;
          a = e;
          e = q;
        }
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, e);
        if (t0 > t1) return;
      }
      best = v;
    });
    return best;
  }
  /** a point lies inside (or within `pad` m of) a wall, house or other structure */
  insideBox(x, z, pad2 = 0.3) {
    let hit = null;
    this.boxesNear(x, z, 1, (b) => {
      if (hit) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      if (Math.abs(lx) <= b.w / 2 + pad2 && Math.abs(lz) <= b.d / 2 + pad2) hit = b;
    });
    return hit;
  }
  boxesNear(x, z, r, fn) {
    if (!this.boxGrid) {
      const g = /* @__PURE__ */ new Map();
      for (const b of this.boxes) {
        const R = Math.hypot(b.w, b.d) / 2;
        for (let j = Math.floor((b.z - R) / BOX_BUCKET); j <= Math.floor((b.z + R) / BOX_BUCKET); j++)
          for (let i = Math.floor((b.x - R) / BOX_BUCKET); i <= Math.floor((b.x + R) / BOX_BUCKET); i++) {
            const k = j * 4096 + i;
            let l = g.get(k);
            if (!l) g.set(k, l = []);
            l.push(b);
          }
      }
      this.boxGrid = g;
    }
    const q = ++this.boxQ;
    for (let j = Math.floor((z - r) / BOX_BUCKET); j <= Math.floor((z + r) / BOX_BUCKET); j++)
      for (let i = Math.floor((x - r) / BOX_BUCKET); i <= Math.floor((x + r) / BOX_BUCKET); i++) {
        const l = this.boxGrid.get(j * 4096 + i);
        if (l) {
          for (const b of l) if (b._q !== q) {
            b._q = q;
            fn(b);
          }
        }
      }
  }
  isSolid(x, z) {
    return this.solid[this.idxAt(x, z)] === 1;
  }
  /** movement multiplier for travelling from (x,z) in direction (dx,dz) (unit vector) */
  speedFactor(x, z, dx, dz, mob, familiarity) {
    const g = this.groundAt(x, z);
    let f = GROUND_SPEED[g];
    if (this.going) f *= this.going[g] ?? 1;
    if (f < 1) f = f + (1 - f) * familiarity * 0.6;
    if (mob === "mounted" && (g === 1 /* Scree */ || g === 2 /* Cliff */)) f *= 0.6;
    if ((mob === "mounted" || mob === "guns") && HEAVY_SPEED[g] !== void 0) f *= HEAVY_SPEED[g];
    const h0 = this.heightAt(x, z), h1 = this.heightAt(x + dx * 3, z + dz * 3);
    const grade = (h1 - h0) / 3;
    const climb = Math.max(grade, 0), descend = Math.max(-grade - 0.25, 0);
    const k = mob === "mounted" ? 4.5 : mob === "guns" ? 4 : 3.6 - familiarity * 2;
    f /= 1 + k * climb + 1.5 * descend;
    const blk = this.block[this.idxAt(x, z)];
    if (blk > 0.5 && blk < HIGH_WALL && !this.isSolid(x, z)) f *= (mob === "mounted" || mob === "guns") && blk > 1 ? 0.25 : 0.6;
    if (this.tentGround[this.idxAt(x, z)]) f *= mob === "mounted" ? 0.5 : mob === "guns" ? 0.55 : 0.75;
    return clamp(f, 0.08, 1.1);
  }
  /** a face too steep (or a building or deep water) for a man of this kind to set foot on; the map edge is not counted */
  stepBlocked(x, z, mob) {
    return this.isSolid(x, z) || this.groundAt(x, z) === 8 /* Water */ || this.isSheer(x, z) || this.slopeAt(x, z) > MAX_SLOPE[mob] || mob === "mounted" && this.nohorse[this.idxAt(x, z)] === 1;
  }
  /** pitch a tent: drawn by the renderer; its ground is slow going and the canvas screens low lines of sight
   *  (a man standing among the tent lines is half hidden from 20 m off, hidden behind two or three rows) */
  addTent(x, z, yaw, kind) {
    this.tents.push({ x, z, yaw, kind });
    const r = kind === 1 ? 2.6 : 3;
    for (let oz = -r; oz <= r; oz += this.res / 2) for (let ox = -r; ox <= r; ox += this.res / 2) {
      if (!this.inBounds(x + ox, z + oz)) continue;
      const i = this.idxAt(x + ox, z + oz);
      this.tentGround[i] = 1;
      this.veg[i] = Math.max(this.veg[i], 0.035);
    }
  }
  /** the high wall that a straight step or line from a to b would cross, if any. Reckoned from the wall itself, not the grid,
   *  so that a gateway is as wide as it is built; `pad` keeps the line that far (m) clear of the wall's ends */
  highWallBetween(ax, az, bx, bz, pad2 = 0.1) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 3));
    let hit = null, px = ax, pz = az, pn = this.nearHigh[this.idxAt(ax, az)];
    for (let k = 1; k <= n && !hit; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, q = this.nearHigh[this.idxAt(x, z)];
      if (pn || q) this.boxesNear((px + x) / 2, (pz + z) / 2, 2, (b) => {
        if (hit || !isHighWall(b)) return;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw), z0 = (px - b.x) * s + (pz - b.z) * c, z1 = (x - b.x) * s + (z - b.z) * c;
        if (z0 > 0 === z1 > 0) return;
        const t = z0 / (z0 - z1), lx = (px + (x - px) * t - b.x) * c - (pz + (z - pz) * t - b.z) * s;
        if (Math.abs(lx) <= b.w / 2 + pad2) hit = b;
      });
      px = x;
      pz = z;
      pn = q;
    }
    return hit;
  }
  /** a man's step that would bring him into or through a high wall; he may always step away from it. `room`: how far he keeps off its face */
  wallHit(x0, z0, x1, z1, room = 0.25) {
    if (!this.nearHigh[this.idxAt(x1, z1)]) return null;
    let hit = null;
    this.boxesNear(x1, z1, 1, (b) => {
      if (hit || !isHighWall(b)) return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), l1 = (x1 - b.x) * c - (z1 - b.z) * s;
      if (Math.abs(l1) > b.w / 2 + 0.2) return;
      const a = (x0 - b.x) * s + (z0 - b.z) * c, e = (x1 - b.x) * s + (z1 - b.z) * c, m = b.d / 2 + room;
      if (a > 0 !== e > 0 ? Math.abs((x0 - b.x) * c - (z0 - b.z) * s) <= b.w / 2 + 0.2 || Math.abs(e) < m : Math.abs(e) < m && Math.abs(e) < Math.abs(a)) hit = b;
    });
    return hit;
  }
  isSheer(x, z) {
    return this.sheer[this.idxAt(x, z)] === 1;
  }
  /**
   * A sheer rock face along a→b, the high side on the left looking from a to b: the ground there is raised
   * h metres within 2 m, held up for a shelf behind, and falls back to the hillside further on; the face
   * tapers away over 18 m at each end. The face is marked sheer (impassable to all). Call it on the raw
   * heights, before the ground is classified, so the face comes out as cliff.
   */
  addCliff(ax, az, bx, bz, h, shelf = 40) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    const reach = shelf + 70;
    const x0 = Math.min(ax, bx) - reach, x1 = Math.max(ax, bx) + reach, z0 = Math.min(az, bz) - reach, z1 = Math.max(az, bz) + reach;
    const ss = (a, b, v) => {
      const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const face3 = [];
    for (let j = this.vz(z0); j <= this.vz(z1); j++) for (let i = this.vx(x0); i <= this.vx(x1); i++) {
      const x = this.minX + i * this.res, z = this.minZ + j * this.res;
      const u = (x - ax) * ux + (z - az) * uz, sd = (x - ax) * nx + (z - az) * nz;
      if (u < -2 || u > L + 2 || sd < -1) continue;
      const along = ss(-2, 18, u) * ss(L + 2, L - 18, u);
      const raise2 = sd < 2 ? h * Math.max(0, sd) / 2 : sd < shelf ? h : h * (1 - ss(shelf, reach, sd));
      this.heights[j * this.nx + i] += raise2 * along;
      if (sd < 5 && along > 0.5) face3.push(j * this.nx + i);
    }
    for (const k of face3) {
      const x = this.minX + k % this.nx * this.res, z = this.minZ + Math.floor(k / this.nx) * this.res;
      if (this.slopeAt(x, z) > 1.4) this.sheer[k] = 1;
    }
  }
  /** mark as sheer every steep cell (slope above minSlope) where keep(x, z) says so */
  markSheer(minSlope, keep) {
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.minX + i * this.res, z = this.minZ + j * this.res;
      if (keep(x, z) && this.slopeAt(x, z) > minSlope) this.sheer[j * this.nx + i] = 1;
    }
  }
  passable(x, z, mob) {
    if (!this.inBounds(x, z, 2)) return false;
    if (this.isSolid(x, z)) return false;
    if (this.groundAt(x, z) === 8 /* Water */) return false;
    if (mob === "mounted" && this.nohorse[this.idxAt(x, z)] === 1) return false;
    if (this.isSheer(x, z)) return false;
    return this.slopeAt(x, z) <= MAX_SLOPE[mob];
  }
  /**
   * Line of sight from A to B (points include eye heights). Returns 0 (blocked) .. 1 (clear),
   * attenuated by vegetation and smoke. Terrain and buildings block completely.
   */
  los(ax, ay, az, bx, by, bz, smoke) {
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
  sightReach(ax, ay, az, bx, by, bz, smoke) {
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
  addBox(b) {
    this.boxes.push(b);
    this.boxGrid = null;
    this.stampBox(b);
  }
  /** write a structure into the block / solid / cover grids, optionally only inside a rectangle */
  stampBox(b, clip) {
    const inClip = (x, z) => !clip || x >= clip.x0 && x <= clip.x1 && z >= clip.z0 && z <= clip.z1;
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const r = Math.hypot(b.w, b.d) / 2 + this.res;
    const cov = BOX_COVER[b.kind];
    for (let z = b.z - r; z <= b.z + r; z += this.res / 2)
      for (let x = b.x - r; x <= b.x + r; x += this.res / 2) {
        const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
        if (Math.abs(lx) > b.w / 2 + 0.5 || Math.abs(lz) > b.d / 2 + 0.5) continue;
        if (!inClip(x, z)) continue;
        const i = this.idxAt(x, z);
        if (b.kind === "wall") {
          const X = this.minX + this.vx(x) * this.res, Z2 = this.minZ + this.vz(z) * this.res;
          if (Math.abs((X - b.x) * c - (Z2 - b.z) * s) > b.w / 2 + 0.6) continue;
        }
        this.block[i] = Math.max(this.block[i], b.h);
        if (b.kind === "house" || b.kind === "tower") {
          this.solid[i] = 1;
          this.ground[i] = 5 /* Village */;
        }
        if (b.kind === "tent") this.solid[i] = 1;
        this.hard[i] = Math.max(this.hard[i], cov);
        if (b.kind === "abatis") this.nohorse[i] = 1;
      }
    if (isHighWall(b)) for (let z = b.z - r - 4; z <= b.z + r + 4; z += this.res) for (let x = b.x - r - 4; x <= b.x + r + 4; x += this.res) {
      const lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
      if (Math.abs(lx) < b.w / 2 + 4 && Math.abs(lz) < b.d / 2 + 4) this.nearHigh[this.idxAt(x, z)] = 1;
    }
    if (b.kind === "sangar" || b.kind === "wall" || b.kind === "emplacement") {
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
  replaceBoxes(remove, add2) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const b of [...remove, ...add2]) {
      const R = Math.hypot(b.w, b.d) / 2 + 4;
      x0 = Math.min(x0, b.x - R);
      x1 = Math.max(x1, b.x + R);
      z0 = Math.min(z0, b.z - R);
      z1 = Math.max(z1, b.z + R);
    }
    const rect = { x0, z0, x1, z1 };
    this.boxes = this.boxes.filter((b) => !remove.includes(b));
    this.boxes.push(...add2);
    this.boxGrid = null;
    for (let z = z0; z <= z1; z += this.res)
      for (let x = x0; x <= x1; x += this.res) {
        const i = this.idxAt(x, z);
        this.block[i] = 0;
        this.solid[i] = 0;
        this.hard[i] = 0;
        this.nohorse[i] = 0;
      }
    this.boxesNear((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 30, (b) => this.stampBox(b, { x0: x0 - this.res / 2, z0: z0 - this.res / 2, x1: x1 + this.res / 2, z1: z1 + this.res / 2 }));
    this.version++;
    return rect;
  }
  finalizeCover() {
    for (let i = 0; i < this.ground.length; i++) this.cover[i] = Math.max(this.cover[i], GROUND_COVER[this.ground[i]]);
    for (const r of this.rocks) {
      if (r.s < 1.6) continue;
      const i = this.idxAt(r.x, r.z);
      this.cover[i] = Math.max(this.cover[i], 0.5);
    }
  }
};

// src/core/rng.ts
var Rng = class {
  constructor(seed) {
    this.s = seed >>> 0;
  }
  next() {
    let t = this.s = this.s + 1831565813 >>> 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  range(a, b) {
    return a + (b - a) * this.next();
  }
  int(a, b) {
    return Math.floor(this.range(a, b + 1));
  }
  chance(p) {
    return this.next() < p;
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
  /** approx normal(0,1) */
  gauss() {
    return (this.next() + this.next() + this.next() + this.next() - 2) * 1.2247;
  }
  /** binomial sample; exact for small n, normal approximation for large n */
  binomial(n, p) {
    if (n <= 0 || p <= 0) return 0;
    if (p >= 1) return n;
    if (n < 40) {
      let k = 0;
      for (let i = 0; i < n; i++) if (this.next() < p) k++;
      return k;
    }
    const mean = n * p, sd = Math.sqrt(n * p * (1 - p));
    return Math.max(0, Math.min(n, Math.round(mean + sd * this.gauss())));
  }
};
function hash2(ix, iz, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function valueNoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
}
function fbm(x, z, seed, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * f, z * f, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}
function ridged(x, z, seed, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise(x * f, z * f, seed + i * 17));
    sum += amp * n * n;
    norm += amp;
    amp *= 0.5;
    f *= 2.1;
  }
  return sum / norm;
}

// src/terrain/flora.ts
var hash = (x, z, k = 0) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
function pickSp(x, z, list) {
  return list[Math.floor(hash(x, z, 3) * list.length) % list.length];
}
function stampTree(t, tr) {
  for (let oz = -tr.r; oz <= tr.r; oz += t.res) for (let ox = -tr.r; ox <= tr.r; ox += t.res) {
    const i = t.idxAt(tr.x + ox, tr.z + oz);
    t.veg[i] = Math.max(t.veg[i], 0.05);
    t.cover[i] = Math.max(t.cover[i], 0.15);
  }
}
var NO_ROCK = /* @__PURE__ */ new Set([
  3 /* Track */,
  8 /* Water */,
  9 /* Ford */,
  5 /* Village */,
  4 /* Field */,
  10 /* Orchard */,
  11 /* Crop */,
  12 /* Ploughed */,
  13 /* Flooded */,
  14 /* Bank */,
  15 /* Ditch */,
  18 /* Vineyard */,
  19 /* Karez */,
  20 /* Green */
]);
function addRockFields(t, seed, amount = 1) {
  if (amount <= 0) return;
  const rng = new Rng(seed * 131 + 7), { nx, nz, res } = t;
  const ok = (x, z) => t.inBounds(x, z, 4) && !NO_ROCK.has(t.groundAt(x, z)) && !t.isSolid(x, z) && t.block[t.idxAt(x, z)] <= 0;
  const put2 = (x, z, s) => {
    if (ok(x, z)) t.rocks.push({ x, z, s, yaw: rng.range(0, 6.28) });
  };
  for (let j = 3; j < nz - 3; j++) for (let i = 3; i < nx - 3; i++) {
    const idx = j * nx + i, g = t.ground[idx];
    if (NO_ROCK.has(g) || g === 2 /* Cliff */) continue;
    const x = t.minX + i * res, z = t.minZ + j * res, h = t.heights[idx];
    let face3 = false;
    for (let dj = -2; dj <= 2 && !face3; dj++) for (let di = -2; di <= 2 && !face3; di++) {
      const k = (j + dj) * nx + i + di;
      if ((t.ground[k] === 2 /* Cliff */ || t.sheer[k]) && t.heights[k] > h + 3) face3 = true;
    }
    if (face3 && t.slopeAt(x, z) < 0.9 && rng.chance(0.12 * amount)) {
      put2(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(0.5, 2.2));
      continue;
    }
    if ((g === 6 /* Gravel */ || g === 17 /* Nullah */) && rng.chance(0.05 * amount)) {
      put2(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(0.35, 0.9));
      continue;
    }
    if (g !== 3 /* Track */ && rng.chance(0.02 * amount)) {
      let track = false;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (t.ground[(j + dj) * nx + i + di] === 3 /* Track */) track = true;
      if (track) {
        put2(x + rng.range(-1.5, 1.5), z + rng.range(-1.5, 1.5), rng.range(0.35, 0.75));
        continue;
      }
    }
    if ((i + j) % 3 === 0 && rng.chance(0.06 * amount)) {
      let ring = 0;
      for (let a = 0; a < 8; a++) ring += t.heightAt(x + Math.cos(a * 0.785) * 30, z + Math.sin(a * 0.785) * 30);
      if (h - ring / 8 > 5 && t.slopeAt(x, z) < 0.7) {
        const n = rng.int(3, 6);
        for (let k = 0; k < n; k++) put2(x + rng.range(-6, 6), z + rng.range(-6, 6), rng.range(1.3, 3.4));
      }
    }
  }
}
function addHillTrees(t, seed, n, species, keep = () => true) {
  const rng = new Rng(seed * 173 + 11);
  for (let k = 0; k < n; k++) {
    const x = rng.range(t.minX + 10, -t.minX - 10), z = rng.range(t.minZ + 10, -t.minZ - 10), g = t.groundAt(x, z);
    if (g !== 7 /* Scrub */ && g !== 0 /* Dirt */ && g !== 1 /* Scree */ || t.slopeAt(x, z) > 0.75 || t.isSheer(x, z) || !keep(x, z)) continue;
    const m = rng.chance(0.4) ? rng.int(2, 3) : 1;
    for (let q = 0; q < m; q++) {
      const tx = x + (q ? rng.range(-9, 9) : 0), tz = z + (q ? rng.range(-9, 9) : 0);
      if (t.slopeAt(tx, tz) > 0.75 || t.groundAt(tx, tz) === 3 /* Track */) continue;
      const tr = { x: tx, z: tz, h: rng.range(3.5, 6.5), r: rng.range(1.6, 2.6), kind: "tree", sp: pickSp(tx, tz, species) };
      t.trees.push(tr);
      stampTree(t, tr);
    }
  }
}

// src/terrain/erosion.ts
var DX = [1, -1, 0, 0, 1, -1, 1, -1];
var DZ = [0, 0, 1, -1, 1, 1, -1, -1];
function drainage(h, nx, nz, prev) {
  const n = nx * nz;
  if (prev) return route(h, nx, nz, prev.order, prev.flood, prev.key);
  const order = new Int32Array(n), rcv = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const key = new Float32Array(n);
  const heap = new Int32Array(n), hk = new Float32Array(n);
  let hn = 0;
  const push = (i) => {
    const ki = key[i];
    let c = hn++;
    while (c > 0) {
      const p = c - 1 >> 1;
      if (hk[p] <= ki) break;
      heap[c] = heap[p];
      hk[c] = hk[p];
      c = p;
    }
    heap[c] = i;
    hk[c] = ki;
  };
  const pop = () => {
    const top = heap[0];
    hn--;
    const li = heap[hn], lk = hk[hn];
    let c = 0;
    for (; ; ) {
      let s = 2 * c + 1;
      if (s >= hn) break;
      if (s + 1 < hn && hk[s + 1] < hk[s]) s++;
      if (hk[s] >= lk) break;
      heap[c] = heap[s];
      hk[c] = hk[s];
      c = s;
    }
    heap[c] = li;
    hk[c] = lk;
    return top;
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue;
    const idx = j * nx + i;
    key[idx] = h[idx];
    done[idx] = 1;
    push(idx);
  }
  let k = 0;
  while (hn > 0) {
    const c = pop();
    order[k++] = c;
    const ci = c % nx, cj = (c - ci) / nx;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const nb = nj * nx + ni;
      if (done[nb]) continue;
      done[nb] = 1;
      rcv[nb] = c;
      key[nb] = Math.max(h[nb], key[c] + 1e-4);
      push(nb);
    }
  }
  return route(h, nx, nz, order, rcv, key);
}
function route(h, nx, nz, order, flood, key) {
  const n = nx * nz, rcv = flood.slice(), area = new Float32Array(n).fill(1);
  const w = new Float32Array(8);
  for (let o = n - 1; o >= 0; o--) {
    const c = order[o];
    if (rcv[c] < 0) continue;
    const ci = c % nx, cj = (c - ci) / nx;
    let sum = 0;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q];
      w[q] = 0;
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const dk = key[c] - key[nj * nx + ni];
      if (dk > 0) {
        w[q] = q < 4 ? dk : dk * 0.7071;
        sum += w[q];
      }
    }
    if (sum <= 0) {
      area[rcv[c]] += area[c];
      continue;
    }
    for (let q = 0; q < 8; q++) if (w[q] > 0) area[(cj + DZ[q]) * nx + ci + DX[q]] += area[c] * w[q] / sum;
  }
  for (let c = 0; c < n; c++) {
    if (rcv[c] < 0) continue;
    const ci = c % nx, cj = (c - ci) / nx;
    let best = 0, bi = -1;
    for (let q = 0; q < 8; q++) {
      const ni = ci + DX[q], nj = cj + DZ[q];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const s = (h[c] - h[nj * nx + ni]) / (q < 4 ? 1 : 1.4142);
      if (s > best) {
        best = s;
        bi = nj * nx + ni;
      }
    }
    if (bi >= 0) rcv[c] = bi;
  }
  return { order, rcv, area, key, flood };
}
function erode(t, o) {
  const { nx, nz } = t, n = nx * nz, h = t.heights, m = o.m ?? 0.5, creep = o.creep ?? 0.1;
  const kf = new Float32Array(n).fill(1);
  if (o.erodibility) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) kf[j * nx + i] = o.erodibility(t.minX + i * t.res, t.minZ + j * t.res);
  const tmp = new Float32Array(n);
  let d = drainage(h, nx, nz);
  for (let it = 0; it < o.iters; it++) {
    if (it > 0) d = drainage(h, nx, nz, it % 3 === 0 ? void 0 : d);
    const { order, rcv, area } = d;
    for (let k = 0; k < n; k++) {
      const c = order[k], r = rcv[c];
      if (r < 0) continue;
      const dist = c % nx !== r % nx && Math.abs(c - r) !== nx ? 1.4142 : 1;
      if (h[c] > h[r]) {
        const F = o.k * kf[c] * (m === 0.5 ? Math.sqrt(area[c]) : Math.pow(area[c], m)) / dist;
        h[c] = (h[c] + F * h[r]) / (1 + F);
      } else if (o.fill) h[c] = h[r] + 1e-4;
    }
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

// src/terrain/tracks.ts
function segDist(px, pz, a, b) {
  const vx = b.x - a.x, vz = b.z - a.z;
  const t = clamp(((px - a.x) * vx + (pz - a.z) * vz) / (vx * vx + vz * vz), 0, 1);
  return { d: Math.hypot(px - (a.x + vx * t), pz - (a.z + vz * t)), t };
}
function carvePath(t, pts, hw, hs, blend = 4) {
  const H = hs ?? pts.map((p) => t.heightAt(p.x, p.z));
  const x0 = Math.min(...pts.map((p) => p.x)) - hw - blend - 2, x1 = Math.max(...pts.map((p) => p.x)) + hw + blend + 2;
  const z0 = Math.min(...pts.map((p) => p.z)) - hw - blend - 2, z1 = Math.max(...pts.map((p) => p.z)) + hw + blend + 2;
  const cells = [], set2 = [];
  for (let z = z0; z <= z1; z += t.res) for (let x = x0; x <= x1; x += t.res) {
    if (!t.inBounds(x, z, 1)) continue;
    let best = Infinity, target = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const r = segDist(x, z, pts[k], pts[k + 1]);
      if (r.d < best) {
        best = r.d;
        target = H[k] + (H[k + 1] - H[k]) * r.t;
      }
    }
    const w = 1 - smoothstep(hw, hw + blend, best);
    if (w <= 0) continue;
    const idx = t.idxAt(x, z);
    set2.push([idx, target, w]);
    if (best <= hw) cells.push(idx);
  }
  for (const [idx, target, w] of set2) t.heights[idx] += (target - t.heights[idx]) * w;
  return cells;
}
var smax = (a, b, k) => {
  const m = Math.max(a, b);
  return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k));
};
function streamBeds(t, area, seed, maxHalf = 34) {
  const { nx, nz, res } = t, h = t.heights, out = new Uint8Array(nx * nz), nh = h.slice();
  const A0 = 3e3;
  for (let j = 2; j < nz - 2; j++) for (let i = 2; i < nx - 2; i++) {
    const c = j * nx + i, a = area[c];
    if (a < A0) continue;
    const x = t.minX + i * res, z = t.minZ + j * res;
    const sl = Math.hypot(h[c + 1] - h[c - 1], h[c + nx] - h[c - nx]) / (2 * res);
    const flat = smoothstep(0.16, 0.04, sl);
    const hw = Math.min(maxHalf, (1.5 + 0.03 * Math.sqrt(a * res * res)) * (0.35 + 0.65 * flat)) * (0.8 + 0.4 * (fbm(x / 120, z / 120, seed + 83, 2) + 0.5));
    const r = Math.ceil((hw + 6) / res), floor = h[c] + 0.15;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const q = jj * nx + ii, d = Math.hypot(di, dj) * res;
      const w = 1 - smoothstep(hw * 0.8, hw + 6, d);
      if (w <= 0) continue;
      const v = h[q] + (floor - h[q]) * w;
      if (v < nh[q]) nh[q] = v;
      if (d <= hw) out[q] = Math.max(out[q], hw > 9 ? 2 : 1);
    }
  }
  h.set(nh);
  return out;
}
function routeTrack(t, from, to, maxG = 0.3, avoid = () => 0, turnK = 1) {
  const { nx, nz, res } = t, h = t.heights;
  const ci = (x) => clamp(Math.round((x - t.minX) / res), 0, nx - 1), cj = (z) => clamp(Math.round((z - t.minZ) / res), 0, nz - 1);
  const S3 = 2, R = res * S3, cx = (x) => Math.round(ci(x) / S3), cz = (z) => Math.round(cj(z) / S3);
  const H = (a, b) => h[Math.min(nz - 1, b * S3) * nx + Math.min(nx - 1, a * S3)];
  const DI = [1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1, 0, 1, 1, 2], DJ = [0, 1, 1, 2, 1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1];
  const ANG = DI.map((d, q) => Math.atan2(DJ[q], d));
  const bx0 = Math.max(1, Math.min(cx(from.x), cx(to.x)) - 40), bx1 = Math.min(Math.floor((nx - 2) / S3), Math.max(cx(from.x), cx(to.x)) + 40);
  const bz0 = Math.max(1, Math.min(cz(from.z), cz(to.z)) - 30), bz1 = Math.min(Math.floor((nz - 2) / S3), Math.max(cz(from.z), cz(to.z)) + 30);
  const bw = bx1 - bx0 + 1, bh = bz1 - bz0 + 1, NS = bw * bh * 16;
  const sid = (a, b, d) => (b - bz0) * bw + (a - bx0) << 4 | d;
  const cost = new Float32Array(NS).fill(Infinity), prev = new Int32Array(NS).fill(-1), done = new Uint8Array(NS);
  const heap = [], hk = [];
  const push = (i, k) => {
    let c = heap.length;
    heap.push(i);
    hk.push(k);
    while (c > 0) {
      const p = c - 1 >> 1;
      if (hk[p] <= k) break;
      heap[c] = heap[p];
      hk[c] = hk[p];
      c = p;
    }
    heap[c] = i;
    hk[c] = k;
  };
  const pop = () => {
    const top = heap[0], li = heap.pop(), lk = hk.pop();
    const m = heap.length;
    if (m) {
      let c = 0;
      for (; ; ) {
        let q = 2 * c + 1;
        if (q >= m) break;
        if (q + 1 < m && hk[q + 1] < hk[q]) q++;
        if (hk[q] >= lk) break;
        heap[c] = heap[q];
        hk[c] = hk[q];
        c = q;
      }
      heap[c] = li;
      hk[c] = lk;
    }
    return top;
  };
  const ga = cx(to.x), gb = cz(to.z), sa = cx(from.x), sb = cz(from.z);
  const hEst = (a, b) => Math.hypot(a - ga, b - gb) * R;
  for (let d = 0; d < 16; d++) {
    const st2 = sid(sa, sb, d);
    cost[st2] = 0;
    push(st2, hEst(sa, sb));
  }
  let end = -1;
  const sheerAt = (a, b) => t.sheer[Math.min(nz - 1, b * S3) * nx + Math.min(nx - 1, a * S3)] === 1;
  while (heap.length) {
    const st2 = pop();
    if (done[st2]) continue;
    done[st2] = 1;
    const cell = st2 >> 4, d0 = st2 & 15, a = cell % bw + bx0, b = Math.floor(cell / bw) + bz0;
    if (a === ga && b === gb) {
      end = st2;
      break;
    }
    const h0 = H(a, b);
    for (let q = 0; q < 16; q++) {
      const ai = a + DI[q], bj = b + DJ[q];
      if (ai < bx0 || bj < bz0 || ai > bx1 || bj > bz1) continue;
      const ns = sid(ai, bj, q);
      if (done[ns]) continue;
      if (sheerAt(ai, bj)) continue;
      const h1 = H(ai, bj);
      const hm = H(a + (DI[q] > 0 ? 1 : DI[q] < 0 ? -1 : 0) * (Math.abs(DI[q]) > 1 ? 1 : 0), b + (DJ[q] > 0 ? 1 : DJ[q] < 0 ? -1 : 0) * (Math.abs(DJ[q]) > 1 ? 1 : 0));
      if (q & 1 && Math.abs(hm - (h0 + h1) / 2) > 2) continue;
      const len2 = Math.hypot(DI[q], DJ[q]) * R, g = Math.abs(h1 - h0) / len2;
      if (g > maxG) continue;
      const k = Math.min(nz - 2, bj * S3) * nx + Math.min(nx - 2, ai * S3);
      const side = Math.abs(h[k + 1] - h[k - 1] + h[k + nx] - h[k - nx]) / (4 * res);
      let turn4 = Math.abs(ANG[q] - ANG[d0]);
      if (turn4 > Math.PI) turn4 = 2 * Math.PI - turn4;
      const step = len2 * (1 + (g / (maxG * 0.43)) ** 4 + 0.6 * Math.max(0, side - 0.45) + avoid(k)) + turnK * (30 * turn4 * turn4 + (turn4 > 1.2 ? 90 : 0));
      const nc = cost[st2] + step;
      if (nc < cost[ns]) {
        cost[ns] = nc;
        prev[ns] = st2;
        push(ns, nc + hEst(ai, bj));
      }
    }
  }
  const pts = [];
  for (let st2 = end; st2 >= 0; st2 = prev[st2]) {
    const cell = st2 >> 4, a = cell % bw + bx0, b = Math.floor(cell / bw) + bz0;
    pts.push({ x: t.minX + a * R, z: t.minZ + b * R, h: H(a, b) });
  }
  pts.reverse();
  if (pts.length) {
    pts[0] = { ...from, h: t.heightAt(from.x, from.z) };
    pts[pts.length - 1] = { ...to, h: t.heightAt(to.x, to.z) };
  }
  if (pts.length < 2) return maxG < 0.6 ? routeTrack(t, from, to, maxG + 0.06, avoid, turnK) : [{ ...from, h: t.heightAt(from.x, from.z) }, { ...to, h: t.heightAt(to.x, to.z) }];
  let P = pts;
  for (let it = 0; it < 2; it++) P = P.map((p, i) => i === 0 || i === P.length - 1 ? p : { x: (P[i - 1].x + 2 * p.x + P[i + 1].x) / 4, z: (P[i - 1].z + 2 * p.z + P[i + 1].z) / 4, h: (P[i - 1].h + 2 * p.h + P[i + 1].h) / 4 });
  const out = [P[0]];
  let run = 0;
  for (let i = 1; i < P.length; i++) {
    run += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    if (run >= 6) {
      out.push(P[i]);
      run = 0;
    }
  }
  if (out[out.length - 1] !== P[P.length - 1]) out.push(P[P.length - 1]);
  return out;
}
function layTrack(t, pts, hw, blend = 6) {
  const raw = pts.map((p) => p.h);
  const hs = raw.map((_, i) => {
    let s = 0, w = 0;
    for (let k = -3; k <= 3; k++) {
      const v = raw[i + k];
      if (v === void 0) continue;
      const wk = 4 - Math.abs(k);
      s += v * wk;
      w += wk;
    }
    return s / w;
  });
  return carvePath(t, pts, hw, hs, blend);
}
function levelTo(t, x0, z0, r0, r1, h) {
  for (let j = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++) {
    const d = Math.hypot(t.minX + i * t.res - x0, t.minZ + j * t.res - z0);
    if (d < r1) t.heights[j * t.nx + i] += (h - t.heights[j * t.nx + i]) * smoothstep(r1, r0, d);
  }
}

// src/terrain/features.ts
var DEFAULT_FEATURES = { density: 1, seed: 1 };
function hash01(a, b, s) {
  let h = a * 374761393 + b * 668265263 + s * 2147483647 | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function lattice(rng, lo, hi, min, max) {
  const out = [lo];
  while (out[out.length - 1] < hi) out.push(out[out.length - 1] + rng.range(min, max));
  return out;
}
var isFieldish = (g) => g === 4 /* Field */;
var isOpen = (g) => g === 0 /* Dirt */ || g === 7 /* Scrub */ || g === 4 /* Field */;
var isPlot = (g) => g === 4 /* Field */ || g === 20 /* Green */ || g === 11 /* Crop */ || g === 12 /* Ploughed */ || g === 13 /* Flooded */ || g === 14 /* Bank */ || g === 15 /* Ditch */;
function valueNoise2(x, z, cell, s) {
  const fx = x / cell, fz = z / cell, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const sm = (k) => k * k * (3 - 2 * k), a = sm(tx), b = sm(tz);
  const h = (i, j) => hash01(i, j, s);
  return (h(ix, iz) * (1 - a) + h(ix + 1, iz) * a) * (1 - b) + (h(ix, iz + 1) * (1 - a) + h(ix + 1, iz + 1) * a) * b;
}
function clusterYaw(t, cells, rng) {
  const { nx, res } = t;
  let cx = 0, cz = 0;
  for (const k of cells) {
    cx += t.minX + k % nx * res;
    cz += t.minZ + Math.floor(k / nx) * res;
  }
  cx /= cells.length;
  cz /= cells.length;
  let ext = 0;
  for (const k of cells) ext = Math.max(ext, Math.hypot(t.minX + k % nx * res - cx, t.minZ + Math.floor(k / nx) * res - cz));
  const axis = (want) => {
    const R = ext + 90, i0 = t.vx(cx - R), i1 = t.vx(cx + R), j0 = t.vz(cz - R), j1 = t.vz(cz + R);
    let sw = 0, mx = 0, mz = 0;
    const pts = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!want(t.ground[j * nx + i])) continue;
      const x = t.minX + i * res, z = t.minZ + j * res, d = Math.hypot(x - cx, z - cz);
      if (d > R) continue;
      const w = 1 / (1 + (d / Math.max(80, ext)) ** 2);
      pts.push([x, z, w]);
      sw += w;
      mx += x * w;
      mz += z * w;
    }
    if (pts.length < 15) return null;
    mx /= sw;
    mz /= sw;
    let sxx = 0, szz = 0, sxz = 0;
    for (const [x, z, w] of pts) {
      sxx += w * (x - mx) ** 2;
      szz += w * (z - mz) ** 2;
      sxz += w * (x - mx) * (z - mz);
    }
    const tr = sxx + szz, det = sxx * szz - sxz * sxz, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr - l1;
    if (l1 < 3 * Math.max(l2, 1e-6)) return null;
    return -0.5 * Math.atan2(2 * sxz, sxx - szz);
  };
  const road = axis((g) => g === 3 /* Track */);
  if (road !== null) return road;
  const river = axis((g) => g === 8 /* Water */ || g === 9 /* Ford */);
  if (river !== null) return river;
  {
    let sx = 0, sz = 0;
    for (const b of t.boxes) {
      if (b.kind !== "wall" || Math.hypot(b.x - cx, b.z - cz) > ext + 150) continue;
      sx += Math.cos(4 * b.yaw) * b.w;
      sz += Math.sin(4 * b.yaw) * b.w;
    }
    if (Math.hypot(sx, sz) > 200) return Math.atan2(sz, sx) / 4;
  }
  let gx = 0, gz = 0;
  for (const k of cells) {
    const x = t.minX + k % nx * res, z = t.minZ + Math.floor(k / nx) * res;
    gx += t.heightAt(x + res, z) - t.heightAt(x - res, z);
    gz += t.heightAt(x, z + res) - t.heightAt(x, z - res);
  }
  if (Math.hypot(gx, gz) / cells.length > 0.02 * res) return -Math.atan2(gx, -gz);
  return rng.range(-0.5, 0.5);
}
function addFieldPatchwork(t, o) {
  if (o.density <= 0) return;
  const rng = new Rng(o.seed * 31 + 7);
  const { nx, nz, res } = t;
  const seed = o.seed * 101 + 3;
  const plotType = (x, z, k) => {
    const h = 0.8 * valueNoise2(x, z, 140, seed + 5) + 0.2 * hash01(k, 3, seed);
    return h < 0.2 ? 4 /* Field */ : h < 0.55 ? 20 /* Green */ : h < 0.72 ? 11 /* Crop */ : 12 /* Ploughed */;
  };
  const bankH = 0.6, ditchD = 0.9, edge = res * 0.55;
  const field = new Uint8Array(nx * nz);
  for (let i = 0; i < field.length; i++) field[i] = isFieldish(t.ground[i]) ? 1 : 0;
  const built = new Uint8Array(nx * nz);
  for (const b of t.boxes) {
    const pad2 = b.kind === "house" || b.kind === "tower" ? 8 : b.kind === "wall" ? 4 : 0;
    if (!pad2) continue;
    const R = Math.hypot(b.w, b.d) / 2 + pad2, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    for (let z = b.z - R; z <= b.z + R; z += res) for (let x = b.x - R; x <= b.x + R; x += res) {
      if (!t.inBounds(x, z)) continue;
      const dx = x - b.x, dz = z - b.z, u = dx * c - dz * s, v = dx * s + dz * c;
      if (Math.abs(u) <= b.w / 2 + pad2 && Math.abs(v) <= b.d / 2 + pad2) built[t.idxAt(x, z)] = 1;
    }
  }
  const comp = new Int32Array(nx * nz).fill(-1), clusters = [];
  for (let i0 = 0; i0 < field.length; i0++) {
    if (!field[i0] || comp[i0] >= 0) continue;
    const id = clusters.length, cells = [i0];
    comp[i0] = id;
    for (let q = 0; q < cells.length; q++) {
      const k = cells[q], ci = k % nx, cj = k / nx | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = ci + di, jj = cj + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const kk = jj * nx + ii;
        if (field[kk] && comp[kk] < 0) {
          comp[kk] = id;
          cells.push(kk);
        }
      }
    }
    clusters.push(cells);
  }
  {
    const TILE2 = 240, split = [], key = /* @__PURE__ */ new Map();
    for (const cells of clusters) {
      key.clear();
      for (const k of cells) {
        const x = t.minX + k % nx * res, z = t.minZ + Math.floor(k / nx) * res;
        const kk = `${Math.floor(x / TILE2)},${Math.floor(z / TILE2)}`;
        let id = key.get(kk);
        if (id === void 0) {
          id = split.length;
          key.set(kk, id);
          split.push([]);
        }
        split[id].push(k);
      }
    }
    clusters.length = 0;
    split.forEach((cells, id) => {
      clusters.push(cells);
      for (const k of cells) comp[k] = id;
    });
  }
  const plotOf = new Int32Array(nx * nz).fill(-1);
  const sides = [];
  const dh = new Float32Array(nx * nz);
  const first0 = t.plots.length;
  let firstYaw = true;
  for (let cid = 0; cid < clusters.length; cid++) {
    const cells = clusters[cid];
    if (cells.length < 12) continue;
    const yaw = clusterYaw(t, cells, rng), c = Math.cos(yaw), s = Math.sin(yaw);
    if (firstYaw) {
      t.cropYaw = yaw;
      firstYaw = false;
    }
    const W2 = (u, v) => ({ x: u * c + v * s, z: -u * s + v * c });
    let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
    for (const k of cells) {
      const x = t.minX + k % nx * res, z = t.minZ + Math.floor(k / nx) * res, u = x * c - z * s, v = x * s + z * c;
      umin = Math.min(umin, u);
      umax = Math.max(umax, u);
      vmin = Math.min(vmin, v);
      vmax = Math.max(vmax, v);
    }
    const fits = (u0, u1, v0, v1) => {
      let n = 0, nf = 0;
      for (let u = u0 + 1; u <= u1 - 1; u += res / 2)
        for (let v = v0 + 1; v <= v1 - 1; v += res / 2) {
          const p = W2(u, v);
          if (!t.inBounds(p.x, p.z, 6)) return false;
          const idx = t.idxAt(p.x, p.z);
          if (!isOpen(t.ground[idx]) || t.solid[idx] || t.block[idx] > 0 || built[idx] || t.slopeAt(p.x, p.z) > 0.18 || plotOf[idx] >= 0) return false;
          n++;
          if (comp[idx] === cid) nf++;
        }
      return n >= 4 && nf >= n * 0.4;
    };
    const chosen = [];
    const V = lattice(rng, vmin - rng.range(0, 20) - 4, vmax + 4, 14, 30);
    for (let iv = 0; iv < V.length - 1; iv++) {
      const v0 = V[iv], v1 = V[iv + 1];
      const U = lattice(rng, umin - rng.range(0, 60) - 4, umax + 4, 30, 85);
      for (let iu = 0; iu < U.length - 1; iu++) {
        const u0 = U[iu], u1 = U[iu + 1];
        if (fits(u0, u1, v0, v1)) {
          chosen.push([u0, u1, v0, v1]);
          continue;
        }
        const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
        let any = false;
        if (u1 - u0 > 34) {
          for (const [a, b] of [[u0, um], [um, u1]]) if (fits(a, b, v0, v1)) {
            chosen.push([a, b, v0, v1]);
            any = true;
          }
        }
        if (!any && v1 - v0 > 22) {
          for (const [a, b] of [[v0, vm], [vm, v1]]) if (fits(u0, u1, a, b)) chosen.push([u0, u1, a, b]);
        }
      }
    }
    for (const [u0, u1, v0, v1] of chosen) {
      const id = t.plots.length;
      const mid = W2((u0 + u1) / 2, (v0 + v1) / 2);
      const type = plotType(mid.x, mid.z, id);
      const sd = [0, 1, 2, 3].map((k) => {
        const h = hash01(id * 4 + k, cid, seed + 17);
        return h < 0.45 ? 1 : h < 0.8 ? 2 : 0;
      });
      sides.push(sd);
      t.plots.push({ x: mid.x, z: mid.z, w: u1 - u0, d: v1 - v0, yaw, type });
      for (let u = u0 + 0.5; u < u1; u += res / 2)
        for (let v = v0 + 0.5; v < v1; v += res / 2) {
          const p = W2(u, v), idx = t.idxAt(p.x, p.z);
          if (plotOf[idx] >= 0 || !isOpen(t.ground[idx]) || t.block[idx] > 0) continue;
          const ci = idx % nx, cj = idx / nx | 0;
          const cx = t.minX + ci * res, cz = t.minZ + cj * res;
          const cu = cx * c - cz * s, cv2 = cx * s + cz * c;
          if (cu < u0 || cu >= u1 || cv2 < v0 || cv2 >= v1) continue;
          plotOf[idx] = id;
          const d = [cu - u0, u1 - cu, cv2 - v0, v1 - cv2], m = Math.min(...d);
          let g = type;
          if (m < edge) {
            const e = sd[d.indexOf(m)];
            if (e === 1) {
              g = 14 /* Bank */;
              dh[idx] = bankH;
            } else if (e === 2) {
              g = 15 /* Ditch */;
              dh[idx] = -ditchD;
            }
          }
          t.ground[idx] = g;
          t.veg[idx] = 0;
          if (g === 11 /* Crop */) t.crop[idx] = 1;
        }
    }
  }
  for (let i = 0; i < dh.length; i++) t.heights[i] += dh[i];
  const cornersOf = (pl, inset) => {
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), hu = pl.w / 2 - inset, hv = pl.d / 2 - inset;
    const P = (u, v) => ({ x: pl.x + u * c + v * s, z: pl.z - u * s + v * c });
    return [P(-hu, -hv), P(hu, -hv), P(hu, hv), P(-hu, hv)];
  };
  t.rocks = t.rocks.filter((r) => plotOf[t.idxAt(r.x, r.z)] < 0);
  t.trees = t.trees.filter((tr) => tr.kind !== "scrub" || plotOf[t.idxAt(tr.x, tr.z)] < 0);
  const dense = o.density >= 2;
  const wallSide = (ax, az, bx, bz, gate) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
    const gate0 = gate ? 0.5 - 3 / L : 2, gate1 = gate ? 0.5 + 3 / L : 2;
    let start = -1;
    const flush = (k) => {
      if (start >= 0 && (k - start) * L / n >= 6) {
        const t0 = start / n, t1 = k / n;
        const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        t.addBox({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.hypot(x1 - x0, z1 - z0), d: 0.6, h: 1.3, yaw: Math.atan2(-(z1 - z0), x1 - x0), kind: "wall" });
      }
      start = -1;
    };
    for (let k = 0; k <= n; k++) {
      const f = k / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      const idx = t.idxAt(x, z), g = t.ground[idx];
      const ok = plotOf[idx] >= 0 && (f < gate0 || f > gate1) && g !== 3 /* Track */ && g !== 8 /* Water */ && g !== 9 /* Ford */ && !t.solid[idx];
      if (ok && start < 0) start = k;
      else if (!ok) flush(k);
    }
    flush(n);
  };
  t.plots.forEach((pl, id) => {
    if (id < first0) return;
    const pWall = pl.type === 11 /* Crop */ ? dense ? 0.6 : 0.42 : pl.type === 4 /* Field */ ? 0 : dense ? 0.3 : 0.18;
    const r = hash01(id, 7, seed + 41);
    if (r >= pWall) return;
    const nSides = 1 + Math.floor(hash01(id, 11, seed + 43) * 3);
    const first = Math.floor(hash01(id, 13, seed + 47) * 4);
    const corners = cornersOf(pl, 1);
    for (let k = 0; k < nSides; k++) {
      const a = corners[(first + k) % 4], b = corners[(first + k + 1) % 4];
      wallSide(a.x, a.z, b.x, b.z, k === 0);
    }
  });
  const rng2 = new Rng(o.seed * 77 + 5);
  const plantTree = (x, z, h, r, sp = "poplar") => {
    const idx = t.idxAt(x, z);
    if (!t.inBounds(x, z, 3) || t.solid[idx] || t.block[idx] > 0.3) return;
    const g = t.ground[idx];
    if (g === 3 /* Track */ || g === 8 /* Water */ || g === 9 /* Ford */ || g === 5 /* Village */) return;
    t.trees.push({ x, z, h, r, kind: "tree", sp });
    for (let oz = -r; oz <= r; oz += res) for (let ox = -r; ox <= r; ox += res) {
      const i = t.idxAt(x + ox, z + oz);
      t.veg[i] = Math.max(t.veg[i], 0.04);
      t.cover[i] = Math.max(t.cover[i], 0.12);
    }
  };
  t.plots.forEach((pl, id) => {
    if (id < first0) return;
    const sd = sides[id - first0];
    const corners = cornersOf(pl, 0.5);
    const edges = [[3, 0, sd[0]], [1, 2, sd[1]], [0, 1, sd[2]], [2, 3, sd[3]]];
    for (const [a, b, kind] of edges) {
      if (hash01(id * 4 + a, b, seed + 61) > (kind === 2 ? 0.2 : 0.07) * (dense ? 1.5 : 1)) continue;
      const A = corners[a], B = corners[b], L = Math.hypot(B.x - A.x, B.z - A.z);
      const gap = rng2.range(5, 7.5);
      for (let d = gap / 2; d < L; d += gap) {
        const f = d / L;
        const px = A.x + (B.x - A.x) * f + rng2.range(-0.6, 0.6), pz = A.z + (B.z - A.z) * f + rng2.range(-0.6, 0.6), ph = rng2.range(7, 11), pr = rng2.range(1, 1.5);
        if (pickSp(px, pz, ["p", "p", "p", "m"]) === "m") plantTree(px, pz, ph, pr, "mulberry");
        else plantTree(px, pz, ph, pr);
      }
    }
  });
  addRiverside(t, o);
  addHomesteads(t, o);
}
function addRiverside(t, o) {
  if (t.waterLevel < -1e8) return;
  const rng = new Rng(o.seed * 91 + 17);
  const { nx, nz, res } = t;
  for (let j = 8; j < nz - 8; j++) for (let i = 8; i < nx - 8; i++) {
    const idx = j * nx + i, g = t.ground[idx];
    if (g === 8 /* Water */ || g === 9 /* Ford */ || g === 3 /* Track */ || g === 5 /* Village */ || isPlot(g) || t.block[idx] > 0) continue;
    const h = t.heights[idx] - t.waterLevel;
    if (h < 0.3 || h > 2.7) continue;
    let near2 = false;
    for (let dj = -5; dj <= 5 && !near2; dj++) for (let di = -5; di <= 5 && !near2; di++) if (t.ground[(j + dj) * nx + i + di] === 8 /* Water */) near2 = true;
    for (let dj = -8; dj <= 8 && near2; dj += 2) for (let di = -8; di <= 8 && near2; di += 2) {
      const q = t.ground[(j + dj) * nx + i + di];
      if (q === 9 /* Ford */ || q === 3 /* Track */) near2 = false;
    }
    if (!near2 || !rng.chance(fbm(i * res / 70, j * res / 70, o.seed + 5, 2) > -0.08 ? 0.22 : 0.02)) continue;
    const x = t.minX + i * res + rng.range(-1.5, 1.5), z = t.minZ + j * res + rng.range(-1.5, 1.5);
    const r = rng.range(2, 3.2);
    if (g === 6 /* Gravel */ ? !rng.chance(0.3) : rng.chance(0.3)) {
      t.trees.push({ x, z, h: rng.range(1.2, 2.4), r: rng.range(1, 1.9), kind: "scrub" });
      continue;
    }
    t.trees.push({ x, z, h: rng.range(4.5, 8), r, kind: "tree", sp: "willow" });
    for (let oz = -r; oz <= r; oz += res) for (let ox = -r; ox <= r; ox += res) {
      const k = t.idxAt(x + ox, z + oz);
      t.veg[k] = Math.max(t.veg[k], 0.05);
      t.cover[k] = Math.max(t.cover[k], 0.15);
    }
  }
}
function addHomesteads(t, o) {
  if (!t.plots.length) return;
  const rng = new Rng(o.seed * 113 + 29);
  const built = (x, z, r) => t.qalas.some((q) => Math.hypot(x - q.x, z - q.z) < r + q.r) || t.boxes.some((b) => (b.kind === "house" || b.kind === "tower") && Math.hypot(x - b.x, z - b.z) < r);
  const freeRect = (x, z, w, d, yaw) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let u = -w / 2 - 3; u <= w / 2 + 3; u += 3) for (let v = -d / 2 - 3; v <= d / 2 + 3; v += 3) {
      const px = x + u * c + v * s, pz = z - u * s + v * c;
      if (!t.inBounds(px, pz, 30)) return false;
      const idx = t.idxAt(px, pz), g = t.ground[idx];
      if (isPlot(g) || t.block[idx] > 0 || t.solid[idx] || t.slopeAt(px, pz) > 0.12) return false;
      if (g === 3 /* Track */ || g === 8 /* Water */ || g === 9 /* Ford */ || g === 6 /* Gravel */ || g === 17 /* Nullah */ || g === 10 /* Orchard */ || g === 18 /* Vineyard */ || g === 5 /* Village */) return false;
    }
    return true;
  };
  const yard = (x, z, w, d, yaw, houses, gateSide) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c });
    const H = 2.3, gate = 4.5;
    const side = (u0, v0, u1, v1, g) => {
      const L = Math.hypot(u1 - u0, v1 - v0);
      const parts = g ? [[0, 0.5 - gate / 2 / L], [0.5 + gate / 2 / L, 1]] : [[0, 1]];
      for (const [a, b] of parts) {
        const A = P(u0 + (u1 - u0) * a, v0 + (v1 - v0) * a), B = P(u0 + (u1 - u0) * b, v0 + (v1 - v0) * b);
        t.addBox({ x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, w: Math.hypot(B.x - A.x, B.z - A.z), d: 0.7, h: H, yaw: Math.atan2(-(B.z - A.z), B.x - A.x), kind: "wall" });
      }
    };
    side(-w / 2, -d / 2, w / 2, -d / 2, gateSide === 0);
    side(w / 2, -d / 2, w / 2, d / 2, gateSide === 1);
    side(w / 2, d / 2, -w / 2, d / 2, gateSide === 2);
    side(-w / 2, d / 2, -w / 2, -d / 2, gateSide === 3);
    const back = (gateSide + 2) % 4;
    for (let k = 0; k < houses; k++) {
      const hw = rng.range(7, 10), hd = rng.range(5, 6.5);
      const along = (k - (houses - 1) / 2) * (hw + 1.5);
      const pos = back === 0 ? P(along, -d / 2 + hd / 2 + 0.5) : back === 2 ? P(along, d / 2 - hd / 2 - 0.5) : back === 1 ? P(w / 2 - hd / 2 - 0.5, along) : P(-w / 2 + hd / 2 + 0.5, along);
      const ry = back === 1 || back === 3 ? yaw + Math.PI / 2 : yaw;
      t.addBox({ x: pos.x, z: pos.z, w: hw, d: hd, h: rng.range(3, 3.6), yaw: ry, kind: "house" });
    }
    for (let u = -w / 2 + 1; u <= w / 2 - 1; u += t.res / 2) for (let v = -d / 2 + 1; v <= d / 2 - 1; v += t.res / 2) {
      const p = P(u, v), i = t.idxAt(p.x, p.z);
      if (!t.solid[i]) {
        t.ground[i] = 5 /* Village */;
        t.veg[i] = 0;
      }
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
    let spot2 = null;
    for (let tries = 0; tries < 24 && !spot2; tries++) {
      const a = rng.range(0, Math.PI * 2), r = rng.range(30, 80);
      const x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r;
      if (freeRect(x, z, w, d, yaw)) spot2 = { x, z };
    }
    if (!spot2) continue;
    const empty = rng.chance(0.2);
    yard(spot2.x, spot2.z, w, d, yaw, empty ? 0 : 1 + rng.int(0, 1), rng.int(0, 3));
    let R = Math.hypot(w, d) / 2;
    if (!empty && rng.chance(0.35)) {
      const w2 = rng.range(16, 24), c = Math.cos(yaw), s = Math.sin(yaw), off = w / 2 + w2 / 2;
      const x2 = spot2.x + off * c, z2 = spot2.z - off * s;
      if (freeRect(x2 + 2 * c, z2 - 2 * s, w2 - 4, d - 2, yaw)) {
        yard(x2, z2, w2, d, yaw, rng.int(0, 1), rng.chance(0.5) ? 0 : 2);
        R += w2 * 0.6;
      }
    }
    t.qalas.push({ x: spot2.x, z: spot2.z, r: R });
    n++;
  }
  if (n) clearClutter(t);
}
var QALA_HALF = 17;
function placeQalas(t, o, count, keep, area) {
  if (o.qalas !== void 0) count = o.qalas;
  if (o.density <= 0 || count <= 0) return;
  const rng = new Rng(o.seed * 57 + 11);
  const placed = [];
  const margin = 110;
  for (let tries = 0; tries < 900 && placed.length < count; tries++) {
    const x = rng.range(t.minX + margin, -t.minX - margin), z = rng.range(t.minZ + margin, -t.minZ - margin);
    if (area && !area(x, z)) continue;
    if (keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r) || placed.some((p) => Math.hypot(x - p.x, z - p.z) < 230)) continue;
    let ok = true;
    for (let r = 0; r <= 27 && ok; r += 9)
      for (let a = 0; a < 6.28 && ok; a += r ? 0.5 : 7) {
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const g = t.groundAt(px, pz);
        if (!isOpen(g) || t.slopeAt(px, pz) > 0.15 || t.isSolid(px, pz)) ok = false;
      }
    for (let r = 0; r <= 26 && ok; r += 4)
      for (let a = 0; a < 6.28 && ok; a += 0.3) {
        const g = t.groundAt(x + Math.cos(a) * r, z + Math.sin(a) * r);
        if (g === 3 /* Track */ || g === 8 /* Water */ || g === 9 /* Ford */ || g === 6 /* Gravel */) ok = false;
      }
    if (!ok) continue;
    buildQala(t, x, z, rng.range(-0.6, 0.6), rng);
    placed.push({ x, z, r: QALA_HALF * 1.5 });
    const fr = rng.range(70, 110);
    for (let dz = -fr; dz <= fr; dz += t.res)
      for (let dx = -fr; dx <= fr; dx += t.res) {
        const d = Math.hypot(dx, dz);
        if (d < QALA_HALF * 1.6 || d > fr) continue;
        const px = x + dx, pz = z + dz;
        if (!t.inBounds(px, pz, 2)) continue;
        const i = t.idxAt(px, pz);
        if ((t.ground[i] === 0 /* Dirt */ || t.ground[i] === 7 /* Scrub */) && t.slopeAt(px, pz) < 0.12) {
          t.ground[i] = 4 /* Field */;
          t.veg[i] = 0;
        }
      }
  }
  if (placed.length) clearClutter(t);
}
function clearClutter(t) {
  const inQala = (x, z, pad2) => t.qalas.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + pad2);
  const cleared = (x, z) => t.groundAt(x, z) === 4 /* Field */;
  t.rocks = t.rocks.filter((r) => !inQala(r.x, r.z, 4) && !cleared(r.x, r.z));
  const removed = t.trees.filter((tr) => inQala(tr.x, tr.z, tr.r + 2) || tr.kind === "scrub" && cleared(tr.x, tr.z));
  if (!removed.length) return;
  t.trees = t.trees.filter((tr) => !removed.includes(tr));
  for (const tr of removed) if (tr.kind === "tree")
    for (let oz = -tr.r; oz <= tr.r; oz += t.res) for (let ox = -tr.r; ox <= tr.r; ox += t.res) {
      const i = t.idxAt(tr.x + ox, tr.z + oz);
      if (t.block[i] > 0) continue;
      t.veg[i] = 0;
      t.cover[i] = 0;
    }
}
function buildQala(t, x, z, yaw, rng) {
  const h = QALA_HALF, c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
  const y0 = t.heightAt(x, z);
  for (let dz = -h - 10; dz <= h + 10; dz += t.res / 2)
    for (let dx = -h - 10; dx <= h + 10; dx += t.res / 2) {
      const d = Math.max(Math.abs(dx), Math.abs(dz));
      const k = d < h + 4 ? 1 : 1 - (d - h - 4) / 6;
      const i = t.idxAt(x + dx, z + dz);
      t.heights[i] += (y0 - t.heights[i]) * Math.max(0, k);
      if (d < h + 1) {
        t.ground[i] = 5 /* Village */;
        t.crop[i] = 0;
        t.veg[i] = 0;
      }
    }
  const wallH = 3.2;
  const wall = (lx, lz, w, along) => {
    const p = P(lx, lz);
    t.addBox({ x: p.x, z: p.z, w, d: 0.9, h: wallH, yaw: yaw + (along === "x" ? 0 : Math.PI / 2), kind: "wall" });
  };
  const gate = 6, side = (2 * h - gate) / 2;
  wall(0, -h, 2 * h, "x");
  wall(-h + side / 2, h, side, "x");
  wall(h - side / 2, h, side, "x");
  wall(-h, 0, 2 * h, "z");
  wall(h, 0, 2 * h, "z");
  for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const p = P(ax * h, az * h);
    t.addBox({ x: p.x, z: p.z, w: 4.5, d: 4.5, h: 7 + rng.range(0, 1.5), yaw, kind: "tower" });
  }
  for (const lx of [-8.5, 7]) {
    const p = P(lx, -h + 4);
    t.addBox({ x: p.x, z: p.z, w: 11, d: 6, h: 3.4, yaw, kind: "house" });
  }
  t.qalas.push({ x, z, r: h * Math.SQRT2 + 2 });
}

// src/map/khyberMap.ts
var MAP_W = 1600;
var MAP_D = 1200;
var MAP_RES = 4;
var SEED = 1879;
var valleyCenter = (z) => 70 * Math.sin(z / 260) + 25 * Math.sin(z / 97) - 40;
var valleyHalfWidth = (z) => 32 + 122 * smoothstep(-215, 30, z) + 66 * smoothstep(-385, -480, z) + 18 * Math.sin(z / 150) * smoothstep(0, 120, z);
var floorH = (z) => 20 + (600 - z) / 1200 * 55;
var trackX0 = (z) => valleyCenter(z) + 4 + 11 * Math.sin(z / 70) * smoothstep(40, 110, valleyHalfWidth(z));
var trackX = (z) => {
  const x = trackX0(z), k = smoothstep(10, 50, z) * smoothstep(170, 120, z);
  return x - Math.max(0, x + 10) * k;
};
var nalaX = (z) => {
  const w = valleyHalfWidth(z);
  return valleyCenter(z) - Math.min(38, w * 0.55) + 10 * Math.sin(z / 50) * smoothstep(40, 100, w);
};
var GUN_HILL = { x: 115, z: 300 };
var VILLAGE = { x: 52, z: 72 };
var FORT = { x: -222, z: -318 };
var WEST = { x: -335, z: 45 };
var FORT_H = 84;
var FORT_TOP = floorH(-318) + FORT_H;
var FLANK_COL = { x: -455, z: -40 };
var SIDES = [
  // the western flank route: up a side valley from the south, over a col behind the heights, down to the upper valley
  { pts: [[-110, 270, 36], [-270, 245, 66], [-385, 180, 95], [-445, 75, 122], [FLANK_COL.x, FLANK_COL.z, 147]], w: 13, bank: 0.62 },
  { pts: [[-150, -470, 72], [-265, -462, 84], [-375, -405, 98], [-428, -290, 113], [-460, -150, 131], [FLANK_COL.x, FLANK_COL.z, 147]], w: 13, bank: 0.62 },
  // hollows south and north of the fort hill: it is the end of a spur of the western heights, joined to them by a neck
  // (2026-12-22, after the elevation data of Ali Masjid; it was a round knob standing alone)
  { pts: [[-118, -196, 60], [-200, -205, 80], [-276, -238, 103], [-304, -300, 123]], w: 10, bank: 0.7 },
  { pts: [[-190, -462, 76], [-262, -430, 90], [-300, -385, 108], [-312, -335, 124]], w: 10, bank: 0.7 },
  // south of the ridge, down to the hamlet; and behind the ridge, down to the upper valley
  { pts: [[-30, -20, 50], [90, -50, 58], [215, -70, 76], [335, -110, 104], [450, -130, 145], [560, -180, 200]], w: 14, bank: 0.5 },
  { pts: [[-60, -480, 71], [70, -455, 76], [190, -420, 84], [310, -400, 100], [430, -370, 128], [560, -390, 185]], w: 26, bank: 0.55 },
  // lesser valleys in the walls of the lower valley
  { pts: [[180, 420, 31], [310, 380, 50], [440, 330, 86], [570, 260, 150]], w: 10, bank: 0.7 },
  { pts: [[-160, 470, 29], [-300, 440, 50], [-440, 400, 90], [-590, 330, 160]], w: 10, bank: 0.7 }
];
var CREST = [{ x: 20, z: -230 }, { x: 330, z: -240 }];
function ridgePoint(s) {
  const f = clamp(s, 0, 1) * (CREST.length - 1), i = Math.min(CREST.length - 2, Math.floor(f)), k = f - i;
  return { x: CREST[i].x + (CREST[i + 1].x - CREST[i].x) * k, z: CREST[i].z + (CREST[i + 1].z - CREST[i].z) * k };
}
var floorDip = (x, z, w) => floorH(z) + 0.028 * Math.min(Math.abs(x - nalaX(z)), 1.5 * w);
function massif(x, z) {
  const d = Math.abs(x - valleyCenter(z));
  return floorH(z) + 105 + 190 * smoothstep(120, 700, d) + fbm(x / 260, z / 260, SEED) * 70 + (ridged(x / 190, z / 190, SEED + 5) - 0.4) * 60;
}
function rawHeight(x, z) {
  let h = massif(x, z);
  const wx = x + fbm(x / 110, z / 110, SEED + 41, 2) * 36, wz = z + fbm(x / 110, z / 110, SEED + 42, 2) * 36;
  const c = valleyCenter(z), d = Math.abs(wx - c), w = valleyHalfWidth(z);
  const gorge = smoothstep(80, 36, w), e = Math.max(0, d - w);
  const spurs = (ridged(wz / 85, d / 300, SEED + 43, 3) - 0.4) * 34 * smoothstep(15, 110, e);
  const main = floorDip(x, z, w) + (0.5 + 0.5 * gorge) * e + 6e-4 * e * e + spurs * (1 - 0.6 * gorge);
  h = -smax(-h, -main, 8);
  for (const v of SIDES) {
    let best = Infinity, fl = 0;
    for (let k = 0; k + 1 < v.pts.length; k++) {
      const a = v.pts[k], b = v.pts[k + 1], r = segDist(wx, wz, { x: a[0], z: a[1] }, { x: b[0], z: b[1] });
      if (r.d < best) {
        best = r.d;
        fl = a[2] + (b[2] - a[2]) * r.t;
      }
    }
    if (best > 420) continue;
    const q = Math.max(0, best - v.w), rib = (ridged(x / 75, z / 75, SEED + 44, 2) - 0.4) * 18 * smoothstep(20, 90, q);
    h = -smax(-h, -(fl + v.bank * q + 6e-4 * q * q + rib), 6);
  }
  if (d < w) h = Math.max(h, floorDip(x, z, w));
  {
    const k = smoothstep(-75, -35, x) * smoothstep(420, 300, x) * smoothstep(170, 110, Math.abs(z + 235));
    if (k > 0) h += (-smax(-h, -(floorH(-235) + 74 + 0.11 * x + 12 * fbm(x / 90, z / 90, SEED + 47, 2)), 9) - h) * k;
  }
  const fx = x - FORT.x, fz = z - FORT.z, fd = Math.hypot(fx * 0.95, fz * 0.8) + fbm(x / 28, z / 28, SEED + 45, 2) * 5;
  if (x < FORT.x && x > -400 && z > -400 && z < -200) {
    const g0 = segDist(wx, wz, FORT, { x: -318, z: -318 }), g1 = segDist(wx, wz, { x: -318, z: -318 }, { x: -350, z: -235 });
    const n0 = FORT_TOP - 21 * smoothstep(0.2, 0.85, g0.t) - 0.5 * Math.max(0, g0.d - 11), n1 = FORT_TOP - 21 + 26 * g1.t - 0.6 * Math.max(0, g1.d - 9);
    h = smax(h, Math.max(n0, n1), 4);
  }
  const fs = 0.72 - 0.34 * smoothstep(0.35, 0.8, -fx / Math.max(1, Math.hypot(fx, fz)));
  if (fd < 150) h = smax(h, FORT_TOP - fs * Math.max(0, fd - 27) - 2e-3 * Math.max(0, fd - 27) ** 2, 1.5);
  const gx = x - GUN_HILL.x, gz = z - GUN_HILL.z;
  h += 20 * Math.exp(-(((gx - 0.3 * gz) / 58) ** 2) - (gz / 44) ** 2) * (1 + 0.25 * fbm(x / 30, z / 30, SEED + 46, 2) * smoothstep(12, 40, Math.hypot(gx, gz)));
  return h + fbm(x / 40, z / 40, SEED + 9, 3) * (0.3 + 1.6 * smoothstep(4, 40, h - floorH(z)));
}
function floorWear(x, z) {
  let k = smoothstep(-6, 24, Math.abs(x - valleyCenter(z)) - valleyHalfWidth(z));
  for (const v of SIDES.slice(0, 3)) for (let i = 0; i + 1 < v.pts.length; i++) {
    const a = v.pts[i], b = v.pts[i + 1];
    k = Math.min(k, smoothstep(v.w, v.w + 24, segDist(x, z, { x: a[0], z: a[1] }, { x: b[0], z: b[1] }).d));
  }
  return 0.12 + 0.88 * k;
}
var PATHS = [];
function buildKhyberMap(feat = DEFAULT_FEATURES) {
  const t = new Terrain(MAP_W, MAP_D, MAP_RES);
  const rng = new Rng(SEED);
  const { nx, nz } = t;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = t.minX + i * MAP_RES, z = t.minZ + j * MAP_RES;
      let h = rawHeight(x, z);
      const nd = Math.abs(x - nalaX(z));
      if (nd < 12) h -= 2 * (1 - nd / 12);
      t.heights[j * nx + i] = h;
    }
  const drain = erode(t, {
    iters: 8,
    k: 0.03,
    m: 0.5,
    creep: 0.08,
    // (the valley floors, laid down by water, are cut far less than the hillsides)
    erodibility: (x, z) => floorWear(x, z) * (0.15 + 0.85 * smoothstep(45, 100, Math.hypot(x - FORT.x, z - FORT.z))) * (0.1 + 0.9 * smoothstep(60, 120, Math.hypot(x - VILLAGE.x, z - VILLAGE.z))) * (0.2 + 0.8 * smoothstep(40, 90, Math.hypot(x - GUN_HILL.x, z - GUN_HILL.z)))
  });
  const bed = streamBeds(t, drain.area, SEED, 13);
  levelTo(t, VILLAGE.x, VILLAGE.z, 40, 75, t.heightAt(VILLAGE.x, VILLAGE.z));
  levelTo(t, FORT.x, FORT.z, 27, 40, FORT_TOP);
  levelTo(t, WEST.x, WEST.z, 20, 46, t.heightAt(WEST.x, WEST.z));
  {
    const raw = [];
    for (let x = 0; x <= 320; x += 10) {
      let b = -Infinity, bz = -230;
      for (let z = -330; z <= -140; z += 4) {
        const h = t.heightAt(x, z) - Math.abs(z + 232) * 0.08;
        if (h > b) {
          b = h;
          bz = z;
        }
      }
      raw.push({ x, z: bz });
    }
    let P = raw;
    for (let it = 0; it < 6; it++) P = P.map((p, i) => i === 0 || i === P.length - 1 ? p : { x: p.x, z: (P[i - 1].z + 2 * p.z + P[i + 1].z) / 4 });
    CREST = P;
    let hs = P.map((p) => t.heightAt(p.x, p.z));
    for (let it = 0; it < 6; it++) hs = hs.map((h, i) => i === 0 || i === hs.length - 1 ? h : (hs[i - 1] + 2 * h + hs[i + 1]) / 4);
    carvePath(t, P, 10, hs, 16);
  }
  const BATTERY = ridgePoint(0.78);
  BATTERY.z += 18;
  levelTo(t, BATTERY.x, BATTERY.z, 5, 13, t.heightAt(BATTERY.x, BATTERY.z));
  t.addCliff(215, 260, 225, 110, 16);
  t.addCliff(-215, -40, -225, 150, 14);
  t.markSheer(1.05, (x, z) => z > -385 && z < -245 && x > FORT.x + 28 && x < valleyCenter(z) - 20);
  const g0 = { x: trackX(-60), z: -60 }, tip2 = ridgePoint(0.12), gate = { x: FORT.x - 2, z: FORT.z + 24 };
  let fp = [{ x: -104, z: -193 }, { x: -150, z: -206 }, { x: -200, z: -216 }, { x: -250, z: -238 }, { x: -284, z: -262 }, { x: -291, z: -290 }, { x: -272, z: -308 }, { x: -246, z: -301 }, gate];
  for (let it = 0; it < 2; it++) fp = [fp[0], ...fp.slice(0, -1).flatMap((p, i) => {
    const q = fp[i + 1];
    return [{ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }];
  }), gate];
  const run = [0];
  for (let i = 1; i < fp.length; i++) run.push(run[i - 1] + Math.hypot(fp[i].x - fp[i - 1].x, fp[i].z - fp[i - 1].z));
  const f0 = t.heightAt(fp[0].x, fp[0].z), fortPath = fp.map((p, i) => ({ ...p, h: f0 + (FORT_TOP - f0) * run[i] / run[run.length - 1] }));
  carvePath(t, fortPath, 4, fortPath.map((p) => p.h), 12);
  const paths = [
    routeTrack(t, g0, tip2, 0.3),
    fortPath,
    routeTrack(t, { x: trackX(275), z: 275 }, { x: -270, z: 245 }, 0.26),
    routeTrack(t, { x: -270, z: 245 }, FLANK_COL, 0.28),
    routeTrack(t, FLANK_COL, { x: trackX(-470), z: -470 }, 0.26)
  ];
  PATHS = paths;
  const pathCells = new Set(paths.flatMap((p, i) => layTrack(t, p, i < 2 ? 4 : 2.6, i < 2 ? 7 : 5)));
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = t.minX + i * MAP_RES, z = t.minZ + j * MAP_RES;
      const idx = j * nx + i;
      const sl = t.slopeAt(x, z);
      let g = 0 /* Dirt */;
      const rough2 = ridged(x / 30, z / 30, SEED + 21, 2);
      if (sl > 0.9 || sl > 0.6 && rough2 > 0.62) g = 2 /* Cliff */;
      else if (sl > 0.4 || sl > 0.22 && rough2 > 0.7) g = 1 /* Scree */;
      else if (sl > 0.1 && fbm(x / 40, z / 40, SEED + 33, 3) > 0.18) g = 7 /* Scrub */;
      const td = Math.abs(x - trackX(z));
      const nd = Math.abs(x - nalaX(z));
      const vd = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
      if (bed[idx] && sl < 0.5) g = 6 /* Gravel */;
      if (vd < 125 && sl < 0.12 && g !== 2 /* Cliff */ && g !== 6 /* Gravel */ && fbm(x / 25, z / 25, SEED + 44, 2) > -0.25 && vd > 30) g = 4 /* Field */;
      if (nd < 4.5) g = 6 /* Gravel */;
      if (td < 3.2 || pathCells.has(idx)) g = 3 /* Track */;
      t.ground[idx] = g;
      if (g === 7 /* Scrub */) t.veg[idx] = 0.012;
    }
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const idx = j * nx + i, g = t.ground[idx];
      const p = g === 2 /* Cliff */ ? 0.02 : g === 1 /* Scree */ ? 0.016 : g === 7 /* Scrub */ ? 3e-3 : g === 0 /* Dirt */ ? 12e-4 : 0;
      if (rng.chance(p)) {
        const x = t.minX + i * MAP_RES + rng.range(-2, 2), z = t.minZ + j * MAP_RES + rng.range(-2, 2);
        t.rocks.push({ x, z, s: rng.range(0.6, g === 0 /* Dirt */ ? 1.4 : 3.2), yaw: rng.range(0, 6.28) });
      }
    }
  for (let k = 0; k < 70; k++) {
    const s = rng.range(0, 0.9), p = ridgePoint(s);
    const off = rng.range(-30, 30);
    t.rocks.push({ x: p.x + rng.range(-6, 6), z: p.z + off + rng.range(-4, 4), s: rng.range(1.2, 3.4), yaw: rng.range(0, 6.28) });
  }
  for (let k = 0; k < 18; k++) {
    const a = rng.range(0, 6.28), d = rng.range(35, 110);
    const x = VILLAGE.x + Math.cos(a) * d, z = VILLAGE.z + Math.sin(a) * d;
    if (Math.abs(x - trackX(z)) < 6) continue;
    t.trees.push({ x, z, h: rng.range(6, 10), r: rng.range(2.5, 4), kind: "tree", sp: pickSp(x, z, ["chinar", "walnut", "mulberry", "mulberry"]) });
  }
  for (let k = 0; k < 40; k++) {
    const z = rng.range(-450, 560), x = nalaX(z) + rng.range(-9, 9);
    t.trees.push({ x, z, h: rng.range(4, 8), r: rng.range(2, 3.4), kind: "tree", sp: pickSp(x, z, ["tamarisk", "tamarisk", "willow", "mulberry"]) });
  }
  for (let k = 0; k < 900; k++) {
    const x = rng.range(t.minX, -t.minX), z = rng.range(t.minZ, -t.minZ);
    const g = t.groundAt(x, z);
    if (g === 7 /* Scrub */ || g === 1 /* Scree */ && rng.chance(0.3)) t.trees.push({ x, z, h: rng.range(0.8, 1.6), r: rng.range(0.7, 1.4), kind: "scrub" });
  }
  addHillTrees(t, SEED, 160, ["olive", "olive", "oak"]);
  addRockFields(t, SEED);
  for (const tr of t.trees) if (tr.kind === "tree") {
    for (let oz = -tr.r; oz <= tr.r; oz += MAP_RES) for (let ox = -tr.r; ox <= tr.r; ox += MAP_RES) {
      const i = t.idxAt(tr.x + ox, tr.z + oz);
      t.veg[i] = Math.max(t.veg[i], 0.05);
      t.cover[i] = Math.max(t.cover[i], 0.15);
    }
  }
  const V = VILLAGE;
  const wall = (x, z, w, yaw) => t.addBox({ x, z, w, d: 0.8, h: 2.6, yaw, kind: "wall" });
  wall(V.x, V.z - 22, 44, 0);
  wall(V.x - 13, V.z + 22, 18, 0);
  wall(V.x + 13, V.z + 22, 18, 0);
  wall(V.x - 22, V.z, 44, Math.PI / 2);
  wall(V.x + 22, V.z, 44, Math.PI / 2);
  const houses = [
    [-14, -15, 12, 9],
    [2, -16, 10, 8],
    [15, -14, 9, 10],
    [-15, 3, 9, 12],
    [15, 6, 9, 11],
    [0, 4, 8, 8],
    [-40, -18, 10, 9],
    [38, 30, 11, 8],
    [-32, 34, 9, 9],
    [44, -12, 8, 10]
  ];
  for (const [ox, oz, w, d] of houses) t.addBox({ x: V.x + ox, z: V.z + oz, w, d, h: 3.4 + rng.range(0, 1), yaw: rng.range(-0.05, 0.05), kind: "house" });
  t.addBox({ x: V.x + 19, z: V.z - 19, w: 5, d: 5, h: 10, yaw: 0, kind: "tower" });
  {
    const F = FORT, fw = (x, z, w, yaw, h = 3.2) => t.addBox({ x, z, w, d: 1.2, h, yaw, kind: "wall" });
    fw(F.x - 10, F.z - 17, 16, 0);
    fw(F.x + 12, F.z - 17, 12, 0, 2.4);
    fw(F.x - 13, F.z + 17, 10, 0, 2.6);
    fw(F.x + 11, F.z + 17, 14, 0);
    fw(F.x - 19, F.z, 34, Math.PI / 2);
    fw(F.x + 19, F.z - 7, 20, Math.PI / 2, 2.8);
    t.addBox({ x: F.x + 3, z: F.z - 17, w: 6, d: 2.6, h: 0.9, yaw: 0, kind: "rubble" });
    t.addBox({ x: F.x + 19, z: F.z + 11, w: 2.8, d: 10, h: 0.8, yaw: 0, kind: "rubble" });
    t.addBox({ x: F.x - 16, z: F.z - 14, w: 5.5, d: 5.5, h: 7, yaw: 0, kind: "tower" });
    t.addBox({ x: F.x + 8, z: F.z - 6, w: 9, d: 8, h: 2.6, yaw: 0, kind: "house" });
  }
  const along = (q) => {
    const a = ridgePoint(q - 0.04), b = ridgePoint(q + 0.04), L = Math.hypot(b.x - a.x, b.z - a.z);
    return { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
  };
  const crestAt = (q, u, f) => {
    const p = ridgePoint(q), d = along(q);
    return { x: p.x + d.x * u - d.z * f, z: p.z + d.z * u + d.x * f, yaw: Math.atan2(-d.z, d.x) };
  };
  for (const [q, f] of [[0.05, 46], [0.12, 44], [0.2, 24], [0.27, 22], [0.34, 22], [0.41, 22]]) {
    const p = { x: ridgePoint(q).x, z: ridgePoint(q).z + f, yaw: crestAt(q, 0, 0).yaw };
    t.addBox({ x: p.x, z: p.z, w: 14, d: 1.4, h: 1.2, yaw: p.yaw + rng.range(-0.15, 0.15), kind: "sangar" });
  }
  const battery = BATTERY, by = crestAt(0.78, 0, 0).yaw;
  for (const [u, f, w, y] of [[-10, 6, 9, 0], [10, 6, 9, 0], [-16, 2, 8, 0.9], [16, 2, 8, -0.9]]) t.addBox({ x: battery.x + Math.cos(by) * u + Math.sin(by) * f, z: battery.z - Math.sin(by) * u + Math.cos(by) * f, w, d: 2, h: 1.5, yaw: by + y, kind: "emplacement" });
  const kz = -418, kx = trackX(kz);
  for (const ox of [-34, 30]) t.addBox({ x: kx + ox, z: kz, w: 22, d: 1.4, h: 1.2, yaw: 0, kind: "sangar" });
  placeQalas(t, feat, feat.density >= 2 ? 3 : 1, [
    { x: VILLAGE.x, z: VILLAGE.z, r: 190 },
    { x: GUN_HILL.x, z: GUN_HILL.z, r: 110 },
    { x: 40, z: -230, r: 160 },
    { x: trackX(-470), z: -470, r: 140 },
    { x: FORT.x, z: FORT.z, r: 120 }
  ], (x, z) => z < 190);
  addFieldPatchwork(t, feat);
  t.finalizeCover();
  const lm = (name, x, z) => ({ name, x, z });
  const rp = ridgePoint(0.3), tp = ridgePoint(0.1);
  return {
    terrain: t,
    backdrop: rawHeight,
    landmarks: {
      ridge: lm("Principal Ridge", rp.x, rp.z),
      ridgeTip: lm("Ridge Spur", tp.x, tp.z + 36),
      battery: lm("Afghan Battery", battery.x, battery.z),
      kotal: lm("Head of the Gorge", trackX(-460), -460),
      village: lm("Valley Hamlet", V.x, V.z),
      fort: lm("Old Fort", FORT.x, FORT.z),
      gorge: lm("The Gorge", trackX(-290), -290),
      gunHill: lm("Gun Knoll", GUN_HILL.x, GUN_HILL.z),
      westHeights: lm("West Heights", WEST.x, WEST.z),
      eastSlopes: lm("East Slopes", 280, 10),
      ridgeRear: lm("Behind the Ridge", 190, -415),
      flankCol: lm("The Hidden Col", FLANK_COL.x, FLANK_COL.z),
      britishEntry: lm("Southern Entry", trackX(520), 520),
      snipeWest: lm("West Crags", -375, -250),
      snipeEast: lm("East Crags", 400, -230)
    }
  };
}

// src/map/compound.ts
var at = (x, z) => ({ x: FORT.x + x, z: FORT.z + z });
function buildCompound() {
  const m = buildKhyberMap(), t = m.terrain;
  const box = (x, z, w, d, h, yaw, kind) => t.addBox({ ...at(x, z), w, d, h, yaw, kind });
  box(3.5, 23, 5, 1, 1.15, 0.1, "sangar");
  box(23.5, 9, 1, 5, 1.15, 0, "sangar");
  box(3, -21.5, 6, 1, 1.15, 0, "sangar");
  t.finalizeCover();
  const S3 = 0, N2 = Math.PI, E2 = Math.PI / 2;
  const down = PATHS[1], half = down.filter((_, i) => i % 3 === 0).map((p) => ({ x: p.x, z: p.z }));
  const west = PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -330 && p.z < -60).map((p) => ({ x: p.x, z: p.z }));
  return {
    ...m,
    lamps: [{ ...at(-4, 5), up: 0.5, reach: 16, power: 1.5, fire: true }, { ...at(-7.5, 15.6), up: 2.7, reach: 13, power: 0.9, fire: false }, { ...at(8, -1.6), up: 2.3, reach: 11, power: 0.8, fire: false }],
    mast: at(-12, -4),
    flag: at(16.5, 14),
    yard: at(0, 2),
    at: "in the fort",
    shelter: [at(-11, 11), at(14, 11), at(-11, -12), at(14, -12)],
    reinforce: { x: m.landmarks.kotal.x, z: m.landmarks.kotal.z },
    crates: [{ ...at(-10, 1), yaw: 0.2 }, { ...at(13, 6), yaw: 1.3 }, { ...at(-14, 9), yaw: 0.7 }],
    airmen: [{ ...at(6.6, -1.2), yaw: S3 }, { ...at(8.6, -1.2), yaw: S3 }],
    posts: [
      { name: "The commander", role: "leader", route: [at(1, 6), at(9, 5), at(-7, 9), at(3, 1)], wait: [9, 20] },
      { name: "The radio operator", role: "radio", route: [at(-11, -2.6)], face: E2, sweep: 0.5, wait: [20, 40], sit: true },
      { name: "Tower sentry", role: "sentry", route: [at(-16, -14)], face: S3 - 0.7, sweep: 1.5, wait: [7, 14], perch: 7, keep: true },
      { name: "Gate sentry", role: "sentry", route: [at(1.6, 21.6)], face: S3, sweep: 0.9, wait: [6, 12], keep: true },
      { name: "East sentry", role: "sentry", route: [at(22, 8)], face: E2, sweep: 0.9, wait: [6, 12] },
      { name: "North sentry", role: "sentry", route: [at(4, -20)], face: N2, sweep: 0.9, wait: [6, 12] },
      { name: "Guard of the prisoners", role: "yard", route: [at(4.3, 1.8), at(11, 1.8)], wait: [12, 26], keep: true },
      { name: "Man by the fire", role: "yard", route: [at(-4.4, 6.9)], face: N2, sweep: 0.7, wait: [15, 30], sit: true },
      { name: "Path patrol", role: "patrol", route: half, wait: [3, 8] },
      { name: "Path patrol", role: "patrol", route: half.map((p) => ({ x: p.x + 1.6, z: p.z + 1.4 })), wait: [3, 8] },
      { name: "Picquet on the neck", role: "sentry", route: [{ x: -283, z: -322 }], face: -E2, sweep: 1.3, wait: [6, 12] },
      { name: "Wall walker", role: "patrol", route: [at(-24, 22), at(-24, -22), at(-24, 22), at(12, 24)], wait: [8, 16] },
      { name: "Col patrol", role: "patrol", route: west, wait: [6, 14] },
      { name: "Col patrol", role: "patrol", route: west.map((p) => ({ x: p.x + 2, z: p.z + 1 })), wait: [6, 14] }
    ],
    // (first places, to be made random with the missions: the hamlet, the fort yard, and a herd with its dog in each valley you may come by)
    beasts: [
      { kind: "dog", at: { x: 52, z: 88 }, n: 1, roam: 18 },
      { kind: "dog", at: at(-9, 13), n: 1, roam: 10 },
      { kind: "goats", at: { x: -395, z: 160 }, n: 9, roam: 16 },
      { kind: "dog", at: { x: -385, z: 172 }, n: 1, roam: 22 },
      { kind: "goats", at: { x: 325, z: -106 }, n: 9, roam: 16 },
      { kind: "dog", at: { x: 316, z: -98 }, n: 1, roam: 22 }
    ],
    // (first places, as for the animals; every door is in the south wall)
    folk: [
      { name: "A farmer", route: [{ x: 74, z: 120 }, { x: 40, z: 128 }, { x: 96, z: 84 }], home: { x: 67, z: 84.4 } },
      { name: "An old man", route: [{ x: 41, z: 84 }], home: { x: 37, z: 81.9 } },
      { name: "A boy's father", route: [{ x: 30, z: 40 }, { x: 14, z: 72 }, { x: -4, z: 60 }], home: { x: 12, z: 59.4 } },
      { name: "A farmer", route: [{ x: -150, z: 62 }, { x: -118, z: 20 }, { x: -170, z: 60 }], home: { x: -159.4, z: 4.8 } },
      { name: "A goatherd", route: [{ x: -388, z: 164 }] },
      { name: "A goatherd", route: [{ x: 318, z: -101 }] }
    ],
    // (the valley road, from the head of the gorge to well south of the hamlet)
    trucks: [{ road: Array.from({ length: 116 }, (_, i) => ({ x: trackX(-440 + i * 8), z: -440 + i * 8 })), crew: 3, wait: [60, 200] }],
    drops: [
      { name: "West", at: { x: -132, z: 276 }, rv: { x: -300, z: 250 }, rvName: "the bend of the side valley", text: "You come in on foot from the south-west, by the mouth of the side valley." },
      { name: "East", at: { x: 205, z: -66 }, rv: { x: 400, z: -116 }, rvName: "the head of the eastern valley", text: "You come in on foot from the south-east, by the lower end of the valley south of the long ridge." }
    ]
  };
}

// src/terrain/pathfind.ts
var CELL = 4;
var SHUN = 7;
var CLIMB = 40;
var climbs = (_m) => false;
var Heap = class {
  constructor() {
    this.ids = [];
    this.f = [];
  }
  get size() {
    return this.ids.length;
  }
  push(id, f) {
    const a = this.ids, b = this.f;
    a.push(id);
    b.push(f);
    let i = a.length - 1;
    while (i > 0) {
      const p = i - 1 >> 1;
      if (b[p] <= b[i]) break;
      [a[p], a[i]] = [a[i], a[p]];
      [b[p], b[i]] = [b[i], b[p]];
      i = p;
    }
  }
  pop() {
    const a = this.ids, b = this.f;
    const top = a[0];
    const la = a.pop(), lb = b.pop();
    if (a.length) {
      a[0] = la;
      b[0] = lb;
      let i = 0;
      for (; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && b[l] < b[m]) m = l;
        if (r < a.length && b[r] < b[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        [b[m], b[i]] = [b[i], b[m]];
        i = m;
      }
    }
    return top;
  }
};
var PathFinder = class {
  constructor(t) {
    this.t = t;
    this.cost = /* @__PURE__ */ new Map();
    this.gen = 0;
    /** cells to keep out of if there is a way round (in front of our own guns), for the search now running */
    this.shun = null;
    this.region = /* @__PURE__ */ new Map();
    this.mainReg = /* @__PURE__ */ new Map();
    this.regSize = /* @__PURE__ */ new Map();
    this.gx = Math.floor(t.width / CELL);
    this.gz = Math.floor(t.depth / CELL);
  }
  cx(x) {
    return Math.max(0, Math.min(this.gx - 1, Math.floor((x - this.t.minX) / CELL)));
  }
  cz(z) {
    return Math.max(0, Math.min(this.gz - 1, Math.floor((z - this.t.minZ) / CELL)));
  }
  cell(x, z) {
    return this.cz(z) * this.gx + this.cx(x);
  }
  wx(i) {
    return this.t.minX + (i + 0.5) * CELL;
  }
  wz(j) {
    return this.t.minZ + (j + 0.5) * CELL;
  }
  /** build every cost grid up front so no grid is built mid-battle (that caused 100 ms+ hitches) */
  prebuild() {
    for (const m of ["foot", "hillfoot", "mounted", "guns"]) this.regions(m);
  }
  wallEdges() {
    if (!this.walls) {
      this.walls = new Uint16Array(this.gx * this.gz);
      this.markEdges(0, this.gx - 1, 0, this.gz - 1);
    }
    return this.walls;
  }
  markEdges(i0, i1, j0, j1) {
    const t = this.t, W2 = this.gx;
    for (let j = Math.max(0, j0); j <= Math.min(this.gz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W2 - 1, i1); i++) {
      let e = 0;
      const x = this.wx(i), z = this.wz(j);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if ((di || dj) && t.highWallBetween(x, z, x + di * CELL, z + dj * CELL)) e |= 1 << (dj + 1) * 3 + di + 1;
      this.walls[j * W2 + i] = e;
    }
  }
  /** connected regions of the route grid (8-neighbour): lets an unreachable goal be answered without flooding the map */
  regions(m) {
    let r = this.region.get(m);
    if (r) return r;
    const g = this.grid(m), W2 = this.gx, H = this.gz;
    r = new Int32Array(g.length).fill(-1);
    const stack = [], walls = climbs(m) ? null : this.wallEdges();
    let id = 0;
    for (let c0 = 0; c0 < g.length; c0++) {
      if (r[c0] !== -1 || g[c0] === Infinity) continue;
      r[c0] = id;
      stack.push(c0);
      while (stack.length) {
        const c = stack.pop(), ci = c % W2, cj = c / W2 | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= W2 || nj >= H) continue;
          const nb = nj * W2 + ni;
          if (r[nb] === -1 && g[nb] !== Infinity && !(walls && walls[c] >> (dj + 1) * 3 + di + 1 & 1)) {
            r[nb] = id;
            stack.push(nb);
          }
        }
      }
      id++;
    }
    this.region.set(m, r);
    return r;
  }
  /** whether one can get from a to b at all with this mobility (same connected region) */
  connected(ax, az, bx, bz, m) {
    const r = this.regions(m), ia = this.near(ax, az, m), ib = this.near(bx, bz, m);
    return r[ia] >= 0 && r[ia] === r[ib];
  }
  /** the point nearest (x,z) that can actually be reached from region `reg` */
  nearestInRegion(x, z, m, reg) {
    const r = this.regions(m), W2 = this.gx, i0 = this.cx(x), j0 = this.cz(z);
    for (let rad = 0; rad < 120; rad++) {
      let best = -1, bd = Infinity;
      for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== rad) continue;
        const i = i0 + di, j = j0 + dj;
        if (i < 0 || j < 0 || i >= W2 || j >= this.gz) continue;
        const c = j * W2 + i;
        if (r[c] === reg) {
          const d = di * di + dj * dj;
          if (d < bd) {
            bd = d;
            best = c;
          }
        }
      }
      if (best >= 0) return { x: this.wx(best % W2), z: this.wz(best / W2 | 0) };
    }
    return null;
  }
  cellCost(m, i, j) {
    const x = this.wx(i), z = this.wz(j);
    let blocked = !this.t.passable(x, z, m);
    if (!blocked) {
      for (const [ox, oz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) if (!this.t.passable(x + ox, z + oz, m)) {
        blocked = true;
        break;
      }
    }
    if (blocked) return Infinity;
    const sl = this.t.slopeAt(x, z);
    const sp = this.t.speedFactor(x, z, 0, 0, m, 0.3);
    return (1 + sl * 4) / Math.max(0.15, sp);
  }
  grid(m) {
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
  patch(r) {
    const i0 = this.cx(r.x0) - 1, i1 = this.cx(r.x1) + 1, j0 = this.cz(r.z0) - 1, j1 = this.cz(r.z1) + 1;
    if (this.walls) this.markEdges(i0 - 1, i1 + 1, j0 - 1, j1 + 1);
    for (const [m, g] of this.cost)
      for (let j = Math.max(0, j0); j <= Math.min(this.gz - 1, j1); j++)
        for (let i = Math.max(0, i0); i <= Math.min(this.gx - 1, i1); i++) g[j * this.gx + i] = this.cellCost(m, i, j);
    const ms = [...this.region.keys()];
    this.region.clear();
    this.mainReg.clear();
    this.regSize.clear();
    for (const m of ms) this.regions(m);
  }
  /** clear width (m) of the passage at (x,z) across the direction (dx,dz), measured on the route grid */
  passageWidth(x, z, dx, dz, m, max = 60) {
    const px = -dz, pz = dx, open2 = (lat, along) => {
      const qx = x + px * lat + dx * along, qz = z + pz * lat + dz * along;
      return this.isPassable(qx, qz, m) && !this.t.highWallBetween(qx - dx * 3, qz - dz * 3, qx + dx * 3, qz + dz * 3);
    };
    let w = 0;
    for (const sgn of [-1, 1]) {
      let d = 0;
      while (d < max / 2) {
        if (this.t.highWallBetween(x + px * sgn * d, z + pz * sgn * d, x + px * sgn * (d + 2), z + pz * sgn * (d + 2))) break;
        if (open2(sgn * (d + 2), 0)) {
          d += 2;
          w += 2;
          continue;
        }
        let far = d + 2;
        while (far < d + 26 && !open2(sgn * (far + 2), 0)) far += 2;
        const mid = sgn * (d + far + 2) / 2;
        if (far >= d + 26 || !open2(sgn * (far + 6), 0) || !open2(mid, 26) || !open2(mid, -26)) break;
        d = far;
      }
    }
    return Math.min(max, w) + 2;
  }
  isPassable(x, z, m) {
    return this.grid(m)[this.cz(z) * this.gx + this.cx(x)] !== Infinity;
  }
  /** straight segment check on the coarse grid */
  clearLine(ax, az, bx, bz, m) {
    const g = this.grid(m);
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / Math.max(1, n);
      if (g[this.cz(az + (bz - az) * t) * this.gx + this.cx(ax + (bx - ax) * t)] === Infinity) return false;
    }
    return !this.t.highWallBetween(ax, az, bx, bz, 0.6);
  }
  /**
   * a straight run that is not only passable but no slower going than its own ends: route shortcuts use this,
   * so a march or a charge goes round flooded plots, ditches and field walls by the lanes and gateways
   * instead of straight across them (2026-11-18: cavalry bogged down crossing the farmland on a straight line)
   */
  easyLine(ax, az, bx, bz, m) {
    const g = this.grid(m);
    const at2 = (x, z) => {
      const c = this.cz(z) * this.gx + this.cx(x);
      return this.shun?.[c] ? g[c] * SHUN : g[c];
    };
    const lim = Math.max(at2(ax, az), at2(bx, bz)) * 1.3 + 0.15;
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / Math.max(1, n);
      const c = at2(ax + (bx - ax) * t, az + (bz - az) * t);
      if (c === Infinity || c > lim) return false;
    }
    return !this.t.highWallBetween(ax, az, bx, bz, 1);
  }
  /** the largest connected region for this mobility: the open battlefield, not a cut-off ledge or hilltop */
  mainRegion(m) {
    let id = this.mainReg.get(m);
    if (id === void 0) {
      const r = this.regions(m), n = /* @__PURE__ */ new Map();
      for (let i = 0; i < r.length; i++) if (r[i] >= 0) n.set(r[i], (n.get(r[i]) ?? 0) + 1);
      let best = -1, bn = 0;
      for (const [k, v] of n) if (v > bn) {
        bn = v;
        best = k;
      }
      id = best;
      this.mainReg.set(m, id);
    }
    return id;
  }
  /** nearest point to (x,z) on the main battlefield for this mobility (a spawn for horse or guns), or where he is if that
   *  is itself a wide stretch of open ground (the country behind the Kotal, cut off from the valley only by the felled
   *  trees: the Sardar and his staff were put out in front of their own lines, 2026-12-22) */
  nearestMain(x, z, m) {
    const reg = this.mainRegion(m), r = this.regions(m);
    const own = r[this.cz(z) * this.gx + this.cx(x)];
    if (own === reg) return { x, z };
    let n = this.regSize.get(m);
    if (!n) {
      n = /* @__PURE__ */ new Map();
      for (let i = 0; i < r.length; i++) if (r[i] >= 0) n.set(r[i], (n.get(r[i]) ?? 0) + 1);
      this.regSize.set(m, n);
    }
    if (own >= 0 && n.get(own) > 0.2 * n.get(reg)) return { x, z };
    return this.nearestInRegion(x, z, m, reg) ?? this.nearestPassable(x, z, m);
  }
  /** nearest passable point to (x,z) */
  nearestPassable(x, z, m) {
    if (this.isPassable(x, z, m)) return { x, z };
    for (let r = CELL; r < 200; r += CELL)
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos(a / 16 * Math.PI * 2) * r, pz = z + Math.sin(a / 16 * Math.PI * 2) * r;
        if (this.t.inBounds(px, pz, 4) && this.isPassable(px, pz, m)) return { x: px, z: pz };
      }
    return { x, z };
  }
  find(ax, az, bx, bz, m, shun = null) {
    this.shun = shun;
    try {
      return this.search(ax, az, bx, bz, m);
    } finally {
      this.shun = null;
    }
  }
  /** the cell to reckon a route from at (x, z): his own, unless its middle lies beyond a high wall from him */
  near(x, z, m) {
    const own = this.cell(x, z), W2 = this.gx, i0 = this.cx(x), j0 = this.cz(z);
    if (!this.t.highWallBetween(x, z, this.wx(i0), this.wz(j0))) return own;
    let best = own, bd = Infinity;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(this.gz - 1, j0 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(W2 - 1, i0 + 1); i++) {
      const d = Math.hypot(this.wx(i) - x, this.wz(j) - z);
      if (d < bd && this.grid(m)[j * W2 + i] !== Infinity && !this.t.highWallBetween(x, z, this.wx(i), this.wz(j))) {
        bd = d;
        best = j * W2 + i;
      }
    }
    return best;
  }
  search(ax, az, bx, bz, m) {
    if (!this.isPassable(ax, az, m)) {
      const st2 = this.nearestPassable(ax, az, m);
      if (st2.x !== ax || st2.z !== az) return [st2, ...this.search(st2.x, st2.z, bx, bz, m)];
    }
    const end = this.nearestPassable(bx, bz, m);
    bx = end.x;
    bz = end.z;
    const reg = this.regions(m), rs = reg[this.near(ax, az, m)];
    if (rs >= 0 && reg[this.near(bx, bz, m)] !== rs) {
      const alt = this.nearestInRegion(bx, bz, m, rs);
      if (alt) {
        bx = alt.x;
        bz = alt.z;
      }
    }
    if (this.easyLine(ax, az, bx, bz, m)) return [{ x: bx, z: bz }];
    const g = this.grid(m), W2 = this.gx, shun = this.shun, walls = this.wallEdges(), over = climbs(m) ? CLIMB : Infinity;
    const s = this.near(ax, az, m), e = this.near(bx, bz, m);
    if (!this.gScore || this.gScore.length !== g.length) {
      this.gScore = new Float32Array(g.length);
      this.came = new Int32Array(g.length);
      this.stamp = new Uint32Array(g.length);
      this.closedStamp = new Uint32Array(g.length);
    }
    const gen = ++this.gen;
    const gScore = this.gScore, came = this.came, stamp = this.stamp, closedStamp = this.closedStamp;
    const heap = new Heap();
    gScore[s] = 0;
    came[s] = -1;
    stamp[s] = gen;
    heap.push(s, 0);
    const ex = e % W2, ez = e / W2 | 0;
    let iter = 0, found = false, best = s, bestH = Infinity;
    while (heap.size && iter++ < 25e4) {
      const cur = heap.pop();
      if (cur === e) {
        found = true;
        break;
      }
      if (closedStamp[cur] === gen) continue;
      closedStamp[cur] = gen;
      const ci = cur % W2, cj = cur / W2 | 0;
      const hh = Math.hypot(ci - ex, cj - ez);
      if (hh < bestH) {
        bestH = hh;
        best = cur;
      }
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= W2 || nj >= this.gz) continue;
          const nb = nj * W2 + ni;
          if (closedStamp[nb] === gen || g[nb] === Infinity) continue;
          const step = (di && dj ? 1.414 : 1) * (g[cur] + g[nb]) * 0.5 * (shun?.[nb] ? SHUN : 1) + (walls[cur] >> (dj + 1) * 3 + di + 1 & 1 ? over : 0);
          if (step === Infinity) continue;
          const ng = gScore[cur] + step;
          if (stamp[nb] !== gen || ng < gScore[nb]) {
            stamp[nb] = gen;
            gScore[nb] = ng;
            came[nb] = cur;
            heap.push(nb, ng + Math.hypot(ni - ex, nj - ez) * 1.25);
          }
        }
    }
    const last2 = found ? e : best;
    if (last2 === s) return [{ x: ax, z: az }];
    if (!found) {
      bx = this.wx(last2 % W2);
      bz = this.wz(last2 / W2 | 0);
    }
    const cells = [];
    for (let c = last2; c !== -1 && c !== s; c = stamp[c] === gen ? came[c] : -1) cells.push(c);
    cells.reverse();
    const pts = cells.map((c) => ({ x: this.wx(c % W2), z: this.wz(c / W2 | 0) }));
    if (walls[last2] && this.t.highWallBetween(pts[pts.length - 2]?.x ?? ax, pts[pts.length - 2]?.z ?? az, bx, bz)) pts.push({ x: bx, z: bz });
    else pts[pts.length - 1] = { x: bx, z: bz };
    if (walls[s] && this.t.highWallBetween(ax, az, pts[0].x, pts[0].z)) pts.unshift({ x: this.wx(s % W2), z: this.wz(s / W2 | 0) });
    const out = [];
    let px = ax, pz = az, k = 0;
    while (k < pts.length) {
      let far = k;
      for (let j = Math.min(pts.length - 1, k + 60); j > k; j--) if (this.easyLine(px, pz, pts[j].x, pts[j].z, m)) {
        far = j;
        break;
      }
      out.push(pts[far]);
      px = pts[far].x;
      pz = pts[far].z;
      k = far + 1;
    }
    return out;
  }
};

// src/sim/space.ts
var BUCKET = 16;
var Space = class {
  constructor(t) {
    this.t = t;
    this.rocks = /* @__PURE__ */ new Map();
    this.bases = /* @__PURE__ */ new Map();
    for (const r of t.rocks) if (r.s > 0.7) {
      const k = Math.floor(r.z / BUCKET) * 4096 + Math.floor(r.x / BUCKET);
      let l = this.rocks.get(k);
      if (!l) this.rocks.set(k, l = []);
      l.push(r);
    }
  }
  /** height of the drawn ground: each 4 m cell is two triangles, split as the renderer splits it */
  y(x, z) {
    const t = this.t, fx = clamp((x - t.minX) / t.res, 0, t.nx - 1.001), fz = clamp((z - t.minZ) / t.res, 0, t.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * t.nx + i, h = t.heights;
    const a = h[k], b = h[k + 1], c = h[k + t.nx], d = h[k + t.nx + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  /** where a man's feet are: the ground, or the top of a rubble heap he is crossing */
  walkY(x, z) {
    let up = 0;
    this.t.boxesNear(x, z, 1, (b) => {
      if (b.kind !== "rubble") return;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = Math.abs((x - b.x) * c - (z - b.z) * s) / (b.w / 2), lz = Math.abs((x - b.x) * s + (z - b.z) * c) / (b.d / 2);
      up = Math.max(up, b.h * 0.7 * clamp((1 - Math.max(lx, lz)) * 2.5, 0, 1));
    });
    return this.y(x, z) + up;
  }
  /** a structure stands on the lowest ground under it (as drawn) */
  base(b) {
    let y = this.bases.get(b);
    if (y === void 0) {
      y = Infinity;
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.min(y, this.t.heightAt(b.x + ox * b.w / 2 * Math.cos(b.yaw), b.z + oz * b.d / 2));
      this.bases.set(b, y);
    }
    return y;
  }
  rocksNear(x, z, r, fn) {
    for (let j = Math.floor((z - r) / BUCKET); j <= Math.floor((z + r) / BUCKET); j++) for (let i = Math.floor((x - r) / BUCKET); i <= Math.floor((x + r) / BUCKET); i++) for (const q of this.rocks.get(j * 4096 + i) ?? []) fn(q);
  }
  /** the first thing a straight line from a to b strikes */
  ray(ax, ay, az, bx, by, bz, bullet = false) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    if (L < 1e-6) return null;
    let best = 2, kind = "ground", box;
    let s = 0, prev = 0;
    while (s < L) {
      const k = s / L, gap = ay + dy * k - this.y(ax + dx * k, az + dz * k);
      if (gap < 0) {
        let lo = prev / L, hi = k;
        for (let i = 0; i < 9; i++) {
          const m = (lo + hi) / 2;
          if (ay + dy * m < this.y(ax + dx * m, az + dz * m)) hi = m;
          else lo = m;
        }
        best = hi;
        break;
      }
      prev = s;
      s += clamp(gap * 0.45, 0.4, 14);
      if (s >= L && prev < L - 1e-3) s = Math.min(s, L);
      if (s === L) {
        if (by < this.y(bx, bz)) best = 1;
        break;
      }
    }
    const n = Math.max(1, Math.ceil(L / 14)), half = L / n / 2 + 1;
    for (let q = 0; q < n; q++) {
      const m = (q + 0.5) / n;
      if (m - 1 / n > best) break;
      const mx = ax + dx * m, mz = az + dz * m;
      this.t.boxesNear(mx, mz, half, (b) => {
        if (b.kind === "abatis" || bullet && b.kind === "tent") return;
        const c = Math.cos(b.yaw), sn = Math.sin(b.yaw), y0 = this.base(b), H = b.h * (b.kind === "rubble" ? 0.7 : b.kind === "sangar" ? 0.85 : 1);
        const lx = (ax - b.x) * c - (az - b.z) * sn, lz = (ax - b.x) * sn + (az - b.z) * c, ux = dx * c - dz * sn, uz = dx * sn + dz * c;
        let t0 = 0, t1 = 1;
        for (const [p, u, lo, hi] of [[lx, ux, -b.w / 2, b.w / 2], [lz, uz, -b.d / 2, b.d / 2], [ay, dy, y0 - 1, y0 + H]]) {
          if (Math.abs(u) < 1e-9) {
            if (p < lo || p > hi) return;
            continue;
          }
          let e = (lo - p) / u, f = (hi - p) / u;
          if (e > f) {
            const w = e;
            e = f;
            f = w;
          }
          t0 = Math.max(t0, e);
          t1 = Math.min(t1, f);
          if (t0 > t1) return;
        }
        if (t0 < best) {
          best = t0;
          kind = "box";
          box = b;
        }
      });
      this.rocksNear(mx, mz, half + 2, (r) => {
        const R = 0.52 * r.s, V = 0.36 * r.s, cy = this.y(r.x, r.z) + 0.09 * r.s;
        const ox = (ax - r.x) / R, oy = (ay - cy) / V, oz = (az - r.z) / R, ex = dx / R, ey = dy / V, ez = dz / R;
        const A = ex * ex + ey * ey + ez * ez, B = ox * ex + oy * ey + oz * ez, C = ox * ox + oy * oy + oz * oz - 1, D3 = B * B - A * C;
        if (D3 < 0 || C < 0) return;
        const t = (-B - Math.sqrt(D3)) / A;
        if (t >= 0 && t <= 1 && t < best) {
          best = t;
          kind = "rock";
          box = void 0;
        }
      });
    }
    return best <= 1 ? { t: best, x: ax + dx * best, y: ay + dy * best, z: az + dz * best, kind, box } : null;
  }
  /** how clearly b is seen from a: 0 hidden … 1 clear; bushes, trees and crops thin it out */
  sight(ax, ay, az, bx, by, bz) {
    const h = this.ray(ax, ay, az, bx, by, bz);
    if (h && h.t < 0.995) return 0;
    const t = this.t, dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dz), n = Math.ceil(L / 3);
    let v = 1;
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
  push(p, r) {
    let hit = null;
    for (let it = 0; it < 2; it++) {
      this.t.boxesNear(p.x, p.z, 1.5, (b) => {
        if (b.kind === "rubble" || b.kind === "abatis" || b.h < 0.6) return;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        let lx = (p.x - b.x) * c - (p.z - b.z) * s, lz = (p.x - b.x) * s + (p.z - b.z) * c;
        const hw = b.w / 2, hd = b.d / 2, qx = clamp(lx, -hw, hw), qz = clamp(lz, -hd, hd), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d >= r) return;
        hit = b;
        if (d > 1e-5) {
          lx = qx + ex / d * r;
          lz = qz + ez / d * r;
        } else if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx || 1) * (hw + r);
        else lz = Math.sign(lz || 1) * (hd + r);
        p.x = b.x + lx * c + lz * s;
        p.z = b.z - lx * s + lz * c;
      });
    }
    this.rocksNear(p.x, p.z, 2, (q) => {
      if (q.s < 1.25) return;
      const R = 0.46 * q.s + r, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
      if (d < R) {
        const k = d > 1e-4 ? R / d : 0;
        p.x = q.x + (k ? dx * k : R);
        p.z = q.z + dz * k;
      }
    });
    return hit;
  }
};

// src/sim/wind.ts
var CELL2 = 32;
var Wind = class {
  /** speed m/s in the open, and the way it blows TOWARDS (yaw) */
  constructor(t, speed, dir2) {
    this.t = t;
    this.speed = speed;
    this.dir = dir2;
    this.gx = Math.ceil(t.width / CELL2) + 1;
    this.gz = Math.ceil(t.depth / CELL2) + 1;
    this.ex = new Float32Array(this.gx * this.gz);
    for (let j = 0; j < this.gz; j++) for (let i = 0; i < this.gx; i++) {
      const x = t.minX + i * CELL2, z = t.minZ + j * CELL2;
      let m = 0;
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, r = k % 2 ? 90 : 170;
        m += t.heightAt(x + Math.sin(a) * r, z + Math.cos(a) * r) / 12;
      }
      this.ex[j * this.gx + i] = clamp(0.8 + (t.heightAt(x, z) - m) / 70, 0.4, 1.5);
    }
  }
  open(x, z) {
    const u = clamp((x - this.t.minX) / CELL2, 0, this.gx - 1.001), v = clamp((z - this.t.minZ) / CELL2, 0, this.gz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.gx + i, e = this.ex;
    return (e[k] * (1 - a) + e[k + 1] * a) * (1 - b) + (e[k + this.gx] * (1 - a) + e[k + this.gx + 1] * a) * b;
  }
  at(x, z, up, time) {
    const along = x * Math.sin(this.dir) + z * Math.cos(this.dir), p = time * 0.32 - along * 0.012;
    const gust = 1 + 0.2 * Math.sin(p) + 0.12 * Math.sin(p * 2.3 + 1.7) + 0.06 * Math.sin(p * 5.1);
    const a = this.dir + 0.16 * Math.sin(time * 0.071 + x * 4e-3) + 0.07 * Math.sin(time * 0.23 + 2), s = this.speed * gust * this.open(x, z) * clamp(0.78 + up * 0.03, 0.7, 1.25);
    return { x: Math.sin(a) * s, z: Math.cos(a) * s };
  }
};

// src/sim/ballistics.ts
var WEAPONS = {
  rifle: { id: "rifle", name: ".338 bolt-action, suppressed", mv: 890, bc: 0.31, mag: 5, mags: 6, cycle: 1.5, reload: 3.8, auto: false, spread: 8e-5, damage: 165, heard: 330, placed: 120, kick: 0.016, optic: [5, 25] },
  carbine: { id: "carbine", name: "5.56 mm carbine, suppressed", mv: 870, bc: 0.155, mag: 30, mags: 5, cycle: 0.085, reload: 2.5, auto: true, spread: 5e-4, damage: 45, heard: 260, placed: 100, kick: 6e-3, optic: [1.5, 4] },
  ak: { id: "ak", name: "7.62 mm assault rifle", mv: 715, bc: 0.15, mag: 30, mags: 8, cycle: 0.1, reload: 3.2, auto: true, spread: 16e-4, damage: 32, heard: 1500, placed: 700, kick: 0.012, optic: [1, 1] }
};
var RHO = 1.09;
var SOUND = 335;
var G = 9.81;
var CD = [[0, 0.12], [0.7, 0.12], [0.85, 0.13], [0.9, 0.146], [0.95, 0.205], [1, 0.38], [1.05, 0.404], [1.1, 0.401], [1.2, 0.388], [1.3, 0.373], [1.4, 0.358], [1.5, 0.344], [1.6, 0.332], [1.8, 0.311], [2, 0.298], [2.2, 0.286], [2.5, 0.27], [3, 0.242], [4, 0.2]];
function drag(m) {
  for (let i = 1; i < CD.length; i++) if (m < CD[i][0]) {
    const a = CD[i - 1], b = CD[i];
    return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]);
  }
  return 0.2;
}
var supersonic = (s) => Math.hypot(s.vx, s.vy, s.vz) > SOUND;
function fly(s, bc, dt, wx, wz) {
  const k = Math.PI / 8 * RHO / (bc * 703.07);
  const acc2 = (vx, vy, vz) => {
    const rx = vx - wx, rz = vz - wz, v = Math.hypot(rx, vy, rz), a2 = k * v * drag(v / SOUND);
    return [-a2 * rx, -a2 * vy - G, -a2 * rz];
  };
  const a = acc2(s.vx, s.vy, s.vz), h = dt / 2, b = acc2(s.vx + a[0] * h, s.vy + a[1] * h, s.vz + a[2] * h);
  s.x += (s.vx + a[0] * h) * dt;
  s.y += (s.vy + a[1] * h) * dt;
  s.z += (s.vz + a[2] * h) * dt;
  s.vx += b[0] * dt;
  s.vy += b[1] * dt;
  s.vz += b[2] * dt;
}
var aimDir = (yaw, pitch2) => [Math.sin(yaw) * Math.cos(pitch2), Math.sin(pitch2), Math.cos(yaw) * Math.cos(pitch2)];
var SIGHT = 0.05;
function solve(w, eye2, to, wind) {
  const dx = to.x - eye2.x, dz = to.z - eye2.z, R = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), pitch2 = Math.atan2(to.y - eye2.y, R), D3 = Math.hypot(R, to.y - eye2.y);
  let up = 0, right = 0, time = 0, speed = w.mv;
  for (let it = 0; it < 5; it++) {
    const d = aimDir(yaw - right, pitch2 + up), s = { x: eye2.x, y: eye2.y - SIGHT, z: eye2.z, vx: d[0] * w.mv, vy: d[1] * w.mv, vz: d[2] * w.mv };
    let along = 0, prev = s, pa = 0;
    time = 0;
    while (along < R && time < 6) {
      prev = { ...s };
      pa = along;
      const q = wind ? wind(s.x, s.y, s.z) : { x: 0, z: 0 };
      fly(s, w.bc, 4e-3, q.x, q.z);
      time += 4e-3;
      along = ((s.x - eye2.x) * dx + (s.z - eye2.z) * dz) / R;
    }
    const f = (R - pa) / Math.max(1e-6, along - pa), y = prev.y + (s.y - prev.y) * f, x = prev.x + (s.x - prev.x) * f, z = prev.z + (s.z - prev.z) * f;
    const off = (-(x - eye2.x) * dz + (z - eye2.z) * dx) / R;
    up -= (y - to.y) * Math.cos(pitch2) / D3;
    right -= off / D3;
    speed = Math.hypot(s.vx, s.vy, s.vz);
  }
  return { up, right, time, speed };
}
var zeros = /* @__PURE__ */ new Map();
function zero(w) {
  let z = zeros.get(w.id);
  if (z === void 0) zeros.set(w.id, z = solve(w, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 100 }, null).up);
  return z;
}
function dope(w) {
  const out = [];
  for (let r = 200; r <= 1200; r += 100) {
    const s = solve(w, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: r }, () => ({ x: 1, z: 0 }));
    out.push({ range: r, up: (s.up - zero(w)) * 1e3, wind: Math.abs(s.right) * 1e3, time: s.time });
  }
  return out;
}

// src/sim/man.ts
var STANCES = ["Standing", "Crouched", "Lying"];
var Brain = class {
  constructor() {
    this.mood = "routine";
    this.leg = 0;
    this.waitT = 0;
    /** how sure he is that he sees somebody, 0–1 */
    this.sure = 0;
    /** where he believes the enemy is, and when he last knew it */
    this.last = null;
    this.lastT = -99;
    this.moodT = 0;
    this.look = 0;
    this.lookT = 0;
    this.thinkT = 0;
    this.burst = 0;
    this.burstT = 0;
    this.shoutT = -1;
    this.react = 0;
    this.sees = null;
    this.found = /* @__PURE__ */ new Set();
    this.goal = null;
    this.fromHome = false;
    this.nerve = 0;
    /** how long he has had his man in his sights (s), which steadies him; his turn to fire, and when he may next take one */
    this.track = 0;
    this.fireT = -1;
    this.restT = -1;
    this.cover = null;
    this.coverT = 0;
    /** the man he hunts with, which piece of ground is theirs, how far out they have worked, and the way round to the enemy's side */
    this.pal = null;
    this.sector = -1;
    this.step = 0;
    this.goalT = 0;
    this.flank = null;
    this.flankOf = null;
    this.calledT = -99;
    /** he has been in a fight, and keeps no fixed habits after it */
    this.wary = false;
  }
};
var ID = 1;
var Man = class {
  constructor(role, name, x, z, w, post2 = null) {
    this.role = role;
    this.name = name;
    this.x = x;
    this.z = z;
    this.post = post2;
    this.id = ID++;
    this.y = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.stance = 0;
    /** eased stance, for the eye and the body */
    this.low = 0;
    this.vx = 0;
    this.vz = 0;
    this.speed = 0;
    this.phase = 0;
    this.hp = 100;
    this.bleed = 0;
    this.alive = true;
    this.deadT = 0;
    this.fallYaw = 0;
    this.cycleT = 0;
    this.reloadT = 0;
    this.aim = false;
    this.aimK = 0;
    this.kick = 0;
    this.wind = 100;
    /** breath left when holding it (s) */
    this.breath = 6;
    this.sit = false;
    this.perch = 0;
    this.hitT = -9;
    this.shotT = -99;
    this.suppressed = 0;
    this.path = [];
    this.pathT = 0;
    this.stuckT = 0;
    this.vault = null;
    this.brain = null;
    /** a man who lives here */
    this.civ = null;
    /** the truck he is riding in */
    this.ride = null;
    this.order = { kind: "follow", x: 0, z: 0, run: false };
    this.free = false;
    this.bandageT = 0;
    this.bandages = 2;
    this.steps = 0;
    /** the way he last walked; on his way to his place behind the man he follows */
    this.way = 0;
    this.closing = false;
    /** cover: the place he has chosen, his search for one, when he last knew he was in danger, how high he puts his head up and until when */
    this.cover = null;
    this.hunt = null;
    this.dangerT = -99;
    this.settle = false;
    this.peekS = 1;
    this.peekT = -99;
    this.popT = 0;
    /** elevation and windage set on the sight, rad; which way it is zoomed */
    this.dialUp = 0;
    this.dialRight = 0;
    this.zoom = 0;
    this.weapon = WEAPONS[w];
    this.mag = this.weapon.mag;
    this.spare = this.weapon.mags;
  }
  get squad() {
    return this.role !== "guard" && this.role !== "airman" && this.role !== "civilian";
  }
  /** what he is called on the radio */
  get title() {
    return this.role[0].toUpperCase() + this.role.slice(1);
  }
  get eyeUp() {
    const k = this.low;
    return this.sit ? 0.86 : (k < 1 ? lerp(1.64, 1.08, k) : lerp(1.08, 0.42, k - 1)) + this.perch;
  }
  eye() {
    const f = this.low > 1 ? 0.25 * (this.low - 1) : 0;
    return { x: this.x + Math.sin(this.yaw) * f, y: this.y + this.eyeUp, z: this.z + Math.cos(this.yaw) * f };
  }
  /** the middle of what can be hit */
  chest() {
    return { x: this.x, y: this.y + this.perch + (this.sit ? 0.45 : this.low < 1 ? lerp(1.25, 0.75, this.low) : lerp(0.75, 0.16, this.low - 1)), z: this.z };
  }
  parts() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), b = this.y + this.perch, p = (f, y) => ({ x: this.x + s * f, y: b + y, z: this.z + c * f });
    const K = this.sit ? [[[0.05, 0.86], [0, 0.6], [0, 0.18], [0.1, 0.12], [0.8, 0.1]]] : [
      [[0.03, 1.64], [0, 1.4], [0, 0.98], [0, 0.85], [0, 0.1]],
      [[0.18, 1.1], [0.08, 0.9], [-0.08, 0.5], [0.05, 0.42], [-0.05, 0.12]],
      [[0.3, 0.3], [0.1, 0.17], [-0.35, 0.14], [-0.45, 0.12], [-1.2, 0.09]]
    ];
    const i = this.sit ? 0 : Math.min(1, Math.floor(this.low)), k = this.sit ? 0 : this.low - i, q = K[0].map((_, j) => {
      const u = K[i][j], v = K[Math.min(K.length - 1, i + 1)][j];
      return p(lerp(u[0], v[0], k), lerp(u[1], v[1], k));
    });
    return [{ a: q[0], b: q[0], r: 0.13, part: "head" }, { a: q[1], b: q[2], r: 0.21, part: "body" }, { a: q[3], b: q[4], r: 0.17, part: "legs" }];
  }
  /** how large and how still he looks: what decides the distance at which he is noticed */
  get show() {
    return (this.low < 1 ? lerp(1, 0.62, this.low) : lerp(0.62, 0.3, this.low - 1)) * (1 + clamp(this.speed / 2.2, 0, 1.1));
  }
};
function approach(p, q, a, b) {
  const ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z, vx = b.x - a.x, vy = b.y - a.y, vz = b.z - a.z, wx = p.x - a.x, wy = p.y - a.y, wz = p.z - a.z;
  const A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D3 = ux * wx + uy * wy + uz * wz, E2 = vx * wx + vy * wy + vz * wz, den = A * C - B * B;
  let t = den > 1e-9 ? clamp((B * E2 - C * D3) / den, 0, 1) : 0;
  let s = C > 1e-9 ? clamp((B * t + E2) / C, 0, 1) : 0;
  t = A > 1e-12 ? clamp((B * s - D3) / A, 0, 1) : 0;
  return { d: Math.hypot(wx + ux * t - vx * s, wy + uy * t - vy * s, wz + uz * t - vz * s), t };
}

// src/sim/guards.ts
var SIGHT2 = { night: 75, dawn: 190, day: 420 };
var HURRY = 7;
var mood = (g, m, w) => {
  const b = g.brain;
  if (b.mood !== m) {
    b.mood = m;
    b.moodT = w.time;
    b.goal = null;
    g.path = [];
  }
};
var about = (w, p, e) => ({ x: p.x + w.rng.gauss() * e, z: p.z + w.rng.gauss() * e });
function hear(w, x, z, far, near2, weight, from) {
  for (const g of w.guards) {
    if (!g.alive) continue;
    const b = g.brain, d = Math.hypot(g.x - x, g.z - z);
    if (d > far) continue;
    if (g.ride && (d > 250 || g.ride.speed > 2 && (weight > 1 || d > far * 0.4))) continue;
    if (weight > 1 && !from) {
      if (b.mood === "routine" && w.rng.next() < 0.35 * (1 - d / far) * weight / 2) {
        b.last = about(w, { x, z }, d * 0.15);
        b.lastT = w.time;
        mood(g, "suspicious", w);
      }
      continue;
    }
    if (far > 100) b.nerve += near2 > d ? 1 : 0.35;
    const src = from ?? { x, z }, D3 = Math.hypot(src.x - g.x, src.z - g.z);
    if (b.mood === "alert") continue;
    if (far > 2 || from) {
      b.last = about(w, { x: g.x + (src.x - g.x) * Math.min(1, 160 / Math.max(1, D3)), z: g.z + (src.z - g.z) * Math.min(1, 160 / Math.max(1, D3)) }, d < near2 ? 15 : 45);
      b.lastT = w.time;
    }
    if (b.nerve >= 1.9) raise(w, g, null, 60);
    else if (b.mood === "routine") {
      mood(g, "suspicious", w);
      if (w.rng.next() < 0.4) w.emit({ type: "shout", x: g.x, y: g.y + 1.6, z: g.z, k: 0.4 });
    }
  }
}
function drawn(w, x, z, far, chance, most) {
  const near2 = w.guards.filter((g) => g.alive && !g.ride && g.brain.mood === "routine").map((g) => ({ g, d: Math.hypot(g.x - x, g.z - z) })).filter((o) => o.d < far).sort((a, b) => a.d - b.d);
  for (const { g, d } of near2) {
    if (most <= 0) return;
    if (w.rng.next() > chance * (1 - 0.5 * d / far)) continue;
    const b = g.brain;
    b.last = about(w, { x, z }, 4 + d * 0.08);
    b.lastT = w.time;
    mood(g, "suspicious", w);
    if (!g.post.keep) most--;
  }
}
function tip(w, p) {
  for (const g of w.guards) g.brain.wary = true;
  const free = w.guards.filter((g) => g.alive && !g.ride && g.brain.mood === "routine" && !g.post.keep && g.post.role !== "leader" && g.post.role !== "radio").sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  for (const g of free.slice(0, 4)) seek(w, g, p);
  for (const t of w.trucks) t.send(about(w, p, 30));
}
function seek(w, g, p) {
  const b = g.brain;
  g.sit = false;
  b.wary = true;
  b.last = about(w, p, 30);
  b.lastT = w.time;
  b.step = 0;
  mood(g, "search", w);
}
var glance = (w, g, dt) => look(w, g, dt);
function raise(w, g, who, err) {
  const b = g.brain;
  if (who) {
    b.last = about(w, who, err);
    b.lastT = w.time;
  }
  if (b.mood === "alert") return;
  mood(g, "alert", w);
  g.sit = false;
  b.wary = true;
  b.react = 0.5 + w.rng.next() * 0.9;
  b.shoutT = w.time + 0.7 + w.rng.next() * 0.9;
}
function shout(w, g) {
  g.brain.calledT = w.time;
  w.emit({ type: "shout", x: g.x, y: g.y + 1.6, z: g.z, k: 1 });
  const b = g.brain, f = w.map.yard;
  let near2 = Math.hypot(g.x - f.x, g.z - f.z) < 130;
  for (const o of w.guards) if (o !== g && o.alive && Math.hypot(o.x - g.x, o.z - g.z) < 130) {
    const c = o.brain;
    if (b.last && !c.sees && w.time - c.lastT > 5) {
      c.last = about(w, b.last, 15 + 0.2 * Math.hypot(b.last.x - g.x, b.last.z - g.z));
      c.lastT = w.time - 2;
    }
    if (c.mood !== "alert") {
      mood(o, "alert", w);
      o.sit = false;
      c.wary = true;
      c.react = 0.8 + w.rng.next() * 1.5;
    }
  }
  if (near2) w.alarm();
}
function look(w, g, dt) {
  const b = g.brain, e = g.eye(), base2 = SIGHT2[w.setup.light] * (b.mood === "alert" ? 1.7 : b.mood === "routine" ? b.wary ? 1.15 : 1 : 1.3) * (g.perch ? 1.25 : 1);
  let best = 0;
  b.sees = null;
  for (const m of w.squad) {
    if (!m.alive) continue;
    const dx = m.x - g.x, dz = m.z - g.z, d = Math.hypot(dx, dz), off = Math.abs(angleDiff(g.yaw, Math.atan2(dx, dz)));
    let far = base2 * m.show;
    for (const l of w.map.lamps) if (Math.hypot(l.x - m.x, l.z - m.z) < l.reach) far = Math.max(far, 260 * m.show);
    for (const t of w.trucks) if (t.shines(m)) far = Math.max(far, 110 * m.show);
    if (w.time - m.shotT < 0.4 && w.setup.light !== "day") far = Math.max(far, 170);
    const cover = w.map.terrain.cover[w.map.terrain.idxAt(m.x, m.z)];
    if (m.low > 1.4) far *= 1 - cover * 0.6;
    if (d > far || off > 1 && d > 5) continue;
    const c = m.chest(), v = Math.max(w.space.sight(e.x, e.y, e.z, c.x, c.y, c.z), 0.8 * w.space.sight(e.x, e.y, e.z, c.x, m.y + m.eyeUp, c.z));
    if (v < 0.15) continue;
    const k = v * (1 - d / far) * (off > 0.6 ? 0.45 : 1);
    if (k > best) {
      best = k;
      b.sees = m;
    }
  }
  b.sure = clamp(b.sure + (best > 0 ? dt * (0.35 + best * 3.2) * (b.mood === "alert" ? 3 : 1) : -dt * 0.12), 0, 1);
  if (b.sees && b.sure >= 1) {
    b.last = { x: b.sees.x, z: b.sees.z };
    b.lastT = w.time;
    if (b.mood === "alert" && b.shoutT < 0 && w.time - b.calledT > 12) b.shoutT = w.time + 0.5;
    raise(w, g, b.sees, 1);
  } else {
    if (b.sees && b.sure > 0.45 && b.mood === "routine") {
      b.last = about(w, b.sees, 6);
      b.lastT = w.time;
      mood(g, "suspicious", w);
    }
    if (b.sure < 1) b.sees = null;
  }
  for (const o of w.guards) if (!o.alive && o.deadT > 1 && !b.found.has(o)) {
    const d = Math.hypot(o.x - g.x, o.z - g.z), lit = w.map.lamps.some((l) => Math.hypot(l.x - o.x, l.z - o.z) < l.reach), far = w.setup.light === "night" ? lit ? 60 : 16 : 90;
    if (d < far && (d < 4 || Math.abs(angleDiff(g.yaw, Math.atan2(o.x - g.x, o.z - g.z))) < 0.95) && w.space.sight(e.x, e.y, e.z, o.x, o.y + 0.3, o.z) > 0.2) {
      b.found.add(o);
      if (b.mood !== "alert") {
        b.last ?? (b.last = about(w, o, 50));
        raise(w, g, null, 0);
      }
    }
  }
}
var turn = (g, yaw, dt, k = 4) => {
  g.yaw += angleDiff(g.yaw, yaw) * Math.min(1, dt * k);
};
function think(w, g, dt) {
  const b = g.brain, post2 = g.post;
  b.thinkT -= dt;
  b.nerve = Math.max(0, b.nerve - dt * 0.02);
  if (b.thinkT <= 0) {
    b.thinkT = 0.1;
    look(w, g, 0.1);
  }
  if (b.shoutT > 0 && w.time > b.shoutT) {
    b.shoutT = -1;
    shout(w, g);
  }
  if (b.mood === "routine") {
    g.aim = false;
    g.stance = 0;
    const p2 = post2.route[b.leg % post2.route.length], there = g.perch ? true : w.go(g, p2.x, p2.z, 1.25, dt, 0.8);
    if (!there) {
      g.sit = false;
      return;
    }
    g.sit = !!post2.sit && w.alarmT < 0 && !b.wary;
    b.waitT -= dt;
    b.lookT -= dt;
    w.move(g, 0, 0, dt);
    if (b.lookT <= 0) {
      b.lookT = 2.5 + w.rng.next() * 5;
      b.look = post2.face !== void 0 ? post2.face + (w.rng.next() * 2 - 1) * (post2.sweep ?? 1) * (b.wary ? 1.4 : 1) : g.yaw + (w.rng.next() * 2 - 1) * 1.6;
    }
    turn(g, b.look, dt, 1.6);
    if (b.waitT <= 0) {
      b.waitT = w.rng.range(post2.wait[0], post2.wait[1]) * (b.wary ? 0.6 : 1);
      b.leg += b.wary && post2.route.length > 2 ? 1 + (Math.imul(b.leg + w.setup.seed, 2654435761) >>> 8) % (post2.route.length - 1) : 1;
    }
    return;
  }
  if (b.mood === "suspicious") {
    const since2 = w.time - b.moodT;
    g.sit = false;
    g.aim = since2 < 6;
    const p2 = b.last;
    if (since2 < 5 || g.perch || !p2) {
      w.move(g, 0, 0, dt);
      if (p2) turn(g, Math.atan2(p2.x - g.x, p2.z - g.z), dt, 3);
    } else if (since2 < 45 && !post2.keep && post2.role !== "radio" && post2.role !== "leader") {
      if (!b.goal) {
        const d = Math.hypot(p2.x - g.x, p2.z - g.z), k = Math.min(1, 45 / Math.max(1, d));
        b.goal = { x: g.x + (p2.x - g.x) * k, z: g.z + (p2.z - g.z) * k };
      }
      if (w.go(g, b.goal.x, b.goal.z, 1.5, dt, 1.5)) {
        b.lookT -= dt;
        if (b.lookT <= 0) {
          b.lookT = 1.8;
          b.look = g.yaw + (w.rng.next() * 2 - 1) * 1.8;
        }
        turn(g, b.look, dt, 2);
      }
    } else w.move(g, 0, 0, dt);
    if (since2 > 60 || post2.role !== "patrol" && since2 > 40) {
      b.sure = 0;
      mood(g, "routine", w);
    }
    return;
  }
  if (b.mood === "search") {
    g.aim = true;
    g.stance = 0;
    hunt(w, g, dt);
    if (w.time - b.moodT > 240 || b.step > 6) {
      b.sure = 0;
      b.nerve = 0;
      b.step = 0;
      b.pal = null;
      b.sector = -1;
      mood(g, "routine", w);
    }
    return;
  }
  g.sit = false;
  const see = b.sees, since = w.time - b.lastT, p = b.last;
  b.react -= dt;
  if (b.react > 0) {
    w.move(g, 0, 0, dt);
    g.stance = 1;
    if (p) turn(g, Math.atan2(p.x - g.x, p.z - g.z), dt, 5);
    return;
  }
  if ((post2.role === "leader" || post2.role === "radio") && !see) {
    const far = (q) => p ? Math.hypot(q.x - p.x, q.z - p.z) : 0, h = post2.role === "radio" ? post2.route[0] : w.map.shelter.reduce((a, q) => far(q) > far(a) ? q : a);
    g.aim = false;
    g.stance = w.go(g, h.x, h.z, 3.6, dt, 1.2) ? 1 : 0;
    if (w.time - b.moodT > 150) {
      b.sure = 0;
      b.nerve = 0;
      mood(g, "routine", w);
    }
    return;
  }
  g.aim = true;
  if (see) {
    const d = Math.hypot(see.x - g.x, see.z - g.z);
    turn(g, Math.atan2(see.x - g.x, see.z - g.z), dt, 8);
    if (b.fireT > w.time || !b.cover && !b.flank) w.move(g, 0, 0, dt);
    g.stance = d > 25 && w.time - g.shotT < 4 ? 1 : 0;
    settle(g, see, dt);
    if (myTurn(w, g, d)) {
      b.cover = null;
      if (g.suppressed > 0.7) g.stance = 1;
      shoot(w, g, see.chest(), d, 1, dt, see);
    } else if (!around(w, g, see, dt)) shelter(w, g, see, dt);
  } else if (p) {
    b.cover = null;
    b.track = Math.max(0, b.track - dt * 0.5);
    const d = Math.hypot(p.x - g.x, p.z - g.z);
    if (since < 6 && d < 260) {
      turn(g, Math.atan2(p.x - g.x, p.z - g.z), dt, 6);
      w.move(g, 0, 0, dt);
      if (g.id % 2 && myTurn(w, g, d)) shoot(w, g, { x: p.x, y: w.space.y(p.x, p.z) + 0.6, z: p.z }, d, 2.4, dt);
      else g.stance = 1;
    } else if (post2.keep) stand(w, g, p, dt);
    else if (around(w, g, p, dt)) {
      if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 5);
    } else if (d > 45) {
      g.stance = 0;
      w.go(g, p.x + (g.x - p.x) / d * 38, p.z + (g.z - p.z) / d * 38, 3.4, dt, 4);
      if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 5);
    } else {
      w.move(g, 0, 0, dt);
      g.stance = 1;
      turn(g, Math.atan2(p.x - g.x, p.z - g.z) + Math.sin(w.time * 0.6 + g.id) * 0.4, dt, 3);
      if (since > 25) mood(g, "search", w);
    }
    if (since > 70) mood(g, "search", w);
  } else {
    w.move(g, 0, 0, dt);
    g.stance = 1;
    turn(g, b.look, dt, 2);
    b.lookT -= dt;
    if (b.lookT <= 0) {
      b.lookT = 1.5;
      b.look = g.yaw + (w.rng.next() * 2 - 1) * 2;
    }
    if (w.time - b.moodT > 40) mood(g, "search", w);
  }
}
var hunting = (o) => o.alive && !o.post.keep && o.post.role !== "leader" && o.post.role !== "radio" && (o.brain.mood === "alert" || o.brain.mood === "search");
function pair(w, g) {
  const b = g.brain;
  if (b.pal && (!hunting(b.pal) || b.pal.brain.pal !== g)) b.pal = null;
  if (!b.pal) {
    let best = 150;
    for (const o of w.guards) if (o !== g && hunting(o)) {
      const q = o.brain.pal, d = Math.hypot(o.x - g.x, o.z - g.z);
      if (d < best && !(q && hunting(q) && q.brain.pal === o)) {
        best = d;
        b.pal = o;
      }
    }
    if (b.pal) {
      b.pal.brain.pal = g;
      if (b.pal.brain.sector >= 0) b.sector = b.pal.brain.sector;
    }
  }
  if (b.sector < 0) {
    const used = /* @__PURE__ */ new Set();
    for (const o of w.guards) if (o !== g && hunting(o)) used.add(o.brain.sector);
    let k = 0;
    while (used.has(k)) k++;
    b.sector = k;
  }
  if (b.pal) b.pal.brain.sector = b.sector;
  return !b.pal || g.id < b.pal.id;
}
function stand(w, g, p, dt) {
  const r = g.post.route[0];
  if (!g.perch && Math.hypot(r.x - g.x, r.z - g.z) > 7) {
    g.stance = 0;
    w.go(g, r.x, r.z, 2.6, dt, 2);
    if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 4);
    return;
  }
  w.move(g, 0, 0, dt);
  g.stance = 1;
  turn(g, Math.atan2(p.x - g.x, p.z - g.z) + Math.sin(w.time * 0.5 + g.id) * 0.7, dt, 3);
}
function around(w, g, p, dt) {
  const b = g.brain;
  if (g.post.keep || g.post.role === "leader" || g.post.role === "radio") return false;
  pair(w, g);
  if (b.sector % 2 === 0) {
    b.flank = null;
    return false;
  }
  const d = Math.hypot(p.x - g.x, p.z - g.z);
  if (!b.flankOf || Math.hypot(b.flankOf.x - p.x, b.flankOf.z - p.z) > 35) {
    b.flankOf = { x: p.x, z: p.z };
    b.flank = null;
    if (d > 30) {
      const a = Math.atan2(g.x - p.x, g.z - p.z) + (b.sector % 4 === 1 ? 1.3 : -1.3), r = Math.min(60, d * 0.7), q = w.pf.nearestPassable(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, "foot");
      b.flank = { x: q.x + (g.id % 3 - 1) * 2, z: q.z };
    }
  }
  if (!b.flank) return false;
  g.stance = 0;
  if (w.go(g, b.flank.x, b.flank.z, 3.4, dt, 4)) {
    b.flank = null;
    return false;
  }
  return true;
}
function hunt(w, g, dt) {
  const b = g.brain, p = b.last ?? w.map.yard;
  if (g.post.keep || g.post.role === "leader" || g.post.role === "radio") {
    stand(w, g, p, dt);
    return;
  }
  const off = Math.hypot(p.x - g.x, p.z - g.z) > 100;
  if (off && !b.step) b.moodT = w.time;
  b.flank = b.flankOf = b.cover = null;
  const lead = pair(w, g), pal = b.pal, glance2 = (far) => {
    b.lookT -= dt;
    if (b.lookT <= 0) {
      b.lookT = 1.5;
      b.look = g.yaw + (w.rng.next() * 2 - 1) * far;
    }
    turn(g, b.look, dt, 2.5);
  };
  if (!lead && pal) {
    b.step = pal.brain.step;
    const s = Math.sin(pal.yaw), c = Math.cos(pal.yaw), far = Math.hypot(pal.x - g.x, pal.z - g.z);
    if (pal.brain.mood === "search" && far > 9) {
      w.go(g, pal.x + c * 6 - s * 3, pal.z - s * 6 - c * 3, far > 20 ? 3.8 : off && !b.step ? 3.4 : 2.3, dt, 2);
      if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 3);
    } else {
      w.move(g, 0, 0, dt);
      glance2(2.4);
    }
    return;
  }
  if (!b.goal) {
    const a = b.sector * 2.4 + (b.step % 2 ? 0.55 : -0.55), r = 12 + b.step * 20, q = w.pf.nearestPassable(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, "foot");
    if (!w.pf.connected(g.x, g.z, q.x, q.z, "foot")) {
      b.step++;
      return;
    }
    b.goal = { x: q.x, z: q.z };
    b.waitT = 5 + w.rng.next() * 4;
    b.goalT = w.time + (b.step ? 50 : 240);
  }
  if (w.time > b.goalT) {
    b.goal = null;
    b.step++;
    return;
  }
  if (w.go(g, b.goal.x, b.goal.z, off && !b.step ? 3.2 : 2.1, dt, 3)) {
    b.waitT -= dt;
    glance2(2);
    if (b.waitT <= 0) {
      b.goal = null;
      b.step++;
    }
  } else if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z) + Math.sin(w.time * 0.9 + g.id) * 0.5, dt, 3);
}
function settle(g, m, dt) {
  const b = g.brain;
  b.track = Math.abs(m.low - m.stance) > 0.15 ? Math.min(b.track, 0.6) : Math.min(12, b.track + dt * (g.suppressed > 0.4 ? 0.2 : 1));
}
function myTurn(w, g, d) {
  const b = g.brain;
  if (b.fireT > w.time) return true;
  if (b.fireT > 0) {
    b.fireT = -1;
    b.restT = w.time + 1.5;
  }
  if (b.restT > w.time || g.reloadT || !g.mag && !g.spare) return false;
  let n = 0;
  for (const o of w.guards) if (o !== g && o.alive && o.brain.fireT > w.time) n++;
  if (n >= (d < 60 ? 2 : 3)) return false;
  b.fireT = w.time + 4 + w.rng.next() * 3;
  return true;
}
function shelter(w, g, m, dt) {
  const b = g.brain, e = m.eye();
  g.stance = 1;
  if (!g.mag) w.reload(g);
  if (g.perch) return;
  if (w.time > b.coverT) {
    b.coverT = w.time + 3;
    b.cover = null;
    let best = 13;
    for (let i = 0; i < 12; i++) {
      const a = i * 0.524 + w.rng.next() * 0.5, r = 2 + w.rng.next() * 8, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r;
      if (r < best && w.pf.isPassable(x, z, "foot") && Math.hypot(x - m.x, z - m.z) > 6 && w.space.sight(e.x, e.y, e.z, x, w.space.y(x, z) + 0.75, z) < 0.1) {
        best = r;
        b.cover = { x, z };
      }
    }
  }
  if (b.cover) {
    const far = Math.hypot(b.cover.x - g.x, b.cover.z - g.z) > 0.8;
    if (far) g.stance = 0;
    w.go(g, b.cover.x, b.cover.z, 3.2, dt, 0.8);
  } else w.move(g, 0, 0, dt);
}
function shoot(w, g, at2, d, wild, dt, m) {
  const b = g.brain;
  b.burstT -= dt;
  if (!g.mag) {
    w.reload(g);
    return;
  }
  if (g.reloadT || d > 420 || g.aimK < 0.8) return;
  if (b.burst <= 0) {
    if (b.burstT > 0) return;
    b.burst = 1 + Math.floor(w.rng.next() * 4);
  }
  if (g.cycleT) return;
  const e = g.eye();
  if (w.space.sight(e.x, e.y, e.z, at2.x, at2.y + 0.2, at2.z) < 0.05) return;
  if (w.guards.some((o) => {
    if (o === g || !o.alive) return false;
    const x = o.x - g.x, z = o.z - g.z, f = (x * (at2.x - e.x) + z * (at2.z - e.z)) / Math.max(1, d);
    return f > 0.3 && f < Math.min(d, 60) && Math.abs(x * (at2.z - e.z) - z * (at2.x - e.x)) / Math.max(1, d) < 0.45 + f * 0.012;
  })) return;
  const dx = at2.x - e.x, dz = at2.z - e.z, across = m ? Math.abs(m.vx * dz - m.vz * dx) / Math.max(1, d) : 0, s = solveCache(g, d), err = (55e-4 + (w.setup.light === "night" ? 45e-4 : 0)) * wild * (1 + HURRY * Math.exp(-b.track / 2.2)) * (1 + across * 0.45) * (1 + Math.max(0, d - 100) / 120) * (1 + g.suppressed * 1.5);
  w.fire(g, Math.atan2(dx, dz) + w.rng.gauss() * err, Math.atan2(at2.y - e.y, d) + s + w.rng.gauss() * err * 0.7, null, true);
  if (--b.burst <= 0) b.burstT = 0.9 + w.rng.next() * 1.8 + d / 200;
}
var drops = /* @__PURE__ */ new Map();
function solveCache(g, d) {
  const k = Math.round(d / 25);
  let v = drops.get(k);
  if (v === void 0) drops.set(k, v = solve(g.weapon, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: Math.max(10, k * 25) }, null).up);
  return v;
}

// src/sim/cover.ts
var EYE = [1.64, 1.08, 0.42];
var TOP = [1.75, 1.2, 0.42];
function note(w, g) {
  if (g.role !== "guard") return;
  const e = g.eye();
  w.foes.set(g, { x: e.x, y: Math.max(e.y, g.y + g.perch + 1.6), z: e.z, t: w.time });
}
function spot(w) {
  for (const [g, f] of w.foes) if (!g.alive || w.time - f.t > 90) w.foes.delete(g);
  for (const m of w.squad) {
    if (!m.alive) continue;
    const e = m.eye();
    for (const g of w.guards) {
      if (!g.alive || Math.hypot(g.x - m.x, g.z - m.z) > 450) continue;
      const c = g.chest(), v = w.space.sight(e.x, e.y, e.z, c.x, c.y + 0.2, c.z);
      if (v < 0.15) continue;
      note(w, g);
      if (g.brain.mood === "alert" && Math.hypot(g.x - m.x, g.z - m.z) < 300) m.dangerT = w.time;
    }
  }
}
function peek(w, m, p, k = 0.15) {
  const y = w.space.walkY(m.x, m.z);
  for (const s of [2, 1, 0]) if (w.space.sight(m.x, y + EYE[s], m.z, p.x, p.y, p.z) > k) return s;
  return null;
}
function threats(w, m) {
  const l = [...w.foes].map(([g, f]) => ({ f, d: Math.hypot(f.x - m.x, f.z - m.z) * (g.brain.mood === "alert" || g.brain.mood === "search" ? 1 : 2) })).filter((q) => q.d < 500).sort((a, b) => a.d - b.d).slice(0, 5).map((q) => q.f);
  const y = w.map.yard;
  if (!l.length && Math.hypot(y.x - m.x, y.z - m.z) < 450) l.push({ x: y.x, y: w.space.y(y.x, y.z) + 1.6, z: y.z, t: w.time });
  return l;
}
var open = (w, f, x, y, z) => !w.space.ray(f.x, f.y, f.z, x, y, z);
function exposed(w, m, low) {
  const y = w.space.walkY(m.x, m.z);
  return threats(w, m).some((f) => open(w, f, m.x, y + TOP[low] - 0.1, m.z));
}
function seek2(w, m, c, r) {
  const at2 = [{ x: m.x, z: m.z }];
  for (let d = 2; d <= r; d += 2) {
    const n = Math.min(20, 6 + d);
    for (let k = 0; k < n; k++) {
      const a = (k + d * 0.13) / n * Math.PI * 2;
      at2.push({ x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d });
    }
  }
  m.hunt = { at: at2, i: 0, foes: threats(w, m), best: null, cost: 1e9 };
  m.cover = null;
}
function hunt2(w, m) {
  const h = m.hunt, S3 = w.space;
  for (let n = 0; n < 12 && h.i < h.at.length; n++) {
    const first = h.i === 0, p = { ...h.at[h.i++] }, way2 = Math.hypot(p.x - m.x, p.z - m.z);
    if (way2 * 0.8 >= h.cost) continue;
    if (!first) {
      if (!w.map.terrain.inBounds(p.x, p.z, 5) || !w.pf.isPassable(p.x, p.z, "foot")) continue;
      S3.push(p, 0.4);
    }
    let cost = way2;
    for (const q of w.squad) if (q !== m && q.alive) {
      const o = q.cover ?? q;
      if (Math.hypot(o.x - p.x, o.z - p.z) < 1.8) cost += 12;
    }
    const y = S3.walkY(p.x, p.z);
    let crouched = 0, lying = 0;
    for (const f2 of h.foes) if (open(w, f2, p.x, y + TOP[1] - 0.1, p.z)) {
      crouched++;
      if (open(w, f2, p.x, y + TOP[2] - 0.1, p.z)) lying++;
    }
    cost += crouched ? 7 + lying * 14 : 0;
    if (cost >= h.cost) continue;
    const f = h.foes[0];
    if (f && !open(w, f, p.x, y + EYE[0], p.z)) cost += m.role === "rifleman" ? 3 : 10;
    if (cost >= h.cost) continue;
    if (way2 > 4) {
      if (!w.pf.connected(m.x, m.z, p.x, p.z, "foot")) continue;
      let L = 0, q = m;
      for (const s of [...w.pf.find(m.x, m.z, p.x, p.z, "foot"), p]) {
        L += Math.hypot(s.x - q.x, s.z - q.z);
        q = s;
      }
      if (L > way2 * 1.6 + 6) continue;
    }
    h.cost = cost;
    h.best = { x: p.x, z: p.z, low: crouched ? 2 : 1, good: !lying, t: w.time };
  }
  if (h.i >= h.at.length) {
    m.cover = h.best ?? { x: m.x, z: m.z, low: 2, good: false, t: w.time };
    m.hunt = null;
    m.path = [];
    m.pathT = 0;
  }
}

// src/sim/mate.ts
var turn2 = (m, yaw, dt, k = 5) => {
  m.yaw += angleDiff(m.yaw, yaw) * Math.min(1, dt * k);
};
function shelter2(w, m, dt) {
  if (m.hunt) {
    hunt2(w, m);
    w.move(m, 0, 0, dt);
    if (!m.stance) m.stance = 1;
    return true;
  }
  const c = m.cover;
  if (!c) return false;
  const d = Math.hypot(c.x - m.x, c.z - m.z);
  if (d > 0.7 && m.closing) {
    m.stance = d > 1.3 ? 0 : 1;
    if (w.go(m, c.x, c.z, m.stance ? 1.8 : 4.4, dt, 0.6)) m.closing = false;
    return true;
  }
  m.closing = false;
  return false;
}
function mate(w, m, dt) {
  const o = m.order;
  m.aim = false;
  if (m.bandageT) {
    w.move(m, 0, 0, dt);
    return;
  }
  if (m.bleed && w.time - m.hitT > 2 && (!m.hunt && !(m.cover && m.closing) || w.time - m.hitT > 8)) {
    w.bandage(m);
    return;
  }
  if (!m.mag && !m.reloadT) w.reload(m);
  const r = w.request;
  if (r && m.role === "sniper") {
    w.move(m, 0, 0, dt);
    m.aim = true;
    const up = peek(w, m, r.call.man?.alive ? r.call.man.chest() : r.call.p, 0.08);
    if (up !== null && up < m.stance) m.stance = up;
    const p = r.call.man?.alive ? r.call.man.chest() : r.call.p, e = m.eye();
    turn2(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 6);
    m.pitch = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z));
    if (w.time >= r.t && m.aimK > 0.95 && Math.abs(m.low - m.stance) < 0.1 && w.ready(m)) {
      const er = m.low > 1.6 ? 12e-5 : m.low > 0.6 ? 5e-4 : 11e-4;
      m.dialUp = r.call.up / 1e3;
      m.dialRight = r.call.wind / 1e3;
      w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, m.pitch + w.rng.gauss() * er, { man: r.call.man, p });
      m.dialUp = m.dialRight = 0;
      w.request = null;
    }
    return;
  }
  const lead = o.kind === "follow" ? o.lead ?? w.me : null, off = lead ? Math.hypot(lead.x - m.x, lead.z - m.z) : 0, leave = o.kind === "move" || !!lead && (off > 20 || off > 9 && lead.speed > 0.3), danger = w.time - m.dangerT < 10;
  if (leave) {
    if (m.cover || m.hunt) {
      m.cover = m.hunt = null;
      m.closing = !!lead;
    }
  } else {
    if (lead && m.cover && w.time - m.dangerT > 14) {
      m.cover = null;
      m.closing = false;
    }
    const again = m.cover && !m.closing && w.time - m.cover.t > 4 && w.time - m.dangerT < 1 && exposed(w, m, m.cover.low);
    if (!m.hunt && (m.settle || danger && (!m.cover || again))) {
      const c = o.kind === "hold" ? o : m;
      seek2(w, m, { x: c.x, z: c.z }, m.settle && !danger ? 8 : 14);
      m.settle = false;
      m.closing = true;
    }
    if (shelter2(w, m, dt)) return;
  }
  const hot = !(leave && (o.kind === "move" || off > 20)) && (m.free || w.time - m.hitT < 12 || m.suppressed > 0.4 || !!m.cover && danger);
  if (hot) {
    const e = m.eye();
    let foe = null, up = 1, bd = m.role === "sniper" ? 900 : 330;
    for (const g of w.guards) {
      if (!g.alive || !m.free && g.brain.mood !== "alert") continue;
      const c = g.chest(), d = Math.hypot(g.x - m.x, g.z - m.z);
      if (d >= bd) continue;
      const s = m.cover ? peek(w, m, { ...c, y: c.y + 0.2 }) : w.space.sight(e.x, e.y, e.z, c.x, c.y + 0.2, c.z) > 0.15 ? m.stance || 1 : null;
      if (s !== null) {
        bd = d;
        foe = g;
        up = s;
      }
    }
    if (foe && m.cover && up < m.cover.low) {
      if (w.time > m.popT + 5.5) m.popT = w.time + w.rng.next() * 0.8;
      const t = w.time - m.popT;
      if (t < 0 || t > 3 || m.suppressed > 0.9 || m.reloadT || !m.mag) foe = null;
    }
    if (foe) {
      const p = foe.chest();
      w.move(m, 0, 0, dt);
      m.aim = true;
      m.stance = up;
      turn2(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 7);
      if (w.ready(m) && m.aimK > 0.95 && Math.abs(m.low - m.stance) < 0.15 && w.time - m.shotT > (m.role === "sniper" ? 3.2 : 0.8 + bd / 250) && Math.abs(angleDiff(m.yaw, Math.atan2(p.x - e.x, p.z - e.z))) < 0.05) {
        const s = solve(m.weapon, e, p, null), er = m.role === "sniper" ? 7e-4 : 24e-4;
        w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) + s.up + w.rng.gauss() * er, { man: foe, p }, true);
      }
      return;
    }
  }
  m.pitch *= 1 - Math.min(1, dt * 2);
  if (m.cover) {
    w.move(m, 0, 0, dt);
    m.stance = w.time < m.peekT ? Math.min(m.peekS, m.cover.low) : m.cover.low;
    return;
  }
  if (!leave && w.time < m.peekT && m.peekS < m.stance) {
    w.move(m, 0, 0, dt);
    m.stance = m.peekS;
    return;
  }
  if (o.kind === "follow") {
    const you = o.lead ?? w.me;
    if (!you.alive || you === m) {
      w.order(m, "hold");
      return;
    }
    const i = w.squad.filter((q) => q !== you && q.alive && q.order.kind === "follow" && (q.order.lead ?? w.me) === you).indexOf(m), s = Math.sin(you.way), c = Math.cos(you.way), back = 3 + Math.floor(i / 2) * 3, side = i % 2 ? -2.2 : 2.2;
    const d = Math.hypot(you.x - m.x, you.z - m.z), bx = you.x - s * back - c * side, bz = you.z - c * back + s * side;
    if (d > back + (you.speed > 0.3 ? 1 : 2.5)) m.closing = true;
    if (m.closing) {
      m.stance = d > 18 ? 0 : you.stance;
      if (d > 45) m.stance = 0;
      w.go(m, bx, bz, d > 14 ? 4.6 : m.stance === 2 ? 0.6 : m.stance === 1 ? 1.5 : Math.max(2.1, Math.min(4.6, you.speed + 0.3)), dt, 1.2) && (m.closing = false);
    } else {
      m.stance = you.stance;
      m.path = [];
      w.move(m, 0, 0, dt);
      if (you.speed < 0.3) turn2(m, you.yaw, dt, 1.5);
    }
  } else if (o.kind === "move") {
    m.stance = danger ? 0 : m.stance === 2 ? 1 : m.stance;
    if (w.go(m, o.x, o.z, danger ? 4.4 : m.stance ? 1.5 : 2.4, dt, 0.9)) {
      m.order = { ...o, kind: "hold" };
      w.say(m.title, "In position.");
      m.stance = 2;
      m.settle = true;
    }
  } else w.move(m, 0, 0, dt);
}

// src/sim/beasts.ts
var BARK = 130;
var BLEAT = 70;
var ID2 = 1;
var Beast = class {
  constructor(kind, x, z, yaw, home, roam, w) {
    this.kind = kind;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.home = home;
    this.roam = roam;
    this.id = ID2++;
    this.y = 0;
    this.speed = 0;
    this.phase = 0;
    this.alive = true;
    this.deadT = 0;
    this.fallYaw = 0;
    this.lie = 0;
    /** how sure he is that a stranger is about, 0–1 */
    this.stir = 0;
    this.foe = null;
    this.roused = 0;
    this.goal = null;
    this.voiceT = 0;
    this.said = 0;
    this.toldT = -99;
    this.fleeT = 0;
    this.restT = w.wild.range(1, 20);
    this.thinkT = w.wild.next() * 0.2;
    this.idleT = w.wild.range(20, 120);
  }
  /** the line through the body that a bullet can strike, and how thick it is */
  body() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), h = this.y + (this.lie > 0.5 ? 0.2 : this.kind === "dog" ? 0.45 : 0.52);
    return { a: { x: this.x - s * 0.3, y: h, z: this.z - c * 0.3 }, b: { x: this.x + s * 0.42, y: h + 0.1, z: this.z + c * 0.42 }, r: 0.16 };
  }
  kill(yaw) {
    this.alive = false;
    this.fallYaw = yaw;
    this.speed = 0;
  }
  step(w, dt) {
    if (!this.alive) {
      this.deadT += dt;
      return;
    }
    this.thinkT -= dt;
    if (this.thinkT <= 0) {
      this.thinkT = 0.2;
      if (this.kind === "dog") this.sniff(w, 0.2);
      else this.shy(w);
    }
    if (this.kind === "dog") this.dog(w, dt);
    else this.goat(w, dt);
    this.lie = clamp(this.lie + (this.speed < 0.05 && this.restT > 6 && !this.roused && this.fleeT <= 0 ? dt * 0.5 : -dt * 2.5), 0, 1);
    const y = w.space.walkY(this.x, this.z);
    this.y += (y - this.y) * Math.min(1, dt * 12);
  }
  /** how strongly he has wind of this man: by nose, ear and eye; 0 is not at all */
  sense(w, m) {
    const dx = this.x - m.x, dz = this.z - m.z, d = Math.hypot(dx, dz);
    if (d > 75) return 0;
    const v = w.wind.at(this.x, this.z, 1, w.time), s = Math.hypot(v.x, v.z) || 1, along = (dx * v.x + dz * v.z) / (Math.max(d, 0.1) * s);
    const nose = 9 + 46 * Math.max(0, along) ** 2 * Math.min(1, s / 1.5), ear = m.speed < 0.15 ? 0 : m.speed > 3 ? 55 : m.low > 1.5 ? 5 : m.low > 0.5 ? 10 : 22, eye2 = d < 45 && w.space.sight(this.x, this.y + 0.6, this.z, m.x, m.chest().y, m.z) > 0.2 ? (w.setup.light === "night" ? 20 : 40) * m.show : 0;
    return clamp(1 - d / Math.max(nose, ear, eye2), 0, 1);
  }
  sniff(w, dt) {
    let best = 0;
    for (const m of w.squad) if (m.alive) {
      const k = this.sense(w, m);
      if (k > best) {
        best = k;
        this.foe = { x: m.x, z: m.z };
      }
    }
    this.stir = clamp(this.stir + (best > 0 ? dt * (0.12 + best * 0.9) : -dt * 0.08), 0, 1);
    if (this.stir >= 1) this.roused = 7;
    else if (this.roused > 0) this.roused = Math.max(0, this.roused - dt);
  }
  dog(w, dt) {
    this.voiceT -= dt;
    const f = this.foe;
    if (this.roused > 0 && f) {
      this.restT = 3;
      this.goal = null;
      const d = Math.hypot(f.x - this.x, f.z - this.z), H = Math.hypot(this.x - this.home.x, this.z - this.home.z);
      this.face(Math.atan2(f.x - this.x, f.z - this.z), dt, 6);
      if (d > 9 && H < this.roam) this.walk(w, f, 3, dt);
      else this.speed = 0;
      if (this.voiceT <= 0) {
        this.voice(w, 1);
        this.said++;
        this.voiceT = this.said % 4 ? 0.35 + w.wild.next() * 0.3 : 1.2 + w.wild.next() * 1.5;
        if (this.said >= 4 && w.time - this.toldT > 35) {
          this.toldT = w.time;
          drawn(w, this.x + (f.x - this.x) * 0.5, this.z + (f.z - this.z) * 0.5, BARK, 0.95, 3);
        }
      }
      return;
    }
    this.said = 0;
    if (this.stir > 0.35 && f) {
      this.restT = 2;
      this.speed = 0;
      this.face(Math.atan2(f.x - this.x, f.z - this.z), dt, 4);
      if (this.voiceT <= 0) {
        this.voice(w, 0.12);
        this.voiceT = 2;
      }
      return;
    }
    this.idleT -= dt;
    if (this.idleT <= 0) {
      this.idleT = w.wild.range(60, 240);
      this.voice(w, 0.8);
    }
    this.wander(w, 1.1, 8, 50, dt);
  }
  shy(w) {
    if (this.fleeT > 0) return;
    for (const m of w.squad) if (m.alive) {
      const d = Math.hypot(m.x - this.x, m.z - this.z);
      if (d < (m.speed > 3 ? 18 : m.low > 1.5 ? 3.5 : m.low > 0.5 ? 6 : 9)) {
        this.scare(w, m);
        return;
      }
    }
  }
  /** off he goes, and those beside him with him */
  scare(w, from, k = 0) {
    if (!this.alive || this.kind !== "goat" || this.fleeT > 0 || k > 3) return;
    const a = Math.atan2(this.x - from.x, this.z - from.z) + (w.wild.next() - 0.5) * 0.9, r = 14 + w.wild.next() * 12;
    this.goal = { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r };
    this.fleeT = 4 + w.wild.next() * 3;
    if (w.wild.next() < 0.7) this.voice(w, 1);
    for (const o of w.beasts) if (o !== this && Math.hypot(o.x - this.x, o.z - this.z) < 6) o.scare(w, from, k + 1);
    if (!k && w.time - this.toldT > 30) {
      for (const o of w.beasts) if (o.kind === "goat" && o.home === this.home) o.toldT = w.time;
      drawn(w, this.x, this.z, BLEAT, 0.6, 2);
    }
  }
  goat(w, dt) {
    if (this.fleeT > 0 && this.goal) {
      this.fleeT -= dt;
      if (!this.walk(w, this.goal, 4, dt)) this.speed = 0;
      if (this.fleeT <= 0) {
        this.goal = null;
        this.restT = 4;
      }
      return;
    }
    this.idleT -= dt;
    if (this.idleT <= 0) {
      this.idleT = w.wild.range(40, 160);
      this.voice(w, 0.4);
    }
    this.wander(w, 0.6, 5, w.setup.light === "night" ? 90 : 25, dt);
  }
  wander(w, v, lo, hi, dt) {
    if (this.goal) {
      if (!this.walk(w, this.goal, v, dt) || Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < 0.6) {
        this.goal = null;
        this.restT = w.wild.range(lo, hi);
      }
      return;
    }
    this.speed = 0;
    this.restT -= dt;
    if (this.restT <= 0) {
      const a = w.wild.next() * 6.283, r = Math.sqrt(w.wild.next()) * this.roam * 0.6;
      this.goal = { x: this.home.x + Math.sin(a) * r, z: this.home.z + Math.cos(a) * r };
    }
  }
  face(yaw, dt, k) {
    this.yaw += angleDiff(this.yaw, yaw) * Math.min(1, dt * k);
  }
  /** a step towards p; false when something is in the way */
  walk(w, p, v, dt) {
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
    if (d < 0.3) {
      this.speed = 0;
      return true;
    }
    this.face(Math.atan2(dx, dz), dt, 5);
    const nx = this.x + dx / d * v * dt, nz = this.z + dz / d * v * dt;
    if (!w.pf.isPassable(nx + dx / d * 0.5, nz + dz / d * 0.5, "foot")) {
      this.speed = 0;
      return false;
    }
    const ox = this.x, oz = this.z;
    this.x = nx;
    this.z = nz;
    w.space.push(this, 0.3);
    this.speed = Math.hypot(this.x - ox, this.z - oz) / dt;
    this.phase += this.speed * dt * 4.5;
    return this.speed > v * 0.2;
  }
  voice(w, k) {
    w.emit({ type: this.kind === "dog" ? "bark" : "bleat", x: this.x, y: this.y + 0.6, z: this.z, k });
  }
};
function stock(w) {
  const out = [];
  for (const h of w.map.beasts) for (let i = 0; i < h.n; i++) {
    const a = w.wild.next() * 6.283, r = h.n > 1 ? Math.sqrt(w.wild.next()) * h.roam * 0.6 : 0, q = w.pf.nearestPassable(h.at.x + Math.sin(a) * r, h.at.z + Math.cos(a) * r, "foot"), b = new Beast(h.kind === "dog" ? "dog" : "goat", q.x, q.z, w.wild.next() * 6.283, h.at, h.roam, w);
    w.space.push(b, 0.3);
    b.y = w.space.walkY(b.x, b.z);
    out.push(b);
  }
  return out;
}
function startle(w, x, z, far) {
  for (const b of w.beasts) {
    const d = Math.hypot(b.x - x, b.z - z);
    if (!b.alive || d > far) continue;
    if (b.kind === "goat") b.scare(w, { x, z }, 1);
    else {
      b.foe = { x, z };
      b.stir = 1;
      b.roused = 5;
    }
  }
}

// src/sim/trucks.ts
var SEATS = [[0.38, 0.5, 0.35, 0], [-0.38, 0.5, 0.35, 0], [0.45, 0.78, -1.1, 1.3], [-0.45, 0.78, -1.6, -1.3]];
var LONG = 2.45;
var WIDE = 0.92;
var Truck = class {
  constructor(run, w) {
    this.run = run;
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 0;
    this.roll = 0;
    this.lights = false;
    /** the engine is wrecked */
    this.dead = false;
    this.hurt = 0;
    this.crew = [];
    this.way = 1;
    this.at = 0;
    this.len = [0];
    this.halt = false;
    this.call = null;
    this.hum = 0;
    this.stuck = 0;
    for (let i = 1; i < run.road.length; i++) this.len.push(this.len[i - 1] + Math.hypot(run.road[i].x - run.road[i - 1].x, run.road[i].z - run.road[i - 1].z));
    this.waitT = w.wild.range(...run.wait) * 0.5;
    for (let i = 0; i < Math.min(run.crew, SEATS.length); i++) {
      const m = new Man("guard", "Road patrol", run.road[0].x, run.road[0].z, "ak", { name: "Road patrol", role: "patrol", route: [{ ...run.road[0] }], wait: [4, 9] });
      m.brain = new Brain();
      m.brain.thinkT = w.wild.next() * 0.1;
      m.ride = this;
      m.sit = true;
      this.crew.push(m);
    }
    this.place(w);
    this.y = w.space.y(this.x, this.z);
    this.seat();
  }
  get end() {
    return this.len[this.len.length - 1];
  }
  point(s) {
    const L = this.len, q = clamp(s, 0, this.end);
    let i = 1;
    while (i < L.length - 1 && L[i] < q) i++;
    const k = (q - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1]), a = this.run.road[i - 1], b = this.run.road[i];
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
  }
  place(w) {
    const f = this.point(this.at + this.way * 1.6), b = this.point(this.at - this.way * 1.6);
    this.x = (f.x + b.x) / 2;
    this.z = (f.z + b.z) / 2;
    if (Math.hypot(f.x - b.x, f.z - b.z) > 0.5) this.yaw = Math.atan2(f.x - b.x, f.z - b.z);
    const s = Math.sin(this.yaw) * 1.5, c = Math.cos(this.yaw) * 1.5, u = w.space.y(this.x + s, this.z + c), d = w.space.y(this.x - s, this.z - c);
    this.pitch = Math.atan2(u - d, 3);
    this.y = (u + d) / 2;
  }
  /** a point given left, up and forward of the middle of the truck */
  out(l, u, f) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return { x: this.x + c * l + s * f, y: this.y + u + Math.sin(this.pitch) * f, z: this.z - s * l + c * f };
  }
  seat() {
    this.crew.forEach((m, i) => {
      if (m.ride !== this) return;
      const p = this.out(SEATS[i][0], SEATS[i][1], SEATS[i][2]);
      m.x = p.x;
      m.y = p.y;
      m.z = p.z;
      m.sit = true;
      m.speed = m.vx = m.vz = 0;
      m.stance = 0;
    });
  }
  /** how far (x, z) lies ahead and to the side */
  local(x, z) {
    const dx = x - this.x, dz = z - this.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return { f: dx * s + dz * c, l: dx * c - dz * s };
  }
  /** do the headlamps fall on this man? */
  shines(m) {
    if (!this.lights) return false;
    const q = this.local(m.x, m.z);
    return q.f > 1 && q.f < 95 && Math.abs(q.l) < 1.5 + q.f * 0.3;
  }
  /** the share of the line a→b at which it strikes the bodywork; null if it does not. The windows and the open back stop nothing */
  struck(a, b) {
    if (Math.abs(a.x - this.x) > 25 || Math.abs(a.z - this.z) > 25) return null;
    const p = this.local(a.x, a.z), q = this.local(b.x, b.z);
    let t0 = 0, t1 = 1;
    for (const [u, v, lo, hi] of [[p.l, q.l, -WIDE, WIDE], [p.f, q.f, -LONG, LONG], [a.y - this.y, b.y - this.y, 0.35, 1.02]]) {
      const d = v - u;
      if (Math.abs(d) < 1e-9) {
        if (u < lo || u > hi) return null;
        continue;
      }
      const x = (lo - u) / d, y = (hi - u) / d;
      t0 = Math.max(t0, Math.min(x, y));
      t1 = Math.min(t1, Math.max(x, y));
    }
    return t0 < t1 ? { t: t0, f: p.f + (q.f - p.f) * t0 } : null;
  }
  /** a bullet in the engine: one from the rifle is enough */
  hit(damage, f) {
    if (f > 0.9) {
      this.hurt += damage;
      if (this.hurt > 130) this.dead = true;
    }
  }
  /** nobody walks through it */
  push(m) {
    const q = this.local(m.x, m.z), ol = WIDE + 0.32 - Math.abs(q.l), of = LONG + 0.32 - Math.abs(q.f);
    if (ol <= 0 || of <= 0) return;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), [l, f] = ol < of ? [Math.sign(q.l || 1) * ol, 0] : [0, Math.sign(q.f || 1) * of];
    m.x += c * l + s * f;
    m.z += -s * l + c * f;
  }
  /** word has come of strangers near p: go to the nearest place on the road and search from there */
  send(p) {
    if (this.dead || !this.crew.some((m) => m.alive && m.ride === this)) return;
    let best = 1e9, s = 0;
    for (let q = 0; q <= this.end; q += 8) {
      const r = this.point(q), d = Math.hypot(r.x - p.x, r.z - p.z);
      if (d < best) {
        best = d;
        s = q;
      }
    }
    if (best < 350) {
      this.call = { s, p: { ...p } };
      this.waitT = 0;
    }
  }
  step(w, dt) {
    const riders = this.crew.filter((m) => m.ride === this), aboard = riders.filter((m) => m.alive);
    this.hum -= dt;
    for (const m of riders) if (!m.alive) {
      m.ride = null;
      m.sit = false;
      const p = this.out(Math.sign(SEATS[this.crew.indexOf(m)][0]) * 1.7, 0, SEATS[this.crew.indexOf(m)][2]);
      m.x = p.x;
      m.z = p.z;
      w.space.push(m, 0.35);
      m.y = w.space.walkY(m.x, m.z);
      for (const o of aboard) raise(w, o, null, 0);
    }
    if (aboard.some((m) => m.brain.mood !== "routine") || this.dead && aboard.length) this.halt = true;
    let want = 0;
    if (aboard.length && !this.halt) {
      if (this.call) this.way = this.call.s > this.at ? 1 : -1;
      const left = this.call ? Math.abs(this.call.s - this.at) : this.way > 0 ? this.end - this.at : this.at;
      if (left < 1.5) {
        if (this.call) {
          if (this.speed < 0.6) {
            const p = this.call.p;
            this.call = null;
            this.down(w, p);
            return;
          }
        } else {
          this.way = -this.way;
          this.waitT = w.wild.range(...this.run.wait);
        }
      } else if (this.waitT > 0) this.waitT -= dt;
      else want = Math.min(this.call ? 10 : 7, Math.sqrt(2 * 2.2 * left));
      if (want && this.ahead(w)) {
        want = 0;
        if ((this.stuck += dt) > 12) this.halt = true;
      } else this.stuck = 0;
    }
    this.speed += clamp(want - this.speed, -dt * (this.halt || !want ? 6 : 2.5), dt * 1.8);
    if (this.speed < 0.02) this.speed = 0;
    this.lights = (want > 0 || this.speed > 0.1) && w.setup.light !== "day" && !this.dead;
    if (this.speed) {
      const x = this.x, z = this.z;
      this.at = clamp(this.at + this.way * this.speed * dt, 0, this.end);
      this.place(w);
      this.roll += Math.hypot(this.x - x, this.z - z) / 0.36;
      for (const m of w.all()) if (m.alive && !m.ride) this.push(m);
    }
    if ((want > 0 || this.speed > 0.1) && !this.dead && this.hum <= 0) {
      this.hum = 0.16;
      w.emit({ type: "engine", x: this.x, y: this.y + 1, z: this.z, k: 0.55 + 0.45 * this.speed / 10 });
    }
    this.seat();
    if (this.halt && this.speed < 0.4 && aboard.length) {
      this.down(w, null);
      return;
    }
    for (const m of aboard) {
      const i = this.crew.indexOf(m), y = this.yaw + SEATS[i][3] + Math.sin(w.time * 0.5 + i * 2) * 0.6;
      m.yaw += angleDiff(m.yaw, y) * Math.min(1, dt * 3);
      m.brain.thinkT -= dt;
      if (m.brain.thinkT <= 0) {
        m.brain.thinkT = 0.1;
        glance(w, m, 0.1);
      }
    }
    if (!aboard.length && !this.dead) {
      const on = this.crew.filter((m) => m.alive);
      if (on.length && on.every((m) => m.brain.mood === "routine" && Math.hypot(m.x - this.x, m.z - this.z) < 4.5)) {
        for (const m of on) {
          m.ride = this;
          m.path = [];
          m.aim = false;
        }
        this.halt = false;
        this.waitT = 5;
        this.seat();
      }
    }
  }
  ahead(w) {
    for (const m of [...w.all(), ...w.beasts]) {
      if (!m.alive || m.ride) continue;
      const q = this.local(m.x, m.z);
      if (q.f > 0 && q.f < 3.5 + this.speed * 0.9 && Math.abs(q.l) < 1.5) return true;
    }
    return false;
  }
  /** down they get, two to a side, and look for p, or for whatever stopped them */
  down(w, p) {
    this.halt = false;
    const known = p ?? this.crew.find((m) => m.alive && m.brain.last)?.brain.last ?? null;
    this.crew.forEach((m, i) => {
      if (m.ride !== this || !m.alive) return;
      m.ride = null;
      m.sit = false;
      const s = Math.sign(SEATS[i][0]), q = this.out(s * 1.6, 0, SEATS[i][2]);
      m.x = q.x;
      m.z = q.z;
      w.space.push(m, 0.35);
      m.y = w.space.walkY(m.x, m.z);
      m.path = [];
      m.post.route = [this.out(s * 1.9, 0, SEATS[i][2])];
      if (m.brain.mood === "routine" || m.brain.mood === "suspicious" && known) seek(w, m, known ?? m);
    });
  }
};

// src/sim/folk.ts
var CALLS = { freeze: 0.2, run: 0.45, fuss: 0.6, calm: 0.05 };
var Civ = class {
  constructor(temper, route2, home) {
    this.temper = temper;
    this.route = route2;
    this.home = home;
    this.leg = 0;
    this.waitT = 5;
    this.thinkT = 0;
    this.sure = 0;
    /** what he is about: his work, staring at something, or what he does once he knows */
    this.does = "work";
    this.doesT = 0;
    /** where he last saw you, and the place he makes for */
    this.saw = null;
    this.goal = null;
    this.voiceT = 0;
    this.told = false;
    this.callT = -1;
    this.inside = false;
    this.asleep = false;
    this.cuffed = false;
    this.hands = 0;
    this.awayT = 0;
    this.stirred = false;
    /** shot by the squad */
    this.hurt = false;
  }
};
var near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var face = (m, p, dt, k = 4) => {
  m.yaw += angleDiff(m.yaw, Math.atan2(p.x - m.x, p.z - m.z)) * Math.min(1, dt * k);
};
var set = (w, m, d) => {
  const c = m.civ;
  c.does = d;
  c.doesT = w.time;
  c.goal = null;
  m.path = [];
  m.sit = false;
  c.asleep = false;
};
function settle2(w) {
  const night = w.setup.light === "night", T = ["freeze", "freeze", "freeze", "run", "run", "run", "fuss", "fuss", "calm", "calm"];
  return w.map.folk.map((f) => {
    const a = w.pf.nearestPassable(f.route[0].x, f.route[0].z, "foot"), m = new Man("civilian", f.name, a.x, a.z, "carbine");
    m.mag = m.spare = 0;
    m.yaw = w.wild.next() * 6.283;
    m.y = w.space.walkY(m.x, m.z);
    m.civ = new Civ(T[Math.floor(w.wild.next() * T.length)], f.route, f.home ?? null);
    m.civ.waitT = w.wild.range(5, 40);
    if (night) {
      if (f.home) {
        m.civ.inside = true;
        m.x = f.home.x;
        m.z = f.home.z;
      } else {
        m.civ.asleep = true;
        m.sit = true;
      }
    }
    return m;
  });
}
var watched = (w, m) => w.squad.some((q) => q.alive && near(q, m) < 150 && w.sees(q, m.chest()) > 0.2);
function look2(w, m, dt) {
  const c = m.civ, e = m.eye(), base2 = c.asleep ? 0 : w.setup.light === "night" ? 20 : w.setup.light === "dawn" ? 50 : 80;
  let best = 0;
  for (const q of w.squad) {
    if (!q.alive) continue;
    const d = near(q, m), ear = q.speed < 0.2 ? 0 : (q.speed > 3 ? 30 : q.low > 1.5 ? 2 : q.low > 0.5 ? 4 : 9) * (c.asleep ? 0.6 : 1);
    if (d < ear) {
      best = Math.max(best, 0.4);
      c.saw = { x: q.x, z: q.z };
      if (c.does === "work") set(w, m, "look");
    }
    if (d > base2 * q.show || d > 4 && Math.abs(angleDiff(m.yaw, Math.atan2(q.x - m.x, q.z - m.z))) > 1.1) continue;
    const p = q.chest();
    if (w.space.sight(e.x, e.y, e.z, p.x, p.y, p.z) < 0.2) continue;
    best = Math.max(best, 1.2 - d / (base2 * q.show));
    c.saw = { x: q.x, z: q.z };
    c.awayT = 0;
  }
  c.sure = clamp(c.sure + (best > 0.4 ? dt * best * 1.6 : best > 0 ? 0 : -dt * 0.1), 0, 1);
  if (c.sure > 0.4 && c.does === "work") set(w, m, "look");
  if (c.sure >= 1 && (c.does === "work" || c.does === "look")) set(w, m, "act");
}
var held = (w, m) => w.squad.some((q) => q.alive && q.aimK > 0.7 && near(q, m) < 14 && Math.abs(angleDiff(q.yaw, Math.atan2(m.x - q.x, m.z - q.z))) < 0.2);
function clear(w, m) {
  const c = m.civ;
  if (c.told) return;
  c.told = true;
  if (c.saw && w.wild.next() < CALLS[c.temper]) c.callT = w.time + w.wild.range(15, 60);
}
function live(w, m, dt) {
  const c = m.civ;
  if (c.callT > 0 && w.time > c.callT) {
    c.callT = -1;
    if (c.saw) tip(w, c.saw);
  }
  if (c.inside) {
    c.thinkT -= dt;
    if (c.thinkT > 0) return;
    c.thinkT = 1;
    if (!c.stirred && c.home) {
      const d = w.beasts.find((b) => b.kind === "dog" && b.alive && b.roused > 0 && near(b, m) < 45);
      if (d && w.wild.next() < 0.06) {
        c.stirred = true;
        c.inside = false;
        c.saw = null;
        set(w, m, "look");
        c.saw = d.foe;
      }
    }
    return;
  }
  if (c.cuffed) {
    m.sit = true;
    c.hands = 0;
    w.move(m, 0, 0, dt);
    c.thinkT -= dt;
    if (c.thinkT <= 0) {
      c.thinkT = 1;
      for (const g of w.guards) if (g.alive && near(g, m) < 12) {
        const e = g.eye();
        if (w.space.sight(e.x, e.y, e.z, m.x, m.y + 0.6, m.z) > 0.2) {
          c.cuffed = false;
          tip(w, c.saw ?? m);
          set(w, m, "hide");
          return;
        }
      }
    }
    return;
  }
  c.thinkT -= dt;
  if (c.thinkT <= 0) {
    c.thinkT = 0.2;
    look2(w, m, 0.2);
  }
  const t = w.time - c.doesT, up = held(w, m), busy = w.cuffing?.man === m;
  c.hands += clamp((up || busy || c.does === "act" && c.temper === "freeze" ? 1 : 0) - c.hands, -dt * 2, dt * 3);
  m.stance = 0;
  if (busy || up && c.does !== "work") {
    w.move(m, 0, 0, dt);
    if (c.saw && !busy) face(m, c.saw, dt);
    return;
  }
  switch (c.does) {
    case "work": {
      const p = c.route[c.leg % c.route.length];
      if (c.asleep) {
        w.move(m, 0, 0, dt);
        return;
      }
      if (w.go(m, p.x, p.z, 1.1, dt, 1.2)) {
        m.sit = c.route.length === 1;
        if ((c.waitT -= dt) <= 0) {
          c.waitT = w.wild.range(12, 45);
          c.leg++;
          if (w.wild.next() < 0.5) m.yaw += w.wild.range(-1.5, 1.5);
        }
      } else m.sit = false;
      return;
    }
    case "look":
      w.move(m, 0, 0, dt);
      if (c.saw) face(m, c.saw, dt, 3);
      if (t > 20) {
        if (c.stirred && c.home) set(w, m, "leave");
        else set(w, m, "work");
      }
      return;
    case "act":
      return act(w, m, t, dt);
    case "hide":
    case "leave": {
      if (!c.goal) {
        const from = c.saw ?? m, a = Math.atan2(m.x - from.x, m.z - from.z), q = c.home && near(c.home, m) < 120 ? c.home : w.pf.nearestPassable(m.x + Math.sin(a) * 45, m.z + Math.cos(a) * 45, "foot");
        c.goal = { x: q.x, z: q.z };
      }
      const home = c.home && near(c.goal, c.home) < 1;
      if (w.go(m, c.goal.x, c.goal.z, c.does === "hide" ? 3.7 : 1.4, dt, 1)) {
        if (home) {
          c.inside = true;
          m.sit = false;
          clear(w, m);
        } else {
          m.stance = 1;
          c.awayT += dt;
          if (c.awayT > 12 && !watched(w, m)) clear(w, m);
        }
      }
    }
  }
}
function act(w, m, t, dt) {
  const c = m.civ;
  if (c.temper === "run") {
    set(w, m, "hide");
    return;
  }
  w.move(m, 0, 0, dt);
  if (c.saw) face(m, c.saw, dt);
  c.voiceT -= dt;
  if (c.temper === "calm") {
    if (t > 6) {
      c.sure = 0;
      c.told = true;
      set(w, m, "work");
      c.sure = -30;
    }
    return;
  }
  if (c.temper === "freeze") {
    c.awayT = watched(w, m) ? 0 : c.awayT + dt;
    if (c.awayT > 8 || t > 90) set(w, m, "leave");
    return;
  }
  if (c.voiceT <= 0) {
    c.voiceT = 1.4 + w.wild.next();
    w.emit({ type: "shout", x: m.x, y: m.y + 1.6, z: m.z, k: 0.8 });
    if (t > 2.5 && !c.stirred) {
      c.stirred = true;
      drawn(w, m.x, m.z, 120, 1, 3);
    }
  }
  if (t > 11) set(w, m, "hide");
}
function alarmed(w, x, z, far) {
  for (const m of w.folk) {
    const c = m.civ;
    if (m.alive && !c.inside && !c.cuffed && c.does !== "hide" && Math.hypot(m.x - x, m.z - z) < far) {
      c.saw ?? (c.saw = { x, z });
      set(w, m, "hide");
    }
  }
}
function cuffable(w) {
  const me = w.me;
  if (!me.alive || me.stance === 2 || w.cuffing || me.bandageT || me.vault) return null;
  let best = null, bd = 1.9;
  for (const m of w.folk) {
    const d = near(m, me);
    if (d < bd && m.alive && !m.civ.inside && !m.civ.cuffed && m.speed < 1.5 && Math.abs(angleDiff(me.yaw, Math.atan2(m.x - me.x, m.z - me.z))) < 1) {
      bd = d;
      best = m;
    }
  }
  return best;
}
function tie(w, dt) {
  const k = w.cuffing;
  if (!k) return;
  const c = k.man.civ;
  if (!k.man.alive || k.by !== w.me || !k.by.alive || near(k.man, k.by) > 2.6) {
    w.cuffing = null;
    return;
  }
  k.t -= dt;
  if (k.t <= 0) {
    w.cuffing = null;
    c.cuffed = true;
    c.callT = -1;
    c.told = true;
    c.saw ?? (c.saw = { x: k.by.x, z: k.by.z });
    w.stats.cuffed++;
    w.emit({ type: "click", x: k.man.x, y: k.man.y + 1, z: k.man.z });
  }
}

// src/map/places.ts
var S = 0;
var N = Math.PI;
var E = Math.PI / 2;
var W = -E;
var lamp = (p, up, reach = 12, power2 = 0.85) => ({ ...p, up, reach, power: power2, fire: false });
function fort() {
  const a = (x, z) => ({ x: FORT.x + x, z: FORT.z + z });
  return {
    id: "fort",
    at: "in the Old Fort",
    name: "the Old Fort",
    c: FORT,
    yard: a(0, 2),
    leader: [[a(1, 6), a(9, 5), a(-7, 9), a(3, 1)], [a(-4, 9), a(5, 9), a(13, 8), a(2, 2)], [a(-1, -8), a(-7, -7), a(-8, 3), a(1, 3)]],
    radio: [{ p: a(-11, -2.6), face: E }, { p: a(6, -0.9), face: S }, { p: a(1, 12), face: N }],
    sentries: [{ p: a(1.6, 21.6), face: S, keep: true }, { p: a(-16, -14), face: S - 0.7, sweep: 1.5, perch: 7 }, { p: a(22, 8), face: E }, { p: a(4, -20), face: N }, { p: { x: -283, z: -322 }, face: W, sweep: 1.3 }, { p: a(-23, 20), face: S - 0.8 }, { p: a(22, 19), face: S + 0.8 }],
    idle: [{ p: a(-4.4, 6.9), face: N, sit: true }, { p: a(4.3, 1.8), face: S }, { p: a(11, 1.8), face: S }],
    fire: a(-4, 5),
    lamps: [lamp(a(-7.5, 15.6), 2.7, 13, 0.9), lamp(a(8, -1.6), 2.3, 11, 0.8)],
    flag: a(16.5, 14),
    crates: [{ ...a(-10, 1), yaw: 0.2 }, { ...a(13, 6), yaw: 1.3 }, { ...a(-14, 9), yaw: 0.7 }],
    shelter: [a(-11, 11), a(14, 11), a(-11, -12), a(14, -12)],
    boxes: [],
    help: ["north", "south"],
    paths: () => [PATHS[1].filter((_, i) => i % 3 === 0), PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -330 && p.z < -60), PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -460 && p.z < -250)]
  };
}
function hamlet() {
  const a = (x, z) => ({ x: 52 + x, z: 72 + z });
  return {
    id: "hamlet",
    at: "in the hamlet",
    name: "the hamlet",
    c: a(0, 0),
    yard: a(0, 13),
    leader: [[a(-6, 14), a(6, 13), a(12, 17), a(0, 18)], [a(0, 25), a(-10, 26), a(-4, 14), a(6, 16)], [a(8, 26), a(20, 26), a(10, 17), a(0, 15)]],
    radio: [{ p: a(-13, 13), face: S }, { p: a(12, 14), face: S }, { p: a(-24, 14), face: W }],
    sentries: [{ p: a(1, 27), face: S, keep: true }, { p: a(19, -19), face: S + 0.3, sweep: 1.7, perch: 10 }, { p: a(-26, -4), face: W }, { p: a(26, 4), face: E }, { p: a(4, -26), face: N }, { p: a(38, 37), face: S + 0.6 }, { p: a(-36, 26), face: W + 0.6 }],
    idle: [{ p: a(3, 14.5), face: N, sit: true }, { p: a(-3, 9.6), face: S }, { p: a(17, 13.5), face: S }],
    fire: a(3, 12.6),
    lamps: [lamp(a(-5, 20.8), 2.6, 13, 0.9), lamp(a(-9.5, 10.4), 2.3)],
    flag: a(19, 19),
    crates: [{ ...a(-18, 16), yaw: 0.1 }, { ...a(17, 17), yaw: 1.4 }],
    shelter: [a(-18, 19), a(18, 14), a(-7.5, 11), a(8, 11.5)],
    boxes: [],
    help: ["north", "south"]
  };
}
function farm() {
  const Y = 0.22, c = Math.cos(Y), s = Math.sin(Y), a = (u, v) => ({ x: -163 + u * c + v * s, z: 15 - u * s + v * c });
  return {
    id: "farm",
    at: "at the farmstead",
    name: "the farmstead west of the road",
    c: a(0, 0),
    yard: a(0, 3),
    leader: [[a(-4, 6), a(6, 5), a(9, -2), a(-2, -2)], [a(0, 12), a(1, 21), a(-6, 8), a(5, 4)], [a(-11, 8), a(-10, -3), a(2, -5), a(-3, 5)]],
    radio: [{ p: a(-12.5, 2), face: E }, { p: a(6, 10), face: W }, { p: a(1, -8), face: S }],
    sentries: [{ p: a(2, 21), face: Y, keep: true }, { p: a(17, 17), face: Y + 0.6, sweep: 1.6, perch: 8 }, { p: a(-17, 17), face: Y - 0.7, sweep: 1.6, perch: 7.3 }, { p: a(-17, -17), face: N + 0.7, sweep: 1.6, perch: 7.6 }, { p: a(21, -2), face: E + Y }, { p: a(3, -22), face: N + Y }, { p: a(-22, 0), face: W + Y }],
    idle: [{ p: a(-3, 1.8), face: N, sit: true }, { p: a(7, -8.5), face: S }, { p: a(-8, 13), face: E }],
    fire: a(-3, 0),
    lamps: [lamp(a(5.2, 15.4), 2.7, 13, 0.9), lamp(a(-2.6, -9.6), 2.3)],
    flag: a(12, 12),
    crates: [{ ...a(12, 1), yaw: 0.3 }, { ...a(-13, -4), yaw: 1.4 }],
    shelter: [a(-13, 12), a(12, 12), a(-13, -7), a(13, -9)],
    boxes: [],
    help: ["north", "south"]
  };
}
function block() {
  const z0 = -458, a = (x, z) => ({ x: trackX(z0) + x, z: z0 + z });
  const wall = (x, z, w, d) => ({ ...a(x, z), w, d, h: 1.15, yaw: 0, kind: "sangar" }), tent = (x, z, yaw) => ({ ...a(x, z), w: 4.6, d: 3.4, h: 2.4, yaw, kind: "tent" });
  return {
    id: "block",
    at: "at the roadblock",
    name: "a roadblock at the head of the gorge",
    c: a(0, 0),
    yard: a(8, 2),
    leader: [[a(6, 3), a(14, 0), a(9, -8), a(2, -3)], [a(-6, 2), a(3, 5), a(9, 6), a(2, -4)], [a(16, -3), a(24, 2), a(14, 7), a(7, 1)]],
    radio: [{ p: a(20, 7), face: W }, { p: a(12, -12), face: S }, { p: a(-10, -5), face: E }],
    sentries: [{ p: a(-2, 13), face: S, keep: true }, { p: a(2, -17), face: N }, { p: a(-18, 4), face: W }, { p: a(34, 0), face: E }, { p: a(24, 24), face: S + 0.5 }, { p: a(20, -24), face: N - 0.6 }, { p: a(-14, -18), face: N + 0.6 }],
    idle: [{ p: a(10, 3.9), face: N, sit: true }, { p: a(3.6, 9), face: S }, { p: a(18, -4), face: W }],
    fire: a(10, 2),
    lamps: [lamp(a(4, 9.4), 2.4, 13, 0.9), lamp(a(17, 3), 2.2)],
    flag: a(5.5, -9),
    crates: [{ ...a(13, 8), yaw: 0.2 }, { ...a(25, -5), yaw: 1.2 }],
    shelter: [a(28, 9), a(28, -11), a(-9, 8), a(-9, -10)],
    boxes: [wall(-3.6, 9.5, 4, 1), wall(3.8, 11, 4, 1), wall(3.4, -14, 4, 1), wall(-4, -12.6, 4, 1), tent(22, 11, 0.2), tent(30, 5, 1.5), tent(23, -10, -0.2)],
    help: ["south"]
  };
}
function camp() {
  const a = (x, z) => ({ x: 200 + x, z: -433 + z });
  const tent = (x, z, yaw) => ({ ...a(x, z), w: 4.6, d: 3.4, h: 2.4, yaw, kind: "tent" }), wall = (x, z, w, d) => ({ ...a(x, z), w, d, h: 1.15, yaw: 0, kind: "sangar" });
  return {
    id: "camp",
    at: "at the camp",
    name: "a camp behind the long ridge",
    c: a(0, 0),
    yard: a(0, 0),
    leader: [[a(-6, 3), a(5, 4), a(9, -3), a(-2, -4)], [a(-16, 2), a(-7, 5), a(2, 3), a(-4, -4)], [a(14, 4), a(6, 6), a(-1, 3), a(8, -4)]],
    radio: [{ p: a(-11, -4), face: S }, { p: a(12, -1), face: S }, { p: a(0, 8.5), face: S }],
    sentries: [{ p: a(-32, 2), face: W, keep: true }, { p: a(-22, 14), face: S - 0.6 }, { p: a(3, 17), face: S }, { p: a(24, 12), face: S + 0.7 }, { p: a(34, -2), face: E }, { p: a(18, -16), face: N - 0.4 }, { p: a(-12, -18), face: N }],
    idle: [{ p: a(-1, 1.9), face: N, sit: true }, { p: a(-13, 3), face: S }, { p: a(15, -4), face: S }],
    fire: a(-1, 0),
    lamps: [lamp(a(-8, -5), 2.3), lamp(a(10, -5.5), 2.3)],
    flag: a(4.5, -11),
    crates: [{ ...a(-17, -8), yaw: 0.2 }, { ...a(-14, -9), yaw: 0.3 }, { ...a(20, 3), yaw: 1.2 }],
    shelter: [a(-25, 7), a(21, -8), a(-16, 9), a(18, 9)],
    boxes: [tent(-12, -9, 0.1), tent(-4, -11, -0.1), tent(12, -10, 0.15), tent(18, -5, 1.4), tent(-19, -3, 1.5), wall(3, 14.8, 5, 1), wall(-29.5, 2, 1, 5)],
    help: ["north", "south"]
  };
}
var PLACES = { fort: fort(), hamlet: hamlet(), farm: farm(), block: block(), camp: camp() };
var PLACE_IDS = Object.keys(PLACES);
var standing = /* @__PURE__ */ new WeakMap();
function pitch(t, ids) {
  for (const l of standing.get(t) ?? []) t.replaceBoxes(l, []);
  const now2 = ids.map((i) => PLACES[i].boxes.map((b) => ({ ...b }))).filter((l) => l.length);
  for (const l of now2) t.replaceBoxes([], l);
  standing.set(t, now2);
}

// src/sim/world.ts
var STEP = 1 / 60;
var World = class {
  constructor(setup, map) {
    this.setup = setup;
    this.time = 0;
    this.guards = [];
    this.beasts = [];
    /** chance for the animals, kept apart so that they do not disturb the rest */
    this.wild = new Rng(1);
    /** the people who live here; you may be tying one's hands */
    this.folk = [];
    this.trucks = [];
    this.cuffing = null;
    this.who = 0;
    this.bullets = [];
    this.events = [];
    this.says = [];
    this.input = { f: 0, r: 0, run: false, yaw: 0, pitch: 0, aim: false, fire: false, steady: false };
    /** swing of the sights, rad */
    this.sway = { x: 0, y: 0 };
    this.call = null;
    this.pending = null;
    /** the spotter's own reading of the wind across the line of fire, m/s, + = blowing left to right */
    this.windCall = 0;
    this.request = null;
    this.alarmT = -1;
    this.radioT = -1;
    this.reinforced = false;
    this.result = null;
    this.stats = {
      shots: 0,
      hits: 0,
      longest: 0,
      down: 0,
      /** people of the place killed by the squad, and tied up */
      civilians: 0,
      cuffed: 0
    };
    this.held = false;
    this.confirmT = 0;
    this.optic = null;
    /** the guards the squad knows of, where each was last seen */
    this.foes = /* @__PURE__ */ new Map();
    this.spotT = 0;
    /** who your orders go to: one man, or null for everyone */
    this.to = null;
    this.saidT = 0;
    const base2 = map ?? buildCompound(), plan = setup.plan;
    this.map = plan ? { ...base2, ...plan.layout } : base2;
    pitch(base2.terrain, plan ? [plan.place, ...plan.other ? [plan.other] : []] : []);
    this.rng = new Rng(setup.seed);
    this.space = new Space(this.map.terrain);
    this.pf = new PathFinder(this.map.terrain);
    this.pf.isPassable(0, 0, "foot");
    this.wind = new Wind(this.map.terrain, 2 + this.rng.next() * 5, this.rng.next() * Math.PI * 2);
    this.drop = this.map.drops[setup.drop % this.map.drops.length];
    const off = () => (this.rng.next() - 0.5) * 50, st2 = this.pf.nearestPassable(this.drop.at.x + off(), this.drop.at.z + off(), "foot");
    this.squad = [new Man("sniper", "Reyes", st2.x, st2.z, "rifle"), new Man("spotter", "Hale", st2.x + 2.5, st2.z + 2, "carbine"), new Man("rifleman", "Marsh", st2.x - 2.5, st2.z + 2, "carbine")];
    for (const m of this.squad) {
      m.yaw = this.rng.next() * 6.28;
      m.order = { kind: m === this.me ? "hold" : "follow", x: m.x, z: m.z, run: false, lead: this.me };
      m.way = m.yaw;
      m.stance = 1;
      m.low = 1;
    }
    this.input.yaw = this.squad[0].yaw;
    for (const p of this.map.posts) {
      const k = p.role === "patrol" ? Math.floor(this.rng.next() * p.route.length) : 0, a = p.route[k], m = new Man("guard", p.name, a.x, a.z, "ak", p);
      m.brain = new Brain();
      m.brain.leg = k;
      m.brain.waitT = this.rng.range(1, 10);
      m.brain.thinkT = this.rng.next() * 0.1;
      m.yaw = p.face ?? this.rng.next() * 6.28;
      m.sit = !!p.sit;
      m.perch = p.perch ?? 0;
      this.guards.push(m);
    }
    for (let i = 1; i < this.guards.length; i++) {
      const a = this.guards[i - 1], b = this.guards[i];
      if (a.post.role === "patrol" && a.name === b.name) {
        b.brain.leg = a.brain.leg;
        const p = b.post.route[b.brain.leg];
        b.x = p.x;
        b.z = p.z;
        b.brain.waitT = a.brain.waitT + 0.8;
      }
    }
    this.airmen = this.map.airmen.map((a, i) => {
      const m = new Man("airman", i ? "Navigator" : "Pilot", a.x, a.z, "ak");
      m.sit = true;
      m.yaw = a.yaw;
      return m;
    });
    for (const m of this.all()) m.y = this.space.walkY(m.x, m.z);
    this.wild = new Rng(setup.seed ^ 24301);
    this.beasts = stock(this);
    this.folk = settle2(this);
    this.trucks = this.map.trucks.map((r) => new Truck(r, this));
    for (const t of this.trucks) this.guards.push(...t.crew);
    this.tasks = [
      { id: "confirm", text: "Get eyes on the Old Fort and confirm the airmen are there", done: false },
      { id: "leader", text: "Kill the band's commander", done: false },
      { id: "radio", text: "Kill the radio operator", done: false },
      { id: "out", text: `Bring all ${["no", "one", "two", "three", "four", "five", "six"][this.squad.length]} men out to ${this.drop.rvName}`, done: false }
    ];
    if (plan) {
      const c = this.tasks[0];
      if (plan.other) c.text = plan.either;
      else this.tasks.shift();
    }
  }
  get me() {
    return this.squad[this.who];
  }
  /** the first of the squad with this work, living if there is one */
  man(role) {
    return this.squad.find((m) => m.role === role && m.alive) ?? this.squad.find((m) => m.role === role);
  }
  /** the men you are not */
  get others() {
    return this.squad.filter((m) => m !== this.me);
  }
  get ordered() {
    const l = this.others.filter((m) => m.alive);
    return this.to && l.includes(this.to) ? [this.to] : l;
  }
  /** give your orders to this man, or to everyone if he has them already */
  pick(m) {
    if (m.alive && m !== this.me) this.to = this.to === m ? null : m;
  }
  /** everyone, then each living man in turn */
  nextTo() {
    const l = this.others.filter((m) => m.alive), i = this.to ? l.indexOf(this.to) : -1;
    this.to = l.length > 1 ? l[i + 1] ?? null : null;
  }
  *all() {
    yield* this.squad;
    yield* this.guards;
    yield* this.airmen;
    for (const f of this.folk) if (!f.civ.inside) yield f;
  }
  /** the man whose hands you could tie now, if there is one; and do it (three seconds) */
  cuffable() {
    return cuffable(this);
  }
  cuff() {
    const m = cuffable(this);
    if (m) this.cuffing = { man: m, by: this.me, t: 3 };
    return !!m;
  }
  windAt(p) {
    return this.wind.at(p.x, p.z, p.y - this.space.y(p.x, p.z), this.time);
  }
  emit(e) {
    if (this.events.length < 200) this.events.push(e);
  }
  say(who, text2, kind = "radio") {
    this.says.push({ who, text: text2, t: this.time, kind });
    if (this.says.length > 40) this.says.shift();
  }
  /** does this man see this, well enough to speak of it? */
  sees(m, p) {
    const e = m.eye();
    return this.space.sight(e.x, e.y, e.z, p.x, p.y, p.z);
  }
  step() {
    if (this.result) return;
    const dt = STEP;
    this.time += dt;
    this.steer(dt);
    if (this.time > this.spotT) {
      this.spotT = this.time + 0.5;
      spot(this);
    }
    for (const m of this.squad) if (m !== this.me && m.alive) mate(this, m, dt);
    for (const g of this.guards) if (g.alive && !g.ride) think(this, g, dt);
    for (const m of this.all()) this.live(m, dt);
    for (const b of this.beasts) b.step(this, dt);
    for (const f of this.folk) if (f.alive) live(this, f, dt);
    tie(this, dt);
    for (const t of this.trucks) t.step(this, dt);
    this.flight(dt);
    this.mission(dt);
    if (this.pending && this.time >= this.pending.t) {
      const p = this.pending;
      this.pending = null;
      if (p.call) this.call = { ...p.call, t: this.time };
      this.say("Spotter", p.text);
    }
  }
  // ---- the man you are ----
  steer(dt) {
    const m = this.me, q = this.input;
    if (!m.alive) {
      this.swap();
      return;
    }
    m.yaw = q.yaw;
    m.pitch = q.pitch;
    m.aim = q.aim && !m.reloadT && !m.vault && !m.bandageT;
    const l = Math.hypot(q.f, q.r), run = q.run && q.f > 0 && !m.aim && m.wind > 3 && m.stance < 2;
    if (run && l && m.stance === 1) m.stance = 0;
    const v = !l || m.bandageT || this.cuffing ? 0 : (m.stance === 2 ? 0.55 : m.stance === 1 ? 1.35 : run ? 4.6 : 1.9) * (m.aim ? 0.55 : 1);
    const s = Math.sin(m.yaw), c = Math.cos(m.yaw), dx = l ? (s * q.f - c * q.r) / Math.max(1, l) : 0, dz = l ? (c * q.f + s * q.r) / Math.max(1, l) : 0;
    this.move(m, dx * v, dz * v, dt);
    const hold = q.steady && m.aim && m.breath > 0 && m.speed < 0.2;
    m.breath = clamp(m.breath + (hold ? -dt : dt * 0.6), 0, 6);
    const up = this.optic ? 1 : m.aimK, amp = (0.25 + 0.75 * up) * (m.low > 1.6 ? 35e-5 : m.low > 0.6 ? 18e-4 : 42e-4) * (1 + (100 - m.wind) / 35 * up) * (m.hp < 60 ? 1.6 : 1) * (hold ? 0.18 : 1) * (1 + m.speed * 3 * up) * (1 + m.suppressed);
    const t = this.time;
    this.sway.x = amp * (Math.sin(t * 1.1) + 0.6 * Math.sin(t * 2.37 + 1) + 0.2 * Math.sin(t * 6.1));
    this.sway.y = amp * (Math.sin(t * 0.83 + 2) + 0.7 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 7.3));
    const press2 = q.fire && !this.held;
    this.held = q.fire;
    if (q.fire && (press2 || m.weapon.auto)) {
      if (m.mag <= 0 && press2 && !m.reloadT) {
        this.emit({ type: "dry", x: m.x, y: m.y + 1, z: m.z, mine: true });
        this.reload(m);
      } else if (this.ready(m) && !run) {
        const a = this.sights(m), loose = m.aim ? 0 : 0.012 + m.speed * 0.01;
        this.fire(m, a.yaw + this.rng.gauss() * loose, a.pitch + this.rng.gauss() * loose, this.intent(m, a));
        this.input.pitch += m.weapon.kick * (m.low > 1.5 ? 0.35 : m.low > 0.5 ? 0.7 : 1) * (0.8 + this.rng.next() * 0.4);
        this.input.yaw += (this.rng.next() - 0.5) * m.weapon.kick * 0.5;
      }
    }
  }
  /** where the sights of the man you are actually point */
  sights(m) {
    const k = m === this.me ? 1 : 0;
    return { yaw: m.yaw + this.sway.x * k, pitch: m.pitch + this.sway.y * k };
  }
  intent(m, a) {
    if (this.call && this.time - this.call.t < 90) {
      const p = this.call.man?.alive ? this.call.man.chest() : this.call.p, e = m.eye(), d = Math.hypot(p.x - e.x, p.z - e.z);
      if (Math.abs(angleDiff(a.yaw, Math.atan2(p.x - e.x, p.z - e.z))) < 0.012 && Math.abs(Math.atan2(p.y - e.y, d) - a.pitch) < 0.02) return { man: this.call.man, p };
    }
    const g = this.under(m, a, 0.012);
    return g ? { man: g, p: g.chest() } : null;
  }
  /** the man nearest the point of aim, if any */
  under(m, a, cone) {
    const e = m.eye();
    let best = null, bd = cone;
    for (const g of [...this.guards, ...this.airmen, ...this.folk]) {
      if (g.civ?.inside) continue;
      const p = g.chest(), dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
      if (d < 1) continue;
      const k = Math.hypot(angleDiff(a.yaw, Math.atan2(dx, dz)), Math.atan2(p.y - e.y, d) - a.pitch) - (g.alive ? 0 : 2e-3) * 1;
      if (k < Math.max(bd, 0.6 / d) && (!best || k < bd) && this.sees(m, p) > 0.1) {
        best = g;
        bd = k;
      }
    }
    return best;
  }
  ready(m) {
    return m.alive && m.mag > 0 && !m.cycleT && !m.reloadT && !m.vault && !m.bandageT && this.cuffing?.by !== m;
  }
  reload(m) {
    if (m.reloadT || !m.spare || m.mag === m.weapon.mag || m.bandageT) return;
    m.reloadT = m.weapon.reload;
    this.emit({ type: "reload", x: m.x, y: m.y + 1, z: m.z, mine: m === this.me, w: m.weapon.id });
  }
  setStance(m, s) {
    if (!m.vault) m.stance = s;
  }
  bandage(m) {
    if (m.bandages > 0 && !m.bandageT && (m.bleed > 0 || m.hp < 70)) {
      m.bandageT = 4;
    }
  }
  swap() {
    const n = this.squad.length, o = this.me;
    let k = 1;
    while (k < n && !this.squad[(this.who + k) % n].alive) k++;
    if (k === n) return;
    o.aim = false;
    this.who = (this.who + k) % n;
    const m = this.me;
    this.order(o, "hold");
    if (this.to === m || !this.to?.alive) this.to = null;
    m.path = [];
    m.closing = false;
    m.cover = m.hunt = null;
    m.settle = false;
    m.free = false;
    this.input.yaw = m.yaw;
    this.input.pitch = m.pitch;
    this.input.aim = false;
    this.request = null;
  }
  command(kind, p) {
    const l = this.ordered;
    if (!l.length) return;
    const u = p ? Math.atan2(p.x - this.me.x, p.z - this.me.z) : 0;
    l.forEach((m, i) => {
      const k = (i - (l.length - 1) / 2) * 4;
      this.order(m, kind, p && (k ? this.pf.nearestPassable(p.x + Math.cos(u) * k, p.z - Math.sin(u) * k, "foot") : p));
    });
    this.say(l.length > 1 ? "Squad" : l[0].title, kind === "follow" ? "On you." : kind === "hold" ? "Holding here." : "Moving.");
  }
  order(m, kind, p) {
    m.order = { kind, x: p?.x ?? m.x, z: p?.z ?? m.z, run: false, lead: this.me };
    m.path = [];
    m.pathT = 0;
    m.closing = false;
    m.cover = m.hunt = null;
    m.settle = false;
    m.peekT = -99;
    if (m.role === "sniper") this.request = null;
  }
  /** free to fire, or not; a squad of mixed minds is all let loose first */
  loose() {
    const l = this.ordered;
    if (!l.length) return;
    const on = !l.every((m) => m.free);
    for (const m of l) m.free = on;
    this.say(l.length > 1 ? "Squad" : l[0].title, on ? "Weapons free." : "Holding fire.");
  }
  /** over a low wall */
  hop(m) {
    if (m.vault || m.stance === 2) return;
    const s = Math.sin(m.yaw), c = Math.cos(m.yaw);
    const b = this.map.terrain.insideBox(m.x + s * 0.75, m.z + c * 0.75, 0.15);
    if (!b || b.h > 1.5 || b.kind === "house" || b.kind === "tower") return;
    for (let d = 1; d < 3.4; d += 0.25) {
      const x = m.x + s * d, z = m.z + c * d;
      if (!this.map.terrain.insideBox(x, z, 0.35)) {
        m.vault = { t: 0, x0: m.x, z0: m.z, x1: x, z1: z };
        return;
      }
    }
  }
  // ---- everyone ----
  move(m, vx, vz, dt) {
    if (m.vault || m.perch) {
      m.speed = 0;
      return;
    }
    const t = this.map.terrain, want = Math.hypot(vx, vz);
    if (want > 0.01) {
      const f = Math.max(0.25, t.speedFactor(m.x, m.z, vx / want, vz / want, "foot", 0.55));
      vx *= f;
      vz *= f;
    }
    const k = 1 - Math.exp(-dt * 9);
    m.vx += (vx - m.vx) * k;
    m.vz += (vz - m.vz) * k;
    if (Math.hypot(m.vx, m.vz) < 0.02) m.vx = m.vz = 0;
    if (!m.vx && !m.vz) {
      m.speed = 0;
      return;
    }
    const y0 = this.space.y(m.x, m.z), ok = (x, z) => {
      if (!t.inBounds(x, z, 4)) return false;
      const d = Math.hypot(x - m.x, z - m.z) || 1, a = (this.space.y(m.x + (x - m.x) / d * 0.8, m.z + (z - m.z) / d * 0.8) - y0) / 0.8;
      return a < 1.25 && a > -2.2;
    };
    const ox = m.x, oz = m.z, nx = m.x + m.vx * dt, nz = m.z + m.vz * dt;
    if (ok(nx, nz)) {
      m.x = nx;
      m.z = nz;
    } else if (ok(nx, m.z)) m.x = nx;
    else if (ok(m.x, nz)) m.z = nz;
    this.space.push(m, 0.32);
    for (const t2 of this.trucks) t2.push(m);
    m.speed = Math.hypot(m.x - ox, m.z - oz) / dt;
    if (m.speed > 0.4) m.way = Math.atan2(m.x - ox, m.z - oz);
    m.phase += m.speed * dt / (m.speed > 3 ? 1.25 : 0.72) * Math.PI;
    const q = Math.floor(m.phase / Math.PI);
    if (q !== m.steps) {
      m.steps = q;
      if (m.low < 1.6) this.emit({ type: "step", x: m.x, y: m.y, z: m.z, mine: m === this.me, k: m.speed });
      if (m.squad) hear(this, m.x, m.z, m.speed > 3 ? 38 : m.low > 1.5 ? 3 : m.low > 0.5 ? 6 : 14, 0, m.speed > 3 ? 4 : 2);
    }
  }
  /** walk a route to (x, z); true when there */
  go(m, x, z, v, dt, near2 = 1) {
    if (Math.hypot(x - m.x, z - m.z) < near2) {
      m.path = [];
      this.move(m, 0, 0, dt);
      return true;
    }
    const e = m.path[m.path.length - 1];
    m.pathT -= dt;
    if (!e || Math.hypot(e.x - x, e.z - z) > 3 && m.pathT <= 0) {
      m.path = this.pf.find(m.x, m.z, x, z, "foot");
      m.path.push({ x, z });
      m.pathT = 1.2;
      m.stuckT = 0;
    }
    let w = m.path[0];
    while (m.path.length > 1 && Math.hypot(w.x - m.x, w.z - m.z) < 1.1) {
      m.path.shift();
      w = m.path[0];
    }
    const dx = w.x - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz) || 1;
    this.move(m, dx / d * v, dz / d * v, dt);
    if (m.speed < v * 0.15) {
      m.stuckT += dt;
      if (m.stuckT > 1.5) {
        m.stuckT = 0;
        if (m.path.length > 1) m.path.shift();
        else {
          m.path = [];
          return true;
        }
        const a = this.rng.next() * 6.28;
        m.x += Math.sin(a) * 0.25;
        m.z += Math.cos(a) * 0.25;
        this.space.push(m, 0.32);
      }
    } else m.stuckT = 0;
    if (!m.aim) m.yaw += angleDiff(m.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6);
    return false;
  }
  live(m, dt) {
    if (!m.alive) {
      m.deadT += dt;
      return;
    }
    m.low += clamp(m.stance - m.low, -dt * (m.low > 1 ? 1.1 : 2.4), dt * (m.low > 1 ? 1.4 : 2.6));
    m.aimK += clamp((m.aim ? 1 : 0) - m.aimK, -dt * 5, dt * 4.5);
    m.cycleT = Math.max(0, m.cycleT - dt);
    m.kick = Math.max(0, m.kick - dt * 5);
    m.suppressed = Math.max(0, m.suppressed - dt * 0.35);
    if (m.reloadT) {
      m.reloadT -= dt;
      if (m.reloadT <= 0) {
        m.reloadT = 0;
        m.mag = m.weapon.mag;
        m.spare--;
      }
    }
    m.wind = clamp(m.wind + (m.speed > 3 ? -9 : m.speed > 1.6 ? 1 : 7) * dt, 0, 100);
    if (m.bandageT) {
      m.bandageT -= dt;
      if (m.bandageT <= 0) {
        m.bandageT = 0;
        m.bandages--;
        m.bleed = 0;
        m.hp = Math.min(100, Math.max(m.hp, 55) + 10);
      }
    }
    if (m.bleed) {
      m.hp -= m.bleed * dt;
      if (m.hp <= 0) this.kill(m, m.fallYaw);
    }
    if (m.vault) {
      const v = m.vault;
      v.t += dt / 1.1;
      if (v.t >= 1) {
        m.x = v.x1;
        m.z = v.z1;
        m.vault = null;
      } else {
        m.x = v.x0 + (v.x1 - v.x0) * v.t;
        m.z = v.z0 + (v.z1 - v.z0) * v.t;
      }
    }
    const y = this.space.walkY(m.x, m.z) + (m.vault ? Math.sin(m.vault.t * Math.PI) * 0.75 : 0);
    m.y += (y - m.y) * Math.min(1, dt * 16);
  }
  // ---- bullets ----
  fire(m, yaw, pitch2, aimAt = null, exact = false) {
    const w = m.weapon, e = m.eye(), z = exact ? 0 : zero(w) + m.dialUp, r = exact ? 0 : m.dialRight;
    const d = aimDir(yaw - r + this.rng.gauss() * w.spread, pitch2 + z + this.rng.gauss() * w.spread), v = w.mv * (1 + this.rng.gauss() * 3e-3);
    m.mag--;
    m.cycleT = w.cycle;
    m.kick = 1;
    m.shotT = this.time;
    this.bullets.push({ x: e.x, y: e.y - SIGHT, z: e.z, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, px: e.x, py: e.y, pz: e.z, ox: e.x, oz: e.z, by: m, w, t: 0, aimAt, best: null, passed: /* @__PURE__ */ new Set([m]), tracer: !m.squad && m.mag % 4 === 0 });
    this.emit({ type: "shot", x: e.x + d[0] * 1.1, y: e.y + d[1] * 1.1 - 0.06, z: e.z + d[2] * 1.1, w: w.id, mine: m === this.me });
    if (w.id === "rifle") this.emit({ type: "bolt", x: e.x, y: e.y, z: e.z, mine: m === this.me });
    if (m.squad) {
      this.stats.shots++;
      hear(this, m.x, m.z, w.heard, w.placed, 1);
      startle(this, m.x, m.z, 70);
      alarmed(this, m.x, m.z, 90);
      if (this.setup.light !== "day") {
        for (const g of this.guards) if (g.alive && Math.hypot(g.x - m.x, g.z - m.z) < 160 && Math.abs(angleDiff(g.yaw, Math.atan2(m.x - g.x, m.z - g.z))) < 0.9 && this.sees(g, e) > 0.2) raise(this, g, m, 6);
      }
    }
  }
  flight(dt) {
    const out = [];
    for (const b of this.bullets) {
      let live2 = true;
      for (let s = 0; s < 4 && live2; s++) {
        const p = { x: b.x, y: b.y, z: b.z }, v = this.windAt(p);
        fly(b, b.w.bc, dt / 4, v.x, v.z);
        b.t += dt / 4;
        const h = this.space.ray(p.x, p.y, p.z, b.x, b.y, b.z, true);
        let end = h ? h.t : 1, struck = null, part = "";
        for (const m of this.all()) {
          if (m === b.by || !m.alive) continue;
          const mx = m.x - p.x, mz = m.z - p.z, L = Math.hypot(b.x - p.x, b.z - p.z);
          if (Math.hypot(mx, mz) > L + 45) continue;
          for (const q of m.parts()) {
            const a = approach(p, b, q.a, q.b);
            if (a.d < q.r && a.t <= end) {
              end = a.t;
              struck = m;
              part = q.part;
            }
          }
          if (!b.passed.has(m)) {
            const a = approach(p, b, m.chest(), m.chest());
            if (a.d < 40 && (a.t < 1 || a.d < 1.5)) {
              b.passed.add(m);
              this.whip(b, m, a.d);
            }
          }
        }
        let beast = null;
        for (const q of this.beasts) if (q.alive && Math.abs(q.x - p.x) < 20 && Math.abs(q.z - p.z) < 20) {
          const s2 = q.body(), a = approach(p, b, s2.a, s2.b);
          if (a.d < s2.r && a.t <= end) {
            end = a.t;
            struck = null;
            beast = q;
          }
        }
        const metal = this.trucks.map((t) => ({ t, k: t.struck(p, b) })).find((o) => o.k && o.k.t <= end);
        if (metal) {
          end = metal.k.t;
          struck = null;
          beast = null;
          metal.t.hit(b.w.damage, metal.k.f);
          live2 = false;
          this.emit({ type: "spark", x: p.x + (b.x - p.x) * end, y: p.y + (b.y - p.y) * end, z: p.z + (b.z - p.z) * end });
          if (b.by.squad) {
            for (const g of metal.t.crew) if (g.alive) {
              g.brain.nerve += 1;
              hear(this, g.x, g.z, 1, 0, 1, { x: b.ox, z: b.oz });
            }
          }
        }
        if (b.aimAt) {
          const t = b.aimAt.man?.alive ? b.aimAt.man.chest() : b.aimAt.p, a = approach(p, b, t, t);
          if (!b.best || a.d < b.best.d) {
            const x = p.x + (b.x - p.x) * a.t, y = p.y + (b.y - p.y) * a.t, z = p.z + (b.z - p.z) * a.t, dx = t.x - b.ox, dz = t.z - b.oz, R = Math.hypot(dx, dz);
            b.best = { d: a.d, up: y - t.y, right: (-(x - t.x) * dz + (z - t.z) * dx) / R, range: R };
          }
        }
        if (beast) {
          live2 = false;
          const x = p.x + (b.x - p.x) * end, z = p.z + (b.z - p.z) * end;
          beast.kill(Math.atan2(b.vx, b.vz));
          this.emit({ type: "blood", x, y: p.y + (b.y - p.y) * end, z });
          startle(this, x, z, 25);
          alarmed(this, x, z, 25);
        } else if (struck) {
          live2 = false;
          const x = p.x + (b.x - p.x) * end, y = p.y + (b.y - p.y) * end, z = p.z + (b.z - p.z) * end;
          this.wound(struck, b, part);
          this.emit({ type: "blood", x, y, z });
        } else if (h && !metal) {
          live2 = false;
          this.emit({ type: h.kind === "ground" ? "dust" : "spark", x: h.x, y: h.y, z: h.z, k: b.w.id === "rifle" ? 1.6 : 1 });
          if (b.by.squad) {
            for (const g of this.guards) if (g.alive && Math.hypot(g.x - h.x, g.z - h.z) < 9) {
              g.brain.nerve += 1;
              g.suppressed = Math.min(1.5, g.suppressed + 0.4);
              hear(this, g.x, g.z, 1, 0, 1);
            }
          }
          if (!b.by.squad) {
            for (const m of this.squad) if (Math.hypot(m.x - h.x, m.z - h.z) < 5) m.suppressed = Math.min(1.5, m.suppressed + 0.3);
          }
        }
        if (!this.map.terrain.inBounds(b.x, b.z) || b.t > 5) live2 = false;
      }
      b.px += (b.x - b.px) * 0.5;
      b.py += (b.y - b.py) * 0.5;
      b.pz += (b.z - b.pz) * 0.5;
      if (live2) out.push(b);
      else if (b.by.role === "sniper") this.splash(b);
    }
    this.bullets = out;
  }
  /** a bullet goes close by: the snap of it warns men who heard no shot, but says little of where it came from */
  whip(b, m, d) {
    if (supersonic(b) && (m === this.me || d < 25)) this.emit({ type: "crack", x: m.x, y: m.y + 1.5, z: m.z, mine: m === this.me, k: 1 - d / 40 });
    if (!b.by.squad) {
      if (m.squad && d < 8) {
        note(this, b.by);
        m.dangerT = this.time;
        if (d < 4) m.suppressed = Math.min(1.5, m.suppressed + 0.35);
      }
      return;
    }
    if (m.role === "guard" && supersonic(b) && d < 28) {
      m.brain.nerve += d < 5 ? 1 : 0.4;
      if (d < 6) m.suppressed = Math.min(1.5, m.suppressed + 0.6);
      hear(this, m.x, m.z, 1, 0, 1, { x: b.ox, z: b.oz });
    }
  }
  /** the spotter calls the fall of shot */
  splash(b) {
    const s = this.man("spotter"), hit = b.aimAt?.man && !b.aimAt.man.alive;
    if (!s?.alive || !b.aimAt || !b.best) return;
    if (this.sees(s, b.aimAt.p) < 0.1) return;
    if (hit || b.best.d < 0.2) {
      this.later(hit ? "Hit. He's down." : "Hit.");
      return;
    }
    const m = (v) => Math.abs(v / b.best.range * 1e3), u = m(b.best.up), r = m(b.best.right), w = [];
    if (u > 0.12) w.push(`${u.toFixed(1)} ${b.best.up > 0 ? "high" : "low"}`);
    if (r > 0.12) w.push(`${r.toFixed(1)} ${b.best.right > 0 ? "right" : "left"}`);
    this.later(`Miss. ${w.length ? w.join(", ") + "." : "Just off him."}`);
  }
  later(text2) {
    if (this.time - this.saidT > 0.5) {
      this.saidT = this.time;
      this.say("Spotter", text2);
    }
  }
  wound(m, b, part) {
    const v = Math.hypot(b.vx, b.vy, b.vz) / b.w.mv, dmg = b.w.damage * (0.55 + 0.45 * v) * (part === "head" ? 4 : part === "legs" ? 0.65 : m.squad ? 0.8 : 1.1);
    const again = this.time - m.hitT < 5;
    if (m.civ && b.by.squad) m.civ.hurt = true;
    m.hp -= dmg;
    m.hitT = m.dangerT = this.time;
    if (m.squad) note(this, b.by);
    m.fallYaw = Math.atan2(b.vx, b.vz);
    this.emit({ type: "hurt", x: m.x, y: m.y + 1, z: m.z, mine: m === this.me });
    if (b.by.squad && m.role === "guard") {
      this.stats.hits++;
      this.stats.longest = Math.max(this.stats.longest, Math.hypot(m.x - b.ox, m.z - b.oz));
    }
    if (m.hp <= 0) this.kill(m, m.fallYaw);
    else {
      m.bleed += m.squad ? 0.9 : 2;
      if (m.role === "guard") {
        m.suppressed = 1.5;
        m.brain.track = 0;
        raise(this, m, b.by, 40);
      } else if (m.civ) alarmed(this, m.x, m.z, 5);
      else if (m !== this.me && !again) this.say(m.title, "I'm hit!");
    }
  }
  kill(m, yaw) {
    if (!m.alive) return;
    m.alive = false;
    m.deadT = 0;
    m.fallYaw = yaw;
    m.hp = 0;
    m.aim = false;
    if (m.perch) {
      m.perch = 0;
      const c = Math.floor(yaw * 2) / 2;
      m.x += Math.sin(c) * 3.6;
      m.z += Math.cos(c) * 3.6;
      this.space.push(m, 0.4);
      m.y = this.space.walkY(m.x, m.z);
    }
    if (m.role === "guard") this.stats.down++;
    if (m.civ?.hurt) this.stats.civilians++;
    if (m.squad) this.say("", `${m.name} is dead.`, "info");
    if (m.role === "airman") this.end(false, "One of the airmen has been killed. There is nobody left to rescue him for.");
  }
  // ---- the spotter's work ----
  /** F: ask your spotter for the range (and, as the sniper, the wind); as the spotter, lase it yourself */
  ask() {
    const m = this.me, a = this.sights(m), e = m.eye(), sp = this.man("spotter"), sn = this.man("sniper"), g = this.under(m, a, 8e-3);
    let p;
    if (g) p = g.chest();
    else {
      const d = aimDir(a.yaw, a.pitch), h = this.space.ray(e.x, e.y, e.z, e.x + d[0] * 1700, e.y + d[1] * 1700, e.z + d[2] * 1700);
      if (!h) {
        this.say("", "Nothing there to range on.", "info");
        return;
      }
      p = { x: h.x, y: h.y + 0.05, z: h.z };
    }
    if (!sp?.alive) {
      this.say("", "Your spotter is dead. Judge it by the reticle: a standing man is about 1.7 m tall.", "info");
      return;
    }
    if (m !== sp) {
      if (Math.hypot(sp.x - m.x, sp.z - m.z) > 20) {
        this.say("", "Your spotter is too far away to work with you.", "info");
        return;
      }
      const s2 = peek(this, sp, { ...p, y: p.y + 0.3 }, 0.08);
      if (s2 !== null) {
        sp.peekS = s2;
        sp.peekT = this.time + 8;
      } else {
        this.say("Spotter", "I can't see that from here.");
        return;
      }
    }
    const from = m === sp && sn?.alive ? sn.eye() : e, gun = (sn ?? m).weapon, D3 = Math.hypot(p.x - from.x, p.z - from.z);
    const here = this.windAt(sp.eye()), there = this.windAt(p), err = 1 + this.rng.gauss() * 0.14, u = { x: (p.x - from.x) / D3, z: (p.z - from.z) / D3 };
    if (m.role === "spotter") this.windCall = Math.round((-here.x * u.z + here.z * u.x) * 2) / 2;
    const est = { x: (here.x * 0.55 + there.x * 0.45) * err, z: (here.z * 0.55 + there.z * 0.45) * err }, s = solve(gun, from, p, () => m.role === "spotter" ? this.across(from, p, this.windCall) : est);
    const call = { range: Math.hypot(D3, p.y - from.y), up: (s.up - zero(gun)) * 1e3, wind: s.right * 1e3, man: g, p, t: this.time };
    if (m.role === "spotter") {
      this.call = call;
      this.emit({ type: "click", x: m.x, y: m.y, z: m.z, mine: true });
      return;
    }
    if (m.role !== "sniper") {
      this.pending = { t: this.time + 1.7, call: null, text: `${Math.round(call.range)} metres.` };
      return;
    }
    const W2 = Math.abs(call.wind), text2 = `${Math.round(call.range)} metres. Up ${call.up.toFixed(1)}. ${W2 < 0.1 ? "No wind to speak of." : `Wind from the ${call.wind < 0 ? "left, hold left" : "right, hold right"} ${W2.toFixed(1)}.`}`;
    this.pending = { t: this.time + 1.7, call, text: text2 };
  }
  across(from, p, v) {
    const D3 = Math.hypot(p.x - from.x, p.z - from.z) || 1;
    return { x: -(p.z - from.z) / D3 * v, z: (p.x - from.x) / D3 * v };
  }
  /** the spotter corrects his reading of the wind, and the solution with it */
  adjust(d) {
    this.windCall = clamp(this.windCall + d, -15, 15);
    const c = this.call, s0 = this.man("sniper");
    if (!c || !s0?.alive) return;
    const e = s0.eye(), s = solve(s0.weapon, e, c.p, () => this.across(e, c.p, this.windCall));
    c.wind = s.right * 1e3;
    c.up = (s.up - zero(s0.weapon)) * 1e3;
    c.t = this.time;
  }
  /** as the spotter: tell the sniper to fire on the last target you ranged */
  send() {
    const s = this.man("sniper");
    if (!s?.alive) {
      this.say("", "Your sniper is dead.", "info");
      return;
    }
    if (!this.call || this.time - this.call.t > 60) {
      this.say("Sniper", "Give me a target first.");
      return;
    }
    if (Math.hypot(s.x - this.me.x, s.z - this.me.z) > 20) {
      this.say("", "Your sniper is too far away to work with you.", "info");
      return;
    }
    if (this.request) return;
    if (!s.mag) {
      this.reload(s);
      this.say("Sniper", "Reloading.");
      return;
    }
    const p = this.call.man?.alive ? this.call.man.chest() : this.call.p;
    if (peek(this, s, { ...p, y: p.y + 0.2 }, 0.08) === null) {
      this.say("Sniper", "No line to him from here.");
      return;
    }
    this.say("Sniper", "Sending.");
    this.request = { call: this.call, t: this.time + 1.6 + this.rng.next() * 1.2 };
    if (s.order.kind === "follow") s.order = { ...s.order, kind: "hold", x: s.x, z: s.z };
  }
  // ---- the mission ----
  /** the player is never told of it, only hears and sees what follows (owner's decision). The alarm goes up all over the place; the radio starts calling for help */
  alarm() {
    if (this.alarmT >= 0) return;
    this.alarmT = this.time;
    this.radioT = this.time;
    const y = this.map.yard;
    this.emit({ type: "shout", x: y.x, y: this.space.y(y.x, y.z) + 1, z: y.z });
  }
  mission(dt) {
    const T = (id) => this.tasks.find((t) => t.id === id) ?? { done: true }, plan = this.setup.plan, leader = this.guards[0], radio = this.guards[1];
    const o = this.optic;
    if (!T("confirm").done && o && o.mag >= 4) {
      const ok = (plan ? [leader, radio].filter((g) => g.alive) : this.airmen).some((a) => {
        const c = a.chest(), dx = c.x - o.from.x, dz = c.z - o.from.z, d = Math.hypot(dx, dz);
        return Math.hypot(angleDiff(o.yaw, Math.atan2(dx, dz)), Math.atan2(c.y - o.from.y, d) - o.pitch) < Math.min(0.03, 0.35 / o.mag) && this.space.sight(o.from.x, o.from.y, o.from.z, c.x, c.y + 0.2, c.z) > 0.2;
      });
      this.confirmT = ok ? this.confirmT + dt : 0;
      if (this.confirmT > 2) {
        T("confirm").done = true;
        this.say(this.me.title, plan ? `That's them. They're ${this.map.at}.` : "Eyes on both airmen, sitting against the house wall. They're alive.");
      }
    }
    if (plan && (!leader.alive || !radio.alive)) T("confirm").done = true;
    if (!leader.alive && !T("leader").done) {
      T("leader").done = true;
      this.say("", "The commander is dead.", "info");
    }
    if (!radio.alive && !T("radio").done) {
      T("radio").done = true;
      this.say("", "The radio operator is dead.", "info");
    }
    if (this.radioT >= 0 && radio.alive && !this.reinforced && this.time - this.radioT > 90) {
      this.reinforced = true;
      const q = this.map.reinforce, last2 = this.guards.find((g) => g.brain.last)?.brain.last ?? this.map.yard;
      for (let i = 0; i < 6; i++) {
        const p = this.pf.nearestPassable(q.x + i % 3 * 3, q.z + Math.floor(i / 3) * 3, "foot"), m = new Man("guard", "Reinforcement", p.x, p.z, "ak", { name: "Reinforcement", role: "patrol", route: [this.map.yard, p], wait: [10, 20] });
        m.brain = new Brain();
        m.brain.mood = "search";
        m.brain.moodT = this.time;
        m.brain.wary = true;
        m.brain.last = { ...last2 };
        m.brain.lastT = this.time;
        m.y = this.space.walkY(m.x, m.z);
        this.guards.push(m);
      }
    }
    if (!this.squad.some((m) => m.alive)) {
      this.end(false, plan ? "All your men are dead, and the band carries on." : "All your men are dead. The airmen will have to wait for somebody else.");
      return;
    }
    const main = T("confirm").done && T("leader").done && T("radio").done, alive = this.squad.filter((m) => m.alive);
    if (main && alive.every((m) => Math.hypot(m.x - this.drop.rv.x, m.z - this.drop.rv.z) < 35)) {
      const all = alive.length === this.squad.length;
      T("out").done = all;
      if (plan) this.end(true, `The band has lost its commander and its radio, ${all ? "and all your men are out." : "but not all of your men came back."}`);
      else this.end(true, all ? "The band has lost its commander and its radio, the airmen are found, and all your men are out. The way is clear for the rescue." : "The way is clear for the rescue, but not all of your men came back.");
    }
  }
  end(won, text2) {
    if (!this.result) this.result = { won, text: text2 };
  }
};

// src/sim/plan.ts
var D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var way = (l, from) => {
  let n = 0, p = from;
  for (const q of l) {
    n += D(p, q);
    p = q;
  }
  return n;
};
var pick = (r, l) => l[Math.floor(r.next() * l.length) % l.length];
var shuffle = (r, l) => {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(r.next() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};
var COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function whereabouts(m, p) {
  const L = m.landmarks, K = [["the Old Fort", L.fort], ["the gorge", L.gorge], ["the hamlet", L.village], ["the Gun Knoll", L.gunHill], ["the col", L.flankCol], ["the long ridge", L.ridge], ["the western heights", L.westHeights], ["the east crags", L.snipeEast]];
  K.sort((a, b) => D(a[1], p) - D(b[1], p));
  const [n, q] = K[0], d = D(q, p);
  if (d < 60) return `close by ${n}`;
  return `about ${Math.max(100, Math.round(d / 50) * 50)} m ${COMPASS[Math.round(Math.atan2(p.x - q.x, q.z - p.z) / (Math.PI / 4) + 8) % 8]} of ${n}`;
}
var overlooked = (g, c, p) => [[0, 0], [13, 0], [-13, 0], [0, 13], [0, -13]].some(([x, z]) => g.space.sight(c.x + x, g.space.y(c.x + x, c.z + z) + 2.5, c.z + z, p.x, g.space.y(p.x, p.z) + 1.6, p.z) > 0.1);
function level(g, p) {
  let lo = 1e9, hi = -1e9;
  for (let a = 0; a < 12; a++) for (const r of [6, 12]) {
    const y = g.space.y(p.x + Math.cos(a * 0.5236) * r, p.z + Math.sin(a * 0.5236) * r);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return hi - lo < 2.8 && !g.map.terrain.insideBox(p.x, p.z, 11) && !g.map.terrain.trees.some((t) => t.h > 1.5 && D(t, p) < 14);
}
function post(role, name, s, wait, sweep = 0.9) {
  return { name, role, route: [s.p], face: s.face, sweep: s.sweep ?? sweep, wait, perch: s.perch, sit: s.sit, keep: s.keep ?? !!s.perch };
}
function round(g, r, c, near2, far, n) {
  const out = [], a0 = r.next() * 6.28, turn4 = r.chance(0.5) ? 1 : -1;
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const a = a0 + turn4 * (out.length * 1.1 + r.next() * 0.5), d = r.range(near2, far), q = { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d };
    if (!g.map.terrain.inBounds(q.x, q.z, 20)) continue;
    const p = g.pf.nearestPassable(q.x, q.z, "foot"), from = out[out.length - 1] ?? c;
    if (D(p, q) > 25 || !g.pf.connected(c.x, c.z, p.x, p.z, "foot")) continue;
    const l = g.pf.find(from.x, from.z, p.x, p.z, "foot");
    if (l.length && way(l, from) < D(from, p) * 1.9 + 30) out.push({ x: p.x, z: p.z });
  }
  return out;
}
function getDown(c, end) {
  const s = end === "north" ? 1 : -1;
  let best = { x: trackX(-580 * s), z: -580 * s };
  for (let z = -580 * s; Math.abs(z) <= 580; z += 6 * s) {
    const p = { x: trackX(z), z };
    if (D(p, c) < 215) break;
    if (D(p, c) < D(best, c)) best = p;
  }
  return best;
}
function drawPlan(g, seed, want = "any") {
  for (let k = 0; k < 80; k++) {
    const p = attempt(g, new Rng(seed + k * 7919), want);
    if (p) return p;
  }
  throw new Error("no fair mission could be drawn");
}
function attempt(g, r, want) {
  const id = want === "any" ? pick(r, PLACE_IDS) : want, S3 = PLACES[id], t = g.map.terrain;
  const other = r.chance(0.4) ? pick(r, PLACE_IDS.filter((i) => i !== id)) : null, O = other && PLACES[other];
  const set2 = pick(r, S3.radio), posts = [{ name: "The commander", role: "leader", route: pick(r, S3.leader), wait: [9, 20] }, { ...post("radio", "The radio operator", set2, [20, 40], 0.5), sit: true }];
  for (const s of S3.idle.slice(0, r.chance(0.5) ? 2 : 1)) posts.push(post("yard", s.sit ? "Man by the fire" : "Man in the yard", s, [12, 26], 0.7));
  for (const s of shuffle(r, S3.sentries).slice(0, 3 + Math.floor(r.next() * 4))) posts.push(post("sentry", s.perch ? "Tower sentry" : "Sentry", s, [6, 13]));
  const pairs = r.chance(0.6) ? 2 : 1;
  const ways = S3.paths && shuffle(r, S3.paths()).map((l) => {
    const k = Math.floor(r.next() * l.length / 3);
    return (r.chance(0.5) ? l.slice(k) : l.slice(0, l.length - k)).map((p) => ({ x: p.x, z: p.z }));
  });
  for (let i = 0; i < pairs; i++) {
    const l = ways ? ways[i] : i ? round(g, r, S3.yard, 120, 230, 3) : round(g, r, S3.yard, 50, 110, 4);
    if (l.length < 2) return null;
    const name = i ? "Far patrol" : "Near patrol";
    posts.push({ name, role: "patrol", route: l, wait: [4, 14] }, { name, role: "patrol", route: l.map((p) => ({ x: p.x + 1.6, z: p.z + 1.4 })), wait: [4, 14] });
  }
  const men = posts.length;
  if (O) {
    posts.push(post("yard", "Man by the fire", O.idle[0], [12, 26], 0.7));
    for (const s of shuffle(r, O.sentries).slice(0, 2)) posts.push(post("sentry", s.perch ? "Tower sentry" : "Sentry", s, [6, 13]));
  }
  const free = (p) => t.inBounds(p.x, p.z, 45) && g.pf.isPassable(p.x, p.z, "foot") && g.pf.connected(p.x, p.z, S3.yard.x, S3.yard.z, "foot");
  const hidden = (p) => !overlooked(g, S3.c, p) && !(O && overlooked(g, O.c, p));
  let start = null, out = null;
  for (let k = 0; k < 900 && !start; k++) {
    const p = { x: r.range(-750, 750), z: r.range(-550, 550) }, d = D(p, S3.c);
    if (d < 450 || d > 800 || O && D(p, O.c) < 330 || !free(p) || t.slopeAt(p.x, p.z) > 0.4) continue;
    if (posts.some((q) => q.route.some((a) => D(a, p) < 260)) || !hidden(p)) continue;
    const l = g.pf.find(p.x, p.z, S3.yard.x, S3.yard.z, "foot");
    if (l.length && way(l, p) < 1300) start = p;
  }
  for (let k = 0; k < 900 && start && !out; k++) {
    const p = { x: r.range(-750, 750), z: r.range(-550, 550) }, d = D(p, S3.c);
    if (d < 200 || d > 560 || D(p, start) < 170 || O && D(p, O.c) < 200 || !free(p) || !level(g, p) || !hidden(p)) continue;
    const l = g.pf.find(S3.yard.x, S3.yard.z, p.x, p.z, "foot"), n = way(l, S3.yard);
    if (l.length && n > 250 && n < 700) out = p;
  }
  if (!start || !out) return null;
  const said = S3.help.length < 2 ? S3.help[0] : r.chance(0.5) ? "north" : "south", end = S3.help.length > 1 && r.chance(0.25) ? said === "north" ? "south" : "north" : said;
  const lamps = [{ ...S3.fire, up: 0.5, reach: 15, power: 1.5, fire: true }, ...S3.lamps];
  if (O) lamps.push({ ...O.fire, up: 0.5, reach: 15, power: 1.5, fire: true });
  const drop = { name: "Set down", at: start, rv: out, rvName: `the ring on your map, ${whereabouts(g.map, out)}`, text: `You are set down on foot ${whereabouts(g.map, start)}.` };
  const beasts2 = g.map.beasts.filter((h) => D(h.at, PLACES.fort.c) > 40 && D(h.at, start) > 150);
  if (r.chance(0.6)) beasts2.push({ kind: "dog", at: S3.yard, n: 1, roam: 10 });
  const folk = g.map.folk.filter((f) => f.route.every((q) => D(q, start) > 150));
  const crates = [...S3.crates, ...O ? O.crates : []], two = O ? r.chance(0.5) ? [S3.name, O.name] : [O.name, S3.name] : null;
  const trucks2 = r.chance(0.75) ? g.map.trucks.map((q) => D(q.road[0], start) < D(q.road[q.road.length - 1], start) ? { ...q, road: [...q.road].reverse() } : q) : [];
  return {
    place: id,
    other,
    either: two ? `Find out where the band is: ${two[0]}, or ${two[1]}` : "",
    layout: { lamps, posts, airmen: [], mast: { x: set2.p.x - 1, z: set2.p.z - 1.5 }, flag: S3.flag, drops: [drop], reinforce: getDown(S3.c, end), yard: S3.yard, crates, shelter: S3.shelter, at: S3.at, beasts: beasts2, folk, trucks: trucks2 },
    brief: [
      { h: "Your task", t: "Kill the band's commander and its radio operator, then bring all your men out." },
      { h: "Where", t: two ? `They are at one of two places: ${two[0]}, or ${two[1]}. Find out which. A few men hold the other.` : `They are at ${S3.name}${id === "farm" || id === "camp" ? `, ${whereabouts(g.map, S3.c)}` : ""}.` },
      { h: "The way in", t: drop.text },
      { h: "The way out", t: `Make for the ring on your map, ${whereabouts(g.map, out)}.` },
      { h: "The enemy", t: `${men < 11 ? "About ten men" : "A dozen men or more"}, some of them on patrol round about. If the radio operator calls for help, expect it up the road from the ${said}. They have a truck, which may be out on the valley road.` }
    ]
  };
}

// src/render/gl.ts
function createProgram(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Shader error: " + gl.getShaderInfoLog(s) + "\n" + src);
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Link error: " + gl.getProgramInfoLog(p));
  return p;
}
function uniforms(gl, p, names) {
  const o = {};
  for (const n of names) o[n] = gl.getUniformLocation(p, n);
  return o;
}
var MeshBuilder = class {
  /** floats per vertex */
  constructor(stride2) {
    this.stride = stride2;
    this.data = [];
    this.idx = [];
  }
  get count() {
    return this.data.length / this.stride;
  }
  vertex(...v) {
    for (const x of v) this.data.push(x);
    return this.count - 1;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
};
function uploadMesh(gl, mb, attribs, inst) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.data), gl.STATIC_DRAW);
  let off = 0;
  for (const a of attribs) {
    gl.enableVertexAttribArray(a.loc);
    gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, mb.stride * 4, off * 4);
    off += a.size;
  }
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  const big = mb.count > 65535;
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(mb.idx) : new Uint16Array(mb.idx), gl.STATIC_DRAW);
  const mesh = { vao, count: mb.idx.length, indexType: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  if (inst) {
    const reach = [0, 0, 0];
    for (let i = 0; i < mb.data.length; i += mb.stride) for (let k = 0; k < 3; k++) reach[k] = Math.max(reach[k], Math.abs(mb.data[i + k]));
    mesh.reach = reach;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const stride2 = inst.reduce((s, a) => s + a.size, 0);
    let o = 0;
    for (const a of inst) {
      gl.enableVertexAttribArray(a.loc);
      gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, stride2 * 4, o * 4);
      gl.vertexAttribDivisor(a.loc, 1);
      o += a.size;
    }
    mesh.instanceBuf = buf;
    mesh.instanceStride = stride2;
  }
  gl.bindVertexArray(null);
  return mesh;
}
var InstanceData = class {
  constructor(stride2, cap = 256) {
    this.stride = stride2;
    this.n = 0;
    this.arr = new Float32Array(stride2 * cap);
  }
  reset() {
    this.n = 0;
  }
  push() {
    if ((this.n + 1) * this.stride > this.arr.length) {
      const a = new Float32Array(this.arr.length * 2);
      a.set(this.arr);
      this.arr = a;
    }
    return this.n++ * this.stride;
  }
};
function drawInstanced(gl, mesh, data, dynamic = true) {
  if (!data.n) return;
  gl.bindVertexArray(mesh.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.instanceBuf);
  gl.bufferData(gl.ARRAY_BUFFER, data.arr.subarray(0, data.n * data.stride), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, mesh.indexType, 0, data.n);
}

// src/render/shaders.ts
var ATMOS = (
  /* glsl */
  `
uniform vec3 uSun; uniform vec3 uCam;
uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uGndCol;
uniform vec3 uFogSun; uniform vec3 uFogAway; uniform float uFogDen; uniform float uHazeY;
vec3 fogColour(vec3 dir) {
  float s = max(dot(dir, uSun), 0.0);
  float sideways = max(dot(normalize(dir.xz + 1e-4), normalize(uSun.xz)), 0.0);
  return mix(uFogAway, uFogSun, clamp(pow(s, 6.0) * 0.8 + sideways * 0.35, 0.0, 1.0));
}
float fogAmount(vec3 wp) {
  vec3 v = wp - uCam; float d = length(v);
  // base aerial perspective + exponential height haze lying in the valley
  float base = 1.0 - exp(-d * uFogDen);
  float yA = max(uCam.y - uHazeY, 0.0), yB = max(wp.y - uHazeY, 0.0);
  float k = 1.0 / 55.0;
  float dy = yB - yA;
  float integ = abs(dy) < 0.5 ? exp(-yA * k) : (exp(-yA * k) - exp(-yB * k)) / (dy * k);
  float haze = 1.0 - exp(-d * uFogDen * 3.2 * integ);
  return clamp(base + haze * (1.0 - base), 0.0, 0.93);
}
vec3 atmos(vec3 col, vec3 wp) {
  vec3 dir = normalize(wp - uCam);
  return mix(col, fogColour(dir), fogAmount(wp));
}`
);
var LIGHT = (
  /* glsl */
  `
${ATMOS}
uniform mat4 uLightVP, uLightNear; uniform highp sampler2DArrayShadow uShadow; uniform float uTexel; uniform float uShadowOn; // 1: the wide map alone, 2: with the sharp one close to
// lamps, fires and muzzle flashes: place and reach, and strength
uniform vec4 uLamp[6]; uniform float uLampPow[6];
float gSh = 1.0; // the last sun shadow worked out by light(), for highlights
float gLift = 0.0; // more room between a surface and its own shadow (metres), for figures: they cast it as plainer shapes
// one map; the margin against speckling is a few texels, so on the sharp map a shadow begins at the feet. y: how far to trust it
vec2 shadowIn(mat4 m, float layer, vec3 wp, vec3 n) {
  float tx = 2.0 * uTexel / length(vec3(m[0].x, m[1].x, m[2].x)); // metres to a texel
  vec3 c = (m * vec4(wp + n * (tx * 1.6 + 0.015), 1.0)).xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 || c.z > 1.0) return vec2(1.0, 0.0);
  float s = 0.0, z = c.z - (0.02 + tx * 0.8 + gLift) / 1500.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    s += texture(uShadow, vec4(c.xy + vec2(float(i), float(j)) * uTexel * 1.2, layer, z));
  // fade out at the edge of the map
  vec2 e = smoothstep(vec2(0.0), vec2(0.06), c.xy) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - c.xy);
  return vec2(s / 9.0, e.x * e.y);
}
float shadowAt(vec3 wp, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec2 a = uShadowOn > 1.5 ? shadowIn(uLightNear, 1.0, wp, n) : vec2(1.0, 0.0);
  if (a.y >= 1.0) return a.x;
  vec2 b = shadowIn(uLightVP, 0.0, wp, n);
  return mix(mix(1.0, b.x, b.y), a.x, a.y);
}
vec3 light(vec3 base, vec3 n, vec3 wp, float baked) {
  float nd = dot(n, uSun);
  float sh = min(shadowAt(wp, n), baked); gSh = sh;
  float d = max(nd, 0.0) * sh;
  vec3 hemi = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
  // soft wrap light keeps shadowed faces from going dead
  float wrap = max(nd + 0.35, 0.0) / 1.35 * 0.12;
  vec3 col = base * (hemi * (0.75 + 0.25 * sh) + uSunCol * (d + wrap * sh));
  for (int i = 0; i < 6; i++) {
    if (uLampPow[i] <= 0.0) continue;
    vec3 L = uLamp[i].xyz - wp; float dd = length(L), r = uLamp[i].w; if (dd > r) continue;
    float k = 1.0 - dd / r; col += base * vec3(1.0, 0.66, 0.34) * uLampPow[i] * (0.25 + 0.75 * max(dot(n, L / max(dd, 0.05)), 0.0)) * k * k / (1.0 + 0.04 * dd * dd);
  }
  return atmos(col, wp);
}`
);
var SKY_VS = (
  /* glsl */
  `#version 300 es
out vec2 vNdc;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0; vNdc = p; gl_Position = vec4(p, 0.9999, 1.0); }`
);
var SKY_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec2 vNdc; out vec4 o;
uniform mat4 uInvVP; uniform vec3 uZen; uniform float uOvercast; uniform float uCloud; uniform float uStars;
float hs(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
${ATMOS}
void main() {
  vec4 a = uInvVP * vec4(vNdc, -1.0, 1.0), b = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(b.xyz / b.w - a.xyz / a.w);
  vec3 hz = fogColour(dir);
  vec3 zen = uZen;
  float up = clamp(dir.y, 0.0, 1.0);
  vec3 c = mix(hz, zen, pow(up, 0.55));
  float s = max(dot(dir, uSun), 0.0);
  c += uSunCol * (pow(s, 600.0) * 2.0 + pow(s, 24.0) * (uStars > 0.0 ? 0.05 : 0.18));
  if (uStars > 0.0) { // stars, thick in one band, and a hard-edged moon
    vec3 q = dir * 190.0, i = floor(q); float r = hs(i), m = length(fract(q) - 0.5), band = exp(-pow(dot(dir, normalize(vec3(0.5, 0.35, -0.8))), 2.0) * 9.0);
    c += vec3(0.85, 0.9, 1.0) * uStars * step(0.985 - band * 0.016, r) * smoothstep(0.42, 0.0, m) * (0.25 + 0.75 * fract(r * 971.0)) * smoothstep(0.0, 0.2, dir.y) + vec3(0.05, 0.055, 0.07) * band * 0.35 * uStars;
    c = mix(c, vec3(0.95, 0.96, 0.9) * uStars, smoothstep(0.99990, 0.99993, s));
  }
  // a few soft high clouds
  vec2 cp = dir.xz / max(dir.y, 0.05) * 1.3;
  float cl = sin(cp.x * 1.7 + sin(cp.y * 2.3)) * sin(cp.y * 1.1 + cp.x * 0.4);
  c = mix(c, mix(vec3(0.95, 0.9, 0.84) * uCloud, hz, 0.35), smoothstep(0.35, 0.9, cl) * 0.35 * smoothstep(0.02, 0.25, up));
  // overcast (rain, snow): a low grey lid over everything
  c = mix(c, hz * (1.0 + 0.08 * up), uOvercast);
  o = vec4(c, 1.0);
}`
);
var TERRAIN_VS = (
  /* glsl */
  `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in float aSh;
uniform mat4 uVP; uniform float uLower;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out float vSh;
void main() { vNor = aNor; vCol = aCol; vPos = aPos; vSh = aSh; gl_Position = uVP * vec4(aPos - vec3(0.0, uLower, 0.0), 1.0); }`
);
var TERRAIN_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in float vSh; out vec4 o;
${LIGHT}
uniform vec4 uBounds; // minX, minZ, maxX, maxZ
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
// ground textures (owner's choice, Poly Haven CC0, 2026-12-08): dusty loess everywhere, stony gravel on scree,
// stream beds, nullahs and steep slopes. Each is divided by its mean colour, so it adds grain and a little hue
// to the painted ground colours rather than replacing them; mipmaps take it back to the plain colour far off.
uniform sampler2D uDust; uniform sampler2D uGravel; uniform sampler2D uMask;
uniform vec3 uDustMean; uniform vec3 uGravelMean; uniform float uTex;
// rock faces (owner's photo, 2026-12-08) on cliffs and steep slopes
uniform sampler2D uRock; uniform vec3 uRockMean; uniform float uRockOn;
// ground the player's men cannot see lies in shade (sim/sight.ts, a realism setting)
uniform sampler2D uSeen; uniform vec3 uSeenK; // on (0..1), grid size over field size in x and z
void main() {
  vec3 n = normalize(vNor);
  // broad painterly mottling + fine grit; steep faces get vertical streaks
  float broad = vn(vPos.xz * 0.045) * 0.6 + vn(vPos.xz * 0.11) * 0.4;
  float grit = vn(vPos.xz * 0.9) * 0.55 + vn(vPos.xz * 3.1) * 0.45;
  float steep = 1.0 - n.y;
  float streak = vn(vec2(vPos.x * 0.25 + vPos.z * 0.25, vPos.y * 0.04)) * steep;
  float pebble = smoothstep(0.82, 0.9, vn(vPos.xz * 1.7 + 13.0)) * 0.12;
  float proc = 1.0 - uTex;
  vec3 c = vCol * (0.8 + 0.22 * broad + (0.2 * grit - pebble) * proc + 0.11 * uTex - 0.12 * streak);
  c = mix(c, c * vec3(1.06, 0.97, 0.88), smoothstep(0.45, 0.75, broad) * 0.5);
  if (uTex > 0.0) {
    vec2 mUV = (vPos.xz - uBounds.xy) / (uBounds.zw - uBounds.xy);
    float rock = max(texture(uMask, mUV).r, smoothstep(0.3, 0.65, steep));
    vec3 dust = mix(texture(uDust, vPos.xz / 5.0).rgb, texture(uDust, vPos.xz / 29.0 + 0.37).rgb, 0.45) / uDustMean;
    // on steep faces the gravel is also laid along the slope so it is not smeared into streaks
    vec2 side = vec2(vPos.x + vPos.z, vPos.y * 1.4);
    vec3 gFlat = mix(texture(uGravel, vPos.xz / 3.5).rgb, texture(uGravel, vPos.xz / 17.0 + 0.61).rgb, 0.4);
    vec3 gSide = mix(texture(uGravel, side / 3.5).rgb, texture(uGravel, side / 17.0 + 0.61).rgb, 0.4);
    vec3 grav = mix(gFlat, gSide, smoothstep(0.35, 0.7, steep)) / uGravelMean;
    // the dust photo is soft, so its grain is drawn out; the gravel a little
    dust = 1.0 + (dust - 1.0) * 2.2; grav = 1.0 + (grav - 1.0) * 1.25;
    vec3 det = mix(dust, grav, clamp(rock, 0.0, 1.0));
    if (uRockOn > 0.5) {
      // laid along the slope (both horizontal axes) and blended by the face's direction, at two scales
      vec2 sa = vec2(vPos.x, vPos.y * 1.2), sb = vec2(vPos.z, vPos.y * 1.2);
      float wx = abs(n.x) / (abs(n.x) + abs(n.z) + 1e-4);
      vec3 rA = mix(texture(uRock, sb / 9.0).rgb, texture(uRock, sb / 37.0 + 0.23).rgb, 0.4);
      vec3 rB = mix(texture(uRock, sa / 9.0).rgb, texture(uRock, sa / 37.0 + 0.23).rgb, 0.4);
      vec3 rk = mix(rB, rA, wx) / uRockMean;
      rk = 1.0 + (rk - 1.0) * 1.7;
      det = mix(det, rk, smoothstep(0.12, 0.3, steep)); // about 28\xB0 to 46\xB0
    }
    float d = length(uCam - vPos);
    c *= mix(vec3(1.0), det, uTex * mix(1.0, 0.6, smoothstep(150.0, 900.0, d)));
  }
  vec3 col = light(c, n, vPos, vSh);
  if (uSeenK.x > 0.0) {
    vec2 sUV = (vPos.xz - uBounds.xy) / (uBounds.zw - uBounds.xy);
    if (min(sUV.x, sUV.y) > 0.0 && max(sUV.x, sUV.y) < 1.0) {
      float hid = (1.0 - smoothstep(0.15, 0.85, texture(uSeen, sUV * uSeenK.yz).r)) * uSeenK.x;
      col = mix(col, mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.6) * vec3(0.66, 0.68, 0.74), hid);
    }
  }
  // beyond the field the light cools a little, by degrees (a hard step at the edge drew the map as a slab, 2026-12-22)
  vec2 outside = max(max(uBounds.xy - vPos.xz, vPos.xz - uBounds.zw), vec2(0.0));
  col = mix(col, col * vec3(0.86, 0.85, 0.9), 0.6 * smoothstep(0.0, 420.0, length(outside)));
  o = vec4(col, 1.0);
}`
);
var PROP_VS = (
  /* glsl */
  `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol;
layout(location=4) in vec3 iPos; layout(location=5) in float iYaw; layout(location=6) in vec3 iScale; layout(location=7) in vec3 iTint;
uniform mat4 uVP;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out float vY;
void main() {
  float c = cos(iYaw), s = sin(iYaw);
  vec3 p = aPos * iScale;
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos;
  vNor = normalize(vec3(aNor.x * c + aNor.z * s, aNor.y, -aNor.x * s + aNor.z * c));
  vCol = aCol * iTint; vPos = wp; vY = aPos.y;
  gl_Position = uVP * vec4(wp, 1.0);
}`
);
var PROP_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in float vY; out vec4 o;
uniform float uAlpha;
// optional photographic detail (mud plaster on houses and walls, rock on boulders), projected from the three
// axes by the surface normal and divided by its mean colour, so it adds grain to the prop's own colour
uniform sampler2D uDet; uniform vec3 uDetMean; uniform float uDetOn; uniform float uDetScale; uniform float uDetGain;
${LIGHT}
void main() {
  // contact darkening near the ground (cheap ambient occlusion)
  float ao = mix(0.72, 1.0, clamp(vY * 2.5, 0.0, 1.0));
  vec3 n0 = normalize(vNor);
  vec3 base = vCol * ao;
  if (uDetOn > 0.5) {
    vec3 wt = pow(abs(n0), vec3(4.0)); wt /= (wt.x + wt.y + wt.z);
    vec3 p = vPos / uDetScale;
    vec3 t = texture(uDet, p.zy).rgb * wt.x + texture(uDet, p.xz + 0.31).rgb * wt.y + texture(uDet, p.xy + 0.57).rgb * wt.z;
    vec3 det = 1.0 + (t / uDetMean - 1.0) * uDetGain;
    float d = length(uCam - vPos);
    base *= mix(det, vec3(1.0), smoothstep(120.0, 700.0, d) * 0.6);
  }
  vec3 c = light(base, n0, vPos, 1.0);
  if (uAlpha < 0.99) {
    // water: sky reflection tint and a slow ripple
    vec3 v = normalize(uCam - vPos);
    float fres = pow(1.0 - max(v.y, 0.0), 2.0);
    float rip = sin(vPos.x * 0.8 + vPos.z * 0.5) * sin(vPos.z * 0.9 - vPos.x * 0.3) * 0.04;
    c = mix(c, fogColour(reflect(-v, vec3(0.0, 1.0, 0.0))), 0.35 + fres * 0.45) + rip;
  }
  o = vec4(c, uAlpha);
}`
);
var LEAF_VS = (
  /* glsl */
  `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in vec4 aLeaf;
layout(location=4) in vec3 iPos; layout(location=5) in float iYaw; layout(location=6) in vec3 iScale; layout(location=7) in vec3 iTint;
uniform mat4 uVP; uniform vec4 uWind; uniform vec4 uEye; // uEye: the eye, and the size in pixels of a metre a metre off
uniform float uNear; // height in pixels at which a tree gains its leaves
out vec3 vNor; out vec3 vCol; out vec3 vPos; out vec3 vUV; flat out int vKind;
void main() {
  float c = cos(iYaw), s = sin(iYaw);
  // just inside the change from the plain crown the cards are small and the core full, so the one grows into the other
  float full = smoothstep(uNear, uNear * 1.7, iScale.y * uEye.w / max(length(iPos - uEye.xyz), 1.0));
  int code = int(floor(aLeaf.z + 0.5));
  vec3 p = aPos, col = aCol;
  if (code == -3) { p += aNor * vec3(aLeaf.x, aLeaf.y, aLeaf.x) * (1.0 - full); col *= mix(1.1, 0.66, full); }
  p *= iScale;
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos;
  // gusts cross the field with the wind; a tree gives more towards its top, and a slender one more than a stout one
  float t = uWind.w, along = dot(iPos.xz, uWind.xy), up = max(aPos.y, 0.0), slim = clamp(iScale.y / iScale.x * 0.4, 0.4, 1.4);
  float gust = 0.55 + 0.45 * sin(along * 0.045 - t * 0.9 + sin(iPos.x * 0.02 + iPos.z * 0.031) * 2.0);
  float sway = up * up * iScale.y * 0.034 * slim * uWind.z;
  wp.xz += uWind.xy * sway * (gust * 1.3 + 0.35 * sin(t * 1.7 + iPos.x + iPos.z)) + vec2(-uWind.y, uWind.x) * sway * 0.5 * sin(t * 1.25 + iPos.x * 0.7);
  vKind = code < 0 ? code : 0; vUV = vec3(aPos.y * 2.0, 0.0, aLeaf.w);
  if (code >= 0) {
    int k = code & 3;
    vUV = vec3(k == 1 || k == 2 ? 1.0 : 0.0, k >= 2 ? 0.0 : 1.0, float(code >> 2));
    // across and up the view (the sun's, for shadows); each spray flutters on its own
    vec3 right = normalize(vec3(uVP[0][0], uVP[1][0], uVP[2][0])), over = normalize(vec3(uVP[0][1], uVP[1][1], uVP[2][1]));
    float fl = sin(t * (3.1 + aLeaf.w * 2.0) + aLeaf.w * 40.0 + along * 0.3) * uWind.z * gust;
    vec2 o = aLeaf.xy * iScale.x * mix(0.5, 1.0, full); o = vec2(o.x - o.y * fl * 0.17, o.y + o.x * fl * 0.17);
    wp += right * o.x + over * o.y;
  }
  // newly shown leaves start in the darker tone of the plain crown they replace
  if (code >= 0) col *= mix(vec3(0.6, 0.57, 0.68), vec3(1.0), smoothstep(uNear, uNear * 5.0, iScale.y * uEye.w / max(length(iPos - uEye.xyz), 1.0)));
  vNor = normalize(vec3(aNor.x * c + aNor.z * s, aNor.y, -aNor.x * s + aNor.z * c));
  vCol = col * iTint; vPos = wp;
  gl_Position = uVP * vec4(wp, 1.0);
}`
);
var LEAF_CUT = (
  /* glsl */
  `
uniform highp sampler2DArray uLeaf; uniform float uCover; // uCover: 1 when the edges are softened by multisampling
float cut(float a) {
  if (uCover < 0.5) { if (a < 0.5) discard; return 1.0; }
  a = clamp((a - 0.5) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; return a;
}`
);
var LEAF_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in vec3 vUV; flat in int vKind; out vec4 o;
${LIGHT}
${LEAF_CUT}
void main() {
  vec3 base = vCol, n = normalize(vNor); float a = 1.0, thin = 0.0;
  if (vKind == 0) {
    vec4 t = texture(uLeaf, vUV); a = cut(t.a);
    base *= (0.2 + t.r * 1.95) * vec3(1.0 + (t.g - 0.5) * 0.5, 1.0, 1.0 - (t.g - 0.5) * 0.6); thin = 0.55;
  } else if (vKind == -1) {
    // bark: furrows up the stem, darker near the ground
    base *= 1.0 + 0.35 * texture(uLeaf, vec3(vec2(vPos.x + vPos.z, vPos.y * 0.12) * 0.9, 2.0)).a;
    base *= mix(0.75, 1.0, clamp(vUV.x * 3.0, 0.0, 1.0));
  } else {
    // a crown without cards: leaves and gaps painted on, fading out with distance as the texture's small copies do
    vec4 t = texture(uLeaf, vec3(vec2(vPos.x + vPos.z * 0.6, vPos.y + vPos.z * 0.35) * 0.55, vUV.z));
    base *= mix(0.72, 0.92 + t.r * 0.62, t.a); thin = 0.4;
  }
  vec3 c = light(base, n, vPos, 1.0);
  // sunlight through the leaves, seen from the shaded side
  float back = pow(max(dot(normalize(vPos - uCam), uSun), 0.0), 3.0);
  c += base * (vec3(1.1, 1.08, 0.55) * uSunCol * (back * 0.65 + 0.05) * mix(0.35, 1.0, gSh) + uSkyCol * 0.42) * thin * (1.0 - fogAmount(vPos));
  o = vec4(c, a);
}`
);
var LEAF_DEPTH_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vUV; flat in int vKind;
uniform highp sampler2DArray uLeaf;
void main() { if (vKind == 0 && texture(uLeaf, vUV).a < 0.5) discard; }`
);
var CROP_VS = (
  /* glsl */
  `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aTex; layout(location=3) in vec3 aCol;
layout(location=4) in vec4 iPos; layout(location=5) in vec4 iShape; layout(location=6) in vec3 iTint;
uniform mat4 uVP; uniform vec4 uWind; uniform vec3 uEye; uniform float uNearR;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out vec4 vTex; flat out int vKind; out float vGust; out float vTuft;
void main() {
  bool tuft = iShape.x > 0.0;
  float c = cos(iPos.w), s = sin(iPos.w), h = tuft ? iShape.x : 1.0;
  vec3 p = aPos; if (tuft) p.y *= h;
  vec2 q = tuft ? vec2(p.x * c + p.z * s, -p.x * s + p.z * c) : p.xz;
  vec3 wp = vec3(q.x, p.y, q.y) + iPos.xyz;
  vec2 mid = tuft ? iPos.xz : wp.xz;
  float near = uNearR > 0.0 ? 1.0 - smoothstep(uNearR * 0.6, uNearR * 0.95, distance(mid, uEye.xz)) : 0.0;
  float up = tuft ? aPos.y * h : aTex.z;
  if (tuft) { wp.y += dot(q, iShape.yz); wp.y -= up * (1.0 - near) * 0.35; } // the tufts grow out of the block as it sinks
  else if (mod(aTex.w, 10.0) < 1.5) wp.y -= up * near * (aTex.w > 9.5 ? 0.35 : 0.5);
  // gusts cross the field: the crop bows and its colour changes with them
  float along = dot(wp.xz, uWind.xy), side = dot(wp.xz, vec2(-uWind.y, uWind.x));
  float g = sin(along * 0.16 - uWind.w * 1.5 + sin(side * 0.06 + uWind.w * 0.2) * 1.8) * (0.6 + 0.4 * sin(along * 0.031 - uWind.w * 0.4 + side * 0.02));
  wp.xz += uWind.xy * up * up * 0.11 * uWind.z * (0.6 + 0.7 * g + (tuft ? 0.25 * sin(uWind.w * 4.0 + aPos.x * 5.0 + iPos.x) : 0.0));
  vGust = g * min(uWind.z, 1.0); vTuft = tuft ? 1.0 : 0.0;
  vKind = int(aTex.w + (tuft ? iShape.w * 10.0 : 0.0) + 0.5); vTex = aTex; vNor = aNor; vCol = aCol * iTint; vPos = wp;
  gl_Position = uVP * vec4(wp, 1.0);
}`
);
var CROP_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in vec4 vTex; flat in int vKind; in float vGust; in float vTuft; out vec4 o;
${LIGHT}
uniform highp sampler2DArray uLeaf; uniform float uCover;
float cut(float a) {
  if (uCover < 0.5) { if (a < 0.5) discard; return 1.0; }
  a = clamp((a - 0.5) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; return a;
}
void main() {
  bool green = vKind >= 10; int part = vKind % 10;
  vec3 base = vCol, n = normalize(vNor), v = normalize(uCam - vPos); float a = 1.0;
  // thick and thin, ripe and still green: broad patches across the plot
  float broad = mix(texture(uLeaf, vec3(vPos.xz * 0.0113, 2.0)).g, texture(uLeaf, vec3(mat2(0.8, 0.6, -0.6, 0.8) * vPos.xz * 0.0247, 2.0)).g, 0.45), mid = texture(uLeaf, vec3(vPos.zx * 0.071, 2.0)).g;
  float patchy = clamp((broad - 0.5) * 1.5 + (mid - 0.5) * 0.3, -0.6, 0.6);
  base *= green ? mix(vec3(0.82, 0.88, 0.8), vec3(1.2, 1.12, 1.0), patchy + 0.5) : mix(vec3(0.88, 0.91, 0.84), vec3(1.12, 1.07, 1.05), patchy + 0.5);
  if (part == 0) {
    float ears = texture(uLeaf, vec3(vPos.xz * 0.42, 2.0)).r * 1.275, d = length(uCam - vPos);
    // watered in beds, with a low ridge between each and the next, where the crop is thin
    vec2 bed = vec2(vTex.x / 9.0, vTex.y / 5.0) + (mid - 0.5) * 0.12, e = abs(fract(bed) - 0.5), w = fwidth(bed) * 0.7;
    vec2 ridge = smoothstep(vec2(0.462, 0.435) - w, vec2(0.482, 0.468) + w, e) * clamp(vec2(0.03, 0.05) / max(w, vec2(0.001)), 0.0, 1.0);
    float r = max(ridge.x, ridge.y);
    base = mix(base, green ? vec3(0.4, 0.37, 0.23) : vec3(0.55, 0.45, 0.27), r * 0.42 * smoothstep(-0.35, 0.3, patchy + (mid - 0.5)));
    base *= 1.0 + (mid - 0.5) * 0.12;
    // looked down on, the shade between the stalks shows; along it, only ears
    base *= mix(0.55 + 0.75 * ears, 1.0, smoothstep(60.0, 260.0, d)) * mix(1.04, 0.86, max(v.y, 0.0));
    base *= 1.0 + vGust * (green ? 0.13 : 0.09);
  } else {
    vec4 t = texture(uLeaf, vec3(vTex.x / 1.5, clamp(vTex.y, 0.01, 0.985), green ? 1.0 : 0.0));
    if (part == 2) a = cut(t.a); else if (t.a < 0.5) t.r = 0.35;
    base *= 0.3 + t.r * 1.0;
    base *= mix(green ? 0.7 : 0.62, 1.0, smoothstep(0.0, 0.7, vTex.y)); // darker down among the stalks
    if (!green) base = mix(base * vec3(0.95, 0.95, 0.88), base * 1.05, smoothstep(0.5, 0.85, vTex.y));
    base *= 1.0 + vGust * 0.06;
  }
  vec3 c = light(base, n, vPos, 1.0);
  // the low sun shining through it
  c += base * uSunCol * pow(max(dot(-v, uSun), 0.0), 3.0) * (part == 0 ? 0.3 : 0.55) * gSh * (1.0 - fogAmount(vPos));
  o = vec4(c, a);
}`
);
var DEPTH_FS = (
  /* glsl */
  `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(1.0); }`
);
var POINT_VS = (
  /* glsl */
  `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in float aSize; layout(location=2) in vec4 aCol;
uniform mat4 uVP; uniform float uScale;
${ATMOS}
out vec4 vCol; flat out float vSeed;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(gl_Position.w, 0.1), 1.0, 640.0);
  vSeed = fract(floor(aCol.r / 4.0) * 0.6180339);
  bool emissive = aCol.a > 1.5;
  vec3 c = vec3(mod(aCol.r, 4.0), aCol.gb);
  if (!emissive) {
    // smoke and dust are lit by the low sun and sit in the same haze as everything else
    c = c * (uSkyCol * 0.55 + uSunCol * 0.6);
    c = atmos(c, aPos);
  }
  vCol = vec4(c, emissive ? aCol.a - 2.0 : aCol.a);
}`
);
var POINT_FS = (
  /* glsl */
  `#version 300 es
precision mediump float;
in vec4 vCol; flat in float vSeed; out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  // billowing edge: radius modulated by noise seeded per particle
  float edge = 0.78 + 0.22 * vn(d * 4.0 + vSeed * 37.0);
  if (r > edge) discard;
  float a = smoothstep(edge, edge * 0.3, r);
  // lighter tops, shaded undersides
  float shade = 1.08 - 0.28 * gl_PointCoord.y;
  o = vec4(vCol.rgb * shade, vCol.a * a);
}`
);
var LIMB_VS = (
  /* glsl */
  `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aTint;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec4 iCol;
uniform mat4 uVP; out vec3 vNor; out vec4 vCol; out vec3 vPos; out vec3 vAt;
void main() {
  vec3 x = vec3(iA.x, iB.x, iC.x), y = vec3(iA.y, iB.y, iC.y), z = vec3(iA.z, iB.z, iC.z), o = vec3(iA.w, iB.w, iC.w);
  vec3 wp = o + x * aPos.x + y * aPos.y + z * aPos.z;
  vNor = normalize(x * aNor.x / dot(x, x) + y * aNor.y / dot(y, y) + z * aNor.z / dot(z, z));
  vCol = aTint.w < 0.0 ? vec4(iCol.rgb * aTint.rgb, floor(iCol.w + 0.01)) : aTint; vPos = wp; vAt = vec3(aPos.x * length(x), aPos.y * length(y), aPos.z * length(z)) + fract(iCol.w + 0.01) * 7.0; gl_Position = uVP * vec4(wp, 1.0);
}`
);
var LIMB_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vNor; in vec4 vCol; in vec3 vPos; in vec3 vAt; out vec4 o;
${LIGHT}
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  if (vCol.w > 1.5 && vCol.w < 2.5) { o = vec4(vCol.rgb, 1.0); return; }
  vec3 n = normalize(vNor), c = vCol.rgb;
  float m = floor(vCol.w + 0.5), px = length(fwidth(vAt)); bool soft = m < 1.5; // cloth, plain or patterned
  if (m == 1.0) { // small broken shapes of olive, brown and pale sand over the cloth's own colour
    float a = vn(vAt * vec3(22.0, 20.0, 22.0) + 3.0), b = vn(vAt * vec3(30.0, 26.0, 30.0) + 19.0), d = vn(vAt * vec3(60.0, 52.0, 60.0) + 41.0);
    c = mix(c, vec3(0.33, 0.35, 0.22), smoothstep(0.5, 0.58, a)); c = mix(c, vec3(0.3, 0.23, 0.155), smoothstep(0.62, 0.68, b)); c = mix(c, vec3(0.57, 0.52, 0.39), smoothstep(0.74, 0.79, d));
  }
  if (px < 0.012) { // close enough to see the stuff itself: folds and weave in cloth, a little unevenness in the rest
    float k = 1.0 - smoothstep(0.006, 0.012, px), f = vn(vAt * (soft ? vec3(26.0, 40.0, 26.0) : m == 4.0 ? vec3(120.0) : vec3(90.0)));
    c *= 1.0 + k * (f - 0.5) * (soft ? 0.3 : m == 4.0 ? 0.12 : 0.16);
    if (soft) { float w = 1.0 - smoothstep(0.0006, 0.0018, px); c *= 1.0 + w * 0.09 * sin(vAt.x * 2400.0 + vAt.z * 2400.0) * sin(vAt.y * 2400.0); }
  }
  vec3 l = light(c, n, vPos, 1.0);
  if (m > 2.5) { // what shines, and how much: steel, skin, plastic and paint, glass
    vec3 v = normalize(uCam - vPos); float s = max(dot(reflect(-v, n), uSun), 0.0), r = pow(1.0 - max(dot(v, n), 0.0), 3.0);
    if (m == 3.0) l += uSunCol * pow(s, 34.0) * 0.42 + uSkyCol * r * 0.4; else if (m == 4.0) l += uSunCol * pow(s, 9.0) * 0.045 + vec3(0.5, 0.18, 0.1) * uSkyCol * r * 0.18; else if (m == 5.0) l += uSunCol * pow(s, 14.0) * 0.1 + uSkyCol * r * 0.18; else l += uSunCol * pow(s, 120.0) * 1.2 + mix(uGndCol, uSkyCol, reflect(-v, n).y * 0.5 + 0.5) * (0.12 + r * 0.7);
  }
  o = vec4(l, 1.0);
}`
);
var GRASS_VS = (
  /* glsl */
  `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aTip;
layout(location=4) in vec4 iPos; layout(location=5) in vec4 iSize;
uniform mat4 uVP; uniform vec4 uWind; uniform vec3 uCam; uniform float uReach; out vec3 vPos; out float vTip; out float vTone;
void main() {
  float d = distance(uCam.xz, iPos.xz), r = uReach * iSize.w, grow = 1.0 - smoothstep(r * 0.6, r, d); if (grow <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float c = cos(iPos.w), s = sin(iPos.w); vec3 p = aPos * vec3(iSize.y, iSize.x * grow, iSize.y) * vec3(1.0 + d * 0.012, 1.0, 1.0 + d * 0.012);
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos.xyz;
  float along = dot(iPos.xz, uWind.xy), t = uWind.w, g = 0.55 + 0.45 * sin(along * 0.35 - t * 2.6 + sin(iPos.x * 0.2) * 2.0), b = aTip.x * aTip.x * iSize.x * grow * uWind.z;
  wp.xz += uWind.xy * b * (0.55 * g + 0.12 * sin(t * 9.0 + iSize.z * 40.0 + aTip.y * 20.0)); wp.y -= b * 0.18 * g;
  vPos = wp; vTip = aTip.x; vTone = iSize.z; gl_Position = uVP * vec4(wp, 1.0);
}`
);
var GRASS_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec3 vPos; in float vTip; in float vTone; out vec4 o;
${LIGHT}
void main() {
  o = vec4(light(mix(vec3(0.4, 0.33, 0.2), mix(vec3(0.72, 0.6, 0.36), vec3(0.56, 0.55, 0.3), vTone), vTip) , vec3(0.0, 1.0, 0.0), vPos, 1.0), 1.0);
}`
);
var POST_FS = (
  /* glsl */
  `#version 300 es
precision highp float;
in vec2 vNdc; out vec4 o;
uniform sampler2D uTex; uniform vec2 uRes; uniform float uNV, uTime, uHurt, uScoped, uDead;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
void main() {
  vec2 uv = vNdc * 0.5 + 0.5; vec3 c = texture(uTex, uv).rgb; vec2 fc = gl_FragCoord.xy;
  if (uNV > 0.5) {
    float l = dot(c, vec3(0.45, 0.45, 0.1)), halo = 0.0;
    for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) * 0.0065; vec3 q = texture(uTex, uv + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r).rgb; halo += max(max(q.r, q.g) - 0.62, 0.0); }
    l = l * 1.12 + halo * 0.16; float g = h(floor(fc / 1.6)) - 0.5; l += g * (0.055 + 0.05 * (1.0 - l)); l += step(0.9993, h(floor(fc / 2.2) + 9.0)) * 0.35; l = clamp(l, 0.0, 1.0); l = mix(l, l * l * (3.0 - 2.0 * l), 0.35);
    c = mix(vec3(0.015, 0.05, 0.03), vec3(0.62, 1.0, 0.74), l) * (0.25 + 0.75 * l);
    if (uScoped < 0.5) { vec2 q = vec2(vNdc.x * uRes.x / uRes.y, vNdc.y); float r = length(vec2(max(abs(q.x) - 0.55, 0.0), q.y)); c *= 1.0 - smoothstep(0.86, 1.04, r) * 0.97; }
  } else {
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); float l = dot(c, vec3(0.299, 0.587, 0.114)); c += mix(vec3(-0.008, -0.002, 0.012), vec3(0.02, 0.008, -0.014), smoothstep(0.15, 0.8, l));
    vec2 q = uv - 0.5; c *= 1.0 - dot(q, q) * 0.55; c += (h(fc) - 0.5) * 0.016;
  }
  float e = dot(vNdc, vNdc); c = mix(c, vec3(0.32, 0.02, 0.01), clamp(uHurt * smoothstep(0.35, 1.7, e), 0.0, 0.85)); c = mix(c, vec3(dot(c, vec3(0.33))) * 0.35, uDead);
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`
);

// src/render/meshes.ts
var PROP_STRIDE = 9;
var PART = {
  BODY: 0,
  LLEG: 1,
  RLEG: 2,
  SKIN: 3,
  HEAD: 4,
  WEAPON: 5,
  ARMS: 6,
  BELT: 7,
  METAL: 8,
  DARK: 9,
  BLADE: 10,
  BOOT: 11,
  HAIR: 12,
  // belts and kit in their own colours: whitened buff, brown leather, black leather, drab canvas, grey greatcoat;
  // SHADE is the coat's own cloth in shadow (seams, edges of straps); KILT the trouser colour on a part that hangs still
  BUFF: 13,
  LEATHER: 14,
  BLACK: 15,
  CANVAS: 16,
  GREY: 17,
  SHADE: 18,
  KILT: 19,
  // these move with the leg on their pivot's side: bare knee, puttee, white gaiter
  KNEE: 20,
  PUTTEE: 21,
  GAITER: 22,
  // strapped to the left forearm: shield and its boss
  SHIELD: 23,
  BOSS: 24,
  // headgear in the unit's colour like HEAD, but wound cloth, and fleece or felt
  TURBAN: 25,
  FLEECE: 26,
  // the weapon in his hands, modelled about its own grip (+z to the muzzle or point, +y the upper side): see poses.ts
  WOOD: 30,
  IRON: 31,
  STEEL: 32,
  PENNON: 33,
  GRIP: 34,
  ROD: 35
};
function boxFaces(cb, cx, cy, cz, sx, sy, sz, ends = true) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  cb([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  cb([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]);
  cb([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
  cb([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
  if (!ends) return;
  cb([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
  cb([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
}
var HU = 79e-4;
var headAt = (s, back) => [1.985 - (s - 8.5) * HU * 0.912 - back * HU * 0.41, 1.227 + (s - 8.5) * HU * 0.41 - back * HU * 0.912];
var FACE = [[0, 9, 21, 0.05], [3, 3, 26, 0.075], [9, 0, 30, 0.09], [20, 0, 37, 0.1], [32, 0, 41, 0.098], [42, 0, 42, 0.088], [48, 0, 38, 0.078], [55, 0, 31, 0.065], [62, 0, 25.5, 0.058], [68, 0, 22, 0.055], [73, 1.5, 24, 0.058], [78, 6, 21.5, 0.046], [80.5, 11, 18, 0.02]].map(([t, f, b, w]) => {
  const c = f + (b - f) * 0.42, [y, z] = headAt(t, c);
  return [y, z, w, (c - f) * HU, (b - c) * HU];
});
var FORE = [[1.42, 0, 0.012, 0.05, 0.1], [1.26, 0, 0.06, 0.12, 0.18], [1.06, 0, 0.085, 0.115, 0.15], [0.9, 0, 0.07, 0.085, 0.1], [0.72, 0, 0.052, 0.06, 0.064], [0.58, 0, 0.046, 0.05, 0.046], [0.5, 0, 0.051, 0.058, 0.05], [0.42, 0, 0.036, 0.038, 0.044], [0.2, 0, 0.031, 0.033, 0.042], [0.14, 5e-3, 0.04, 0.04, 0.052], [0.08, 0.03, 0.036, 0.04, 0.042]];
var HIND = [[1.5, 0, 0.012, 0.08, 0.1], [1.32, 0, 0.082, 0.21, 0.22], [1.1, 0.01, 0.105, 0.215, 0.2], [0.94, 0, 0.088, 0.165, 0.145], [0.8, -0.045, 0.06, 0.095, 0.09], [0.67, -0.1, 0.045, 0.058, 0.064], [0.57, -0.135, 0.047, 0.055, 0.064], [0.48, -0.135, 0.041, 0.043, 0.052], [0.22, -0.095, 0.033, 0.034, 0.042], [0.14, -0.085, 0.041, 0.04, 0.052], [0.08, -0.06, 0.037, 0.04, 0.042]];
var LEGS = [[-0.16, 0.56, PART.LLEG, FORE], [0.16, 0.56, PART.RLEG, FORE], [-0.16, -0.62, PART.RLEG, HIND], [0.16, -0.62, PART.LLEG, HIND]];
function propBox(mb, col, cx, cy, cz, sx, sy, sz, topCol) {
  boxFaces((p, n) => {
    const base2 = mb.count;
    const c = n[1] > 0.5 && topCol ? topCol : n[1] < -0.5 ? [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6] : col;
    for (const v of p) mb.vertex(v[0], v[1], v[2], n[0], n[1], n[2], c[0], c[1], c[2]);
    mb.tri(base2, base2 + 1, base2 + 2);
    mb.tri(base2, base2 + 2, base2 + 3);
  }, cx, cy, cz, sx, sy, sz);
}
function propSphere(mb, col, cx, cy, cz, rx, ry, rz, seg = 7, ring = 5, jitter = 0) {
  const base2 = mb.count;
  for (let j = 0; j <= ring; j++) {
    const v = j / ring, phi = v * Math.PI;
    for (let i = 0; i <= seg; i++) {
      const th = i / seg * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(th);
      const k = 1 + (jitter ? Math.sin(i * 12.9 + j * 7.3) * 0.5 * jitter : 0);
      const shade2 = 0.85 + 0.15 * ny;
      mb.vertex(cx + nx * rx * k, cy + ny * ry * k, cz + nz * rz * k, nx, ny, nz, col[0] * shade2, col[1] * shade2, col[2] * shade2);
    }
  }
  for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
    const a = base2 + j * (seg + 1) + i, b = a + seg + 1;
    mb.tri(a, a + 1, b);
    mb.tri(a + 1, b + 1, b);
  }
}
function buildHouse() {
  const mb = new MeshBuilder(PROP_STRIDE);
  const mud = [0.68, 0.56, 0.42], roof = [0.6, 0.5, 0.38];
  propBox(mb, mud, 0, 0.5, 0, 1, 1, 1, roof);
  propBox(mb, [0.62, 0.5, 0.37], 0, 1.04, 0.48, 1, 0.08, 0.04);
  propBox(mb, [0.62, 0.5, 0.37], 0, 1.04, -0.48, 1, 0.08, 0.04);
  propBox(mb, [0.62, 0.5, 0.37], 0.48, 1.04, 0, 0.04, 0.08, 1);
  propBox(mb, [0.62, 0.5, 0.37], -0.48, 1.04, 0, 0.04, 0.08, 1);
  propBox(mb, [0.2, 0.15, 0.1], 0, 0.3, 0.505, 0.15, 0.45, 0.01);
  return mb;
}
function buildWall(col = [0.66, 0.55, 0.42]) {
  const mb = new MeshBuilder(PROP_STRIDE);
  propBox(mb, col, 0, 0.5, 0, 1, 1, 1, [col[0] * 1.05, col[1] * 1.05, col[2] * 1.05]);
  return mb;
}
function buildSangar() {
  const mb = new MeshBuilder(PROP_STRIDE);
  for (let i = 0; i < 9; i++) {
    const x = -0.45 + i * 0.112, h = 0.75 + Math.sin(i * 3.1) * 0.2;
    const g = 0.45 + Math.sin(i * 7.7) * 0.05;
    propBox(mb, [g + 0.05, g, g - 0.04], x, h / 2, Math.sin(i * 5.3) * 0.08, 0.13, h, 0.9);
  }
  return mb;
}
function buildTent(kind) {
  const mb = new MeshBuilder(PROP_STRIDE);
  const cv2 = [0.9, 0.87, 0.78];
  if (kind === 1) {
    propCone(mb, cv2, 0, 0, 0.32, 1, 0.5, 12, 0);
    propCyl(mb, [0.86, 0.83, 0.74], 0, 0, 0, 0, 0.33, 0, 0.5, 0.5, 12);
    propCyl(mb, [0.35, 0.28, 0.2], 0, 0.95, 0, 0, 1.12, 0, 0.012, 0.01, 4);
    return mb;
  }
  const L = 0.5, W2 = 0.5, wall = 0.22;
  const nrm3 = Math.hypot(1 - wall, W2);
  const ny0 = W2 / nrm3 + 0.9, nz0 = (1 - wall) / nrm3, nl = Math.hypot(ny0, nz0);
  const ny = ny0 / nl, nz = nz0 / nl;
  for (const sg of [1, -1]) {
    const b = mb.count, sh = sg > 0 ? 1 : 0.82;
    const c = [cv2[0] * sh, cv2[1] * sh, cv2[2] * sh];
    mb.vertex(-L, wall, sg * W2, 0, ny, sg * nz, ...c);
    mb.vertex(L, wall, sg * W2, 0, ny, sg * nz, ...c);
    mb.vertex(L, 1, 0, 0, ny, sg * nz, ...c);
    mb.vertex(-L, 1, 0, 0, ny, sg * nz, ...c);
    if (sg > 0) {
      mb.tri(b, b + 1, b + 2);
      mb.tri(b, b + 2, b + 3);
    } else {
      mb.tri(b, b + 2, b + 1);
      mb.tri(b, b + 3, b + 2);
    }
    propBox(mb, [0.8, 0.77, 0.68], 0, wall / 2, sg * W2, L * 2, wall, 0.01);
  }
  for (const sx of [1, -1]) {
    const b = mb.count, c = [0.84, 0.81, 0.72];
    mb.vertex(sx * L, 0, -W2, sx, 0, 0, ...c);
    mb.vertex(sx * L, 0, W2, sx, 0, 0, ...c);
    mb.vertex(sx * L, wall, W2, sx, 0, 0, ...c);
    mb.vertex(sx * L, 1, 0, sx, 0, 0, ...c);
    mb.vertex(sx * L, wall, -W2, sx, 0, 0, ...c);
    if (sx > 0) {
      mb.tri(b, b + 1, b + 2);
      mb.tri(b, b + 2, b + 3);
      mb.tri(b, b + 3, b + 4);
    } else {
      mb.tri(b, b + 2, b + 1);
      mb.tri(b, b + 3, b + 2);
      mb.tri(b, b + 4, b + 3);
    }
  }
  propBox(mb, [0.3, 0.26, 0.2], L + 5e-3, 0.3, 0, 0.01, 0.55, 0.22);
  return mb;
}
function buildRock() {
  const mb = new MeshBuilder(PROP_STRIDE);
  propSphere(mb, [0.5, 0.46, 0.41], 0, 0.3, 0, 0.6, 0.45, 0.5, 6, 4, 0.5);
  return mb;
}
function propCyl(mb, col, x0, y0, z0, x1, y1, z1, r0, r1, seg = 5) {
  const base2 = mb.count;
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
  const ax = dx / L, ay = dy / L, az = dz / L;
  let ux = -az, uy = 0, uz = ax;
  let ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-3) {
    ux = 1;
    uy = 0;
    uz = 0;
    ul = 1;
  }
  ux /= ul;
  uy /= ul;
  uz /= ul;
  const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
  for (let i = 0; i <= seg; i++) {
    const th = i / seg * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
    const nx = ux * c + vx * sn, ny = uy * c + vy * sn, nz = uz * c + vz * sn;
    mb.vertex(x0 + nx * r0, y0 + ny * r0, z0 + nz * r0, nx, ny, nz, col[0] * 0.85, col[1] * 0.85, col[2] * 0.85);
    mb.vertex(x1 + nx * r1, y1 + ny * r1, z1 + nz * r1, nx, ny, nz, col[0], col[1], col[2]);
  }
  for (let i = 0; i < seg; i++) {
    const a = base2 + i * 2;
    mb.tri(a, a + 2, a + 1);
    mb.tri(a + 1, a + 2, a + 3);
  }
}
function propCone(mb, col, cx, cz, y0, y1, r, seg = 7, jitter = 0.12) {
  const base2 = mb.count, h = y1 - y0, k = r / Math.hypot(r, h);
  mb.vertex(cx, y1, cz, 0, 1, 0, col[0] * 1.08, col[1] * 1.08, col[2] * 1.08);
  for (let i = 0; i <= seg; i++) {
    const th = i / seg * Math.PI * 2, j = 1 + Math.sin(i * 5.7 + y0 * 9) * jitter;
    const nx = Math.cos(th) * (h / Math.hypot(r, h)), nz = Math.sin(th) * (h / Math.hypot(r, h));
    mb.vertex(cx + Math.cos(th) * r * j, y0 - 0.03 * j, cz + Math.sin(th) * r * j, nx, k, nz, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8);
  }
  for (let i = 0; i < seg; i++) mb.tri(base2, base2 + 2 + i, base2 + 1 + i);
  const ub = mb.count;
  mb.vertex(cx, y0 + h * 0.25, cz, 0, -1, 0, col[0] * 0.45, col[1] * 0.45, col[2] * 0.45);
  for (let i = 0; i <= seg; i++) {
    const th = i / seg * Math.PI * 2, j = 1 + Math.sin(i * 5.7 + y0 * 9) * jitter;
    mb.vertex(cx + Math.cos(th) * r * j, y0 - 0.03 * j, cz + Math.sin(th) * r * j, 0, -1, 0, col[0] * 0.5, col[1] * 0.5, col[2] * 0.5);
  }
  for (let i = 0; i < seg; i++) mb.tri(ub, ub + 1 + i, ub + 2 + i);
}
function buildBare(sp) {
  const mb = new MeshBuilder(PROP_STRIDE);
  const bark = sp === "chinar" ? [0.62, 0.58, 0.5] : sp === "poplar" ? [0.55, 0.53, 0.46] : sp === "walnut" ? [0.42, 0.38, 0.33] : sp === "tamarisk" ? [0.42, 0.3, 0.25] : [0.36, 0.28, 0.21];
  const twig = [bark[0] * 0.8, bark[1] * 0.78, bark[2] * 0.78];
  const S3 = {
    chinar: [0.36, 0.42, 0.95, 7, 0.06],
    walnut: [0.45, 0.4, 0.95, 6, 0.055],
    mulberry: [0.32, 0.4, 0.85, 7, 0.06],
    poplar: [0.2, 0.14, 1, 9, 0.05],
    willow: [0.42, 0.42, 0.8, 9, 0.06],
    fruit: [0.28, 0.36, 0.82, 6, 0.05],
    tamarisk: [0.08, 0.3, 0.9, 7, 0.03]
  };
  const [fork, spread, top, n, tr] = S3[sp] ?? S3.mulberry;
  propCyl(mb, bark, 0, 0, 0, sp === "willow" ? 0.08 : 0, fork, 0, tr, tr * 0.8, 6);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + Math.sin(i * 3.1) * 0.4;
    const reach = spread * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    const up = sp === "poplar" ? fork + (top - fork) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7))) : top * (0.7 + 0.3 * Math.abs(Math.cos(i * 1.9)));
    const mx = Math.cos(a) * reach * 0.55, mz = Math.sin(a) * reach * 0.55, my = fork + (up - fork) * 0.5;
    const ex = Math.cos(a) * reach, ez = Math.sin(a) * reach;
    const x0 = sp === "willow" ? 0.08 : 0, y0 = fork - 0.03;
    propCyl(mb, bark, x0, y0, 0, mx, my, mz, tr * 0.55, tr * 0.35, 5);
    propCyl(mb, twig, mx, my, mz, ex, up, ez, tr * 0.35, tr * 0.12, 4);
    for (const s of [-1, 1]) {
      const b = a + s * 0.5, bx = mx + Math.cos(b) * reach * 0.4, bz = mz + Math.sin(b) * reach * 0.4;
      const by = sp === "willow" ? my + 0.05 : my + (up - my) * 0.8;
      propCyl(mb, twig, mx, my, mz, bx, by, bz, tr * 0.2, tr * 0.08, 3);
      if (sp === "willow") propCyl(mb, [0.5, 0.42, 0.2], bx, by, bz, bx * 1.1, by - 0.35, bz * 1.1, tr * 0.08, tr * 0.05, 3);
    }
  }
  return mb;
}
var BARK2 = [0.33, 0.25, 0.17];
function buildSpecies(sp, canopy) {
  const ball = (col, x, y, z, rx, ry, rz, _seg, _ring, jitter) => canopy.push({ col, x, y, z, rx, ry, rz, jitter });
  const mb = new MeshBuilder(PROP_STRIDE);
  switch (sp) {
    case "chinar": {
      const bark = [0.62, 0.58, 0.5], leaf = [0.3, 0.42, 0.17];
      propCyl(mb, bark, 0, 0, 0, 0, 0.38, 0, 0.07, 0.055);
      propCyl(mb, bark, 0, 0.36, 0, -0.17, 0.62, 0.05, 0.045, 0.025);
      propCyl(mb, bark, 0, 0.36, 0, 0.16, 0.6, -0.06, 0.045, 0.025);
      ball(leaf, 0, 0.7, 0, 0.47, 0.26, 0.45, 8, 5, 0.3);
      ball([leaf[0] * 1.1, leaf[1] * 1.08, leaf[2]], -0.2, 0.62, 0.12, 0.27, 0.2, 0.27, 6, 4, 0.35);
      ball([leaf[0] * 0.9, leaf[1] * 0.92, leaf[2]], 0.22, 0.6, -0.1, 0.27, 0.19, 0.27, 6, 4, 0.35);
      break;
    }
    case "walnut": {
      const leaf = [0.27, 0.38, 0.16];
      propCyl(mb, [0.3, 0.25, 0.2], 0, 0, 0, 0, 0.45, 0, 0.06, 0.045);
      ball(leaf, 0, 0.7, 0, 0.44, 0.3, 0.44, 8, 5, 0.25);
      ball([leaf[0] * 1.1, leaf[1] * 1.1, leaf[2]], 0.12, 0.86, 0.08, 0.26, 0.15, 0.26, 6, 4, 0.3);
      break;
    }
    case "mulberry": {
      const leaf = [0.33, 0.45, 0.18];
      propCyl(mb, [0.36, 0.28, 0.2], 0, 0, 0, 0.02, 0.32, 0, 0.07, 0.06);
      ball(leaf, 0, 0.6, 0, 0.45, 0.36, 0.45, 8, 5, 0.28);
      ball([leaf[0] * 0.9, leaf[1] * 0.9, leaf[2]], -0.15, 0.48, -0.15, 0.25, 0.2, 0.25, 6, 4, 0.3);
      break;
    }
    case "poplar": {
      const leaf = [0.4, 0.5, 0.26];
      propCyl(mb, [0.55, 0.52, 0.44], 0, 0, 0, 0, 0.25, 0, 0.06, 0.05);
      ball(leaf, 0, 0.56, 0, 0.3, 0.38, 0.3, 7, 6, 0.18);
      ball([leaf[0] * 1.08, leaf[1] * 1.06, leaf[2]], 0, 0.85, 0, 0.18, 0.16, 0.18, 6, 4, 0.2);
      break;
    }
    case "willow": {
      const leaf = [0.42, 0.5, 0.2];
      propCyl(mb, BARK2, 0, 0, 0, 0.1, 0.45, 0.04, 0.07, 0.05);
      ball(leaf, 0.08, 0.62, 0.02, 0.46, 0.3, 0.46, 8, 5, 0.2);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        ball([leaf[0] * 0.92, leaf[1] * 0.95, leaf[2]], 0.08 + Math.cos(a) * 0.34, 0.38, 0.02 + Math.sin(a) * 0.34, 0.14, 0.26, 0.14, 5, 3, 0.2);
      }
      break;
    }
    case "fruit": {
      const leaf = [0.34, 0.44, 0.19];
      propCyl(mb, BARK2, 0, 0, 0, 0, 0.3, 0, 0.06, 0.05);
      propCyl(mb, BARK2, 0, 0.28, 0, -0.2, 0.5, 0.06, 0.035, 0.02);
      propCyl(mb, BARK2, 0, 0.28, 0, 0.2, 0.48, -0.04, 0.035, 0.02);
      ball(leaf, -0.18, 0.62, 0.06, 0.3, 0.24, 0.3, 6, 4, 0.35);
      ball([leaf[0] * 1.08, leaf[1] * 1.05, leaf[2]], 0.18, 0.6, -0.04, 0.3, 0.23, 0.3, 6, 4, 0.35);
      break;
    }
    case "tamarisk": {
      const leaf = [0.44, 0.48, 0.36];
      for (const [x, z] of [[-0.12, 0.05], [0.1, -0.08], [0.02, 0.12]]) propCyl(mb, [0.4, 0.3, 0.24], x * 0.3, 0, z * 0.3, x, 0.55, z, 0.03, 0.015, 4);
      ball(leaf, -0.15, 0.68, 0.08, 0.26, 0.3, 0.26, 6, 4, 0.45);
      ball([leaf[0] * 1.06, leaf[1] * 1.04, leaf[2] * 1.05], 0.16, 0.64, -0.1, 0.24, 0.28, 0.24, 6, 4, 0.45);
      ball([leaf[0] * 0.92, leaf[1] * 0.94, leaf[2]], 0.02, 0.8, 0.14, 0.2, 0.2, 0.2, 6, 4, 0.45);
      break;
    }
    case "pine": {
      const leaf = [0.2, 0.32, 0.24];
      propCyl(mb, [0.34, 0.24, 0.17], 0, 0, 0, 0, 0.98, 0, 0.05, 0.015);
      const tiers = [[0.16, 0.5, 0.5], [0.34, 0.66, 0.42], [0.5, 0.8, 0.33], [0.66, 0.92, 0.23], [0.8, 1.02, 0.13]];
      tiers.forEach(([y0, y1, r], i) => canopy.push({ col: [leaf[0] * (1 + i * 0.04), leaf[1] * (1 + i * 0.04), leaf[2]], x: 0, y: (y0 + y1) / 2, z: 0, rx: r, ry: (y1 - y0) / 2, rz: r, jitter: 0.12, cone: true }));
      break;
    }
    case "oak": {
      const leaf = [0.22, 0.3, 0.16];
      propCyl(mb, [0.3, 0.26, 0.2], 0, 0, 0, 0.06, 0.35, 0, 0.07, 0.05);
      ball(leaf, 0.04, 0.62, 0, 0.45, 0.32, 0.4, 7, 5, 0.35);
      ball([leaf[0] * 1.1, leaf[1] * 1.1, leaf[2]], -0.2, 0.5, 0.15, 0.24, 0.2, 0.24, 6, 4, 0.35);
      break;
    }
    case "olive": {
      const leaf = [0.38, 0.42, 0.28];
      propCyl(mb, [0.38, 0.33, 0.27], 0, 0, 0, -0.08, 0.3, 0.04, 0.07, 0.05);
      propCyl(mb, [0.38, 0.33, 0.27], -0.08, 0.3, 0.04, 0.06, 0.48, -0.02, 0.05, 0.035);
      ball(leaf, 0, 0.66, 0, 0.44, 0.27, 0.42, 7, 5, 0.4);
      break;
    }
  }
  return mb;
}
function buildRockShape(k) {
  const mb = new MeshBuilder(PROP_STRIDE);
  const c = [0.5, 0.46, 0.41];
  if (k === 0) propSphere(mb, c, 0, 0.3, 0, 0.6, 0.45, 0.5, 7, 5, 0.45);
  else if (k === 1) propSphere(mb, [0.52, 0.48, 0.42], 0, 0.32, 0, 0.6, 0.5, 0.55, 5, 3, 0.7);
  else if (k === 2) propSphere(mb, [0.48, 0.45, 0.4], 0, 0.2, 0, 0.62, 0.34, 0.55, 6, 4, 0.45);
  else {
    propSphere(mb, c, -0.12, 0.45, 0, 0.32, 0.6, 0.38, 5, 4, 0.5);
    propSphere(mb, [0.46, 0.43, 0.38], 0.25, 0.3, 0.05, 0.3, 0.42, 0.34, 5, 3, 0.5);
  }
  return mb;
}
function buildScrubClump() {
  const mb = new MeshBuilder(PROP_STRIDE);
  propSphere(mb, [0.4, 0.42, 0.25], 0, 0.35, 0, 0.42, 0.36, 0.42, 6, 4, 0.5);
  propSphere(mb, [0.46, 0.45, 0.28], 0.45, 0.22, 0.2, 0.28, 0.24, 0.28, 5, 3, 0.5);
  propSphere(mb, [0.37, 0.4, 0.24], -0.35, 0.2, 0.3, 0.26, 0.2, 0.26, 5, 3, 0.5);
  propSphere(mb, [0.44, 0.43, 0.3], 0.1, 0.16, -0.45, 0.22, 0.17, 0.22, 5, 3, 0.5);
  return mb;
}

// src/render/foliage.ts
var LEAF_STRIDE = 13;
var BARK3 = -1;
var PLAIN = -2;
var CORE = -3;
var LEAF_SIZE = 128;
var LEAF_LAYERS = 5;
var LAYER = { chinar: 0, walnut: 0, mulberry: 0, fruit: 1, poplar: 1, oak: 1, olive: 1, willow: 2, tamarisk: 3, pine: 4 };
var rand = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = s * 1664525 + 1013904223 >>> 0;
    return s / 4294967296;
  };
};
function layer(k) {
  const N2 = LEAF_SIZE, out = new Uint8Array(N2 * N2 * 4), rnd = rand(91 + k * 37);
  for (let i = 0; i < N2 * N2; i++) {
    out[i * 4] = 105;
    out[i * 4 + 1] = 128;
    out[i * 4 + 2] = 0;
    out[i * 4 + 3] = 0;
  }
  const leaf = (x, y, a, len2, wid, tone, hue) => {
    const c = Math.cos(a), s = Math.sin(a), R = Math.ceil(len2) + 1;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const px = Math.round(x) + i, py = Math.round(y) + j;
      if (px < 1 || py < 1 || px >= N2 - 1 || py >= N2 - 1) continue;
      const u = (i * c + j * s) / len2, v = (-i * s + j * c) / wid;
      if (Math.abs(u) > 1) continue;
      const e = (1 - u * u) * (1 - 0.25 * u);
      if (Math.abs(v) > e) continue;
      const o = (py * N2 + px) * 4, t = tone * (0.86 + 0.2 * v) + (Math.abs(v) < 0.14 ? 0.1 : 0);
      out[o] = Math.max(0, Math.min(255, t * 128));
      out[o + 1] = 128 + hue * 60;
      out[o + 3] = 255;
    }
  };
  const disc = () => {
    const r = Math.sqrt(rnd()) * 0.86, a = rnd() * 6.283;
    return [N2 / 2 + Math.cos(a) * r * N2 / 2, N2 / 2 + Math.sin(a) * r * N2 / 2, r];
  };
  if (k === 0 || k === 1) {
    const n = k ? 150 : 62, len2 = k ? 7 : 12, wid = k ? 3 : 6.5;
    for (let i = 0; i < n; i++) {
      const [x, y, r] = disc();
      leaf(x, y, Math.atan2(y - N2 / 2, x - N2 / 2) + (rnd() - 0.5) * 2, len2 * (0.8 + rnd() * 0.5), wid * (0.8 + rnd() * 0.4), 0.62 + 0.5 * i / n - r * 0.05 + rnd() * 0.12, rnd() - 0.4);
    }
  } else if (k === 2) {
    for (let q = 0; q < 13; q++) {
      const f = q / 12 * 2 - 1, x0 = N2 / 2 + f * N2 * 0.42 + (rnd() - 0.5) * 7, top = 4 + f * f * N2 * 0.3 + rnd() * 14, end = N2 * (0.96 - f * f * 0.22 - rnd() * 0.32), tone = 0.72 + rnd() * 0.42;
      for (let y = top; y < end; y += 4.4) for (const e of [-1, 1]) leaf(x0 + Math.sin(y * 0.045 + q) * 5 + e * 2.6, y, Math.PI / 2 - e * 0.55, 5.8, 1.8, tone + rnd() * 0.15, rnd() - 0.4);
    }
  } else if (k === 3) {
    for (let q = 0; q < 24; q++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.5, L = N2 * (0.45 + rnd() * 0.45), tone = 0.7 + rnd() * 0.45;
      for (let d = 8; d < L; d += 3.6) leaf(N2 / 2 + Math.cos(a) * d + (rnd() - 0.5) * 5, N2 * 0.93 + Math.sin(a) * d + (rnd() - 0.5) * 5, a + (rnd() - 0.5) * 1.3, 5, 1.5, tone + rnd() * 0.15, rnd() - 0.5);
    }
  } else {
    for (let q = 0; q < 26; q++) {
      const x = 12 + q / 25 * (N2 - 24), droop = Math.pow(Math.abs(x - N2 / 2) / (N2 / 2), 2) * 26, tone = 0.68 + rnd() * 0.45;
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.08 + 0.84 * rnd()) * (rnd() < 0.3 ? -1 : 1), l = 9 + rnd() * 7;
        leaf(x + Math.cos(a) * l, N2 * 0.38 + droop + Math.sin(a) * l, a, l, 1.3, tone + rnd() * 0.15, rnd() - 0.5);
      }
    }
  }
  return out;
}
function leafTexture() {
  const mips = [];
  for (let k = 0; k < LEAF_LAYERS; k++) {
    let N2 = LEAF_SIZE, src = layer(k), l = 0;
    const share = src.reduce((n, v, i) => n + (i % 4 === 3 && v > 127 ? 1 : 0), 0) / (N2 * N2);
    (mips[l] ?? (mips[l] = [])).push(src);
    while (N2 > 1) {
      const M = N2 / 2, d = new Uint8Array(M * M * 4);
      for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let c = 0; c < 4; c++) {
        let s = 0;
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += src[((y * 2 + j) * N2 + x * 2 + i) * 4 + c];
        d[(y * M + x) * 4 + c] = s / 4;
      }
      const out = d.slice(), a = Array.from({ length: M * M }, (_, i) => d[i * 4 + 3]).sort((p, q) => q - p), cut = Math.max(24, a[Math.min(a.length - 1, Math.floor(share * a.length))]);
      for (let i = 0; i < M * M; i++) out[i * 4 + 3] = Math.min(255, d[i * 4 + 3] * 128 / cut);
      l++;
      (mips[l] ?? (mips[l] = [])).push(out);
      src = d;
      N2 = M;
    }
  }
  return mips.map((ls) => {
    const o = new Uint8Array(ls[0].length * ls.length);
    ls.forEach((v, i) => o.set(v, i * v.length));
    return o;
  });
}
function buildTree(sp, lod, bare = false) {
  const mb = new MeshBuilder(LEAF_STRIDE), canopy = [], lay = LAYER[sp];
  const base2 = bare ? buildBare(sp) : buildSpecies(sp, canopy);
  for (let i = 0; i < base2.data.length; i += base2.stride) mb.vertex(...base2.data.slice(i, i + 9), 0, 0, BARK3, 0);
  mb.idx.push(...base2.idx);
  const rnd = rand(sp.length * 131 + sp.charCodeAt(0) * 17);
  const shell = (c, code, seg, ring, shade2, k) => {
    const b = mb.count;
    if (c.cone) {
      ring = lod === 2 ? 1 : 2;
      seg = Math.min(seg, 6);
    }
    for (let j = 0; j <= ring; j++) for (let i = 0; i <= seg; i++) {
      const v = j / ring, phi = v * Math.PI, th = i / seg * Math.PI * 2, up = c.cone ? [0.8, 0.35, -1][j] : Math.cos(phi), fl = Math.sqrt(1 - up * up), n = [fl * Math.cos(th), up, fl * Math.sin(th)];
      const q = 1 + Math.sin(i % seg * 12.9 + j * 7.3) * 0.5 * c.jitter, s = shade2 * (0.8 + 0.22 * n[1]);
      const w = c.cone ? [0, 1, 0.12][j] : Math.sin(phi), h = c.cone ? [1, -1, -0.55][j] : Math.cos(phi);
      mb.vertex(
        c.x + Math.cos(th) * w * c.rx * q * k,
        c.y + h * c.ry * (c.cone ? 1 : q * k),
        c.z + Math.sin(th) * w * c.rz * q * k,
        n[0],
        n[1],
        n[2],
        c.col[0] * s,
        c.col[1] * s,
        c.col[2] * s,
        code === CORE ? c.rx * q * (1 - k) : 0,
        code === CORE && !c.cone ? c.ry * q * (1 - k) : 0,
        code,
        lay
      );
    }
    for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
      const a = b + j * (seg + 1) + i, d = a + seg + 1;
      mb.tri(a, a + 1, d);
      mb.tri(a + 1, d + 1, d);
    }
  };
  for (const c of canopy) {
    if (lod === 2) {
      shell(c, PLAIN, 5, 3, 1, 1);
      continue;
    }
    if (lod === 1) {
      shell(c, PLAIN, 8, 5, 1, 1);
      continue;
    }
    shell(c, CORE, 7, 5, 1, c.cone ? 0.4 : sp === "poplar" ? 0.78 : 0.66);
    const size = CARD[lay] * Math.min(1, 0.55 + c.rx), tall = c.ry / c.rx * ASPECT[sp], n = Math.round(Math.min(sp === "poplar" ? 120 : 72, Math.max(10, (sp === "poplar" ? 5.2 : 4.2) * c.rx * c.rx * (0.4 + 0.6 * tall) / (size * size) * (c.cone ? 2.1 : 1))));
    for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + c.x * 9, r = Math.sqrt(1 - u * u), out = (c.cone ? 0.5 : 0.68) + rnd() * (c.cone ? 0.5 : 0.42), w = c.cone ? (1 - u) / 2 * 0.95 : r;
      const nx = Math.cos(a) * r, nz = Math.sin(a) * r, x = c.x + Math.cos(a) * w * c.rx * out, y = c.y + u * c.ry * (c.cone ? 0.92 : out), z = c.z + Math.sin(a) * w * c.rz * out;
      const s = (0.86 + 0.2 * u) * (0.55 + 0.5 * out) * (0.92 + rnd() * 0.22), half = size * (0.8 + rnd() * 0.45) * (c.cone ? 0.45 + 0.75 * w : 1);
      const roll2 = lay >= 2 ? (rnd() - 0.5) * 0.35 : rnd() * 6.283, cr = Math.cos(roll2) * half, sr = Math.sin(roll2) * half, b = mb.count, ny = u * 0.8 + 0.25, l = Math.hypot(nx, ny, nz);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => mb.vertex(x, y, z, nx / l, ny / l, nz / l, c.col[0] * s, c.col[1] * s, c.col[2] * s, p * cr - q * sr, p * sr + q * cr, lay * 4 + k, rnd()));
      mb.tri(b, b + 1, b + 2);
      mb.tri(b, b + 2, b + 3);
    }
  }
  return mb;
}
var CARD = [0.13, 0.115, 0.13, 0.15, 0.19];
var ASPECT = { chinar: 1.1, walnut: 1.1, mulberry: 0.9, poplar: 4, willow: 1, fruit: 0.9, tamarisk: 1, pine: 2, oak: 0.9, olive: 0.9 };

// src/render/crops.ts
var CROP_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 4 }, { loc: 3, size: 3 }];
var CROP_INST = [{ loc: 4, size: 4 }, { loc: 5, size: 4 }, { loc: 6, size: 3 }];
var CROP_N = 11;
var TILE = 3;
var TOP2 = 0;
var SIDE = 1;
var CARD2 = 2;
var GREENS = [[0.36, 0.45, 0.22], [0.42, 0.49, 0.26], [0.31, 0.41, 0.2], [0.47, 0.52, 0.3], [0.39, 0.47, 0.27], [0.35, 0.43, 0.25]];
var RIPE = [[0.68, 0.54, 0.32], [0.64, 0.53, 0.33], [0.7, 0.58, 0.37], [0.6, 0.53, 0.31]];
function buildCrops(t, snow) {
  const mb = new MeshBuilder(13), plots = [], inset = t.res * 0.55 + 0.4;
  for (const pl of t.plots) {
    if (pl.type !== 11 /* Crop */ && pl.type !== 20 /* Green */) continue;
    const green = pl.type === 20 /* Green */, h = Math.abs(Math.sin(pl.x * 0.71 + pl.z * 1.37) * 43758.5453) % 1, H = green ? 0.45 : 1.2;
    let col = (green ? GREENS : RIPE)[Math.floor(h * (green ? GREENS : RIPE).length)];
    const tint = 0.95 + 0.1 * (h * 17.3 % 1);
    col = col.map((v) => v * tint);
    if (snow) col = col.map((v) => v + (0.86 - v) * 0.45);
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), cu = pl.x * c - pl.z * s, cv2 = pl.x * s + pl.z * c;
    const hu = pl.w / 2 - inset, hv = pl.d / 2 - inset;
    if (hu < 2 || hv < 2) continue;
    const W2 = (u, v) => [(cu + u) * c + (cv2 + v) * s, -(cu + u) * s + (cv2 + v) * c];
    const kind = green ? 10 : 0;
    const nu = Math.max(1, Math.ceil(hu / 2)), nv2 = Math.max(1, Math.ceil(hv / 2)), base2 = mb.count;
    for (let j = 0; j <= nv2; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu * 2 - 1) * hu, v = (j / nv2 * 2 - 1) * hv, [x, z] = W2(u, v), y = t.heightAt(x, z);
      const nx = (t.heightAt(x - 2, z) - t.heightAt(x + 2, z)) / 4, nz = (t.heightAt(x, z - 2) - t.heightAt(x, z + 2)) / 4, l = Math.hypot(nx, 1, nz);
      mb.vertex(x, y + H, z, nx / l, 1 / l, nz / l, u + cu, v + cv2, H, kind + TOP2, col[0], col[1], col[2]);
    }
    for (let j = 0; j < nv2; j++) for (let i = 0; i < nu; i++) {
      const a = base2 + j * (nu + 1) + i, b = a + nu + 1;
      mb.tri(a, b, a + 1);
      mb.tri(a + 1, b, b + 1);
    }
    const q = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]];
    for (let e = 0; e < 4; e++) {
      const [ua, va] = q[e], [ub, vb] = q[(e + 1) % 4], L = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.ceil(L / 4));
      const nl = [(vb - va) / L, -(ub - ua) / L], ox = nl[0] * c + nl[1] * s, oz = -nl[0] * s + nl[1] * c;
      for (const [part, y0, y1] of [[SIDE, -0.2, H], [CARD2, 0, H * 1.16]]) {
        const at2 = mb.count;
        for (let i = 0; i <= n; i++) {
          const f = i / n, [x, z] = W2(ua + (ub - ua) * f, va + (vb - va) * f), y = t.heightAt(x, z), out = part === CARD2 ? 0.12 : 0;
          for (const k of [0, 1]) mb.vertex(x + ox * out, y + (k ? y1 : y0), z + oz * out, ox * 0.25, 0.97, oz * 0.25, f * L, k, Math.max(0, k ? y1 : y0), kind + part, col[0], col[1], col[2]);
        }
        for (let i = 0; i < n; i++) {
          const a = at2 + i * 2;
          mb.tri(a, a + 2, a + 1);
          mb.tri(a + 1, a + 2, a + 3);
        }
      }
    }
    const mu = Math.max(1, Math.round(hu * 2 / TILE)), mv = Math.max(1, Math.round(hv * 2 / TILE)), tiles = new Float32Array(mu * mv * CROP_N);
    for (let j = 0, o = 0; j < mv; j++) for (let i = 0; i < mu; i++, o += CROP_N) {
      const [x, z] = W2(((i + 0.5) / mu * 2 - 1) * hu, ((j + 0.5) / mv * 2 - 1) * hv), y = t.heightAt(x, z), k = 0.93 + 0.14 * (Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1);
      tiles.set([x, y, z, pl.yaw + Math.PI / 2 * ((i * 7 + j * 13) % 4), H * (0.92 + 0.16 * k), (t.heightAt(x + 1.5, z) - t.heightAt(x - 1.5, z)) / 3, (t.heightAt(x, z + 1.5) - t.heightAt(x, z - 1.5)) / 3, green ? 1 : 0, col[0] * k, col[1] * k, col[2] * k], o);
    }
    plots.push({ x: pl.x, z: pl.z, r: Math.hypot(hu, hv), tiles });
  }
  return plots.length ? { block: mb, plots } : null;
}
function buildTuft(n) {
  const mb = new MeshBuilder(13), rng = new Rng(4711);
  for (let k = 0; k < n; k++) {
    const x = (k * 0.7548777 % 1 - 0.5) * TILE, z = (k * 0.5698403 % 1 - 0.5) * TILE, a = rng.next() * Math.PI, w = 0.55, top = 0.85 + rng.next() * 0.3, b = mb.count, u0 = Math.floor(rng.next() * 8) / 8;
    for (const [e, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) mb.vertex(x + Math.cos(a) * w * e, y * top, z + Math.sin(a) * w * e, 0, 1, 0, (u0 + (e + 1) / 2 * 0.75) * 1.5, y, y, CARD2, 1, 1, 1);
    mb.tri(b, b + 1, b + 2);
    mb.tri(b + 2, b + 1, b + 3);
  }
  return mb;
}
var CROP_SIZE = 256;
function cropTexture() {
  const S3 = CROP_SIZE, L = 3, d = new Float32Array(S3 * S3 * L * 4), rng = new Rng(977);
  const dot3 = (l, x, y, v) => {
    const j = Math.floor(y);
    if (j < 0 || j >= S3) return;
    const o = (l * S3 * S3 + j * S3 + (Math.floor(x) % S3 + S3) % S3) * 4;
    d[o] = v;
    d[o + 3] = 1;
  };
  for (let l = 0; l < 2; l++) for (let k = 0, n2 = l ? 105 : 120; k < n2; k++) {
    const x0 = rng.next() * S3, tall = S3 * (l ? 0.55 + rng.next() * 0.42 : 0.7 + rng.next() * 0.2), lean = (rng.next() - 0.5) * (l ? 60 : 22), v = 0.45 + 0.5 * (k / n2), ear = 21 + rng.next() * 9;
    for (let y = 0; y < tall; y += 0.5) {
      const f = y / tall, x = x0 + lean * f * f, w = l ? 3.4 * (1 - f) + 0.6 : 0.8;
      for (let e = -w; e <= w; e += 0.7) dot3(l, x + e, y, v * (0.42 + 0.58 * f) * (l && Math.abs(e) < 0.6 ? 1.15 : 1));
    }
    if (!l) {
      const tip2 = x0 + lean, way2 = lean > 0 ? 1 : -1;
      for (let q = 0; q < ear; q += 0.5) {
        const f = q / ear, w = 2.1 * Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.15)) + 0.5;
        for (let e = -w; e <= w; e += 0.7) dot3(l, tip2 + way2 * f * f * 12 + e, tall + q, v * (1.05 + 0.18 * Math.sin(q * 1.3 + Math.abs(e))));
      }
      for (let b = -2; b <= 2; b++) for (let q = 0; q < 15; q += 0.5) dot3(l, tip2 + way2 * 9 + b * (1 + q * 0.16), tall + ear * 0.7 + q, v * 1.1);
      if (k % 3 === 0) {
        const at2 = tall * (0.3 + rng.next() * 0.4);
        for (let q = 0; q < 34; q += 0.4) for (let e = 0; e < 2.4; e += 0.7) dot3(l, x0 - way2 * q * 0.7, at2 + q * 0.5 - q * q * 0.013 + e, v * 0.72);
      }
    }
  }
  const o2 = 2 * S3 * S3 * 4;
  for (let i = 0; i < S3 * S3; i++) d[o2 + i * 4] = 0.25;
  for (let k = 0; k < 5200; k++) {
    const x = rng.next() * S3, y = rng.next() * S3, a = rng.next() * 6.28, v = 0.45 + rng.next() * 0.55;
    for (let q = 0; q < 6; q += 0.6) d[o2 + ((Math.floor(y + Math.sin(a) * q) % S3 + S3) % S3 * S3 + (Math.floor(x + Math.cos(a) * q) % S3 + S3) % S3) * 4] = v;
  }
  const waves = Array.from({ length: 14 }, () => [Math.floor(rng.next() * 7) - 3, Math.floor(rng.next() * 7) - 3, rng.next() * 6.28]);
  for (let y = 0; y < S3; y++) for (let x = 0; x < S3; x++) {
    let v = 0;
    for (const [a, b, p] of waves) v += Math.sin((a * x + b * y) / S3 * 6.2832 + p);
    d[o2 + (y * S3 + x) * 4 + 1] = Math.min(1, Math.max(0, 0.5 + v * 0.11));
    d[o2 + (y * S3 + x) * 4 + 3] = 1;
  }
  const out = [];
  let cur = d, n = S3;
  for (; ; ) {
    const b = new Uint8Array(n * n * L * 4);
    for (let l = 0; l < L; l++) {
      const o = l * n * n * 4;
      let gain = 1;
      if (n < S3 && l < 2) {
        const want = l ? 0.5 : 0.42;
        let lo = 1, hi = 6;
        for (let q = 0; q < 12; q++) {
          const g = (lo + hi) / 2;
          let c = 0;
          for (let i = 0; i < n * n; i++) if (cur[o + i * 4 + 3] * g > 0.5) c++;
          if (c / (n * n) < want) lo = g;
          else hi = g;
        }
        gain = hi;
      }
      for (let i = 0; i < n * n; i++) {
        const p = o + i * 4, a = cur[p + 3];
        b[p] = Math.min(255, (l < 2 ? a > 4e-3 ? cur[p] / a : 0.55 : cur[p]) * 200);
        b[p + 1] = cur[p + 1] * 255;
        b[p + 3] = Math.min(255, a * gain * 255);
      }
    }
    out.push(b);
    if (n === 1) break;
    const m = n / 2, next = new Float32Array(m * m * L * 4);
    for (let l = 0; l < L; l++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) {
      const p = (l * n * n + y * 2 * n + x * 2) * 4 + k;
      next[(l * m * m + y * m + x) * 4 + k] = (cur[p] + cur[p + 4] + cur[p + n * 4] + cur[p + n * 4 + 4]) / 4;
    }
    cur = next;
    n = m;
  }
  return out;
}

// src/render/shapes.ts
var STUFF = { cloth: 0, camo: 1, glow: 2, steel: 3, skin: 4, poly: 5, glass: 6 };
var TINT = [1, 1, 1, -1];
var shade = (k) => [k, k, k, -1];
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var nrm = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var Kit = class {
  /** `fine`: for a man close by; otherwise small parts are left out and round things have fewer sides */
  constructor(fine) {
    this.fine = fine;
    this.mesh = new MeshBuilder(10);
  }
  n(k) {
    return this.fine ? k : Math.max(5, Math.round(k * 0.45));
  }
  /** any solid: corners and triangles. Edges flatter than `crease` (as a cosine) are smoothed over */
  solid(P, T, col, crease = 0.6) {
    const key = P.map((p) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`), F = [];
    let vol = 0;
    for (let i = 0; i < T.length; i += 3) {
      const t = [T[i], T[i + 1], T[i + 2]], n = crs(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]]));
      if (Math.hypot(...n) < 1e-12) continue;
      vol += dot(P[t[0]], n);
      F.push({ n, u: nrm(n), t });
    }
    if (vol < 0) for (const f of F) {
      f.n = [-f.n[0], -f.n[1], -f.n[2]];
      f.u = [-f.u[0], -f.u[1], -f.u[2]];
      f.t.reverse();
    }
    const at2 = /* @__PURE__ */ new Map(), made = /* @__PURE__ */ new Map();
    for (const f of F) for (const i of f.t) {
      const l = at2.get(key[i]);
      if (l) l.push(f);
      else at2.set(key[i], [f]);
    }
    for (const f of F) {
      const id = f.t.map((i) => {
        const s = [0, 0, 0];
        for (const g of at2.get(key[i])) if (dot(g.u, f.u) > crease) {
          s[0] += g.n[0];
          s[1] += g.n[1];
          s[2] += g.n[2];
        }
        const n = nrm(s), k = `${key[i]}|${n.map((x) => Math.round(x * 200))}`;
        let v = made.get(k);
        if (v === void 0) {
          v = this.mesh.vertex(...P[i], ...n, ...typeof col === "function" ? col(P[i]) : col);
          made.set(k, v);
        }
        return v;
      });
      this.mesh.tri(id[0], id[1], id[2]);
    }
  }
  /** rings of equal count joined one to the next, closed at both ends */
  loft(R, col, crease = 0.35, caps = true) {
    const P = R.flat(), n = R[0].length, T = [];
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n;
      T.push(a, b, a + n, b, b + n, a + n);
    }
    if (caps) for (const j of [0, R.length - 1]) {
      const c = P.length;
      P.push(R[j].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]));
      for (let i = 0; i < n; i++) {
        const a = j * n + i, b = j * n + (i + 1) % n;
        if (j) T.push(a, b, c);
        else T.push(b, a, c);
      }
    }
    this.solid(P, T, col, crease);
  }
  /** turned on a lathe: [how far along from a to b in metres, radius]; `cut` alternates the radius to make a knurled knob */
  lathe(a, b, pr, col, seg = 14, cut = 0) {
    const u = nrm(sub(b, a)), x = nrm(crs(Math.abs(u[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], u)), y = crs(u, x), n = this.n(seg);
    if (!this.fine) {
      const top = Math.max(...pr.map((q) => q[1]));
      pr = pr.filter((q, i) => !i || i === pr.length - 1 || Math.abs(q[1] - pr[i - 1][1]) > top * 0.2 || Math.abs(q[1] - pr[i + 1][1]) > top * 0.2);
    }
    this.loft(pr.map(([t, r]) => Array.from({ length: n }, (_, i) => {
      const q = i / n * Math.PI * 2 + Math.PI / n, R = r * (i % 2 && this.fine ? 1 - cut : 1), c = Math.cos(q) * R, s = Math.sin(q) * R;
      return [0, 1, 2].map((k) => a[k] + u[k] * t + x[k] * c + y[k] * s);
    })), col, cut ? 0.9 : 0.75);
  }
  rod(a, b, r, col, seg = 10) {
    const l = Math.hypot(...sub(b, a)), e = Math.min(r * 0.25, l * 0.2);
    this.lathe(a, b, [[0, r - e], [e, r], [l - e, r], [l, r - e]], col, seg);
  }
  /** a box with its edges taken off */
  box(c, s, col, bevel = 4e-3, turn4 = 0) {
    const h = s.map((x) => x / 2), b = Math.min(bevel, h[0] * 0.9, h[1] * 0.9, h[2] * 0.9), ct = Math.cos(turn4), st2 = Math.sin(turn4), put2 = (x, y, z) => [c[0] + x, c[1] + y * ct + z * st2, c[2] + z * ct - y * st2];
    if (!this.fine) {
      const P = [];
      for (const z of [-1, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(put2(x * h[0], y * h[1], z * h[2]));
      this.solid(P, [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7], col, 0.9);
      return;
    }
    const ring = (z, i) => {
      const X = h[0] - i, Y = h[1] - i;
      return [[-X + b, -Y], [X - b, -Y], [X, -Y + b], [X, Y - b], [X - b, Y], [-X + b, Y], [-X, Y - b], [-X, -Y + b]].map(([x, y]) => put2(x, y, z));
    };
    const cap = (z) => {
      const X = h[0] - b, Y = h[1] - b;
      return [[-X, -Y], [X, -Y], [X, -Y], [X, Y], [X, Y], [-X, Y], [-X, Y], [-X, -Y]].map(([x, y]) => put2(x, y, z));
    };
    this.loft([cap(-h[2]), ring(-h[2] + b, 0), ring(h[2] - b, 0), cap(h[2])], col, 0.68);
  }
  /** a side view, as [forward, up] corners, cut from a plank of this width */
  plank(side, width, col, bevel = 4e-3, x = 0) {
    const n = side.length, area = side.reduce((s, p, i) => s + p[0] * side[(i + 1) % n][1] - side[(i + 1) % n][0] * p[1], 0), S3 = area < 0 ? [...side].reverse() : side, b = this.fine ? bevel : 0;
    const inset = S3.map((p, i) => {
      const q = S3[(i + n - 1) % n], r = S3[(i + 1) % n], e = (a, c) => {
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
      }, m = e(q, p), k = e(p, r), d = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]);
      return [p[0] + (m[0] + k[0]) / d * b, p[1] + (m[1] + k[1]) / d * b];
    });
    const w = width / 2, P = [], T = [];
    for (const [q, X] of b ? [[inset, -w], [S3, -w + b], [S3, w - b], [inset, w]] : [[S3, -w], [S3, w]]) for (const [z, y] of q) P.push([x + X, y, z]);
    const L = P.length / n;
    for (let j = 0; j + 1 < L; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, c = j * n + (i + 1) % n;
      T.push(a, a + n, c, c, a + n, c + n);
    }
    const I = S3.map((_, i) => i), o = (a, c, d) => (S3[c][0] - S3[a][0]) * (S3[d][1] - S3[a][1]) - (S3[c][1] - S3[a][1]) * (S3[d][0] - S3[a][0]);
    for (let guard = 0; I.length > 2 && guard < 400; guard++) for (let i = 0; i < I.length; i++) {
      const a = I[(i + I.length - 1) % I.length], c = I[i], d = I[(i + 1) % I.length];
      if (I.length > 3 && (o(a, c, d) <= 0 || I.some((k) => k !== a && k !== c && k !== d && o(a, c, k) >= 0 && o(c, d, k) >= 0 && o(d, a, k) >= 0))) continue;
      T.push(a, c, d, a + n * (L - 1), d + n * (L - 1), c + n * (L - 1));
      I.splice(i, 1);
      break;
    }
    this.solid(P, T, col, 0.68);
  }
  ball(c, r, col, seg = 12) {
    const n = this.n(seg), m = Math.max(4, Math.round(n * 0.6));
    this.loft(Array.from({ length: m + 1 }, (_, j) => {
      const a = j / m * Math.PI, s = Math.max(2e-3, Math.sin(a)), y = -Math.cos(a);
      return Array.from({ length: n }, (_2, i) => {
        const q = i / n * Math.PI * 2;
        return [c[0] + Math.sin(q) * s * r[0], c[1] + y * r[1], c[2] + Math.cos(q) * s * r[2]];
      });
    }), col, -0.2);
  }
  /** a round bar bent through these points, with rounded ends: fingers, straps, wires. `flat` presses it thin along x, y or z */
  bend(pts, r, col, seg = 8, steps = 3, round2 = true) {
    const N2 = pts.length, R = (i) => typeof r === "number" ? r : r[i], C = [], q = this.fine ? steps : 1;
    for (let i = 0; i + 1 < N2; i++) for (let s = 0; s < q || i === N2 - 2 && s === q; s++) {
      const t = s / q, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(N2 - 1, i + 2)], t2 = t * t, t3 = t2 * t;
      C.push([[0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)), R(i) + (R(i + 1) - R(i)) * t]);
    }
    const n = this.n(seg), rings = [], u0 = nrm(sub(C[1][0], C[0][0]));
    let x = nrm(crs(Math.abs(u0[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], u0));
    const M = C.length;
    const ring = (o, u, w, push) => {
      const y = crs(u, x);
      rings.push(Array.from({ length: n }, (_, i) => {
        const a = i / n * Math.PI * 2;
        return [0, 1, 2].map((k) => o[k] + u[k] * push + (x[k] * Math.cos(a) + y[k] * Math.sin(a)) * w);
      }));
    };
    C.forEach(([o, w], i) => {
      const u = nrm(sub(C[Math.min(M - 1, i + 1)][0], C[Math.max(0, i - 1)][0])), d = dot(x, u);
      x = nrm([x[0] - u[0] * d, x[1] - u[1] * d, x[2] - u[2] * d]);
      if (!i && round2) {
        ring(o, u, w * 0.35, -w * 0.9);
        ring(o, u, w * 0.8, -w * 0.55);
      }
      ring(o, u, w, 0);
      if (i === M - 1 && round2) {
        ring(o, u, w * 0.8, w * 0.55);
        ring(o, u, w * 0.35, w * 0.9);
      }
    });
    this.loft(rings, col, 0.2);
  }
  /** a strap of this width across x, lying through these points of [y, z] */
  strap(x, pts, width, thick, col, lean = 0) {
    const n = pts.length, R = pts.map(([y, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = -(b[1] - a[1]) / l * thick, nz = (b[0] - a[0]) / l * thick, X = x + lean * i / (n - 1), w = width / 2;
      return [[X - w, y - ny, z - nz], [X + w, y - ny, z - nz], [X + w, y + ny, z + nz], [X - w, y + ny, z + nz]];
    });
    this.loft(R, col, 0.7);
  }
};

// src/render/gear.ts
var S2 = /* @__PURE__ */ ((S3) => {
  S3[S3["TUBE"] = 0] = "TUBE";
  S3[S3["BALL"] = 1] = "BALL";
  S3[S3["BOX"] = 2] = "BOX";
  S3[S3["TAPER"] = 3] = "TAPER";
  S3[S3["LIMB"] = 4] = "LIMB";
  S3[S3["SKIRT"] = 5] = "SKIRT";
  S3[S3["TORSO"] = 6] = "TORSO";
  S3[S3["PLATES"] = 7] = "PLATES";
  S3[S3["VEST"] = 8] = "VEST";
  S3[S3["RIG"] = 9] = "RIG";
  S3[S3["HEAD"] = 10] = "HEAD";
  S3[S3["BEARD"] = 11] = "BEARD";
  S3[S3["HELMET"] = 12] = "HELMET";
  S3[S3["TUBES"] = 13] = "TUBES";
  S3[S3["TURBAN"] = 14] = "TURBAN";
  S3[S3["PAKOL"] = 15] = "PAKOL";
  S3[S3["HAIR"] = 16] = "HAIR";
  S3[S3["BOOT"] = 17] = "BOOT";
  S3[S3["HAND_R"] = 18] = "HAND_R";
  S3[S3["HAND_L"] = 19] = "HAND_L";
  S3[S3["RIFLE"] = 20] = "RIFLE";
  S3[S3["CARBINE"] = 21] = "CARBINE";
  S3[S3["AK"] = 22] = "AK";
  S3[S3["MAG_RIFLE"] = 23] = "MAG_RIFLE";
  S3[S3["MAG_CARBINE"] = 24] = "MAG_CARBINE";
  S3[S3["MAG_AK"] = 25] = "MAG_AK";
  S3[S3["COUNT"] = 26] = "COUNT";
  return S3;
})(S2 || {});
var { cloth, camo, steel, skin, poly, glass } = STUFF;
var BLACK = [0.075, 0.078, 0.082, poly];
var METAL = [0.095, 0.098, 0.105, steel];
var HOLE = [0.012, 0.012, 0.012, cloth];
var LENS = [0.03, 0.035, 0.06, glass];
var TAN = [0.33, 0.29, 0.21, poly];
var TAN_D = [0.25, 0.22, 0.16, poly];
var WEB = [0.33, 0.31, 0.215, cloth];
var WEB_D = [0.25, 0.235, 0.16, cloth];
var WEB_L = [0.39, 0.365, 0.26, cloth];
var G2 = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
var rough = (p) => Math.sin(p[0] * 310 + p[1] * 170) * Math.sin(p[1] * 260 - p[2] * 190) * Math.sin(p[2] * 330 + p[0] * 120);
function lathed(fine, pr, seg = 12) {
  const k = new Kit(fine);
  k.lathe([0, 0, 0], [0, 1, 0], pr, TINT, seg);
  return k.mesh;
}
function limb(fine) {
  const k = new Kit(fine), n = fine ? 16 : 8, m = fine ? 18 : 5, R = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m, y = -0.05 + t * 1.1, end = Math.sqrt(clamp(1 - Math.max(0, (0.09 - t) / 0.09, (t - 0.94) / 0.06) ** 2, 0.02, 1)), r = lerp(1, 0.66, smoothstep(0.15, 1, t)) * end, w = fine ? 0.05 * (1 - 0.75 * Math.sin(clamp(t, 0, 1) * Math.PI)) + 0.012 : 0;
    R.push(Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2, q = r * (1 + w * Math.sin(t * 38 + Math.sin(a + 0.6) * 2.4) + w * 0.5 * Math.sin(a * 3 + t * 9));
      return [Math.sin(a) * q, y, Math.cos(a) * q];
    }));
  }
  k.loft(R, (p) => shade(0.82 + 0.18 * smoothstep(0, 0.22, p[1]) * smoothstep(1.02, 0.84, p[1])), -0.3);
  return k.mesh;
}
function skirt(fine) {
  const k = new Kit(fine), n = fine ? 28 : 10, m = fine ? 8 : 3;
  k.loft(Array.from({ length: m + 1 }, (_, j) => {
    const t = j / m, r = lerp(1, 0.72, smoothstep(0, 0.75, t));
    return Array.from({ length: n }, (_2, i) => {
      const a = i / n * Math.PI * 2, q = r * (1 + (fine ? 0.055 : 0) * (1 - t) * Math.sin(a * 7 + t * 2) + 0.03 * Math.sin(a * 3 + 1));
      return [Math.sin(a) * q, t, Math.cos(a) * q];
    });
  }), (p) => shade(0.8 + 0.2 * smoothstep(0, 0.12, p[1])), -0.2);
  return k.mesh;
}
var TRUNK = [[-0.1, 0.13, 0.09, 0], [-0.07, 0.152, 0.108, 0], [0.02, 0.156, 0.112, 0], [0.13, 0.145, 0.104, 4e-3], [0.24, 0.158, 0.112, 8e-3], [0.34, 0.176, 0.12, 8e-3], [0.41, 0.186, 0.112, 0], [0.45, 0.172, 0.096, -6e-3], [0.485, 0.132, 0.08, -0.012], [0.515, 0.088, 0.07, -0.014], [0.545, 0.064, 0.063, -0.012]];
var around2 = (w, d, a, pow = 0.82) => {
  const s = Math.sin(a), c = Math.cos(a);
  return [Math.sign(s) * Math.abs(s) ** pow * w, Math.sign(c) * Math.abs(c) ** pow * d];
};
var trunkAt = (y) => {
  let i = 0;
  while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++;
  const a = TRUNK[i], b = TRUNK[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
};
function torso(fine) {
  const k = new Kit(fine), n = fine ? 24 : 10, ys = fine ? Array.from({ length: 21 }, (_, i) => -0.1 + i * 0.03225) : TRUNK.map((t) => t[0]);
  k.loft(ys.map((y) => {
    const [w, d, z] = trunkAt(y);
    return Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2, f = fine ? 1 + 0.02 * Math.sin(y * 95 + Math.sin(a * 2) * 2) * smoothstep(0.35, 0.1, y) : 1, [X, Z2] = around2(w * f, d * f, a);
      return [X, y, Z2 + z];
    });
  }), TINT, -0.2);
  if (fine) for (const x of [1, -1]) k.bend([[0, 0.552, -0.072], [x * 0.052, 0.549, -0.05], [x * 0.068, 0.54, -8e-3], [x * 0.052, 0.522, 0.045], [x * 0.012, 0.486, 0.08]], [0.011, 0.012, 0.012, 0.012, 9e-3], shade(0.9), 7);
  return k.mesh;
}
function plates(fine) {
  const k = new Kit(fine), band = (y0, y1, g, c) => k.loft([y0, y0 + 8e-3, y1 - 8e-3, y1].map((y, j) => {
    const [w, d, z] = trunkAt((y0 + y1) / 2), e = g - (j % 3 ? 0 : 6e-3);
    return Array.from({ length: fine ? 24 : 10 }, (_, i) => {
      const [X, Z2] = around2(w + e, d + e, i / (fine ? 24 : 10) * Math.PI * 2);
      return [X, y, Z2 + z];
    });
  }), c, 0.5);
  band(0.13, 0.28, 0.016, WEB_D);
  band(-0.01, 0.045, 0.014, [0.2, 0.19, 0.135, cloth]);
  const front = [[-0.128, 0.12], [0.128, 0.12], [0.135, 0.16], [0.135, 0.33], [0.095, 0.425], [-0.095, 0.425], [-0.135, 0.33], [-0.135, 0.16]];
  for (const [z, th] of [[0.128, 1], [-0.12, -1]]) {
    const ring = (g, d) => front.map(([x, y]) => [x * g, 0.27 + (y - 0.27) * g, z + d * th - Math.abs(x) * 0.16 * th]);
    k.loft([ring(0.96, -0.02), ring(1, -8e-3), ring(1, 0.014), ring(0.93, 0.024)], WEB, 0.6);
  }
  for (const s of [1, -1]) k.strap(s * 0.105, [[0.4, 0.135], [0.46, 0.105], [0.492, 0.03], [0.482, -0.05], [0.42, -0.115]], 0.055, 9e-3, WEB_D, -s * 8e-3);
  for (const x of [-0.083, 0, 0.083]) {
    k.box([x, 0.165, 0.166 - Math.abs(x) * 0.16], [0.074, 0.13, 0.036], WEB_L, 9e-3);
    k.box([x, 0.222, 0.168 - Math.abs(x) * 0.16], [0.078, 0.036, 0.042], WEB, 8e-3);
    if (fine) {
      k.box([x, 0.205, 0.191 - Math.abs(x) * 0.16], [0.02, 0.03, 4e-3], WEB_D, 1e-3);
      k.box([x, 0.246, 0.164 - Math.abs(x) * 0.16], [0.056, 0.02, 0.02], BLACK, 4e-3);
    }
  }
  k.box([0, 0.345, 0.155], [0.13, 0.062, 0.022], WEB_L, 7e-3);
  k.box([0.098, 0.335, 0.142], [0.05, 0.115, 0.036], BLACK, 6e-3);
  k.rod([0.112, 0.39, 0.142], [0.118, 0.5, 0.136], 45e-4, BLACK, 6);
  k.box([-0.1, 0.325, 0.138], [0.05, 0.075, 0.03], WEB_L, 8e-3);
  if (fine) {
    for (const y of [0.29, 0.31]) k.box([0, y, 0.153], [0.2, 9e-3, 4e-3], WEB_L, 1e-3);
    k.box([0, 0.35, 0.168], [0.07, 0.026, 3e-3], [0.2, 0.19, 0.13, cloth], 1e-3);
    k.rod([0.085, 0.392, 0.142], [0.085, 0.405, 0.142], 8e-3, BLACK, 8);
    k.bend([[0.1, 0.39, 0.142], [0.07, 0.43, 0.135], [0.09, 0.47, 0.095], [0.11, 0.51, 0.02]], 35e-4, BLACK, 5);
    k.bend([[-0.09, 0.42, -0.1], [-0.115, 0.5, -0.02], [-0.11, 0.47, 0.09], [-0.085, 0.38, 0.15], [-0.075, 0.3, 0.155]], 65e-4, [0.19, 0.18, 0.13, cloth], 6);
    k.rod([-0.066, 0.365, 0.17], [-0.03, 0.365, 0.17], 7e-3, [0.12, 0.13, 0.1, cloth], 6);
  }
  k.box([0.168, -0.02, 0.03], [0.05, 0.12, 0.09], WEB_L, 0.012);
  k.box([-0.168, -0.03, -0.02], [0.045, 0.13, 0.1], WEB, 0.012);
  k.box([0.09, -5e-3, -0.13], [0.11, 0.09, 0.05], WEB, 0.012);
  k.box([0, 0.018, 0.132], [0.05, 0.036, 0.012], BLACK, 4e-3);
  k.box([0, 0.315, -0.215], [0.285, 0.37, 0.145], WEB, 0.03);
  k.box([0, 0.49, -0.215], [0.295, 0.075, 0.165], WEB_L, 0.026);
  k.box([0, 0.24, -0.3], [0.215, 0.19, 0.055], WEB_L, 0.018);
  for (const s of [1, -1]) k.box([s * 0.158, 0.25, -0.21], [0.05, 0.2, 0.1], WEB_D, 0.018);
  if (fine) {
    for (const s of [1, -1]) {
      k.strap(s * 0.075, [[0.53, -0.2], [0.515, -0.302], [0.42, -0.306], [0.34, -0.33], [0.24, -0.334], [0.14, -0.31]], 0.022, 25e-4, WEB_D);
      k.box([s * 0.075, 0.385, -0.308], [0.03, 0.02, 0.01], BLACK, 3e-3);
    }
    for (const y of [0.2, 0.235, 0.27]) k.box([0, y, -0.329], [0.19, 0.012, 3e-3], WEB_D, 1e-3);
    k.box([0, 0.415, -0.292], [0.19, 8e-3, 6e-3], WEB_D, 2e-3);
    k.bend([[-0.13, 0.13, -0.24], [0, 0.118, -0.25], [0.13, 0.13, -0.24]], 0.04, [0.3, 0.28, 0.2, cloth], 10);
  }
  k.bend([[0.13, 0.42, -0.17], [0.14, 0.62, -0.18], [0.155, 0.85, -0.2]], [45e-4, 35e-4, 2e-3], BLACK, 5);
  return k.mesh;
}
function vest(fine) {
  const k = new Kit(fine), n = fine ? 26 : 10, ys = [0.03, 0.1, 0.2, 0.3, 0.38, 0.43, 0.462], P = [], T = [], gap = (y) => 0.2 + 0.5 * smoothstep(0.25, 0.46, y), g = 0.014;
  for (const e of [g, g - 0.01]) for (const y of ys) {
    const [w, d, z] = trunkAt(y);
    for (let i = 0; i <= n; i++) {
      const q = gap(y), a = q + i / n * (Math.PI * 2 - q * 2), [X, Z2] = around2(w + e, d + e, a);
      P.push([X, y, Z2 + z]);
    }
  }
  const m = n + 1, h = ys.length;
  for (const o of [0, 1]) for (let j = 0; j + 1 < h; j++) for (let i = 0; i < n; i++) {
    const a = o * m * h + j * m + i;
    if (o) T.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
    else T.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
  }
  k.solid(P, T, TINT, 0.2);
  if (fine) for (const s of [1, -1]) {
    k.box([s * 0.1, 0.13, 0.117], [0.075, 0.075, 0.012], shade(0.85), 4e-3);
    k.bend(ys.map((y) => {
      const [w, d, z] = trunkAt(y), [X, Z2] = around2(w + g, d + g, gap(y));
      return [s * X, y, Z2 + z];
    }), 6e-3, shade(0.75), 5, 1);
  }
  return k.mesh;
}
function rig(fine) {
  const k = new Kit(fine), c = [0.31, 0.3, 0.185, cloth], d = [0.235, 0.225, 0.14, cloth], z = (x) => 0.142 - Math.abs(x) * 0.2;
  for (const x of [-0.096, -0.032, 0.032, 0.096]) {
    k.box([x, 0.2, z(x)], [0.058, 0.18, 0.042], c, 0.011);
    k.box([x, 0.277, z(x) + 4e-3], [0.062, 0.05, 0.046], d, 9e-3);
    if (fine) {
      k.box([x, 0.245, z(x) + 0.026], [0.014, 0.032, 4e-3], [0.2, 0.15, 0.09, cloth], 1e-3);
      k.ball([x, 0.235, z(x) + 0.028], [5e-3, 5e-3, 4e-3], [0.4, 0.33, 0.16, steel], 6);
    }
  }
  for (const s of [1, -1]) {
    k.box([s * 0.148, 0.19, 0.075], [0.035, 0.12, 0.07], c, 0.01);
    k.strap(s * 0.09, [[0.3, 0.13], [0.4, 0.133], [0.462, 0.09], [0.487, 0.01], [0.465, -0.075], [0.38, -0.127], [0.24, -0.13]], 0.032, 4e-3, d, -s * 0.13);
    k.bend([[s * 0.15, 0.19, 0.06], [s * 0.172, 0.19, 0], [s * 0.12, 0.19, -0.1], [0, 0.19, -0.125]], 9e-3, d, 5);
  }
  return k.mesh;
}
function face2(y, a) {
  const c = clamp(y / 0.116, -1, 1), up = y > 0, r = Math.sqrt(Math.max(0, 1 - Math.abs(c) ** (up ? 2.5 : 3.4))), s = Math.sin(a), f = Math.cos(a), jaw = smoothstep(-0.01, -0.105, y);
  let x = s * r * lerp(0.075, 0.057, jaw), z = f * r * (f > 0 ? lerp(0.089, 0.084, jaw) : lerp(0.098, 0.05, jaw)) + 0.012 * jaw;
  if (f > 0) x *= 1 + 0.1 * f * Math.abs(s);
  if (f > 0) {
    const q = Math.abs(x), k = smoothstep(0, 0.35, f), nose = smoothstep(0.034, -0.026, y) * smoothstep(-0.044, -0.031, y);
    z += k * (0.027 * nose * G2(x, 0, 85e-4 + 6e-3 * smoothstep(0, -0.03, y)) + 5e-3 * G2(x, 0, 0.012) * G2(y, 0.03, 0.014) - 0.0125 * G2(q, 0.031, 0.0155) * G2(y, 0.02, 0.0125) + 5e-3 * G2(q, 0.028, 0.02) * G2(y, 0.041, 8e-3) + 5e-3 * G2(q, 0.043, 0.016) * G2(y, -0.012, 0.016) + 55e-4 * G2(x, 0, 0.021) * (G2(y, -0.054, 55e-4) + G2(y, -0.068, 6e-3)) - 3e-3 * G2(x, 0, 0.026) * G2(y, -0.061, 4e-3) + 7e-3 * G2(x, 0, 0.018) * G2(y, -0.097, 0.014) - 4e-3 * G2(q, 0.04, 0.012) * G2(y, -0.045, 0.018));
  }
  return [x, y, z];
}
function skull(k, col, grow) {
  const n = k.fine ? 36 : 12, m = k.fine ? 34 : 9, R = [];
  for (let j = 0; j <= m; j++) {
    const y = k.fine ? -0.1155 + 0.231 * (0.5 - 0.5 * Math.cos(Math.PI * (0.12 + 0.76 * j / m)) - 0.0351) / 0.9298 : -0.115 * Math.cos(j / m * Math.PI);
    R.push(Array.from({ length: n }, (_, i) => {
      const s = i / n * 2 - 1, a = Math.PI * Math.sign(s) * Math.abs(s) ** (k.fine ? 1.45 : 1), p = face2(y, a), g = grow ? grow(p) : 0, l = Math.hypot(...p) || 1;
      return [p[0] + p[0] / l * g, p[1] + p[1] / l * g, p[2] + p[2] / l * g];
    }));
  }
  k.loft(R, col, -0.3);
}
function head(fine, beard) {
  const k = new Kit(fine), H = [0.13, 0.13, 0.14], on = (p) => {
    const q = Math.abs(p[0]), edge = -0.047 + 0.062 * smoothstep(0.036, 0.066, q) + 4e-3 * rough(p), low = smoothstep(edge + 6e-3, edge - 6e-3, p[1]), mouth = smoothstep(0.026, 0.017, q) * smoothstep(-0.047, -0.053, p[1]) * smoothstep(-0.077, -0.071, p[1]), lip = smoothstep(-0.037, -0.042, p[1]) * smoothstep(0.036, 0.029, q) * smoothstep(-0.06, -0.05, p[1]);
    return smoothstep(-0.03, -5e-3, p[2]) * (1 - mouth) * Math.max(low, lip);
  };
  skull(k, (p) => {
    const bd = beard ? on(p) : 0, t = 0.85 + 0.6 * rough(p);
    const q = Math.abs(p[0]), F = p[2] > 0.03 ? 1 : 0, dark = 1 - 0.3 * F * G2(q, 0.031, 0.015) * G2(p[1], 0.021, 0.011) - 0.25 * F * G2(p[0], 0, 0.02) * G2(p[1], -0.041, 6e-3) - 0.3 * smoothstep(-0.095, -0.115, p[1]), lips = F * smoothstep(0.024, 0.016, q) * smoothstep(-0.05, -0.054, p[1]) * smoothstep(-0.073, -0.068, p[1]), warm = F * (G2(q, 0.045, 0.014) * G2(p[1], -0.015, 0.014) + G2(p[0], 0, 0.012) * G2(p[1], -0.025, 0.01)) * 0.08, st2 = beard ? 0 : 0.1 * smoothstep(-0.03, -0.055, p[1]) * smoothstep(-0.01, 0.03, p[2]) * (1 - lips);
    return [lerp(dark * (1 + warm * 0.5 - 0.14 * lips) * (1 - st2), H[0] * t, bd), lerp(dark * (1 - warm * 0.5 - 0.24 * lips) * (1 - st2 * 0.9), H[1] * t, bd), lerp(dark * (1 - warm * 0.5 - 0.2 * lips) * (1 - st2 * 0.6), H[2] * t, bd), -1];
  }, beard ? (p) => on(p) * (7e-3 + 0.018 * smoothstep(-0.05, -0.105, p[1]) + (fine ? 4e-3 * rough(p) : 0)) : void 0);
  if (beard) k.ball([0, -0.115, 0.05], [0.042, 0.042, 0.034], (p) => {
    const t = 0.85 + 0.6 * rough(p);
    return [H[0] * t, H[1] * t, H[2] * t, -1];
  }, 14);
  if (fine && !beard) k.bend([[0.021, -0.0605, 0.0775], [0.01, -0.0612, 0.0855], [0, -0.0605, 0.0875], [-0.01, -0.0612, 0.0855], [-0.021, -0.0605, 0.0775]], [12e-4, 16e-4, 16e-4, 16e-4, 12e-4], shade(0.32), 5);
  for (const s of [1, -1]) {
    k.ball([s * 0.077, 0, -8e-3], [9e-3, 0.029, 0.017], shade(0.92), 10);
    if (!fine) {
      k.ball([s * 0.031, 0.02, 0.075], [0.012, 6e-3, 8e-3], [0.09, 0.07, 0.06, skin], 8);
      continue;
    }
    k.ball([s * 0.08, 2e-3, -3e-3], [6e-3, 0.018, 9e-3], shade(0.62), 8);
    const e = [s * 0.031, 0.019, 0.0645];
    k.ball(e, [0.0135, 85e-4, 0.0125], [0.55, 0.52, 0.47, skin], 12);
    k.ball([e[0], e[1], e[2] + 92e-4], [56e-4, 56e-4, 42e-4], [0.1, 0.062, 0.035, glass], 10);
    k.ball([e[0], e[1], e[2] + 0.0118], [26e-4, 26e-4, 22e-4], [0.01, 0.01, 0.01, glass], 6);
    k.bend([[s * 0.0155, 0.0205, 0.0755], [s * 0.031, 0.0262, 0.0775], [s * 0.047, 0.0205, 0.0685]], [28e-4, 48e-4, 3e-3], shade(0.84), 6);
    k.bend([[s * 0.017, 0.0125, 0.0735], [s * 0.031, 98e-4, 0.0755], [s * 0.045, 0.0145, 0.068]], [2e-3, 34e-4, 22e-4], shade(0.86), 6);
    k.bend([[s * 0.012, 0.037, 0.0865], [s * 0.028, 0.0425, 0.0855], [s * 0.05, 0.037, 0.0725]], [32e-4, 38e-4, 2e-3], [0.09, 0.065, 0.045, skin], 6);
    k.ball([s * 85e-4, -0.034, 0.1], [35e-4, 2e-3, 4e-3], [0.12, 0.06, 0.045, skin], 6);
  }
  return k.mesh;
}
function hair(fine) {
  const k = new Kit(fine), on = (p) => p[1] > 0.066 || p[2] < 0.028 && p[1] > (p[2] > -0.02 ? 0.015 : -0.05);
  skull(k, (p) => {
    const t = 0.8 + 0.45 * rough(p);
    return [0.17 * t, 0.115 * t, 0.07 * t, skin];
  }, (p) => on(p) ? 0.011 + (fine ? 4e-3 * rough(p) : 0) : -0.012);
  return k.mesh;
}
function helmet(fine) {
  const k = new Kit(fine), n = fine ? 32 : 12, m = fine ? 10 : 4, o = [0, 0.03, -6e-3], R = [], low = (a) => {
    const f = Math.cos(a);
    return f > 0 ? lerp(-4e-3, 0.019, f) : lerp(-4e-3, -0.055, smoothstep(0.1, 0.85, -f));
  };
  const pt = (t, a, g) => {
    const y1 = clamp((low(a) + g * 0.3) / 0.112, -0.9, 0.9), th = lerp(0.02, Math.acos(y1), t), s = Math.sin(th);
    return [o[0] + Math.sin(a) * s * (0.107 + g), o[1] + Math.cos(th) * (0.112 + g), o[2] + Math.cos(a) * s * (0.128 + g)];
  };
  for (let j = 0; j <= m; j++) R.push(Array.from({ length: n }, (_, i) => pt(j / m, i / n * Math.PI * 2, 0)));
  R.push(Array.from({ length: n }, (_, i) => pt(1, i / n * Math.PI * 2, -0.012)));
  R.push(Array.from({ length: n }, (_, i) => pt(0.7, i / n * Math.PI * 2, -0.016)));
  k.loft(R, [0.42, 0.395, 0.29, camo], 0.3, false);
  k.box([0, 0.085, 0.108], [0.04, 0.046, 0.02], BLACK, 4e-3, 0.42);
  for (const s of [1, -1]) {
    k.ball([s * 0.093, -0.012, 0], [0.026, 0.041, 0.033], [0.17, 0.165, 0.12, poly], 14);
    if (fine) {
      k.ball([s * 0.108, -0.012, 0], [0.013, 0.029, 0.022], BLACK, 12);
      k.bend([[s * 0.104, 0.064, 0.055], [s * 0.112, 0.06, 0], [s * 0.103, 0.045, -0.062]], 75e-4, BLACK, 6);
      k.bend([[s * 0.102, 0.02, 0], [s * 0.108, 0.05, -3e-3]], 5e-3, BLACK, 6);
      k.bend([[s * 0.09, 0.03, 0.05], [s * 0.078, -0.045, 0.052], [s * 0.045, -0.1, 0.072], [0, -0.119, 0.088]], 45e-4, WEB_D, 6);
    }
  }
  if (fine) {
    k.bend([[0.1, -0.03, 0.02], [0.09, -0.055, 0.07], [0.045, -0.062, 0.108], [0.02, -0.062, 0.113]], [3e-3, 25e-4, 25e-4, 7e-3], BLACK, 6);
    k.box([0, 0.139, -0.03], [0.055, 5e-3, 0.07], WEB_L, 2e-3, -0.12);
    k.box([0, 0.075, -0.13], [0.05, 0.05, 0.022], BLACK, 7e-3, -0.3);
  }
  return k.mesh;
}
function nightTubes(fine) {
  const k = new Kit(fine);
  for (const s of [1, -1]) {
    k.lathe([s * 0.032, 0, -0.028], [s * 0.032, 0, 1], [[0, 0.013], [4e-3, 0.0185], [0.018, 0.0185], [0.022, 0.0155], [0.05, 0.016], [0.056, 0.0205], [0.076, 0.0205], [0.08, 0.018]], BLACK, 14);
    k.lathe([s * 0.032, 0, 0.0505], [s * 0.032, 0, 1], [[0, 0.014], [2e-3, 0.014]], LENS, 12);
  }
  k.box([0, 0.018, 4e-3], [0.07, 0.014, 0.03], BLACK, 4e-3);
  k.box([0, 0.036, -4e-3], [0.022, 0.04, 0.016], BLACK, 3e-3);
  return k.mesh;
}
function turban(fine) {
  const k = new Kit(fine);
  k.ball([0, 0.085, -0.012], [0.098, 0.068, 0.108], shade(0.85), 16);
  if (!fine) {
    k.ball([6e-3, 0.078, -0.01], [0.127, 0.045, 0.138], TINT, 18);
    k.ball([-0.01, 0.112, -0.016], [0.108, 0.04, 0.118], shade(0.93), 16);
  } else for (const [y, r, w, tx, tz, c] of [[0.058, 0.101, 0.024, 0.1, 0.16, 0.9], [0.07, 0.104, 0.024, -0.2, 0.1, 1], [0.088, 0.1, 0.025, 0.24, 0.06, 0.94], [0.104, 0.09, 0.025, -0.16, 0.14, 1.02], [0.12, 0.074, 0.024, 0.18, 0.05, 0.95]]) k.bend(Array.from({ length: 21 }, (_, i) => {
    const a = i / 20 * Math.PI * 2 + tx * 9, x = Math.sin(a), z = Math.cos(a);
    return [x * r * 0.96, y + x * tx * 0.09 + z * tz * 0.09, z * r * 1.07 - 0.012];
  }), w, (p) => shade(c * (0.94 + 0.06 * Math.sin(p[1] * 700 + p[0] * 60))), 9, 1, false);
  k.strap(0.075, [[0.075, -0.108], [0, -0.128], [-0.12, -0.125], [-0.24, -0.132]], 0.06, 5e-3, shade(0.9), 0.02);
  return k.mesh;
}
function pakol(fine) {
  const k = new Kit(fine);
  k.lathe([0, 0.04, -8e-3], [0, 1, -0.03], [[0, 0.092], [4e-3, 0.106], [0.014, 0.112], [0.026, 0.109], [0.031, 0.1], [0.034, 0.108], [0.045, 0.114], [0.058, 0.111], [0.066, 0.095], [0.072, 0.06], [0.074, 0.01]], (p) => shade(0.9 + 0.1 * smoothstep(0.03, 0.06, p[1])), 26);
  return k.mesh;
}
function boot(fine) {
  const k = new Kit(fine), n = fine ? 14 : 8, Z2 = [[-0.078, 0.02, -0.01], [-0.07, 0.034, 0.02], [-0.045, 0.039, 0.045], [0, 0.04, 0.05], [0.035, 0.041, 0.034], [0.07, 0.045, 0.012], [0.11, 0.047, -4e-3], [0.145, 0.042, -0.012], [0.166, 0.03, -0.02], [0.174, 0.014, -0.028]];
  k.loft(Z2.map(([z, w, top]) => Array.from({ length: n }, (_, i) => {
    const [X, Y] = around2(w, 1, i / n * Math.PI * 2, 0.7), lo = -0.046, mid = (top + lo) / 2;
    return [X, mid + Y * (top - lo) / 2, z];
  })), TINT, 0.1);
  k.loft(Z2.map(([z, w]) => {
    const W2 = w + 4e-3, up = -0.058 + 0.012 * smoothstep(0.12, 0.175, z);
    return [[-W2, up, z], [W2, up, z], [W2, -0.036, z], [-W2, -0.036, z]];
  }), [0.11, 0.095, 0.08, cloth], 0.7);
  if (fine) for (const [z, y] of [[0.028, 0.041], [0.044, 0.031], [0.06, 0.021], [0.076, 0.012]]) k.bend([[-0.026, y - 7e-3, z], [0, y + 4e-3, z], [0.026, y - 7e-3, z]], 28e-4, [0.13, 0.11, 0.085, cloth], 5, 2);
  return k.mesh;
}
function hand(fine, left) {
  const k = new Kit(fine), dark = (p) => shade(0.72 + 0.28 * smoothstep(0.018, 0.034, left ? Math.hypot(p[0] + 0.012, p[1] - 0.012) : Math.hypot(p[0], p[2])));
  if (!fine) {
    if (left) {
      k.ball([-4e-3, -0.02, 0], [0.042, 0.022, 0.05], TINT, 14);
      k.box([-0.043, 4e-3, 6e-3], [0.02, 0.055, 0.082], TINT);
      k.box([0.033, 0, -0.012], [0.02, 0.05, 0.035], TINT);
    } else {
      k.ball([-0.014, -8e-3, -0.022], [0.026, 0.044, 0.04], TINT, 14);
      k.box([-6e-3, -0.012, 0.028], [0.058, 0.062, 0.024], TINT);
      k.box([-0.028, 0.028, 0.025], [0.02, 0.02, 0.09], TINT);
    }
    return k.mesh;
  }
  if (left) {
    k.ball([2e-3, -0.026, -8e-3], [0.036, 0.018, 0.05], dark, 14);
    k.bend([[0.012, -0.036, -0.075], [6e-3, -0.03, -0.045], [0, -0.026, -0.01]], [0.028, 0.029, 0.026], dark, 12);
    for (let i = 0; i < 4; i++) {
      const z = 0.036 - i * 0.0215;
      k.bend([[-4e-3, -0.029, z], [-0.03, -0.028, z + 2e-3], [-0.0475, -9e-3, z + 3e-3], [-0.046, 0.017, z + 3e-3], [-0.039, 0.032, z + 2e-3]], [0.0115, 0.0112, 0.0105, 98e-4, 85e-4], dark, 8);
      if (fine) k.ball([-0.037, -0.0265, z + 2e-3], [0.0105, 0.0105, 95e-4], dark, 8);
    }
    k.bend([[0.02, -0.03, -0.045], [0.034, -0.012, -0.022], [0.034, 0.012, 2e-3], [0.026, 0.026, 0.014]], [0.015, 0.0135, 0.0115, 95e-4], dark, 8);
  } else {
    k.ball([-0.017, -4e-3, -0.028], [0.021, 0.041, 0.031], dark, 14);
    k.bend([[-8e-3, -0.012, -0.085], [-0.014, -6e-3, -0.058], [-0.016, -4e-3, -0.03]], [0.027, 0.029, 0.026], dark, 12);
    for (let i = 0; i < 3; i++) {
      const y = 6e-3 - i * 0.0205, b = -i * 7e-3;
      k.bend([[-0.029, y, -0.022 + b], [-0.032, y, 0.012 + b], [-0.016, y - 1e-3, 0.036 + b], [0.014, y - 2e-3, 0.033 + b], [0.027, y - 2e-3, 0.014 + b]], [0.0115, 0.0112, 0.0105, 98e-4, 85e-4], dark, 8);
      if (fine) k.ball([-0.034, y, 8e-3 + b], [95e-4, 0.0105, 0.0105], dark, 8);
    }
    k.bend([[-0.028, 0.027, -0.015], [-0.032, 0.03, 0.02], [-0.026, 0.028, 0.05], [-0.014, 0.024, 0.07]], [0.0115, 0.0108, 98e-4, 82e-4], dark, 8);
    k.bend([[-0.012, 0.03, -0.045], [0.014, 0.036, -0.034], [0.028, 0.03, -6e-3], [0.026, 0.024, 0.018]], [0.015, 0.0135, 0.0115, 92e-4], dark, 8);
  }
  return k.mesh;
}
var Z = (z, y, x = 0) => [x, y, z];
var rail = (k, z0, z1, y, w = 0.021, c = METAL) => {
  k.box([0, y - 25e-4, (z0 + z1) / 2], [w * 0.8, 5e-3, z1 - z0], c, 1e-3);
  if (k.fine) for (let z = z0 + 3e-3; z < z1 - 4e-3; z += 0.0105) k.box([0, y + 15e-4, z + 25e-4], [w, 42e-4, 55e-4], c, 12e-4);
  else k.box([0, y + 1e-3, (z0 + z1) / 2], [w, 4e-3, z1 - z0], c);
};
var muffler = (k, y, z0, z1, r, c) => {
  const L = z1 - z0;
  k.lathe(Z(z0, y), Z(z1, y), [[0, r * 0.6], [6e-3, r * 0.92], [0.03, r * 0.92], [0.034, r], [L * 0.5, r], [L - 6e-3, r], [L, r * 0.86]], c, 18);
  if (k.fine) {
    for (let i = 0; i < 3; i++) k.lathe(Z(z0 + 0.04 + i * 0.012, y), Z(z1, y), [[0, r * 1.005], [1e-3, r * 1.035], [5e-3, r * 1.035], [6e-3, r * 1.005]], c, 18);
    k.rod(Z(z1 - 1e-3, y), Z(z1 + 6e-4, y), 55e-4, HOLE, 10);
  }
};
var screw = (k, x, y, z) => {
  if (k.fine) k.rod([x, y, z], [x + Math.sign(x) * 22e-4, y, z], 38e-4, METAL, 6);
};
function rifle(fine) {
  const k = new Kit(fine), st2 = TAN;
  k.plank([[-0.06, 0.072], [0.425, 0.072], [0.438, 0.064], [0.438, 0.034], [0.42, 0.022], [0.21, 0.016], [0.185, -2e-3], [0.08, -4e-3], [0.05, 4e-3], [-0.035, 0.01], [-0.06, 0.03]], 0.05, st2, 9e-3);
  k.plank([[-0.05, 0.073], [-0.375, 0.07], [-0.382, -0.058], [-0.345, -0.064], [-0.335, -0.02], [-0.3, 4e-3], [-0.15, 0.018], [-0.05, 0.016]], 0.036, st2, 8e-3);
  k.box([0, 0.0935, -0.245], [0.043, 0.032, 0.17], TAN_D, 0.012);
  k.plank([[-0.376, 0.076], [-0.396, 0.072], [-0.402, 0.01], [-0.4, -0.062], [-0.378, -0.066]], 0.039, BLACK, 6e-3);
  k.lathe(Z(-0.105, 0.071), Z(1, 0.071), [[0, 0.012], [4e-3, 0.0175], [0.27, 0.0175], [0.275, 0.0165]], METAL, 16);
  k.box([-0.0165, 0.074, 0.075], [6e-3, 0.016, 0.07], HOLE, 1e-3);
  if (fine) {
    for (const s of [1, -1]) {
      for (const z of [0.225, 0.29, 0.355]) k.box([s * 0.0248, 0.045, z], [2e-3, 0.011, 0.045], HOLE, 8e-4);
      k.rod([s * 0.017, 0.085, -0.2], [s * 0.026, 0.085, -0.2], 9e-3, BLACK, 12);
      screw(k, s * 0.0248, 0.02, -0.03);
      screw(k, s * 0.0248, 0.05, 0.17);
      screw(k, s * 0.0178, 0, -0.34);
    }
    k.box([0, 0.026, -0.348], [0.0372, 0.05, 8e-3], TAN_D, 2e-3);
    k.bend([Z(-0.32, -0.018), Z(-0.31, -0.03), Z(-0.295, -0.015)], 28e-4, METAL, 6);
  }
  k.plank([[0.02, 0.012], [0.016, -0.018], [0.013, -0.032], [6e-3, -0.046], [3e-3, -0.066], [-6e-3, -0.1], [-0.046, -0.094], [-0.036, -0.045], [-0.031, -0.012], [-0.044, 0.012]], 0.031, BLACK, 0.01);
  k.bend([Z(0.018, -2e-3), Z(0.024, -0.03), Z(0.045, -0.038), Z(0.07, -0.034), Z(0.084, -2e-3)], 32e-4, METAL, 6);
  k.bend([Z(0.036, 0), Z(0.043, -0.012), Z(0.039, -0.026)], 28e-4, METAL, 6);
  k.lathe(Z(0.17, 0.062), Z(1, 0.062), [[0, 0.0155], [0.05, 0.015], [0.12, 0.0128], [0.74, 0.0115]], METAL, 14);
  muffler(k, 0.062, 0.9, 1.15, 0.0235, [0.15, 0.142, 0.12, steel]);
  rail(k, -0.07, 0.195, 0.095);
  const y = 0.135;
  k.lathe(Z(-0.14, y), Z(1, y), [[0, 0.018], [3e-3, 0.0222], [0.03, 0.0228], [0.036, 0.021], [0.05, 0.022], [0.075, 0.022], [0.092, 0.0162], [0.3, 0.0162], [0.36, 0.0275], [0.372, 0.0298], [0.4, 0.0298], [0.404, 0.0285], [0.408, 0.0298], [0.47, 0.0298], [0.472, 0.0275]], BLACK, 22);
  k.lathe(Z(-0.1408, y), Z(1, y), [[0, 0.0165], [1e-3, 0.0165]], LENS, 18);
  k.lathe(Z(0.3322, y), Z(1, y), [[0, 0.0262], [1e-3, 0.0262]], LENS, 18);
  for (const z of [-0.012, 0.17]) {
    k.lathe(Z(z - 0.011, y), Z(1, y), [[0, 0.018], [1e-3, 0.0205], [0.021, 0.0205], [0.022, 0.018]], METAL, 16);
    k.box([0, 0.108, z], [0.03, 0.024, 0.022], METAL, 3e-3);
    if (fine) for (const s of [1, -1]) {
      k.box([s * 0.021, y, z], [7e-3, 0.011, 0.02], METAL, 15e-4);
      k.rod([s * 0.021, y + 5e-3, z], [s * 0.021, y + 85e-4, z], 28e-4, METAL, 6);
    }
  }
  k.ball([0, y, 0.082], [0.0205, 0.0205, 0.026], BLACK, 14);
  k.lathe([0, y + 0.014, 0.082], [0, 1, 0.082], [[0, 0.0135], [6e-3, 0.0135]], BLACK, 16);
  k.lathe([0, y + 0.02, 0.082], [0, 1, 0.082], [[0, 0.0145], [1e-3, 0.0158], [0.018, 0.0158], [0.021, 0.0135]], BLACK, 32, 0.07);
  for (const s of [1, -1]) k.lathe([s * 0.014, y, 0.082], [s, y, 0.082], [[0, 0.0125], [5e-3, 0.0125], [55e-4, 0.0145], [0.019, 0.0145], [0.021, 0.012]], BLACK, 28, 0.07);
  if (fine) {
    k.lathe([0, y + 0.0195, 0.082], [0, 1, 0.082], [[0, 0.0148], [8e-4, 0.0148]], [0.5, 0.5, 0.47, poly], 20);
    k.box([-0.013, y + 0.017, -0.075], [6e-3, 0.014, 8e-3], BLACK, 2e-3);
  }
  k.box([0, 0.02, 0.425], [0.034, 0.02, 0.03], METAL, 4e-3);
  return k.mesh;
}
function carbine(fine) {
  const k = new Kit(fine), y = 0.045;
  k.plank([[-0.03, 0.068], [0.185, 0.068], [0.19, 0.06], [0.19, 0.026], [-0.03, 0.026], [-0.036, 0.04]], 0.034, BLACK, 6e-3);
  k.plank([[-0.034, 0.03], [0.186, 0.028], [0.184, 0.012], [0.136, 2e-3], [0.133, -0.022], [0.068, -0.022], [0.064, 2e-3], [0, 2e-3], [-0.034, 0.016]], 0.03, BLACK, 4e-3);
  rail(k, -0.03, 0.19, 0.0725);
  rail(k, 0.195, 0.405, 0.0725, 0.021, TAN_D);
  k.lathe(Z(0.19, y), Z(1, y), [[0, 0.0215], [4e-3, 0.0245], [0.213, 0.0245], [0.217, 0.0215]], TAN, fine ? 8 : 18);
  if (fine) for (const z of [0.225, 0.265, 0.305, 0.345, 0.385]) {
    for (const s of [1, -1]) {
      k.box([s * 0.0222, y, z], [25e-4, 95e-4, 0.026], HOLE, 8e-4);
      k.box([s * 0.0157, y - 0.0157, z], [8e-3, 8e-3, 0.022], TAN_D, 3e-3);
    }
  }
  k.lathe(Z(0.4, y), Z(1, y), [[0, 95e-4], [0.09, 85e-4]], METAL, 12);
  muffler(k, y, 0.475, 0.66, 0.019, [0.15, 0.14, 0.115, steel]);
  k.lathe(Z(-0.215, y), Z(1, y), [[0, 0.0135], [0.18, 0.0145], [0.186, 0.018], [0.19, 0.018]], BLACK, 14);
  k.plank([[-0.105, 0.066], [-0.262, 0.066], [-0.268, -0.062], [-0.25, -0.068], [-0.225, -0.035], [-0.12, 0.018], [-0.105, 0.024]], 0.036, TAN, 7e-3);
  k.plank([[-0.262, 0.068], [-0.274, 0.064], [-0.279, -0.064], [-0.266, -0.068]], 0.038, BLACK, 3e-3);
  k.plank([[0.02, 6e-3], [0.014, -0.022], [8e-3, -0.034], [6e-3, -0.05], [-0.01, -0.1], [-0.046, -0.092], [-0.034, -0.04], [-0.03, -0.012], [-0.04, 6e-3]], 0.029, TAN_D, 9e-3);
  k.bend([Z(0.016, -0), Z(0.02, -0.026), Z(0.04, -0.03), Z(0.064, -0.018)], 3e-3, BLACK, 6);
  k.bend([Z(0.033, 4e-3), Z(0.038, -8e-3), Z(0.034, -0.02)], 26e-4, METAL, 6);
  if (fine) {
    k.box([-0.0165, 0.05, 0.105], [3e-3, 0.018, 0.06], METAL, 1e-3);
    k.box([-0.0195, 0.037, 0.105], [4e-3, 6e-3, 0.062], BLACK, 1e-3);
    k.bend([[-0.015, 0.053, 0.05], [-0.024, 0.055, 0.04]], 55e-4, BLACK, 8);
    k.box([0, 0.067, -0.034], [0.036, 7e-3, 0.014], METAL, 2e-3);
    for (const s of [1, -1]) {
      k.rod([s * 0.014, 0.012, 0.012], [s * 0.019, 0.012, 0.012], 45e-4, METAL, 10);
      k.box([s * 0.0185, 0.015, 0.02], [3e-3, 5e-3, 0.016], METAL, 1e-3);
      k.rod([s * 0.014, 0.019, 0.17], [s * 0.0165, 0.019, 0.17], 4e-3, METAL, 8);
      k.rod([s * 0.014, 0.022, -0.022], [s * 0.0165, 0.022, -0.022], 4e-3, METAL, 8);
    }
    k.box([0.0162, 0.014, 0.085], [3e-3, 0.016, 0.02], METAL, 1e-3);
    k.bend([[0.02, 0.078, 0.3], [0.03, 0.07, 0.27], [0.027, 0.06, 0.235], [0.018, 0.075, 0.215]], 22e-4, BLACK, 5);
  }
  const o = 0.112;
  k.lathe(Z(0.02, o), Z(1, o), [[0, 0.018], [3e-3, 0.0215], [0.03, 0.0215], [0.036, 0.0175], [0.1, 0.0175], [0.112, 0.0225], [0.145, 0.0225], [0.148, 0.02]], BLACK, 20);
  k.lathe(Z(0.0192, o), Z(1, o), [[0, 0.0165], [1e-3, 0.0165]], LENS, 16);
  k.lathe(Z(0.1675, o), Z(1, o), [[0, 0.0185], [1e-3, 0.0185]], LENS, 16);
  k.box([0, 0.0865, 0.094], [0.026, 0.024, 0.06], BLACK, 4e-3);
  k.lathe([0, o + 0.014, 0.082], [0, 1, 0.082], [[0, 95e-4], [8e-3, 95e-4], [9e-3, 85e-4], [0.013, 85e-4]], BLACK, 14);
  k.lathe([-0.014, o, 0.082], [-1, o, 0.082], [[0, 95e-4], [8e-3, 95e-4], [9e-3, 85e-4], [0.013, 85e-4]], BLACK, 14);
  k.box([4e-3, 0.0895, 0.335], [0.05, 0.026, 0.072], [0.36, 0.32, 0.23, poly], 5e-3);
  if (fine) for (const x of [-8e-3, 0.016]) k.rod([x, 0.09, 0.37], [x, 0.09, 0.3745], 75e-4, LENS, 10);
  k.lathe([0, 0.024, 0.345], [0, -1, 0.31], [[0, 0.0145], [0.012, 0.0125], [0.055, 0.0135], [0.075, 0.0145], [0.08, 0.011]], BLACK, 14);
  k.lathe([-0.034, 0.047, 0.33], [-0.034, 0.047, 1], [[0, 95e-4], [0.055, 95e-4], [0.062, 0.0125], [0.078, 0.0125]], BLACK, 12);
  if (fine) k.rod([-0.034, 0.047, 0.407], [-0.034, 0.047, 0.4086], 0.0105, LENS, 12);
  return k.mesh;
}
function ak(fine) {
  const k = new Kit(fine), grain = (a) => (p) => {
    const t = 0.86 + 0.2 * Math.sin(p[1] * 420 + Math.sin(p[2] * 24) * 2.5 + p[0] * 160);
    return [a[0] * t, a[1] * t, a[2] * t, a[3]];
  }, wood = grain([0.35, 0.175, 0.075, poly]);
  k.plank([[-0.055, 0.05], [-0.05, 0.06], [0.215, 0.056], [0.22, 0.045], [0.22, 0.012], [0.19, 6e-3], [-0.03, 4e-3], [-0.055, 0.016]], 0.034, METAL, 3e-3);
  k.plank([[-0.048, 0.056], [-0.04, 0.071], [-0.02, 0.0765], [0.15, 0.0765], [0.158, 0.056]], 0.031, METAL, 9e-3);
  k.plank([[0.205, 0.05], [0.215, 0.054], [0.395, 0.05], [0.398, 0.024], [0.38, 0.016], [0.3, 8e-3], [0.225, 0.012], [0.205, 0.02]], 0.044, wood, 0.01);
  k.plank([[0.225, 0.056], [0.23, 0.078], [0.375, 0.078], [0.38, 0.056]], 0.031, wood, 0.01);
  k.lathe(Z(0.2, 0.042), Z(1, 0.042), [[0, 95e-4], [0.4, 78e-4]], METAL, 12);
  k.lathe(Z(0.37, 0.067), Z(1, 0.067), [[0, 85e-4], [0.075, 85e-4], [0.08, 6e-3]], METAL, 10);
  k.plank([[0.425, 0.032], [0.425, 0.05], [0.45, 0.076], [0.462, 0.07], [0.46, 0.032]], 0.019, METAL, 2e-3);
  k.box([0, 0.046, 0.568], [0.019, 0.026, 0.02], METAL, 3e-3);
  k.plank([[0.558, 0.055], [0.563, 0.092], [0.574, 0.092], [0.58, 0.055]], 0.011, METAL, 2e-3);
  k.lathe(Z(0.592, 0.042), Z(1, 0.042), [[0, 98e-4], [0.03, 98e-4], [0.034, 85e-4]], METAL, 12);
  k.box([0, 0.08, 0.2], [0.02, 0.018, 0.045], METAL, 3e-3);
  if (fine) {
    for (let i = 0; i < 5; i++) k.box([0, 0.0755, -0.01 + i * 0.03], [0.026, 45e-4, 7e-3], METAL, 2e-3);
    k.box([-0.0162, 0.052, 0.08], [3e-3, 0.018, 0.075], HOLE, 1e-3);
    k.bend([[-0.016, 0.054, 0.1], [-0.034, 0.056, 0.104], [-0.042, 0.06, 0.106]], 42e-4, METAL, 7);
    k.plank([[0.02, 0.034], [0.02, 0.042], [0.115, 0.036], [0.115, 0.028]], 3e-3, METAL, 8e-4, -0.0185);
    k.rod(Z(0.38, 0.026), Z(0.57, 0.028), 22e-4, METAL, 6);
    for (const s of [1, -1]) for (const z of [-0.03, 0.02, 0.18]) screw(k, s * 0.0172, 0.018, z);
    k.rod(Z(0.6255, 0.042), Z(0.6266, 0.042), 42e-4, HOLE, 8);
    k.box([0, 0.092, 0.17], [0.012, 3e-3, 0.055], METAL, 1e-3, -0.06);
  }
  k.plank([[-0.045, 0.052], [-0.09, 0.046], [-0.31, 0.022], [-0.316, -0.098], [-0.3, -0.1], [-0.2, -0.045], [-0.1, 2e-3], [-0.045, 8e-3]], 0.034, wood, 0.012);
  k.plank([[-0.31, 0.024], [-0.318, 0.018], [-0.324, -0.096], [-0.314, -0.102]], 0.034, METAL, 2e-3);
  k.plank([[0.014, 8e-3], [6e-3, -0.03], [-6e-3, -0.088], [-0.04, -0.082], [-0.032, -0.03], [-0.034, 8e-3]], 0.026, wood, 8e-3);
  k.bend([Z(0.012, 4e-3), Z(0.016, -0.026), Z(0.04, -0.03), Z(0.068, -0.022), Z(0.078, 4e-3)], 3e-3, METAL, 6);
  k.bend([Z(0.034, 4e-3), Z(0.039, -8e-3), Z(0.035, -0.021)], 26e-4, METAL, 6);
  if (fine) k.bend([[0.02, 0.014, 0.385], [0.03, -0.05, 0.28], [0.035, -0.115, 0.05], [0.03, -0.1, -0.13], [0.02, -0.03, -0.23]], 55e-4, [0.3, 0.25, 0.17, cloth], 6);
  return k.mesh;
}
function magazine(fine, id) {
  const k = new Kit(fine);
  if (id === 0) {
    k.box([0, -0.045, 0.133], [0.027, 0.11, 0.082], BLACK, 4e-3);
    k.box([0, -0.102, 0.133], [0.031, 9e-3, 0.088], BLACK, 3e-3);
    if (fine) for (const s of [1, -1]) for (const z of [0.115, 0.15]) k.box([s * 0.0135, -0.055, z], [2e-3, 0.07, 6e-3], BLACK, 8e-4);
    return k.mesh;
  }
  const A = id === 1, n = fine ? 7 : 3, L = A ? 0.165 : 0.185, z0 = A ? 0.1 : 0.115, bend = A ? 0.026 : 0.062, d = A ? 0.03 : 0.029, col = A ? TAN : METAL, mid = (t) => [z0 + bend * t * t, 5e-3 - L * t], sidePt = (t, s) => {
    const a = Math.atan2(2 * bend * t, L), [z, y] = mid(t);
    return [z + Math.cos(a) * s * d, y + Math.sin(a) * s * d];
  };
  k.plank([...Array.from({ length: n + 1 }, (_, i) => sidePt(i / n, 1)), ...Array.from({ length: n + 1 }, (_, i) => sidePt(1 - i / n, -1))], A ? 0.023 : 0.025, col, 4e-3);
  k.plank([sidePt(0.96, 1.08), sidePt(1.02, 1.08), sidePt(1.02, -1.08), sidePt(0.96, -1.08)], 0.027, A ? TAN_D : col, 2e-3);
  if (fine) for (const s of [1, -1]) for (const q of A ? [-0.35, 0.35] : [-0.55, 0, 0.55]) k.bend([0.3, 0.5, 0.7, 0.92].map((t) => {
    const [z, y] = sidePt(t, q);
    return [s * (A ? 0.0112 : 0.0122), y, z];
  }), 22e-4, col, 5, 2);
  return k.mesh;
}
function gearMeshes(fine) {
  const ball = new Kit(fine), box = new Kit(fine);
  ball.ball([0, 0, 0], [1, 1, 1], TINT, 16);
  box.box([0, 0, 0], [1, 1, 1], TINT, 0.07);
  const f = fine;
  return [lathed(f, [[-0.02, 0.3], [-0.015, 0.7], [0.02, 0.97], [0.98, 0.97], [1.015, 0.7], [1.02, 0.3]]), ball.mesh, box.mesh, lathed(f, [[-0.06, 0.1], [-0.04, 0.6], [0.02, 0.94], [0.3, 1], [0.7, 0.82], [0.98, 0.64], [1.04, 0.4], [1.06, 0.1]]), limb(f), skirt(f), torso(f), plates(f), vest(f), rig(f), head(f, false), head(f, true), helmet(f), nightTubes(f), turban(f), pakol(f), hair(f), boot(f), hand(f, false), hand(f, true), rifle(f), carbine(f), ak(f), magazine(f, 0), magazine(f, 1), magazine(f, 2)];
}

// src/render/beasts.ts
var DOGS = [[0.5, 0.39, 0.25], [0.3, 0.24, 0.18], [0.62, 0.56, 0.45]];
var GOATS = [[0.13, 0.11, 0.1], [0.33, 0.22, 0.15], [0.66, 0.62, 0.55], [0.2, 0.17, 0.15]];
var unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function beasts(data, fine, w, near2) {
  for (const b of w.beasts) one(near2(b) ? fine : data, b, w);
}
function one(data, b, w) {
  const dog = b.kind === "dog", coat = dog ? DOGS[b.id % 3] : GOATS[b.id % 4], dark = [coat[0] * 0.6, coat[1] * 0.6, coat[2] * 0.6], s = Math.sin(b.yaw), c = Math.cos(b.yaw), dead = b.alive ? 0 : clamp(b.deadT / 0.4, 0, 1), roll2 = dead * 1.45, big = (dog ? 1 : 0.92) + b.id % 5 * 0.03;
  const pit = Math.atan2(w.space.y(b.x + s * 0.4, b.z + c * 0.4) - w.space.y(b.x - s * 0.4, b.z - c * 0.4), 0.8), f = [s * Math.cos(pit), Math.sin(pit), c * Math.cos(pit)], l0 = [c, 0, -s], u0 = cross(f, l0), cr = Math.cos(roll2), sr = Math.sin(roll2), l = [0, 1, 2].map((i) => l0[i] * cr + u0[i] * sr), u = [0, 1, 2].map((i) => u0[i] * cr - l0[i] * sr);
  const at2 = (p) => [0, 1, 2].map((i) => [b.x, b.y + dead * 0.12, b.z][i] + (l[i] * p[0] + u[i] * p[1] + f[i] * p[2]) * big);
  const put2 = (k, x, y2, z, o, q) => {
    const d = data[k], i = d.push();
    d.arr.set([x[0], y2[0], z[0], o[0], x[1], y2[1], z[1], o[1], x[2], y2[2], z[2], o[2], q[0], q[1], q[2], 0], i);
  };
  const seg = (k, p, q, rx, rz, col) => {
    const a = at2(p), e = at2(q), y2 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = unit(y2);
    let x = unit(cross(n, Math.abs(n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) > 0.9 ? f : l));
    const z = cross(x, n);
    put2(k, x.map((v) => v * rz * big), y2, z.map((v) => v * rx * big), a, col);
  };
  const ball = (p, r, col) => put2(1, l.map((v) => v * r[0] * big), u.map((v) => v * r[1] * big), f.map((v) => v * r[2] * big), at2(p), col);
  const lie = b.alive ? b.lie : 0, h = lerp(dog ? 0.54 : 0.58, 0.17, lie), walk = clamp(b.speed / 1.2, 0, 1), run = clamp(b.speed / 4, 0, 1), up = b.stir > 0.35 || b.speed > 1 ? 1 : 0;
  const bob = Math.abs(Math.sin(b.phase)) * 0.03 * run, y = h + bob, W2 = dog ? 0.088 : 0.108, feed = !dog && b.speed < 0.7 && lie < 0.3 && b.alive ? 1 : 0;
  seg(0, [0, y - 5e-3, 0.24], [0, y + 0.015, -0.28], W2 * 0.97, W2 * (dog ? 1.3 : 1.5), coat);
  ball([0, y - 0.01, 0.22], [W2, W2 * 1.6, 0.17], coat);
  ball([0, y + 0.02, -0.27], [W2 * 0.95, W2 * (dog ? 1.2 : 1.4), 0.15], coat);
  for (const x of [1, -1]) for (const z of [1, -1]) {
    const ph = b.phase + (x * z > 0 ? 0 : Math.PI), sw = Math.sin(ph) * walk * (0.1 + run * 0.14), lift = Math.max(0, Math.cos(ph)) * walk * 0.07, top = [x * W2 * 0.62, y - 0.05, z * 0.25], foot = [x * W2 * 0.7, lerp(0.02 + lift, 0.04, lie), z * 0.25 + lerp(sw, z > 0 ? 0.26 : 0.18, lie)], knee = [x * W2 * 0.7, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2 + (z > 0 ? 0.03 : -0.05)];
    seg(3, top, knee, 0.05, 0.05, coat);
    seg(3, knee, foot, 0.027, 0.027, dark);
  }
  const shout2 = dog && b.roused > 0 ? 0.5 + 0.5 * Math.sin(w.time * 13) : 0, hd = feed ? [Math.sin(w.time * 0.7 + b.id) * 0.06, 0.14, 0.55] : [0, y + (dog ? 0.2 : 0.3) + up * 0.05 + shout2 * 0.04, 0.47];
  seg(3, [0, y + 0.05, 0.27], hd, dog ? 0.085 : 0.07, 0.08, coat);
  ball(hd, dog ? [0.07, 0.072, 0.09] : [0.055, 0.065, 0.095], coat);
  const nose = feed ? [hd[0], 0.03, hd[2] + 0.07] : [0, hd[1] - 0.045 + shout2 * 0.05, hd[2] + 0.17];
  seg(3, [hd[0], hd[1] - 0.01, hd[2] + 0.03], nose, 0.045, 0.045, dog ? dark : coat);
  ball(nose, [0.018, 0.016, 0.016], [0.05, 0.05, 0.05]);
  if (shout2 > 0.3) seg(3, [0, hd[1] - 0.04, hd[2] + 0.03], [0, hd[1] - 0.09, hd[2] + 0.13], 0.03, 0.02, dark);
  for (const x of [1, -1]) if (dog) seg(3, [x * 0.045, hd[1] + 0.04, hd[2] - 0.02], [x * 0.06, hd[1] + 0.125, hd[2] - 0.03], 0.012, 0.03, dark);
  else {
    seg(3, [x * 0.045, hd[1] + 0.02, hd[2] - 0.03], [x * 0.14, hd[1] - 0.05, hd[2] - 0.05], 0.012, 0.028, dark);
    if (b.id % 3) {
      seg(3, [x * 0.025, hd[1] + 0.05, hd[2] - 0.02], [x * 0.05, hd[1] + 0.17, hd[2] - 0.1], 0.016, 0.016, [0.3, 0.27, 0.22]);
    }
  }
  if (dog) seg(3, [0, y + 0.07, -0.4], [Math.sin(w.time * 6) * 0.03 * (1 - up), y + (b.roused > 0 ? 0.3 : 0.02), -0.62], 0.03, 0.03, coat);
  else seg(3, [0, y + 0.1, -0.4], [0, y + 0.2, -0.46], 0.022, 0.022, dark);
}

// src/render/trucks.ts
function trucks(data, fine, w, near2) {
  for (const t of w.trucks) one2(near2(t) ? fine : data, t);
}
function one2(data, t) {
  const s = Math.sin(t.yaw), c = Math.cos(t.yaw), q = Math.cos(t.pitch), k = Math.sin(t.pitch), l = [c, 0, -s], f = [s * q, k, c * q], u = [-s * k, q, -c * k];
  const at2 = (p) => [0, 1, 2].map((i) => [t.x, t.y, t.z][i] + l[i] * p[0] + u[i] * p[1] + f[i] * p[2]), mul = (a, m) => [a[0] * m, a[1] * m, a[2] * m];
  const put2 = (n, x, y, z, o, col, stuff) => {
    const d = data[n], i = d.push();
    d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], col[0], col[1], col[2], stuff], i);
  };
  const box = (p, r, col, stuff = 5, lean = 0) => {
    const cs = Math.cos(lean), sn = Math.sin(lean), U = [0, 1, 2].map((i) => u[i] * cs + f[i] * sn), W2 = [0, 1, 2].map((i) => f[i] * cs - u[i] * sn);
    put2(2, mul(l, r[0]), mul(U, r[1]), mul(W2, r[2]), at2(p), col, stuff);
  };
  const rod = (a, b, r, col, stuff = 3) => {
    const A = at2(a), B = at2(b), y = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n = mul(y, 1 / Math.hypot(...y)), g = Math.abs(n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) > 0.9 ? f : l, X = [n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]], m = Math.hypot(...X), x = mul(X, 1 / m), z = [x[1] * n[2] - x[2] * n[1], x[2] * n[0] - x[0] * n[2], x[0] * n[1] - x[1] * n[0]];
    put2(0, mul(x, r), y, mul(z, r), A, col, stuff);
  };
  const paint = [0.62, 0.6, 0.54], low = [0.45, 0.4, 0.31], dark = [0.07, 0.07, 0.075];
  box([0, 0.48, 0], [1.5, 0.16, 4.7], dark);
  box([0, 0.72, 1.72], [1.76, 0.5, 1.4], paint);
  box([0, 0.99, 1.68], [1.6, 0.07, 1.3], paint);
  box([0, 0.7, 0.35], [1.8, 0.56, 1.55], paint);
  box([0, 0.5, 0.35], [1.82, 0.12, 1.56], low);
  box([0, 1.6, 0.18], [1.5, 0.06, 1.15], paint);
  for (const x of [1, -1]) {
    rod([x * 0.82, 0.97, 1.06], [x * 0.72, 1.58, 0.72], 0.035, paint, 5);
    rod([x * 0.82, 0.97, -0.38], [x * 0.73, 1.58, -0.36], 0.045, paint, 5);
    rod([x * 0.83, 0.97, 0.28], [x * 0.74, 1.58, 0.2], 0.03, paint, 5);
    box([x * 0.95, 1.06, 0.92], [0.16, 0.13, 0.05], dark);
    box([x * 0.905, 0.84, 0.05], [0.02, 0.03, 0.16], dark);
  }
  box([0, 0.62, -1.4], [1.7, 0.06, 1.95], low);
  for (const x of [1, -1]) box([x * 0.86, 0.8, -1.4], [0.07, 0.42, 1.95], paint);
  box([0, 0.8, -2.36], [1.76, 0.42, 0.06], paint);
  box([0, 0.82, -0.45], [1.7, 0.46, 0.05], paint);
  rod([-0.72, 1.45, -0.5], [0.72, 1.45, -0.5], 0.03, dark);
  for (const x of [1, -1]) rod([x * 0.72, 0.8, -0.5], [x * 0.72, 1.45, -0.5], 0.03, dark);
  box([0, 0.78, 2.43], [1.1, 0.2, 0.03], dark);
  box([0, 0.5, 2.45], [1.8, 0.16, 0.12], low);
  box([0, 0.5, -2.45], [1.7, 0.12, 0.1], dark);
  box([0, 0.97, 1], [1.5, 0.05, 0.1], dark);
  rod([0.38, 1, 0.78], [0.38, 1.06, 0.72], 0.17, dark, 5);
  for (const x of [1, -1]) {
    const on = t.lights;
    box([x * 0.7, 0.8, 2.435], [0.28, 0.17, 0.04], on ? [3, 2.8, 2.2] : [0.5, 0.5, 0.48], on ? 2 : 6);
    box([x * 0.79, 0.85, -2.4], [0.14, 0.2, 0.03], on ? [0.9, 0.05, 0.03] : [0.3, 0.03, 0.03], on ? 2 : 5);
  }
  for (const x of [1, -1]) for (const z of [1.5, -1.45]) {
    rod([x * 0.68, 0.36, z], [x * 0.93, 0.36, z], 0.36, [0.055, 0.052, 0.05], 0);
    rod([x * 0.9, 0.36, z], [x * 0.945, 0.36, z], 0.19, [0.42, 0.41, 0.39]);
    for (let i = 0; i < 3; i++) {
      const a = t.roll + i * 1.047, y = Math.cos(a) * 0.15, h = Math.sin(a) * 0.15;
      rod([x * 0.95, 0.36 + y, z + h], [x * 0.95, 0.36 - y, z - h], 0.018, dark);
    }
  }
}

// src/render/bodies.ts
var LIMB_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 4 }];
var LIMB_INST = [{ loc: 4, size: 4 }, { loc: 5, size: 4 }, { loc: 6, size: 4 }, { loc: 7, size: 4 }];
var LIMB_N = 16;
var { TUBE, BALL, BOX } = S2;
var turned = (F, a) => {
  const c = Math.cos(a), s = Math.sin(a), mixd = (p, q, i, j) => [p[0] * i + q[0] * j, p[1] * i + q[1] * j, p[2] * i + q[2] * j];
  return { o: F.o, u: F.u, l: mixd(F.l, F.f, c, s), f: mixd(F.f, F.l, c, -s) };
};
var nodded = (F, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return { o: F.o, l: F.l, f: add([F.f[0] * c, F.f[1] * c, F.f[2] * c], F.u, -s), u: add([F.u[0] * c, F.u[1] * c, F.u[2] * c], F.f, s) };
};
var tilted = (F, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return { o: F.o, f: F.f, l: add([F.l[0] * c, F.l[1] * c, F.l[2] * c], F.u, s), u: add([F.u[0] * c, F.u[1] * c, F.u[2] * c], F.l, -s) };
};
function stride(q, duty, reach, lift) {
  if (q < duty) {
    const t2 = q / duty, up = smoothstep(0.65, 1, t2);
    return { z: reach * (1 - 2 * t2), y: up * 0.07, toe: up * 0.6 - 0.28 * smoothstep(0.18, 0, t2) };
  }
  const t = (q - duty) / (1 - duty), e = t * t * (3 - 2 * t);
  return { z: reach * (2 * e - 1), y: Math.sin(Math.PI * t) * lift + 0.07 * (1 - t) ** 2, toe: 0.6 * (1 - t) ** 1.5 - 0.28 * smoothstep(0.6, 1, t) };
}
var NEAR = 16;
var sub2 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
var len = (a) => Math.hypot(...a);
var nrm2 = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var crs2 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
function joint(a, b, l1, l2, way2) {
  const d = sub2(b, a), L = clamp(len(d), 0.05, (l1 + l2) * 0.999), u = nrm2(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), w = nrm2(add(way2, u, -dot2(way2, u)));
  return add(add(a, u, x), w, h);
}
var frame = (o, yaw, pitch2 = 0) => {
  const s = Math.sin(yaw), c = Math.cos(yaw), p = Math.sin(pitch2), q = Math.cos(pitch2);
  return { o, l: [c, 0, -s], u: [-s * p, q, -c * p], f: [s * q, p, c * q] };
};
var inn = (F, p) => [F.o[0] + F.l[0] * p[0] + F.u[0] * p[1] + F.f[0] * p[2], F.o[1] + F.l[1] * p[0] + F.u[1] * p[1] + F.f[1] * p[2], F.o[2] + F.l[2] * p[0] + F.u[2] * p[1] + F.f[2] * p[2]];
var dir = (F, p) => sub2(inn(F, p), F.o);
var GLOVE = [0.215, 0.205, 0.15];
var BLACK2 = [0.075, 0.078, 0.082, 5];
var STEEL = [0.4, 0.4, 0.4, 3];
var CAMO = [0.47, 0.44, 0.32, 1];
var KIT = [0.32, 0.31, 0.22];
var PLAIN2 = [1, 1, 1];
var SKINS = [[0.54, 0.375, 0.265, 4], [0.47, 0.32, 0.22, 4], [0.58, 0.42, 0.31, 4], [0.42, 0.285, 0.195, 4]];
var camo2 = (k) => [CAMO[0], CAMO[1], CAMO[2], 1 + k * 0.05];
var TUNICS = [[0.5, 0.46, 0.38], [0.36, 0.34, 0.31], [0.3, 0.33, 0.36], [0.47, 0.38, 0.28], [0.27, 0.29, 0.23], [0.55, 0.52, 0.46]];
var VESTS = [[0.16, 0.14, 0.12], [0.24, 0.2, 0.15], [0.17, 0.2, 0.17], [0.2, 0.2, 0.23]];
var HATS = [[0.42, 0.36, 0.28], [0.2, 0.19, 0.19], [0.55, 0.5, 0.42], [0.35, 0.27, 0.2]];
var Bodies = class {
  constructor() {
    /** one list for each shape: men far off, men close by, and your own arms and weapon */
    this.data = Array.from({ length: 26 /* COUNT */ }, () => new InstanceData(LIMB_N, 64));
    this.fine = Array.from({ length: 26 /* COUNT */ }, () => new InstanceData(LIMB_N, 16));
    this.hand = Array.from({ length: 26 /* COUNT */ }, () => new InstanceData(LIMB_N, 8));
    this.to = this.data;
    this.sway = 0;
    this.gaits = /* @__PURE__ */ new WeakMap();
  }
  put(k, x, y, z, o, c) {
    const d = this.to[k], i = d.push();
    d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], c[0], c[1], c[2], c[3] ?? 0], i);
  }
  /** a round piece from a to b, rx across `side` and rz the other way */
  seg(k, a, b, rx, rz, c, side = [1, 0, 0.01]) {
    const y = sub2(b, a), u = nrm2(y);
    let x = nrm2(add(side, u, -dot2(side, u)));
    if (!isFinite(x[0]) || len(x) < 0.5) x = nrm2(crs2(u, [0, 0, 1]));
    const z = crs2(x, u);
    this.put(k, [x[0] * rx, x[1] * rx, x[2] * rx], y, [z[0] * rz, z[1] * rz, z[2] * rz], a, c);
  }
  ball(F, p, r, c) {
    const s = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
    this.put(BALL, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c);
  }
  box(F, p, r, c) {
    const s = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
    this.put(BOX, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c);
  }
  /** a baked piece set down in a frame, stretched `up` along its second axis */
  set(k, F, c, up = 1) {
    this.put(k, F.l, [F.u[0] * up, F.u[1] * up, F.u[2] * up], F.f, F.o, c);
  }
  rod(F, a, b, r, c) {
    this.seg(TUBE, inn(F, a), inn(F, b), r, r, c, F.l);
  }
  /** a weapon in its own frame: the middle is the pistol grip, forward is down the barrel */
  gun(F, id, bolt = 0, legs = true, out = false) {
    if (id === "rifle") {
      this.set(20 /* RIFLE */, F, PLAIN2);
      if (!out) this.set(23 /* MAG_RIFLE */, F, PLAIN2);
      this.rod(F, [-0.012, 0.071, 0.012 - bolt * 0.09], [-0.066, 0.042 + bolt * 0.05, 4e-3 - bolt * 0.09], 48e-4, STEEL);
      this.ball(F, [-0.072, 0.039 + bolt * 0.053, 3e-3 - bolt * 0.09], [0.0115, 0.0115, 0.0115], BLACK2);
      for (const s of [1, -1]) if (legs) {
        this.rod(F, [s * 0.016, 0.016, 0.425], [s * 0.09, -0.125, 0.446], 75e-4, BLACK2);
        this.rod(F, [s * 0.085, -0.115, 0.444], [s * 0.128, -0.2, 0.456], 5e-3, STEEL);
        this.ball(F, [s * 0.13, -0.204, 0.456], [0.011, 9e-3, 0.013], BLACK2);
      } else {
        this.rod(F, [s * 0.018, 0.012, 0.425], [s * 0.022, 0.012, 0.58], 75e-4, BLACK2);
        this.rod(F, [s * 0.022, 0.012, 0.57], [s * 0.024, 0.012, 0.65], 5e-3, STEEL);
        this.ball(F, [s * 0.024, 0.012, 0.655], [9e-3, 0.011, 0.01], BLACK2);
      }
    } else {
      this.set(id === "carbine" ? 21 /* CARBINE */ : 22 /* AK */, F, PLAIN2);
      if (!out) this.set(id === "carbine" ? 24 /* MAG_CARBINE */ : 25 /* MAG_AK */, F, PLAIN2);
    }
  }
  man(m, w, dt) {
    const dead = !m.alive, squad = m.squad, air = m.role === "airman", sit = m.sit && !dead, fall = dead ? clamp(m.deadT / 0.8, 0, 1) : 0, k = dead && m.low < 1 ? Math.max(m.low * (1 - fall), Math.sin(fall * Math.PI) * 0.6) : m.low, kS = clamp(1 - k, 0, 1), kP = clamp(k - 1, 0, 1);
    let g = this.gaits.get(m);
    if (!g) this.gaits.set(m, g = { v: 0, f: 1, l: 0, hips: m.yaw, turning: 0, t: m.id * 1.7 });
    g.t += dt;
    {
      const e = 1 - Math.exp(-dt * 9), d = Math.hypot(m.vx, m.vz), S3 = Math.sin(m.yaw), C = Math.cos(m.yaw);
      g.v += ((dead ? 0 : m.speed) - g.v) * e;
      if (d > 0.1 && m.speed > 0.1) {
        g.f += ((m.vx * S3 + m.vz * C) / d - g.f) * e;
        g.l += ((m.vx * C - m.vz * S3) / d - g.l) * e;
      }
      const off = angleDiff(g.hips, m.yaw), move = g.v > 0.3 || kP > 0.3 || sit || dead;
      if (Math.abs(off) > 0.65 || move) g.turning = 1;
      else if (Math.abs(off) < 0.06) g.turning = 0;
      if (Math.abs(off) > 1.4 || dead) g.hips = m.yaw - Math.sign(off) * (dead ? 0 : 1.4);
      if (g.turning) g.hips += angleDiff(g.hips, m.yaw) * (1 - Math.exp(-dt * (move ? 14 : 7)));
    }
    let F = frame([m.x, m.y + m.perch, m.z], m.yaw);
    if (dead) {
      const e = fall * fall * (3 - 2 * fall), fx = Math.sin(m.fallYaw), fz = Math.cos(m.fallYaw), rise = Math.atan2(w.space.y(m.x + fx * 1.5, m.z + fz * 1.5) - m.y, 1.5), a = (Math.PI / 2 - rise) * e * (1 - kP), axis = [fz, 0, -fx], rot = (v) => {
        const c = Math.cos(a), s = Math.sin(a), d = dot2(axis, v) * (1 - c), x = crs2(axis, v);
        return [v[0] * c + x[0] * s + axis[0] * d, v[1] * c + x[1] * s + axis[1] * d, v[2] * c + x[2] * s + axis[2] * d];
      };
      F = { o: [m.x, m.y + 0.13 * e, m.z], l: rot(F.l), u: rot(F.u), f: rot(F.f) };
    }
    const K = (a, b, c) => k < 1 ? mix(a, b, k) : mix(b, c, k - 1), run = smoothstep(2.4, 3.6, g.v), walk = clamp(g.v / 0.7, 0, 1), ph = m.phase, up = 1 - kP, still = 1 - walk;
    const bob = -(run > 0.5 ? 0.035 * (1 + Math.cos(2 * ph - 2.2)) : 0.02 * (1 + Math.cos(2 * ph))) * walk * up, idle = still * up * kS * (dead || sit ? 0 : 1), air1 = Math.sin(g.t * 1.5) * 4e-3, lean = Math.sin(g.t * 0.37) * 0.018 * idle, aim2 = dead || sit || air ? 0 : m.aimK, away = g.f < -0.3 ? -1 : 1;
    const hip = sit ? [0, 0.15, 0] : K([lean, 0.93 + bob, 0], [0, 0.46 + bob, -0.12], [0, 0.14, -0.36]), sho = sit ? [0, 0.63 + air1, -0.09] : K([lean * 0.4, 1.445 + bob + air1, 0.02 + (0.03 * walk + run * 0.14) * away + aim2 * 0.02], [0, 0.94 + bob + air1, 0.08 + run * 0.1], [0, 0.23, 0.1]), head2 = sit ? [0, 0.825 + air1, -0.02] : K([lean * 0.3 - aim2 * 0.045, 1.615 - aim2 * 0.025 + bob * 0.7, 0.06 + (0.03 * walk + run * 0.17) * away + aim2 * 0.045], [-aim2 * 0.03, 1.1 + bob * 0.7, 0.17 + run * 0.1], [-aim2 * 0.02, 0.35, 0.29]);
    const tone = SKINS[squad ? m.role === "sniper" ? 1 : m.role === "rifleman" ? 3 : 2 : air ? 2 : m.id * 5 % SKINS.length], T = tilted({ ...F, o: inn(F, head2) }, -aim2 * 0.24);
    const Hp = dead || sit ? F : turned(F, angleDiff(g.hips, m.yaw) * up), W2 = turned(F, (aim2 * 0.5 * up - Math.cos(ph) * 0.1 * walk * up) * (dead ? 0 : 1));
    const vary = m.id * 7 % 11, tun = TUNICS[vary % TUNICS.length], vest2 = VESTS[vary % VESTS.length], lead = m.post?.role === "leader", cloth2 = squad ? CAMO : air ? [0.3, 0.35, 0.25] : lead ? [0.72, 0.7, 0.64] : tun;
    for (const s of [1, -1]) {
      const st2 = stride((ph / (Math.PI * 2) + (s > 0 ? 0 : 0.5)) % 1, lerp(0.5, 0.36, run), lerp(0.36, 0.45, run), lerp(0.1, 0.3, run) + 0.05 * (1 - kS)), a = add(hip, [s * 0.095, -0.03, 0]), w2 = walk * up, crawl = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 0.14 * walk * kP, shuffle2 = g.turning * still * up * Math.max(0, Math.sin(g.t * 11 + (s > 0 ? 0 : Math.PI))) * 0.05 * (sit || dead ? 0 : 1);
      let foot = sit ? [s * 0.16, 0.07, 0.62 + s * 0.05] : K([s * (0.095 + 0.035 * still), 0.07, 0.02 + s * (0.05 + aim2 * 0.1) * still], [s * 0.14, 0.07 + (s < 0 ? 0.04 : 0) * still, (s > 0 ? 0.24 : -0.5) * still], [s * 0.2, 0.07, -1.16 + crawl]);
      if (!sit) foot = add(foot, [st2.z * g.l * w2, st2.y * w2 + shuffle2, st2.z * g.f * w2]);
      if (dead && m.low < 1) foot = add(foot, [s * 0.06, s > 0 ? 0.17 * fall : 0, 0]);
      const kneel = s < 0 && !sit && !dead ? still * (1 - Math.abs(clamp(k, 0, 2) - 1)) : 0, kn = joint(a, foot, 0.45, 0.44, sit ? [s * 0.5, 1, 0.2] : kP > 0.5 ? [s, -0.3, 0.4] : mix([s * 0.12, 0.05, 1], [-0.1, -1, 0.5], kneel)), A = inn(Hp, a), Kn = inn(Hp, kn), Ft = inn(Hp, foot), loose = squad || air ? 1 : 1.22;
      this.seg(4 /* LIMB */, A, Kn, 0.09 * loose, 0.094 * loose, squad ? camo2(s > 0 ? 1 : 2) : cloth2, Hp.l);
      this.seg(4 /* LIMB */, Kn, Ft, 0.067 * loose, 0.07 * loose, squad ? camo2(s > 0 ? 3 : 4) : cloth2, Hp.l);
      if (squad) this.ball({ ...Hp, o: Kn }, [0, 0, 0.026], [0.054, 0.068, 0.046], KIT);
      if (squad || air) this.seg(TUBE, mix(Kn, Ft, 0.7), Ft, 0.05, 0.054, squad ? [0.35, 0.285, 0.2] : [0.1, 0.1, 0.1], Hp.l);
      const bt = kP > 0.5 && !dead ? { ...F, o: Ft, u: F.f, f: [-F.u[0], -F.u[1], -F.u[2]] } : nodded({ ...Hp, o: Ft }, st2.toe * w2 * (g.f < 0 ? 0.3 : 1) + kneel * 1.1);
      this.set(17 /* BOOT */, bt, squad ? [0.35, 0.285, 0.2] : air ? [0.1, 0.1, 0.1] : [0.2, 0.15, 0.11]);
    }
    const H = inn(F, hip), Sh = inn(F, sho), tu = nrm2(sub2(Sh, H)), B = { o: mix(H, Sh, 0.55), l: W2.l, u: tu, f: crs2(W2.l, tu) };
    if (dot2(B.f, F.f) < 0 && kP < 0.5) B.f = [-B.f[0], -B.f[1], -B.f[2]];
    const L = len(sub2(Sh, H)) / 0.48, trunk = { ...B, o: H };
    this.set(6 /* TORSO */, trunk, squad ? camo2(0) : cloth2, L);
    if (squad) this.set(7 /* PLATES */, trunk, PLAIN2, L);
    else if (!air) {
      this.seg(5 /* SKIRT */, add(H, dir(F, [0, 1, 0]), sit ? -0.06 : lerp(-0.36, -0.1, clamp(k, 0, 1))), add(H, tu, 0.14), 0.232, 0.198, cloth2, Hp.l);
      this.set(8 /* VEST */, trunk, vest2, L);
      if (!lead && !m.civ) this.set(9 /* RIG */, trunk, PLAIN2, L);
      if (vary % 3 === 0) this.seg(TUBE, inn(B, [0.17, 0.2, -0.02]), inn(B, [-0.15, -0.15, 0.08]), 0.05, 0.03, [0.4, 0.35, 0.28], F.f);
    }
    const reach = m.weapon.id === "rifle" ? 0.33 : 0.25, gunYaw = lerp(0.95, 0, aim2), gunPitch = lerp(-0.55, m.pitch, aim2), rest = sit ? [-0.14, 0.32, 0.22] : [-0.13 + Math.cos(ph) * 0.012 * walk, sho[1] - 0.385 + bob * 0.4, sho[2] + 0.2], at2 = mix(rest, kP > 0.5 ? [-0.07, m.weapon.id === "rifle" ? 0.225 : 0.25, m.weapon.id === "rifle" ? 0.52 : 0.44] : [-0.098, head2[1] - (m.weapon.id === "rifle" ? 0.13 : 0.108), sho[2] + reach + 0.03], Math.max(aim2, kP)), kick = m.kick * 0.04;
    const gy = m.yaw + (squad && kP > 0.5 ? 0 : gunYaw), gp = kP > 0.5 && squad ? m.pitch * aim2 : gunPitch, G3 = dead ? { o: inn(F, [-0.4, 0.95, 0.12]), l: F.f, u: [-F.l[0], -F.l[1], -F.l[2]], f: F.u } : frame(inn(F, add(at2, [0, 0, -kick])), gy, gp);
    const shL = inn({ ...W2, o: Sh }, [0.172, -0.045, 0]), shR = inn({ ...W2, o: Sh }, [-0.172, -0.045, 0]);
    let hR = inn(G3, [0, -0.03, -0.01]), hL = inn(G3, [0.012, 0, (m.weapon.id === "rifle" ? 0.3 : 0.27) - kP * 0.13]);
    if (dead) {
      hR = inn(F, add(sho, [-0.42, -0.25, 0.1]));
      hL = inn(F, add(sho, [0.4, 0.12, 0.05]));
    } else if (air || m.civ?.cuffed) {
      hR = inn(F, [-0.05, 0.24, -0.24]);
      hL = inn(F, [0.05, 0.24, -0.24]);
    } else if (m.civ && !sit) {
      const u = m.civ.hands, sw = Math.cos(ph) * 0.17 * walk;
      hR = mix(inn(F, add(sho, [-0.25, -0.5, 0.06 - sw])), inn(F, add(sho, [-0.3, 0.24, 0.16])), u);
      hL = mix(inn(F, add(sho, [0.25, -0.5, 0.06 + sw])), inn(F, add(sho, [0.3, 0.24, 0.16])), u);
    } else if (sit) {
      hR = inn(F, [-0.22, 0.34, 0.34]);
      hL = inn(F, [0.2, 0.34, 0.36]);
    } else if (m.reloadT) {
      const q = Math.sin(m.reloadT * 3) * 0.5 + 0.5;
      hL = mix(inn(G3, [0.02, -0.12, 0.13]), inn(B, [0.05, -0.1, 0.2]), q);
    } else if (m.weapon.id === "rifle" && m.cycleT > 0.4 && m.cycleT < 1.2) hR = inn(G3, [-0.075, 0.05, 0.02 - Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) * 0.09]);
    for (const [a, h, s] of [[shL, hL, 1], [shR, hR, -1]]) {
      const el = joint(a, h, 0.29, 0.27, dir(F, air ? [s * 0.8, 0, -0.6] : kP > 0.5 ? [s * 0.9, -0.7, 0] : [s * 0.75, -1, -0.15]));
      const wr = add(h, nrm2(sub2(h, el)), -0.055), held2 = dead || air || sit || m.civ ? { ...F, o: h } : { ...G3, o: h };
      this.seg(4 /* LIMB */, a, el, 0.066, 0.066, squad ? camo2(s > 0 ? 5 : 6) : cloth2, F.l);
      this.seg(4 /* LIMB */, el, wr, 0.052, 0.052, squad ? camo2(s > 0 ? 2 : 1) : cloth2, F.l);
      this.seg(TUBE, wr, add(h, nrm2(sub2(h, el)), -0.02), 0.028, 0.03, squad ? GLOVE : tone, F.l);
      this.set(s > 0 ? 19 /* HAND_L */ : 18 /* HAND_R */, held2, squad ? GLOVE : tone);
    }
    if (air) this.seg(TUBE, add(mix(hL, hR, 0.1), F.u, 0.03), add(mix(hL, hR, 0.9), F.u, 0.03), 0.03, 0.03, [0.8, 0.8, 0.78]);
    else if (m.civ) {
      if (m.civ.cuffed && !dead) this.seg(TUBE, hL, hR, 0.032, 0.032, BLACK2);
    } else if (!sit) this.gun(G3, m.weapon.id, m.cycleT > 0.4 && m.cycleT < 1.2 ? Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) : 0, kP > 0.5, m.reloadT > 0.8);
    this.seg(TUBE, add(Sh, tu, -0.04), inn(T, [0, -0.055, -0.014]), 0.054, 0.056, tone, F.l);
    this.set(squad || air ? 10 /* HEAD */ : 11 /* BEARD */, T, tone);
    if (squad) {
      this.set(12 /* HELMET */, T, PLAIN2);
      const down = w.setup.light === "night", a = down ? 0 : 1.15;
      this.set(13 /* TUBES */, { o: inn(T, down ? [0, 0.019, 0.122] : [0, 0.12, 0.158]), l: T.l, u: dir(T, [0, Math.cos(a), -Math.sin(a)]), f: dir(T, [0, Math.sin(a), Math.cos(a)]) }, PLAIN2);
    } else if (air) this.set(16 /* HAIR */, T, PLAIN2);
    else {
      this.set(lead || vary % 3 === 1 ? 14 /* TURBAN */ : 15 /* PAKOL */, T, lead ? [0.86, 0.85, 0.8] : HATS[vary % HATS.length]);
      if (m.post?.role === "radio") {
        const r = { ...B, o: inn(B, [0.115, 0.07, 0.15]) };
        this.box(r, [0, 0, 0], [0.055, 0.15, 0.035], BLACK2);
        this.rod(r, [0.015, 0.07, 0], [0.015, 0.24, 0], 5e-3, BLACK2);
      }
    }
  }
  gather(w, cam, dt, hide) {
    for (const l of [this.data, this.fine, this.hand]) for (const d of l) d.reset();
    this.sway += dt;
    const near2 = NEAR * cam.proj[5] / 1.6;
    for (const m of w.all()) if (m !== w.me) {
      this.to = Math.hypot(m.x - cam.ex, m.y + 1 - cam.ey, m.z - cam.ez) < near2 ? this.fine : this.data;
      this.man(m, w, dt);
    }
    this.to = this.data;
    trucks(this.data, this.fine, w, (t) => Math.hypot(t.x - cam.ex, t.y - cam.ey, t.z - cam.ez) < near2 * 2);
    beasts(this.data, this.fine, w, (b) => Math.hypot(b.x - cam.ex, b.y - cam.ey, b.z - cam.ez) < near2);
    {
      const p2 = w.map.flag, y = w.space.t.heightAt(p2.x, p2.z), v = w.wind.at(p2.x, p2.z, 6, w.time), s = Math.hypot(v.x, v.z), u = [v.x / s, 0, v.z / s], lift = clamp(s / 7, 0.05, 1);
      let a2 = [p2.x, y + 5.7, p2.z];
      for (let i = 0; i < 7; i++) {
        const wob = Math.sin(this.sway * (3 + s) - i * 1.1) * 0.22 * (i + 1) / 7, d = nrm2([u[0] * lift + u[2] * wob, -(1 - lift) * 0.9 - 0.05, u[2] * lift - u[0] * wob]), b = add(a2, d, 0.26), z = nrm2(crs2(d, [0, 1, 0.01])), up2 = crs2(z, d), c = mix(a2, b, 0.5);
        this.put(BOX, [d[0] * 0.28, d[1] * 0.28, d[2] * 0.28], [up2[0] * 0.95, up2[1] * 0.95, up2[2] * 0.95], [z[0] * 0.02, z[1] * 0.02, z[2] * 0.02], c, [0.13, 0.17, 0.12]);
        a2 = b;
      }
    }
    const me = w.me;
    if (hide || !me.alive) return;
    this.to = this.hand;
    const E2 = frame([cam.ex, cam.ey, cam.ez], cam.yaw, cam.pitch), a = smoothstep(0, 1, me.aimK), wk = clamp(me.speed / 2, 0, 1.6), p = me.phase, id = me.weapon.id, re = me.reloadT ? Math.sin(clamp(1 - me.reloadT / me.weapon.reload, 0, 1) * Math.PI) : 0, runK = clamp((me.speed - 3) / 1.2, 0, 1), up = id === "rifle" ? 0.135 : 0.112;
    const at2 = mix([-0.155 + Math.sin(p) * 0.012 * wk, -0.25 - Math.abs(Math.cos(p)) * 0.012 * wk + Math.sin(this.sway * 1.3) * 2e-3 - re * 0.09 - runK * 0.05, 0.42], [0, -up - 1e-3, 0.26], a), G0 = frame(inn(E2, add(at2, [0, 0, -me.kick * 0.05])), cam.yaw + lerp(0.05, 0, a) + runK * 0.75 + re * 0.35, cam.pitch + me.kick * 0.03 - runK * 0.35 + re * 0.25);
    if (me.bandageT) G0.o = inn(E2, [-0.25, -0.5, 0.2]);
    const bolt = id === "rifle" && me.cycleT > 0.35 && me.cycleT < 1.25 ? Math.sin((me.cycleT - 0.35) / 0.9 * Math.PI) : 0;
    this.gun(G0, id, bolt, me.low > 1.5, me.reloadT > 1);
    let hR = inn(G0, bolt ? [-0.078, 0.045 + bolt * 0.03, 0.015 - bolt * 0.09] : [0, -0.03, -0.01]), hL = inn(G0, [0.012, 0, id === "rifle" ? 0.33 : 0.29]);
    if (re) hL = mix(inn(G0, [0.02, -0.13, 0.12]), inn(E2, [0.12, -0.42, 0.2]), Math.sin(me.reloadT * 3) * 0.5 + 0.5);
    if (me.bandageT) {
      hL = inn(E2, [0.02 + Math.sin(this.sway * 9) * 0.05, -0.2, 0.34]);
      hR = inn(E2, [0.05, -0.23 + Math.cos(this.sway * 9) * 0.04, 0.36]);
    }
    for (const [s, h] of [[1, hL], [-1, hR]]) {
      const sh = inn(E2, [s * 0.2, -0.3, -0.12]), el = joint(sh, h, 0.3, 0.27, dir(E2, [s * 0.9, -1, -0.2]));
      const u = nrm2(sub2(h, el)), wr = add(h, u, -0.06);
      this.seg(4 /* LIMB */, el, wr, 0.056, 0.056, camo2(s > 0 ? 2 : 1), E2.l);
      this.seg(4 /* LIMB */, sh, el, 0.066, 0.066, camo2(s > 0 ? 5 : 6), E2.l);
      this.seg(TUBE, add(wr, u, -0.012), add(h, u, -0.018), 0.031, 0.033, GLOVE, E2.l);
      this.set(s > 0 ? 19 /* HAND_L */ : 18 /* HAND_R */, { ...G0, o: h }, GLOVE);
    }
  }
};

// src/render/puffs.ts
var Puffs = class {
  constructor(t) {
    this.t = t;
    this.list = [];
    this.out = new Float32Array(4e3 * 8);
    this.flash = null;
    this.fireT = 0;
    this.wispT = 0;
    this.seed = 0;
  }
  add(p) {
    if (this.list.length < 1500) this.list.push({ vx: 0, vy: 0, vz: 0, t: 0, life: 1, s0: 0.2, s1: 1, r: 0.7, g: 0.6, b: 0.5, a: 0.5, glow: false, drift: 1, seed: this.seed++ % 97, ...p });
  }
  dust(x, y, z, k) {
    for (let i = 0; i < 7; i++) this.add({ x, y: y + 0.05, z, vx: (Math.random() - 0.5) * 1.2, vy: (0.8 + Math.random() * 2.2) * k, vz: (Math.random() - 0.5) * 1.2, life: 1.2 + Math.random() * 1.6, s0: 0.15 * k, s1: (0.9 + Math.random() * 1.1) * k, r: 0.8, g: 0.7, b: 0.55, a: 0.5 });
  }
  spark(x, y, z) {
    this.dust(x, y, z, 0.5);
    for (let i = 0; i < 5; i++) this.add({ x, y, z, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 5, life: 0.12 + Math.random() * 0.2, s0: 0.05, s1: 0.02, r: 1, g: 0.75, b: 0.35, a: 0.9, glow: true, drift: 0 });
  }
  shot(x, y, z, hushed) {
    this.flash = { x, y, z, k: hushed ? 0.15 : 1 };
    if (!hushed) this.add({ x, y, z, life: 0.06, s0: 0.5, s1: 0.8, r: 1, g: 0.8, b: 0.45, a: 0.95, glow: true, drift: 0 });
    for (let i = 0; i < 2; i++) this.add({ x, y, z, vy: 0.3, life: 0.7 + Math.random() * 0.5, s0: 0.1, s1: 0.9, r: 0.7, g: 0.7, b: 0.72, a: hushed ? 0.12 : 0.25 });
  }
  blood(x, y, z) {
    for (let i = 0; i < 4; i++) this.add({ x, y, z, vx: (Math.random() - 0.5) * 1.5, vy: Math.random(), vz: (Math.random() - 0.5) * 1.5, life: 0.35 + Math.random() * 0.25, s0: 0.08, s1: 0.4, r: 0.35, g: 0.08, b: 0.06, a: 0.55 });
  }
  update(w, dt, look4) {
    if (this.flash && (this.flash.k -= dt * 14) <= 0) this.flash = null;
    for (const p of this.list) {
      p.t += dt;
      const v = p.drift ? w.wind.at(p.x, p.z, p.y - this.t.heightAt(p.x, p.z), w.time) : { x: 0, z: 0 }, k = p.drift ? 1 - Math.exp(-dt * 2.2) : 0;
      p.vx += (v.x * p.drift - p.vx) * k;
      p.vz += (v.z * p.drift - p.vz) * k;
      if (p.drift) p.vy *= 1 - Math.min(1, dt * 1.6);
      else p.vy -= 9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
    this.list = this.list.filter((p) => p.t < p.life);
    this.fireT += dt;
    if (this.fireT > 0.05) {
      this.fireT = 0;
      for (const f of w.map.lamps) if (f.fire) {
        const y = this.t.heightAt(f.x, f.z);
        this.add({ x: f.x + (Math.random() - 0.5) * 0.4, y: y + 0.25, z: f.z + (Math.random() - 0.5) * 0.4, vy: 1.4, life: 0.35 + Math.random() * 0.25, s0: 0.5, s1: 0.12, r: 1, g: 0.55, b: 0.18, a: 0.75, glow: true, drift: 0.25 });
        if (Math.random() < 0.3) this.add({ x: f.x, y: y + 1, z: f.z, vy: 2.6, life: 7 + Math.random() * 4, s0: 0.5, s1: 4.5, r: 0.6, g: 0.58, b: 0.56, a: 0.2 });
      }
    }
    this.wispT += dt;
    const s = w.wind.speed;
    if (this.wispT > 2.2 / s) {
      this.wispT = 0;
      const me = w.me, near2 = Math.random() < 0.5, x = (near2 ? me.x : look4.x) + (Math.random() - 0.5) * 70, z = (near2 ? me.z : look4.z) + (Math.random() - 0.5) * 70;
      if (this.t.inBounds(x, z, 4)) this.add({ x, y: this.t.heightAt(x, z) + 0.25, z, vy: 0.1, life: 3 + Math.random() * 2, s0: 0.5, s1: 3, r: 0.8, g: 0.7, b: 0.55, a: 0.05 + s * 0.012 });
    }
  }
  gather(cam, w) {
    const o = this.out, L = [];
    for (const p of this.list) L.push({ d: (p.x - cam.ex) ** 2 + (p.z - cam.ez) ** 2, p });
    L.sort((a, b) => b.d - a.d);
    let n = 0;
    const put2 = (x, y, z, s, r, g, b, a, seed) => {
      if (n < 4e3) {
        o.set([x, y, z, s, r + seed * 4, g, b, a], n * 8);
        n++;
      }
    };
    for (const { d, p } of L) {
      const k = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k);
      let a = p.a * (p.glow ? 1 - k * 0.6 : Math.min(1, k * 8) * (1 - k));
      if (!p.glow) a *= Math.min(1, Math.sqrt(d) / (s * 1.5 + 0.4));
      put2(p.x, p.y, p.z, s, p.r, p.g, p.b, p.glow ? 2 + Math.min(0.99, a) : a, p.seed);
    }
    for (const b of w.bullets) if (b.tracer) for (let i = 0; i < 5; i++) put2(b.x - b.vx * i * 11e-4, b.y - b.vy * i * 11e-4, b.z - b.vz * i * 11e-4, 0.14, 0.6, 1, 0.45, 2.9 - i * 0.12, 0);
    for (const l of w.map.lamps) if (!l.fire) put2(l.x, this.t.heightAt(l.x, l.z) + l.up, l.z, 0.34, 1, 0.82, 0.5, 2.95, 1);
    return n;
  }
};

// assets/ground_dust.webp
var ground_dust_default = "data:image/webp;base64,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";

// assets/ground_gravel.webp
var ground_gravel_default = "data:image/webp;base64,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";

// assets/wall_plaster.webp
var wall_plaster_default = "data:image/webp;base64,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";

// assets/rock_face.webp
var rock_face_default = "data:image/webp;base64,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";

// src/render/renderer.ts
var PROP_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 3 }];
var TERRAIN_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 3 }, { loc: 3, size: 1 }];
var LEAF_ATTR = [...PROP_ATTR, { loc: 3, size: 4 }];
var PROP_INST = [{ loc: 4, size: 3 }, { loc: 5, size: 1 }, { loc: 6, size: 3 }, { loc: 7, size: 3 }];
var GROUND_COL = [
  [0.76, 0.62, 0.43],
  [0.66, 0.57, 0.48],
  [0.55, 0.45, 0.38],
  [0.85, 0.75, 0.58],
  [0.64, 0.6, 0.39],
  [0.73, 0.62, 0.47],
  [0.72, 0.7, 0.64],
  [0.56, 0.54, 0.35],
  [0.42, 0.45, 0.42],
  [0.7, 0.68, 0.6],
  [0.5, 0.52, 0.32],
  // standing crop, ploughland, flooded plot, bank, ditch
  [0.7, 0.58, 0.38],
  [0.5, 0.38, 0.27],
  [0.45, 0.5, 0.5],
  [0.7, 0.62, 0.42],
  [0.42, 0.4, 0.3],
  // pine-needle forest floor, nullah bed, vineyard trenches, karez spoil
  [0.36, 0.38, 0.24],
  [0.68, 0.62, 0.5],
  [0.52, 0.44, 0.3],
  [0.82, 0.74, 0.58],
  // green crops (young wheat, clover, lucerne)
  [0.45, 0.56, 0.26]
];
var SUN = (() => {
  const v = [-0.74, 0.58, 0.34];
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
})();
var LOOKS = {
  day: { sunCol: [0.98, 0.84, 0.66], skyCol: [0.52, 0.56, 0.66], gndCol: [0.4, 0.35, 0.29], fogSun: [0.95, 0.8, 0.6], fogAway: [0.62, 0.67, 0.76], fogDen: 26e-5, hazeY: 45, zen: [0.42, 0.55, 0.72], overcast: 0, cloud: 1 },
  dawn: { sunCol: [0.62, 0.42, 0.36], skyCol: [0.26, 0.28, 0.38], gndCol: [0.15, 0.135, 0.13], fogSun: [0.66, 0.46, 0.42], fogAway: [0.27, 0.31, 0.42], fogDen: 4e-4, hazeY: 60, zen: [0.18, 0.24, 0.42], overcast: 0, cloud: 0.7 },
  night: { sunCol: [0.17, 0.2, 0.28], skyCol: [0.062, 0.076, 0.112], gndCol: [0.026, 0.026, 0.032], fogSun: [0.085, 0.095, 0.135], fogAway: [0.045, 0.055, 0.085], fogDen: 3e-4, hazeY: 45, zen: [0.016, 0.024, 0.052], overcast: 0, cloud: 0.13 },
  // what the tubes make of the same night: the light is turned up here, before the picture is drawn, so it does not break into bands
  nv: { sunCol: [0.62, 0.62, 0.62], skyCol: [0.33, 0.33, 0.33], gndCol: [0.15, 0.15, 0.15], fogSun: [0.34, 0.34, 0.34], fogAway: [0.24, 0.24, 0.24], fogDen: 3e-4, hazeY: 45, zen: [0.16, 0.16, 0.16], overcast: 0, cloud: 0.4 }
};
var LOOK = LOOKS.night;
var SHADOW_SIZE = 2048;
var LAMPS = 6;
var LIT_UNIFORMS = ["uLamp", "uLampPow", "uVP", "uSun", "uCam", "uSunCol", "uSkyCol", "uGndCol", "uFogSun", "uFogAway", "uFogDen", "uHazeY", "uLightVP", "uLightNear", "uShadow", "uTexel", "uShadowOn"];
var Renderer = class {
  constructor(canvas, map) {
    this.canvas = canvas;
    this.backdropMesh = null;
    this.props = [];
    this.groves = [];
    this.clock = 0;
    this.gust = { x: 1, z: 0 };
    this.detTex = {};
    this.bodies = new Bodies();
    this.grassData = new InstanceData(8, 2048);
    this.pebbleData = new InstanceData(10, 512);
    this.grassAt = { x: 1e9, z: 0 };
    this.grassFresh = true;
    this.shadowFB = null;
    this.shadowTex = null;
    this.lightVP = mat4();
    this.nearVP = mat4();
    this.nearOn = false;
    this.invVP = mat4();
    this.sceneFB = null;
    this.sceneMS = null;
    this.sceneTex = null;
    this.msColor = null;
    this.msDepth = null;
    this.resolveDepth = null;
    this.fbW = 0;
    this.fbH = 0;
    this.samples = 0;
    this.painterly = true;
    this.quality = "high";
    this.sharp = 1;
    this.slow = 0;
    this.quick = 0;
    this.drops = 0;
    this.lampU = new Float32Array(LAMPS * 4);
    this.lampPow = new Float32Array(LAMPS);
    this.stats = { propTris: 0, limbTris: 0, grass: 0, drawCalls: 0 };
    this.furnished = null;
    /** grass and loose stones round the eye, always the same ones in the same places. Worked out a square at a time and kept, so a few steps cost
     * little; the shader raises each tuft from nothing as he comes near, so none springs up. Further off they stand thinner and broader */
    this.plots = /* @__PURE__ */ new Map();
    this.snowing = false;
    this.boxVer = -1;
    this.crops = [];
    this.cropBlock = null;
    this.cropOne = new InstanceData(CROP_N, 1);
    this.tufts = [];
    this.tuftData = [new InstanceData(CROP_N, 256), new InstanceData(CROP_N, 256)];
    /** the ground in square tiles, so that only those in the view are drawn */
    this.tiles = [];
    // ---- ground textures (dust and gravel) and the map of where the gravel lies ----
    this.groundTex = null;
    this.view = { px: 1 };
    this.world = { terrain: map.terrain, map };
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("This browser cannot draw the game (WebGL2 is missing).");
    this.gl = gl;
    const prog = (v, f, extra) => {
      const p = createProgram(gl, v, f);
      return [p, uniforms(gl, p, [...LIT_UNIFORMS, ...extra])];
    };
    [this.progTerrain, this.uT] = prog(TERRAIN_VS, TERRAIN_FS, ["uBounds", "uLower", "uDust", "uGravel", "uMask", "uDustMean", "uGravelMean", "uTex", "uRock", "uRockMean", "uRockOn", "uSeen", "uSeenK"]);
    [this.progProp, this.uP] = prog(PROP_VS, PROP_FS, ["uAlpha", "uDet", "uDetMean", "uDetOn", "uDetScale", "uDetGain"]);
    [this.progLeaf, this.uLf] = prog(LEAF_VS, LEAF_FS, ["uWind", "uEye", "uNear", "uLeaf", "uCover"]);
    [this.depthLeaf, this.dLf] = prog(LEAF_VS, LEAF_DEPTH_FS, ["uWind", "uEye", "uNear", "uLeaf"]);
    [this.progLimb, this.uB] = prog(LIMB_VS, LIMB_FS, []);
    [this.depthLimb, this.dB] = prog(LIMB_VS, DEPTH_FS, []);
    [this.progGrass, this.uG] = prog(GRASS_VS, GRASS_FS, ["uWind", "uReach"]);
    [this.progPoint, this.uPt] = prog(POINT_VS, POINT_FS, ["uScale"]);
    [this.progSky, this.uS] = prog(SKY_VS, SKY_FS, ["uInvVP", "uZen", "uOvercast", "uCloud", "uStars"]);
    [this.progPost, this.uPo] = prog(SKY_VS, POST_FS, ["uTex", "uRes", "uNV", "uTime", "uHurt", "uScoped", "uDead"]);
    [this.depthTerrain, this.dT] = prog(TERRAIN_VS, DEPTH_FS, ["uLower"]);
    [this.depthProp, this.dP] = prog(PROP_VS, DEPTH_FS, []);
    this.emptyVAO = gl.createVertexArray();
    this.puffs = new Puffs(map.terrain);
    this.initShadowMap();
    this.buildTerrain();
    this.buildProps();
    this.initGroundTextures();
    [this.limbs, this.limbsFine] = [false, true].map((f) => gearMeshes(f).map((m) => uploadMesh(gl, m, LIMB_ATTR, LIMB_INST)));
    this.pointVAO = gl.createVertexArray();
    this.pointBuf = gl.createBuffer();
    gl.bindVertexArray(this.pointVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
    for (const [l, n, o] of [[0, 3, 0], [1, 1, 12], [2, 4, 16]]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o);
    }
    gl.bindVertexArray(null);
  }
  /** a little coarser while the machine cannot keep up, sharp again when it can (called twice a second) */
  adapt(fps) {
    this.slow = fps < 40 ? this.slow + 1 : 0;
    this.quick = fps > 56 ? this.quick + 1 : 0;
    if (this.slow >= 4 && this.sharp > 0.7) {
      this.sharp = this.sharp > 0.9 ? 0.85 : 0.7;
      this.slow = 0;
      this.drops++;
    } else if (this.quick >= 20 * this.drops && this.sharp < 1) {
      this.sharp = this.sharp < 0.8 ? 0.85 : 1;
      this.quick = 0;
    }
  }
  setQuality(q) {
    this.quality = q;
    this.painterly = true;
    this.grassAt.x = 1e9;
  }
  buildProps() {
    const t = this.world.terrain, gl = this.gl;
    const mk = (mb) => ({ mesh: uploadMesh(gl, mb, PROP_ATTR, PROP_INST), data: new InstanceData(10, 64) });
    const house = mk(buildHouse()), wall = mk(buildWall()), sangar = mk(buildSangar()), rubble = mk(buildRock()), scrub = mk(buildScrubClump()), tent = mk(buildTent(0));
    const put2 = (d, ...v) => {
      const o = d.push();
      d.arr.set(v.length < 10 ? [...v, 1, 1, 1] : v, o);
    };
    this.boxProps = { house: house.data, wall: wall.data, sangar: sangar.data, rubble: rubble.data, tent: tent.data };
    this.fillBoxes();
    const hsh = (x, z, k) => {
      const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
      return v - Math.floor(v);
    };
    const rockSets = [0, 1, 2, 3].map((k) => mk(buildRockShape(k)));
    for (const r of t.rocks) {
      const k = Math.floor(hsh(r.x, r.z, 1) * 4) % 4, tint = 0.88 + hsh(r.x, r.z, 2) * 0.22, warm = hsh(r.x, r.z, 4) * 0.06, sq = 0.8 + hsh(r.x, r.z, 5) * 0.4;
      put2(rockSets[k].data, r.x, t.heightAt(r.x, r.z) - r.s * (k === 2 ? 0.06 : 0.15), r.z, r.yaw, r.s * sq, r.s * (k === 3 ? 0.95 : 0.8), r.s / sq, tint + warm, tint, tint - warm);
    }
    const species = ["chinar", "walnut", "mulberry", "poplar", "willow", "fruit", "tamarisk", "pine", "oak", "olive"], sets = /* @__PURE__ */ new Map();
    this.initLeaves();
    const grove = (sp) => {
      let g = sets.get(sp);
      if (!g) {
        const mesh = [0, 1, 2].map((l) => uploadMesh(gl, buildTree(sp, l, false), LEAF_ATTR, PROP_INST));
        g = { late: sp === "pine" ? 2 : 1, mesh, data: new InstanceData(10, 64), seen: mesh.map(() => new InstanceData(10, 64)) };
        this.groves.push(g);
        sets.set(sp, g);
      }
      return g;
    };
    for (const tr of t.trees) {
      const y = t.heightAt(tr.x, tr.z), v = 0.9 + hsh(tr.x, tr.z, 6) * 0.2, yaw = hsh(tr.x, tr.z, 7) * 6.28;
      if (tr.kind === "scrub") {
        put2(scrub.data, tr.x, y - 0.1, tr.z, yaw, tr.r * 0.75, tr.h, tr.r * 0.75, v, v, v * 0.95);
        continue;
      }
      const sp = tr.kind === "pine" ? "pine" : species.includes(tr.sp) ? tr.sp : "mulberry", row = sp === "mulberry" && tr.h > 4 * tr.r, rr = row ? tr.r * 1.8 : tr.r, hh = row ? tr.h * 0.6 : tr.h;
      put2(grove(sp).data, tr.x, y - 0.1, tr.z, yaw, rr * 2.2, hh, rr * 2.2, v, v, v);
    }
    const crate = mk(buildWall([0.34, 0.36, 0.24])), pole = mk(buildWall([0.3, 0.3, 0.3]));
    this.stores = { crate: crate.data, pole: pole.data };
    this.furnish(this.world.map);
    this.props = [{ ...house, det: "plaster" }, { ...wall, det: "plaster" }, { ...sangar, det: "rock" }, ...rockSets.map((r) => ({ ...r, det: "rock" })), scrub, { ...rubble, det: "plaster" }, { ...tent, det: "plaster" }, crate, pole];
    this.initCrops();
    const gb = new MeshBuilder(6);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4, r = 0.05 + k % 3 * 0.05, h = 0.6 + k * 37 % 10 / 22, lx = Math.sin(a), lz = Math.cos(a), w = 0.012, x = lx * r, z = lz * r, b = gb.count;
      gb.vertex(x - lz * w, 0, z + lx * w, 0, k / 9, 0);
      gb.vertex(x + lz * w, 0, z - lx * w, 0, k / 9, 0);
      gb.vertex(x + lx * 0.12 - lz * w * 0.7, h * 0.6, z + lz * 0.12 + lx * w * 0.7, 0.6, k / 9, 0);
      gb.vertex(x + lx * 0.12 + lz * w * 0.7, h * 0.6, z + lz * 0.12 - lx * w * 0.7, 0.6, k / 9, 0);
      gb.vertex(x + lx * 0.3, h, z + lz * 0.3, 1, k / 9, 0);
      gb.tri(b, b + 1, b + 2);
      gb.tri(b + 1, b + 3, b + 2);
      gb.tri(b + 2, b + 3, b + 4);
    }
    this.grass = uploadMesh(gl, gb, [{ loc: 0, size: 3 }, { loc: 1, size: 3 }], [{ loc: 4, size: 4 }, { loc: 5, size: 4 }]);
    this.pebble = uploadMesh(gl, buildRockShape(1), PROP_ATTR, PROP_INST);
  }
  furnish(m) {
    const t = this.world.terrain, { crate, pole } = this.stores;
    crate.reset();
    pole.reset();
    this.furnished = m;
    const put2 = (d, ...v) => {
      const o = d.push();
      d.arr.set(v.length < 10 ? [...v, 1, 1, 1] : v, o);
    };
    const G3 = (x, z) => t.heightAt(x, z);
    for (const c of m.crates) for (let k = 0; k < 4; k++) {
      const a = k % 2 * 1.15 - 0.5, up = k > 2 ? 0.5 : 0, b = k === 2 ? 0.75 : 0;
      const x = c.x + a * Math.cos(c.yaw) + b * Math.sin(c.yaw), z = c.z - a * Math.sin(c.yaw) + b * Math.cos(c.yaw);
      put2(crate, x, G3(x, z) + up, z, c.yaw + k * 0.06, 1.05, 0.5, 0.6, 0.85 + k * 0.08, 0.85 + k * 0.08, 0.85);
    }
    for (const l of m.lamps) if (!l.fire) put2(pole, l.x, G3(l.x, l.z), l.z, 0, 0.06, l.up + 0.05, 0.06);
    put2(pole, m.mast.x, G3(m.mast.x, m.mast.z), m.mast.z, 0, 0.07, 9.5, 0.07);
    for (const [a, h] of [[0.4, 8.8], [0.7, 7.9], [1, 7]]) put2(pole, m.mast.x, G3(m.mast.x, m.mast.z) + h, m.mast.z, 0.5, a * 1.6, 0.035, 0.035);
    put2(crate, m.mast.x + 0.2, G3(m.mast.x, m.mast.z), m.mast.z + 0.9, 0.1, 0.9, 0.62, 0.55, 0.7, 0.7, 0.8);
    put2(pole, m.flag.x, G3(m.flag.x, m.flag.z), m.flag.z, 0, 0.06, 6.2, 0.06);
  }
  get grassReach() {
    return this.quality === "high" ? 95 : 45;
  }
  plot(a, b) {
    const id = `${a},${b}`;
    let o = this.plots.get(id);
    if (o) return o;
    o = { g: [], p: [] };
    if (this.plots.size > 900) this.plots.clear();
    this.plots.set(id, o);
    const t = this.world.terrain, C = 0.8, N2 = 15, D3 = { [7 /* Scrub */]: 0.62, [0 /* Dirt */]: 0.26, [4 /* Field */]: 0.5, [20 /* Green */]: 0.4, [1 /* Scree */]: 0.12, [14 /* Bank */]: 0.7, [10 /* Orchard */]: 0.6, [5 /* Village */]: 0.05 };
    for (let j = b * N2; j < b * N2 + N2; j++) for (let i = a * N2; i < a * N2 + N2; i++) {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, h = s - Math.floor(s), h2 = h * 97.13 % 1, h3 = h * 911.7 % 1, h4 = h * 5417.3 % 1, x = (i + h2) * C, z = (j + h3) * C;
      if (!t.inBounds(x, z, 2)) continue;
      const q = t.ground[t.idxAt(x, z)], patch = 0.35 + 1.1 * smoothstep(-0.25, 0.3, fbm(x / 9, z / 9, 77, 2)), y = t.heightAt(x, z);
      if (h < (D3[q] ?? 0) * patch) o.g.push(x, y - 0.03, z, h2 * 6.28, 0.32 + h3 * 0.4, 0.75 + h2 * 0.4, h3, 0.3 + 0.7 * h4 * h4);
      else if (h > 0.86) {
        const k = 0.05 + h2 * h2 * 0.2, v = 0.95 + h3 * 0.3;
        o.p.push(x, y - k * 0.12, z, h3 * 6.28, k * 1.3, k, k, v, v, v);
      }
    }
    return o;
  }
  strew(x0, z0, m) {
    const S3 = 12, R = this.grassReach, g = this.grassData, p = this.pebbleData, moved = Math.hypot(x0 - this.grassAt.x, z0 - this.grassAt.z) > 3;
    if (moved) this.grassAt = { x: x0, z: z0 };
    this.grassFresh = moved;
    if (moved) {
      g.reset();
      const A = Math.floor((x0 - R - 3) / S3), B = Math.floor((z0 - R - 3) / S3);
      for (let b = B; b * S3 < z0 + R + 3; b++) for (let a = A; a * S3 < x0 + R + 3; a++) {
        const d = Math.hypot(a * S3 + S3 / 2 - x0, b * S3 + S3 / 2 - z0) - S3 * 0.71 - 3;
        if (d > R) continue;
        const q = this.plot(a, b).g;
        for (let i = 0; i < q.length; i += 8) {
          if (Math.hypot(q[i] - x0, q[i + 2] - z0) - 3 > R * q[i + 7]) continue;
          const o = g.push();
          for (let j = 0; j < 8; j++) g.arr[o + j] = q[i + j];
        }
      }
    }
    p.reset();
    const P = this.quality === "high" ? 70 : 32;
    for (let b = Math.floor((z0 - P) / S3); b * S3 < z0 + P; b++) for (let a = Math.floor((x0 - P) / S3); a * S3 < x0 + P; a++) {
      if (Math.hypot(a * S3 + S3 / 2 - x0, b * S3 + S3 / 2 - z0) > P + S3 * 0.71) continue;
      const q = this.plot(a, b).p;
      for (let i = 0; i < q.length; i += 10) {
        const x = q[i], y = q[i + 1], z = q[i + 2], r = P * Math.min(1, 0.3 + (q[i + 5] - 0.05) * 5), k = 1 - smoothstep(r * 0.65, r, Math.hypot(x - x0, z - z0));
        if (k < 0.03) continue;
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -0.5 || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + 1) continue;
        const o = p.push(), A = p.arr;
        for (let j = 0; j < 10; j++) A[o + j] = q[i + j];
        A[o + 4] *= k;
        A[o + 5] *= k;
        A[o + 6] *= k;
      }
    }
  }
  /** a thin, patchy fall lying on gentle ground (steep faces and the lee of rocks stay dark) */
  snowCover(x, z, ay) {
    const patch = 0.5 + 0.25 * Math.sin(x * 0.031 + Math.sin(z * 0.017) * 2) + 0.25 * Math.sin(z * 0.043 - x * 0.012);
    const flat = Math.min(1, Math.max(0, (ay - 0.8) * 6));
    return Math.min(0.92, flat * (0.62 + 0.35 * patch));
  }
  buildTerrain() {
    const t = this.world.terrain, gl = this.gl;
    const mb = new MeshBuilder(10);
    const { nx, nz, res } = t;
    const H = t.heights;
    const hAt = (i, j) => H[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
    const cols = new Float32Array(nx * nz * 3);
    const verts = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = t.minX + i * res, z = t.minZ + j * res, idx = j * nx + i;
        const y = H[idx];
        const hx = (hAt(i + 1, j) - hAt(i - 1, j)) * 0.5 + (hAt(i + 2, j) - hAt(i - 2, j)) * 0.25;
        const hz = (hAt(i, j + 1) - hAt(i, j - 1)) * 0.5 + (hAt(i, j + 2) - hAt(i, j - 2)) * 0.25;
        let ax = -hx, ay = 2 * res, az = -hz;
        const l = Math.hypot(ax, ay, az);
        ax /= l;
        ay /= l;
        az /= l;
        let [r, g, b] = GROUND_COL[t.ground[idx]];
        const gt = t.ground[idx];
        if (gt === 0 /* Dirt */ || gt === 1 /* Scree */ || gt === 2 /* Cliff */) {
          let sl = 0;
          for (const [di, dj] of [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]]) {
            const ii = Math.max(1, Math.min(nx - 2, i + di)), jj = Math.max(1, Math.min(nz - 2, j + dj));
            sl += Math.hypot(hAt(ii + 1, jj) - hAt(ii - 1, jj), hAt(ii, jj + 1) - hAt(ii, jj - 1)) / (2 * res);
          }
          sl /= 5;
          const k1 = Math.min(1, Math.max(0, (sl - 0.15) / 0.4)), k2 = Math.min(1, Math.max(0, (sl - 0.55) / 0.5));
          const D3 = GROUND_COL[0 /* Dirt */], Sc = GROUND_COL[1 /* Scree */], C = GROUND_COL[2 /* Cliff */];
          r = lerp(lerp(D3[0], Sc[0], k1), C[0], k2);
          g = lerp(lerp(D3[1], Sc[1], k1), C[1], k2);
          b = lerp(lerp(D3[2], Sc[2], k1), C[2], k2);
        }
        const wash = fbm(x / 150, z / 150, 991, 3);
        r *= 1 + wash * 0.1;
        g *= 1 + wash * 0.04;
        b *= 1 - wash * 0.06;
        const steep = Math.max(0, Math.min(1, (0.85 - ay) * 2.2));
        if (steep > 0) {
          const band = Math.sin(y * 0.33 + fbm(x / 60, z / 60, 17, 2) * 4);
          const k = steep * 0.09;
          r *= 1 + band * k * 1.2;
          g *= 1 + band * k * 0.6;
          b *= 1 - band * k * 0.2;
        }
        let avg = 0;
        for (const [di, dj] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) avg += hAt(i + di, j + dj);
        avg /= 8;
        const cav = Math.max(0.72, Math.min(1.08, 1 - (avg - y) * 0.03));
        r *= cav;
        g *= cav;
        b *= cav;
        const alt = Math.min(1, Math.max(0, (y - 140) / 200));
        r = lerp(r, 0.6, alt * 0.35);
        g = lerp(g, 0.56, alt * 0.35);
        b = lerp(b, 0.58, alt * 0.35);
        let snow = Math.min(1, Math.max(0, (y - 285) / 40)) * Math.max(0, ay - 0.55) * 2.2;
        if (this.snowing) snow = Math.max(snow, this.snowCover(x, z, ay));
        r = lerp(r, 0.93, Math.min(1, snow));
        g = lerp(g, 0.94, Math.min(1, snow));
        b = lerp(b, 0.97, Math.min(1, snow));
        let shade2 = 1;
        const hl = Math.hypot(SUN[0], SUN[2]);
        const stepH = 8, rise = SUN[1] / hl * stepH;
        const bd0 = this.world.map.backdrop;
        for (let k = 1; k < 110; k++) {
          const px = x + SUN[0] / hl * stepH * k, pz = z + SUN[2] / hl * stepH * k;
          const gh = t.inBounds(px, pz) ? t.heightAt(px, pz) : bd0 ? bd0(px, pz) : -1e9;
          if (gh > y + rise * k + 0.5) {
            shade2 = 0;
            break;
          }
        }
        cols[idx * 3] = r;
        cols[idx * 3 + 1] = g;
        cols[idx * 3 + 2] = b;
        verts.push(x, y, z, ax, ay, az, shade2);
      }
    const tmp = new Float32Array(cols.length);
    for (let pass = 0; pass < 2; pass++) {
      const src = pass === 0 ? cols : tmp, dst = pass === 0 ? tmp : cols;
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++)
          for (let c = 0; c < 3; c++) {
            let sum = 0, n = 0;
            for (let k = -2; k <= 2; k++) {
              const ii = pass === 0 ? i + k : i, jj = pass === 0 ? j : j + k;
              if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
              sum += src[(jj * nx + ii) * 3 + c];
              n++;
            }
            dst[(j * nx + i) * 3 + c] = sum / n;
          }
    }
    for (let idx = 0; idx < nx * nz; idx++) {
      const g = t.ground[idx];
      if (g === 12 /* Ploughed */ || g === 13 /* Flooded */ || g === 11 /* Crop */) {
        const k = g === 11 /* Crop */ ? 0.75 : this.snowing ? 0.18 : 0.5, [r, gg, b] = GROUND_COL[g];
        cols[idx * 3] = lerp(cols[idx * 3], r, k);
        cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], gg, k);
        cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], b, k);
      }
      if (g === 3 /* Track */ || g === 5 /* Village */) {
        const [r, gg, b] = GROUND_COL[g];
        cols[idx * 3] = lerp(cols[idx * 3], r, 0.6);
        cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], gg, 0.6);
        cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], b, 0.6);
      }
    }
    const GREENS2 = [[0.42, 0.56, 0.24], [0.5, 0.6, 0.28], [0.36, 0.5, 0.21], [0.55, 0.63, 0.33], [0.46, 0.58, 0.3], [0.4, 0.52, 0.27]];
    t.plots.forEach((pl, k) => {
      if (pl.type !== 20 /* Green */ && pl.type !== 4 /* Field */) return;
      if (this.snowing) return;
      const h = Math.abs(Math.sin(k * 12.9898 + pl.x * 0.013) * 43758.5453) % 1;
      const base2 = pl.type === 20 /* Green */ ? GREENS2[Math.floor(h * GREENS2.length)] : GROUND_COL[4 /* Field */].map((v) => v * (0.92 + h * 0.16));
      const c = Math.cos(pl.yaw), sn = Math.sin(pl.yaw), cu = pl.x * c - pl.z * sn, cv2 = pl.x * sn + pl.z * c;
      const R = Math.hypot(pl.w, pl.d) / 2;
      const i0 = Math.max(0, Math.floor((pl.x - R - t.minX) / res)), i1 = Math.min(nx - 1, Math.ceil((pl.x + R - t.minX) / res));
      const j0 = Math.max(0, Math.floor((pl.z - R - t.minZ) / res)), j1 = Math.min(nz - 1, Math.ceil((pl.z + R - t.minZ) / res));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const idx = j * nx + i;
        if (t.ground[idx] !== pl.type) continue;
        const x = t.minX + i * res, z = t.minZ + j * res, u = x * c - z * sn, v = x * sn + z * c;
        if (Math.abs(u - cu) > pl.w / 2 || Math.abs(v - cv2) > pl.d / 2) continue;
        const row = pl.type === 20 /* Green */ ? 1 + 0.07 * Math.sin(v * 1.6) : 1;
        const k2 = 0.75;
        cols[idx * 3] = lerp(cols[idx * 3], base2[0] * row, k2);
        cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], base2[1] * row, k2);
        cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], base2[2] * row, k2);
      }
    });
    if (t.waterLevel > -1e8) for (let idx = 0; idx < nx * nz; idx++) {
      const g = t.ground[idx];
      if (g === 8 /* Water */ || g === 9 /* Ford */ || g === 5 /* Village */ || g === 3 /* Track */ || g === 6 /* Gravel */) continue;
      const hh = t.heights[idx] - t.waterLevel;
      if (hh > 4) continue;
      const k3 = Math.max(0, Math.min(1, (4 - hh) / 3)) * 0.55;
      cols[idx * 3] = lerp(cols[idx * 3], 0.44, k3);
      cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], 0.55, k3);
      cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], 0.28, k3);
    }
    for (let idx = 0; idx < nx * nz; idx++) {
      const o = idx * 7;
      mb.vertex(verts[o], verts[o + 1], verts[o + 2], verts[o + 3], verts[o + 4], verts[o + 5], cols[idx * 3], cols[idx * 3 + 1], cols[idx * 3 + 2], verts[o + 6]);
    }
    const T = 32;
    for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
      const at2 = mb.idx.length, i1 = Math.min(ti + T, nx - 1), j1 = Math.min(tj + T, nz - 1);
      let lo = Infinity, hi = -Infinity;
      for (let j = tj; j < j1; j++) for (let i = ti; i < i1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        mb.tri(a, c, b);
        mb.tri(b, c, d);
      }
      for (let j = tj; j <= j1; j++) for (let i = ti; i <= i1; i++) {
        const y = verts[(j * nx + i) * 7 + 1];
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      this.tiles.push({ at: at2, n: mb.idx.length - at2, x: t.minX + (ti + i1) / 2 * res, y: (lo + hi) / 2, z: t.minZ + (tj + j1) / 2 * res, r: Math.hypot((i1 - ti) * res, (j1 - tj) * res, hi - lo) / 2 });
    }
    this.terrainMesh = uploadMesh(gl, mb, TERRAIN_ATTR);
    const bd = this.world.map.backdrop;
    if (bd) {
      const B = new MeshBuilder(10);
      const hl2 = Math.hypot(SUN[0], SUN[2]);
      const step = 24, far = this.world.map.far ?? 0;
      const axis = (half, near2) => {
        const p = [];
        let v = 0, st2 = step;
        while (v < Math.max(near2, far)) {
          v += st2;
          if (v > near2) st2 *= 1.09;
          p.push(v);
        }
        const q0 = p.filter((q) => q < half - 16 || q > half + 8);
        q0.push(half - 10, half + 0.4);
        q0.sort((a, b) => a - b);
        return [...q0.slice().reverse().map((q) => -q), 0, ...q0];
      };
      const XS = axis(t.width / 2, far ? t.width / 2 + 500 : t.width * 1.2), ZS = axis(t.depth / 2, far ? t.depth / 2 + 500 : t.depth * 1.3);
      const bx = XS.length - 1, bz = ZS.length - 1;
      const ex = t.width / 2 - 6, ez = t.depth / 2 - 6, cl = (v, m) => Math.max(-m, Math.min(m, v));
      const H2 = (px, pz) => {
        if (t.inBounds(px, pz)) return t.heightAt(px, pz) - 2.5;
        const qx = cl(px, ex), qz = cl(pz, ez), k = 1 - smoothstep(0, 160, Math.hypot(px - qx, pz - qz)), h0 = bd(px, pz);
        const h = k > 0 ? h0 + (t.heightAt(qx, qz) - bd(qx, qz)) * k : h0;
        return h;
      };
      const edgeCol = (px, pz, spread) => {
        const qx = cl(px, ex), qz = cl(pz, ez), c = [0, 0, 0];
        let n = 0;
        for (let u = -4; u <= 4; u++) {
          const xx = cl(Math.abs(px) > ex && Math.abs(px) - ex > Math.abs(pz) - ez ? qx : qx + u * spread, ex), zz = cl(Math.abs(px) > ex && Math.abs(px) - ex > Math.abs(pz) - ez ? qz + u * spread : qz, ez);
          const q = t.idxAt(xx, zz) * 3;
          for (let m = 0; m < 3; m++) c[m] += cols[q + m];
          n++;
        }
        return c.map((v) => v / n);
      };
      const Y = new Float32Array((bx + 1) * (bz + 1));
      for (let j = 0; j <= bz; j++) for (let i = 0; i <= bx; i++) Y[j * (bx + 1) + i] = H2(XS[i], ZS[j]);
      const cell = (A, v) => {
        let lo = 0, hi = A.length - 2;
        while (lo < hi) {
          const m = lo + hi + 1 >> 1;
          if (A[m] <= v) lo = m;
          else hi = m - 1;
        }
        return lo;
      };
      const G3 = (px, pz) => {
        const i = cell(XS, px), j = cell(ZS, pz), u = Math.min(1, Math.max(0, (px - XS[i]) / (XS[i + 1] - XS[i]))), v = Math.min(1, Math.max(0, (pz - ZS[j]) / (ZS[j + 1] - ZS[j]))), o = j * (bx + 1) + i;
        return (Y[o] * (1 - u) + Y[o + 1] * u) * (1 - v) + (Y[o + bx + 1] * (1 - u) + Y[o + bx + 2] * u) * v;
      };
      for (let j = 0; j <= bz; j++)
        for (let i = 0; i <= bx; i++) {
          const x = XS[i], z = ZS[j];
          const y = Y[j * (bx + 1) + i];
          const e = Math.max(4, Math.min(20, Math.hypot(x, z) / 150));
          const hx = (H2(x + e, z) - H2(x - e, z)) * 4 / e, hz = (H2(x, z + e) - H2(x, z - e)) * 4 / e;
          let ax = -hx, ay = 8, az = -hz;
          const l = Math.hypot(ax, ay, az);
          ax /= l;
          ay /= l;
          az /= l;
          const alt = Math.min(1, Math.max(0, (y - 140) / 200));
          let snow = Math.min(1, Math.max(0, (y - 285) / 40)) * Math.max(0, ay - 0.5) * 2;
          if (this.snowing) snow = Math.max(snow, this.snowCover(x, z, ay) + 0.15);
          const kr = 1 - smoothstep(0.8, 0.97, ay), patch = far ? smoothstep(0.02, 0.3, fbm(x / 260, z / 260, 771, 4)) * (1 - kr) * 0.45 : 0;
          const flat = far ? GROUND_COL[0 /* Dirt */] : [0.74, 0.62, 0.45], rock = [0.6, 0.51, 0.44], gn = GROUND_COL[7 /* Scrub */];
          const base2 = [0, 1, 2].map((m) => lerp(lerp(flat[m], gn[m], patch), rock[m], kr));
          let r = lerp(base2[0], 0.6, alt * 0.4), g = lerp(base2[1], 0.56, alt * 0.4), b = lerp(base2[2], 0.58, alt * 0.4);
          r = lerp(r, 0.93, Math.min(1, snow));
          g = lerp(g, 0.94, Math.min(1, snow));
          b = lerp(b, 0.97, Math.min(1, snow));
          const dOut = Math.hypot(x - cl(x, ex), z - cl(z, ez)), ke = 1 - smoothstep(20, 380, dOut);
          if (ke > 0) {
            const c = edgeCol(x, z, 6 + dOut * 0.15);
            r = lerp(r, c[0], ke);
            g = lerp(g, c[1], ke);
            b = lerp(b, c[2], ke);
          }
          let sh = 1;
          const rise2 = SUN[1] / hl2 * 24;
          for (let k = 1; k < 40; k++) {
            if (G3(x + SUN[0] / hl2 * 24 * k, z + SUN[2] / hl2 * 24 * k) > y + rise2 * k + 1) {
              sh = 0;
              break;
            }
          }
          B.vertex(x, y, z, ax, ay, az, r, g, b, sh);
        }
      for (let j = 0; j < bz; j++)
        for (let i = 0; i < bx; i++) {
          const x0 = XS[i], z0 = ZS[j];
          if (t.inBounds(x0 - step, z0 - step) && t.inBounds(x0 + 2 * step, z0 + 2 * step)) continue;
          const a = j * (bx + 1) + i, b = a + 1, c = a + bx + 1, d = c + 1;
          B.tri(a, c, b);
          B.tri(b, c, d);
        }
      this.backdropMesh = uploadMesh(gl, B, TERRAIN_ATTR);
    }
  }
  /** walls, houses, sangars and rubble heaps: refilled whenever a structure is breached or brought down */
  fillBoxes() {
    const t = this.world.terrain, P = this.boxProps;
    this.boxVer = t.version;
    for (const d of Object.values(P)) d.reset();
    const put2 = (d, x, y, z, yaw, sx, sy, sz, r = 1, g = 1, b = 1) => {
      const o = d.push(), a = d.arr;
      a[o] = x;
      a[o + 1] = y;
      a[o + 2] = z;
      a[o + 3] = yaw;
      a[o + 4] = sx;
      a[o + 5] = sy;
      a[o + 6] = sz;
      a[o + 7] = r;
      a[o + 8] = g;
      a[o + 9] = b;
    };
    for (const b of t.boxes) {
      let y = Infinity;
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.min(y, t.heightAt(b.x + ox * b.w / 2 * Math.cos(b.yaw), b.z + oz * b.d / 2));
      const v = 0.92 + (b.x * 7 + b.z * 13) % 10 / 100;
      if (b.kind === "house" || b.kind === "tower") put2(P.house, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, v, v, v);
      else if (b.kind === "tent") put2(P.tent, b.x, y - 0.05, b.z, b.yaw, b.w, b.h, b.d, 0.62 * v, 0.6 * v, 0.48 * v);
      else if (b.brick && b.kind === "wall") put2(P.wall, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, 0.93, 0.87, 0.92);
      else if (b.kind === "wall") put2(P.wall, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, v, v * 0.98, v * 0.95);
      else if (b.kind === "rubble") {
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        const n = Math.max(6, Math.min(60, Math.round(b.w * b.d / 1.2)));
        let seed = Math.abs(Math.round(b.x * 13.7 + b.z * 7.3)) + 1;
        const rnd = () => {
          seed = seed * 16807 % 2147483647;
          return seed / 2147483647;
        };
        for (let i = 0; i < n; i++) {
          const lx = (rnd() - 0.5) * b.w, lz = (rnd() - 0.5) * b.d;
          const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
          const mid = 1 - Math.max(Math.abs(lx) / (b.w / 2), Math.abs(lz) / (b.d / 2)) * 0.6;
          const sz = (1 + rnd() * 1.1) * Math.max(0.9, b.h * 1.5) * mid;
          const sh = 0.85 + rnd() * 0.15;
          put2(P.rubble, x, t.heightAt(x, z) - sz * 0.25, z, rnd() * 6.28, sz * 1.3, sz * 0.75, sz * 1.1, 1.08 * sh, 0.95 * sh, 0.78 * sh);
        }
      } else if (b.kind === "abatis") {
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        let seed = Math.abs(Math.round(b.x * 11.3 + b.z * 5.9)) + 7;
        const rnd = () => {
          seed = seed * 16807 % 2147483647;
          return seed / 2147483647;
        };
        for (let lx = -b.w / 2 + 2; lx <= b.w / 2 - 1; lx += 2.6) {
          const lz = (rnd() - 0.5) * b.d * 0.5, x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
          const yaw = b.yaw + (rnd() - 0.5) * 0.9;
          put2(P.rubble, x, t.heightAt(x, z) - 0.1, z, yaw, 6 + rnd() * 3, 0.55, 0.55, 0.42, 0.3, 0.2);
          const bx = x + (rnd() - 0.5) * 2, bz = z + (rnd() - 0.5) * 2;
          put2(P.rubble, bx, t.heightAt(bx, bz) - 0.3, bz, rnd() * 6.28, 3 + rnd() * 1.5, 1.4 + rnd() * 0.5, 2.6 + rnd(), 0.3, 0.38 + rnd() * 0.06, 0.22);
        }
      } else put2(P.sangar, b.x, y - 0.2, b.z, b.yaw, b.w, b.h + 0.2, b.d, 1, 1, 1);
    }
  }
  /** the props that show in a view (the camera's, or the sun's), into p.seen; those too small to see are left out */
  seeProp(p, m, minPx) {
    const d = p.data;
    if (d.n < 2) return d;
    if (p.r === void 0) {
      p.r = Math.hypot(p.mesh.reach[0], p.mesh.reach[2]);
      p.h = p.mesh.reach[1];
    }
    const o = p.seen ?? (p.seen = new InstanceData(d.stride, d.n)), a = d.arr, sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    o.reset();
    for (let i = 0, k = 0; i < d.n; i++, k += d.stride) {
      const h = p.h * a[k + 5], R = Math.max(p.r * Math.max(a[k + 4], a[k + 6]), h * 0.5), x = a[k], y = a[k + 1] + h * 0.5, z = a[k + 2];
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < -R || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + R * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + R * (sy + 1)) continue;
      if (minPx && R * this.view.px < minPx * w) continue;
      const q = o.push(), b = o.arr;
      for (let j = 0; j < d.stride; j++) b[q + j] = a[k + j];
    }
    this.stats.propTris += p.mesh.count / 3 * o.n;
    return o;
  }
  initLeaves() {
    const gl = this.gl;
    this.leafTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.leafTex);
    leafTexture().forEach((d, l) => gl.texImage3D(gl.TEXTURE_2D_ARRAY, l, gl.RGBA8, LEAF_SIZE >> l, LEAF_SIZE >> l, LEAF_LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /** the trees in a view, each at the level of detail its height on the camera's screen deserves */
  drawTrees(cam, sun) {
    const gl = this.gl, shadow = !!sun, m = sun ?? cam.vp, u = shadow ? this.dLf : this.uLf, wind = this.gust, wl = Math.hypot(wind.x, wind.z), px = this.view.px / 1.9;
    const [near2, mid] = this.quality === "high" ? [17, 9] : this.quality === "medium" ? [55, 24] : [160, 50];
    const sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    gl.useProgram(shadow ? this.depthLeaf : this.progLeaf);
    if (shadow) gl.uniformMatrix4fv(u.uVP, false, m);
    else this.setLit(u, cam.vp, cam);
    gl.uniform4f(u.uWind, wl > 0.01 ? wind.x / wl : 1, wl > 0.01 ? wind.z / wl : 0, clamp(0.45 + wl * 0.25, 0.45, 1.8), this.clock % 3600);
    gl.uniform4f(u.uEye, cam.ex, cam.ey, cam.ez, px);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.leafTex);
    gl.uniform1i(u.uLeaf, 8);
    gl.activeTexture(gl.TEXTURE0);
    const soft = !shadow && this.painterly && !!this.sceneMS;
    if (!shadow) {
      gl.uniform1f(u.uCover, soft ? 1 : 0);
      if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.disable(gl.CULL_FACE);
    }
    let calls = 0;
    for (const g of this.groves) {
      const d = g.data, a = d.arr;
      for (const s of g.seen) s.reset();
      for (let i = 0, k = 0; i < d.n; i++, k += 10) {
        const h = a[k + 5], R = Math.max(a[k + 4] * 0.62, h * 0.55), x = a[k], y = a[k + 1] + h * 0.5, z = a[k + 2], w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -R || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + R * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + R * (sy + 1)) continue;
        const tall = h * px / Math.max(1, Math.hypot(a[k] - cam.ex, a[k + 1] - cam.ey, a[k + 2] - cam.ez));
        if (tall < 1.5) continue;
        const s = g.seen[Math.min(g.seen.length - 1, tall > near2 * g.late * (shadow ? 5 : 1) ? 0 : tall > mid * g.late * (shadow ? 3 : 1) ? 1 : 2)], q = s.push(), b = s.arr;
        for (let j = 0; j < 10; j++) b[q + j] = a[k + j];
      }
    }
    for (let l = 0; l < 3; l++) for (const g of this.groves) {
      const s = g.seen[l];
      if (!s || !s.n) continue;
      gl.uniform1f(u.uNear, near2 * g.late);
      drawInstanced(gl, g.mesh[l], s, true);
      calls++;
      this.stats.propTris += g.mesh[l].count / 3 * s.n;
    }
    if (!shadow) {
      if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.enable(gl.CULL_FACE);
    }
    return calls;
  }
  initCrops() {
    const gl = this.gl, b = buildCrops(this.world.terrain, this.snowing);
    if (!b) return;
    this.crops = b.plots;
    this.cropBlock = uploadMesh(gl, b.block, CROP_ATTR, CROP_INST);
    const o = this.cropOne.push();
    this.cropOne.arr.fill(0, o, o + CROP_N);
    this.cropOne.arr.fill(1, o + 8, o + 11);
    this.tufts = [buildTuft(44), buildTuft(18)].map((m) => uploadMesh(gl, m, CROP_ATTR, CROP_INST));
    this.progCrop = createProgram(gl, CROP_VS, CROP_FS);
    this.uCr = uniforms(gl, this.progCrop, [...LIT_UNIFORMS, "uWind", "uEye", "uNearR", "uLeaf", "uCover"]);
    this.cropTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.cropTex);
    cropTexture().forEach((d, l) => gl.texImage3D(gl.TEXTURE_2D_ARRAY, l, gl.RGBA8, CROP_SIZE >> l, CROP_SIZE >> l, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /** standing crops: the blocks, and tufts of stalks about the camera */
  drawCrops(cam) {
    if (!this.cropBlock) return 0;
    const gl = this.gl, u = this.uCr, m = cam.vp, wind = this.gust, wl = Math.hypot(wind.x, wind.z), sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    const R = this.quality === "high" ? 110 : this.quality === "medium" ? 45 : 0;
    for (const d of this.tuftData) d.reset();
    if (R) for (const p of this.crops) {
      if (Math.hypot(p.x - cam.ex, p.z - cam.ez) > p.r + R) continue;
      const a = p.tiles;
      for (let k = 0; k < a.length; k += CROP_N) {
        const x = a[k], y = a[k + 1], z = a[k + 2], d = Math.hypot(x - cam.ex, z - cam.ez);
        if (d > R * 0.95 || Math.abs(y - cam.ey) > R) continue;
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -2.5 || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + 2.5 * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + 2.5 * (sy + 1)) continue;
        const t = this.tuftData[d < R * 0.42 ? 0 : 1], q = t.push();
        for (let j = 0; j < CROP_N; j++) t.arr[q + j] = a[k + j];
      }
    }
    gl.useProgram(this.progCrop);
    this.setLit(u, cam.vp, cam);
    gl.uniform4f(u.uWind, wl > 0.01 ? wind.x / wl : 1, wl > 0.01 ? wind.z / wl : 0, clamp(0.45 + wl * 0.25, 0.45, 1.6), this.clock % 3600);
    gl.uniform3f(u.uEye, cam.ex, cam.ey, cam.ez);
    gl.uniform1f(u.uNearR, R);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.cropTex);
    gl.uniform1i(u.uLeaf, 8);
    gl.activeTexture(gl.TEXTURE0);
    const soft = this.painterly && !!this.sceneMS;
    gl.uniform1f(u.uCover, soft ? 1 : 0);
    if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.disable(gl.CULL_FACE);
    let calls = 0;
    this.tufts.forEach((t, i) => {
      const d = this.tuftData[i];
      if (d.n) {
        drawInstanced(gl, t, d);
        calls++;
        this.stats.propTris += t.count / 3 * d.n;
      }
    });
    drawInstanced(gl, this.cropBlock, this.cropOne, false);
    this.stats.propTris += this.cropBlock.count / 3;
    if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.enable(gl.CULL_FACE);
    return calls + 1;
  }
  drawGround(m) {
    const gl = this.gl, sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]), size = this.terrainMesh.indexType === gl.UNSIGNED_INT ? 4 : 2;
    let calls = 0, at2 = -1, n = 0;
    const flush = () => {
      if (n) {
        gl.drawElements(gl.TRIANGLES, n, this.terrainMesh.indexType, at2 * size);
        calls++;
      }
      n = 0;
    };
    for (const t of this.tiles) {
      const w = m[3] * t.x + m[7] * t.y + m[11] * t.z + m[15];
      if (w < -t.r || Math.abs(m[0] * t.x + m[4] * t.y + m[8] * t.z + m[12]) > w + t.r * (sx + 1) || Math.abs(m[1] * t.x + m[5] * t.y + m[9] * t.z + m[13]) > w + t.r * (sy + 1)) continue;
      if (n && at2 + n === t.at) n += t.n;
      else {
        flush();
        at2 = t.at;
        n = t.n;
      }
    }
    flush();
    return calls;
  }
  initShadowMap() {
    const gl = this.gl;
    const tex = gl.createTexture();
    const T = gl.TEXTURE_2D_ARRAY;
    gl.bindTexture(T, tex);
    gl.texStorage3D(T, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 2);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, 0, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (ok) {
      this.shadowFB = fb;
      this.shadowTex = tex;
    } else console.warn("Shadow map unavailable; rendering without real-time shadows.");
  }
  /** (re)create the multisampled scene buffer and its resolve texture */
  ensureSceneFB(w, h) {
    if (this.fbW === w && this.fbH === h && this.sceneFB) return;
    const gl = this.gl;
    for (const f of [this.sceneFB, this.sceneMS]) if (f) gl.deleteFramebuffer(f);
    for (const r of [this.msColor, this.msDepth, this.resolveDepth]) if (r) gl.deleteRenderbuffer(r);
    if (this.sceneTex) gl.deleteTexture(this.sceneTex);
    this.fbW = w;
    this.fbH = h;
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.sceneTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.sceneFB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sceneTex, 0);
    this.resolveDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.resolveDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.resolveDepth);
    let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.sceneMS = null;
    if (ok && this.samples > 1) {
      const ms = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      this.msColor = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msColor);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msColor);
      this.msDepth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msDepth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msDepth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.sceneMS = ms;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      console.warn("Post-processing unavailable; drawing directly.");
      this.painterly = false;
    }
  }
  initGroundTextures() {
    const gl = this.gl, t = this.world.terrain;
    const ROCK = { [1 /* Scree */]: 1, [2 /* Cliff */]: 1, [6 /* Gravel */]: 0.9, [9 /* Ford */]: 0.75, [17 /* Nullah */]: 0.8, [19 /* Karez */]: 0.5, [7 /* Scrub */]: 0.35, [0 /* Dirt */]: 0.12, [16 /* Forest */]: 0.2 };
    const m = new Uint8Array(t.nx * t.nz);
    for (let i = 0; i < m.length; i++) m[i] = Math.round((ROCK[t.ground[i]] ?? 0) * 255);
    const mask = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, mask);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, t.nx, t.nz, 0, gl.RED, gl.UNSIGNED_BYTE, m);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const load2 = (url, done) => this.loadDetail(url, done);
    let dust = null, gravel = null;
    const ready = () => {
      if (dust && gravel) this.groundTex = { dust: dust[0], gravel: gravel[0], mask, dustMean: dust[1], gravelMean: gravel[1] };
    };
    load2(ground_dust_default, (tx, mn) => {
      dust = [tx, mn];
      ready();
    });
    load2(ground_gravel_default, (tx, mn) => {
      gravel = [tx, mn];
      ready();
    });
    load2(wall_plaster_default, (tx, mn) => {
      this.detTex.plaster = { tex: tx, mean: mn, scale: 3.2, gain: 1.6 };
    });
    load2(rock_face_default, (tx, mn) => {
      this.detTex.rock = { tex: tx, mean: mn, scale: 2.2, gain: 1.3 };
    });
  }
  /** a repeating photographic texture with mipmaps, and its mean colour (so shaders can use it as grain round 1.0) */
  loadDetail(url, done) {
    const gl = this.gl;
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        const cv2 = document.createElement("canvas");
        cv2.width = cv2.height = 32;
        const g = cv2.getContext("2d");
        g.drawImage(img, 0, 0, 32, 32);
        const px = g.getImageData(0, 0, 32, 32).data, mean = [0, 0, 0];
        for (let i = 0; i < px.length; i += 4) {
          mean[0] += px[i];
          mean[1] += px[i + 1];
          mean[2] += px[i + 2];
        }
        done(tex, mean.map((v) => v / (px.length / 4) / 255));
      };
      img.src = url;
    }
  }
  aimMap(out, tx, tz, yaw, half) {
    const cx = tx - Math.sin(yaw) * half * 0.35, cz = tz - Math.cos(yaw) * half * 0.35;
    const cy = this.world.terrain.heightAt(tx, tz);
    const view = mat4();
    lookAt(view, cx + SUN[0] * 1500, cy + SUN[1] * 1500, cz + SUN[2] * 1500, cx, cy, cz);
    const texel = half * 2 / SHADOW_SIZE;
    view[12] = Math.round(view[12] / texel) * texel;
    view[13] = Math.round(view[13] / texel) * texel;
    const proj = mat4();
    ortho(proj, -half, half, -half, half, 900, 2400);
    multiply(out, proj, view);
  }
  setLit(u, vp, cam) {
    const gl = this.gl;
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform3f(u.uSun, SUN[0], SUN[1], SUN[2]);
    gl.uniform3f(u.uCam, cam.ex, cam.ey, cam.ez);
    gl.uniform3fv(u.uSunCol, LOOK.sunCol);
    gl.uniform3fv(u.uSkyCol, LOOK.skyCol);
    gl.uniform3fv(u.uGndCol, LOOK.gndCol);
    gl.uniform3fv(u.uFogSun, LOOK.fogSun);
    gl.uniform3fv(u.uFogAway, LOOK.fogAway);
    gl.uniform1f(u.uFogDen, LOOK.fogDen);
    gl.uniform1f(u.uHazeY, LOOK.hazeY);
    gl.uniformMatrix4fv(u.uLightVP, false, this.lightVP);
    gl.uniformMatrix4fv(u.uLightNear, false, this.nearVP);
    gl.uniform1i(u.uShadow, 1);
    gl.uniform1f(u.uTexel, 1 / SHADOW_SIZE);
    gl.uniform1f(u.uShadowOn, this.shadowFB && this.quality === "high" ? this.nearOn ? 2 : 1 : 0);
    if (u.uLamp) {
      gl.uniform4fv(u.uLamp, this.lampU);
      gl.uniform1fv(u.uLampPow, this.lampPow);
    }
  }
  /** `near`: your own arms and weapon; otherwise all the other men, each in as much detail as he needs */
  drawLimbs(near2) {
    const B = this.bodies;
    for (const [M, D3] of near2 ? [[this.limbsFine, B.hand]] : [[this.limbs, B.data], [this.limbsFine, B.fine]]) M.forEach((m, k) => {
      if (D3[k].n) {
        drawInstanced(this.gl, m, D3[k], true);
        this.stats.limbTris += m.count / 3 * D3[k].n;
      }
    });
  }
  shadowPass(cam) {
    const gl = this.gl;
    if (!this.shadowFB) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    for (let near2 = 0; near2 < (this.nearOn ? 2 : 1); near2++) {
      const vp = near2 ? this.nearVP : this.lightVP;
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.shadowTex, 0, near2);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depthTerrain);
      gl.uniformMatrix4fv(this.dT.uVP, false, vp);
      gl.uniform1f(this.dT.uLower, 0);
      gl.bindVertexArray(this.terrainMesh.vao);
      this.drawGround(vp);
      gl.useProgram(this.depthProp);
      gl.uniformMatrix4fv(this.dP.uVP, false, vp);
      for (const p of this.props) if (p.data.n) {
        const s = this.seeProp(p, vp, 0);
        if (s.n) drawInstanced(gl, p.mesh, s, true);
      }
      this.drawTrees(cam, vp);
      gl.useProgram(this.depthLimb);
      gl.uniformMatrix4fv(this.dB.uVP, false, vp);
      this.drawLimbs(false);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** `aim`: the ground looked at through a glass, where the wide shadow map is laid; `v`: how the picture is finished */
  render(cam, w, v, aim2, dt) {
    const gl = this.gl, t = this.world.terrain;
    this.clock += dt;
    if (t.version !== this.boxVer) this.fillBoxes();
    if (w.map !== this.furnished) this.furnish(w.map);
    this.stats.propTris = this.stats.limbTris = 0;
    const dpr = (this.quality === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)) * this.sharp, cw = Math.max(1, Math.floor(this.canvas.clientWidth * dpr)), ch = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    const e = w.me.eye();
    this.gust = w.windAt({ x: e.x, y: e.y + 2, z: e.z });
    this.view.px = cam.proj[5] * ch / 2 * 1.9;
    LOOK = LOOKS[v.nv ? w.setup.light === "day" ? "day" : "nv" : w.setup.light];
    const day = w.setup.light === "day";
    this.lampPow.fill(0);
    w.map.lamps.slice(0, LAMPS).forEach((l, i) => {
      const f = l.fire ? 0.82 + 0.12 * Math.sin(this.clock * 11) + 0.08 * Math.sin(this.clock * 17.3 + 1) : 1;
      this.lampU.set([l.x, t.heightAt(l.x, l.z) + l.up + (l.fire ? 0.5 : 0), l.z, l.reach], i * 4);
      this.lampPow[i] = l.power * f * (day ? 0.15 : v.nv ? 0.34 : 1);
    });
    {
      const i = w.map.lamps.length, tr = w.trucks.find((q) => q.lights);
      if (tr && !day && i < LAMPS - 1) {
        const p = tr.out(0, 1.6, 9);
        this.lampU.set([p.x, p.y, p.z, 22], i * 4);
        this.lampPow[i] = v.nv ? 0.9 : 2.2;
      }
    }
    const flash = this.puffs.flash;
    if (flash && !day) {
      const i = LAMPS - 1;
      this.lampU.set([flash.x, flash.y, flash.z, 14], i * 4);
      this.lampPow[i] = flash.k * (v.nv ? 0.8 : 1.6);
    }
    this.nearOn = !aim2;
    const yaw = cam.yaw + Math.PI;
    if (aim2) this.aimMap(this.lightVP, aim2.x, aim2.z, yaw, 90);
    else {
      this.aimMap(this.lightVP, cam.ex, cam.ez, yaw, 170);
      this.aimMap(this.nearVP, cam.ex, cam.ez, yaw, 26);
    }
    if (this.quality === "high") this.shadowPass(cam);
    this.ensureSceneFB(cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneMS ?? this.sceneFB);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(LOOK.fogAway[0], LOOK.fogAway[1], LOOK.fogAway[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.shadowTex);
    gl.activeTexture(gl.TEXTURE0);
    invert(this.invVP, cam.vp);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(this.progSky);
    this.setLit(this.uS, cam.vp, cam);
    gl.uniformMatrix4fv(this.uS.uInvVP, false, this.invVP);
    gl.uniform3fv(this.uS.uZen, LOOK.zen);
    gl.uniform1f(this.uS.uOvercast, 0);
    gl.uniform1f(this.uS.uCloud, LOOK.cloud);
    gl.uniform1f(this.uS.uStars, w.setup.light === "night" ? v.nv ? 1.6 : 1 : 0);
    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.disable(gl.BLEND);
    gl.useProgram(this.progTerrain);
    this.setLit(this.uT, cam.vp, cam);
    gl.uniform4f(this.uT.uBounds, t.minX, t.minZ, -t.minX, -t.minZ);
    gl.uniform1f(this.uT.uLower, 0);
    gl.uniform3f(this.uT.uSeenK, 0, 0, 0);
    gl.uniform1i(this.uT.uSeen, 9);
    const gt = this.groundTex;
    gl.uniform1f(this.uT.uTex, gt ? 1 : 0);
    gl.uniform1i(this.uT.uDust, 3);
    gl.uniform1i(this.uT.uGravel, 4);
    gl.uniform1i(this.uT.uMask, 5);
    gl.uniform1i(this.uT.uRock, 7);
    gl.uniform1f(this.uT.uRockOn, 0);
    if (gt) {
      for (const [n2, x] of [[3, gt.dust], [4, gt.gravel], [5, gt.mask]]) {
        gl.activeTexture(gl.TEXTURE0 + n2);
        gl.bindTexture(gl.TEXTURE_2D, x);
      }
      gl.uniform3fv(this.uT.uDustMean, gt.dustMean);
      gl.uniform3fv(this.uT.uGravelMean, gt.gravelMean);
      const rk = this.detTex.rock;
      if (rk) {
        gl.uniform1f(this.uT.uRockOn, 1);
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, rk.tex);
        gl.uniform3fv(this.uT.uRockMean, rk.mean);
      }
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.bindVertexArray(this.terrainMesh.vao);
    this.drawGround(cam.vp);
    if (this.backdropMesh) {
      gl.uniform1f(this.uT.uLower, 1.2);
      gl.bindVertexArray(this.backdropMesh.vao);
      gl.drawElements(gl.TRIANGLES, this.backdropMesh.count, this.backdropMesh.indexType, 0);
    }
    gl.useProgram(this.progProp);
    this.setLit(this.uP, cam.vp, cam);
    gl.uniform1f(this.uP.uAlpha, 1);
    gl.uniform1i(this.uP.uDet, 6);
    const det = (k) => {
      const d = k && this.detTex[k];
      gl.uniform1f(this.uP.uDetOn, d ? 1 : 0);
      if (d) {
        gl.activeTexture(gl.TEXTURE6);
        gl.bindTexture(gl.TEXTURE_2D, d.tex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform3fv(this.uP.uDetMean, d.mean);
        gl.uniform1f(this.uP.uDetScale, d.scale);
        gl.uniform1f(this.uP.uDetGain, d.gain);
      }
    };
    for (const p of this.props) if (p.data.n) {
      const s = this.seeProp(p, cam.vp, 1.2);
      if (s.n) {
        det(p.det);
        drawInstanced(gl, p.mesh, s, true);
      }
    }
    if (this.quality !== "low") {
      this.strew(cam.ex, cam.ez, cam.vp);
      det("rock");
      if (this.pebbleData.n) drawInstanced(gl, this.pebble, this.pebbleData, true);
    }
    this.drawTrees(cam);
    this.drawCrops(cam);
    gl.disable(gl.CULL_FACE);
    if (this.quality !== "low" && this.grassData.n) {
      const g = this.gust, L = Math.hypot(g.x, g.z) || 1;
      gl.useProgram(this.progGrass);
      this.setLit(this.uG, cam.vp, cam);
      gl.uniform4f(this.uG.uWind, g.x / L, g.z / L, clamp(L / 6, 0.1, 1.6), this.clock % 3600);
      gl.uniform1f(this.uG.uReach, this.grassReach);
      this.stats.grass = this.grassData.n;
      if (this.grassFresh) drawInstanced(gl, this.grass, this.grassData, true);
      else {
        gl.bindVertexArray(this.grass.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, this.grass.count, this.grass.indexType, 0, this.grassData.n);
      }
    }
    gl.useProgram(this.progLimb);
    this.setLit(this.uB, cam.vp, cam);
    this.drawLimbs(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.progPoint);
    this.setLit(this.uPt, cam.vp, cam);
    gl.uniform1f(this.uPt.uScale, ch * cam.proj[5] / 2);
    gl.bindVertexArray(this.pointVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
    gl.depthMask(false);
    const n = this.puffs.gather(cam, w);
    if (n) {
      gl.bufferData(gl.ARRAY_BUFFER, this.puffs.out.subarray(0, n * 8), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (this.bodies.hand.some((d) => d.n)) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.progLimb);
      this.setLit(this.uB, cam.handVP, cam);
      gl.uniform1f(this.uB.uShadowOn, 0);
      this.drawLimbs(true);
    }
    gl.enable(gl.CULL_FACE);
    if (this.sceneMS) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.sceneMS);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sceneFB);
      gl.blitFramebuffer(0, 0, cw, ch, 0, 0, cw, ch, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.progPost);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    gl.uniform1i(this.uPo.uTex, 0);
    gl.uniform2f(this.uPo.uRes, cw, ch);
    gl.uniform1f(this.uPo.uNV, v.nv ? 1 : 0);
    gl.uniform1f(this.uPo.uTime, this.clock % 100);
    gl.uniform1f(this.uPo.uHurt, v.hurt);
    gl.uniform1f(this.uPo.uScoped, v.scoped ? 1 : 0);
    gl.uniform1f(this.uPo.uDead, v.dead);
    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }
};

// src/render/eye.ts
var FOV = 1.02;
var Eye = class {
  constructor() {
    this.ex = 0;
    this.ey = 0;
    this.ez = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.fov = FOV;
    this.view = mat4();
    this.proj = mat4();
    this.vp = mat4();
    this.handVP = mat4();
    this.hp = mat4();
  }
  set(x, y, z, yaw, pitch2, mag2, aspect) {
    this.ex = x;
    this.ey = y;
    this.ez = z;
    this.yaw = yaw;
    this.pitch = pitch2;
    this.fov = 2 * Math.atan(Math.tan(FOV / 2) / mag2);
    const c = Math.cos(pitch2);
    lookAt(this.view, x, y, z, x + Math.sin(yaw) * c, y + Math.sin(pitch2), z + Math.cos(yaw) * c);
    perspective(this.proj, this.fov, aspect, mag2 > 3 ? 1 : 0.12, 5e3);
    multiply(this.vp, this.proj, this.view);
    perspective(this.hp, 0.95, aspect, 0.02, 8);
    multiply(this.handVP, this.hp, this.view);
  }
};

// src/ui/bearing.ts
var bearing = (yaw) => ((180 - yaw * 180 / Math.PI) % 360 + 360) % 360;
var three = (d) => String(Math.round(d) % 360).padStart(3, "0");

// src/ui/hud.ts
var $ = (id) => document.getElementById(id);
var Hud = class {
  constructor(cv2) {
    this.cv = cv2;
    this.card = 0;
    this.cardV = 0;
    this.said = -1;
    this.compassUp = 0;
    this.compass = false;
    this.taskT = 14;
    this.windText = "";
    this.windT = 0;
    this.shown = /* @__PURE__ */ new Map();
    this.g = cv2.getContext("2d");
  }
  reset() {
    this.said = -1;
    this.taskT = 14;
    this.compass = false;
    this.windT = 0;
    $("says").innerHTML = "";
    this.card = 0;
  }
  tasks() {
    this.taskT = this.taskT > 0 ? 0 : 12;
  }
  readWind(w) {
    const v = w.windAt(w.me.eye()), s = Math.hypot(v.x, v.z);
    this.windText = w.me.speed > 0.3 ? "Stand still to read the wind." : `Wind here ${s.toFixed(1)} m/s, from ${three(bearing(Math.atan2(-v.x, -v.z)))}\xB0`;
    this.windT = 6;
  }
  set(id, html) {
    if (this.shown.get(id) !== html) {
      this.shown.set(id, html);
      $(id).innerHTML = html;
    }
  }
  draw(w, eye2, o, dt) {
    const c = this.cv, r = Math.min(2, devicePixelRatio || 1), W2 = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r);
    if (c.width !== W2 || c.height !== H) {
      c.width = W2;
      c.height = H;
    }
    const g = this.g, me = w.me;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W2, H);
    if (o.scoped) this.sights(g, W2, H, r, w, eye2, o);
    if (!(o.scoped && document.documentElement.classList.contains("touch"))) this.drawCompass(g, W2, H, r, w, dt);
    const hp = !me.alive ? "Dead" : me.bleed ? `<b class="bad">${document.documentElement.classList.contains("touch") ? "Bleeding" : "Bleeding: press H"}</b>` : me.hp < 45 ? '<b class="bad">Badly hurt</b>' : me.hp < 80 ? "Hurt" : "Unhurt";
    this.set("me", `<h2>${me.name} <span>${me.title}</span></h2><p>${me.reloadT ? "Reloading" : me.bandageT ? "Bandaging" : w.cuffing ? "Tying his hands" : `${me.mag} loaded, ${me.spare} magazine${me.spare === 1 ? "" : "s"}`}</p><p>${STANCES[me.stance]} \xB7 ${hp}</p>${!document.documentElement.classList.contains("touch") && w.cuffable() ? "<p>E to tie his hands</p>" : ""}`);
    const kin = w.ordered, all = kin.length === w.others.filter((m) => m.alive).length, line1 = (m) => {
      const d = Math.hypot(m.x - me.x, m.z - me.z), far = d < 8 ? "" : `, ${Math.round(d / 5) * 5} m off`, lead = m.order.lead;
      return !m.alive ? '<b class="bad">dead</b>' : `${m.order.kind === "follow" ? lead && lead !== me ? `with ${lead.name}` : "with you" : m.order.kind === "move" ? "moving" : "holding"}${far}${m.free ? ", free to fire" : ""}${m.bleed || m.hp < 60 ? ', <b class="bad">hurt</b>' : ""}`;
    };
    this.set("other", `<h2><span>${!kin.length ? "You are alone" : `Orders to ${all ? kin.length > 1 ? "everyone" : kin[0].name : kin[0].name}`}</span></h2>${w.squad.map((m, i) => m === me ? "" : `<p data-man="${i}" class="${kin.includes(m) ? "" : "dim"}"><b>${m.name}</b> ${m.title}: ${line1(m)}</p>`).join("")}${kin.length && !document.documentElement.classList.contains("touch") ? '<p class="keys-l">1 follow me, 2 hold, 3 go where I look, 4 free to fire, Q choose who</p>' : ""}`);
    this.taskT -= dt;
    $("tasks").classList.toggle("off", this.taskT <= 0);
    this.set("tasks", `<h2>Orders</h2>${w.tasks.map((t) => `<p class="${t.done ? "done" : ""}">${t.text}</p>`).join("")}`);
    this.windT -= dt;
    const call = w.call && w.time - w.call.t < 60 ? w.call : null;
    let line = this.windT > 0 ? this.windText : "";
    if (call && me.role === "sniper" && !(o.scoped && document.documentElement.classList.contains("touch"))) line += `${line ? "<br>" : ""}Last call: ${Math.round(call.range)} m, up ${call.up.toFixed(1)}, ${Math.abs(call.wind) < 0.05 ? "no wind" : `${Math.abs(call.wind).toFixed(1)} ${call.wind < 0 ? "left" : "right"}`}`;
    this.set("note", line);
    if (w.says.length && w.says[w.says.length - 1].t !== this.said) {
      const from = this.said;
      for (const s of w.says) if (s.t > from) {
        const p = document.createElement("p");
        if (s.who) {
          const b = document.createElement("b");
          b.textContent = s.who + ": ";
          p.append(b);
        }
        p.append(s.text);
        p.className = s.kind;
        $("says").append(p);
        setTimeout(() => p.classList.add("off"), 5200);
        setTimeout(() => p.remove(), 6e3);
      }
      this.said = w.says[w.says.length - 1].t;
      while ($("says").children.length > 4) $("says").firstElementChild.remove();
    }
  }
  sights(g, W2, H, r, w, eye2, o) {
    const me = w.me, cx = W2 / 2, cy = H / 2, R = Math.min(W2, H) * 0.475, mil = H / 2 / Math.tan(eye2.fov / 2) * 1e-3, small = me.role !== "sniper" && !o.glass, Q = small ? R * 0.92 : R;
    g.fillStyle = "#020303";
    g.beginPath();
    g.rect(0, 0, W2, H);
    g.arc(cx, cy, Q, 0, Math.PI * 2, true);
    g.fill("evenodd");
    const sh = g.createRadialGradient(cx, cy, Q * 0.86, cx, cy, Q * 1.004);
    sh.addColorStop(0, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(0,0,0,.95)");
    g.fillStyle = sh;
    g.beginPath();
    g.arc(cx, cy, Q * 1.004, 0, 7);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(cx, cy, Q, 0, 7);
    g.clip();
    const dark = o.nv ? "rgba(0,16,8,.92)" : w.setup.light === "night" ? "rgba(0,0,0,.95)" : "rgba(12,12,12,.9)", lit = o.nv ? "#eafff0" : "#ff3b28";
    g.strokeStyle = dark;
    g.fillStyle = dark;
    if (small) {
      g.lineWidth = 1.5 * r;
      for (const [a, b] of [[-R, -5 * mil], [5 * mil, R]]) {
        g.beginPath();
        g.moveTo(cx + a, cy);
        g.lineTo(cx + b, cy);
        g.stroke();
      }
      for (const [u, n] of [[1.4, 3], [2.5, 4], [3.9, 5]]) {
        const y = cy + u * mil;
        g.beginPath();
        g.moveTo(cx - 1.4 * mil, y);
        g.lineTo(cx + 1.4 * mil, y);
        g.stroke();
        if (mil > 2.4) {
          g.font = `600 ${11 * r}px "Saira Semi Condensed", sans-serif`;
          g.fillText(String(n), cx + 1.8 * mil, y + 4 * r);
        }
      }
      g.fillStyle = lit;
      g.beginPath();
      g.arc(cx, cy, 2.6 * r, 0, 7);
      g.fill();
    } else {
      g.lineWidth = Math.max(1, 0.9 * r);
      g.beginPath();
      g.moveTo(cx - R, cy);
      g.lineTo(cx - 0.25 * mil, cy);
      g.moveTo(cx + 0.25 * mil, cy);
      g.lineTo(cx + R, cy);
      g.moveTo(cx, cy - R);
      g.lineTo(cx, cy - 0.25 * mil);
      g.moveTo(cx, cy + 0.25 * mil);
      g.lineTo(cx, cy + R);
      g.stroke();
      g.lineWidth = 4 * r;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + s * 10.5 * mil, cy);
        g.lineTo(cx + s * R * 1.1, cy);
        g.stroke();
      }
      g.lineWidth = Math.max(1, r);
      g.font = `600 ${clamp(mil * 0.75, 9 * r, 14 * r)}px "Saira Semi Condensed", sans-serif`;
      g.textBaseline = "middle";
      const half = mil > 7 * r;
      g.beginPath();
      for (let i = half ? 1 : 2; i <= 24; i++) {
        const v = i / 2, big = i % 2 === 0, k = (big ? 0.28 : 0.15) * mil;
        for (const s of [-1, 1]) {
          if (v <= 10) {
            g.moveTo(cx + s * v * mil, cy - k);
            g.lineTo(cx + s * v * mil, cy + k);
          }
          if (s > 0 || v <= 5) {
            g.moveTo(cx - k, cy + s * v * mil);
            g.lineTo(cx + k, cy + s * v * mil);
          }
        }
        if (big && v % 2 === 0 && mil > 8 * r) {
          g.fillText(String(v), cx + 0.45 * mil, cy + v * mil);
          if (v <= 10) {
            g.textAlign = "center";
            g.fillText(String(v), cx - v * mil, cy + 0.75 * mil);
            g.fillText(String(v), cx + v * mil, cy + 0.75 * mil);
            g.textAlign = "left";
          }
        }
      }
      g.stroke();
      g.fillStyle = lit;
      g.beginPath();
      g.arc(cx, cy, Math.max(1.3 * r, mil * 0.05), 0, 7);
      g.fill();
    }
    g.restore();
    g.textBaseline = "alphabetic";
    g.fillStyle = "#e8e6da";
    g.font = `600 ${17 * r}px "Saira Semi Condensed", sans-serif`;
    const L = [];
    if (document.documentElement.classList.contains("touch")) return;
    if (me.role === "sniper") {
      const e = me.dialUp * 1e3, q = me.dialRight * 1e3;
      L.push(`Elevation ${e.toFixed(1)} up`, `Windage ${Math.abs(q) < 0.05 ? "0.0" : `${Math.abs(q).toFixed(1)} ${q < 0 ? "left" : "right"}`}`, `${o.mag.toFixed(0)}\xD7`, me.breath < 5.9 ? `Breath ${"\u25AE".repeat(Math.ceil(me.breath))}${"\u25AF".repeat(6 - Math.ceil(me.breath))}` : "Hold Shift to steady");
    } else if (o.glass) {
      const c = w.call && w.time - w.call.t < 60 ? w.call : null;
      L.push(c ? `${Math.round(c.range)} m` : "F to range", `Wind call ${Math.abs(w.windCall).toFixed(1)} m/s ${w.windCall === 0 ? "" : w.windCall > 0 ? "from left" : "from right"}`, c ? `Up ${c.up.toFixed(1)}, hold ${Math.abs(c.wind).toFixed(1)} ${c.wind < 0 ? "left" : "right"}` : "", w.request ? "Sniper on it" : c ? "Click to send it" : "", `${o.mag.toFixed(0)}\xD7`);
    }
    const x = Math.min(cx + Q + 18 * r, W2 - 190 * r);
    L.filter(Boolean).forEach((s, i) => {
      g.lineWidth = 4 * r;
      g.strokeStyle = "rgba(0,0,0,.8)";
      g.strokeText(s, x, cy - 40 * r + i * 26 * r);
      g.fillText(s, x, cy - 40 * r + i * 26 * r);
    });
  }
  drawCompass(g, W2, H, r, w, dt) {
    const want = bearing(w.me.yaw) * Math.PI / 180, shake = w.me.speed * 0.05 * Math.sin(w.time * 8);
    this.cardV += (angleDiff(this.card, want + shake) * 22 - this.cardV * 4.2) * dt;
    this.card += this.cardV * dt;
    this.compassUp += ((this.compass ? 1 : 0) - this.compassUp) * Math.min(1, dt * 9);
    if (this.compassUp < 0.02) return;
    const R = Math.min(118 * r, Math.max(H * 0.17, 74 * r), W2 * 0.2), cx = W2 / 2, lift = H > W2 && document.documentElement.classList.contains("touch") ? 165 * r : 0, cy = H - lift - R * (lift ? 1.65 : 1.18) + (1 - this.compassUp) * (R * 2.8 + lift), night = w.setup.light === "night", glow = night ? "#b9f2b0" : "#f3efe0";
    g.save();
    g.translate(cx, cy);
    g.fillStyle = "#39412c";
    g.strokeStyle = "#1b2014";
    g.lineWidth = 3 * r;
    g.beginPath();
    g.roundRect(-R * 1.18, -R * 1.3, R * 2.36, R * 2.9, R * 0.2);
    g.fill();
    g.stroke();
    g.fillStyle = "#23291b";
    g.beginPath();
    g.arc(0, 0, R * 1.08, 0, 7);
    g.fill();
    g.fillStyle = "#10130d";
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
    g.save();
    g.rotate(-this.card);
    g.strokeStyle = glow;
    g.fillStyle = glow;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let a = 0; a < 360; a += 5) {
      g.save();
      g.rotate(a * Math.PI / 180);
      const big = a % 30 === 0;
      g.lineWidth = (big ? 2 : 1) * r;
      g.beginPath();
      g.moveTo(0, -R * 0.97);
      g.lineTo(0, -R * (big ? 0.84 : 0.9));
      g.stroke();
      if (a % 90 === 0) {
        g.font = `700 ${R * 0.25}px "Saira Semi Condensed", sans-serif`;
        g.fillText("NESW"[a / 90], 0, -R * 0.67);
      } else if (big) {
        g.font = `600 ${R * 0.14}px "Saira Semi Condensed", sans-serif`;
        g.fillText(String(a), 0, -R * 0.72);
      }
      g.restore();
    }
    g.fillStyle = "#d2402c";
    g.beginPath();
    g.moveTo(0, -R * 0.52);
    g.lineTo(R * 0.09, -R * 0.12);
    g.lineTo(-R * 0.09, -R * 0.12);
    g.fill();
    g.restore();
    g.fillStyle = glow;
    g.beginPath();
    g.moveTo(0, -R * 0.98);
    g.lineTo(R * 0.07, -R * 1.16);
    g.lineTo(-R * 0.07, -R * 1.16);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = r;
    g.beginPath();
    g.moveTo(0, -R * 0.97);
    g.lineTo(0, -R * 0.78);
    g.stroke();
    g.fillStyle = "#0c0f0a";
    g.beginPath();
    g.roundRect(-R * 0.34, -R * 0.02, R * 0.68, R * 0.36, R * 0.06);
    g.fill();
    g.fillStyle = glow;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${R * 0.27}px "Saira Semi Condensed", sans-serif`;
    g.fillText(three((this.card * 180 / Math.PI % 360 + 360) % 360) + "\xB0", 0, R * 0.17);
    g.restore();
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
  }
};

// src/ui/map.ts
var PX = 2;
var PaperMap = class {
  constructor(cv2, m, drop) {
    this.cv = cv2;
    this.m = m;
    this.drop = drop;
    this.lines = [];
    this.marks = [];
    this.drag = null;
    this.zoom = 1;
    this.cx = 0;
    this.cz = 0;
    this.open = false;
    this.pan = null;
    this.g = cv2.getContext("2d");
    this.sheet = this.draw();
    cv2.addEventListener("contextmenu", (e) => e.preventDefault());
    cv2.addEventListener("mousedown", (e) => {
      const p = this.at(e);
      if (e.button === 0) this.drag = { x0: p.x, z0: p.z, x1: p.x, z1: p.z };
      else if (e.button === 2) this.mark(p, 14 / this.zoom);
      else this.pan = { x: e.clientX, y: e.clientY, cx: this.cx, cz: this.cz };
      this.paint();
    });
    cv2.addEventListener("mousemove", (e) => {
      if (this.pan) {
        const s = this.scale();
        this.cx = this.pan.cx - (e.clientX - this.pan.x) / s;
        this.cz = this.pan.cz - (e.clientY - this.pan.y) / s;
        this.hold();
      }
      if (this.drag) {
        const p = this.at(e);
        this.drag.x1 = p.x;
        this.drag.z1 = p.z;
      }
      if (this.drag || this.pan) this.paint();
    });
    const F = /* @__PURE__ */ new Map();
    let was = null, many = false;
    const both = () => {
      const [a, b] = [...F.values()], r = cv2.getBoundingClientRect();
      return { g: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2 };
    };
    cv2.addEventListener("touchstart", (e) => {
      e.preventDefault();
      for (const q of e.changedTouches) F.set(q.identifier, { x: q.clientX, y: q.clientY });
      if (F.size === 1) {
        const p = this.at(e.changedTouches[0]);
        this.drag = { x0: p.x, z0: p.z, x1: p.x, z1: p.z };
        many = false;
      } else {
        this.drag = null;
        many = true;
        was = F.size === 2 ? both() : null;
      }
      this.paint();
    }, { passive: false });
    cv2.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const q of e.changedTouches) if (F.has(q.identifier)) F.set(q.identifier, { x: q.clientX, y: q.clientY });
      if (this.drag) {
        const p = this.at(e.changedTouches[0]);
        this.drag.x1 = p.x;
        this.drag.z1 = p.z;
      } else if (F.size === 2 && was) {
        const n = both(), s0 = this.scale(), mx = was.x / s0 + this.cx, mz = was.y / s0 + this.cz;
        this.zoom = clamp(this.zoom * n.g / Math.max(1, was.g), 1, 6);
        const s1 = this.scale();
        this.cx = mx - n.x / s1;
        this.cz = mz - n.y / s1;
        this.hold();
        was = n;
      }
      this.paint();
    }, { passive: false });
    const lift = (e) => {
      e.preventDefault();
      for (const q of e.changedTouches) F.delete(q.identifier);
      was = null;
      const d = this.drag;
      if (d && !many && !F.size) {
        const px = Math.hypot(d.x1 - d.x0, d.z1 - d.z0) * this.scale();
        if (px < 10) {
          this.drag = null;
          this.mark({ x: d.x0, z: d.z0 }, 22 / this.scale());
        } else {
          this.lines.push(d);
          if (this.lines.length > 6) this.lines.shift();
        }
      }
      this.drag = null;
      this.paint();
    };
    cv2.addEventListener("touchend", lift, { passive: false });
    cv2.addEventListener("touchcancel", lift, { passive: false });
    window.addEventListener("mouseup", () => {
      if (this.drag && Math.hypot(this.drag.x1 - this.drag.x0, this.drag.z1 - this.drag.z0) > 8) {
        this.lines.push(this.drag);
        if (this.lines.length > 6) this.lines.shift();
      }
      this.drag = null;
      this.pan = null;
      if (this.open) this.paint();
    });
    cv2.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = this.at(e);
      this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.25 : 0.8), 1, 5);
      const q = this.at(e);
      this.cx += p.x - q.x;
      this.cz += p.z - q.z;
      this.hold();
      this.paint();
    }, { passive: false });
  }
  mark(p, near2) {
    const i = this.marks.findIndex((q) => Math.hypot(q.x - p.x, q.z - p.z) < near2);
    if (i >= 0) this.marks.splice(i, 1);
    else this.marks.push(p);
  }
  clear() {
    this.lines = [];
    this.marks = [];
    this.paint();
  }
  scale() {
    const t = this.m.terrain;
    return Math.min(this.cv.clientWidth / t.width, this.cv.clientHeight / t.depth) * this.zoom;
  }
  hold() {
    const t = this.m.terrain, k = 1 - 1 / this.zoom;
    this.cx = clamp(this.cx, -t.width / 2 * k, t.width / 2 * k);
    this.cz = clamp(this.cz, -t.depth / 2 * k, t.depth / 2 * k);
  }
  at(e) {
    const r = this.cv.getBoundingClientRect(), s = this.scale();
    return { x: (e.clientX - r.left - r.width / 2) / s + this.cx, z: (e.clientY - r.top - r.height / 2) / s + this.cz };
  }
  draw() {
    const t = this.m.terrain, c = document.createElement("canvas"), W2 = c.width = t.width * PX, H = c.height = t.depth * PX, g = c.getContext("2d"), { nx, nz, res } = t, h = t.heights, X = (x) => (x - t.minX) * PX, Z2 = (z) => (z - t.minZ) * PX;
    const im = document.createElement("canvas");
    im.width = nx;
    im.height = nz;
    const ig = im.getContext("2d"), d = ig.createImageData(nx, nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = h[j * nx + Math.min(nx - 1, i + 1)] - h[j * nx + Math.max(0, i - 1)], b = h[Math.min(nz - 1, j + 1) * nx + i] - h[Math.max(0, j - 1) * nx + i], s = clamp((a + b) / 16, -1, 1), k = j * nx + i, q = t.ground[k], field = q === 4 /* Field */ || q === 20 /* Green */ || q === 11 /* Crop */ || q === 12 /* Ploughed */, o = k * 4;
      d.data[o] = 236 + s * 17 - (field ? 22 : 0);
      d.data[o + 1] = 231 + s * 18 - (field ? 6 : 0);
      d.data[o + 2] = 211 + s * 20 - (field ? 28 : 0);
      d.data[o + 3] = 255;
    }
    ig.putImageData(d, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(im, -PX * res / 2, -PX * res / 2, W2 + PX * res, H + PX * res);
    const sm = new Float32Array(h.length);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      let s = 0, n = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const a = i + u, b = j + v;
        if (a >= 0 && b >= 0 && a < nx && b < nz) {
          s += h[b * nx + a];
          n++;
        }
      }
      sm[j * nx + i] = s / n;
    }
    let top = 0;
    for (const v of sm) top = Math.max(top, v);
    g.lineCap = "round";
    for (let L2 = 10; L2 < top; L2 += 10) {
      g.beginPath();
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = sm[j * nx + i] - L2, b = sm[j * nx + i + 1] - L2, e = sm[(j + 1) * nx + i + 1] - L2, f = sm[(j + 1) * nx + i] - L2, P = [], x = i * res * PX, y = j * res * PX, R = res * PX;
        if (a > 0 !== b > 0) P.push(x + R * a / (a - b), y);
        if (b > 0 !== e > 0) P.push(x + R, y + R * b / (b - e));
        if (e > 0 !== f > 0) P.push(x + R * f / (f - e), y + R);
        if (f > 0 !== a > 0) P.push(x, y + R * a / (a - f));
        for (let k = 0; k + 3 < P.length; k += 4) {
          g.moveTo(P[k], P[k + 1]);
          g.lineTo(P[k + 2], P[k + 3]);
        }
      }
      const big = L2 % 50 === 0;
      g.strokeStyle = big ? "rgba(146,84,42,.85)" : "rgba(166,106,62,.42)";
      g.lineWidth = big ? 2.2 : 1.1;
      g.stroke();
      if (big) {
        g.fillStyle = "#8a4a22";
        g.font = '600 23px "Saira Semi Condensed", sans-serif';
        let last2 = -1e9;
        for (let j = 14; j < nz - 14; j += 7) for (let i = 14; i < nx - 14; i++) if (sm[j * nx + i] > L2 !== sm[j * nx + i + 1] > L2 && i * 7 + j * 13 - last2 > 900) {
          last2 = i * 7 + j * 13;
          g.fillText(String(L2), i * res * PX - 12, j * res * PX + 6);
          break;
        }
      }
    }
    g.strokeStyle = "#3f7fa8";
    g.lineWidth = 4;
    g.beginPath();
    for (let z = t.minZ; z <= -t.minZ; z += 8) {
      let b = 1e9, bx = 0;
      for (let x = valleyCenter(z) - 60; x < valleyCenter(z) + 40; x += 4) {
        const y = t.heightAt(x, z);
        if (y < b) {
          b = y;
          bx = x;
        }
      }
      z === t.minZ ? g.moveTo(X(bx), Z2(z)) : g.lineTo(X(bx), Z2(z));
    }
    g.stroke();
    const way2 = (P, w, dash) => {
      g.strokeStyle = "#5b442e";
      g.lineWidth = w;
      g.setLineDash(dash);
      g.beginPath();
      P.forEach((p, i) => i ? g.lineTo(X(p.x), Z2(p.z)) : g.moveTo(X(p.x), Z2(p.z)));
      g.stroke();
      g.setLineDash([]);
    };
    const road = [];
    for (let z = t.minZ; z <= -t.minZ; z += 8) road.push({ x: trackX(z), z });
    way2(road, 5, []);
    for (const p of PATHS) way2(p, 4, [12, 9]);
    for (const b of t.boxes) {
      if (b.kind === "rubble") continue;
      g.save();
      g.translate(X(b.x), Z2(b.z));
      g.rotate(-b.yaw);
      g.fillStyle = b.kind === "house" || b.kind === "tower" ? "#2e2a26" : "#5a5048";
      g.fillRect(-b.w / 2 * PX, -Math.max(b.d, 1.4) / 2 * PX, b.w * PX, Math.max(b.d, 1.4) * PX);
      g.restore();
    }
    g.strokeStyle = "rgba(40,70,110,.28)";
    g.lineWidth = 1;
    g.fillStyle = "rgba(40,70,110,.95)";
    g.font = '600 25px "Saira Semi Condensed", sans-serif';
    for (let x = t.minX; x <= -t.minX; x += 100) {
      g.beginPath();
      g.moveTo(X(x), 0);
      g.lineTo(X(x), H);
      g.stroke();
      const n = String((x - t.minX) / 100 + 20);
      g.fillText(n, X(x) + 5, 26);
      g.fillText(n, X(x) + 5, H - 8);
    }
    for (let z = t.minZ; z <= -t.minZ; z += 100) {
      g.beginPath();
      g.moveTo(0, Z2(z));
      g.lineTo(W2, Z2(z));
      g.stroke();
      const n = String(62 - (z - t.minZ) / 100);
      g.fillText(n, 6, Z2(z) - 6);
      g.fillText(n, W2 - 36, Z2(z) - 6);
    }
    const name = (s, x, z, big = false) => {
      g.font = `${big ? 600 : 500} ${big ? 38 : 30}px "Saira Semi Condensed", sans-serif`;
      g.textAlign = "center";
      g.lineWidth = 5;
      g.strokeStyle = "rgba(238,233,214,.85)";
      g.strokeText(s, X(x), Z2(z));
      g.fillStyle = "#262320";
      g.fillText(s, X(x), Z2(z));
      g.textAlign = "left";
    }, L = this.m.landmarks;
    name("Old Fort", L.fort.x + 4, L.fort.z - 32, true);
    name("The gorge", L.gorge.x + 62, L.gorge.z + 6);
    name("Long ridge", L.ridge.x + 70, L.ridge.z - 20, true);
    name("Hamlet", L.village.x + 62, L.village.z + 5);
    name("Gun Knoll", L.gunHill.x, L.gunHill.z - 28);
    name("Western heights", L.westHeights.x, L.westHeights.z + 42, true);
    name("The col", L.flankCol.x - 48, L.flankCol.z + 4);
    name("East crags", L.snipeEast.x + 30, L.snipeEast.z - 14);
    return c;
  }
  paint() {
    const c = this.cv, r = Math.min(2, devicePixelRatio || 1), W2 = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r);
    if (!W2 || !H) return;
    if (c.width !== W2 || c.height !== H) {
      c.width = W2;
      c.height = H;
    }
    const g = this.g, t = this.m.terrain, s = this.scale() * r, X = (x2) => W2 / 2 + (x2 - this.cx) * s, Z2 = (z) => H / 2 + (z - this.cz) * s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#ded8c0";
    g.fillRect(0, 0, W2, H);
    g.imageSmoothingQuality = "high";
    g.drawImage(this.sheet, X(t.minX), Z2(t.minZ), t.width * s, t.depth * s);
    const f = 15 * r, text2 = (q2, x2, y2, col) => {
      g.font = `600 ${f}px "Saira Semi Condensed", sans-serif`;
      g.lineWidth = 4 * r;
      g.strokeStyle = "rgba(240,235,218,.95)";
      g.strokeText(q2, x2, y2);
      g.fillStyle = col;
      g.fillText(q2, x2, y2);
    };
    const RED = "#a3211a", D3 = this.drop;
    g.strokeStyle = RED;
    g.lineWidth = 2.5 * r;
    {
      const x2 = X(D3.at.x), y2 = Z2(D3.at.z), k = 8 * r;
      g.beginPath();
      g.moveTo(x2 - k, y2 - k);
      g.lineTo(x2 + k, y2 + k);
      g.moveTo(x2 + k, y2 - k);
      g.lineTo(x2 - k, y2 + k);
      g.stroke();
      text2("Set down near here", x2 + 12 * r, y2 + 5 * r, RED);
    }
    {
      const x2 = X(D3.rv.x), y2 = Z2(D3.rv.z);
      g.strokeStyle = RED;
      g.lineWidth = 2.5 * r;
      g.beginPath();
      g.arc(x2, y2, 9 * r, 0, 7);
      g.stroke();
      g.beginPath();
      g.arc(x2, y2, 2 * r, 0, 7);
      g.stroke();
      text2("Way out", x2 - 26 * r, y2 - 14 * r, RED);
    }
    g.strokeStyle = "#22262e";
    for (const l of [...this.lines, ...this.drag ? [this.drag] : []]) {
      const dx = l.x1 - l.x0, dz = l.z1 - l.z0;
      g.lineWidth = 2 * r;
      g.beginPath();
      g.moveTo(X(l.x0), Z2(l.z0));
      g.lineTo(X(l.x1), Z2(l.z1));
      g.stroke();
      g.beginPath();
      g.arc(X(l.x0), Z2(l.z0), 3 * r, 0, 7);
      g.stroke();
      text2(`${three(bearing(Math.atan2(dx, dz)))}\xB0  ${Math.round(Math.hypot(dx, dz) / 5) * 5} m`, X(l.x1) + 8 * r, Z2(l.z1) - 6 * r, "#22262e");
    }
    for (const m of this.marks) {
      const x2 = X(m.x), y2 = Z2(m.z), k = 6 * r;
      g.lineWidth = 2.4 * r;
      g.beginPath();
      g.moveTo(x2, y2 - k * 1.3);
      g.lineTo(x2 + k * 1.1, y2 + k * 0.8);
      g.lineTo(x2 - k * 1.1, y2 + k * 0.8);
      g.closePath();
      g.stroke();
    }
    const q = 200 * s, x = W2 - Math.max(q, 130 * r) - 24 * r, y = H - 26 * r;
    g.fillStyle = "rgba(240,235,218,.92)";
    g.fillRect(x - 10 * r, y - 26 * r, Math.max(q, 130 * r) + 20 * r, 40 * r);
    g.strokeStyle = "#22262e";
    g.lineWidth = 2 * r;
    g.beginPath();
    g.moveTo(x, y - 5 * r);
    g.lineTo(x, y);
    g.lineTo(x + q, y);
    g.lineTo(x + q, y - 5 * r);
    g.stroke();
    g.fillStyle = "#22262e";
    g.font = `600 ${13 * r}px "Saira Semi Condensed", sans-serif`;
    g.fillText("200 m. North is up.", x, y - 10 * r);
  }
};

// src/ui/sound.ts
var Sound = class {
  constructor() {
    this.c = null;
    this.volume = 0.8;
    this.cricket = 0;
  }
  start() {
    if (this.c) {
      void this.c.resume();
      return;
    }
    try {
      this.c = new AudioContext();
    } catch {
      return;
    }
    const c = this.c;
    this.out = c.createGain();
    const lim = c.createDynamicsCompressor();
    this.out.connect(lim);
    lim.connect(c.destination);
    this.setVolume(this.volume);
    this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource();
    n.buffer = this.buf;
    n.loop = true;
    this.windF = c.createBiquadFilter();
    this.windF.type = "bandpass";
    this.windF.frequency.value = 300;
    this.windF.Q.value = 0.6;
    this.windG = c.createGain();
    this.windG.gain.value = 0;
    n.connect(this.windF);
    this.windF.connect(this.windG);
    this.windG.connect(this.out);
    n.start();
  }
  setVolume(v) {
    this.volume = v;
    if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05);
  }
  hush(on) {
    if (this.c) this.out.gain.setTargetAtTime(on ? 0 : this.volume, this.c.currentTime, 0.1);
  }
  noise(freq, q, dur, gain, at2 = 0, pan = 0, type = "lowpass", to = freq * 0.4) {
    const c = this.c;
    if (!c || gain < 2e-3) return;
    const t = c.currentTime + at2, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.buf;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 2e-3);
    g.gain.exponentialRampToValueAtTime(6e-4, t + dur);
    p.pan.value = pan;
    s.connect(f);
    f.connect(g);
    g.connect(p);
    p.connect(this.out);
    s.start(t, Math.random() * 1.2);
    s.stop(t + dur + 0.05);
  }
  tone(f0, f1, dur, gain, at2 = 0, pan = 0, type = "sine", band = 0) {
    const c = this.c;
    if (!c || gain < 2e-3) return;
    const t = c.currentTime + at2, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(6e-4, t + dur);
    p.pan.value = pan;
    if (band) {
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = band;
      f.Q.value = 1.4;
      o.connect(f);
      f.connect(g);
    } else o.connect(g);
    g.connect(p);
    p.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  play(e, w) {
    if (!this.c) return;
    const me = w.me, dx = e.x - me.x, dz = e.z - me.z, d = e.mine ? 0 : Math.hypot(dx, dz), pan = d < 1 ? 0 : clamp(Math.sin(angleDiff(Math.atan2(dx, dz), me.yaw)) * 0.8, -0.8, 0.8), late = d / 340, near2 = 1 / (1 + d / 12);
    switch (e.type) {
      case "shot":
        if (e.w === "ak") {
          const g = 0.9 / (1 + d / 90);
          this.noise(Math.max(500, 5200 - d * 9), 0.5, 0.22, g, late, pan);
          this.tone(150, 45, 0.18, g * 0.8, late, pan);
          this.noise(700, 0.5, 1.4, g * 0.25, late + 0.09, pan, "lowpass", 150);
        } else {
          const g = (e.w === "rifle" ? 0.8 : 0.45) / (1 + d / 25);
          this.noise(2600, 0.6, 0.13, g, late, pan);
          this.tone(120, 50, 0.12, g * 0.8, late, pan);
          if (e.w === "rifle") this.noise(1800, 0.5, 1.6, g * 0.18, late + 0.12, pan, "lowpass", 200);
        }
        break;
      case "crack":
        this.noise(7e3, 0.4, 0.05, 0.5 * (e.k ?? 1) * (e.mine ? 1 : near2), 0, pan, "highpass", 5e3);
        break;
      case "dust":
        this.noise(900, 0.6, 0.12, 0.5 * near2, late, pan);
        break;
      case "spark":
        this.noise(3200, 2, 0.08, 0.5 * near2, late, pan, "bandpass");
        this.tone(2400, 900, 0.35, 0.1 * near2, late, pan, "triangle");
        break;
      case "blood":
        this.noise(420, 0.7, 0.09, 0.6 / (1 + d / 130), late, pan);
        break;
      case "step": {
        const v = (e.k ?? 1) > 3 ? 0.16 : 0.07;
        this.noise(950 + Math.random() * 500, 0.8, 0.09, v * (e.mine ? 1 : near2 * 1.6), 0, pan, "bandpass");
        break;
      }
      case "bolt":
        if (e.mine || d < 15) for (const [t, f] of [[0.45, 2600], [0.62, 1900], [0.95, 2100], [1.12, 3e3]]) this.noise(f, 5, 0.045, 0.22 * (e.mine ? 1 : near2), t, pan, "bandpass");
        break;
      case "reload":
        if (e.mine || d < 25) for (const [t, f] of [[0.5, 1500], [1.6, 1200], [2.2, 2300]]) this.noise(f, 4, 0.06, 0.25 * (e.mine ? 1 : near2), t, pan, "bandpass");
        break;
      case "dry":
      case "click":
        this.noise(3200, 6, 0.03, 0.3, 0, 0, "bandpass");
        break;
      case "shout": {
        const g = 0.5 * (e.k ?? 1) / (1 + d / 60), b = 150 + Math.abs(e.x * 7) % 50;
        for (let i = 0; i < 3; i++) this.tone(b * (1.15 + i * 0.12), b * (0.95 + i * 0.05), 0.2 + 0.06 * i, g, late + i * 0.24, pan, "sawtooth", 850 + i * 220);
        break;
      }
      case "hurt":
        if (e.mine) {
          this.tone(180, 90, 0.25, 0.4, 0, 0, "sawtooth", 500);
          this.noise(300, 0.7, 0.2, 0.7);
        }
        break;
      case "bark": {
        const k = e.k ?? 1, g = 0.75 * k / (1 + d / 55), b = 420 + Math.random() * 60;
        if (k < 0.3) {
          this.tone(95, 80, 0.9, g * 1.6, late, pan, "sawtooth", 260);
          break;
        }
        this.tone(b, b * 0.55, 0.13, g, late, pan, "sawtooth", 900);
        this.noise(1500, 1.2, 0.11, g * 0.6, late, pan, "bandpass", 600);
        this.noise(500, 0.6, 0.5, g * 0.08, late + 0.1, pan);
        break;
      }
      case "bleat": {
        const g = 0.4 * (e.k ?? 1) / (1 + d / 35), b = 430 + Math.random() * 130;
        for (let i = 0; i < 7; i++) this.tone(b * (i % 2 ? 1.06 : 0.97), b * 0.95, 0.075, g * (1 - i * 0.09), late + i * 0.07, pan, "sawtooth", 1300);
        break;
      }
      case "engine": {
        const k = e.k ?? 1, g = 0.3 * k / (1 + d / 45);
        this.tone(46 + k * 34, 45 + k * 34, 0.3, g, late, pan, "sawtooth", 130);
        this.noise(240 + k * 160, 0.7, 0.32, g * 0.5, late, pan, "lowpass", 200);
        break;
      }
      case "radio":
        this.noise(2400, 3, 0.09, 0.07, 0, 0, "bandpass");
        break;
    }
  }
  tick(w, dt) {
    if (!this.c) return;
    const v = w.windAt(w.me.eye()), s = Math.hypot(v.x, v.z), t = this.c.currentTime;
    this.windG.gain.setTargetAtTime(clamp(s * s * 28e-4 + s * 6e-3, 0, 0.3), t, 0.4);
    this.windF.frequency.setTargetAtTime(170 + s * 55, t, 0.5);
    if (w.setup.light === "night") {
      this.cricket -= dt;
      if (this.cricket < 0) {
        this.cricket = 0.7 + Math.random() * 2.5;
        const p = Math.random() * 1.6 - 0.8, f = 3900 + Math.random() * 500;
        for (let i = 0; i < 4; i++) this.tone(f, f, 0.035, 0.01, i * 0.05, p);
      }
    }
  }
};

// src/ui/settings.ts
var KEY = "khyber-rescue.settings";
var D2 = { sens: 1, quality: typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? "medium" : "high", volume: 0.8, invert: false, full: false, drop: 0, light: "night", mission: "random", place: "any" };
function load() {
  try {
    return { ...D2, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { ...D2 };
  }
}
function save(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
  }
}

// src/main.ts
var $2 = (id) => document.getElementById(id);
var show = (id, on) => $2(id).classList.toggle("hidden", !on);
var st = load();
var sound = new Sound();
sound.volume = st.volume;
var base;
var now;
var world;
var ren;
var hud;
var paper;
var eye = new Eye();
var keys = /* @__PURE__ */ new Set();
var isTouch = () => document.documentElement.classList.contains("touch");
var mode = "load";
var nv = false;
var glass2 = false;
var fire = false;
var aim = false;
var locked = false;
var mag = { rifle: 8, carbine: 2, glass: 12 };
var mouse = { x: 0.5, y: 0.5 };
var adsK = 0;
var thumb = { x: 0, y: 0, run: false };
var steady = false;
var more = false;
function begin(setup) {
  now = setup;
  world = new World(setup, base);
  hud.reset();
  paper.drop = world.drop;
  paper.clear();
  nv = setup.light === "night";
  glass2 = false;
  aim = false;
  fire = false;
  keys.clear();
  mode = "play";
  paper.open = false;
  for (const i of ["menu", "pause", "end", "map", "card", "orders"]) show(i, false);
  show("play", true);
  show("touch", isTouch());
  thumb.x = thumb.y = 0;
  steady = more = false;
  sound.start();
  sound.hush(false);
  grab();
  full();
  world.say("", isTouch() ? "You are on the ground. Your men are with you. Open the map and take a bearing." : "You are on the ground and your men are with you. Press M for the map, G for the compass.", "info");
}
var cv = $2("gl");
function grab() {
  if (mode !== "play" || paper.open || isTouch()) return;
  try {
    const p = cv.requestPointerLock();
    p?.catch?.(() => {
    });
  } catch {
  }
}
document.addEventListener("pointerlockchange", () => {
  const was = locked;
  locked = document.pointerLockElement === cv;
  if (locked && mode !== "play") {
    document.exitPointerLock();
    return;
  }
  if (was && !locked && mode === "play" && !paper.open) pause(true);
});
function full(asked = false) {
  const d = document, no = () => {
    st.full = false;
    save(st);
    tick();
    if (asked) d.querySelectorAll("[data-full-no]").forEach((e) => {
      e.textContent = "This page or browser does not allow it.";
    });
  };
  if (!st.full) {
    if (d.fullscreenElement) d.exitFullscreen().catch(() => {
    });
    return;
  }
  if (d.fullscreenElement) return;
  try {
    d.documentElement.requestFullscreen().catch(no);
  } catch {
    no();
  }
}
var tick = () => document.querySelectorAll("[data-full]").forEach((b) => {
  b.checked = st.full;
});
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && mode === "play" && !paper.open) pause(true);
});
function pause(on) {
  if (on && mode === "play") {
    mode = "pause";
    show("pause", true);
    show("touch", false);
    if (locked) document.exitPointerLock();
    sound.hush(true);
    keys.clear();
    fire = false;
  } else if (!on && mode === "pause") {
    mode = "play";
    show("pause", false);
    show("touch", isTouch());
    sound.hush(false);
    grab();
  }
}
function toggleMap() {
  paper.open = !paper.open;
  show("map", paper.open);
  show("touch", isTouch() && !paper.open);
  if (paper.open) {
    if (locked) document.exitPointerLock();
    fire = false;
    aim = false;
    paper.paint();
  } else grab();
}
var scoped = () => mode === "play" && (glass2 || world.me.aimK > 0.92 && world.me.aim);
var power = () => glass2 ? mag.glass : mag[world.me.weapon.id];
function turn3(dx, dy) {
  const i = world.input, k = 21e-4 * st.sens / (scoped() ? power() * 0.85 : 1) * (isTouch() ? scoped() ? 1.25 : 2.3 : 1);
  i.yaw -= dx * k;
  i.pitch = clamp(i.pitch - dy * k * (st.invert ? -1 : 1), -1.35, 1.35);
}
window.addEventListener("mousemove", (e) => {
  mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
  if (mode === "play" && !paper.open && !isTouch()) turn3(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180));
});
cv.addEventListener("mousedown", (e) => {
  if (mode !== "play" || paper.open) return;
  if (!locked) grab();
  if (e.button === 0) {
    if (glass2) world.send();
    else fire = true;
  }
  if (e.button === 2) {
    if (glass2) glass2 = false;
    else aim = !aim;
  }
  e.preventDefault();
});
window.addEventListener("mouseup", (e) => {
  if (e.button === 0) fire = false;
});
window.addEventListener("contextmenu", (e) => e.preventDefault());
function zoom(k) {
  if (glass2) mag.glass = clamp(mag.glass * k, 8, 30);
  else {
    const id = world.me.weapon.id, o = WEAPONS[id].optic;
    mag[id] = clamp(mag[id] * k, o[0], o[1]);
  }
}
window.addEventListener("wheel", (e) => {
  if (mode === "play" && !paper.open && scoped()) zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15);
}, { passive: true });
var look3 = () => {
  const e = world.me.eye(), a = world.sights(world.me), d = aimDir(a.yaw, a.pitch);
  return world.space.ray(e.x, e.y, e.z, e.x + d[0] * 1700, e.y + d[1] * 1700, e.z + d[2] * 1700);
};
var HELD = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.code;
  if (mode === "play" && ["Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backspace"].includes(k)) e.preventDefault();
  if (mode === "play" && HELD.has(k)) keys.add(k);
  else press(k, e.repeat);
});
function press(k, repeat = false) {
  if (k === "Escape" || k === "KeyP") {
    if (paper.open) toggleMap();
    else if (mode === "play") pause(true);
    else if (mode === "pause") pause(false);
    return;
  }
  if (mode !== "play") return;
  const w = world, m = w.me, d = m.role === "sniper";
  if (k === "ArrowUp" || k === "ArrowDown") {
    if (d) {
      m.dialUp = clamp(m.dialUp + (k === "ArrowUp" ? 1e-4 : -1e-4), 0, 0.03);
      sound.play({ type: "click", x: 0, y: 0, z: 0, mine: true }, w);
    }
    return;
  }
  if (k === "ArrowLeft" || k === "ArrowRight") {
    const s = k === "ArrowRight" ? 1 : -1;
    if (d) {
      m.dialRight = clamp(m.dialRight + s * 1e-4, -0.01, 0.01);
      sound.play({ type: "click", x: 0, y: 0, z: 0, mine: true }, w);
    } else w.adjust(-s * 0.5);
    return;
  }
  if (repeat) return;
  switch (k) {
    case "KeyM":
      toggleMap();
      break;
    case "KeyG":
      hud.compass = !hud.compass;
      break;
    case "KeyN":
      nv = !nv;
      sound.play({ type: "click", x: 0, y: 0, z: 0, mine: true }, w);
      break;
    case "KeyC":
      w.setStance(m, m.stance === 1 ? 0 : 1);
      break;
    case "KeyZ":
      w.setStance(m, m.stance === 2 ? 1 : 2);
      break;
    case "Space":
      if (m.stance > 0 && !w.map.terrain.insideBox(m.x + Math.sin(m.yaw) * 0.75, m.z + Math.cos(m.yaw) * 0.75, 0.15)) w.setStance(m, m.stance - 1);
      else w.hop(m);
      break;
    case "Stance":
      w.setStance(m, (m.stance + 1) % 3);
      break;
    case "Aim":
      aim = !(aim || glass2);
      glass2 = false;
      break;
    case "More":
      more = !more;
      break;
    case "KeyV":
      if (d && w.call) {
        m.dialUp = Math.round(w.call.up * 10) / 1e4;
        m.dialRight = Math.round(w.call.wind * 10) / 1e4;
        sound.play({ type: "click", x: 0, y: 0, z: 0, mine: true }, w);
      } else w.say("", !d ? "Only the sniper's sights can be set." : "No call to set. Ask for the range first.", "info");
      break;
    case "KeyR":
      w.reload(m);
      break;
    case "KeyH":
      w.bandage(m);
      break;
    case "KeyE":
      w.cuff();
      break;
    case "KeyF":
      w.ask();
      break;
    case "KeyK":
      hud.readWind(w);
      break;
    case "KeyT":
      w.swap();
      aim = false;
      glass2 = false;
      break;
    case "KeyB":
      if (!d) {
        glass2 = !glass2;
        aim = false;
      } else w.say("", "Only the spotter carries the spotting scope. Switch to him first.", "info");
      break;
    case "KeyL":
      show("card", $2("card").classList.contains("hidden"));
      break;
    case "Tab":
      hud.tasks();
      break;
    case "Backspace":
      m.dialUp = m.dialRight = 0;
      break;
    case "Digit1":
      w.command("follow");
      break;
    case "Digit2":
      w.command("hold");
      break;
    case "Digit3": {
      const h = look3();
      if (h && Math.hypot(h.x - m.x, h.z - m.z) < 260) w.command("move", { x: h.x, z: h.z });
      else w.say("", "Look at nearer ground to send them there.", "info");
      break;
    }
    case "Digit4":
      w.loose();
      break;
    case "KeyQ":
      w.nextTo();
      break;
  }
}
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  fire = false;
  if (mode === "play" && !paper.open) pause(true);
});
var last = 0;
var acc = 0;
var fpsN = 0;
var fpsT = 0;
var menuT = 0;
var endT = 0;
function frame2(now2) {
  requestAnimationFrame(frame2);
  const dt = Math.min(0.1, (now2 - last) / 1e3 || 0.016);
  last = now2;
  if (mode === "load") return;
  fpsN++;
  fpsT += dt;
  if (fpsT > 0.5) {
    ren.adapt(fpsN / fpsT);
    fpsN = 0;
    fpsT = 0;
  }
  const w = world, asp = cv.clientWidth / Math.max(1, cv.clientHeight), play = mode === "play";
  if (play) {
    const i = w.input, on = !paper.open;
    i.f = on ? (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0) : 0;
    i.r = on ? (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0) : 0;
    const sh = keys.has("ShiftLeft") || keys.has("ShiftRight");
    i.run = sh;
    i.steady = sh || steady;
    if (on && (thumb.x || thumb.y)) {
      i.f = -thumb.y;
      i.r = thumb.x;
      i.run = thumb.run;
    }
    i.fire = fire && on;
    i.aim = aim && !glass2;
    if ((i.f || i.r) && glass2) glass2 = false;
    if (i.run && i.f > 0 && !w.me.aim) aim = false;
    if (!locked && on && !isTouch()) {
      const ex = mouse.x < 0.04 ? mouse.x / 0.04 - 1 : mouse.x > 0.96 ? (mouse.x - 0.96) / 0.04 : 0, ey = mouse.y < 0.04 ? mouse.y / 0.04 - 1 : mouse.y > 0.96 ? (mouse.y - 0.96) / 0.04 : 0;
      if (ex || ey) turn3(ex * dt * 1100, ey * dt * 700);
    }
    const a = w.sights(w.me);
    w.optic = scoped() ? { from: w.me.eye(), yaw: a.yaw, pitch: a.pitch, mag: power() } : null;
    acc = Math.min(acc + dt, 0.12);
    while (acc >= STEP) {
      w.step();
      acc -= STEP;
    }
    for (const e of w.events) {
      sound.play(e, w);
      if (e.type === "dust") ren.puffs.dust(e.x, e.y, e.z, e.k ?? 1);
      else if (e.type === "spark") ren.puffs.spark(e.x, e.y, e.z);
      else if (e.type === "blood") ren.puffs.blood(e.x, e.y, e.z);
      else if (e.type === "shot") ren.puffs.shot(e.x, e.y, e.z, e.w !== "ak");
    }
    w.events.length = 0;
    sound.tick(w, dt);
    if (w.result) {
      endT += dt;
      if (endT > 2.2) finish();
    } else endT = 0;
  } else if (mode === "menu") {
    menuT += dt;
    w.time += dt;
    for (const g of w.guards) g.brain.look += 0;
  }
  const m = w.me, sc = scoped() && play;
  let target = null;
  if (mode === "menu") {
    const a = 0.75 + Math.sin(menuT * 0.035) * 0.22, f = w.map.landmarks.fort, x = f.x + Math.sin(a) * 47, z = f.z + Math.cos(a) * 47, y = Math.max(w.space.y(x, z) + 3, w.space.y(f.x, f.z) + 9);
    eye.set(x, y, z, Math.atan2(f.x + 9 - x, f.z - z), -0.13, 1, asp);
  } else {
    const e = m.eye(), live2 = play || mode === "pause", yaw = live2 ? w.input.yaw + w.sway.x : m.yaw, pit = (live2 ? w.input.pitch + w.sway.y : m.pitch) + m.kick * 6e-3, bob = Math.sin(m.phase * 2) * 0.018 * clamp(m.speed / 2, 0, 1.5);
    adsK = m.aimK;
    const dead = !m.alive;
    eye.set(e.x, dead ? m.y + 0.35 : e.y + bob, e.z, yaw, dead ? 0.25 : pit, sc ? power() : lerp(1, 1.12, adsK), asp);
    if (sc && power() > 3) {
      const h = look3();
      target = h ?? { x: m.x + Math.sin(yaw) * 300, z: m.z + Math.cos(yaw) * 300 };
    }
  }
  const at2 = target ?? { x: m.x + Math.sin(m.yaw) * 25, z: m.z + Math.cos(m.yaw) * 25 };
  if (mode !== "pause") ren.puffs.update(w, dt, at2);
  ren.bodies.gather(w, eye, dt, mode === "menu" || sc || mode === "end");
  ren.render(eye, w, { nv: nv && mode !== "menu", hurt: mode === "menu" ? 0 : clamp(1 - m.hp / 100, 0, 1) * 0.8 + clamp(1 - (w.time - m.hitT) * 2, 0, 1) * 0.5, scoped: sc, dead: !m.alive && mode !== "menu" ? 1 : 0 }, target, dt);
  if (play && isTouch()) pad();
  if (play) hud.draw(w, eye, { mag: sc ? power() : 1, scoped: sc, glass: glass2, nv }, dt);
}
function finish() {
  mode = "end";
  if (locked) document.exitPointerLock();
  const w = world, r = w.result, s = w.stats;
  show("end", true);
  show("play", false);
  show("touch", false);
  show("map", false);
  paper.open = false;
  endT = 0;
  $2("again").textContent = now.plan ? "Try this one again" : "Go again";
  show("new", !!now.plan);
  $2("end-h").textContent = r.won ? "Mission done" : "Mission failed";
  $2("end-t").textContent = r.text;
  $2("end-s").innerHTML = [["Time", `${Math.floor(w.time / 60)} min ${Math.round(w.time % 60)} s`], ["Shots fired", String(s.shots)], ["Hits", String(s.hits)], ["Longest hit", s.longest ? `${Math.round(s.longest)} m` : "none"], ["Alarm", w.alarmT < 0 ? "never raised" : `after ${Math.floor(w.alarmT / 60)} min ${Math.round(w.alarmT % 60)} s`], ...s.civilians ? [["Civilians killed", String(s.civilians)]] : [], ...s.cuffed ? [["Civilians tied up", String(s.cuffed)]] : []].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}
function menu() {
  mode = "menu";
  for (const i of ["pause", "end", "play", "map", "card", "touch", "orders"]) show(i, false);
  paper.open = false;
  show("menu", true);
  sound.hush(true);
  world = quiet();
}
var quiet = () => new World({ drop: st.drop, light: st.light === "any" ? "night" : st.light, seed: 4 }, base);
var roll = () => (Date.now() ^ Math.random() * 1e9) >>> 0;
var light = () => st.light === "any" ? ["night", "dawn", "day"][Math.floor(Math.random() * 3)] : st.light;
var LIGHT2 = { night: "Night", dawn: "First light", day: "Day" };
function orders() {
  if (mode !== "menu") menu();
  show("menu", false);
  show("orders", true);
  show("set-off", false);
  $2("orders-b").innerHTML = "<p>Drawing up your orders</p>";
  setTimeout(() => {
    if (mode !== "menu") return;
    const seed = roll();
    try {
      const plan = drawPlan({ map: base, space: world.space, pf: world.pf }, seed, st.place);
      now = { drop: 0, light: light(), seed, plan };
      $2("orders-b").innerHTML = `<p class="needs-light">${LIGHT2[now.light]}</p>` + plan.brief.map((b) => `<h3>${b.h}</h3><p>${b.t}</p>`).join("");
      show("set-off", true);
    } catch (e) {
      console.error(e);
      $2("orders-b").innerHTML = "<p>No fair mission could be found this time. Draw another.</p>";
    }
  }, 40);
}
var text = /* @__PURE__ */ new Map();
var put = (id, s) => {
  if (text.get(id) !== s) {
    text.set(id, s);
    $2(id).textContent = s;
  }
};
function pad() {
  const w = world, m = w.me, sn = m.role === "sniper", sc = scoped();
  document.documentElement.classList.toggle("scoped", sc);
  $2("touch").classList.toggle("spotter", m.role === "spotter");
  $2("touch").classList.toggle("carbine", !sn);
  show("dial", sc);
  $2("touch").classList.toggle("small", !sn && !glass2);
  show("more", more);
  document.documentElement.classList.toggle("more", more);
  put("t-who", w.to ? `Orders to ${w.to.name}` : "Orders to all");
  show("t-use", !!w.cuffable());
  show("t-bandage", m.bleed > 0 && !m.bandageT && m.bandages > 0);
  const on = { compass: hud.compass, nv, glass: glass2, aim: aim || glass2, more };
  document.querySelectorAll("#touch [data-on]").forEach((b) => b.classList.toggle("on", on[b.dataset.on]));
  put("t-stance", ["Crouch", "Lie down", "Stand up"][m.stance]);
  put("t-fire", glass2 ? "Send it" : "Fire");
  if (sc) {
    const c = w.call && w.time - w.call.t < 60 ? w.call : null, W2 = sn ? m.dialRight * 1e3 : 0;
    put("d-up", `Up ${(m.dialUp * 1e3).toFixed(1)}`);
    put("d-wind", sn ? `${Math.abs(W2) < 0.05 ? "Wind 0" : `${Math.abs(W2).toFixed(1)} ${W2 < 0 ? "left" : "right"}`}` : w.windCall ? `${Math.abs(w.windCall).toFixed(1)} from ${w.windCall > 0 ? "left" : "right"}` : "Wind 0");
    put("d-zoom", `${power().toFixed(power() < 5 ? 1 : 0)}\xD7`);
    put("dial-t", c ? `${Math.round(c.range)} m, up ${c.up.toFixed(1)}, ${Math.abs(c.wind) < 0.05 ? "no wind" : `${Math.abs(c.wind).toFixed(1)} ${c.wind < 0 ? "left" : "right"}`}` : "Press Range on a target");
  }
}
function touches() {
  const T = /* @__PURE__ */ new Map(), st0 = { x: 0, y: 0 }, R = 44, stick = $2("stick"), knob = stick.firstElementChild;
  let gap = 0;
  const drop = (id) => {
    if (T.get(id)?.stick) {
      thumb.x = thumb.y = 0;
      thumb.run = false;
      stick.classList.add("hidden");
    }
    T.delete(id);
    gap = 0;
  };
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || mode !== "play") return;
    e.preventDefault();
    more = false;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
    }
    const s = !scoped() && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3 && ![...T.values()].some((t) => t.stick);
    T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: s });
    if (s) {
      st0.x = e.clientX;
      st0.y = e.clientY;
      stick.style.left = `${e.clientX}px`;
      stick.style.top = `${e.clientY}px`;
      knob.style.transform = "";
      stick.classList.remove("hidden");
    }
  });
  const slide = (e) => {
    const t = T.get(e.pointerId);
    if (!t || mode !== "play") return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (t.wait) {
      if (Math.hypot(dx, dy) < 10) return;
      t.wait = false;
      t.x = e.clientX;
      t.y = e.clientY;
      return;
    }
    t.x = e.clientX;
    t.y = e.clientY;
    if (t.stick) {
      const far = Math.hypot(e.clientX - st0.x, e.clientY - st0.y) / R;
      if (far > 1.25) {
        const q = 1 - 1.25 / far;
        st0.x += (e.clientX - st0.x) * q;
        st0.y += (e.clientY - st0.y) * q;
        stick.style.left = `${st0.x}px`;
        stick.style.top = `${st0.y}px`;
      }
      const x = (e.clientX - st0.x) / R, y = (e.clientY - st0.y) / R, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1;
      thumb.x = l < 0.18 ? 0 : x * k;
      thumb.y = l < 0.18 ? 0 : y * k;
      thumb.run = l > (thumb.run ? 0.85 : 1.08) && y < -0.5 * l;
      knob.style.transform = `translate(${x * k * R}px, ${y * k * R}px)`;
      stick.classList.toggle("run", thumb.run);
      return;
    }
    const L = [...T.values()].filter((q) => !q.stick && !q.wait);
    if (L.length === 2 && scoped()) {
      const g = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y);
      if (gap) zoom(g / gap);
      gap = g;
      return;
    }
    turn3(dx, dy);
  };
  cv.addEventListener("pointermove", slide);
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => drop(e.pointerId));
  const hold = (id, down, up) => {
    const b = $2(id);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
      }
      b.classList.add("on");
      T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: false });
      down();
    });
    b.addEventListener("pointermove", slide);
    for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, (e) => {
      b.classList.remove("on");
      T.delete(e.pointerId);
      gap = 0;
      up();
    });
  };
  hold("t-fire", () => {
    if (glass2) world.send();
    else fire = true;
  }, () => {
    fire = false;
  });
  hold("t-steady", () => {
    steady = true;
  }, () => {
    steady = false;
  });
  document.querySelectorAll("#touch [data-k]").forEach((b) => b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const k = b.dataset.k;
    press(k);
    if (k !== "More" && k !== "KeyQ") more = false;
  }));
  $2("other").addEventListener("pointerdown", (e) => {
    const i = e.target.closest("[data-man]")?.dataset.man;
    if (mode === "play" && i) {
      e.preventDefault();
      world.pick(world.squad[+i]);
    }
  });
  document.querySelectorAll(".t-act [data-k]").forEach((b) => {
    b.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: false, wait: true });
    });
    b.addEventListener("pointermove", slide);
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, (e) => drop(e.pointerId));
  });
  document.querySelectorAll("#touch [data-hold], #touch [data-zoom]").forEach((b) => {
    let h = 0;
    const go = () => b.dataset.hold ? press(b.dataset.hold, true) : zoom(b.dataset.zoom === "1" ? 1.08 : 1 / 1.08), stop = () => {
      clearInterval(h);
      h = 0;
    };
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      stop();
      go();
      const t0 = performance.now();
      h = window.setInterval(() => {
        if (mode !== "play") stop();
        else if (performance.now() - t0 > 350) go();
      }, 70);
    });
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, stop);
  });
  const begun = () => {
    if (!isTouch()) {
      document.documentElement.classList.add("touch");
      if (mode === "play") show("touch", !paper.open);
    }
  };
  if (matchMedia("(pointer: coarse)").matches) {
    begun();
    mag = { rifle: 12, carbine: 2, glass: 14 };
  }
  window.addEventListener("touchstart", begun, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      T.clear();
      thumb.x = thumb.y = 0;
      thumb.run = steady = false;
      stick.classList.add("hidden");
      if (mode === "play" && !paper.open) pause(true);
    }
  });
  for (const n of ["gesturestart", "dblclick"]) document.addEventListener(n, (e) => e.preventDefault());
}
function wire() {
  touches();
  const pick2 = (name, v) => {
    if (name === "drop") st.drop = +v;
    else st[name] = v;
    save(st);
    mark();
  };
  const mark = () => {
    document.querySelectorAll("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(st[b.dataset.pick]))));
    $2("drop-t").textContent = base.drops[st.drop].text;
    show("for-random", st.mission === "random");
    show("for-fort", st.mission === "fort");
    if (mode === "menu") world.setup.light = st.light === "any" ? "night" : st.light;
  };
  document.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => pick2(b.dataset.pick, b.dataset.v));
  mark();
  const go = () => st.mission === "random" ? orders() : begin({ drop: st.drop, light: light(), seed: roll() }), again = () => now.plan ? begin(now) : begin({ ...now, seed: roll() });
  $2("go").onclick = go;
  $2("again").onclick = again;
  $2("restart").onclick = again;
  $2("set-off").onclick = () => begin(now);
  $2("another").onclick = orders;
  $2("new").onclick = orders;
  $2("orders-back").onclick = menu;
  $2("resume").onclick = () => {
    pause(false);
    full();
  };
  $2("quit").onclick = menu;
  $2("to-menu").onclick = menu;
  $2("map-close").onclick = toggleMap;
  $2("map-clear").onclick = () => paper.clear();
  const sens = $2("sens"), vol = $2("vol"), q = $2("quality"), inv = $2("invert");
  sens.value = String(st.sens);
  vol.value = String(st.volume);
  q.value = st.quality;
  inv.checked = st.invert;
  sens.oninput = () => {
    st.sens = +sens.value;
    save(st);
  };
  vol.oninput = () => {
    st.volume = +vol.value;
    sound.volume = st.volume;
    save(st);
  };
  q.onchange = () => {
    st.quality = q.value;
    ren.setQuality(st.quality);
    save(st);
  };
  inv.onchange = () => {
    st.invert = inv.checked;
    save(st);
  };
  tick();
  document.querySelectorAll("[data-full]").forEach((b) => {
    b.onchange = () => {
      st.full = b.checked;
      save(st);
      tick();
      full(true);
    };
  });
  $2("card-rows").innerHTML = dope(WEAPONS.rifle).map((c) => `<tr><td>${c.range}</td><td>${c.up.toFixed(1)}</td><td>${(c.wind * 4).toFixed(1)}</td><td>${c.time.toFixed(1)}</td></tr>`).join("");
  window.addEventListener("resize", () => {
    if (paper.open) paper.paint();
  });
}
async function boot2() {
  const note2 = (t) => {
    $2("load-t").textContent = t;
    return new Promise((r) => setTimeout(r, 30));
  };
  try {
    await note2("Shaping the hills");
    const map = base = buildCompound();
    world = quiet();
    await note2("Lighting the valley");
    ren = new Renderer(cv, map);
    ren.setQuality(st.quality);
    await note2("Printing the map");
    try {
      await Promise.race([document.fonts.load('600 20px "Saira Semi Condensed"'), new Promise((r) => setTimeout(r, 1500))]);
    } catch {
    }
    hud = new Hud($2("hud"));
    paper = new PaperMap($2("paper"), map, world.drop);
    wire();
    show("loading", false);
    mode = "menu";
    show("menu", true);
    requestAnimationFrame(frame2);
  } catch (e) {
    $2("load-t").textContent = "The game could not start: " + (e instanceof Error ? e.message.split("\n")[0] : String(e));
    console.error(e);
  }
}
Object.assign(window, { __kr: { get world() {
  return world;
}, get ren() {
  return ren;
}, eye, begin, get mode() {
  return mode;
}, set nv(v) {
  nv = v;
}, set aim(v) {
  aim = v;
}, set glass(v) {
  glass2 = v;
}, get mag() {
  return mag;
}, map: toggleMap, get hud() {
  return hud;
} } });
void boot2();
