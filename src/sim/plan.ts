// Draws a mission: the place, who is where, where you start and where you get out. Everything comes from the seed, so the
// same mission can be played again. It never puts you down in sight of the place or without a way there and back.
import { PLACES, PLACE_IDS, type Place, type PlaceId } from '../map/places';
import { trackX } from '../map/khyberMap';
import type { Compound, Drop, Lamp, P, Post } from '../map/compound';
import type { PathFinder } from '../terrain/pathfind';
import type { Space } from './space';
import { Rng } from '../core/rng';

/** what a mission changes in the map */
export type Layout = Pick<Compound, 'lamps' | 'posts' | 'airmen' | 'mast' | 'flag' | 'drops' | 'reinforce' | 'yard' | 'crates' | 'shelter' | 'at' | 'beasts' | 'folk' | 'trucks'>;
export interface Plan { place: PlaceId; /** the other place it might have been, if you are not told which */ other: PlaceId | null; either: string; layout: Layout; brief: { h: string; t: string }[] }
export interface Ground { map: Compound; space: Space; pf: PathFinder }

const D = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z), way = (l: P[], from: P) => { let n = 0, p = from; for (const q of l) { n += D(p, q); p = q; } return n; };
const pick = <T>(r: Rng, l: T[]) => l[Math.floor(r.next() * l.length) % l.length];
const shuffle = <T>(r: Rng, l: T[]) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** where a spot is, by the names printed on the paper map */
export function whereabouts(m: Compound, p: P): string {
  const L = m.landmarks, K: [string, P][] = [['the Old Fort', L.fort], ['the gorge', L.gorge], ['the hamlet', L.village], ['the Gun Knoll', L.gunHill], ['the col', L.flankCol], ['the long ridge', L.ridge], ['the western heights', L.westHeights], ['the east crags', L.snipeEast]];
  K.sort((a, b) => D(a[1], p) - D(b[1], p)); const [n, q] = K[0], d = D(q, p); if (d < 60) return `close by ${n}`;
  return `about ${Math.max(100, Math.round(d / 50) * 50)} m ${COMPASS[Math.round(Math.atan2(p.x - q.x, q.z - p.z) / (Math.PI / 4) + 8) % 8]} of ${n}`;
}
/** can anyone standing about the place see this spot? */
export const overlooked = (g: Ground, c: P, p: P) => [[0, 0], [13, 0], [-13, 0], [0, 13], [0, -13]].some(([x, z]) => g.space.sight(c.x + x, g.space.y(c.x + x, c.z + z) + 2.5, c.z + z, p.x, g.space.y(p.x, p.z) + 1.6, p.z) > 0.1);
export function level(g: Ground, p: P): boolean {
  let lo = 1e9, hi = -1e9; for (let a = 0; a < 12; a++) for (const r of [6, 12]) { const y = g.space.y(p.x + Math.cos(a * 0.5236) * r, p.z + Math.sin(a * 0.5236) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return hi - lo < 2.8 && !g.map.terrain.insideBox(p.x, p.z, 11) && !g.map.terrain.trees.some(t => t.h > 1.5 && D(t, p) < 14);
}
function post(role: Post['role'], name: string, s: Place['sentries'][number], wait: [number, number], sweep = 0.9): Post { return { name, role, route: [s.p], face: s.face, sweep: s.sweep ?? sweep, wait, perch: s.perch, sit: s.sit, keep: s.keep ?? !!s.perch }; }
/** a round on foot: a few spots about the place, each within an easy walk of the last */
function round(g: Ground, r: Rng, c: P, near: number, far: number, n: number): P[] {
  const out: P[] = [], a0 = r.next() * 6.28, turn = r.chance(0.5) ? 1 : -1;
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const a = a0 + turn * (out.length * 1.1 + r.next() * 0.5), d = r.range(near, far), q = { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d }; if (!g.map.terrain.inBounds(q.x, q.z, 20)) continue;
    const p = g.pf.nearestPassable(q.x, q.z, 'foot'), from = out[out.length - 1] ?? c; if (D(p, q) > 25 || !g.pf.connected(c.x, c.z, p.x, p.z, 'foot')) continue;
    const l = g.pf.find(from.x, from.z, p.x, p.z, 'foot'); if (l.length && way(l, from) < D(from, p) * 1.9 + 30) out.push({ x: p.x, z: p.z });
  }
  return out;
}
/** where help gets down from the road: 200 to 300 m short of the place if it can */
function getDown(c: P, end: 'north' | 'south'): P { const s = end === 'north' ? 1 : -1; let best = { x: trackX(-580 * s), z: -580 * s }; for (let z = -580 * s; Math.abs(z) <= 580; z += 6 * s) { const p = { x: trackX(z), z }; if (D(p, c) < 215) break; if (D(p, c) < D(best, c)) best = p; } return best; }

export function drawPlan(g: Ground, seed: number, want: PlaceId | 'any' = 'any'): Plan {
  for (let k = 0; k < 80; k++) { const p = attempt(g, new Rng(seed + k * 7919), want); if (p) return p; }
  throw new Error('no fair mission could be drawn');
}
function attempt(g: Ground, r: Rng, want: PlaceId | 'any'): Plan | null {
  const id = want === 'any' ? pick(r, PLACE_IDS) : want, S = PLACES[id], t = g.map.terrain;
  // sometimes you are told only that it is one of two places, and a few men hold the other
  const other = r.chance(0.4) ? pick(r, PLACE_IDS.filter(i => i !== id)) : null, O = other && PLACES[other];
  const set = pick(r, S.radio), posts: Post[] = [{ name: 'The commander', role: 'leader', route: pick(r, S.leader), wait: [9, 20] }, { ...post('radio', 'The radio operator', set, [20, 40], 0.5), sit: true }];
  for (const s of S.idle.slice(0, r.chance(0.5) ? 2 : 1)) posts.push(post('yard', s.sit ? 'Man by the fire' : 'Man in the yard', s, [12, 26], 0.7));
  for (const s of shuffle(r, S.sentries).slice(0, 3 + Math.floor(r.next() * 4))) posts.push(post('sentry', s.perch ? 'Tower sentry' : 'Sentry', s, [6, 13]));
  const pairs = r.chance(0.6) ? 2 : 1;
  const ways = S.paths && shuffle(r, S.paths()).map(l => { const k = Math.floor(r.next() * l.length / 3); return (r.chance(0.5) ? l.slice(k) : l.slice(0, l.length - k)).map(p => ({ x: p.x, z: p.z })); });
  for (let i = 0; i < pairs; i++) { const l = ways ? ways[i] : i ? round(g, r, S.yard, 120, 230, 3) : round(g, r, S.yard, 50, 110, 4); if (l.length < 2) return null; const name = i ? 'Far patrol' : 'Near patrol'; posts.push({ name, role: 'patrol', route: l, wait: [4, 14] }, { name, role: 'patrol', route: l.map(p => ({ x: p.x + 1.6, z: p.z + 1.4 })), wait: [4, 14] }); }
  const men = posts.length;
  if (O) { posts.push(post('yard', 'Man by the fire', O.idle[0], [12, 26], 0.7)); for (const s of shuffle(r, O.sentries).slice(0, 2)) posts.push(post('sentry', s.perch ? 'Tower sentry' : 'Sentry', s, [6, 13])); }

  const free = (p: P) => t.inBounds(p.x, p.z, 45) && g.pf.isPassable(p.x, p.z, 'foot') && g.pf.connected(p.x, p.z, S.yard.x, S.yard.z, 'foot');
  const hidden = (p: P) => !overlooked(g, S.c, p) && !(O && overlooked(g, O.c, p));
  let start: P | null = null, out: P | null = null;
  for (let k = 0; k < 900 && !start; k++) { // where you are set down
    const p = { x: r.range(-750, 750), z: r.range(-550, 550) }, d = D(p, S.c); if (d < 450 || d > 800 || (O && D(p, O.c) < 330) || !free(p) || t.slopeAt(p.x, p.z) > 0.4) continue;
    if (posts.some(q => q.route.some(a => D(a, p) < 260)) || !hidden(p)) continue;
    const l = g.pf.find(p.x, p.z, S.yard.x, S.yard.z, 'foot'); if (l.length && way(l, p) < 1300) start = p;
  }
  for (let k = 0; k < 900 && start && !out; k++) { // and where you get out
    const p = { x: r.range(-750, 750), z: r.range(-550, 550) }, d = D(p, S.c); if (d < 200 || d > 560 || D(p, start) < 170 || (O && D(p, O.c) < 200) || !free(p) || !level(g, p) || !hidden(p)) continue;
    const l = g.pf.find(S.yard.x, S.yard.z, p.x, p.z, 'foot'), n = way(l, S.yard); if (l.length && n > 250 && n < 700) out = p;
  }
  if (!start || !out) return null;
  const said = S.help.length < 2 ? S.help[0] : r.chance(0.5) ? 'north' : 'south', end = S.help.length > 1 && r.chance(0.25) ? (said === 'north' ? 'south' : 'north') : said;
  const lamps: Lamp[] = [{ ...S.fire, up: 0.5, reach: 15, power: 1.5, fire: true }, ...S.lamps]; if (O) lamps.push({ ...O.fire, up: 0.5, reach: 15, power: 1.5, fire: true });
  const drop: Drop = { name: 'Set down', at: start, rv: out, rvName: `the ring on your map, ${whereabouts(g.map, out)}`, text: `You are set down on foot ${whereabouts(g.map, start)}.` };
  // the herds stay in their pastures, but none where you are set down; the dog that lives in the fort goes wherever the band is
  const beasts = g.map.beasts.filter(h => D(h.at, PLACES.fort.c) > 40 && D(h.at, start!) > 150); if (r.chance(0.6)) beasts.push({ kind: 'dog', at: S.yard, n: 1, roam: 10 });
  const folk = g.map.folk.filter(f => f.route.every(q => D(q, start!) > 150));
  const crates = [...S.crates, ...(O ? O.crates : [])], two = O ? (r.chance(0.5) ? [S.name, O.name] : [O.name, S.name]) : null;
  // most times there is a truck on the road, waiting at the end further from you
  const trucks = r.chance(0.75) ? g.map.trucks.map(q => D(q.road[0], start!) < D(q.road[q.road.length - 1], start!) ? { ...q, road: [...q.road].reverse() } : q) : [];
  return {
    place: id, other, either: two ? `Find out where the band is: ${two[0]}, or ${two[1]}` : '', layout: { lamps, posts, airmen: [], mast: { x: set.p.x - 1, z: set.p.z - 1.5 }, flag: S.flag, drops: [drop], reinforce: getDown(S.c, end), yard: S.yard, crates, shelter: S.shelter, at: S.at, beasts, folk, trucks },
    brief: [
      { h: 'Your task', t: 'Kill the band\'s commander and its radio operator, then bring all your men out.' },
      { h: 'Where', t: two ? `They are at one of two places: ${two[0]}, or ${two[1]}. Find out which. A few men hold the other.` : `They are at ${S.name}${id === 'farm' || id === 'camp' ? `, ${whereabouts(g.map, S.c)}` : ''}.` },
      { h: 'The way in', t: drop.text }, { h: 'The way out', t: `Make for the ring on your map, ${whereabouts(g.map, out)}.` },
      { h: 'The enemy', t: `${men < 11 ? 'About ten men' : 'A dozen men or more'}, some of them on patrol round about. If the radio operator calls for help, expect it up the road from the ${said}. They have a truck, which may be out on the valley road.` },
    ],
  };
}
