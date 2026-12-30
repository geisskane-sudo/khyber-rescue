// How the men you are not keep out of the way of bullets: what the squad knows of the enemy, and the search for a wall,
// a rock or a fold of the ground to get behind. They work only from guards they have seen or been shot at by.
import type { Man, Stance } from './man';
import type { P } from '../map/compound';
import type { World } from './world';

/** height of the eye standing, crouched, lying; and of the top of a man who keeps down */
export const EYE = [1.64, 1.08, 0.42], TOP = [1.75, 1.2, 0.42];
export interface Foe { x: number; y: number; z: number; t: number }
/** a place to get down in, and how low he must be there; `good` if it hides him from everyone he knows of */
export interface Cover { x: number; z: number; low: Stance; good: boolean; t: number }
export interface Hunt { at: P[]; i: number; foes: Foe[]; best: Cover | null; cost: number }

/** a guard gives himself away */
export function note(w: World, g: Man) { if (g.role !== 'guard') return; const e = g.eye(); w.foes.set(g, { x: e.x, y: Math.max(e.y, g.y + g.perch + 1.6), z: e.z, t: w.time }); }
/** twice a second each man looks about him; what one sees he tells the rest */
export function spot(w: World) {
  for (const [g, f] of w.foes) if (!g.alive || w.time - f.t > 90) w.foes.delete(g);
  for (const m of w.squad) {
    if (!m.alive) continue; const e = m.eye();
    for (const g of w.guards) {
      if (!g.alive || Math.hypot(g.x - m.x, g.z - m.z) > 450) continue; const c = g.chest(), v = w.space.sight(e.x, e.y, e.z, c.x, c.y + 0.2, c.z); if (v < 0.15) continue;
      note(w, g); if (g.brain!.mood === 'alert' && Math.hypot(g.x - m.x, g.z - m.z) < 300) m.dangerT = w.time;
    }
  }
}
/** the lowest stance, no lower than he must be, from which he would see this */
export function peek(w: World, m: Man, p: { x: number; y: number; z: number }, k = 0.15): Stance | null {
  const y = w.space.walkY(m.x, m.z); for (const s of [2, 1, 0] as Stance[]) if (w.space.sight(m.x, y + EYE[s], m.z, p.x, p.y, p.z) > k) return s; return null;
}
/** the enemies worth hiding from: the nearest five; if none is known, the place where they are bound to be */
function threats(w: World, m: Man): Foe[] {
  const l = [...w.foes].map(([g, f]) => ({ f, d: Math.hypot(f.x - m.x, f.z - m.z) * (g.brain!.mood === 'alert' || g.brain!.mood === 'search' ? 1 : 2) })).filter(q => q.d < 500).sort((a, b) => a.d - b.d).slice(0, 5).map(q => q.f);
  const y = w.map.yard; if (!l.length && Math.hypot(y.x - m.x, y.z - m.z) < 450) l.push({ x: y.x, y: w.space.y(y.x, y.z) + 1.6, z: y.z, t: w.time }); return l;
}
const open = (w: World, f: Foe, x: number, y: number, z: number) => !w.space.ray(f.x, f.y, f.z, x, y, z);
/** can anyone he knows of hit him here, held this low? */
export function exposed(w: World, m: Man, low: Stance) { const y = w.space.walkY(m.x, m.z); return threats(w, m).some(f => open(w, f, m.x, y + TOP[low] - 0.1, m.z)); }

/** start looking, within r of a place (and of him, unless he is on his way there); the looking takes him a fraction of a second */
export function seek(w: World, m: Man, c: P, r: number) {
  const at: P[] = [{ x: m.x, z: m.z }]; for (let d = 2; d <= r; d += 2) { const n = Math.min(20, 6 + d); for (let k = 0; k < n; k++) { const a = (k + d * 0.13) / n * Math.PI * 2; at.push({ x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d }); } }
  m.hunt = { at, i: 0, foes: threats(w, m), best: null, cost: 1e9 }; m.cover = null;
}
export function hunt(w: World, m: Man) {
  const h = m.hunt!, S = w.space;
  for (let n = 0; n < 12 && h.i < h.at.length; n++) {
    const first = h.i === 0, p = { ...h.at[h.i++] }, way = Math.hypot(p.x - m.x, p.z - m.z); if (way * 0.8 >= h.cost) continue;
    if (!first) { if (!w.map.terrain.inBounds(p.x, p.z, 5) || !w.pf.isPassable(p.x, p.z, 'foot')) continue; S.push(p, 0.4); }
    // two men do not share a stone
    let cost = way; for (const q of w.squad) if (q !== m && q.alive) { const o = q.cover ?? q; if (Math.hypot(o.x - p.x, o.z - p.z) < 1.8) cost += 12; }
    const y = S.walkY(p.x, p.z); let crouched = 0, lying = 0; for (const f of h.foes) if (open(w, f, p.x, y + TOP[1] - 0.1, p.z)) { crouched++; if (open(w, f, p.x, y + TOP[2] - 0.1, p.z)) lying++; }
    cost += crouched ? 7 + lying * 14 : 0; if (cost >= h.cost) continue;
    // better if he can rise there and see something; for the men with the glasses that is what they are there for
    const f = h.foes[0]; if (f && !open(w, f, p.x, y + EYE[0], p.z)) cost += m.role === 'rifleman' ? 3 : 10;
    if (cost >= h.cost) continue;
    // and he must be able to walk there, not round the end of a long wall
    if (way > 4) { if (!w.pf.connected(m.x, m.z, p.x, p.z, 'foot')) continue; let L = 0, q: P = m; for (const s of [...w.pf.find(m.x, m.z, p.x, p.z, 'foot'), p]) { L += Math.hypot(s.x - q.x, s.z - q.z); q = s; } if (L > way * 1.6 + 6) continue; }
    h.cost = cost; h.best = { x: p.x, z: p.z, low: crouched ? 2 : 1, good: !lying, t: w.time };
  }
  if (h.i >= h.at.length) { m.cover = h.best ?? { x: m.x, z: m.z, low: 2, good: false, t: w.time }; m.hunt = null; m.path = []; m.pathT = 0; }
}
