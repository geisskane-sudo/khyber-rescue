// The men you are not: each keeps with the man he follows, holds where he is put, goes where he is sent, and shoots only when he is told
// to, is let loose, or is being shot at.
import { angleDiff } from '../core/math';
import { solve } from './ballistics';
import type { Man } from './man';
import type { World } from './world';

const turn = (m: Man, yaw: number, dt: number, k = 5) => { m.yaw += angleDiff(m.yaw, yaw) * Math.min(1, dt * k); };
export function mate(w: World, m: Man, dt: number) {
  const o = m.order; m.aim = false;
  if (m.bandageT) { w.move(m, 0, 0, dt); return; }
  if (m.bleed && w.time - m.hitT > 2) { w.bandage(m); return; }
  if (!m.mag && !m.reloadT) w.reload(m);
  // a shot you have called for
  const r = w.request;
  if (r && m.role === 'sniper') {
    w.move(m, 0, 0, dt); m.aim = true; const p = r.call.man?.alive ? r.call.man.chest() : r.call.p, e = m.eye(); turn(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 6); m.pitch = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z));
    if (w.time >= r.t && m.aimK > 0.95 && w.ready(m)) {
      // he holds what you gave him: a wrong wind call is a miss
      const er = m.low > 1.6 ? 0.00012 : m.low > 0.6 ? 0.0005 : 0.0011; m.dialUp = r.call.up / 1000; m.dialRight = r.call.wind / 1000;
      w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, m.pitch + w.rng.gauss() * er, { man: r.call.man, p }); m.dialUp = m.dialRight = 0; w.request = null;
    }
    return;
  }
  // under fire, or let loose
  const hot = m.free || w.time - m.hitT < 12 || m.suppressed > 0.4;
  if (hot) {
    const e = m.eye(); let foe: Man | null = null, bd = m.role === 'sniper' ? 900 : 330;
    for (const g of w.guards) { if (!g.alive || (!m.free && g.brain!.mood !== 'alert')) continue; const c = g.chest(), d = Math.hypot(g.x - m.x, g.z - m.z); if (d < bd && w.space.sight(e.x, e.y, e.z, c.x, c.y + 0.2, c.z) > 0.15) { bd = d; foe = g; } }
    if (foe) {
      const p = foe.chest(); w.move(m, 0, 0, dt); m.aim = true; if (m.stance === 0) m.stance = 1; turn(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 7);
      if (w.ready(m) && m.aimK > 0.95 && w.time - m.shotT > (m.role === 'sniper' ? 3.2 : 0.8 + bd / 250) && Math.abs(angleDiff(m.yaw, Math.atan2(p.x - e.x, p.z - e.z))) < 0.05) {
        const s = solve(m.weapon, e, p, null), er = (m.role === 'sniper' ? 0.0007 : 0.0024); w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) + s.up + w.rng.gauss() * er, { man: foe, p }, true);
      }
      return;
    }
  }
  m.pitch *= 1 - Math.min(1, dt * 2);
  if (o.kind === 'follow') {
    const you = o.lead ?? w.me; if (!you.alive || you === m) { w.order(m, 'hold'); return; }
    // each has a place of his own behind the leader, by the way he last walked: turning your head does not move them
    const i = w.squad.filter(q => q !== you && q.alive && q.order.kind === 'follow' && (q.order.lead ?? w.me) === you).indexOf(m), s = Math.sin(you.way), c = Math.cos(you.way), back = 3 + Math.floor(i / 2) * 3, side = i % 2 ? -2.2 : 2.2;
    const d = Math.hypot(you.x - m.x, you.z - m.z), bx = you.x - s * back - c * side, bz = you.z - c * back + s * side; if (d > back + (you.speed > 0.3 ? 1 : 2.5)) m.closing = true;
    if (m.closing) { m.stance = d > 18 ? 0 : you.stance; if (d > 45) m.stance = 0; w.go(m, bx, bz, d > 14 ? 4.6 : m.stance === 2 ? 0.6 : m.stance === 1 ? 1.5 : Math.max(2.1, Math.min(4.6, you.speed + 0.3)), dt, 1.2) && (m.closing = false); }
    else { m.stance = you.stance; m.path = []; w.move(m, 0, 0, dt); if (you.speed < 0.3) turn(m, you.yaw, dt, 1.5); }
  } else if (o.kind === 'move') { m.stance = m.stance === 2 ? 1 : m.stance; if (w.go(m, o.x, o.z, m.stance ? 1.5 : 2.4, dt, 0.9)) { m.order = { ...o, kind: 'hold' }; w.say(m.title, 'In position.'); m.stance = 2; } }
  else w.move(m, 0, 0, dt);
}
