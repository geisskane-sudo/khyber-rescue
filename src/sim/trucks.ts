// A pickup that goes up and down the valley road with a few men aboard. They watch as they ride; at anything they see, or
// firing they hear over the engine, they stop, get down and search on foot, and when it is over they climb in and go on.
import { angleDiff, clamp } from '../core/math';
import type { P, Run } from '../map/compound';
import type { P3 } from './ballistics';
import type { World } from './world';
import { Brain, Man } from './man';
import { glance, raise, seek } from './guards';

/** seats: left, up, forward; the first is the driver's */
const SEATS: [number, number, number, number][] = [[0.38, 0.5, 0.35, 0], [-0.38, 0.5, 0.35, 0], [0.45, 0.78, -1.1, 1.3], [-0.45, 0.78, -1.6, -1.3]];
const LONG = 2.45, WIDE = 0.92;
export class Truck {
  x = 0; y = 0; z = 0; yaw = 0; pitch = 0; speed = 0; roll = 0; lights = false; /** the engine is wrecked */ dead = false; hurt = 0; crew: Man[] = []; way: 1 | -1 = 1; private at = 0; private waitT: number; private len: number[] = [0]; private halt = false; private call: { s: number; p: P } | null = null; private hum = 0; private stuck = 0;
  constructor(public run: Run, w: World) {
    for (let i = 1; i < run.road.length; i++) this.len.push(this.len[i - 1] + Math.hypot(run.road[i].x - run.road[i - 1].x, run.road[i].z - run.road[i - 1].z)); this.waitT = w.wild.range(...run.wait) * 0.5;
    for (let i = 0; i < Math.min(run.crew, SEATS.length); i++) { const m = new Man('guard', 'Road patrol', run.road[0].x, run.road[0].z, 'ak', { name: 'Road patrol', role: 'patrol', route: [{ ...run.road[0] }], wait: [4, 9] }); m.brain = new Brain(); m.brain.thinkT = w.wild.next() * 0.1; m.ride = this; m.sit = true; this.crew.push(m); }
    this.place(w); this.y = w.space.y(this.x, this.z); this.seat();
  }
  private get end() { return this.len[this.len.length - 1]; }
  private point(s: number): P { const L = this.len, q = clamp(s, 0, this.end); let i = 1; while (i < L.length - 1 && L[i] < q) i++; const k = (q - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1]), a = this.run.road[i - 1], b = this.run.road[i]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }
  private place(w: World) {
    const f = this.point(this.at + this.way * 1.6), b = this.point(this.at - this.way * 1.6); this.x = (f.x + b.x) / 2; this.z = (f.z + b.z) / 2; if (Math.hypot(f.x - b.x, f.z - b.z) > 0.5) this.yaw = Math.atan2(f.x - b.x, f.z - b.z);
    const s = Math.sin(this.yaw) * 1.5, c = Math.cos(this.yaw) * 1.5, u = w.space.y(this.x + s, this.z + c), d = w.space.y(this.x - s, this.z - c); this.pitch = Math.atan2(u - d, 3); this.y = (u + d) / 2;
  }
  /** a point given left, up and forward of the middle of the truck */
  out(l: number, u: number, f: number): P3 { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { x: this.x + c * l + s * f, y: this.y + u + Math.sin(this.pitch) * f, z: this.z - s * l + c * f }; }
  private seat() { this.crew.forEach((m, i) => { if (m.ride !== this) return; const p = this.out(SEATS[i][0], SEATS[i][1], SEATS[i][2]); m.x = p.x; m.y = p.y; m.z = p.z; m.sit = true; m.speed = m.vx = m.vz = 0; m.stance = 0; }); }
  /** how far (x, z) lies ahead and to the side */
  local(x: number, z: number) { const dx = x - this.x, dz = z - this.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { f: dx * s + dz * c, l: dx * c - dz * s }; }
  /** do the headlamps fall on this man? */
  shines(m: P) { if (!this.lights) return false; const q = this.local(m.x, m.z); return q.f > 1 && q.f < 95 && Math.abs(q.l) < 1.5 + q.f * 0.3; }
  /** the share of the line a→b at which it strikes the bodywork; null if it does not. The windows and the open back stop nothing */
  struck(a: P3, b: P3): { t: number; f: number } | null {
    if (Math.abs(a.x - this.x) > 25 || Math.abs(a.z - this.z) > 25) return null; const p = this.local(a.x, a.z), q = this.local(b.x, b.z); let t0 = 0, t1 = 1;
    for (const [u, v, lo, hi] of [[p.l, q.l, -WIDE, WIDE], [p.f, q.f, -LONG, LONG], [a.y - this.y, b.y - this.y, 0.35, 1.02]]) { const d = v - u; if (Math.abs(d) < 1e-9) { if (u < lo || u > hi) return null; continue; } const x = (lo - u) / d, y = (hi - u) / d; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); }
    return t0 < t1 ? { t: t0, f: p.f + (q.f - p.f) * t0 } : null;
  }
  /** a bullet in the engine: one from the rifle is enough */
  hit(damage: number, f: number) { if (f > 0.9) { this.hurt += damage; if (this.hurt > 130) this.dead = true; } }
  /** nobody walks through it */
  push(m: { x: number; z: number }) { const q = this.local(m.x, m.z), ol = WIDE + 0.32 - Math.abs(q.l), of = LONG + 0.32 - Math.abs(q.f); if (ol <= 0 || of <= 0) return; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), [l, f] = ol < of ? [Math.sign(q.l || 1) * ol, 0] : [0, Math.sign(q.f || 1) * of]; m.x += c * l + s * f; m.z += -s * l + c * f; }
  /** word has come of strangers near p: go to the nearest place on the road and search from there */
  send(p: P) { if (this.dead || !this.crew.some(m => m.alive && m.ride === this)) return; let best = 1e9, s = 0; for (let q = 0; q <= this.end; q += 8) { const r = this.point(q), d = Math.hypot(r.x - p.x, r.z - p.z); if (d < best) { best = d; s = q; } } if (best < 350) { this.call = { s, p: { ...p } }; this.waitT = 0; } }

  step(w: World, dt: number) {
    const riders = this.crew.filter(m => m.ride === this), aboard = riders.filter(m => m.alive); this.hum -= dt;
    // a man killed in his seat falls out beside it, and the rest know it
    for (const m of riders) if (!m.alive) { m.ride = null; m.sit = false; const p = this.out(Math.sign(SEATS[this.crew.indexOf(m)][0]) * 1.7, 0, SEATS[this.crew.indexOf(m)][2]); m.x = p.x; m.z = p.z; w.space.push(m, 0.35); m.y = w.space.walkY(m.x, m.z); for (const o of aboard) raise(w, o, null, 0); }
    if (aboard.some(m => m.brain!.mood !== 'routine') || (this.dead && aboard.length)) this.halt = true;
    let want = 0;
    if (aboard.length && !this.halt) {
      if (this.call) this.way = this.call.s > this.at ? 1 : -1; const left = this.call ? Math.abs(this.call.s - this.at) : this.way > 0 ? this.end - this.at : this.at;
      if (left < 1.5) { if (this.call) { if (this.speed < 0.6) { const p = this.call.p; this.call = null; this.down(w, p); return; } } else { this.way = -this.way as 1 | -1; this.waitT = w.wild.range(...this.run.wait); } }
      else if (this.waitT > 0) this.waitT -= dt; else want = Math.min(this.call ? 10 : 7, Math.sqrt(2 * 2.2 * left));
      if (want && this.ahead(w)) { want = 0; if ((this.stuck += dt) > 12) this.halt = true; } else this.stuck = 0;
    }
    this.speed += clamp(want - this.speed, -dt * (this.halt || !want ? 6 : 2.5), dt * 1.8); if (this.speed < 0.02) this.speed = 0; this.lights = (want > 0 || this.speed > 0.1) && w.setup.light !== 'day' && !this.dead;
    if (this.speed) { const x = this.x, z = this.z; this.at = clamp(this.at + this.way * this.speed * dt, 0, this.end); this.place(w); this.roll += Math.hypot(this.x - x, this.z - z) / 0.36; for (const m of w.all()) if (m.alive && !m.ride) this.push(m); }
    if ((want > 0 || this.speed > 0.1) && !this.dead && this.hum <= 0) { this.hum = 0.16; w.emit({ type: 'engine', x: this.x, y: this.y + 1, z: this.z, k: 0.55 + 0.45 * this.speed / 10 }); }
    this.seat(); if (this.halt && this.speed < 0.4 && aboard.length) { this.down(w, null); return; }
    for (const m of aboard) { const i = this.crew.indexOf(m), y = this.yaw + SEATS[i][3] + Math.sin(w.time * 0.5 + i * 2) * 0.6; m.yaw += angleDiff(m.yaw, y) * Math.min(1, dt * 3); m.brain!.thinkT -= dt; if (m.brain!.thinkT <= 0) { m.brain!.thinkT = 0.1; glance(w, m, 0.1); } }
    // all quiet and all here: up they get
    if (!aboard.length && !this.dead) { const on = this.crew.filter(m => m.alive); if (on.length && on.every(m => m.brain!.mood === 'routine' && Math.hypot(m.x - this.x, m.z - this.z) < 4.5)) { for (const m of on) { m.ride = this; m.path = []; m.aim = false; } this.halt = false; this.waitT = 5; this.seat(); } }
  }
  private ahead(w: World) { for (const m of [...w.all(), ...w.beasts]) { if (!m.alive || (m as Man).ride) continue; const q = this.local(m.x, m.z); if (q.f > 0 && q.f < 3.5 + this.speed * 0.9 && Math.abs(q.l) < 1.5) return true; } return false; }
  /** down they get, two to a side, and look for p, or for whatever stopped them */
  private down(w: World, p: P | null) {
    this.halt = false; const known = p ?? this.crew.find(m => m.alive && m.brain!.last)?.brain!.last ?? null;
    this.crew.forEach((m, i) => { if (m.ride !== this || !m.alive) return; m.ride = null; m.sit = false; const s = Math.sign(SEATS[i][0]), q = this.out(s * 1.6, 0, SEATS[i][2]); m.x = q.x; m.z = q.z; w.space.push(m, 0.35); m.y = w.space.walkY(m.x, m.z); m.path = []; m.post!.route = [this.out(s * 1.9, 0, SEATS[i][2])]; if (m.brain!.mood === 'routine' || (m.brain!.mood === 'suspicious' && known)) seek(w, m, known ?? m); });
  }
}
