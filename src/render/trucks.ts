// A pickup, from the same plain shapes as the men (0 tube, 2 box); the last number of a colour is what it is made of.
import type { InstanceData } from './gl';
import type { World } from '../sim/world';
import type { Truck } from '../sim/trucks';

type V = [number, number, number];
export function trucks(data: InstanceData[], fine: InstanceData[], w: World, near: (t: Truck) => boolean) { for (const t of w.trucks) one(near(t) ? fine : data, t); }
function one(data: InstanceData[], t: Truck) {
  const s = Math.sin(t.yaw), c = Math.cos(t.yaw), q = Math.cos(t.pitch), k = Math.sin(t.pitch), l: V = [c, 0, -s], f: V = [s * q, k, c * q], u: V = [-s * k, q, -c * k];
  const at = (p: V): V => [0, 1, 2].map(i => [t.x, t.y, t.z][i] + l[i] * p[0] + u[i] * p[1] + f[i] * p[2]) as V, mul = (a: V, m: number): V => [a[0] * m, a[1] * m, a[2] * m];
  const put = (n: number, x: V, y: V, z: V, o: V, col: V, stuff: number) => { const d = data[n], i = d.push(); d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], col[0], col[1], col[2], stuff], i); };
  const box = (p: V, r: V, col: V, stuff = 5, lean = 0) => { const cs = Math.cos(lean), sn = Math.sin(lean), U: V = [0, 1, 2].map(i => u[i] * cs + f[i] * sn) as V, W: V = [0, 1, 2].map(i => f[i] * cs - u[i] * sn) as V; put(2, mul(l, r[0]), mul(U, r[1]), mul(W, r[2]), at(p), col, stuff); };
  const rod = (a: V, b: V, r: number, col: V, stuff = 3) => { const A = at(a), B = at(b), y: V = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n = mul(y, 1 / Math.hypot(...y)), g = Math.abs(n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) > 0.9 ? f : l, X: V = [n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]], m = Math.hypot(...X), x = mul(X, 1 / m), z: V = [x[1] * n[2] - x[2] * n[1], x[2] * n[0] - x[0] * n[2], x[0] * n[1] - x[1] * n[0]]; put(0, mul(x, r), y, mul(z, r), A, col, stuff); };
  const paint: V = [0.62, 0.6, 0.54], low: V = [0.45, 0.4, 0.31], dark: V = [0.07, 0.07, 0.075];
  // chassis, bonnet, cab, the open back
  box([0, 0.48, 0], [1.5, 0.16, 4.7], dark); box([0, 0.72, 1.72], [1.76, 0.5, 1.4], paint); box([0, 0.99, 1.68], [1.6, 0.07, 1.3], paint); box([0, 0.7, 0.35], [1.8, 0.56, 1.55], paint); box([0, 0.5, 0.35], [1.82, 0.12, 1.56], low);
  box([0, 1.6, 0.18], [1.5, 0.06, 1.15], paint); for (const x of [1, -1]) { rod([x * 0.82, 0.97, 1.06], [x * 0.72, 1.58, 0.72], 0.035, paint, 5); rod([x * 0.82, 0.97, -0.38], [x * 0.73, 1.58, -0.36], 0.045, paint, 5); rod([x * 0.83, 0.97, 0.28], [x * 0.74, 1.58, 0.2], 0.03, paint, 5); box([x * 0.95, 1.06, 0.92], [0.16, 0.13, 0.05], dark); box([x * 0.905, 0.84, 0.05], [0.02, 0.03, 0.16], dark); }
  box([0, 0.62, -1.4], [1.7, 0.06, 1.95], low); for (const x of [1, -1]) box([x * 0.86, 0.8, -1.4], [0.07, 0.42, 1.95], paint); box([0, 0.8, -2.36], [1.76, 0.42, 0.06], paint); box([0, 0.82, -0.45], [1.7, 0.46, 0.05], paint); rod([-0.72, 1.45, -0.5], [0.72, 1.45, -0.5], 0.03, dark); for (const x of [1, -1]) rod([x * 0.72, 0.8, -0.5], [x * 0.72, 1.45, -0.5], 0.03, dark);
  box([0, 0.78, 2.43], [1.1, 0.2, 0.03], dark); box([0, 0.5, 2.45], [1.8, 0.16, 0.12], low); box([0, 0.5, -2.45], [1.7, 0.12, 0.1], dark); box([0, 0.97, 1.0], [1.5, 0.05, 0.1], dark); rod([0.38, 1.0, 0.78], [0.38, 1.06, 0.72], 0.17, dark, 5);
  for (const x of [1, -1]) { const on = t.lights; box([x * 0.7, 0.8, 2.435], [0.28, 0.17, 0.04], on ? [3, 2.8, 2.2] : [0.5, 0.5, 0.48], on ? 2 : 6); box([x * 0.79, 0.85, -2.4], [0.14, 0.2, 0.03], on ? [0.9, 0.05, 0.03] : [0.3, 0.03, 0.03], on ? 2 : 5); }
  // wheels, with a hub that shows them turning
  for (const x of [1, -1]) for (const z of [1.5, -1.45]) { rod([x * 0.68, 0.36, z], [x * 0.93, 0.36, z], 0.36, [0.055, 0.052, 0.05], 0); rod([x * 0.9, 0.36, z], [x * 0.945, 0.36, z], 0.19, [0.42, 0.41, 0.39]); for (let i = 0; i < 3; i++) { const a = t.roll + i * 1.047, y = Math.cos(a) * 0.15, h = Math.sin(a) * 0.15; rod([x * 0.95, 0.36 + y, z + h], [x * 0.95, 0.36 - y, z - h], 0.018, dark); } }
}
