// The men who hold the fort, each with his own eyes, ears and nerve. A guard goes from routine to suspicion to alarm;
// he acts on what he himself has seen or heard, or been told by someone near enough to shout to him.
import { clamp, angleDiff } from '../core/math';
import type { World } from './world';
import type { Man, Mood } from './man';
import { solve } from './ballistics';
import type { P } from '../map/compound';

/** how far a man standing still in the open is noticed */
const SIGHT = { night: 75, dawn: 190, day: 420 };
/** how much wilder his first shots are than his settled ones */
const HURRY = 7;
const mood = (g: Man, m: Mood, w: World) => { const b = g.brain!; if (b.mood !== m) { b.mood = m; b.moodT = w.time; b.goal = null; g.path = []; } };
const about = (w: World, p: P, e: number): P => ({ x: p.x + w.rng.gauss() * e, z: p.z + w.rng.gauss() * e });

/** a sound at (x, z): heard within `far`, placed well within `near`. `from` is where a bullet's snap seems to come from */
export function hear(w: World, x: number, z: number, far: number, near: number, weight: number, from?: P) {
  for (const g of w.guards) {
    if (!g.alive) continue; const b = g.brain!, d = Math.hypot(g.x - x, g.z - z); if (d > far) continue; if (g.ride && (d > 250 || (g.ride.speed > 2 && (weight > 1 || d > far * 0.4)))) continue; // (the engine drowns it)
    if (weight > 1 && !from) { // footsteps
      if (b.mood === 'routine' && w.rng.next() < 0.35 * (1 - d / far) * weight / 2) { b.last = about(w, { x, z }, d * 0.15); b.lastT = w.time; mood(g, 'suspicious', w); }
      continue;
    }
    if (far > 100) b.nerve += near > d ? 1 : 0.35;
    const src = from ?? { x, z }, D = Math.hypot(src.x - g.x, src.z - g.z);
    if (b.mood === 'alert') continue;
    if (far > 2 || from) { b.last = about(w, { x: g.x + (src.x - g.x) * Math.min(1, 160 / Math.max(1, D)), z: g.z + (src.z - g.z) * Math.min(1, 160 / Math.max(1, D)) }, d < near ? 15 : 45); b.lastT = w.time; }
    if (b.nerve >= 1.9) raise(w, g, null, 60); else if (b.mood === 'routine') { mood(g, 'suspicious', w); if (w.rng.next() < 0.4) w.emit({ type: 'shout', x: g.x, y: g.y + 1.6, z: g.z, k: 0.4 }); }
  }
}
/** dogs or goats have made a noise at (x, z): the nearest few men who heed it go to see; it is no alarm */
export function drawn(w: World, x: number, z: number, far: number, chance: number, most: number) {
  const near = w.guards.filter(g => g.alive && !g.ride && g.brain!.mood === 'routine').map(g => ({ g, d: Math.hypot(g.x - x, g.z - z) })).filter(o => o.d < far).sort((a, b) => a.d - b.d);
  for (const { g, d } of near) { if (most <= 0) return; if (w.rng.next() > chance * (1 - 0.5 * d / far)) continue; const b = g.brain!; b.last = about(w, { x, z }, 4 + d * 0.08); b.lastT = w.time; mood(g, 'suspicious', w); if (!g.post!.keep) most--; }
}
/** somebody has told the band of strangers about (x, z): four men go to search there, and nobody is at ease after it. It is not the alarm, and brings no help */
export function tip(w: World, p: P) {
  for (const g of w.guards) g.brain!.wary = true;
  const free = w.guards.filter(g => g.alive && !g.ride && g.brain!.mood === 'routine' && !g.post!.keep && g.post!.role !== 'leader' && g.post!.role !== 'radio').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  for (const g of free.slice(0, 4)) seek(w, g, p); for (const t of w.trucks) t.send(about(w, p, 30));
}
/** this man goes to search about p */
export function seek(w: World, g: Man, p: P) { const b = g.brain!; g.sit = false; b.wary = true; b.last = about(w, p, 30); b.lastT = w.time; b.step = 0; mood(g, 'search', w); }
/** what a man riding in a truck sees */
export const glance = (w: World, g: Man, dt: number) => look(w, g, dt);
/** this man is now sure there is an enemy about; a moment later he shouts it */
export function raise(w: World, g: Man, who: Man | null, err: number) {
  const b = g.brain!; if (who) { b.last = about(w, who, err); b.lastT = w.time; }
  if (b.mood === 'alert') return; mood(g, 'alert', w); g.sit = false; b.wary = true; b.react = 0.5 + w.rng.next() * 0.9; b.shoutT = w.time + 0.7 + w.rng.next() * 0.9;
}
/** he tells the men about him what he knows: that there is an enemy, and roughly which way */
function shout(w: World, g: Man) {
  g.brain!.calledT = w.time;
  w.emit({ type: 'shout', x: g.x, y: g.y + 1.6, z: g.z, k: 1 }); const b = g.brain!, f = w.map.yard; let near = Math.hypot(g.x - f.x, g.z - f.z) < 130;
  for (const o of w.guards) if (o !== g && o.alive && Math.hypot(o.x - g.x, o.z - g.z) < 130) { const c = o.brain!; if (b.last && !c.sees && w.time - c.lastT > 5) { c.last = about(w, b.last, 15 + 0.2 * Math.hypot(b.last.x - g.x, b.last.z - g.z)); c.lastT = w.time - 2; } if (c.mood !== 'alert') { mood(o, 'alert', w); o.sit = false; c.wary = true; c.react = 0.8 + w.rng.next() * 1.5; } }
  if (near) w.alarm();
}

function look(w: World, g: Man, dt: number) {
  const b = g.brain!, e = g.eye(), base = SIGHT[w.setup.light] * (b.mood === 'alert' ? 1.7 : b.mood === 'routine' ? b.wary ? 1.15 : 1 : 1.3) * (g.perch ? 1.25 : 1); let best = 0; b.sees = null;
  for (const m of w.squad) {
    if (!m.alive) continue; const dx = m.x - g.x, dz = m.z - g.z, d = Math.hypot(dx, dz), off = Math.abs(angleDiff(g.yaw, Math.atan2(dx, dz)));
    let far = base * m.show; for (const l of w.map.lamps) if (Math.hypot(l.x - m.x, l.z - m.z) < l.reach) far = Math.max(far, 260 * m.show);
    for (const t of w.trucks) if (t.shines(m)) far = Math.max(far, 110 * m.show);
    if (w.time - m.shotT < 0.4 && w.setup.light !== 'day') far = Math.max(far, 170);
    const cover = w.map.terrain.cover[w.map.terrain.idxAt(m.x, m.z)]; if (m.low > 1.4) far *= 1 - cover * 0.6;
    if (d > far || (off > 1.0 && d > 5) ) continue;
    const c = m.chest(), v = Math.max(w.space.sight(e.x, e.y, e.z, c.x, c.y, c.z), 0.8 * w.space.sight(e.x, e.y, e.z, c.x, m.y + m.eyeUp, c.z)); if (v < 0.15) continue;
    const k = v * (1 - d / far) * (off > 0.6 ? 0.45 : 1); if (k > best) { best = k; b.sees = m; }
  }
  b.sure = clamp(b.sure + (best > 0 ? dt * (0.35 + best * 3.2) * (b.mood === 'alert' ? 3 : 1) : -dt * 0.12), 0, 1);
  if (b.sees && b.sure >= 1) { b.last = { x: b.sees.x, z: b.sees.z }; b.lastT = w.time; if (b.mood === 'alert' && b.shoutT < 0 && w.time - b.calledT > 12) b.shoutT = w.time + 0.5; raise(w, g, b.sees, 1); }
  else { if (b.sees && b.sure > 0.45 && b.mood === 'routine') { b.last = about(w, b.sees, 6); b.lastT = w.time; mood(g, 'suspicious', w); } if (b.sure < 1) b.sees = null; }
  // a dead friend is as good as a shot
  for (const o of w.guards) if (!o.alive && o.deadT > 1 && !b.found.has(o)) {
    const d = Math.hypot(o.x - g.x, o.z - g.z), lit = w.map.lamps.some(l => Math.hypot(l.x - o.x, l.z - o.z) < l.reach), far = w.setup.light === 'night' ? lit ? 60 : 16 : 90;
    if (d < far && (d < 4 || Math.abs(angleDiff(g.yaw, Math.atan2(o.x - g.x, o.z - g.z))) < 0.95) && w.space.sight(e.x, e.y, e.z, o.x, o.y + 0.3, o.z) > 0.2) { b.found.add(o); if (b.mood !== 'alert') { b.last ??= about(w, o, 50); raise(w, g, null, 0); } }
  }
}
const turn = (g: Man, yaw: number, dt: number, k = 4) => { g.yaw += angleDiff(g.yaw, yaw) * Math.min(1, dt * k); };

export function think(w: World, g: Man, dt: number) {
  const b = g.brain!, post = g.post!; b.thinkT -= dt; b.nerve = Math.max(0, b.nerve - dt * 0.02);
  if (b.thinkT <= 0) { b.thinkT = 0.1; look(w, g, 0.1); }
  if (b.shoutT > 0 && w.time > b.shoutT) { b.shoutT = -1; shout(w, g); }
  if (b.mood === 'routine') {
    g.aim = false; g.stance = 0; const p = post.route[b.leg % post.route.length], there = g.perch ? true : w.go(g, p.x, p.z, 1.25, dt, 0.8); if (!there) { g.sit = false; return; }
    g.sit = !!post.sit && w.alarmT < 0 && !b.wary; b.waitT -= dt; b.lookT -= dt; w.move(g, 0, 0, dt);
    if (b.lookT <= 0) { b.lookT = 2.5 + w.rng.next() * 5; b.look = post.face !== undefined ? post.face + (w.rng.next() * 2 - 1) * (post.sweep ?? 1) * (b.wary ? 1.4 : 1) : g.yaw + (w.rng.next() * 2 - 1) * 1.6; }
    turn(g, b.look, dt, 1.6); if (b.waitT <= 0) { b.waitT = w.rng.range(post.wait[0], post.wait[1]) * (b.wary ? 0.6 : 1); b.leg += b.wary && post.route.length > 2 ? 1 + (Math.imul(b.leg + w.setup.seed, 2654435761) >>> 8) % (post.route.length - 1) : 1; }
    return;
  }
  if (b.mood === 'suspicious') {
    const since = w.time - b.moodT; g.sit = false; g.aim = since < 6; const p = b.last!;
    if (since < 5 || g.perch || !p) { w.move(g, 0, 0, dt); if (p) turn(g, Math.atan2(p.x - g.x, p.z - g.z), dt, 3); }
    else if (since < 45 && !post.keep && post.role !== 'radio' && post.role !== 'leader') { // he goes a little way to see
      if (!b.goal) { const d = Math.hypot(p.x - g.x, p.z - g.z), k = Math.min(1, 45 / Math.max(1, d)); b.goal = { x: g.x + (p.x - g.x) * k, z: g.z + (p.z - g.z) * k }; }
      if (w.go(g, b.goal.x, b.goal.z, 1.5, dt, 1.5)) { b.lookT -= dt; if (b.lookT <= 0) { b.lookT = 1.8; b.look = g.yaw + (w.rng.next() * 2 - 1) * 1.8; } turn(g, b.look, dt, 2); }
    } else w.move(g, 0, 0, dt);
    if (since > 60 || (post.role !== 'patrol' && since > 40)) { b.sure = 0; mood(g, 'routine', w); }
    return;
  }
  if (b.mood === 'search') {
    g.aim = true; g.stance = 0; hunt(w, g, dt);
    if (w.time - b.moodT > 240 || b.step > 6) { b.sure = 0; b.nerve = 0; b.step = 0; b.pal = null; b.sector = -1; mood(g, 'routine', w); }
    return;
  }
  // alert
  g.sit = false; const see = b.sees, since = w.time - b.lastT, p = b.last; b.react -= dt;
  if (b.react > 0) { w.move(g, 0, 0, dt); g.stance = 1; if (p) turn(g, Math.atan2(p.x - g.x, p.z - g.z), dt, 5); return; }
  if ((post.role === 'leader' || post.role === 'radio') && !see) { // to the lee of the house, or to the set
    const far = (q: P) => p ? Math.hypot(q.x - p.x, q.z - p.z) : 0, h = post.role === 'radio' ? post.route[0] : w.map.shelter.reduce((a, q) => far(q) > far(a) ? q : a); g.aim = false; g.stance = w.go(g, h.x, h.z, 3.6, dt, 1.2) ? 1 : 0;
    if (w.time - b.moodT > 150) { b.sure = 0; b.nerve = 0; mood(g, 'routine', w); } return;
  }
  g.aim = true;
  if (see) {
    const d = Math.hypot(see.x - g.x, see.z - g.z); turn(g, Math.atan2(see.x - g.x, see.z - g.z), dt, 8); if (b.fireT > w.time || !b.cover && !b.flank) w.move(g, 0, 0, dt); g.stance = d > 25 && w.time - g.shotT < 4 ? 1 : 0; settle(g, see, dt); if (myTurn(w, g, d)) { b.cover = null; if (g.suppressed > 0.7) g.stance = 1; shoot(w, g, see.chest(), d, 1, dt, see); } else if (!around(w, g, see, dt)) shelter(w, g, see, dt);
  } else if (p) {
    b.cover = null; b.track = Math.max(0, b.track - dt * 0.5);
    const d = Math.hypot(p.x - g.x, p.z - g.z);
    if (since < 6 && d < 260) { turn(g, Math.atan2(p.x - g.x, p.z - g.z), dt, 6); w.move(g, 0, 0, dt); if (g.id % 2 && myTurn(w, g, d)) shoot(w, g, { x: p.x, y: w.space.y(p.x, p.z) + 0.6, z: p.z }, d, 2.4, dt); else g.stance = 1; }
    else if (post.keep) stand(w, g, p, dt);
    else if (around(w, g, p, dt)) { if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 5); }
    else if (d > 45) { g.stance = 0; w.go(g, p.x + (g.x - p.x) / d * 38, p.z + (g.z - p.z) / d * 38, 3.4, dt, 4); if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 5); }
    else { w.move(g, 0, 0, dt); g.stance = 1; turn(g, Math.atan2(p.x - g.x, p.z - g.z) + Math.sin(w.time * 0.6 + g.id) * 0.4, dt, 3); if (since > 25) mood(g, 'search', w); }
    if (since > 70) mood(g, 'search', w);
  } else { w.move(g, 0, 0, dt); g.stance = 1; turn(g, b.look, dt, 2); b.lookT -= dt; if (b.lookT <= 0) { b.lookT = 1.5; b.look = g.yaw + (w.rng.next() * 2 - 1) * 2; } if (w.time - b.moodT > 40) mood(g, 'search', w); }
}
const hunting = (o: Man) => o.alive && !o.post!.keep && o.post!.role !== 'leader' && o.post!.role !== 'radio' && (o.brain!.mood === 'alert' || o.brain!.mood === 'search');
/** men hunt two by two, and each pair has its own piece of ground. True for the man who leads the pair */
function pair(w: World, g: Man): boolean {
  const b = g.brain!; if (b.pal && (!hunting(b.pal) || b.pal.brain!.pal !== g)) b.pal = null;
  if (!b.pal) { let best = 150; for (const o of w.guards) if (o !== g && hunting(o)) { const q = o.brain!.pal, d = Math.hypot(o.x - g.x, o.z - g.z); if (d < best && !(q && hunting(q) && q.brain!.pal === o)) { best = d; b.pal = o; } } if (b.pal) { b.pal.brain!.pal = g; if (b.pal.brain!.sector >= 0) b.sector = b.pal.brain!.sector; } }
  if (b.sector < 0) { const used = new Set<number>(); for (const o of w.guards) if (o !== g && hunting(o)) used.add(o.brain!.sector); let k = 0; while (used.has(k)) k++; b.sector = k; }
  if (b.pal) b.pal.brain!.sector = b.sector; return !b.pal || g.id < b.pal.id;
}
/** a man who keeps his post watches from it, towards the trouble */
function stand(w: World, g: Man, p: P, dt: number) {
  const r = g.post!.route[0]; if (!g.perch && Math.hypot(r.x - g.x, r.z - g.z) > 7) { g.stance = 0; w.go(g, r.x, r.z, 2.6, dt, 2); if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 4); return; }
  w.move(g, 0, 0, dt); g.stance = 1; turn(g, Math.atan2(p.x - g.x, p.z - g.z) + Math.sin(w.time * 0.5 + g.id) * 0.7, dt, 3);
}
/** every second pair works round to the enemy's side while the others hold him; false when it is not for this man, or he is there */
function around(w: World, g: Man, p: P, dt: number): boolean {
  const b = g.brain!; if (g.post!.keep || g.post!.role === 'leader' || g.post!.role === 'radio') return false; pair(w, g); if (b.sector % 2 === 0) { b.flank = null; return false; }
  const d = Math.hypot(p.x - g.x, p.z - g.z);
  if (!b.flankOf || Math.hypot(b.flankOf.x - p.x, b.flankOf.z - p.z) > 35) {
    b.flankOf = { x: p.x, z: p.z }; b.flank = null; if (d > 30) { const a = Math.atan2(g.x - p.x, g.z - p.z) + (b.sector % 4 === 1 ? 1.3 : -1.3), r = Math.min(60, d * 0.7), q = w.pf.nearestPassable(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, 'foot'); b.flank = { x: q.x + (g.id % 3 - 1) * 2, z: q.z }; }
  }
  if (!b.flank) return false; g.stance = 0; if (w.go(g, b.flank.x, b.flank.z, 3.4, dt, 4)) { b.flank = null; return false; } return true;
}
/** the search: each pair works outwards over its own ground from where the enemy was last known to be; the second man keeps a few steps off the first */
function hunt(w: World, g: Man, dt: number) {
  const b = g.brain!, p = b.last ?? w.map.yard; if (g.post!.keep || g.post!.role === 'leader' || g.post!.role === 'radio') { stand(w, g, p, dt); return; }
  const off = Math.hypot(p.x - g.x, p.z - g.z) > 100; if (off && !b.step) b.moodT = w.time; // (his time to search runs from when he gets there)
  b.flank = b.flankOf = b.cover = null; const lead = pair(w, g), pal = b.pal, glance = (far: number) => { b.lookT -= dt; if (b.lookT <= 0) { b.lookT = 1.5; b.look = g.yaw + (w.rng.next() * 2 - 1) * far; } turn(g, b.look, dt, 2.5); };
  if (!lead && pal) { b.step = pal.brain!.step; const s = Math.sin(pal.yaw), c = Math.cos(pal.yaw), far = Math.hypot(pal.x - g.x, pal.z - g.z); if (pal.brain!.mood === 'search' && far > 9) { w.go(g, pal.x + c * 6 - s * 3, pal.z - s * 6 - c * 3, far > 20 ? 3.8 : off && !b.step ? 3.4 : 2.3, dt, 2); if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z), dt, 3); } else { w.move(g, 0, 0, dt); glance(2.4); } return; }
  if (!b.goal) { const a = b.sector * 2.4 + (b.step % 2 ? 0.55 : -0.55), r = 12 + b.step * 20, q = w.pf.nearestPassable(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, 'foot'); if (!w.pf.connected(g.x, g.z, q.x, q.z, 'foot')) { b.step++; return; } b.goal = { x: q.x, z: q.z }; b.waitT = 5 + w.rng.next() * 4; b.goalT = w.time + (b.step ? 50 : 240); }
  if (w.time > b.goalT) { b.goal = null; b.step++; return; } // (too long a way round: he tries elsewhere)
  if (w.go(g, b.goal.x, b.goal.z, off && !b.step ? 3.2 : 2.1, dt, 3)) { b.waitT -= dt; glance(2); if (b.waitT <= 0) { b.goal = null; b.step++; } }
  else if (g.path[0]) turn(g, Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z) + Math.sin(w.time * 0.9 + g.id) * 0.5, dt, 3);
}
/** he steadies the longer he has his man in view; a man who runs across him or throws himself down must be found afresh */
function settle(g: Man, m: Man, dt: number) { const b = g.brain!; b.track = Math.abs(m.low - m.stance) > 0.15 ? Math.min(b.track, 0.6) : Math.min(12, b.track + dt * (g.suppressed > 0.4 ? 0.2 : 1)); }
/** two men fire at a near enemy, three at a far one, by turns; the others keep down */
function myTurn(w: World, g: Man, d: number) {
  const b = g.brain!; if (b.fireT > w.time) return true; if (b.fireT > 0) { b.fireT = -1; b.restT = w.time + 1.5; } if (b.restT > w.time || g.reloadT || !g.mag && !g.spare) return false;
  let n = 0; for (const o of w.guards) if (o !== g && o.alive && o.brain!.fireT > w.time) n++;
  if (n >= (d < 60 ? 2 : 3)) return false; b.fireT = w.time + 4 + w.rng.next() * 3; return true;
}
/** out of his turn he gets behind something close at hand, or crouches where he is */
function shelter(w: World, g: Man, m: Man, dt: number) {
  const b = g.brain!, e = m.eye(); g.stance = 1; if (!g.mag) w.reload(g); if (g.perch) return;
  if (w.time > b.coverT) {
    b.coverT = w.time + 3; b.cover = null; let best = 13;
    for (let i = 0; i < 12; i++) { const a = i * 0.524 + w.rng.next() * 0.5, r = 2 + w.rng.next() * 8, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (r < best && w.pf.isPassable(x, z, 'foot') && Math.hypot(x - m.x, z - m.z) > 6 && w.space.sight(e.x, e.y, e.z, x, w.space.y(x, z) + 0.75, z) < 0.1) { best = r; b.cover = { x, z }; } }
  }
  if (b.cover) { const far = Math.hypot(b.cover.x - g.x, b.cover.z - g.z) > 0.8; if (far) g.stance = 0; w.go(g, b.cover.x, b.cover.z, 3.2, dt, 0.8); } else w.move(g, 0, 0, dt);
}
function shoot(w: World, g: Man, at: { x: number; y: number; z: number }, d: number, wild: number, dt: number, m?: Man) {
  const b = g.brain!; b.burstT -= dt; if (!g.mag) { w.reload(g); return; } if (g.reloadT || d > 420 || g.aimK < 0.8) return;
  if (b.burst <= 0) { if (b.burstT > 0) return; b.burst = 1 + Math.floor(w.rng.next() * 4); }
  if (g.cycleT) return; const e = g.eye(); if (w.space.sight(e.x, e.y, e.z, at.x, at.y + 0.2, at.z) < 0.05) return;
  if (w.guards.some(o => { if (o === g || !o.alive) return false; const x = o.x - g.x, z = o.z - g.z, f = (x * (at.x - e.x) + z * (at.z - e.z)) / Math.max(1, d); return f > 0.3 && f < Math.min(d, 60) && Math.abs(x * (at.z - e.z) - z * (at.x - e.x)) / Math.max(1, d) < 0.45 + f * 0.012; })) return; // (not through a comrade)
  // how well he shoots: by the range (open sights are poor beyond 100 m), the light, how long he has had his mark, how it moves across him, and what is coming back at him
  const dx = at.x - e.x, dz = at.z - e.z, across = m ? Math.abs(m.vx * dz - m.vz * dx) / Math.max(1, d) : 0, s = solveCache(g, d), err = (0.0055 + (w.setup.light === 'night' ? 0.0045 : 0)) * wild * (1 + HURRY * Math.exp(-b.track / 2.2)) * (1 + across * 0.45) * (1 + Math.max(0, d - 100) / 120) * (1 + g.suppressed * 1.5);
  w.fire(g, Math.atan2(dx, dz) + w.rng.gauss() * err, Math.atan2(at.y - e.y, d) + s + w.rng.gauss() * err * 0.7, null, true);
  if (--b.burst <= 0) b.burstT = 0.9 + w.rng.next() * 1.8 + d / 200;
}
const drops = new Map<number, number>();
function solveCache(g: Man, d: number) { const k = Math.round(d / 25); let v = drops.get(k); if (v === undefined) drops.set(k, v = solve(g.weapon, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: Math.max(10, k * 25) }, null).up); return v; }
