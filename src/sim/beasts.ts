// Dogs and goats. A dog hears, sees and above all smells: go round him down the wind. His barking brings the nearest
// guards to look, no more than that. Goats scatter from a man who comes too near, and the noise may be noticed.
import { angleDiff, clamp } from '../core/math';
import type { P } from '../map/compound';
import type { P3 } from './ballistics';
import type { World } from './world';
import type { Man } from './man';
import { drawn } from './guards';

/** how far off guards may take notice of the noise (m) */
const BARK = 130, BLEAT = 70;
let ID = 1;
export class Beast {
  id = ID++; y = 0; speed = 0; phase = 0; alive = true; deadT = 0; fallYaw = 0; lie = 0;
  /** how sure he is that a stranger is about, 0–1 */ stir = 0; foe: P | null = null; roused = 0; private goal: P | null = null; private restT: number; private thinkT: number; private voiceT = 0; private said = 0; private toldT = -99; private fleeT = 0; private idleT: number;
  constructor(public kind: 'dog' | 'goat', public x: number, public z: number, public yaw: number, public home: P, public roam: number, w: World) { this.restT = w.wild.range(1, 20); this.thinkT = w.wild.next() * 0.2; this.idleT = w.wild.range(20, 120); }
  /** the line through the body that a bullet can strike, and how thick it is */
  body(): { a: P3; b: P3; r: number } { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), h = this.y + (this.lie > 0.5 ? 0.2 : this.kind === 'dog' ? 0.45 : 0.52); return { a: { x: this.x - s * 0.3, y: h, z: this.z - c * 0.3 }, b: { x: this.x + s * 0.42, y: h + 0.1, z: this.z + c * 0.42 }, r: 0.16 }; }
  kill(yaw: number) { this.alive = false; this.fallYaw = yaw; this.speed = 0; }

  step(w: World, dt: number) {
    if (!this.alive) { this.deadT += dt; return; }
    this.thinkT -= dt; if (this.thinkT <= 0) { this.thinkT = 0.2; if (this.kind === 'dog') this.sniff(w, 0.2); else this.shy(w); }
    if (this.kind === 'dog') this.dog(w, dt); else this.goat(w, dt);
    this.lie = clamp(this.lie + (this.speed < 0.05 && this.restT > 6 && !this.roused && this.fleeT <= 0 ? dt * 0.5 : -dt * 2.5), 0, 1); const y = w.space.walkY(this.x, this.z); this.y += (y - this.y) * Math.min(1, dt * 12);
  }
  /** how strongly he has wind of this man: by nose, ear and eye; 0 is not at all */
  sense(w: World, m: Man): number {
    const dx = this.x - m.x, dz = this.z - m.z, d = Math.hypot(dx, dz); if (d > 75) return 0; const v = w.wind.at(this.x, this.z, 1, w.time), s = Math.hypot(v.x, v.z) || 1, along = (dx * v.x + dz * v.z) / (Math.max(d, 0.1) * s);
    const nose = 9 + 46 * Math.max(0, along) ** 2 * Math.min(1, s / 1.5), ear = m.speed < 0.15 ? 0 : m.speed > 3 ? 55 : m.low > 1.5 ? 5 : m.low > 0.5 ? 10 : 22, eye = d < 45 && w.space.sight(this.x, this.y + 0.6, this.z, m.x, m.chest().y, m.z) > 0.2 ? (w.setup.light === 'night' ? 20 : 40) * m.show : 0;
    return clamp(1 - d / Math.max(nose, ear, eye), 0, 1);
  }
  private sniff(w: World, dt: number) {
    let best = 0; for (const m of w.squad) if (m.alive) { const k = this.sense(w, m); if (k > best) { best = k; this.foe = { x: m.x, z: m.z }; } }
    this.stir = clamp(this.stir + (best > 0 ? dt * (0.12 + best * 0.9) : -dt * 0.08), 0, 1); if (this.stir >= 1) this.roused = 7; else if (this.roused > 0) this.roused = Math.max(0, this.roused - dt);
  }
  private dog(w: World, dt: number) {
    this.voiceT -= dt; const f = this.foe;
    if (this.roused > 0 && f) {
      this.restT = 3; this.goal = null; const d = Math.hypot(f.x - this.x, f.z - this.z), H = Math.hypot(this.x - this.home.x, this.z - this.home.z); this.face(Math.atan2(f.x - this.x, f.z - this.z), dt, 6); if (d > 9 && H < this.roam) this.walk(w, f, 3, dt); else this.speed = 0;
      if (this.voiceT <= 0) { this.voice(w, 1); this.said++; this.voiceT = this.said % 4 ? 0.35 + w.wild.next() * 0.3 : 1.2 + w.wild.next() * 1.5; if (this.said >= 4 && w.time - this.toldT > 35) { this.toldT = w.time; drawn(w, this.x + (f.x - this.x) * 0.5, this.z + (f.z - this.z) * 0.5, BARK, 0.95, 3); } }
      return;
    }
    this.said = 0; // half sure: up, looking your way, a low growl that only you are near enough to hear
    if (this.stir > 0.35 && f) { this.restT = 2; this.speed = 0; this.face(Math.atan2(f.x - this.x, f.z - this.z), dt, 4); if (this.voiceT <= 0) { this.voice(w, 0.12); this.voiceT = 2; } return; }
    this.idleT -= dt; if (this.idleT <= 0) { this.idleT = w.wild.range(60, 240); this.voice(w, 0.8); } // (now and then he barks at nothing, and nobody heeds it)
    this.wander(w, 1.1, 8, 50, dt);
  }
  private shy(w: World) {
    if (this.fleeT > 0) return; for (const m of w.squad) if (m.alive) { const d = Math.hypot(m.x - this.x, m.z - this.z); if (d < (m.speed > 3 ? 18 : m.low > 1.5 ? 3.5 : m.low > 0.5 ? 6 : 9)) { this.scare(w, m); return; } }
  }
  /** off he goes, and those beside him with him */
  scare(w: World, from: P, k = 0) {
    if (!this.alive || this.kind !== 'goat' || this.fleeT > 0 || k > 3) return; const a = Math.atan2(this.x - from.x, this.z - from.z) + (w.wild.next() - 0.5) * 0.9, r = 14 + w.wild.next() * 12; this.goal = { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r }; this.fleeT = 4 + w.wild.next() * 3; if (w.wild.next() < 0.7) this.voice(w, 1);
    for (const o of w.beasts) if (o !== this && Math.hypot(o.x - this.x, o.z - this.z) < 6) o.scare(w, from, k + 1);
    if (!k && w.time - this.toldT > 30) { for (const o of w.beasts) if (o.kind === 'goat' && o.home === this.home) o.toldT = w.time; drawn(w, this.x, this.z, BLEAT, 0.6, 2); }
  }
  private goat(w: World, dt: number) {
    if (this.fleeT > 0 && this.goal) { this.fleeT -= dt; if (!this.walk(w, this.goal, 4, dt)) this.speed = 0; if (this.fleeT <= 0) { this.goal = null; this.restT = 4; } return; }
    this.idleT -= dt; if (this.idleT <= 0) { this.idleT = w.wild.range(40, 160); this.voice(w, 0.4); } this.wander(w, 0.6, 5, w.setup.light === 'night' ? 90 : 25, dt);
  }
  private wander(w: World, v: number, lo: number, hi: number, dt: number) {
    if (this.goal) { if (!this.walk(w, this.goal, v, dt) || Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < 0.6) { this.goal = null; this.restT = w.wild.range(lo, hi); } return; }
    this.speed = 0; this.restT -= dt; if (this.restT <= 0) { const a = w.wild.next() * 6.283, r = Math.sqrt(w.wild.next()) * this.roam * 0.6; this.goal = { x: this.home.x + Math.sin(a) * r, z: this.home.z + Math.cos(a) * r }; }
  }
  private face(yaw: number, dt: number, k: number) { this.yaw += angleDiff(this.yaw, yaw) * Math.min(1, dt * k); }
  /** a step towards p; false when something is in the way */
  private walk(w: World, p: P, v: number, dt: number): boolean {
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (d < 0.3) { this.speed = 0; return true; } this.face(Math.atan2(dx, dz), dt, 5);
    const nx = this.x + dx / d * v * dt, nz = this.z + dz / d * v * dt; if (!w.pf.isPassable(nx + dx / d * 0.5, nz + dz / d * 0.5, 'foot')) { this.speed = 0; return false; }
    const ox = this.x, oz = this.z; this.x = nx; this.z = nz; w.space.push(this, 0.3); this.speed = Math.hypot(this.x - ox, this.z - oz) / dt; this.phase += this.speed * dt * 4.5; return this.speed > v * 0.2;
  }
  private voice(w: World, k: number) { w.emit({ type: this.kind === 'dog' ? 'bark' : 'bleat', x: this.x, y: this.y + 0.6, z: this.z, k }); }
}
/** put them where the map says */
export function stock(w: World): Beast[] {
  const out: Beast[] = []; for (const h of w.map.beasts) for (let i = 0; i < h.n; i++) {
    const a = w.wild.next() * 6.283, r = h.n > 1 ? Math.sqrt(w.wild.next()) * h.roam * 0.6 : 0, q = w.pf.nearestPassable(h.at.x + Math.sin(a) * r, h.at.z + Math.cos(a) * r, 'foot'), b = new Beast(h.kind === 'dog' ? 'dog' : 'goat', q.x, q.z, w.wild.next() * 6.283, h.at, h.roam, w); w.space.push(b, 0.3); b.y = w.space.walkY(b.x, b.z); out.push(b);
  } return out;
}
/** a shot, or a bullet striking, near by: goats run, dogs bark */
export function startle(w: World, x: number, z: number, far: number) { for (const b of w.beasts) { const d = Math.hypot(b.x - x, b.z - z); if (!b.alive || d > far) continue; if (b.kind === 'goat') b.scare(w, { x, z }, 1); else { b.foe = { x, z }; b.stir = 1; b.roused = 5; } } }
