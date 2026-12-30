// "The Khyber Pass" — a FICTIONAL defile in the spirit of Ali Masjid (November 1878): the valley narrows from the
// south to a gorge under a steep hill, the end of a spur of the western heights, with an old fort on it, opposite the end of a long ridge; beyond the
// gorge it opens again. A hidden valley behind the western heights turns the fort. North is -z; the British enter
// from the south edge. Rebuilt 2026-12-22 as one mountain mass cut by valleys and worn by water.
import { Terrain, Ground } from '../terrain/terrain';
import { Rng, fbm, ridged } from '../core/rng';
import { smoothstep, clamp } from '../core/math';
import type { MapResult, Landmark } from './types';
import { addRockFields, addHillTrees, pickSp } from '../terrain/flora';
import { erode } from '../terrain/erosion';
import { segDist, carvePath, smax, streamBeds, routeTrack, layTrack, levelTo } from '../terrain/tracks';
import { addFieldPatchwork, placeQalas, DEFAULT_FEATURES, type FeatureOptions } from '../terrain/features';

export const MAP_W = 1600, MAP_D = 1200, MAP_RES = 4;
const SEED = 1879;

export const valleyCenter = (z: number) => 70 * Math.sin(z / 260) + 25 * Math.sin(z / 97) - 40;
/** half-width of the valley floor: broad in the south, a gorge from about z -390 to -200, open again to the north */
export const valleyHalfWidth = (z: number) => 32 + 122 * smoothstep(-215, 30, z) + 66 * smoothstep(-385, -480, z) + 18 * Math.sin(z / 150) * smoothstep(0, 120, z);
const floorH = (z: number) => 20 + ((600 - z) / 1200) * 55;
const trackX0 = (z: number) => valleyCenter(z) + 4 + 11 * Math.sin(z / 70) * smoothstep(40, 110, valleyHalfWidth(z));
/** the road up the valley; by the hamlet it keeps to the west, clear of the houses (owner, 2026-12-09) */
export const trackX = (z: number) => { const x = trackX0(z), k = smoothstep(10, 50, z) * smoothstep(170, 120, z); return x - Math.max(0, x + 10) * k; };
/** the Khyber stream: beside the road, close under the west wall in the gorge */
const nalaX = (z: number) => { const w = valleyHalfWidth(z); return valleyCenter(z) - Math.min(38, w * 0.55) + 10 * Math.sin(z / 50) * smoothstep(40, 100, w); };

const GUN_HILL = { x: 115, z: 300 };
const VILLAGE = { x: 52, z: 72 };
/** the old ruined fort on its steep hill at the west side of the gorge (Ali Masjid stood so) */
export const FORT = { x: -222, z: -318 };
const WEST = { x: -335, z: 45 };
const FORT_H = 84; // above the road
const FORT_TOP = floorH(-318) + FORT_H;

/** side valleys: points [x, z, height of the floor above the main valley's at its mouth], half-width of the floor */
interface Side { pts: [number, number, number][]; w: number; bank: number }
const FLANK_COL = { x: -455, z: -40 };
const SIDES: Side[] = [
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
  { pts: [[-160, 470, 29], [-300, 440, 50], [-440, 400, 90], [-590, 330, 160]], w: 10, bank: 0.7 },
];

/** crest of the principal ridge, found on the finished ground when the map is built (tip in the west, rising east) */
let CREST: { x: number; z: number }[] = [{ x: 20, z: -230 }, { x: 330, z: -240 }];
/** a point on the crest, s = 0 at the tip above the gorge to 1 where the ridge joins the mountains */
export function ridgePoint(s: number) {
  const f = clamp(s, 0, 1) * (CREST.length - 1), i = Math.min(CREST.length - 2, Math.floor(f)), k = f - i;
  return { x: CREST[i].x + (CREST[i + 1].x - CREST[i].x) * k, z: CREST[i].z + (CREST[i + 1].z - CREST[i].z) * k };
}

/** the valley floor: falling south, and gently in from both sides to the stream so the side streams come in to it */
const floorDip = (x: number, z: number, w: number) => floorH(z) + 0.028 * Math.min(Math.abs(x - nalaX(z)), 1.5 * w);

/** the mountain mass the valleys are cut into */
function massif(x: number, z: number) {
  const d = Math.abs(x - valleyCenter(z));
  return floorH(z) + 105 + 190 * smoothstep(120, 700, d) + fbm(x / 260, z / 260, SEED) * 70 + (ridged(x / 190, z / 190, SEED + 5) - 0.4) * 60;
}
/**
 * The big forms: the height is the mass, or the bank of the nearest valley if that is lower, so ridges and spurs are
 * what is left between valleys rather than lumps laid on the ground.
 */
function rawHeight(x: number, z: number): number {
  let h = massif(x, z);
  // banks are broken by spurs, and steepen towards the gorge
  const wx = x + fbm(x / 110, z / 110, SEED + 41, 2) * 36, wz = z + fbm(x / 110, z / 110, SEED + 42, 2) * 36;
  const c = valleyCenter(z), d = Math.abs(wx - c), w = valleyHalfWidth(z);
  const gorge = smoothstep(80, 36, w), e = Math.max(0, d - w);
  const spurs = (ridged(wz / 85, d / 300, SEED + 43, 3) - 0.4) * 34 * smoothstep(15, 110, e);
  const main = floorDip(x, z, w) + (0.5 + 0.5 * gorge) * e + 0.0006 * e * e + spurs * (1 - 0.6 * gorge);
  h = -smax(-h, -main, 8);
  for (const v of SIDES) {
    let best = Infinity, fl = 0;
    for (let k = 0; k + 1 < v.pts.length; k++) {
      const a = v.pts[k], b = v.pts[k + 1], r = segDist(wx, wz, { x: a[0], z: a[1] }, { x: b[0], z: b[1] });
      if (r.d < best) { best = r.d; fl = a[2] + (b[2] - a[2]) * r.t; }
    }
    if (best > 420) continue;
    const q = Math.max(0, best - v.w), rib = (ridged(x / 75, z / 75, SEED + 44, 2) - 0.4) * 18 * smoothstep(20, 90, q);
    h = -smax(-h, -(fl + v.bank * q + 0.0006 * q * q + rib), 6);
  }
  // the floor itself lies where the main valley says, never dug below it by a side valley's mouth
  if (d < w) h = Math.max(h, floorDip(x, z, w));
  // the end of the ridge is worn down below the mountains it runs out from: a broad crest a company can hold and climb to
  {
    const k = smoothstep(-75, -35, x) * smoothstep(420, 300, x) * smoothstep(170, 110, Math.abs(z + 235));
    if (k > 0) h += (-smax(-h, -(floorH(-235) + 74 + 0.11 * x + 12 * (fbm(x / 90, z / 90, SEED + 47, 2))), 9) - h) * k;
  }
  // the fort hill: a flat top, steep sides, a cliff over the gorge
  const fx = x - FORT.x, fz = z - FORT.z, fd = Math.hypot(fx * 0.95, fz * 0.8) + fbm(x / 28, z / 28, SEED + 45, 2) * 5;
  // (steep over the gorge, easier on the west, towards the hollow behind it: the way up for the garrison and for horse)
  // the neck: the spur's crest from the fort back to the heights, dipping behind it and turning south to join them
  // short of the hidden flank valley further west
  if (x < FORT.x && x > -400 && z > -400 && z < -200) {
    const g0 = segDist(wx, wz, FORT, { x: -318, z: -318 }), g1 = segDist(wx, wz, { x: -318, z: -318 }, { x: -350, z: -235 });
    const n0 = FORT_TOP - 21 * smoothstep(0.2, 0.85, g0.t) - 0.5 * Math.max(0, g0.d - 11), n1 = FORT_TOP - 21 + 26 * g1.t - 0.6 * Math.max(0, g1.d - 9);
    h = smax(h, Math.max(n0, n1), 4);
  }
  const fs = 0.72 - 0.34 * smoothstep(0.35, 0.8, -fx / Math.max(1, Math.hypot(fx, fz)));
  if (fd < 150) h = smax(h, FORT_TOP - fs * Math.max(0, fd - 27) - 0.002 * Math.max(0, fd - 27) ** 2, 1.5);
  // gun knoll: a worn-down outlier of the eastern hills on the valley floor
  const gx = x - GUN_HILL.x, gz = z - GUN_HILL.z;
  h += 20 * Math.exp(-(((gx - 0.3 * gz) / 58) ** 2) - ((gz / 44) ** 2)) * (1 + 0.25 * fbm(x / 30, z / 30, SEED + 46, 2) * smoothstep(12, 40, Math.hypot(gx, gz)));
  return h + fbm(x / 40, z / 40, SEED + 9, 3) * (0.3 + 1.6 * smoothstep(4, 40, h - floorH(z)));
}

/** how easily the ground wears by where it is: little on the floors of the valleys people use */
function floorWear(x: number, z: number) {
  let k = smoothstep(-6, 24, Math.abs(x - valleyCenter(z)) - valleyHalfWidth(z));
  for (const v of SIDES.slice(0, 3)) for (let i = 0; i + 1 < v.pts.length; i++) {
    const a = v.pts[i], b = v.pts[i + 1]; k = Math.min(k, smoothstep(v.w, v.w + 24, segDist(x, z, { x: a[0], z: a[1] }, { x: b[0], z: b[1] }).d));
  }
  return 0.12 + 0.88 * k;
}

/** the paths laid when the map is built: ridge, fort, flank route (two legs) */
export let PATHS: { x: number; z: number; h: number }[][] = [];

export function buildKhyberMap(feat: FeatureOptions = DEFAULT_FEATURES): MapResult {
  const t = new Terrain(MAP_W, MAP_D, MAP_RES);
  const rng = new Rng(SEED);
  const { nx, nz } = t;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = t.minX + i * MAP_RES, z = t.minZ + j * MAP_RES;
      let h = rawHeight(x, z);
      const nd = Math.abs(x - nalaX(z)); if (nd < 12) h -= 2 * (1 - nd / 12); // a line for the water to find
      t.heights[j * nx + i] = h;
    }
  // the water's work: gullies and spurs on every slope; the fort hill's rock and the village's ground wear little
  const drain = erode(t, {
    iters: 8, k: 0.03, m: 0.5, creep: 0.08,
    // (the valley floors, laid down by water, are cut far less than the hillsides)
    erodibility: (x, z) => floorWear(x, z) * (0.15 + 0.85 * smoothstep(45, 100, Math.hypot(x - FORT.x, z - FORT.z)))
      * (0.1 + 0.9 * smoothstep(60, 120, Math.hypot(x - VILLAGE.x, z - VILLAGE.z))) * (0.2 + 0.8 * smoothstep(40, 90, Math.hypot(x - GUN_HILL.x, z - GUN_HILL.z))),
  });
  const bed = streamBeds(t, drain.area, SEED, 13);
  levelTo(t, VILLAGE.x, VILLAGE.z, 40, 75, t.heightAt(VILLAGE.x, VILLAGE.z));
  levelTo(t, FORT.x, FORT.z, 27, 40, FORT_TOP);
  // a worn shoulder on the crest of the western heights: the lookout tribesmen and picquets stand on (elsewhere it is steep)
  levelTo(t, WEST.x, WEST.z, 20, 46, t.heightAt(WEST.x, WEST.z));

  // the ridge crest: the highest ground between the two valleys, eased, and trodden to a walkable width
  {
    const raw: { x: number; z: number }[] = [];
    for (let x = 0; x <= 320; x += 10) {
      let b = -Infinity, bz = -230;
      for (let z = -330; z <= -140; z += 4) { const h = t.heightAt(x, z) - Math.abs(z + 232) * 0.08; if (h > b) { b = h; bz = z; } }
      raw.push({ x, z: bz });
    }
    let P = raw; for (let it = 0; it < 6; it++) P = P.map((p, i) => i === 0 || i === P.length - 1 ? p : { x: p.x, z: (P[i - 1].z + 2 * p.z + P[i + 1].z) / 4 });
    CREST = P;
    let hs = P.map(p => t.heightAt(p.x, p.z)); for (let it = 0; it < 6; it++) hs = hs.map((h, i) => i === 0 || i === hs.length - 1 ? h : (hs[i - 1] + 2 * h + hs[i + 1]) / 4);
    carvePath(t, P, 10, hs, 16);
  }
  // the battery's platform, forward of the crest line: from the crest itself its own slope hid most of the valley
  const BATTERY = ridgePoint(0.78); BATTERY.z += 18;
  levelTo(t, BATTERY.x, BATTERY.z, 5, 13, t.heightAt(BATTERY.x, BATTERY.z));

  // sheer crags on either side of the valley (owner, 2026-12-09): faces nobody can climb, with a shelf of high
  // ground behind each that can be reached only round the ends; and the cliff of the fort hill over the gorge
  t.addCliff(215, 260, 225, 110, 16);
  t.addCliff(-215, -40, -225, 150, 14);
  t.markSheer(1.05, (x, z) => z > -385 && z < -245 && x > FORT.x + 28 && x < valleyCenter(z) - 20);

  // paths: from the hamlet up the end of the ridge to the crest; from the gorge mouth by the hollow up to the fort's
  // south gate; and the flank route behind the western heights
  const g0 = { x: trackX(-60), z: -60 }, tip = ridgePoint(0.12), gate = { x: FORT.x - 2, z: FORT.z + 24 };
  // the fort's path is cut into the hollow at a steady climb, about 1 in 3, and comes round by the neck to the gate
  let fp = [{ x: -104, z: -193 }, { x: -150, z: -206 }, { x: -200, z: -216 }, { x: -250, z: -238 }, { x: -284, z: -262 }, { x: -291, z: -290 }, { x: -272, z: -308 }, { x: -246, z: -301 }, gate];
  for (let it = 0; it < 2; it++) fp = [fp[0], ...fp.slice(0, -1).flatMap((p, i) => { const q = fp[i + 1]; return [{ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }]; }), gate];
  const run = [0]; for (let i = 1; i < fp.length; i++) run.push(run[i - 1] + Math.hypot(fp[i].x - fp[i - 1].x, fp[i].z - fp[i - 1].z));
  const f0 = t.heightAt(fp[0].x, fp[0].z), fortPath = fp.map((p, i) => ({ ...p, h: f0 + (FORT_TOP - f0) * run[i] / run[run.length - 1] }));
  carvePath(t, fortPath, 4, fortPath.map(p => p.h), 12);
  const paths = [
    routeTrack(t, g0, tip, 0.3), fortPath,
    routeTrack(t, { x: trackX(275), z: 275 }, { x: -270, z: 245 }, 0.26), routeTrack(t, { x: -270, z: 245 }, FLANK_COL, 0.28), routeTrack(t, FLANK_COL, { x: trackX(-470), z: -470 }, 0.26),
  ];
  PATHS = paths;
  const pathCells = new Set(paths.flatMap((p, i) => layTrack(t, p, i < 2 ? 4 : 2.6, i < 2 ? 7 : 5)));

  // ground classification
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = t.minX + i * MAP_RES, z = t.minZ + j * MAP_RES;
      const idx = j * nx + i;
      const sl = t.slopeAt(x, z);
      let g = Ground.Dirt;
      const rough = ridged(x / 30, z / 30, SEED + 21, 2);
      if (sl > 0.9 || (sl > 0.6 && rough > 0.62)) g = Ground.Cliff;
      else if (sl > 0.4 || (sl > 0.22 && rough > 0.7)) g = Ground.Scree;
      else if (sl > 0.1 && fbm(x / 40, z / 40, SEED + 33, 3) > 0.18) g = Ground.Scrub;
      const td = Math.abs(x - trackX(z));
      const nd = Math.abs(x - nalaX(z));
      const vd = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
      if (bed[idx] && sl < 0.5) g = Ground.Gravel;
      if (vd < 125 && sl < 0.12 && g !== Ground.Cliff && g !== Ground.Gravel && fbm(x / 25, z / 25, SEED + 44, 2) > -0.25 && vd > 30) g = Ground.Field;
      if (nd < 4.5) g = Ground.Gravel;
      if (td < 3.2 || pathCells.has(idx)) g = Ground.Track;
      t.ground[idx] = g;
      if (g === Ground.Scrub) t.veg[idx] = 0.012;
    }

  // rocks
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const idx = j * nx + i, g = t.ground[idx];
      const p = g === Ground.Cliff ? 0.02 : g === Ground.Scree ? 0.016 : g === Ground.Scrub ? 0.003 : g === Ground.Dirt ? 0.0012 : 0;
      if (rng.chance(p)) {
        const x = t.minX + i * MAP_RES + rng.range(-2, 2), z = t.minZ + j * MAP_RES + rng.range(-2, 2);
        t.rocks.push({ x, z, s: rng.range(0.6, g === Ground.Dirt ? 1.4 : 3.2), yaw: rng.range(0, 6.28) });
      }
    }
  // boulder clusters on the ridge crest (natural defensive positions)
  for (let k = 0; k < 70; k++) {
    const s = rng.range(0, 0.9), p = ridgePoint(s);
    const off = rng.range(-30, 30);
    t.rocks.push({ x: p.x + rng.range(-6, 6), z: p.z + off + rng.range(-4, 4), s: rng.range(1.2, 3.4), yaw: rng.range(0, 6.28) });
  }

  // vegetation: trees near village and along the stream bed; scrub bushes
  for (let k = 0; k < 18; k++) {
    const a = rng.range(0, 6.28), d = rng.range(35, 110);
    const x = VILLAGE.x + Math.cos(a) * d, z = VILLAGE.z + Math.sin(a) * d;
    if (Math.abs(x - trackX(z)) < 6) continue;
    t.trees.push({ x, z, h: rng.range(6, 10), r: rng.range(2.5, 4), kind: 'tree', sp: pickSp(x, z, ['chinar', 'walnut', 'mulberry', 'mulberry']) });
  }
  for (let k = 0; k < 40; k++) {
    const z = rng.range(-450, 560), x = nalaX(z) + rng.range(-9, 9);
    t.trees.push({ x, z, h: rng.range(4, 8), r: rng.range(2, 3.4), kind: 'tree', sp: pickSp(x, z, ['tamarisk', 'tamarisk', 'willow', 'mulberry']) });
  }
  for (let k = 0; k < 900; k++) {
    const x = rng.range(t.minX, -t.minX), z = rng.range(t.minZ, -t.minZ);
    const g = t.groundAt(x, z);
    if (g === Ground.Scrub || (g === Ground.Scree && rng.chance(0.3))) t.trees.push({ x, z, h: rng.range(0.8, 1.6), r: rng.range(0.7, 1.4), kind: 'scrub' });
  }
  // wild olive and holm oak scattered on the lower hills
  addHillTrees(t, SEED, 160, ['olive', 'olive', 'oak']);
  // talus under the crags, outcrops on the crests, stones in the stream bed and by the track
  addRockFields(t, SEED);
  for (const tr of t.trees) if (tr.kind === 'tree') {
    for (let oz = -tr.r; oz <= tr.r; oz += MAP_RES) for (let ox = -tr.r; ox <= tr.r; ox += MAP_RES) {
      const i = t.idxAt(tr.x + ox, tr.z + oz); t.veg[i] = Math.max(t.veg[i], 0.05); t.cover[i] = Math.max(t.cover[i], 0.15);
    }
  }


  // village: compound with houses, a tower and outlying houses
  const V = VILLAGE;
  const wall = (x: number, z: number, w: number, yaw: number) => t.addBox({ x, z, w, d: 0.8, h: 2.6, yaw, kind: 'wall' });
  wall(V.x, V.z - 22, 44, 0); wall(V.x - 13, V.z + 22, 18, 0); wall(V.x + 13, V.z + 22, 18, 0);
  wall(V.x - 22, V.z, 44, Math.PI / 2); wall(V.x + 22, V.z, 44, Math.PI / 2);
  const houses: [number, number, number, number][] = [[-14, -15, 12, 9], [2, -16, 10, 8], [15, -14, 9, 10], [-15, 3, 9, 12], [15, 6, 9, 11], [0, 4, 8, 8],
    [-40, -18, 10, 9], [38, 30, 11, 8], [-32, 34, 9, 9], [44, -12, 8, 10]];
  for (const [ox, oz, w, d] of houses) t.addBox({ x: V.x + ox, z: V.z + oz, w, d, h: 3.4 + rng.range(0, 1), yaw: rng.range(-0.05, 0.05), kind: 'house' });
  t.addBox({ x: V.x + 19, z: V.z - 19, w: 5, d: 5, h: 10, yaw: 0, kind: 'tower' });

  // the ruined fort: a square of crumbling walls with two breaches (rubble), a broken tower and a roofless house
  {
    const F = FORT, fw = (x: number, z: number, w: number, yaw: number, h = 3.2) => t.addBox({ x, z, w, d: 1.2, h, yaw, kind: 'wall' });
    fw(F.x - 10, F.z - 17, 16, 0); fw(F.x + 12, F.z - 17, 12, 0, 2.4);
    fw(F.x - 13, F.z + 17, 10, 0, 2.6); fw(F.x + 11, F.z + 17, 14, 0);
    fw(F.x - 19, F.z, 34, Math.PI / 2); fw(F.x + 19, F.z - 7, 20, Math.PI / 2, 2.8);
    t.addBox({ x: F.x + 3, z: F.z - 17, w: 6, d: 2.6, h: 0.9, yaw: 0, kind: 'rubble' });
    t.addBox({ x: F.x + 19, z: F.z + 11, w: 2.8, d: 10, h: 0.8, yaw: 0, kind: 'rubble' });
    t.addBox({ x: F.x - 16, z: F.z - 14, w: 5.5, d: 5.5, h: 7, yaw: 0, kind: 'tower' });
    t.addBox({ x: F.x + 8, z: F.z - 6, w: 9, d: 8, h: 2.6, yaw: 0, kind: 'house' });
  }
  // sangars along the forward crest of the principal ridge
  // (each along the crest where it stands, 12 m forward of it, facing south down the slope)
  const along = (q: number) => { const a = ridgePoint(q - 0.04), b = ridgePoint(q + 0.04), L = Math.hypot(b.x - a.x, b.z - a.z); return { x: (b.x - a.x) / L, z: (b.z - a.z) / L }; };
  const crestAt = (q: number, u: number, f: number) => { const p = ridgePoint(q), d = along(q); return { x: p.x + d.x * u - d.z * f, z: p.z + d.z * u + d.x * f, yaw: Math.atan2(-d.z, d.x) }; };
  for (const [q, f] of [[0.05, 46], [0.12, 44], [0.2, 24], [0.27, 22], [0.34, 22], [0.41, 22]]) {
    const p = { x: ridgePoint(q).x, z: ridgePoint(q).z + f, yaw: crestAt(q, 0, 0).yaw };
    t.addBox({ x: p.x, z: p.z, w: 14, d: 1.4, h: 1.2, yaw: p.yaw + rng.range(-0.15, 0.15), kind: 'sangar' });
  }
  // Afghan battery emplacement
  const battery = BATTERY, by = crestAt(0.78, 0, 0).yaw;
  // (an embrasure in the middle: a wall right across hid the valley below from the guns)
  for (const [u, f, w, y] of [[-10, 6, 9, 0], [10, 6, 9, 0], [-16, 2, 8, 0.9], [16, 2, 8, -0.9]]) t.addBox({ x: battery.x + Math.cos(by) * u + Math.sin(by) * f, z: battery.z - Math.sin(by) * u + Math.cos(by) * f, w, d: 2, h: 1.5, yaw: by + y, kind: 'emplacement' });

  // sangars across the head of the gorge
  const kz = -418, kx = trackX(kz);
  for (const ox of [-34, 30]) t.addBox({ x: kx + ox, z: kz, w: 22, d: 1.4, h: 1.2, yaw: 0, kind: 'sangar' });

  // lone qalas, then the field patchwork, laid after the hand-built villages so no plot runs under a house (owner, 2026-12-09)
  placeQalas(t, feat, feat.density >= 2 ? 3 : 1, [
    { x: VILLAGE.x, z: VILLAGE.z, r: 190 }, { x: GUN_HILL.x, z: GUN_HILL.z, r: 110 },
    { x: 40, z: -230, r: 160 }, { x: trackX(-470), z: -470, r: 140 }, { x: FORT.x, z: FORT.z, r: 120 },
  ], (x, z) => z < 190);
  addFieldPatchwork(t, feat);
  t.finalizeCover();

  const lm = (name: string, x: number, z: number): Landmark => ({ name, x, z });
  const rp = ridgePoint(0.3), tp = ridgePoint(0.1);
  return {
    terrain: t,
    backdrop: rawHeight,
    landmarks: {
      ridge: lm('Principal Ridge', rp.x, rp.z),
      ridgeTip: lm('Ridge Spur', tp.x, tp.z + 36),
      battery: lm('Afghan Battery', battery.x, battery.z),
      kotal: lm('Head of the Gorge', trackX(-460), -460),
      village: lm('Valley Hamlet', V.x, V.z),
      fort: lm('Old Fort', FORT.x, FORT.z),
      gorge: lm('The Gorge', trackX(-290), -290),
      gunHill: lm('Gun Knoll', GUN_HILL.x, GUN_HILL.z),
      westHeights: lm('West Heights', WEST.x, WEST.z),
      eastSlopes: lm('East Slopes', 280, 10),
      ridgeRear: lm('Behind the Ridge', 190, -415),
      flankCol: lm('The Hidden Col', FLANK_COL.x, FLANK_COL.z),
      britishEntry: lm('Southern Entry', trackX(520), 520),
      snipeWest: lm('West Crags', -375, -250),
      snipeEast: lm('East Crags', 400, -230),
    },
  };
}
