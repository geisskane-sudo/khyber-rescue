// The operation: a fixed 60 Hz step that moves everyone, flies every bullet, and keeps the mission. No drawing here.
import { buildCompound, type Compound, type Drop, type P } from '../map/compound';
import { PathFinder } from '../terrain/pathfind';
import { Rng } from '../core/rng';
import { clamp, angleDiff } from '../core/math';
import { Space } from './space';
import { Wind } from './wind';
import { SIGHT, aimDir, fly, solve, supersonic, zero, type P3, type Shot, type Weapon } from './ballistics';
import { Man, Brain, approach, type Stance } from './man';
import { think, hear, raise } from './guards';
import { mate } from './mate';
import { note, peek, spot, type Foe } from './cover';
import { Beast, stock, startle } from './beasts';
import { Truck } from './trucks';
import { alarmed, cuffable, live, settle, tie } from './folk';
import { pitch } from '../map/places';
import type { Plan } from './plan';

export type Light = 'night' | 'dawn' | 'day';
/** with a plan (`plan.ts`) the mission is a drawn one; without, it is the first mission, at the fort with the airmen */
export interface Setup { drop: number; light: Light; seed: number; plan?: Plan }
export interface Bullet extends Shot { by: Man; w: Weapon; t: number; px: number; py: number; pz: number; ox: number; oz: number; aimAt: { man: Man | null; p: P3 } | null; best: { d: number; up: number; right: number; range: number } | null; passed: Set<Man>; tracer: boolean }
export type GameEvent = { type: 'shot' | 'crack' | 'dust' | 'spark' | 'blood' | 'step' | 'bolt' | 'reload' | 'dry' | 'shout' | 'radio' | 'click' | 'hurt' | 'bark' | 'bleat' | 'engine'; x: number; y: number; z: number; w?: Weapon['id']; mine?: boolean; k?: number };
export interface Say { who: string; text: string; t: number; kind: 'radio' | 'near' | 'info' }
export interface Call { range: number; up: number; /** wind allowance in mils, + = hold right */ wind: number; man: Man | null; p: P3; t: number }
export interface Aim { yaw: number; pitch: number }
export interface Input { f: number; r: number; run: boolean; yaw: number; pitch: number; aim: boolean; fire: boolean; steady: boolean }
export interface Task { id: 'confirm' | 'leader' | 'radio' | 'out'; text: string; done: boolean }

export const STEP = 1 / 60;
export class World {
  map: Compound; space: Space; wind: Wind; pf: PathFinder; rng: Rng; time = 0; drop: Drop;
  squad: Man[]; guards: Man[] = []; beasts: Beast[] = []; /** chance for the animals, kept apart so that they do not disturb the rest */ wild = new Rng(1); /** the people who live here; you may be tying one's hands */ folk: Man[] = []; trucks: Truck[] = []; cuffing: { man: Man; by: Man; t: number } | null = null; airmen: Man[]; who = 0; bullets: Bullet[] = []; events: GameEvent[] = []; says: Say[] = [];
  input: Input = { f: 0, r: 0, run: false, yaw: 0, pitch: 0, aim: false, fire: false, steady: false };
  /** swing of the sights, rad */ sway = { x: 0, y: 0 };
  call: Call | null = null; private pending: { t: number; call: Call | null; text: string } | null = null;
  /** the spotter's own reading of the wind across the line of fire, m/s, + = blowing left to right */ windCall = 0; request: { call: Call; t: number } | null = null;
  alarmT = -1; radioT = -1; reinforced = false; tasks: Task[]; result: { won: boolean; text: string } | null = null;
  stats = { shots: 0, hits: 0, longest: 0, down: 0, /** people of the place killed by the squad, and tied up */ civilians: 0, cuffed: 0 }; private held = false; private confirmT = 0; optic: { from: P3; yaw: number; pitch: number; mag: number } | null = null;

  constructor(public setup: Setup, map?: Compound) {
    const base = map ?? buildCompound(), plan = setup.plan; this.map = plan ? { ...base, ...plan.layout } : base; pitch(base.terrain, plan ? [plan.place, ...(plan.other ? [plan.other] : [])] : []); this.rng = new Rng(setup.seed);
    this.space = new Space(this.map.terrain); this.pf = new PathFinder(this.map.terrain); this.pf.isPassable(0, 0, 'foot');
    this.wind = new Wind(this.map.terrain, 2 + this.rng.next() * 5, this.rng.next() * Math.PI * 2);
    this.drop = this.map.drops[setup.drop % this.map.drops.length];
    // you were set down somewhere near the place marked, not on it
    const off = () => (this.rng.next() - 0.5) * 50, st = this.pf.nearestPassable(this.drop.at.x + off(), this.drop.at.z + off(), 'foot');
    this.squad = [new Man('sniper', 'Reyes', st.x, st.z, 'rifle'), new Man('spotter', 'Hale', st.x + 2.5, st.z + 2, 'carbine'), new Man('rifleman', 'Marsh', st.x - 2.5, st.z + 2, 'carbine')];
    for (const m of this.squad) { m.yaw = this.rng.next() * 6.28; m.order = { kind: m === this.me ? 'hold' : 'follow', x: m.x, z: m.z, run: false, lead: this.me }; m.way = m.yaw; m.stance = 1; m.low = 1; }
    this.input.yaw = this.squad[0].yaw;
    for (const p of this.map.posts) {
      const k = p.role === 'patrol' ? Math.floor(this.rng.next() * p.route.length) : 0, a = p.route[k], m = new Man('guard', p.name, a.x, a.z, 'ak', p);
      m.brain = new Brain(); m.brain.leg = k; m.brain.waitT = this.rng.range(1, 10); m.brain.thinkT = this.rng.next() * 0.1; m.yaw = p.face ?? this.rng.next() * 6.28; m.sit = !!p.sit; m.perch = p.perch ?? 0; this.guards.push(m);
    }
    // the col patrol and the path patrol walk in pairs
    for (let i = 1; i < this.guards.length; i++) { const a = this.guards[i - 1], b = this.guards[i]; if (a.post!.role === 'patrol' && a.name === b.name) { b.brain!.leg = a.brain!.leg; const p = b.post!.route[b.brain!.leg]; b.x = p.x; b.z = p.z; b.brain!.waitT = a.brain!.waitT + 0.8; } }
    this.airmen = this.map.airmen.map((a, i) => { const m = new Man('airman', i ? 'Navigator' : 'Pilot', a.x, a.z, 'ak'); m.sit = true; m.yaw = a.yaw; return m; });
    for (const m of this.all()) m.y = this.space.walkY(m.x, m.z);
    this.wild = new Rng(setup.seed ^ 0x5eed); this.beasts = stock(this); this.folk = settle(this); this.trucks = this.map.trucks.map(r => new Truck(r, this)); for (const t of this.trucks) this.guards.push(...t.crew);
    this.tasks = [
      { id: 'confirm', text: 'Get eyes on the Old Fort and confirm the airmen are there', done: false },
      { id: 'leader', text: 'Kill the band\'s commander', done: false }, { id: 'radio', text: 'Kill the radio operator', done: false },
      { id: 'out', text: `Bring all ${['no', 'one', 'two', 'three', 'four', 'five', 'six'][this.squad.length]} men out to ${this.drop.rvName}`, done: false }];
    if (plan) { const c = this.tasks[0]; if (plan.other) c.text = plan.either; else this.tasks.shift(); }
  }
  /** the guards the squad knows of, where each was last seen */ foes = new Map<Man, Foe>(); private spotT = 0;
  get me() { return this.squad[this.who]; }
  /** the first of the squad with this work, living if there is one */
  man(role: Man['role']) { return this.squad.find(m => m.role === role && m.alive) ?? this.squad.find(m => m.role === role); }
  /** the men you are not */
  get others() { return this.squad.filter(m => m !== this.me); }
  /** who your orders go to: one man, or null for everyone */ to: Man | null = null;
  get ordered() { const l = this.others.filter(m => m.alive); return this.to && l.includes(this.to) ? [this.to] : l; }
  /** give your orders to this man, or to everyone if he has them already */
  pick(m: Man) { if (m.alive && m !== this.me) this.to = this.to === m ? null : m; }
  /** everyone, then each living man in turn */
  nextTo() { const l = this.others.filter(m => m.alive), i = this.to ? l.indexOf(this.to) : -1; this.to = l.length > 1 ? l[i + 1] ?? null : null; }
  *all() { yield* this.squad; yield* this.guards; yield* this.airmen; for (const f of this.folk) if (!f.civ!.inside) yield f; }
  /** the man whose hands you could tie now, if there is one; and do it (three seconds) */
  cuffable() { return cuffable(this); }
  cuff() { const m = cuffable(this); if (m) this.cuffing = { man: m, by: this.me, t: 3 }; return !!m; }
  windAt(p: P3) { return this.wind.at(p.x, p.z, p.y - this.space.y(p.x, p.z), this.time); }
  emit(e: GameEvent) { if (this.events.length < 200) this.events.push(e); }
  say(who: string, text: string, kind: Say['kind'] = 'radio') { this.says.push({ who, text, t: this.time, kind }); if (this.says.length > 40) this.says.shift(); }
  /** does this man see this, well enough to speak of it? */
  sees(m: Man, p: P3) { const e = m.eye(); return this.space.sight(e.x, e.y, e.z, p.x, p.y, p.z); }

  step() {
    if (this.result) return;
    const dt = STEP; this.time += dt; this.steer(dt); if (this.time > this.spotT) { this.spotT = this.time + 0.5; spot(this); }
    for (const m of this.squad) if (m !== this.me && m.alive) mate(this, m, dt);
    for (const g of this.guards) if (g.alive && !g.ride) think(this, g, dt);
    for (const m of this.all()) this.live(m, dt);
    for (const b of this.beasts) b.step(this, dt);
    for (const f of this.folk) if (f.alive) live(this, f, dt); tie(this, dt); for (const t of this.trucks) t.step(this, dt);
    this.flight(dt); this.mission(dt);
    if (this.pending && this.time >= this.pending.t) { const p = this.pending; this.pending = null; if (p.call) this.call = { ...p.call, t: this.time }; this.say('Spotter', p.text); }
  }

  // ---- the man you are ----
  private steer(dt: number) {
    const m = this.me, q = this.input; if (!m.alive) { this.swap(); return; }
    m.yaw = q.yaw; m.pitch = q.pitch; m.aim = q.aim && !m.reloadT && !m.vault && !m.bandageT;
    const l = Math.hypot(q.f, q.r), run = q.run && q.f > 0 && !m.aim && m.wind > 3 && m.stance < 2;
    if (run && l && m.stance === 1) m.stance = 0;
    const v = !l || m.bandageT || this.cuffing ? 0 : (m.stance === 2 ? 0.55 : m.stance === 1 ? 1.35 : run ? 4.6 : 1.9) * (m.aim ? 0.55 : 1);
    const s = Math.sin(m.yaw), c = Math.cos(m.yaw), dx = l ? (s * q.f - c * q.r) / Math.max(1, l) : 0, dz = l ? (c * q.f + s * q.r) / Math.max(1, l) : 0;
    this.move(m, dx * v, dz * v, dt);
    // the sights are never still: worse standing, tired or hurt; holding the breath steadies them for a few seconds
    const hold = q.steady && m.aim && m.breath > 0 && m.speed < 0.2; m.breath = clamp(m.breath + (hold ? -dt : dt * 0.6), 0, 6);
    // this swings the view too, so it only comes on in full with the sights up: running must not turn your head
    const up = this.optic ? 1 : m.aimK, amp = (0.25 + 0.75 * up) * (m.low > 1.6 ? 0.00035 : m.low > 0.6 ? 0.0018 : 0.0042) * (1 + (100 - m.wind) / 35 * up) * (m.hp < 60 ? 1.6 : 1) * (hold ? 0.18 : 1) * (1 + m.speed * 3 * up) * (1 + m.suppressed);
    const t = this.time; this.sway.x = amp * (Math.sin(t * 1.1) + 0.6 * Math.sin(t * 2.37 + 1) + 0.2 * Math.sin(t * 6.1)); this.sway.y = amp * (Math.sin(t * 0.83 + 2) + 0.7 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 7.3));
    const press = q.fire && !this.held; this.held = q.fire;
    if (q.fire && (press || m.weapon.auto)) {
      if (m.mag <= 0 && press && !m.reloadT) { this.emit({ type: 'dry', x: m.x, y: m.y + 1, z: m.z, mine: true }); this.reload(m); }
      else if (this.ready(m) && !run) {
        const a = this.sights(m), loose = m.aim ? 0 : 0.012 + m.speed * 0.01;
        this.fire(m, a.yaw + this.rng.gauss() * loose, a.pitch + this.rng.gauss() * loose, this.intent(m, a));
        this.input.pitch += m.weapon.kick * (m.low > 1.5 ? 0.35 : m.low > 0.5 ? 0.7 : 1) * (0.8 + this.rng.next() * 0.4); this.input.yaw += (this.rng.next() - 0.5) * m.weapon.kick * 0.5;
      }
    }
  }
  /** where the sights of the man you are actually point */
  sights(m: Man): Aim { const k = m === this.me ? 1 : 0; return { yaw: m.yaw + this.sway.x * k, pitch: m.pitch + this.sway.y * k }; }
  private intent(m: Man, a: Aim): Bullet['aimAt'] {
    if (this.call && this.time - this.call.t < 90) { const p = this.call.man?.alive ? this.call.man.chest() : this.call.p, e = m.eye(), d = Math.hypot(p.x - e.x, p.z - e.z); if (Math.abs(angleDiff(a.yaw, Math.atan2(p.x - e.x, p.z - e.z))) < 0.012 && Math.abs(Math.atan2(p.y - e.y, d) - a.pitch) < 0.02) return { man: this.call.man, p }; }
    const g = this.under(m, a, 0.012); return g ? { man: g, p: g.chest() } : null;
  }
  /** the man nearest the point of aim, if any */
  under(m: Man, a: Aim, cone: number): Man | null {
    const e = m.eye(); let best: Man | null = null, bd = cone;
    for (const g of [...this.guards, ...this.airmen, ...this.folk]) { if (g.civ?.inside) continue;
      const p = g.chest(), dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); if (d < 1) continue;
      const k = Math.hypot(angleDiff(a.yaw, Math.atan2(dx, dz)), Math.atan2(p.y - e.y, d) - a.pitch) - (g.alive ? 0 : 0.002) * 1;
      if (k < Math.max(bd, 0.6 / d) && (!best || k < bd) && this.sees(m, p) > 0.1) { best = g; bd = k; }
    }
    return best;
  }
  ready(m: Man) { return m.alive && m.mag > 0 && !m.cycleT && !m.reloadT && !m.vault && !m.bandageT && this.cuffing?.by !== m; }
  reload(m: Man) { if (m.reloadT || !m.spare || m.mag === m.weapon.mag || m.bandageT) return; m.reloadT = m.weapon.reload; this.emit({ type: 'reload', x: m.x, y: m.y + 1, z: m.z, mine: m === this.me, w: m.weapon.id }); }
  setStance(m: Man, s: Stance) { if (!m.vault) m.stance = s; }
  bandage(m: Man) { if (m.bandages > 0 && !m.bandageT && (m.bleed > 0 || m.hp < 70)) { m.bandageT = 4; } }
  swap() {
    const n = this.squad.length, o = this.me; let k = 1; while (k < n && !this.squad[(this.who + k) % n].alive) k++; if (k === n) return;
    o.aim = false; this.who = (this.who + k) % n; const m = this.me; this.order(o, 'hold'); if (this.to === m || !this.to?.alive) this.to = null;
    m.path = []; m.closing = false; m.cover = m.hunt = null; m.settle = false; m.free = false; this.input.yaw = m.yaw; this.input.pitch = m.pitch; this.input.aim = false; this.request = null;
  }
  command(kind: 'follow' | 'hold' | 'move', p?: P) {
    const l = this.ordered; if (!l.length) return;
    // several men sent to one spot stand side by side across your line to it
    const u = p ? Math.atan2(p.x - this.me.x, p.z - this.me.z) : 0;
    l.forEach((m, i) => { const k = (i - (l.length - 1) / 2) * 4; this.order(m, kind, p && (k ? this.pf.nearestPassable(p.x + Math.cos(u) * k, p.z - Math.sin(u) * k, 'foot') : p)); });
    this.say(l.length > 1 ? 'Squad' : l[0].title, kind === 'follow' ? 'On you.' : kind === 'hold' ? 'Holding here.' : 'Moving.');
  }
  order(m: Man, kind: 'follow' | 'hold' | 'move', p?: P) {
    m.order = { kind, x: p?.x ?? m.x, z: p?.z ?? m.z, run: false, lead: this.me }; m.path = []; m.pathT = 0; m.closing = false; m.cover = m.hunt = null; m.settle = false; m.peekT = -99; if (m.role === 'sniper') this.request = null;
  }
  /** free to fire, or not; a squad of mixed minds is all let loose first */
  loose() { const l = this.ordered; if (!l.length) return; const on = !l.every(m => m.free); for (const m of l) m.free = on; this.say(l.length > 1 ? 'Squad' : l[0].title, on ? 'Weapons free.' : 'Holding fire.'); }
  /** over a low wall */
  hop(m: Man) {
    if (m.vault || m.stance === 2) return; const s = Math.sin(m.yaw), c = Math.cos(m.yaw);
    const b = this.map.terrain.insideBox(m.x + s * 0.75, m.z + c * 0.75, 0.15); if (!b || b.h > 1.5 || b.kind === 'house' || b.kind === 'tower') return;
    for (let d = 1; d < 3.4; d += 0.25) { const x = m.x + s * d, z = m.z + c * d; if (!this.map.terrain.insideBox(x, z, 0.35)) { m.vault = { t: 0, x0: m.x, z0: m.z, x1: x, z1: z }; return; } }
  }

  // ---- everyone ----
  move(m: Man, vx: number, vz: number, dt: number) {
    if (m.vault || m.perch) { m.speed = 0; return; }
    const t = this.map.terrain, want = Math.hypot(vx, vz);
    if (want > 0.01) { const f = Math.max(0.25, t.speedFactor(m.x, m.z, vx / want, vz / want, 'foot', 0.55)); vx *= f; vz *= f; }
    const k = 1 - Math.exp(-dt * 9); m.vx += (vx - m.vx) * k; m.vz += (vz - m.vz) * k; if (Math.hypot(m.vx, m.vz) < 0.02) m.vx = m.vz = 0;
    if (!m.vx && !m.vz) { m.speed = 0; return; }
    const y0 = this.space.y(m.x, m.z), ok = (x: number, z: number) => { if (!t.inBounds(x, z, 4)) return false; const d = Math.hypot(x - m.x, z - m.z) || 1, a = (this.space.y(m.x + (x - m.x) / d * 0.8, m.z + (z - m.z) / d * 0.8) - y0) / 0.8; return a < 1.25 && a > -2.2; };
    const ox = m.x, oz = m.z, nx = m.x + m.vx * dt, nz = m.z + m.vz * dt;
    if (ok(nx, nz)) { m.x = nx; m.z = nz; } else if (ok(nx, m.z)) m.x = nx; else if (ok(m.x, nz)) m.z = nz;
    this.space.push(m, 0.32); for (const t of this.trucks) t.push(m); m.speed = Math.hypot(m.x - ox, m.z - oz) / dt; if (m.speed > 0.4) m.way = Math.atan2(m.x - ox, m.z - oz); m.phase += m.speed * dt / (m.speed > 3 ? 1.25 : 0.72) * Math.PI;
    const q = Math.floor(m.phase / Math.PI); if (q !== m.steps) { m.steps = q; if (m.low < 1.6) this.emit({ type: 'step', x: m.x, y: m.y, z: m.z, mine: m === this.me, k: m.speed }); if (m.squad) hear(this, m.x, m.z, m.speed > 3 ? 38 : m.low > 1.5 ? 3 : m.low > 0.5 ? 6 : 14, 0, m.speed > 3 ? 4 : 2); }
  }
  /** walk a route to (x, z); true when there */
  go(m: Man, x: number, z: number, v: number, dt: number, near = 1): boolean {
    if (Math.hypot(x - m.x, z - m.z) < near) { m.path = []; this.move(m, 0, 0, dt); return true; }
    const e = m.path[m.path.length - 1]; m.pathT -= dt;
    if (!e || (Math.hypot(e.x - x, e.z - z) > 3 && m.pathT <= 0)) { m.path = this.pf.find(m.x, m.z, x, z, 'foot'); m.path.push({ x, z }); m.pathT = 1.2; m.stuckT = 0; }
    let w = m.path[0]; while (m.path.length > 1 && Math.hypot(w.x - m.x, w.z - m.z) < 1.1) { m.path.shift(); w = m.path[0]; }
    const dx = w.x - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz) || 1; this.move(m, dx / d * v, dz / d * v, dt);
    if (m.speed < v * 0.15) { m.stuckT += dt; if (m.stuckT > 1.5) { m.stuckT = 0; if (m.path.length > 1) m.path.shift(); else { m.path = []; return true; } const a = this.rng.next() * 6.28; m.x += Math.sin(a) * 0.25; m.z += Math.cos(a) * 0.25; this.space.push(m, 0.32); } } else m.stuckT = 0;
    if (!m.aim) m.yaw += angleDiff(m.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6);
    return false;
  }
  private live(m: Man, dt: number) {
    if (!m.alive) { m.deadT += dt; return; }
    m.low += clamp(m.stance - m.low, -dt * (m.low > 1 ? 1.1 : 2.4), dt * (m.low > 1 ? 1.4 : 2.6)); m.aimK += clamp((m.aim ? 1 : 0) - m.aimK, -dt * 5, dt * 4.5);
    m.cycleT = Math.max(0, m.cycleT - dt); m.kick = Math.max(0, m.kick - dt * 5); m.suppressed = Math.max(0, m.suppressed - dt * 0.35);
    if (m.reloadT) { m.reloadT -= dt; if (m.reloadT <= 0) { m.reloadT = 0; m.mag = m.weapon.mag; m.spare--; } }
    m.wind = clamp(m.wind + (m.speed > 3 ? -9 : m.speed > 1.6 ? 1 : 7) * dt, 0, 100);
    if (m.bandageT) { m.bandageT -= dt; if (m.bandageT <= 0) { m.bandageT = 0; m.bandages--; m.bleed = 0; m.hp = Math.min(100, Math.max(m.hp, 55) + 10); } }
    if (m.bleed) { m.hp -= m.bleed * dt; if (m.hp <= 0) this.kill(m, m.fallYaw); }
    if (m.vault) { const v = m.vault; v.t += dt / 1.1; if (v.t >= 1) { m.x = v.x1; m.z = v.z1; m.vault = null; } else { m.x = v.x0 + (v.x1 - v.x0) * v.t; m.z = v.z0 + (v.z1 - v.z0) * v.t; } }
    const y = this.space.walkY(m.x, m.z) + (m.vault ? Math.sin(m.vault.t * Math.PI) * 0.75 : 0); m.y += (y - m.y) * Math.min(1, dt * 16);
  }

  // ---- bullets ----
  fire(m: Man, yaw: number, pitch: number, aimAt: Bullet['aimAt'] = null, exact = false) {
    const w = m.weapon, e = m.eye(), z = exact ? 0 : zero(w) + m.dialUp, r = exact ? 0 : m.dialRight;
    const d = aimDir(yaw - r + this.rng.gauss() * w.spread, pitch + z + this.rng.gauss() * w.spread), v = w.mv * (1 + this.rng.gauss() * 0.003);
    m.mag--; m.cycleT = w.cycle; m.kick = 1; m.shotT = this.time;
    this.bullets.push({ x: e.x, y: e.y - SIGHT, z: e.z, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, px: e.x, py: e.y, pz: e.z, ox: e.x, oz: e.z, by: m, w, t: 0, aimAt, best: null, passed: new Set([m]), tracer: !m.squad && m.mag % 4 === 0 });
    this.emit({ type: 'shot', x: e.x + d[0] * 1.1, y: e.y + d[1] * 1.1 - 0.06, z: e.z + d[2] * 1.1, w: w.id, mine: m === this.me });
    if (w.id === 'rifle') this.emit({ type: 'bolt', x: e.x, y: e.y, z: e.z, mine: m === this.me });
    if (m.squad) { this.stats.shots++; hear(this, m.x, m.z, w.heard, w.placed, 1); startle(this, m.x, m.z, 70); alarmed(this, m.x, m.z, 90); if (this.setup.light !== 'day') for (const g of this.guards) if (g.alive && Math.hypot(g.x - m.x, g.z - m.z) < 160 && Math.abs(angleDiff(g.yaw, Math.atan2(m.x - g.x, m.z - g.z))) < 0.9 && this.sees(g, e) > 0.2) raise(this, g, m, 6); }
  }
  private flight(dt: number) {
    const out: Bullet[] = [];
    for (const b of this.bullets) {
      let live = true;
      for (let s = 0; s < 4 && live; s++) {
        const p = { x: b.x, y: b.y, z: b.z }, v = this.windAt(p); fly(b, b.w.bc, dt / 4, v.x, v.z); b.t += dt / 4;
        const h = this.space.ray(p.x, p.y, p.z, b.x, b.y, b.z, true); let end = h ? h.t : 1, struck: Man | null = null, part = '';
        for (const m of this.all()) {
          if (m === b.by || !m.alive) continue; const mx = m.x - p.x, mz = m.z - p.z, L = Math.hypot(b.x - p.x, b.z - p.z);
          if (Math.hypot(mx, mz) > L + 45) continue;
          for (const q of m.parts()) { const a = approach(p, b, q.a, q.b); if (a.d < q.r && a.t <= end) { end = a.t; struck = m; part = q.part; } }
          if (!b.passed.has(m)) { const a = approach(p, b, m.chest(), m.chest()); if (a.d < 40 && (a.t < 1 || a.d < 1.5)) { b.passed.add(m); this.whip(b, m, a.d); } }
        }
        let beast: Beast | null = null; for (const q of this.beasts) if (q.alive && Math.abs(q.x - p.x) < 20 && Math.abs(q.z - p.z) < 20) { const s = q.body(), a = approach(p, b, s.a, s.b); if (a.d < s.r && a.t <= end) { end = a.t; struck = null; beast = q; } }
        const metal = this.trucks.map(t => ({ t, k: t.struck(p, b) })).find(o => o.k && o.k.t <= end); if (metal) { end = metal.k!.t; struck = null; beast = null; metal.t.hit(b.w.damage, metal.k!.f); live = false; this.emit({ type: 'spark', x: p.x + (b.x - p.x) * end, y: p.y + (b.y - p.y) * end, z: p.z + (b.z - p.z) * end }); if (b.by.squad) for (const g of metal.t.crew) if (g.alive) { g.brain!.nerve += 1; hear(this, g.x, g.z, 1, 0, 1, { x: b.ox, z: b.oz }); } }
        if (b.aimAt) { const t = b.aimAt.man?.alive ? b.aimAt.man.chest() : b.aimAt.p, a = approach(p, b, t, t); if (!b.best || a.d < b.best.d) { const x = p.x + (b.x - p.x) * a.t, y = p.y + (b.y - p.y) * a.t, z = p.z + (b.z - p.z) * a.t, dx = t.x - b.ox, dz = t.z - b.oz, R = Math.hypot(dx, dz); b.best = { d: a.d, up: y - t.y, right: (-(x - t.x) * dz + (z - t.z) * dx) / R, range: R }; } }
        if (beast) { live = false; const x = p.x + (b.x - p.x) * end, z = p.z + (b.z - p.z) * end; beast.kill(Math.atan2(b.vx, b.vz)); this.emit({ type: 'blood', x, y: p.y + (b.y - p.y) * end, z }); startle(this, x, z, 25); alarmed(this, x, z, 25); }
        else if (struck) { live = false; const x = p.x + (b.x - p.x) * end, y = p.y + (b.y - p.y) * end, z = p.z + (b.z - p.z) * end; this.wound(struck, b, part); this.emit({ type: 'blood', x, y, z }); }
        else if (h && !metal) {
          live = false; this.emit({ type: h.kind === 'ground' ? 'dust' : 'spark', x: h.x, y: h.y, z: h.z, k: b.w.id === 'rifle' ? 1.6 : 1 });
          if (b.by.squad) for (const g of this.guards) if (g.alive && Math.hypot(g.x - h.x, g.z - h.z) < 9) { g.brain!.nerve += 1; g.suppressed = Math.min(1.5, g.suppressed + 0.4); hear(this, g.x, g.z, 1, 0, 1); }
          if (!b.by.squad) for (const m of this.squad) if (Math.hypot(m.x - h.x, m.z - h.z) < 5) m.suppressed = Math.min(1.5, m.suppressed + 0.3);
        }
        if (!this.map.terrain.inBounds(b.x, b.z) || b.t > 5) live = false;
      }
      b.px += (b.x - b.px) * 0.5; b.py += (b.y - b.py) * 0.5; b.pz += (b.z - b.pz) * 0.5;
      if (live) out.push(b); else if (b.by.role === 'sniper') this.splash(b);
    }
    this.bullets = out;
  }
  /** a bullet goes close by: the snap of it warns men who heard no shot, but says little of where it came from */
  private whip(b: Bullet, m: Man, d: number) {
    if (supersonic(b) && (m === this.me || d < 25)) this.emit({ type: 'crack', x: m.x, y: m.y + 1.5, z: m.z, mine: m === this.me, k: 1 - d / 40 });
    if (!b.by.squad) { if (m.squad && d < 8) { note(this, b.by); m.dangerT = this.time; if (d < 4) m.suppressed = Math.min(1.5, m.suppressed + 0.35); } return; }
    if (m.role === 'guard' && supersonic(b) && d < 28) { m.brain!.nerve += d < 5 ? 1 : 0.4; if (d < 6) m.suppressed = Math.min(1.5, m.suppressed + 0.6); hear(this, m.x, m.z, 1, 0, 1, { x: b.ox, z: b.oz }); }
  }
  /** the spotter calls the fall of shot */
  private splash(b: Bullet) {
    const s = this.man('spotter'), hit = b.aimAt?.man && !b.aimAt.man.alive; if (!s?.alive || !b.aimAt || !b.best) return;
    if (this.sees(s, b.aimAt.p) < 0.1) return;
    if (hit || b.best.d < 0.2) { this.later(hit ? 'Hit. He\'s down.' : 'Hit.'); return; }
    const m = (v: number) => Math.abs(v / b.best!.range * 1000), u = m(b.best.up), r = m(b.best.right), w: string[] = [];
    if (u > 0.12) w.push(`${u.toFixed(1)} ${b.best.up > 0 ? 'high' : 'low'}`); if (r > 0.12) w.push(`${r.toFixed(1)} ${b.best.right > 0 ? 'right' : 'left'}`);
    this.later(`Miss. ${w.length ? w.join(', ') + '.' : 'Just off him.'}`);
  }
  private saidT = 0; private later(text: string) { if (this.time - this.saidT > 0.5) { this.saidT = this.time; this.say('Spotter', text); } }
  private wound(m: Man, b: Bullet, part: string) {
    const v = Math.hypot(b.vx, b.vy, b.vz) / b.w.mv, dmg = b.w.damage * (0.55 + 0.45 * v) * (part === 'head' ? 4 : part === 'legs' ? 0.65 : m.squad ? 0.8 : 1.1);
    const again = this.time - m.hitT < 5; if (m.civ && b.by.squad) m.civ.hurt = true; m.hp -= dmg; m.hitT = m.dangerT = this.time; if (m.squad) note(this, b.by); m.fallYaw = Math.atan2(b.vx, b.vz); this.emit({ type: 'hurt', x: m.x, y: m.y + 1, z: m.z, mine: m === this.me });
    if (b.by.squad && m.role === 'guard') { this.stats.hits++; this.stats.longest = Math.max(this.stats.longest, Math.hypot(m.x - b.ox, m.z - b.oz)); }
    if (m.hp <= 0) this.kill(m, m.fallYaw); else { m.bleed += m.squad ? 0.9 : 2; if (m.role === 'guard') { m.suppressed = 1.5; m.brain!.track = 0; raise(this, m, b.by, 40); } else if (m.civ) alarmed(this, m.x, m.z, 5); else if (m !== this.me && !again) this.say(m.title, 'I\'m hit!'); }
  }
  kill(m: Man, yaw: number) {
    if (!m.alive) return; m.alive = false; m.deadT = 0; m.fallYaw = yaw; m.hp = 0; m.aim = false;
    if (m.perch) { m.perch = 0; const c = Math.floor(yaw * 2) / 2; m.x += Math.sin(c) * 3.6; m.z += Math.cos(c) * 3.6; this.space.push(m, 0.4); m.y = this.space.walkY(m.x, m.z); }
    if (m.role === 'guard') this.stats.down++; if (m.civ?.hurt) this.stats.civilians++;
    if (m.squad) this.say('', `${m.name} is dead.`, 'info');
    if (m.role === 'airman') this.end(false, 'One of the airmen has been killed. There is nobody left to rescue him for.');
  }

  // ---- the spotter's work ----
  /** F: ask your spotter for the range (and, as the sniper, the wind); as the spotter, lase it yourself */
  ask() {
    const m = this.me, a = this.sights(m), e = m.eye(), sp = this.man('spotter'), sn = this.man('sniper'), g = this.under(m, a, 0.008);
    let p: P3; if (g) p = g.chest(); else { const d = aimDir(a.yaw, a.pitch), h = this.space.ray(e.x, e.y, e.z, e.x + d[0] * 1700, e.y + d[1] * 1700, e.z + d[2] * 1700); if (!h) { this.say('', 'Nothing there to range on.', 'info'); return; } p = { x: h.x, y: h.y + 0.05, z: h.z }; }
    if (!sp?.alive) { this.say('', 'Your spotter is dead. Judge it by the reticle: a standing man is about 1.7 m tall.', 'info'); return; }
    if (m !== sp) {
      if (Math.hypot(sp.x - m.x, sp.z - m.z) > 20) { this.say('', 'Your spotter is too far away to work with you.', 'info'); return; }
      const s = peek(this, sp, { ...p, y: p.y + 0.3 }, 0.08); if (s !== null) { sp.peekS = s; sp.peekT = this.time + 8; } else { this.say('Spotter', 'I can\'t see that from here.'); return; }
    }
    const from = m === sp && sn?.alive ? sn.eye() : e, gun = (sn ?? m).weapon, D = Math.hypot(p.x - from.x, p.z - from.z);
    const here = this.windAt(sp.eye()), there = this.windAt(p), err = 1 + this.rng.gauss() * 0.14, u = { x: (p.x - from.x) / D, z: (p.z - from.z) / D };
    if (m.role === 'spotter') this.windCall = Math.round((-here.x * u.z + here.z * u.x) * 2) / 2;
    const est = { x: (here.x * 0.55 + there.x * 0.45) * err, z: (here.z * 0.55 + there.z * 0.45) * err }, s = solve(gun, from, p, () => m.role === 'spotter' ? this.across(from, p, this.windCall) : est);
    const call: Call = { range: Math.hypot(D, p.y - from.y), up: (s.up - zero(gun)) * 1000, wind: s.right * 1000, man: g, p, t: this.time };
    if (m.role === 'spotter') { this.call = call; this.emit({ type: 'click', x: m.x, y: m.y, z: m.z, mine: true }); return; }
    if (m.role !== 'sniper') { this.pending = { t: this.time + 1.7, call: null, text: `${Math.round(call.range)} metres.` }; return; } // the marks in a carbine's sight are by range
    const W = Math.abs(call.wind), text = `${Math.round(call.range)} metres. Up ${call.up.toFixed(1)}. ${W < 0.1 ? 'No wind to speak of.' : `Wind from the ${call.wind < 0 ? 'left, hold left' : 'right, hold right'} ${W.toFixed(1)}.`}`;
    this.pending = { t: this.time + 1.7, call, text };
  }
  private across(from: P3, p: P3, v: number) { const D = Math.hypot(p.x - from.x, p.z - from.z) || 1; return { x: -(p.z - from.z) / D * v, z: (p.x - from.x) / D * v }; }
  /** the spotter corrects his reading of the wind, and the solution with it */
  adjust(d: number) {
    this.windCall = clamp(this.windCall + d, -15, 15); const c = this.call, s0 = this.man('sniper'); if (!c || !s0?.alive) return;
    const e = s0.eye(), s = solve(s0.weapon, e, c.p, () => this.across(e, c.p, this.windCall)); c.wind = s.right * 1000; c.up = (s.up - zero(s0.weapon)) * 1000; c.t = this.time;
  }
  /** as the spotter: tell the sniper to fire on the last target you ranged */
  send() {
    const s = this.man('sniper'); if (!s?.alive) { this.say('', 'Your sniper is dead.', 'info'); return; }
    if (!this.call || this.time - this.call.t > 60) { this.say('Sniper', 'Give me a target first.'); return; }
    if (Math.hypot(s.x - this.me.x, s.z - this.me.z) > 20) { this.say('', 'Your sniper is too far away to work with you.', 'info'); return; }
    if (this.request) return; if (!s.mag) { this.reload(s); this.say('Sniper', 'Reloading.'); return; }
    const p = this.call.man?.alive ? this.call.man.chest() : this.call.p; if (peek(this, s, { ...p, y: p.y + 0.2 }, 0.08) === null) { this.say('Sniper', 'No line to him from here.'); return; }
    this.say('Sniper', 'Sending.'); this.request = { call: this.call, t: this.time + 1.6 + this.rng.next() * 1.2 };
    if (s.order.kind === 'follow') s.order = { ...s.order, kind: 'hold', x: s.x, z: s.z };
  }

  // ---- the mission ----
  /** the player is never told of it, only hears and sees what follows (owner's decision). The alarm goes up all over the place; the radio starts calling for help */
  alarm() { if (this.alarmT >= 0) return; this.alarmT = this.time; this.radioT = this.time; if (this.guards[1].alive) { const p = this.guards.find(g => g.brain!.last)?.brain!.last; if (p) for (const t of this.trucks) t.send(p); } const y = this.map.yard; this.emit({ type: 'shout', x: y.x, y: this.space.y(y.x, y.z) + 1, z: y.z }); }
  private mission(dt: number) {
    const T = (id: Task['id']) => this.tasks.find(t => t.id === id) ?? { done: true }, plan = this.setup.plan, leader = this.guards[0], radio = this.guards[1];
    // eyes on the airmen, or on the men you are after: a magnified look held on them for two seconds by whichever man you are
    const o = this.optic; if (!T('confirm').done && o && o.mag >= 4) {
      const ok = (plan ? [leader, radio].filter(g => g.alive) : this.airmen).some(a => { const c = a.chest(), dx = c.x - o.from.x, dz = c.z - o.from.z, d = Math.hypot(dx, dz); return Math.hypot(angleDiff(o.yaw, Math.atan2(dx, dz)), Math.atan2(c.y - o.from.y, d) - o.pitch) < Math.min(0.03, 0.35 / o.mag) && this.space.sight(o.from.x, o.from.y, o.from.z, c.x, c.y + 0.2, c.z) > 0.2; });
      this.confirmT = ok ? this.confirmT + dt : 0; if (this.confirmT > 2) { T('confirm').done = true; this.say(this.me.title, plan ? `That's them. They're ${this.map.at}.` : 'Eyes on both airmen, sitting against the house wall. They\'re alive.'); }
    }
    if (plan && (!leader.alive || !radio.alive)) T('confirm').done = true;
    if (!leader.alive && !T('leader').done) { T('leader').done = true; this.say('', 'The commander is dead.', 'info'); }
    if (!radio.alive && !T('radio').done) { T('radio').done = true; this.say('', 'The radio operator is dead.', 'info'); }
    // help: ninety seconds on the radio brings six more men up from the north
    if (this.radioT >= 0 && radio.alive && !this.reinforced && this.time - this.radioT > 90) {
      this.reinforced = true; const q = this.map.reinforce, last = this.guards.find(g => g.brain!.last)?.brain!.last ?? this.map.yard;
      for (let i = 0; i < 6; i++) { const p = this.pf.nearestPassable(q.x + (i % 3) * 3, q.z + Math.floor(i / 3) * 3, 'foot'), m = new Man('guard', 'Reinforcement', p.x, p.z, 'ak', { name: 'Reinforcement', role: 'patrol', route: [this.map.yard, p], wait: [10, 20] }); m.brain = new Brain(); m.brain.mood = 'search'; m.brain.moodT = this.time; m.brain.wary = true; m.brain.last = { ...last }; m.brain.lastT = this.time; m.y = this.space.walkY(m.x, m.z); this.guards.push(m); }
    }
    if (!this.squad.some(m => m.alive)) { this.end(false, plan ? 'All your men are dead, and the band carries on.' : 'All your men are dead. The airmen will have to wait for somebody else.'); return; }
    const main = T('confirm').done && T('leader').done && T('radio').done, alive = this.squad.filter(m => m.alive);
    if (main && alive.every(m => Math.hypot(m.x - this.drop.rv.x, m.z - this.drop.rv.z) < 35)) { const all = alive.length === this.squad.length; T('out').done = all; if (plan) this.end(true, `The band has lost its commander and its radio, ${all ? 'and all your men are out.' : 'but not all of your men came back.'}`); else this.end(true, all ? 'The band has lost its commander and its radio, the airmen are found, and all your men are out. The way is clear for the rescue.' : 'The way is clear for the rescue, but not all of your men came back.'); }
  }
  end(won: boolean, text: string) { if (!this.result) this.result = { won, text }; }
}
