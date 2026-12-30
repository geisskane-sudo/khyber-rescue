// Dogs and goats, from the same plain shapes as the men (0 tube, 1 ball, 2 box, 3 taper).
import type { InstanceData } from './gl';
import type { World } from '../sim/world';
import type { Beast } from '../sim/beasts';
import { clamp, lerp } from '../core/math';

type V = [number, number, number];
const DOGS: V[] = [[0.5, 0.39, 0.25], [0.3, 0.24, 0.18], [0.62, 0.56, 0.45]], GOATS: V[] = [[0.13, 0.11, 0.1], [0.33, 0.22, 0.15], [0.66, 0.62, 0.55], [0.2, 0.17, 0.15]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** near ones go in the finer list */
export function beasts(data: InstanceData[], fine: InstanceData[], w: World, near: (b: Beast) => boolean) { for (const b of w.beasts) one(near(b) ? fine : data, b, w); }
function one(data: InstanceData[], b: Beast, w: World) {
  const dog = b.kind === 'dog', coat = dog ? DOGS[b.id % 3] : GOATS[b.id % 4], dark: V = [coat[0] * 0.6, coat[1] * 0.6, coat[2] * 0.6], s = Math.sin(b.yaw), c = Math.cos(b.yaw), dead = b.alive ? 0 : clamp(b.deadT / 0.4, 0, 1), roll = dead * 1.45, big = (dog ? 1 : 0.92) + (b.id % 5) * 0.03;
  // the body tips with the slope, and rolls on its side when he is dead
  const pit = Math.atan2(w.space.y(b.x + s * 0.4, b.z + c * 0.4) - w.space.y(b.x - s * 0.4, b.z - c * 0.4), 0.8), f: V = [s * Math.cos(pit), Math.sin(pit), c * Math.cos(pit)], l0: V = [c, 0, -s], u0 = cross(f, l0), cr = Math.cos(roll), sr = Math.sin(roll), l: V = [0, 1, 2].map(i => l0[i] * cr + u0[i] * sr) as V, u: V = [0, 1, 2].map(i => u0[i] * cr - l0[i] * sr) as V;
  const at = (p: V): V => [0, 1, 2].map(i => [b.x, b.y + dead * 0.12, b.z][i] + (l[i] * p[0] + u[i] * p[1] + f[i] * p[2]) * big) as V;
  const put = (k: number, x: V, y: V, z: V, o: V, q: V) => { const d = data[k], i = d.push(); d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], q[0], q[1], q[2], 0], i); };
  const seg = (k: number, p: V, q: V, rx: number, rz: number, col: V) => { const a = at(p), e = at(q), y: V = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = unit(y); let x = unit(cross(n, Math.abs(n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) > 0.9 ? f : l)); const z = cross(x, n); put(k, x.map(v => v * rz * big) as V, y, z.map(v => v * rx * big) as V, a, col); };
  const ball = (p: V, r: V, col: V) => put(1, l.map(v => v * r[0] * big) as V, u.map(v => v * r[1] * big) as V, f.map(v => v * r[2] * big) as V, at(p), col);
  const lie = b.alive ? b.lie : 0, h = lerp(dog ? 0.54 : 0.58, 0.17, lie), walk = clamp(b.speed / 1.2, 0, 1), run = clamp(b.speed / 4, 0, 1), up = b.stir > 0.35 || b.speed > 1 ? 1 : 0;
  const bob = Math.abs(Math.sin(b.phase)) * 0.03 * run, y = h + bob, W = dog ? 0.088 : 0.108, feed = !dog && b.speed < 0.7 && lie < 0.3 && b.alive ? 1 : 0;
  seg(0, [0, y - 0.005, 0.24], [0, y + 0.015, -0.28], W * 0.97, W * (dog ? 1.3 : 1.5), coat); ball([0, y - 0.01, 0.22], [W, W * 1.6, 0.17], coat); ball([0, y + 0.02, -0.27], [W * 0.95, W * (dog ? 1.2 : 1.4), 0.15], coat);
  for (const x of [1, -1]) for (const z of [1, -1]) { const ph = b.phase + (x * z > 0 ? 0 : Math.PI), sw = Math.sin(ph) * walk * (0.1 + run * 0.14), lift = Math.max(0, Math.cos(ph)) * walk * 0.07, top: V = [x * W * 0.62, y - 0.05, z * 0.25], foot: V = [x * W * 0.7, lerp(0.02 + lift, 0.04, lie), z * 0.25 + lerp(sw, z > 0 ? 0.26 : 0.18, lie)], knee: V = [x * W * 0.7, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2 + (z > 0 ? 0.03 : -0.05)]; seg(3, top, knee, 0.05, 0.05, coat); seg(3, knee, foot, 0.027, 0.027, dark); }
  // neck and head: a goat feeds with its head down, a dog throws his up to bark
  const shout = dog && b.roused > 0 ? 0.5 + 0.5 * Math.sin(w.time * 13) : 0, hd: V = feed ? [Math.sin(w.time * 0.7 + b.id) * 0.06, 0.14, 0.55] : [0, y + (dog ? 0.2 : 0.3) + up * 0.05 + shout * 0.04, 0.47]; seg(3, [0, y + 0.05, 0.27], hd, dog ? 0.085 : 0.07, 0.08, coat); ball(hd, dog ? [0.07, 0.072, 0.09] : [0.055, 0.065, 0.095], coat);
  const nose: V = feed ? [hd[0], 0.03, hd[2] + 0.07] : [0, hd[1] - 0.045 + shout * 0.05, hd[2] + 0.17]; seg(3, [hd[0], hd[1] - 0.01, hd[2] + 0.03], nose, 0.045, 0.045, dog ? dark : coat); ball(nose, [0.018, 0.016, 0.016], [0.05, 0.05, 0.05]); if (shout > 0.3) seg(3, [0, hd[1] - 0.04, hd[2] + 0.03], [0, hd[1] - 0.09, hd[2] + 0.13], 0.03, 0.02, dark);
  for (const x of [1, -1]) if (dog) seg(3, [x * 0.045, hd[1] + 0.04, hd[2] - 0.02], [x * 0.06, hd[1] + 0.125, hd[2] - 0.03], 0.012, 0.03, dark); else { seg(3, [x * 0.045, hd[1] + 0.02, hd[2] - 0.03], [x * 0.14, hd[1] - 0.05, hd[2] - 0.05], 0.012, 0.028, dark); if (b.id % 3) { seg(3, [x * 0.025, hd[1] + 0.05, hd[2] - 0.02], [x * 0.05, hd[1] + 0.17, hd[2] - 0.1], 0.016, 0.016, [0.3, 0.27, 0.22]); } }
  if (dog) seg(3, [0, y + 0.07, -0.4], [Math.sin(w.time * 6) * 0.03 * (1 - up), y + (b.roused > 0 ? 0.3 : 0.02), -0.62], 0.03, 0.03, coat); else seg(3, [0, y + 0.1, -0.4], [0, y + 0.2, -0.46], 0.022, 0.022, dark);
}
