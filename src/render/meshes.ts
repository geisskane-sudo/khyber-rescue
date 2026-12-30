// Procedural low-poly meshes. Figure meshes carry a "part" id and a pivot per vertex so the vertex
// shader can animate legs, arms and weapons. Prop meshes carry baked vertex colours.
import { MeshBuilder } from './gl';

// figure vertex: pos(3) normal(3) part(1) pivot(3) = 10 floats
export const FIG_STRIDE = 10;
// prop vertex: pos(3) normal(3) colour(3) = 9 floats
export const PROP_STRIDE = 9;

export const PART = { BODY: 0, LLEG: 1, RLEG: 2, SKIN: 3, HEAD: 4, WEAPON: 5, ARMS: 6, BELT: 7, METAL: 8, DARK: 9, BLADE: 10, BOOT: 11, HAIR: 12,
  // belts and kit in their own colours: whitened buff, brown leather, black leather, drab canvas, grey greatcoat;
  // SHADE is the coat's own cloth in shadow (seams, edges of straps); KILT the trouser colour on a part that hangs still
  BUFF: 13, LEATHER: 14, BLACK: 15, CANVAS: 16, GREY: 17, SHADE: 18, KILT: 19,
  // these move with the leg on their pivot's side: bare knee, puttee, white gaiter
  KNEE: 20, PUTTEE: 21, GAITER: 22,
  // strapped to the left forearm: shield and its boss
  SHIELD: 23, BOSS: 24,
  // headgear in the unit's colour like HEAD, but wound cloth, and fleece or felt
  TURBAN: 25, FLEECE: 26,
  // the weapon in his hands, modelled about its own grip (+z to the muzzle or point, +y the upper side): see poses.ts
  WOOD: 30, IRON: 31, STEEL: 32, PENNON: 33, GRIP: 34, ROD: 35 };

type Vec3 = [number, number, number];

function boxFaces(cb: (p: Vec3[], n: Vec3) => void, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, ends = true) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  cb([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  cb([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]);
  cb([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
  cb([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
  if (!ends) return;
  cb([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
  cb([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
}

export function figBox(mb: MeshBuilder, part: number, pivot: Vec3, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, rotX = 0, ends = true) {
  const c = Math.cos(rotX), s = Math.sin(rotX);
  boxFaces((p, n) => {
    const base = mb.count;
    for (const v of p) {
      // optional rotation about x through the box centre
      const y = v[1] - cy, z = v[2] - cz;
      const ry = y * c - z * s + cy, rz = y * s + z * c + cz;
      const ny = n[1] * c - n[2] * s, nz = n[1] * s + n[2] * c;
      mb.vertex(v[0], ry, rz, n[0], ny, nz, part, pivot[0], pivot[1], pivot[2]);
    }
    mb.tri(base, base + 1, base + 2); mb.tri(base, base + 2, base + 3);
  }, cx, cy, cz, sx, sy, sz, ends);
}

/** one ring of a rounded limb: height along the limb, half-width, half-depth, and an offset of its centre */
export type Ring = [t: number, rx: number, rz: number, dx?: number, dz?: number];

/** a rounded, tapering tube through `rings` (rising t) with smooth normals and closed ends, about an upright axis at
 *  `o`, optionally turned about x (a quarter turn lays it along +z) */
export function figTube(mb: MeshBuilder, part: number, pivot: Vec3, o: Vec3, rings: Ring[], seg = 10, rotX = 0) {
  const c = Math.cos(rotX), s = Math.sin(rotX), n = rings.length;
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number) =>
    mb.vertex(x + o[0], y * c - z * s + o[1], y * s + z * c + o[2], nx, ny * c - nz * s, ny * s + nz * c, part, pivot[0], pivot[1], pivot[2]);
  const base = mb.count;
  for (let j = 0; j < n; j++) {
    const [t, rx, rz, dx = 0, dz = 0] = rings[j], a = rings[Math.max(0, j - 1)], b = rings[Math.min(n - 1, j + 1)];
    const dt = b[0] - a[0], dr = (b[1] + b[2] - a[1] - a[2]) / 2, len = Math.hypot(dt, dr) || 1;
    for (let i = 0; i < seg; i++) {
      const th = (i / seg) * Math.PI * 2, ca = Math.cos(th), sa = Math.sin(th);
      const ex = ca * rz, ez = sa * rx, el = Math.hypot(ex, ez) || 1; // the normal of an ellipse
      put(ca * rx + dx, t, sa * rz + dz, (ex / el) * dt / len, -dr / len, (ez / el) * dt / len);
    }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
    const k = (i + 1) % seg, a = base + j * seg + i, b = base + j * seg + k;
    mb.tri(a, a + seg, b); mb.tri(b, a + seg, b + seg);
  }
  for (const [j, up] of [[0, -1], [n - 1, 1]] as const) {
    const [t, rx, rz, dx = 0, dz = 0] = rings[j];
    if (rx < 0.012 && rz < 0.012) continue; // drawn to a point: nothing to close
    const m = put(dx, t, dz, 0, up, 0);
    for (let i = 0; i < seg; i++) { const th = (i / seg) * Math.PI * 2; put(Math.cos(th) * rx + dx, t, Math.sin(th) * rz + dz, 0, up, 0); }
    for (let i = 0; i < seg; i++) { const p = m + 1 + i, q = m + 1 + (i + 1) % seg; up > 0 ? mb.tri(m, q, p) : mb.tri(m, p, q); }
  }
}

/** a round limb along a path of [x, y, z, radius]: fingers, lids, brows */
export function figPath(mb: MeshBuilder, part: number, pivot: Vec3, pts: [number, number, number, number][], seg = 6) {
  const base = mb.count, n = pts.length, unit = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let side = [0, 0, 0];
  for (let j = 0; j < n; j++) {
    const a = pts[Math.max(0, j - 1)], b = pts[Math.min(n - 1, j + 1)], d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (!j) side = unit(cross(d, Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [0, 1, 0]));
    const up = unit(cross(d, side)); side = unit(cross(up, d));
    for (let i = 0; i < seg; i++) {
      const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = [0, 1, 2].map(k => side[k] * c + up[k] * s), [x, y, z, r] = pts[j];
      mb.vertex(x + q[0] * r, y + q[1] * r, z + q[2] * r, q[0], q[1], q[2], part, ...pivot);
    }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = base + j * seg + i, b = base + j * seg + k; mb.tri(a, a + seg, b); mb.tri(b, a + seg, b + seg); }
  // rounded off at both ends
  for (const [j, e] of [[0, -1], [n - 1, 1]]) {
    const o = pts[j === 0 ? 1 : n - 2], [x, y, z, r] = pts[j], d = unit([x - o[0], y - o[1], z - o[2]]), m = mb.vertex(x + d[0] * r * 0.8, y + d[1] * r * 0.8, z + d[2] * r * 0.8, d[0], d[1], d[2], part, ...pivot);
    for (let i = 0; i < seg; i++) { const a = base + j * seg + i, b = base + j * seg + (i + 1) % seg; e > 0 ? mb.tri(m, a, b) : mb.tri(m, b, a); }
  }
}

/** a rounded lump (head, hand, beard) */
export function figBall(mb: MeshBuilder, part: number, pivot: Vec3, o: Vec3, rx: number, ry: number, rz: number, seg = 8, rows = 6, rotX = 0) {
  const rings: Ring[] = [];
  for (let j = 0; j <= rows; j++) { const p = (j / rows) * Math.PI, k = Math.max(0.01, Math.sin(p)); rings.push([-Math.cos(p) * ry, rx * k, rz * k]); }
  figTube(mb, part, pivot, o, rings, seg, rotX);
}

function figCylX(mb: MeshBuilder, part: number, cx: number, cy: number, cz: number, r: number, w: number, seg = 10) {
  const base = mb.count;
  for (const side of [-1, 1]) {
    const x = cx + side * w / 2;
    const c0 = mb.vertex(x, cy, cz, side, 0, 0, part, 0, 0, 0);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      mb.vertex(x, cy + Math.cos(a) * r, cz + Math.sin(a) * r, side, 0, 0, part, 0, 0, 0);
    }
    for (let i = 0; i < seg; i++) side < 0 ? mb.tri(c0, c0 + 2 + i, c0 + 1 + i) : mb.tri(c0, c0 + 1 + i, c0 + 2 + i);
  }
  // rim
  const rb = mb.count;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, ny = Math.cos(a), nz = Math.sin(a);
    mb.vertex(cx - w / 2, cy + ny * r, cz + nz * r, 0, ny, nz, part, 0, 0, 0);
    mb.vertex(cx + w / 2, cy + ny * r, cz + nz * r, 0, ny, nz, part, 0, 0, 0);
  }
  for (let i = 0; i < seg; i++) { const a = rb + i * 2; mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); }
  void base;
}

/** a cross-section of a loft: height and distance forward of its middle, half-width, and depth above and below the middle
 *  ('above' is up for a body running forward, the crest of a neck, the front of a leg running down) */
export type Slice = [y: number, z: number, w: number, up: number, down: number];
/** a rounded shape swept along a path in the plane x = cx, its sections square to the path: horses' bodies, necks, legs */
export function figLoft(mb: MeshBuilder, part: number, pivot: Vec3, cx: number, path: Slice[], seg = 10) {
  const n = path.length, base = mb.count, P: Vec3[][] = [];
  for (let j = 0; j < n; j++) {
    const [y, z, w, up, dn] = path[j], a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, uy = (b[1] - a[1]) / l, uz = -(b[0] - a[0]) / l;
    P.push(Array.from({ length: seg }, (_, i) => { const th = i / seg * Math.PI * 2, c = Math.cos(th), q = Math.sin(th), h = q * (q > 0 ? up : dn); return [cx + c * w, y + uy * h, z + uz * h] as Vec3; }));
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) {
    const p = P[j][i], e = P[j][(i + 1) % seg], f = P[j][(i + seg - 1) % seg], g = P[Math.min(n - 1, j + 1)][i], h = P[Math.max(0, j - 1)][i];
    const a = [e[0] - f[0], e[1] - f[1], e[2] - f[2]], b = [g[0] - h[0], g[1] - h[1], g[2] - h[2]];
    // outwards: along the path crossed with round the section
    let m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const [y, z] = path[j]; if (m[0] * (p[0] - cx) + m[1] * (p[1] - y) + m[2] * (p[2] - z) < 0) m = m.map(v => -v);
    const l = Math.hypot(...m) || 1;
    mb.vertex(...p, m[0] / l, m[1] / l, m[2] / l, part, ...pivot);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = base + j * seg; mb.tri(a + i, a + k, a + seg + i); mb.tri(a + k, a + seg + k, a + seg + i); }
  for (const j of [0, n - 1]) {
    const [y, z] = path[j], o = path[j ? n - 2 : 1], l = Math.hypot(y - o[0], z - o[1]) || 1, m = mb.count;
    mb.vertex(cx, y, z, 0, (y - o[0]) / l, (z - o[1]) / l, part, ...pivot);
    for (let i = 0; i < seg; i++) mb.vertex(...P[j][i], 0, (y - o[0]) / l, (z - o[1]) / l, part, ...pivot);
    for (let i = 0; i < seg; i++) { const p = m + 1 + i, q = m + 1 + (i + 1) % seg; j ? mb.tri(m, p, q) : mb.tri(m, q, p); }
  }
}

// a troop horse of about 15 hands, drawn from side photographs (owner, 2026-12-22): the chest nearly half his height deep,
// as long as he is high, the neck deep at the shoulder and slim at the throat, the head two fifths of his height
const TRUNK: Slice[] = [[1.3, -0.9, 0.05, 0.08, 0.12], [1.3, -0.85, 0.16, 0.2, 0.26], [1.29, -0.72, 0.245, 0.285, 0.33], [1.29, -0.52, 0.28, 0.31, 0.34], [1.27, -0.3, 0.265, 0.29, 0.29], [1.24, 0, 0.29, 0.285, 0.335], [1.23, 0.25, 0.285, 0.31, 0.35], [1.24, 0.45, 0.25, 0.36, 0.355], [1.25, 0.62, 0.22, 0.29, 0.32], [1.27, 0.75, 0.165, 0.18, 0.23], [1.27, 0.82, 0.06, 0.08, 0.1]];
const NECK: Slice[] = [[1.4, 0.61, 0.17, 0.265, 0.276], [1.52, 0.71, 0.13, 0.23, 0.24], [1.635, 0.81, 0.105, 0.19, 0.2], [1.725, 0.9, 0.09, 0.16, 0.17], [1.79, 0.98, 0.08, 0.145, 0.15], [1.85, 1.05, 0.06, 0.1, 0.11]];
// The head, measured off the photograph: a straight line from forehead to nose, and the depth behind it. s is the distance
// down that line in eightieths of the head's length (0.63 m); 'back' is measured square to it, in the same unit.
const HU = 0.0079, headAt = (s: number, back: number): [number, number] => [1.985 - (s - 8.5) * HU * 0.912 - back * HU * 0.41, 1.227 + (s - 8.5) * HU * 0.41 - back * HU * 0.912];
const FACE: Slice[] = [[0, 9, 21, 0.05], [3, 3, 26, 0.075], [9, 0, 30, 0.09], [20, 0, 37, 0.1], [32, 0, 41, 0.098], [42, 0, 42, 0.088], [48, 0, 38, 0.078], [55, 0, 31, 0.065], [62, 0, 25.5, 0.058], [68, 0, 22, 0.055], [73, 1.5, 24, 0.058], [78, 6, 21.5, 0.046], [80.5, 11, 18, 0.02]].map(([t, f, b, w]) => {
  const c = f + (b - f) * 0.42, [y, z] = headAt(t, c); return [y, z, w, (c - f) * HU, (b - c) * HU] as Slice; });
const FORE: Slice[] = [[1.42, 0, 0.012, 0.05, 0.1], [1.26, 0, 0.06, 0.12, 0.18], [1.06, 0, 0.085, 0.115, 0.15], [0.9, 0, 0.07, 0.085, 0.1], [0.72, 0, 0.052, 0.06, 0.064], [0.58, 0, 0.046, 0.05, 0.046], [0.5, 0, 0.051, 0.058, 0.05], [0.42, 0, 0.036, 0.038, 0.044], [0.2, 0, 0.031, 0.033, 0.042], [0.14, 0.005, 0.04, 0.04, 0.052], [0.08, 0.03, 0.036, 0.04, 0.042]];
const HIND: Slice[] = [[1.5, 0, 0.012, 0.08, 0.1], [1.32, 0, 0.082, 0.21, 0.22], [1.1, 0.01, 0.105, 0.215, 0.2], [0.94, 0.0, 0.088, 0.165, 0.145], [0.8, -0.045, 0.06, 0.095, 0.09], [0.67, -0.1, 0.045, 0.058, 0.064], [0.57, -0.135, 0.047, 0.055, 0.064], [0.48, -0.135, 0.041, 0.043, 0.052], [0.22, -0.095, 0.033, 0.034, 0.042], [0.14, -0.085, 0.041, 0.04, 0.052], [0.08, -0.06, 0.037, 0.04, 0.042]];
const LEGS = [[-0.16, 0.56, PART.LLEG, FORE], [0.16, 0.56, PART.RLEG, FORE], [-0.16, -0.62, PART.RLEG, HIND], [0.16, -0.62, PART.LLEG, HIND]] as [number, number, number, Slice[]][];

/** what a mule carries: a baggage load, an empty pack saddle, or one of a mountain gun's loads */
export type MuleLoad = 'pack' | 'saddle' | 'barrel' | 'carriage' | 'boxes';
function mulePack(mb: MeshBuilder, near: boolean, load: MuleLoad) {
  const O: Vec3 = [0, 0, 0], P = PART;
  figBox(mb, P.BELT, O, 0, 1.58, 0, 0.6, 0.08, 0.7);
  if (load === 'pack') {
    if (near) for (const x of [-0.36, 0.36]) figTube(mb, P.BELT, O, [x, 1.48, 0], [[-0.4, 0.1, 0.16], [-0.34, 0.14, 0.2], [0.34, 0.14, 0.2], [0.4, 0.1, 0.16]], 8, Math.PI / 2);
    else figBox(mb, P.BELT, O, 0, 1.48, 0, 0.95, 0.34, 0.75);
    figBox(mb, P.METAL, O, 0.32, 1.91, 0, 0.18, 0.18, 1.1);
    figBox(mb, P.BELT, O, 0.1, 1.72, 0, 0.5, 0.24, 0.5);
    return;
  }
  // the pack saddle: pads down either side and two wooden arches
  for (const e of [-1, 1]) figBox(mb, P.BELT, O, e * 0.3, 1.42, 0, 0.09, 0.36, 0.72);
  for (const z of [-0.24, 0.24]) figBox(mb, P.WOOD, O, 0, 1.66, z, 0.34, 0.1, 0.06);
  if (load === 'boxes') for (const e of [-1, 1]) { figBox(mb, P.WOOD, O, e * 0.46, 1.42, 0, 0.24, 0.36, 0.62); if (near) for (const z of [-0.18, 0.18]) figBox(mb, P.IRON, O, e * 0.46, 1.42, z, 0.25, 0.37, 0.035); }
}

/** a horse or pack mule at a distance: the same animal with fewer sections */
export function buildHorse(pack: MuleLoad | false = false): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE), O: Vec3 = [0, 0, 0], some = (s: Slice[], ...k: number[]) => k.map(i => s[i]);
  figLoft(mb, PART.BODY, O, 0, some(TRUNK, 1, 3, 4, 6, 8, 9), 6);
  figLoft(mb, PART.SKIN, O, 0, some(NECK, 0, 2, 5), 5);
  figLoft(mb, PART.SKIN, O, 0, some(FACE, 0, 3, 5, 7, 10), 5);
  figBox(mb, PART.HEAD, O, 0, 1.12, -0.98, 0.1, 0.72, 0.1, 0.1);
  figBox(mb, PART.HEAD, O, 0, 1.78, 0.74, 0.06, 0.6, 0.12, 0.98);
  for (const [x, z, p, shape] of LEGS) {
    figLoft(mb, p, [x, 1, z], x, some(shape, 2, 4, 6, 10).map(([y, dz, w, u, d]) => [y, z + dz, w * 1.15, u * 1.1, d * 1.1] as Slice), 4);
    figBox(mb, PART.DARK, [x, 1, z], x, 0.04, z + shape[10][1] + 0.015, 0.1, 0.08, 0.13);
  }
  if (pack) mulePack(mb, false, pack);
  else figBox(mb, PART.BELT, O, 0, 1.45, -0.03, 0.6, 0.26, 0.56);
  return mb;
}

/** the horse (or pack mule) seen close to; a ridden one has reins to the rider's hand */
export function buildHorseNear(pack: MuleLoad | false = false, ridden = false): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE), O: Vec3 = [0, 0, 0];
  figLoft(mb, PART.BODY, O, 0, TRUNK, 14);
  figLoft(mb, PART.SKIN, O, 0, NECK, 12);
  figLoft(mb, PART.SKIN, O, 0, FACE, 10);
  const ear = pack ? 0.25 : 0.13;
  for (const x of [-0.05, 0.05]) figTube(mb, PART.SKIN, O, [x, headAt(3, 12)[0], headAt(3, 12)[1]], [[-0.02, 0.026, 0.022], [ear * 0.45, 0.032, 0.018], [ear, 0.005, 0.005]], 6, 0.12);
  for (const x of [-0.083, 0.083]) figBall(mb, PART.DARK, O, [x * 1.16, ...headAt(22, 14)], 0.013, 0.019, 0.022, 6, 5);
  for (const x of [-0.046, 0.046]) figBall(mb, PART.DARK, O, [x * 1.1, ...headAt(71.5, 7)], 0.012, 0.018, 0.014, 5, 4);
  // the mane falls to the off side of the crest, with a forelock; the tail from its dock
  figLoft(mb, PART.HEAD, O, -0.05, [[1.58, 0.4, 0.02, 0.02, 0.05], [1.64, 0.47, 0.055, 0.025, 0.17], [1.74, 0.62, 0.06, 0.025, 0.2], [1.835, 0.77, 0.055, 0.02, 0.18], [1.91, 0.92, 0.05, 0.02, 0.14], [1.975, 1.06, 0.025, 0.015, 0.05]], 7);
  if (!pack) figLoft(mb, PART.HEAD, O, 0, [[...headAt(0, 8), 0.025, 0.01, 0.02], [...headAt(8, -0.5), 0.036, 0.012, 0.02], [...headAt(24, 0), 0.012, 0.006, 0.015]], 6);
  figLoft(mb, PART.HEAD, O, 0, [[1.5, -0.83, 0.03, 0.03, 0.03], [1.45, -0.94, 0.045, 0.045, 0.045], [1.25, -1.0, 0.06, 0.05, 0.06], [0.95, -1.01, 0.07, 0.055, 0.075], [0.65, -1.0, 0.055, 0.045, 0.055], [0.42, -0.98, 0.012, 0.012, 0.012]], 8);
  for (const [x, z, p, shape] of LEGS) {
    const pv: Vec3 = [x, 1, z], at = shape.map(([y, dz, w, u, d]) => [y, z + dz, w, u, d] as Slice);
    figLoft(mb, p, pv, x, at, 8);
    const f = z + shape[10][1];
    figLoft(mb, PART.DARK, pv, x, [[0.095, f, 0.042, 0.045, 0.045], [0.0, f + 0.025, 0.06, 0.07, 0.06]], 9);
  }
  if (pack) { mulePack(mb, true, pack); return mb; }
  // saddle cloth, saddle with raised pommel and cantle, girth
  figLoft(mb, PART.BELT, O, 0, [[1.26, -0.36, 0.268, 0.3, 0.04], [1.26, -0.32, 0.288, 0.32, 0.05], [1.25, 0, 0.302, 0.292, 0.05], [1.25, 0.24, 0.298, 0.304, 0.05], [1.25, 0.28, 0.278, 0.29, 0.04]], 14);
  figLoft(mb, PART.DARK, O, 0, [[1.52, -0.25, 0.14, 0.13, 0.03], [1.52, -0.2, 0.175, 0.13, 0.05], [1.52, -0.08, 0.17, 0.075, 0.05], [1.52, 0.1, 0.13, 0.085, 0.05], [1.52, 0.2, 0.09, 0.15, 0.05], [1.52, 0.24, 0.05, 0.13, 0.03]], 12);
  figLoft(mb, PART.BELT, O, 0, [[1.237, 0.07, 0.297, 0.3, 0.348], [1.234, 0.15, 0.297, 0.305, 0.353]], 14);
  // bridle: noseband, browband, cheek pieces
  for (const [t, d] of [[53, 32.5], [12, 32]]) figLoft(mb, PART.BELT, O, 0, [t, t + 3].map(u => { const c = d * 0.42; return [...headAt(u, c), t > 30 ? 0.072 : 0.097, c * HU + 0.006, (d - c) * HU + 0.004] as Slice; }), 12);
  const line = (part: number, pts: Vec3[], r: number) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = mb.count, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[1], d[2]) || 1, u = [0, d[2] / l * r, -d[1] / l * r]; // a flat strap on edge
    const nx = Math.sign(a[0] + b[0]) || 1; for (const q of [a, b]) for (const e of [-1, 1]) mb.vertex(q[0], q[1] + u[1] * e, q[2] + u[2] * e, nx, 0, 0, part, 0, 0, 0); mb.tri(m, m + 1, m + 2); mb.tri(m + 2, m + 1, m + 3); } };
  for (const e of [-1, 1]) {
const h = (t: number, back: number, x: number): Vec3 => [x * e, ...headAt(t, back)];
    line(PART.BELT, [h(8, 22, 0.092), h(28, 24, 0.106), h(50, 20, 0.078), h(67, 15, 0.06)], 0.01);
    if (ridden) line(PART.BELT, [h(67, 15, 0.062), [0.1 * e, 1.57, 1.05], [0.14 * e, 1.68, 0.75], [0.055 * e, 1.845, 0.31]], 0.011);
  }
  return mb;
}

/** a spoked wheel at x, turning on its own axle (its pivot; see animal() in FIG_VS): felloes in the carriage's colour, an iron tyre */
function gunWheel(mb: MeshBuilder, x: number, R: number, spokes: number, near: boolean) {
  const seg = near ? 28 : 12, pv: Vec3 = [x, R, 0], w = R * 0.05, inner = R * (near ? 0.86 : 0.82);
  // [part, radius, half-width at one side, at the other, normal across, normal outwards]
  const strips: [number, number, number, number, number, number, number][] = [[PART.IRON, R, R, -w, w, 0, 1], [PART.BODY, inner, inner, w, -w, 0, -1], [PART.BODY, inner, R, w, w, 1, 0], [PART.BODY, R, inner, -w, -w, -1, 0]];
  for (const [part, r0, r1, x0, x1, nx, nr] of strips) {
    const base = mb.count;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const [r, dx] of [[r0, x0], [r1, x1]]) mb.vertex(x + dx, R + c * r, q * r, nx, nr * c, nr * q, part, ...pv); }
    for (let i = 0; i < seg; i++) { const b = base + i * 2; mb.tri(b, b + 1, b + 2); mb.tri(b + 2, b + 1, b + 3); }
  }
  const len = inner - R * 0.1, mid = R * 0.1 + len / 2, k = near ? spokes : spokes / 2;
  for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; figBox(mb, PART.BODY, pv, x, R + Math.cos(a) * mid, Math.sin(a) * mid, w * 1.1, len, R * (near ? 0.055 : 0.09), a, false); }
  figCylX(mb, PART.BODY, x, R, 0, R * 0.15, w * 4); if (near) { figCylX(mb, PART.IRON, x, R, 0, R * 0.1, w * 5.2); }
}

export type GunModel = '9pdr' | '7pdr' | 'armstrong' | 'smoothbore';
interface GunShape { R: number; track: number; axis: number; barrel: Ring[]; trail: number; cheek: number; plate: number; spokes: number }
/** in metres, from the axle: wheel radius, half the track, height of the bore, rings along the barrel, end of the trail, spacing and thickness of the cheeks */
const GUNS: Record<GunModel, GunShape> = {
  '9pdr': { R: 0.76, track: 0.78, axis: 1.08, trail: -2.15, cheek: 0.16, plate: 0.03, spokes: 12, barrel: [[-0.64, 0.05, 0.05], [-0.62, 0.115, 0.115], [-0.5, 0.127, 0.127], [0.08, 0.127, 0.127], [0.12, 0.105, 0.105], [0.45, 0.092, 0.092], [1.1, 0.066, 0.066], [1.14, 0.07, 0.07], [1.18, 0.07, 0.07]] },
  '7pdr': { R: 0.46, track: 0.36, axis: 0.68, trail: -1.35, cheek: 0.105, plate: 0.025, spokes: 10, barrel: [[-0.36, 0.03, 0.03], [-0.34, 0.075, 0.075], [-0.28, 0.08, 0.08], [0.02, 0.08, 0.08], [0.06, 0.068, 0.068], [0.56, 0.052, 0.052], [0.62, 0.056, 0.056]] },
  armstrong: { R: 0.76, track: 0.78, axis: 1.08, trail: -2.15, cheek: 0.17, plate: 0.06, spokes: 12, barrel: [[-0.66, 0.1, 0.1], [-0.5, 0.115, 0.115], [-0.48, 0.135, 0.135], [-0.08, 0.135, 0.135], [-0.06, 0.112, 0.112], [0.28, 0.108, 0.108], [0.3, 0.085, 0.085], [1.22, 0.058, 0.058], [1.25, 0.064, 0.064], [1.29, 0.064, 0.064]] },
  smoothbore: { R: 0.7, track: 0.72, axis: 1.0, trail: -1.95, cheek: 0.165, plate: 0.08, spokes: 12, barrel: [[-0.58, 0.05, 0.05], [-0.56, 0.135, 0.135], [-0.52, 0.14, 0.14], [-0.5, 0.125, 0.125], [-0.1, 0.116, 0.116], [-0.09, 0.125, 0.125], [-0.06, 0.125, 0.125], [-0.05, 0.108, 0.108], [0.3, 0.1, 0.1], [0.31, 0.108, 0.108], [0.34, 0.108, 0.108], [0.35, 0.094, 0.094], [0.88, 0.076, 0.076], [0.96, 0.1, 0.1], [1.0, 0.09, 0.09]] },
};

/** a gun on its carriage, in action: +z to the muzzle, the trail on the ground behind */
export function buildGun(model: GunModel = '9pdr', near = true, only: 'all' | 'barrel' | 'carriage' = 'all'): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE), O: Vec3 = [0, 0, 0], g = GUNS[model], P = PART, small = model === '7pdr', k = small ? 0.6 : 1;
  const up = 0.05, tilt = Math.PI / 2 - up, at = (z: number, y = 0): Vec3 => [0, g.axis + z * Math.sin(up) + y, z * Math.cos(up)];
  const muzzle = g.barrel[g.barrel.length - 1], breech = g.barrel[0][0];
  if (only !== 'carriage') {
  figTube(mb, P.METAL, O, at(0), near ? g.barrel : g.barrel.filter((_, i) => i % 2 === 1 || i === g.barrel.length - 1), near ? 16 : 7, tilt);
  figTube(mb, P.DARK, O, at(0), [[muzzle[0] - 0.01, muzzle[1] * 0.6, muzzle[1] * 0.6], [muzzle[0] + 0.002, muzzle[1] * 0.6, muzzle[1] * 0.6]], near ? 12 : 6, tilt); // the bore
  figCylX(mb, P.METAL, 0, g.axis, 0, 0.045 * k, (g.cheek + g.plate) * 2.1); // trunnions
  if (near && small) { figBall(mb, P.METAL, O, at(breech - 0.05 * k), 0.045 * k, 0.045 * k, 0.05 * k, 9, 6); const F = at(muzzle[0] - 0.06, muzzle[1] + 0.012); figBox(mb, P.IRON, O, 0, F[1], F[2], 0.01, 0.025, 0.02); } // cascabel, foresight
  }
  if (only === 'barrel') return mb;
  for (const x of [-g.track, g.track]) gunWheel(mb, x, g.R, g.spokes, near);
  figBox(mb, P.BODY, O, 0, g.R, 0, g.track * 2 - 0.1, 0.1 * k, 0.11 * k); // axletree
  // cheeks, and the trail running down from them to the ground
  const y0 = g.axis - 0.17 * k, z0 = -0.12 * k, y1 = 0.09, z1 = g.trail, l = Math.hypot(y0 - y1, z0 - z1), a = -Math.atan2(y0 - y1, z0 - z1), wood = g.plate > 0.05;
  for (const e of [-1, 1]) {
    figBox(mb, P.BODY, O, e * g.cheek, g.axis - 0.15 * k, -0.06 * k, g.plate, 0.32 * k, 0.62 * k, 0.06);
    figBox(mb, P.BODY, O, e * (g.cheek - (wood ? 0.02 : 0.03)), (y0 + y1) / 2, (z0 + z1) / 2, g.plate, 0.17 * k, l, a);
    if (near) figBox(mb, P.IRON, O, e * g.cheek, g.axis + 0.035 * k, 0, g.plate * 1.25, 0.045 * k, 0.17 * k); // cap-squares over the trunnions
  }
  if (!near) return mb;
  for (const f of [0.35, 0.68]) figBox(mb, P.BODY, O, 0, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f, g.cheek * 1.8, 0.09 * k, 0.09 * k, a); // transoms
  figBox(mb, P.BODY, O, 0, y1 + 0.02, z1 + 0.05, g.cheek * 2, 0.15 * k, 0.24 * k, a);
  figBox(mb, P.IRON, O, 0, y1 + 0.0, z1 - 0.13 * k, 0.05, 0.05, 0.2 * k); // trail eye
  for (const e of [-1, 1]) figBox(mb, P.IRON, O, e * (g.cheek + 0.05), y1 + 0.17 * k, z1 + 0.28 * k, 0.02, 0.03, 0.3 * k, a); // lifting handles
  figTube(mb, P.WOOD, O, [0, y1 + 0.09, z1 - 0.02], [[0, 0.025 * k, 0.025 * k], [0.95 * k, 0.018 * k, 0.018 * k]], 6, 0.75 - Math.PI / 2 - 0.35); // handspike
  figTube(mb, P.IRON, O, [0, g.axis - 0.42 * k, breech * 0.72], [[0, 0.022 * k, 0.022 * k], [0.34 * k, 0.022 * k, 0.022 * k]], 7); // elevating screw
  figBox(mb, P.IRON, O, 0, g.axis - 0.33 * k, breech * 0.72, 0.17 * k, 0.018, 0.03);
  if (!small) {
    // sponge and rammer slung along the trail, a bucket under the axle
    const [sy, sz] = [y0 - 0.12, z0 - 0.3], x = g.cheek + 0.07;
    figTube(mb, P.WOOD, O, [x, sy, sz], [[-1.55, 0.016, 0.016], [0.45, 0.016, 0.016]], 6, Math.PI / 2 + a);
    figTube(mb, P.GREY, O, [x, sy, sz], [[0.45, 0.05, 0.05], [0.66, 0.05, 0.05]], 8, Math.PI / 2 + a);
    figTube(mb, P.DARK, O, [-0.42, 0.3, -0.1], [[0, 0.09, 0.09], [0.24, 0.12, 0.12]], 10); figBox(mb, P.IRON, O, -0.42, 0.62, -0.1, 0.012, 0.18, 0.012);
  }
  if (model === '9pdr') for (const e of [-1, 1]) { // axletree boxes, with the gunners' seats and their guard irons
    figBox(mb, P.BODY, O, e * 0.46, 0.94, 0.02, 0.36, 0.24, 0.3); figBox(mb, P.LEATHER, O, e * 0.46, 1.075, 0.02, 0.37, 0.03, 0.31);
    figBox(mb, P.IRON, O, e * 0.635, 1.15, 0.02, 0.014, 0.12, 0.26);
  }
  if (small) return mb;
  const B = at(breech);
  if (model === 'armstrong') {
    // the breech screw with its tapping lever, and the vent-piece in its slot on top
    figTube(mb, P.IRON, O, B, [[-0.16, 0.055, 0.055], [-0.14, 0.085, 0.085], [-0.05, 0.085, 0.085], [-0.03, 0.06, 0.06], [0.02, 0.06, 0.06]], 12, tilt);
    figBox(mb, P.IRON, O, 0, B[1], B[2] - 0.12, 0.44, 0.03, 0.03); for (const e of [-1, 1]) figBall(mb, P.IRON, O, [e * 0.22, B[1], B[2] - 0.12], 0.03, 0.03, 0.03, 7, 5);
    const V = at(-0.4, 0.13); figBox(mb, P.IRON, O, 0, V[1], V[2], 0.1, 0.09, 0.11); figBox(mb, P.IRON, O, 0, V[1] + 0.07, V[2], 0.15, 0.02, 0.02);
  } else {
    figBall(mb, P.METAL, O, at(breech - 0.05 * k), 0.045 * k, 0.045 * k, 0.05 * k, 9, 6); // cascabel
    if (model === 'smoothbore') for (const e of [-1, 1]) { const D = at(0.06, 0.135); figBox(mb, P.METAL, O, e * 0.05, D[1], D[2], 0.022, 0.03, 0.2); for (const z of [-0.09, 0.09]) figBox(mb, P.METAL, O, e * 0.05, D[1] - 0.02, D[2] + z, 0.022, 0.05, 0.025); } // dolphins
  }
  const F = at(muzzle[0] - 0.06, muzzle[1] + 0.012); figBox(mb, P.IRON, O, 0, F[1], F[2], 0.01, 0.025, 0.02); // foresight
  return mb;
}

/** the limber: a two-wheeled cart with ammunition boxes and the gunners' seat, its pole running forward between the
 *  wheel horses, a hook behind for the trail. +z is forwards; the axle is at the origin */
export function buildLimber(near = true): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE), O: Vec3 = [0, 0, 0], P = PART, R = 0.76;
  for (const x of [-0.78, 0.78]) gunWheel(mb, x, R, 12, near);
  figBox(mb, P.BODY, O, 0, R, 0, 1.46, 0.1, 0.11);
  figBox(mb, P.BODY, O, 0, 0.88, 0.05, 1.2, 0.05, 0.85); // platform
  for (const e of [-1, 1]) figBox(mb, P.BODY, O, e * 0.31, 1.1, 0, 0.56, 0.38, 0.5);
  figBox(mb, P.BODY, O, 0, 0.84, 1.95, 0.075, 0.075, 3.1); // pole
  figBox(mb, P.IRON, O, 0, 0.7, -0.5, 0.05, 0.06, 0.5, -0.3); // hook
  if (!near) return mb;
  for (const e of [-1, 1]) {
    figBox(mb, P.LEATHER, O, e * 0.31, 1.305, 0, 0.57, 0.03, 0.51); figBox(mb, P.IRON, O, e * 0.6, 1.4, 0, 0.015, 0.16, 0.4);
    figBox(mb, P.IRON, O, e * 0.31, 1.12, 0.255, 0.06, 0.1, 0.012);
    figBox(mb, P.BODY, O, e * 0.3, 0.83, 0.62, 0.05, 0.05, 0.5);
  }
  figBox(mb, P.BODY, O, 0, 0.84, 0.86, 1.5, 0.06, 0.07); // splinter bar, where the traces hook on
  figBox(mb, P.BODY, O, 0, 0.98, 3.4, 0.9, 0.045, 0.05); // the bar at the pole's end
  figBox(mb, P.GREY, O, 0, 1.12, 0.36, 1.0, 0.16, 0.16); // rolled coats
  return mb;
}

/** a pair of rope traces, 2.9 m long, from a pair of horses back to the next */
export function buildTraces(): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE);
  for (const x of [-0.78, -0.1, 0.1, 0.78]) figBox(mb, PART.LEATHER, [0, 0, 0], x, 1.02, -1.15, 0.018, 0.03, 2.9);
  return mb;
}

/** a litter for the wounded, its poles along z and as high as the bearers' hands; it tilts about its middle (see animal() in FIG_VS) */
export const LITTER_Y = 0.98;
export function buildLitter(near = true): MeshBuilder {
  const mb = new MeshBuilder(FIG_STRIDE), y = LITTER_Y, O: Vec3 = [0, y, 0], P = PART;
  for (const e of [-1, 1]) {
    figBox(mb, P.BODY, O, e * 0.32, y, 0, 0.04, 0.04, 3);
    if (near) for (const z of [-0.88, 0.88]) figBox(mb, P.BODY, O, e * 0.32, y - 0.08, z, 0.035, 0.15, 0.035); // short feet
  }
  for (const z of [-0.92, 0.92]) figBox(mb, P.BODY, O, 0, y - 0.02, z, 0.64, 0.03, 0.04);
  // the bed sags between the poles
  for (const [x, w, a] of [[-0.21, 0.22, 0.04], [0, 0.22, 0.07], [0.21, 0.22, 0.04]]) figBox(mb, P.CANVAS, O, x, y - a, 0, w, 0.02, 1.84);
  return mb;
}

// ---------------- props ----------------
function propBox(mb: MeshBuilder, col: Vec3, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, topCol?: Vec3) {
  boxFaces((p, n) => {
    const base = mb.count;
    const c = n[1] > 0.5 && topCol ? topCol : n[1] < -0.5 ? [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6] : col;
    for (const v of p) mb.vertex(v[0], v[1], v[2], n[0], n[1], n[2], c[0], c[1], c[2]);
    mb.tri(base, base + 1, base + 2); mb.tri(base, base + 2, base + 3);
  }, cx, cy, cz, sx, sy, sz);
}

function propSphere(mb: MeshBuilder, col: Vec3, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, seg = 7, ring = 5, jitter = 0) {
  const base = mb.count;
  for (let j = 0; j <= ring; j++) {
    const v = j / ring, phi = v * Math.PI;
    for (let i = 0; i <= seg; i++) {
      const th = (i / seg) * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(th);
      const k = 1 + (jitter ? (Math.sin(i * 12.9 + j * 7.3) * 0.5) * jitter : 0);
      const shade = 0.85 + 0.15 * ny;
      mb.vertex(cx + nx * rx * k, cy + ny * ry * k, cz + nz * rz * k, nx, ny, nz, col[0] * shade, col[1] * shade, col[2] * shade);
    }
  }
  for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
    const a = base + j * (seg + 1) + i, b = a + seg + 1;
    mb.tri(a, a + 1, b); mb.tri(a + 1, b + 1, b);
  }
}

/** unit house: 1×1×1 box (scaled per instance) with a flat parapet roof */
export function buildHouse(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  const mud: Vec3 = [0.68, 0.56, 0.42], roof: Vec3 = [0.6, 0.5, 0.38];
  propBox(mb, mud, 0, 0.5, 0, 1, 1, 1, roof);
  propBox(mb, [0.62, 0.5, 0.37], 0, 1.04, 0.48, 1, 0.08, 0.04);
  propBox(mb, [0.62, 0.5, 0.37], 0, 1.04, -0.48, 1, 0.08, 0.04);
  propBox(mb, [0.62, 0.5, 0.37], 0.48, 1.04, 0, 0.04, 0.08, 1);
  propBox(mb, [0.62, 0.5, 0.37], -0.48, 1.04, 0, 0.04, 0.08, 1);
  propBox(mb, [0.2, 0.15, 0.1], 0, 0.3, 0.505, 0.15, 0.45, 0.01);
  return mb;
}
export function buildWall(col: Vec3 = [0.66, 0.55, 0.42]): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  propBox(mb, col, 0, 0.5, 0, 1, 1, 1, [col[0] * 1.05, col[1] * 1.05, col[2] * 1.05]);
  return mb;
}
export function buildSangar(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  // stacked stones
  for (let i = 0; i < 9; i++) {
    const x = -0.45 + i * 0.112, h = 0.75 + Math.sin(i * 3.1) * 0.2;
    const g = 0.45 + Math.sin(i * 7.7) * 0.05;
    propBox(mb, [g + 0.05, g, g - 0.04], x, h / 2, Math.sin(i * 5.3) * 0.08, 0.13, h, 0.9);
  }
  return mb;
}
/** a ridge tent of the column (kind 0: ~4.4 × 3.2 m, 2.4 m to the ridge) or a bell tent (kind 1: ~4.2 m across);
 *  unit size, scaled by the instance */
export function buildTent(kind: 0 | 1): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  const cv: Vec3 = [0.9, 0.87, 0.78];
  if (kind === 1) {
    propCone(mb, cv, 0, 0, 0.32, 1, 0.5, 12, 0);
    propCyl(mb, [0.86, 0.83, 0.74], 0, 0, 0, 0, 0.33, 0, 0.5, 0.5, 12);
    propCyl(mb, [0.35, 0.28, 0.2], 0, 0.95, 0, 0, 1.12, 0, 0.012, 0.01, 4);
    return mb;
  }
  // two sloping roof planes, two gable ends, a low wall-flap
  const L = 0.5, W = 0.5, wall = 0.22;
  // the roof's normals are tilted towards the sky so the shaded slope reads as sunlit canvas in shadow, not slate
  const nrm = Math.hypot(1 - wall, W); const ny0 = W / nrm + 0.9, nz0 = (1 - wall) / nrm, nl = Math.hypot(ny0, nz0); const ny = ny0 / nl, nz = nz0 / nl;
  for (const sg of [1, -1]) {
    const b = mb.count, sh = sg > 0 ? 1 : 0.82;
    const c: Vec3 = [cv[0] * sh, cv[1] * sh, cv[2] * sh];
    mb.vertex(-L, wall, sg * W, 0, ny, sg * nz, ...c); mb.vertex(L, wall, sg * W, 0, ny, sg * nz, ...c);
    mb.vertex(L, 1, 0, 0, ny, sg * nz, ...c); mb.vertex(-L, 1, 0, 0, ny, sg * nz, ...c);
    if (sg > 0) { mb.tri(b, b + 1, b + 2); mb.tri(b, b + 2, b + 3); } else { mb.tri(b, b + 2, b + 1); mb.tri(b, b + 3, b + 2); }
    propBox(mb, [0.8, 0.77, 0.68], 0, wall / 2, sg * W, L * 2, wall, 0.01);
  }
  for (const sx of [1, -1]) {
    const b = mb.count, c: Vec3 = [0.84, 0.81, 0.72];
    mb.vertex(sx * L, 0, -W, sx, 0, 0, ...c); mb.vertex(sx * L, 0, W, sx, 0, 0, ...c);
    mb.vertex(sx * L, wall, W, sx, 0, 0, ...c); mb.vertex(sx * L, 1, 0, sx, 0, 0, ...c); mb.vertex(sx * L, wall, -W, sx, 0, 0, ...c);
    if (sx > 0) { mb.tri(b, b + 1, b + 2); mb.tri(b, b + 2, b + 3); mb.tri(b, b + 3, b + 4); }
    else { mb.tri(b, b + 2, b + 1); mb.tri(b, b + 3, b + 2); mb.tri(b, b + 4, b + 3); }
  }
  // the door flap, darker, on one gable
  propBox(mb, [0.3, 0.26, 0.2], L + 0.005, 0.3, 0, 0.01, 0.55, 0.22);
  return mb;
}
export function buildRock(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  propSphere(mb, [0.5, 0.46, 0.41], 0, 0.3, 0, 0.6, 0.45, 0.5, 6, 4, 0.5);
  return mb;
}
/** a tapered post from (x0, y0, z0) to (x1, y1, z1), radius r0 at the foot and r1 at the top */
function propCyl(mb: MeshBuilder, col: Vec3, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number, seg = 5) {
  const base = mb.count;
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
  const ax = dx / L, ay = dy / L, az = dz / L;
  // two axes across the post
  let ux = -az, uy = 0, uz = ax; let ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-3) { ux = 1; uy = 0; uz = 0; ul = 1; }
  ux /= ul; uy /= ul; uz /= ul;
  const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
    const nx = ux * c + vx * sn, ny = uy * c + vy * sn, nz = uz * c + vz * sn;
    mb.vertex(x0 + nx * r0, y0 + ny * r0, z0 + nz * r0, nx, ny, nz, col[0] * 0.85, col[1] * 0.85, col[2] * 0.85);
    mb.vertex(x1 + nx * r1, y1 + ny * r1, z1 + nz * r1, nx, ny, nz, col[0], col[1], col[2]);
  }
  for (let i = 0; i < seg; i++) { const a = base + i * 2; mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); }
}
/** an open cone (a tier of pine boughs): base ring of radius r at y0, apex at y1, the rim drooping a little */
function propCone(mb: MeshBuilder, col: Vec3, cx: number, cz: number, y0: number, y1: number, r: number, seg = 7, jitter = 0.12) {
  const base = mb.count, h = y1 - y0, k = r / Math.hypot(r, h);
  mb.vertex(cx, y1, cz, 0, 1, 0, col[0] * 1.08, col[1] * 1.08, col[2] * 1.08);
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2, j = 1 + Math.sin(i * 5.7 + y0 * 9) * jitter;
    const nx = Math.cos(th) * (h / Math.hypot(r, h)), nz = Math.sin(th) * (h / Math.hypot(r, h));
    mb.vertex(cx + Math.cos(th) * r * j, y0 - 0.03 * j, cz + Math.sin(th) * r * j, nx, k, nz, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8);
  }
  for (let i = 0; i < seg; i++) mb.tri(base, base + 2 + i, base + 1 + i);
  // the underside, darker
  const ub = mb.count;
  mb.vertex(cx, y0 + h * 0.25, cz, 0, -1, 0, col[0] * 0.45, col[1] * 0.45, col[2] * 0.45);
  for (let i = 0; i <= seg; i++) { const th = (i / seg) * Math.PI * 2, j = 1 + Math.sin(i * 5.7 + y0 * 9) * jitter; mb.vertex(cx + Math.cos(th) * r * j, y0 - 0.03 * j, cz + Math.sin(th) * r * j, 0, -1, 0, col[0] * 0.5, col[1] * 0.5, col[2] * 0.5); }
  for (let i = 0; i < seg; i++) mb.tri(ub, ub + 1 + i, ub + 2 + i);
}

/** a broad-leaved tree in winter: trunk, limbs and the finer branches, no leaves (same unit box as buildSpecies) */
export function buildBare(sp: TreeSpecies): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  const bark: Vec3 = sp === 'chinar' ? [0.62, 0.58, 0.5] : sp === 'poplar' ? [0.55, 0.53, 0.46] : sp === 'walnut' ? [0.42, 0.38, 0.33] : sp === 'tamarisk' ? [0.42, 0.3, 0.25] : [0.36, 0.28, 0.21];
  const twig: Vec3 = [bark[0] * 0.8, bark[1] * 0.78, bark[2] * 0.78];
  // shape: where the trunk forks, how far the limbs spread and how high they reach, how many
  const S: Record<string, [number, number, number, number, number]> = {
    chinar: [0.36, 0.42, 0.95, 7, 0.06], walnut: [0.45, 0.4, 0.95, 6, 0.055], mulberry: [0.32, 0.4, 0.85, 7, 0.06],
    poplar: [0.2, 0.14, 1.0, 9, 0.05], willow: [0.42, 0.42, 0.8, 9, 0.06], fruit: [0.28, 0.36, 0.82, 6, 0.05], tamarisk: [0.08, 0.3, 0.9, 7, 0.03],
  };
  const [fork, spread, top, n, tr] = S[sp] ?? S.mulberry;
  propCyl(mb, bark, 0, 0, 0, sp === 'willow' ? 0.08 : 0, fork, 0, tr, tr * 0.8, 6);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + Math.sin(i * 3.1) * 0.4;
    const reach = spread * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    const up = sp === 'poplar' ? fork + (top - fork) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7))) : top * (0.7 + 0.3 * Math.abs(Math.cos(i * 1.9)));
    const mx = Math.cos(a) * reach * 0.55, mz = Math.sin(a) * reach * 0.55, my = fork + (up - fork) * 0.5;
    const ex = Math.cos(a) * reach, ez = Math.sin(a) * reach;
    const x0 = sp === 'willow' ? 0.08 : 0, y0 = fork - 0.03;
    propCyl(mb, bark, x0, y0, 0, mx, my, mz, tr * 0.55, tr * 0.35, 5);
    propCyl(mb, twig, mx, my, mz, ex, up, ez, tr * 0.35, tr * 0.12, 4);
    // two finer branches off each limb
    for (const s of [-1, 1]) {
      const b = a + s * 0.5, bx = mx + Math.cos(b) * reach * 0.4, bz = mz + Math.sin(b) * reach * 0.4;
      const by = sp === 'willow' ? my + 0.05 : my + (up - my) * 0.8;
      propCyl(mb, twig, mx, my, mz, bx, by, bz, tr * 0.2, tr * 0.08, 3);
      // willow wands hang down from the ends
      if (sp === 'willow') propCyl(mb, [0.5, 0.42, 0.2], bx, by, bz, bx * 1.1, by - 0.35, bz * 1.1, tr * 0.08, tr * 0.05, 3);
    }
  }
  return mb;
}

// Trees of Afghanistan and the frontier (owner, 2026-12-09: authentic Afghan trees only). Each is drawn in a unit
// box (height 1, crown radius about 0.45) and scaled per instance to the tree's height and spread.
export type TreeSpecies = 'chinar' | 'walnut' | 'mulberry' | 'poplar' | 'willow' | 'fruit' | 'tamarisk' | 'pine' | 'oak' | 'olive';
const BARK: Vec3 = [0.33, 0.25, 0.17];
/** one mass of a tree's crown: its middle, half-widths, colour and roughness (a cone for a tier of a pine) */
export interface Canopy { col: Vec3; x: number; y: number; z: number; rx: number; ry: number; rz: number; jitter: number; cone?: boolean }
/** the trunk and branches are built here; the masses of the crown are handed back, to be clothed in foliage.ts */
export function buildSpecies(sp: TreeSpecies, canopy: Canopy[]): MeshBuilder {
  const ball = (col: Vec3, x: number, y: number, z: number, rx: number, ry: number, rz: number, _seg: number, _ring: number, jitter: number) => canopy.push({ col, x, y, z, rx, ry, rz, jitter });
  const mb = new MeshBuilder(PROP_STRIDE);
  switch (sp) {
    case 'chinar': { // oriental plane: pale mottled trunk forking low into a great broad dome
      const bark: Vec3 = [0.62, 0.58, 0.5], leaf: Vec3 = [0.3, 0.42, 0.17];
      propCyl(mb, bark, 0, 0, 0, 0, 0.38, 0, 0.07, 0.055);
      propCyl(mb, bark, 0, 0.36, 0, -0.17, 0.62, 0.05, 0.045, 0.025);
      propCyl(mb, bark, 0, 0.36, 0, 0.16, 0.6, -0.06, 0.045, 0.025);
      ball(leaf, 0, 0.7, 0, 0.47, 0.26, 0.45, 8, 5, 0.3);
      ball([leaf[0] * 1.1, leaf[1] * 1.08, leaf[2]], -0.2, 0.62, 0.12, 0.27, 0.2, 0.27, 6, 4, 0.35);
      ball([leaf[0] * 0.9, leaf[1] * 0.92, leaf[2]], 0.22, 0.6, -0.1, 0.27, 0.19, 0.27, 6, 4, 0.35);
      break;
    }
    case 'walnut': { // dark trunk, a high, round, open crown
      const leaf: Vec3 = [0.27, 0.38, 0.16];
      propCyl(mb, [0.3, 0.25, 0.2], 0, 0, 0, 0, 0.45, 0, 0.06, 0.045);
      ball(leaf, 0, 0.7, 0, 0.44, 0.3, 0.44, 8, 5, 0.25);
      ball([leaf[0] * 1.1, leaf[1] * 1.1, leaf[2]], 0.12, 0.86, 0.08, 0.26, 0.15, 0.26, 6, 4, 0.3);
      break;
    }
    case 'mulberry': { // short stout trunk, low dense rounded crown, often pollarded by the fields
      const leaf: Vec3 = [0.33, 0.45, 0.18];
      propCyl(mb, [0.36, 0.28, 0.2], 0, 0, 0, 0.02, 0.32, 0, 0.07, 0.06);
      ball(leaf, 0, 0.6, 0, 0.45, 0.36, 0.45, 8, 5, 0.28);
      ball([leaf[0] * 0.9, leaf[1] * 0.9, leaf[2]], -0.15, 0.48, -0.15, 0.25, 0.2, 0.25, 6, 4, 0.3);
      break;
    }
    case 'poplar': { // tall narrow column of pale, silvery green on a slender trunk
      const leaf: Vec3 = [0.4, 0.5, 0.26];
      propCyl(mb, [0.55, 0.52, 0.44], 0, 0, 0, 0, 0.25, 0, 0.06, 0.05);
      ball(leaf, 0, 0.56, 0, 0.3, 0.38, 0.3, 7, 6, 0.18);
      ball([leaf[0] * 1.08, leaf[1] * 1.06, leaf[2]], 0, 0.85, 0, 0.18, 0.16, 0.18, 6, 4, 0.2);
      break;
    }
    case 'willow': { // leaning trunk, crown drooping almost to the ground, yellow-green
      const leaf: Vec3 = [0.42, 0.5, 0.2];
      propCyl(mb, BARK, 0, 0, 0, 0.1, 0.45, 0.04, 0.07, 0.05);
      ball(leaf, 0.08, 0.62, 0.02, 0.46, 0.3, 0.46, 8, 5, 0.2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ball([leaf[0] * 0.92, leaf[1] * 0.95, leaf[2]], 0.08 + Math.cos(a) * 0.34, 0.38, 0.02 + Math.sin(a) * 0.34, 0.14, 0.26, 0.14, 5, 3, 0.2); }
      break;
    }
    case 'fruit': { // orchard tree (apricot, almond, pomegranate): short trunk, low spreading open crown
      const leaf: Vec3 = [0.34, 0.44, 0.19];
      propCyl(mb, BARK, 0, 0, 0, 0, 0.3, 0, 0.06, 0.05);
      propCyl(mb, BARK, 0, 0.28, 0, -0.2, 0.5, 0.06, 0.035, 0.02);
      propCyl(mb, BARK, 0, 0.28, 0, 0.2, 0.48, -0.04, 0.035, 0.02);
      ball(leaf, -0.18, 0.62, 0.06, 0.3, 0.24, 0.3, 6, 4, 0.35);
      ball([leaf[0] * 1.08, leaf[1] * 1.05, leaf[2]], 0.18, 0.6, -0.04, 0.3, 0.23, 0.3, 6, 4, 0.35);
      break;
    }
    case 'tamarisk': { // tamarisk of the dry stream beds: several thin stems, feathery grey-green plumes
      const leaf: Vec3 = [0.44, 0.48, 0.36];
      for (const [x, z] of [[-0.12, 0.05], [0.1, -0.08], [0.02, 0.12]]) propCyl(mb, [0.4, 0.3, 0.24], x * 0.3, 0, z * 0.3, x, 0.55, z, 0.03, 0.015, 4);
      ball(leaf, -0.15, 0.68, 0.08, 0.26, 0.3, 0.26, 6, 4, 0.45);
      ball([leaf[0] * 1.06, leaf[1] * 1.04, leaf[2] * 1.05], 0.16, 0.64, -0.1, 0.24, 0.28, 0.24, 6, 4, 0.45);
      ball([leaf[0] * 0.92, leaf[1] * 0.94, leaf[2]], 0.02, 0.8, 0.14, 0.2, 0.2, 0.2, 6, 4, 0.45);
      break;
    }
    case 'pine': { // blue pine of the Kurram and Safed Koh: a straight bole under tiers of drooping boughs
      const leaf: Vec3 = [0.2, 0.32, 0.24];
      propCyl(mb, [0.34, 0.24, 0.17], 0, 0, 0, 0, 0.98, 0, 0.05, 0.015);
      const tiers = [[0.16, 0.5, 0.5], [0.34, 0.66, 0.42], [0.5, 0.8, 0.33], [0.66, 0.92, 0.23], [0.8, 1.02, 0.13]];
      tiers.forEach(([y0, y1, r], i) => canopy.push({ col: [leaf[0] * (1 + i * 0.04), leaf[1] * (1 + i * 0.04), leaf[2]], x: 0, y: (y0 + y1) / 2, z: 0, rx: r, ry: (y1 - y0) / 2, rz: r, jitter: 0.12, cone: true }));
      break;
    }
    case 'oak': { // holm oak of the frontier hills (Quercus baloot): low, gnarled, a dense dark crown
      const leaf: Vec3 = [0.22, 0.3, 0.16];
      propCyl(mb, [0.3, 0.26, 0.2], 0, 0, 0, 0.06, 0.35, 0, 0.07, 0.05);
      ball(leaf, 0.04, 0.62, 0, 0.45, 0.32, 0.4, 7, 5, 0.35);
      ball([leaf[0] * 1.1, leaf[1] * 1.1, leaf[2]], -0.2, 0.5, 0.15, 0.24, 0.2, 0.24, 6, 4, 0.35);
      break;
    }
    case 'olive': { // wild olive (Olea ferruginea) of the lower Khyber hills: twisted trunk, grey-green crown
      const leaf: Vec3 = [0.38, 0.42, 0.28];
      propCyl(mb, [0.38, 0.33, 0.27], 0, 0, 0, -0.08, 0.3, 0.04, 0.07, 0.05);
      propCyl(mb, [0.38, 0.33, 0.27], -0.08, 0.3, 0.04, 0.06, 0.48, -0.02, 0.05, 0.035);
      ball(leaf, 0, 0.66, 0, 0.44, 0.27, 0.42, 7, 5, 0.4);
      break;
    }
  }
  return mb;
}

/** rock shapes: 0 a rounded boulder, 1 an angular block, 2 a flat slab, 3 a tall split stone */
export function buildRockShape(k: number): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  const c: Vec3 = [0.5, 0.46, 0.41];
  if (k === 0) propSphere(mb, c, 0, 0.3, 0, 0.6, 0.45, 0.5, 7, 5, 0.45);
  else if (k === 1) propSphere(mb, [0.52, 0.48, 0.42], 0, 0.32, 0, 0.6, 0.5, 0.55, 5, 3, 0.7);
  else if (k === 2) propSphere(mb, [0.48, 0.45, 0.4], 0, 0.2, 0, 0.62, 0.34, 0.55, 6, 4, 0.45);
  else { propSphere(mb, c, -0.12, 0.45, 0, 0.32, 0.6, 0.38, 5, 4, 0.5); propSphere(mb, [0.46, 0.43, 0.38], 0.25, 0.3, 0.05, 0.3, 0.42, 0.34, 5, 3, 0.5); }
  return mb;
}

/** a clump of scrub: three or four low bushes together (camel-thorn, wild rose, dwarf palm on the frontier hills) */
export function buildScrubClump(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  propSphere(mb, [0.4, 0.42, 0.25], 0, 0.35, 0, 0.42, 0.36, 0.42, 6, 4, 0.5);
  propSphere(mb, [0.46, 0.45, 0.28], 0.45, 0.22, 0.2, 0.28, 0.24, 0.28, 5, 3, 0.5);
  propSphere(mb, [0.37, 0.4, 0.24], -0.35, 0.2, 0.3, 0.26, 0.2, 0.26, 5, 3, 0.5);
  propSphere(mb, [0.44, 0.43, 0.3], 0.1, 0.16, -0.45, 0.22, 0.17, 0.22, 5, 3, 0.5);
  return mb;
}

/** a standard's pole, 1 m tall (scaled per instance), with a brass finial */
export function buildPole(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  propBox(mb, [0.36, 0.27, 0.17], 0, 0.5, 0, 0.06, 1, 0.06);
  propBox(mb, [0.85, 0.68, 0.3], 0, 1.01, 0, 0.11, 0.035, 0.11);
  return mb;
}
export function buildFlag(): MeshBuilder {
  const mb = new MeshBuilder(PROP_STRIDE);
  propBox(mb, [0.35, 0.28, 0.2], 0, 4, 0, 0.1, 8, 0.1);
  propBox(mb, [1, 1, 1], 0.9, 7.2, 0, 1.7, 1.1, 0.05);
  return mb;
}
