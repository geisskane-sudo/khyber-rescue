// One man: where he is, how he holds himself, what he carries, and the shapes a bullet can strike.
import { WEAPONS, type P3, type Weapon } from './ballistics';
import type { P, Post } from '../map/compound';
import type { Cover, Hunt } from './cover';
import type { Civ } from './folk';
import type { Truck } from './trucks';
import { clamp, lerp } from '../core/math';

export type Stance = 0 | 1 | 2; // standing, crouched, lying
export const STANCES = ['Standing', 'Crouched', 'Lying'];
export type Role = 'sniper' | 'spotter' | 'rifleman' | 'guard' | 'airman' | 'civilian';
export type Mood = 'routine' | 'suspicious' | 'alert' | 'search';
export interface Part { a: P3; b: P3; r: number; part: 'head' | 'body' | 'legs' }

export class Brain {
  mood: Mood = 'routine'; leg = 0; waitT = 0; /** how sure he is that he sees somebody, 0–1 */ sure = 0;
  /** where he believes the enemy is, and when he last knew it */ last: P | null = null; lastT = -99; moodT = 0; look = 0; lookT = 0;
  thinkT = 0; burst = 0; burstT = 0; shoutT = -1; react = 0; sees: Man | null = null; found = new Set<Man>(); goal: P | null = null; fromHome = false; nerve = 0;
  /** how long he has had his man in his sights (s), which steadies him; his turn to fire, and when he may next take one */ track = 0; fireT = -1; restT = -1; cover: P | null = null; coverT = 0;
  /** the man he hunts with, which piece of ground is theirs, how far out they have worked, and the way round to the enemy's side */ pal: Man | null = null; sector = -1; step = 0; goalT = 0; flank: P | null = null; flankOf: P | null = null; calledT = -99; /** he has been in a fight, and keeps no fixed habits after it */ wary = false;
}
/** `lead`: the man he follows, who is not always the one you are now */
export interface Order { kind: 'follow' | 'hold' | 'move'; x: number; z: number; run: boolean; lead?: Man }

let ID = 1;
export class Man {
  id = ID++; y = 0; yaw = 0; pitch = 0; stance: Stance = 0; /** eased stance, for the eye and the body */ low = 0;
  vx = 0; vz = 0; speed = 0; phase = 0; hp = 100; bleed = 0; alive = true; deadT = 0; fallYaw = 0;
  weapon: Weapon; mag: number; spare: number; cycleT = 0; reloadT = 0; aim = false; aimK = 0; kick = 0;
  wind = 100; /** breath left when holding it (s) */ breath = 6; sit = false; perch = 0; hitT = -9; shotT = -99; suppressed = 0;
  path: P[] = []; pathT = 0; stuckT = 0; vault: { t: number; x0: number; z0: number; x1: number; z1: number } | null = null;
  brain: Brain | null = null; /** a man who lives here */ civ: Civ | null = null; /** the truck he is riding in */ ride: Truck | null = null; order: Order = { kind: 'follow', x: 0, z: 0, run: false }; free = false; bandageT = 0; bandages = 2; steps = 0;
  /** the way he last walked; on his way to his place behind the man he follows */ way = 0; closing = false;
  /** cover: the place he has chosen, his search for one, when he last knew he was in danger, how high he puts his head up and until when */ cover: Cover | null = null; hunt: Hunt | null = null; dangerT = -99; settle = false; peekS: Stance = 1; peekT = -99; popT = 0;
  /** elevation and windage set on the sight, rad; which way it is zoomed */ dialUp = 0; dialRight = 0; zoom = 0;
  constructor(public role: Role, public name: string, public x: number, public z: number, w: Weapon['id'], public post: Post | null = null) {
    this.weapon = WEAPONS[w]; this.mag = this.weapon.mag; this.spare = this.weapon.mags;
  }
  get squad() { return this.role !== 'guard' && this.role !== 'airman' && this.role !== 'civilian'; }
  /** what he is called on the radio */
  get title() { return this.role[0].toUpperCase() + this.role.slice(1); }
  get eyeUp() { const k = this.low; return this.sit ? 0.86 : (k < 1 ? lerp(1.64, 1.08, k) : lerp(1.08, 0.42, k - 1)) + this.perch; }
  eye(): P3 { const f = this.low > 1 ? 0.25 * (this.low - 1) : 0; return { x: this.x + Math.sin(this.yaw) * f, y: this.y + this.eyeUp, z: this.z + Math.cos(this.yaw) * f }; }
  /** the middle of what can be hit */
  chest(): P3 { return { x: this.x, y: this.y + this.perch + (this.sit ? 0.45 : this.low < 1 ? lerp(1.25, 0.75, this.low) : lerp(0.75, 0.16, this.low - 1)), z: this.z }; }
  parts(): Part[] {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), b = this.y + this.perch, p = (f: number, y: number): P3 => ({ x: this.x + s * f, y: b + y, z: this.z + c * f });
    const K: [number, number][][] = this.sit ? [[[0.05, 0.86], [0, 0.6], [0, 0.18], [0.1, 0.12], [0.8, 0.1]]] : [
      [[0.03, 1.64], [0, 1.4], [0, 0.98], [0, 0.85], [0, 0.1]], [[0.18, 1.1], [0.08, 0.9], [-0.08, 0.5], [0.05, 0.42], [-0.05, 0.12]], [[0.3, 0.3], [0.1, 0.17], [-0.35, 0.14], [-0.45, 0.12], [-1.2, 0.09]]];
    const i = this.sit ? 0 : Math.min(1, Math.floor(this.low)), k = this.sit ? 0 : this.low - i, q = K[0].map((_, j) => { const u = K[i][j], v = K[Math.min(K.length - 1, i + 1)][j]; return p(lerp(u[0], v[0], k), lerp(u[1], v[1], k)); });
    return [{ a: q[0], b: q[0], r: 0.13, part: 'head' }, { a: q[1], b: q[2], r: 0.21, part: 'body' }, { a: q[3], b: q[4], r: 0.17, part: 'legs' }];
  }
  /** how large and how still he looks: what decides the distance at which he is noticed */
  get show() { return (this.low < 1 ? lerp(1, 0.62, this.low) : lerp(0.62, 0.3, this.low - 1)) * (1 + clamp(this.speed / 2.2, 0, 1.1)); }
}
/** nearest approach of the line p→q to the line a→b; the share of p→q at which it comes */
export function approach(p: P3, q: P3, a: P3, b: P3): { d: number; t: number } {
  const ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z, vx = b.x - a.x, vy = b.y - a.y, vz = b.z - a.z, wx = p.x - a.x, wy = p.y - a.y, wz = p.z - a.z;
  const A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, E = vx * wx + vy * wy + vz * wz, den = A * C - B * B;
  let t = den > 1e-9 ? clamp((B * E - C * D) / den, 0, 1) : 0; let s = C > 1e-9 ? clamp((B * t + E) / C, 0, 1) : 0; t = A > 1e-12 ? clamp((B * s - D) / A, 0, 1) : 0;
  return { d: Math.hypot(wx + ux * t - vx * s, wy + uy * t - vy * s, wz + uz * t - vz * s), t };
}
