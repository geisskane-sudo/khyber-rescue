// Bullets: gravity, air drag by the standard G7 curve and wind, all integrated step by step. Nothing is a dice roll; a
// shot hits because the bullet and the man are in the same place.
import type { Wind } from './wind';

export interface Weapon {
  id: 'rifle' | 'carbine' | 'ak'; name: string; mv: number; /** G7 ballistic coefficient, lb/in² */ bc: number;
  mag: number; mags: number; /** s between shots */ cycle: number; reload: number; auto: boolean;
  /** spread of the weapon itself, rad (one standard deviation) */ spread: number; damage: number;
  /** how far off the report tells a listener something (m), and gives the firer's place away */ heard: number; placed: number;
  kick: number; optic: [number, number];
}
export const WEAPONS: Record<Weapon['id'], Weapon> = {
  rifle: { id: 'rifle', name: '.338 bolt-action, suppressed', mv: 890, bc: 0.31, mag: 5, mags: 6, cycle: 1.5, reload: 3.8, auto: false, spread: 0.00008, damage: 165, heard: 330, placed: 120, kick: 0.016, optic: [5, 25] },
  carbine: { id: 'carbine', name: '5.56 mm carbine, suppressed', mv: 870, bc: 0.155, mag: 30, mags: 5, cycle: 0.085, reload: 2.5, auto: true, spread: 0.0005, damage: 45, heard: 260, placed: 100, kick: 0.006, optic: [1.5, 4] },
  ak: { id: 'ak', name: '7.62 mm assault rifle', mv: 715, bc: 0.15, mag: 30, mags: 8, cycle: 0.1, reload: 3.2, auto: true, spread: 0.0016, damage: 32, heard: 1500, placed: 700, kick: 0.012, optic: [1, 1] },
};
/** air about 1,100 m above the sea: density kg/m³ and the speed of sound */
const RHO = 1.09, SOUND = 335, G = 9.81;
const CD: [number, number][] = [[0, 0.12], [0.7, 0.12], [0.85, 0.13], [0.9, 0.146], [0.95, 0.205], [1, 0.38], [1.05, 0.404], [1.1, 0.401], [1.2, 0.388], [1.3, 0.373], [1.4, 0.358], [1.5, 0.344], [1.6, 0.332], [1.8, 0.311], [2, 0.298], [2.2, 0.286], [2.5, 0.27], [3, 0.242], [4, 0.2]];
function drag(m: number) { for (let i = 1; i < CD.length; i++) if (m < CD[i][0]) { const a = CD[i - 1], b = CD[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); } return 0.2; }

export interface Shot { x: number; y: number; z: number; vx: number; vy: number; vz: number }
export const supersonic = (s: Shot) => Math.hypot(s.vx, s.vy, s.vz) > SOUND;
/** one step of the flight, by the midpoint method, in a wind (wx, wz) */
export function fly(s: Shot, bc: number, dt: number, wx: number, wz: number) {
  const k = Math.PI / 8 * RHO / (bc * 703.07);
  const acc = (vx: number, vy: number, vz: number) => { const rx = vx - wx, rz = vz - wz, v = Math.hypot(rx, vy, rz), a = k * v * drag(v / SOUND); return [-a * rx, -a * vy - G, -a * rz]; };
  const a = acc(s.vx, s.vy, s.vz), h = dt / 2, b = acc(s.vx + a[0] * h, s.vy + a[1] * h, s.vz + a[2] * h);
  s.x += (s.vx + a[0] * h) * dt; s.y += (s.vy + a[1] * h) * dt; s.z += (s.vz + a[2] * h) * dt;
  s.vx += b[0] * dt; s.vy += b[1] * dt; s.vz += b[2] * dt;
}
export const aimDir = (yaw: number, pitch: number) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)] as const;
/** the bore lies this far below the line of sight */
export const SIGHT = 0.05;
export interface P3 { x: number; y: number; z: number }
export interface Solution { /** hold above the line of sight and to the right of it, rad */ up: number; right: number; time: number; speed: number }
/** what the sights must allow for so that the bullet passes through `to`; `wind` gives the wind along the way */
export function solve(w: Weapon, eye: P3, to: P3, wind: ((x: number, y: number, z: number) => { x: number; z: number }) | null): Solution {
  const dx = to.x - eye.x, dz = to.z - eye.z, R = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), pitch = Math.atan2(to.y - eye.y, R), D = Math.hypot(R, to.y - eye.y);
  let up = 0, right = 0, time = 0, speed = w.mv;
  for (let it = 0; it < 5; it++) {
    const d = aimDir(yaw - right, pitch + up), s: Shot = { x: eye.x, y: eye.y - SIGHT, z: eye.z, vx: d[0] * w.mv, vy: d[1] * w.mv, vz: d[2] * w.mv };
    let along = 0, prev = s, pa = 0; time = 0;
    while (along < R && time < 6) { prev = { ...s }; pa = along; const q = wind ? wind(s.x, s.y, s.z) : { x: 0, z: 0 }; fly(s, w.bc, 0.004, q.x, q.z); time += 0.004; along = ((s.x - eye.x) * dx + (s.z - eye.z) * dz) / R; }
    const f = (R - pa) / Math.max(1e-6, along - pa), y = prev.y + (s.y - prev.y) * f, x = prev.x + (s.x - prev.x) * f, z = prev.z + (s.z - prev.z) * f;
    // (right of the line as the firer sees it)
    const off = (-(x - eye.x) * dz + (z - eye.z) * dx) / R;
    up -= (y - to.y) * Math.cos(pitch) / D; right -= off / D; speed = Math.hypot(s.vx, s.vy, s.vz);
  }
  return { up, right, time, speed };
}
const zeros = new Map<string, number>();
/** the sights are set for 100 m */
export function zero(w: Weapon): number { let z = zeros.get(w.id); if (z === undefined) zeros.set(w.id, z = solve(w, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 100 }, null).up); return z; }
export interface Card { range: number; up: number; /** mils of drift for each m/s of wind square across */ wind: number; time: number }
export function dope(w: Weapon): Card[] {
  const out: Card[] = [];
  for (let r = 200; r <= 1200; r += 100) { const s = solve(w, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: r }, () => ({ x: 1, z: 0 })); out.push({ range: r, up: (s.up - zero(w)) * 1000, wind: Math.abs(s.right) * 1000, time: s.time }); }
  return out;
}
