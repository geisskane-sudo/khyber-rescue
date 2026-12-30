// Trees of the right kinds and more rocks (owner, 2026-12-09: 'only authentic Afghan trees'; rocks in places).
//
// Trees: chinar (oriental plane), walnut and mulberry round villages; poplars and mulberries along field edges and
// channels; willows by water; tamarisk in dry stream beds; apricot, almond and pomegranate in orchards; blue pine
// on the Kurram heights; holm oak (Quercus baloot) and wild olive (Olea ferruginea) scattered on the frontier hills.
// Species are picked from the position, so adding them changes nothing else on a map.
//
// Rocks: talus below rock faces, outcrops on crests and knolls (cover for marksmen), stones in stream beds and
// ravines, and stones cleared to the side of tracks. Large rocks (1.6 m and over) give cover (Terrain.finalizeCover).
import { Rng } from '../core/rng';
import { Ground, type Terrain, type Tree } from './terrain';

const hash = (x: number, z: number, k = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
/** one of the list, chosen by position */
export function pickSp(x: number, z: number, list: string[]) { return list[Math.floor(hash(x, z, 3) * list.length) % list.length]; }

/** a tree's cover and screening on the grid (as the maps stamp their own trees) */
export function stampTree(t: Terrain, tr: Tree) {
  for (let oz = -tr.r; oz <= tr.r; oz += t.res) for (let ox = -tr.r; ox <= tr.r; ox += t.res) {
    const i = t.idxAt(tr.x + ox, tr.z + oz); t.veg[i] = Math.max(t.veg[i], 0.05); t.cover[i] = Math.max(t.cover[i], 0.15);
  }
}

const NO_ROCK = new Set([Ground.Track, Ground.Water, Ground.Ford, Ground.Village, Ground.Field, Ground.Orchard, Ground.Crop, Ground.Ploughed,
  Ground.Flooded, Ground.Bank, Ground.Ditch, Ground.Vineyard, Ground.Karez, Ground.Green]);

/**
 * More rocks: call after the map's own rocks and before its qalas and fields (which clear their ground).
 * `amount` scales everything (0 none, 1 normal).
 */
export function addRockFields(t: Terrain, seed: number, amount = 1) {
  if (amount <= 0) return;
  const rng = new Rng(seed * 131 + 7), { nx, nz, res } = t;
  const ok = (x: number, z: number) => t.inBounds(x, z, 4) && !NO_ROCK.has(t.groundAt(x, z)) && !t.isSolid(x, z) && t.block[t.idxAt(x, z)] <= 0;
  const put = (x: number, z: number, s: number) => { if (ok(x, z)) t.rocks.push({ x, z, s, yaw: rng.range(0, 6.28) }); };
  for (let j = 3; j < nz - 3; j++) for (let i = 3; i < nx - 3; i++) {
    const idx = j * nx + i, g = t.ground[idx];
    if (NO_ROCK.has(g) || g === Ground.Cliff) continue;
    const x = t.minX + i * res, z = t.minZ + j * res, h = t.heights[idx];
    // talus: fallen stone on the ground just below a rock face
    let face = false;
    for (let dj = -2; dj <= 2 && !face; dj++) for (let di = -2; di <= 2 && !face; di++) {
      const k = (j + dj) * nx + i + di;
      if ((t.ground[k] === Ground.Cliff || t.sheer[k]) && t.heights[k] > h + 3) face = true;
    }
    if (face && t.slopeAt(x, z) < 0.9 && rng.chance(0.12 * amount)) { put(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(0.5, 2.2)); continue; }
    // stones in stream beds and dry ravines
    if ((g === Ground.Gravel || g === Ground.Nullah) && rng.chance(0.05 * amount)) { put(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(0.35, 0.9)); continue; }
    // stones cleared to the side of a track
    if (g !== Ground.Track && rng.chance(0.02 * amount)) {
      let track = false;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (t.ground[(j + dj) * nx + i + di] === Ground.Track) track = true;
      if (track) { put(x + rng.range(-1.5, 1.5), z + rng.range(-1.5, 1.5), rng.range(0.35, 0.75)); continue; }
    }
    // outcrops on crests and knolls: higher than the ground round about, and not too steep to stand on
    if ((i + j) % 3 === 0 && rng.chance(0.06 * amount)) {
      let ring = 0;
      for (let a = 0; a < 8; a++) ring += t.heightAt(x + Math.cos(a * 0.785) * 30, z + Math.sin(a * 0.785) * 30);
      if (h - ring / 8 > 5 && t.slopeAt(x, z) < 0.7) {
        const n = rng.int(3, 6);
        for (let k = 0; k < n; k++) put(x + rng.range(-6, 6), z + rng.range(-6, 6), rng.range(1.3, 3.4));
      }
    }
  }
}

/**
 * Scattered trees on the hills: `n` tries at trees of the given kinds on scrub and open slopes (not too steep),
 * stamped for cover like the maps' other trees.
 */
export function addHillTrees(t: Terrain, seed: number, n: number, species: string[], keep: (x: number, z: number) => boolean = () => true) {
  const rng = new Rng(seed * 173 + 11);
  for (let k = 0; k < n; k++) {
    const x = rng.range(t.minX + 10, -t.minX - 10), z = rng.range(t.minZ + 10, -t.minZ - 10), g = t.groundAt(x, z);
    if ((g !== Ground.Scrub && g !== Ground.Dirt && g !== Ground.Scree) || t.slopeAt(x, z) > 0.75 || t.isSheer(x, z) || !keep(x, z)) continue;
    // in loose groves: a second and third tree beside some
    const m = rng.chance(0.4) ? rng.int(2, 3) : 1;
    for (let q = 0; q < m; q++) {
      const tx = x + (q ? rng.range(-9, 9) : 0), tz = z + (q ? rng.range(-9, 9) : 0);
      if (t.slopeAt(tx, tz) > 0.75 || t.groundAt(tx, tz) === Ground.Track) continue;
      const tr: Tree = { x: tx, z: tz, h: rng.range(3.5, 6.5), r: rng.range(1.6, 2.6), kind: 'tree', sp: pickSp(tx, tz, species) };
      t.trees.push(tr); stampTree(t, tr);
    }
  }
}
