// The people who live here. They are not your enemies, and they do not all act alike: one freezes, one runs, one kicks up
// a fuss, one lets you be. A man who gets indoors, or well away from you, may call the band, or may not; you are never told.
import { angleDiff, clamp } from '../core/math';
import type { Folk, P } from '../map/compound';
import type { World } from './world';
import { Man } from './man';
import { drawn, tip } from './guards';

export type Temper = 'freeze' | 'run' | 'fuss' | 'calm';
/** how likely each is to call the band once he can */
const CALLS: Record<Temper, number> = { freeze: 0.2, run: 0.45, fuss: 0.6, calm: 0.05 };
export class Civ {
  leg = 0; waitT = 5; thinkT = 0; sure = 0; /** what he is about: his work, staring at something, or what he does once he knows */ does: 'work' | 'look' | 'act' | 'leave' | 'hide' = 'work'; doesT = 0;
  /** where he last saw you, and the place he makes for */ saw: P | null = null; goal: P | null = null; voiceT = 0; told = false; callT = -1; inside = false; asleep = false; cuffed = false; hands = 0; awayT = 0; stirred = false; /** shot by the squad */ hurt = false;
  constructor(public temper: Temper, public route: P[], /** before his own door; a herdsman out on the hill has none */ public home: P | null) {}
}
const near = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
const face = (m: Man, p: P, dt: number, k = 4) => { m.yaw += angleDiff(m.yaw, Math.atan2(p.x - m.x, p.z - m.z)) * Math.min(1, dt * k); };
const set = (w: World, m: Man, d: Civ['does']) => { const c = m.civ!; c.does = d; c.doesT = w.time; c.goal = null; m.path = []; m.sit = false; c.asleep = false; };

/** put them where the map says; by night most are indoors */
export function settle(w: World): Man[] {
  const night = w.setup.light === 'night', T: Temper[] = ['freeze', 'freeze', 'freeze', 'run', 'run', 'run', 'fuss', 'fuss', 'calm', 'calm'];
  return w.map.folk.map((f: Folk) => {
    const a = w.pf.nearestPassable(f.route[0].x, f.route[0].z, 'foot'), m = new Man('civilian', f.name, a.x, a.z, 'carbine'); m.mag = m.spare = 0; m.yaw = w.wild.next() * 6.283; m.y = w.space.walkY(m.x, m.z);
    m.civ = new Civ(T[Math.floor(w.wild.next() * T.length)], f.route, f.home ?? null); m.civ.waitT = w.wild.range(5, 40);
    if (night) { if (f.home) { m.civ.inside = true; m.x = f.home.x; m.z = f.home.z; } else { m.civ.asleep = true; m.sit = true; } } return m;
  });
}
/** can anyone of the squad see this place? */
const watched = (w: World, m: Man) => w.squad.some(q => q.alive && near(q, m) < 150 && w.sees(q, m.chest()) > 0.2);

function look(w: World, m: Man, dt: number) {
  const c = m.civ!, e = m.eye(), base = c.asleep ? 0 : w.setup.light === 'night' ? 20 : w.setup.light === 'dawn' ? 50 : 80; let best = 0;
  for (const q of w.squad) {
    if (!q.alive) continue; const d = near(q, m), ear = q.speed < 0.2 ? 0 : (q.speed > 3 ? 30 : q.low > 1.5 ? 2 : q.low > 0.5 ? 4 : 9) * (c.asleep ? 0.6 : 1);
    if (d < ear) { best = Math.max(best, 0.4); c.saw = { x: q.x, z: q.z }; if (c.does === 'work') set(w, m, 'look'); }
    if (d > base * q.show || (d > 4 && Math.abs(angleDiff(m.yaw, Math.atan2(q.x - m.x, q.z - m.z))) > 1.1)) continue; const p = q.chest(); if (w.space.sight(e.x, e.y, e.z, p.x, p.y, p.z) < 0.2) continue;
    best = Math.max(best, 1.2 - d / (base * q.show)); c.saw = { x: q.x, z: q.z }; c.awayT = 0;
  }
  c.sure = clamp(c.sure + (best > 0.4 ? dt * best * 1.6 : best > 0 ? 0 : -dt * 0.1), 0, 1); if (c.sure > 0.4 && c.does === 'work') set(w, m, 'look');
  if (c.sure >= 1 && (c.does === 'work' || c.does === 'look')) set(w, m, 'act');
}
/** is one of the squad holding him at the point of a gun? */
const held = (w: World, m: Man) => w.squad.some(q => q.alive && q.aimK > 0.7 && near(q, m) < 14 && Math.abs(angleDiff(q.yaw, Math.atan2(m.x - q.x, m.z - q.z))) < 0.2);
/** he has got clear: indoors, or out of your sight. Now he may call, or not */
function clear(w: World, m: Man) { const c = m.civ!; if (c.told) return; c.told = true; if (c.saw && w.wild.next() < CALLS[c.temper]) c.callT = w.time + w.wild.range(15, 60); }

export function live(w: World, m: Man, dt: number) {
  const c = m.civ!; if (c.callT > 0 && w.time > c.callT) { c.callT = -1; if (c.saw) tip(w, c.saw); }
  if (c.inside) { // a dog that will not be quiet brings somebody to the door, once
    c.thinkT -= dt; if (c.thinkT > 0) return; c.thinkT = 1; if (!c.stirred && c.home) { const d = w.beasts.find(b => b.kind === 'dog' && b.alive && b.roused > 0 && near(b, m) < 45); if (d && w.wild.next() < 0.06) { c.stirred = true; c.inside = false; c.saw = null; set(w, m, 'look'); c.saw = d.foe; } } return;
  }
  if (c.cuffed) { m.sit = true; c.hands = 0; w.move(m, 0, 0, dt); c.thinkT -= dt; if (c.thinkT <= 0) { c.thinkT = 1; for (const g of w.guards) if (g.alive && near(g, m) < 12) { const e = g.eye(); if (w.space.sight(e.x, e.y, e.z, m.x, m.y + 0.6, m.z) > 0.2) { c.cuffed = false; tip(w, c.saw ?? m); set(w, m, 'hide'); return; } } } return; }
  c.thinkT -= dt; if (c.thinkT <= 0) { c.thinkT = 0.2; look(w, m, 0.2); }
  const t = w.time - c.doesT, up = held(w, m), busy = w.cuffing?.man === m; c.hands += clamp((up || busy || (c.does === 'act' && c.temper === 'freeze') ? 1 : 0) - c.hands, -dt * 2, dt * 3); m.stance = 0;
  if (busy || (up && c.does !== 'work')) { w.move(m, 0, 0, dt); if (c.saw && !busy) face(m, c.saw, dt); return; }
  switch (c.does) {
    case 'work': { const p = c.route[c.leg % c.route.length]; if (c.asleep) { w.move(m, 0, 0, dt); return; } if (w.go(m, p.x, p.z, 1.1, dt, 1.2)) { m.sit = c.route.length === 1; if ((c.waitT -= dt) <= 0) { c.waitT = w.wild.range(12, 45); c.leg++; if (w.wild.next() < 0.5) m.yaw += w.wild.range(-1.5, 1.5); } } else m.sit = false; return; }
    case 'look': w.move(m, 0, 0, dt); if (c.saw) face(m, c.saw, dt, 3); if (t > 20) { if (c.stirred && c.home) set(w, m, 'leave'); else set(w, m, 'work'); } return;
    case 'act': return act(w, m, t, dt);
    case 'hide': case 'leave': { // home, if it is not far; if there is none, a little way off, and there he stays
      if (!c.goal) { const from = c.saw ?? m, a = Math.atan2(m.x - from.x, m.z - from.z), q = c.home && near(c.home, m) < 120 ? c.home : w.pf.nearestPassable(m.x + Math.sin(a) * 45, m.z + Math.cos(a) * 45, 'foot'); c.goal = { x: q.x, z: q.z }; }
      const home = c.home && near(c.goal, c.home) < 1; if (w.go(m, c.goal.x, c.goal.z, c.does === 'hide' ? 3.7 : 1.4, dt, 1)) { if (home) { c.inside = true; m.sit = false; clear(w, m); } else { m.stance = 1; c.awayT += dt; if (c.awayT > 12 && !watched(w, m)) clear(w, m); } } }
  }
}
function act(w: World, m: Man, t: number, dt: number) {
  const c = m.civ!;
  if (c.temper === 'run') { set(w, m, 'hide'); return; }
  w.move(m, 0, 0, dt); if (c.saw) face(m, c.saw, dt); c.voiceT -= dt;
  if (c.temper === 'calm') { if (t > 6) { c.sure = 0; c.told = true; set(w, m, 'work'); c.sure = -30; } return; }
  if (c.temper === 'freeze') { c.awayT = watched(w, m) ? 0 : c.awayT + dt; if (c.awayT > 8 || t > 90) set(w, m, 'leave'); return; }
  if (c.voiceT <= 0) { c.voiceT = 1.4 + w.wild.next(); w.emit({ type: 'shout', x: m.x, y: m.y + 1.6, z: m.z, k: 0.8 }); if (t > 2.5 && !c.stirred) { c.stirred = true; drawn(w, m.x, m.z, 120, 1, 3); } } if (t > 11) set(w, m, 'hide');
}
/** shooting near by: people run for home */
export function alarmed(w: World, x: number, z: number, far: number) { for (const m of w.folk) { const c = m.civ!; if (m.alive && !c.inside && !c.cuffed && c.does !== 'hide' && Math.hypot(m.x - x, m.z - z) < far) { c.saw ??= { x, z }; set(w, m, 'hide'); } } }
/** the man before you whose hands you could tie now, if there is one */
export function cuffable(w: World): Man | null {
  const me = w.me; if (!me.alive || me.stance === 2 || w.cuffing || me.bandageT || me.vault) return null; let best: Man | null = null, bd = 1.9;
  for (const m of w.folk) { const d = near(m, me); if (d < bd && m.alive && !m.civ!.inside && !m.civ!.cuffed && m.speed < 1.5 && Math.abs(angleDiff(me.yaw, Math.atan2(m.x - me.x, m.z - me.z))) < 1) { bd = d; best = m; } } return best;
}
/** three seconds' work, both of you standing still */
export function tie(w: World, dt: number) {
  const k = w.cuffing; if (!k) return; const c = k.man.civ!; if (!k.man.alive || k.by !== w.me || !k.by.alive || near(k.man, k.by) > 2.6) { w.cuffing = null; return; }
  k.t -= dt; if (k.t <= 0) { w.cuffing = null; c.cuffed = true; c.callT = -1; c.told = true; c.saw ??= { x: k.by.x, z: k.by.z }; w.stats.cuffed++; w.emit({ type: 'click', x: k.man.x, y: k.man.y + 1, z: k.man.z }); }
}
