// The men you are not: each keeps with the man he follows, holds where he is put, goes where he is sent, and shoots only when he is told
// to, is let loose, or is being shot at.
import { angleDiff } from '../core/math';
import { solve } from './ballistics';
import { exposed, hunt, peek, seek } from './cover';
import type { Man } from './man';
import type { World } from './world';

const turn = (m: Man, yaw: number, dt: number, k = 5) => { m.yaw += angleDiff(m.yaw, yaw) * Math.min(1, dt * k); };
/** he gets behind something and keeps down there; true while that is what he is about */
function shelter(w: World, m: Man, dt: number): boolean {
  if (m.hunt) { hunt(w, m); w.move(m, 0, 0, dt); if (!m.stance) m.stance = 1; return true; }
  const c = m.cover; if (!c) return false; const d = Math.hypot(c.x - m.x, c.z - m.z);
  if (d > 0.7 && m.closing) { m.stance = d > 1.3 ? 0 : 1; if (w.go(m, c.x, c.z, m.stance ? 1.8 : 4.4, dt, 0.6)) m.closing = false; return true; }
  m.closing = false; return false;
}
export function mate(w: World, m: Man, dt: number) {
  const o = m.order; m.aim = false;
  if (m.bandageT) { w.move(m, 0, 0, dt); return; }
  if (m.bleed && w.time - m.hitT > 2 && (!m.hunt && !(m.cover && m.closing) || w.time - m.hitT > 8)) { w.bandage(m); return; }
  if (!m.mag && !m.reloadT) w.reload(m);
  // a shot you have called for
  const r = w.request;
  if (r && m.role === 'sniper') {
    w.move(m, 0, 0, dt); m.aim = true; const up = peek(w, m, r.call.man?.alive ? r.call.man.chest() : r.call.p, 0.08); if (up !== null && up < m.stance) m.stance = up; const p = r.call.man?.alive ? r.call.man.chest() : r.call.p, e = m.eye(); turn(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 6); m.pitch = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z));
    if (w.time >= r.t && m.aimK > 0.95 && Math.abs(m.low - m.stance) < 0.1 && w.ready(m)) {
      // he holds what you gave him: a wrong wind call is a miss
      const er = m.low > 1.6 ? 0.00012 : m.low > 0.6 ? 0.0005 : 0.0011; m.dialUp = r.call.up / 1000; m.dialRight = r.call.wind / 1000;
      w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, m.pitch + w.rng.gauss() * er, { man: r.call.man, p }); m.dialUp = m.dialRight = 0; w.request = null;
    }
    return;
  }
  // in danger he gets behind something, but an order to go somewhere, or a leader who moves off, comes first
  const lead = o.kind === 'follow' ? o.lead ?? w.me : null, off = lead ? Math.hypot(lead.x - m.x, lead.z - m.z) : 0, leave = o.kind === 'move' || (!!lead && (off > 20 || (off > 9 && lead.speed > 0.3))), danger = w.time - m.dangerT < 10;
  if (leave) { if (m.cover || m.hunt) { m.cover = m.hunt = null; m.closing = !!lead; } }
  else {
    if (lead && m.cover && w.time - m.dangerT > 14) { m.cover = null; m.closing = false; } // it is over: back to his place
    const again = m.cover && !m.closing && w.time - m.cover.t > 4 && w.time - m.dangerT < 1 && exposed(w, m, m.cover.low);
    if (!m.hunt && (m.settle || (danger && (!m.cover || again)))) { const c = o.kind === 'hold' ? o : m; seek(w, m, { x: c.x, z: c.z }, m.settle && !danger ? 8 : 14); m.settle = false; m.closing = true; }
    if (shelter(w, m, dt)) return;
  }
  // under fire, or let loose
  const hot = !(leave && (o.kind === 'move' || off > 20)) && (m.free || w.time - m.hitT < 12 || m.suppressed > 0.4 || (!!m.cover && danger));
  if (hot) {
    const e = m.eye(); let foe: Man | null = null, up: 0 | 1 | 2 = 1, bd = m.role === 'sniper' ? 900 : 330;
    for (const g of w.guards) { if (!g.alive || (!m.free && g.brain!.mood !== 'alert')) continue; const c = g.chest(), d = Math.hypot(g.x - m.x, g.z - m.z); if (d >= bd) continue; const s = m.cover ? peek(w, m, { ...c, y: c.y + 0.2 }) : w.space.sight(e.x, e.y, e.z, c.x, c.y + 0.2, c.z) > 0.15 ? m.stance || 1 : null; if (s !== null) { bd = d; foe = g; up = s; } }
    // from cover he comes up for a few seconds and goes down again, sooner if it is hot
    if (foe && m.cover && up < m.cover.low) { if (w.time > m.popT + 5.5) m.popT = w.time + w.rng.next() * 0.8; const t = w.time - m.popT; if (t < 0 || t > 3 || m.suppressed > 0.9 || m.reloadT || !m.mag) foe = null; }
    if (foe) {
      const p = foe.chest(); w.move(m, 0, 0, dt); m.aim = true; m.stance = up; turn(m, Math.atan2(p.x - e.x, p.z - e.z), dt, 7);
      if (w.ready(m) && m.aimK > 0.95 && Math.abs(m.low - m.stance) < 0.15 && w.time - m.shotT > (m.role === 'sniper' ? 3.2 : 0.8 + bd / 250) && Math.abs(angleDiff(m.yaw, Math.atan2(p.x - e.x, p.z - e.z))) < 0.05) {
        const s = solve(m.weapon, e, p, null), er = (m.role === 'sniper' ? 0.0007 : 0.0024); w.fire(m, Math.atan2(p.x - e.x, p.z - e.z) + w.rng.gauss() * er, Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) + s.up + w.rng.gauss() * er, { man: foe, p }, true);
      }
      return;
    }
  }
  m.pitch *= 1 - Math.min(1, dt * 2);
  if (m.cover) { w.move(m, 0, 0, dt); m.stance = w.time < m.peekT ? Math.min(m.peekS, m.cover.low) as 0 | 1 | 2 : m.cover.low; return; }
  if (!leave && w.time < m.peekT && m.peekS < m.stance) { w.move(m, 0, 0, dt); m.stance = m.peekS; return; }
  if (o.kind === 'follow') {
    const you = o.lead ?? w.me; if (!you.alive || you === m) { w.order(m, 'hold'); return; }
    // each has a place of his own behind the leader, by the way he last walked: turning your head does not move them
    const i = w.squad.filter(q => q !== you && q.alive && q.order.kind === 'follow' && (q.order.lead ?? w.me) === you).indexOf(m), s = Math.sin(you.way), c = Math.cos(you.way), back = 3 + Math.floor(i / 2) * 3, side = i % 2 ? -2.2 : 2.2;
    const d = Math.hypot(you.x - m.x, you.z - m.z), bx = you.x - s * back - c * side, bz = you.z - c * back + s * side; if (d > back + (you.speed > 0.3 ? 1 : 2.5)) m.closing = true;
    if (m.closing) { m.stance = d > 18 ? 0 : you.stance; if (d > 45) m.stance = 0; w.go(m, bx, bz, d > 14 ? 4.6 : m.stance === 2 ? 0.6 : m.stance === 1 ? 1.5 : Math.max(2.1, Math.min(4.6, you.speed + 0.3)), dt, 1.2) && (m.closing = false); }
    else { m.stance = you.stance; m.path = []; w.move(m, 0, 0, dt); if (you.speed < 0.3) turn(m, you.yaw, dt, 1.5); }
  } else if (o.kind === 'move') { m.stance = danger ? 0 : m.stance === 2 ? 1 : m.stance; if (w.go(m, o.x, o.z, danger ? 4.4 : m.stance ? 1.5 : 2.4, dt, 0.9)) { m.order = { ...o, kind: 'hold' }; w.say(m.title, 'In position.'); m.stance = 2; m.settle = true; } }
  else w.move(m, 0, 0, dt);
}
