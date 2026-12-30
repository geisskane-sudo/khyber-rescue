// Men and their gear, built each frame from a few plain shapes hung on a simple skeleton: feet, knees, hips, shoulders,
// elbows and hands are worked out from how the man stands, walks, aims, sits or falls. The same code draws your own arms.
import { MeshBuilder, InstanceData } from './gl';
import type { Man } from '../sim/man';
import type { World } from '../sim/world';
import type { Weapon } from '../sim/ballistics';
import type { Eye } from './eye';
import { clamp, lerp, smoothstep } from '../core/math';

export const LIMB_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }], LIMB_INST = [{ loc: 4, size: 4 }, { loc: 5, size: 4 }, { loc: 6, size: 4 }, { loc: 7, size: 4 }], LIMB_N = 16;
const TUBE = 0, BALL = 1, BOX = 2, TAPER = 3;
type V = [number, number, number]; type C = [number, number, number, number?];
/** tube and taper run from y 0 to 1; ball has radius 1; box is one unit across */
export function limbMeshes(): MeshBuilder[] {
  const lathe = (pr: [number, number][], seg: number) => { const m = new MeshBuilder(6); pr.forEach(([y, r], j) => { const a = pr[Math.max(0, j - 1)], b = pr[Math.min(pr.length - 1, j + 1)], ny = a[1] - b[1], nr = b[0] - a[0], l = Math.hypot(ny, nr) || 1; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); m.vertex(s * r, y, c * r, s * nr / l, ny / l, c * nr / l); } }); for (let j = 0; j + 1 < pr.length; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; m.tri(a, a + 1, b); m.tri(a + 1, b + 1, b); } return m; };
  const box = new MeshBuilder(6), e = 0.44; // edges turned a little so they catch the light
  for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]] as V[][]) {
    const b = box.count; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = [-0.5, -e, e, 0.5][i], q = [-0.5, -e, e, 0.5][j], ex = i === 0 ? -0.5 : i === 3 ? 0.5 : 0, ey = j === 0 ? -0.5 : j === 3 ? 0.5 : 0, N = [0, 1, 2].map(k => n[k] + u[k] * ex + v[k] * ey), l = Math.hypot(...N); box.vertex(...[0, 1, 2].map(k => n[k] * 0.5 + u[k] * p + v[k] * q), ...N.map(x => x / l)); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = b + j * 4 + i; box.tri(a, a + 1, a + 4); box.tri(a + 1, a + 5, a + 4); }
  }
  const ball: [number, number][] = []; for (let j = 0; j <= 10; j++) { const a = j / 10 * Math.PI; ball.push([-Math.cos(a), Math.max(0.001, Math.sin(a))]); }
  return [lathe([[-0.02, 0.001], [-0.015, 0.7], [0.02, 0.97], [0.5, 1], [0.98, 0.97], [1.015, 0.7], [1.02, 0.001]], 12), lathe(ball, 14), box, lathe([[-0.06, 0.001], [-0.04, 0.6], [0.02, 0.94], [0.3, 1], [0.7, 0.82], [0.98, 0.64], [1.04, 0.4], [1.06, 0.001]], 12)];
}

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a: V) => Math.hypot(...a), nrm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const crs = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** the joint between a and b for two bones of these lengths, bent towards `way` */
function joint(a: V, b: V, l1: number, l2: number, way: V): V {
  const d = sub(b, a), L = clamp(len(d), 0.05, (l1 + l2) * 0.999), u = nrm(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), w = nrm(add(way, u, -dot(way, u)));
  return add(add(a, u, x), w, h);
}
/** a frame: where its middle is, and which way are left, up and forward */
interface Frame { o: V; l: V; u: V; f: V }
const frame = (o: V, yaw: number, pitch = 0): Frame => { const s = Math.sin(yaw), c = Math.cos(yaw), p = Math.sin(pitch), q = Math.cos(pitch); return { o, l: [c, 0, -s], u: [-s * p, q, -c * p], f: [s * q, p, c * q] }; };
const inn = (F: Frame, p: V): V => [F.o[0] + F.l[0] * p[0] + F.u[0] * p[1] + F.f[0] * p[2], F.o[1] + F.l[1] * p[0] + F.u[1] * p[1] + F.f[1] * p[2], F.o[2] + F.l[2] * p[0] + F.u[2] * p[1] + F.f[2] * p[2]];
const dir = (F: Frame, p: V): V => sub(inn(F, p), F.o);

const GLOVE: C = [0.2, 0.2, 0.16], BLACK: C = [0.075, 0.078, 0.082, 3], GUN: C = [0.3, 0.27, 0.2], SKIN: C = [0.56, 0.4, 0.29], CAMO: C = [0.47, 0.44, 0.32, 1], KIT: C = [0.32, 0.31, 0.22];
const TUNICS: C[] = [[0.5, 0.46, 0.38], [0.36, 0.34, 0.31], [0.3, 0.33, 0.36], [0.47, 0.38, 0.28], [0.27, 0.29, 0.23], [0.55, 0.52, 0.46]], VESTS: C[] = [[0.16, 0.14, 0.12], [0.24, 0.2, 0.15], [0.17, 0.2, 0.17], [0.2, 0.2, 0.23]], HATS: C[] = [[0.42, 0.36, 0.28], [0.2, 0.19, 0.19], [0.55, 0.5, 0.42], [0.35, 0.27, 0.2]];

export class Bodies {
  data = [0, 1, 2, 3].map(() => new InstanceData(LIMB_N, 512)); hand = [0, 1, 2, 3].map(() => new InstanceData(LIMB_N, 64)); private to = this.data;
  private put(k: number, x: V, y: V, z: V, o: V, c: C) { const d = this.to[k], i = d.push(); d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], c[0], c[1], c[2], c[3] ?? 0], i); }
  /** a round piece from a to b, rx across `side` and rz the other way */
  private seg(k: number, a: V, b: V, rx: number, rz: number, c: C, side: V = [1, 0, 0.01]) { const y = sub(b, a), u = nrm(y); let x = nrm(add(side, u, -dot(side, u))); if (!isFinite(x[0]) || len(x) < 0.5) x = nrm(crs(u, [0, 0, 1])); const z = crs(x, u); this.put(k, [x[0] * rx, x[1] * rx, x[2] * rx], y, [z[0] * rz, z[1] * rz, z[2] * rz], a, c); }
  private ball(F: Frame, p: V, r: V, c: C) { const s = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k]; this.put(BALL, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c); }
  private box(F: Frame, p: V, r: V, c: C) { const s = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k]; this.put(BOX, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c); }
  private rod(F: Frame, a: V, b: V, r: number, c: C) { this.seg(TUBE, inn(F, a), inn(F, b), r, r, c, F.l); }

  /** a weapon in its own frame: the middle is the pistol grip, forward is down the barrel */
  gun(F: Frame, id: Weapon['id'], bolt = 0, legs = true, out = false) {
    if (id === 'rifle') {
      this.box(F, [0, 0.045, 0.12], [0.05, 0.062, 0.62], GUN); this.box(F, [0, 0.035, -0.27], [0.038, 0.1, 0.24], GUN); this.box(F, [0, 0.085, -0.24], [0.045, 0.035, 0.17], GUN); this.box(F, [0, 0.02, -0.395], [0.04, 0.14, 0.022], BLACK); this.box(F, [0, 0.05, -0.12], [0.036, 0.04, 0.1], GUN);
      this.rod(F, [0, 0.06, 0.4], [0, 0.06, 0.92], 0.0125, BLACK); this.rod(F, [0, 0.06, 0.9], [0, 0.06, 1.15], 0.024, [0.13, 0.13, 0.115, 3]); if (!out) this.box(F, [0, -0.045, 0.13], [0.03, 0.12, 0.085], BLACK);
      this.seg(TAPER, inn(F, [0, 0.02, 0]), inn(F, [0, -0.09, -0.035]), 0.021, 0.028, BLACK, F.l);
      this.rod(F, [0, 0.135, -0.1], [0, 0.135, 0.26], 0.0165, BLACK); this.rod(F, [0, 0.135, 0.2], [0, 0.135, 0.33], 0.031, BLACK); this.rod(F, [0, 0.135, -0.14], [0, 0.135, -0.05], 0.022, BLACK); this.rod(F, [0, 0.13, 0.08], [0, 0.18, 0.08], 0.015, BLACK); this.rod(F, [0.03, 0.135, 0.08], [-0.035, 0.135, 0.08], 0.015, BLACK); for (const f of [0, 0.17]) this.box(F, [0, 0.105, f], [0.036, 0.055, 0.026], BLACK);
      this.rod(F, [-0.02, 0.06, 0.02 - bolt * 0.09], [-0.075, 0.035 + bolt * 0.045, 0.015 - bolt * 0.09], 0.0055, [0.4, 0.4, 0.4, 3]); this.ball(F, [-0.078, 0.034 + bolt * 0.047, 0.015 - bolt * 0.09], [0.011, 0.011, 0.011], BLACK);
      for (const s of [1, -1]) if (legs) this.rod(F, [s * 0.02, 0.01, 0.42], [s * 0.13, -0.21, 0.45], 0.007, BLACK); else this.rod(F, [s * 0.02, 0.012, 0.4], [s * 0.026, 0.01, 0.62], 0.007, BLACK);
    } else if (id === 'carbine') {
      this.box(F, [0, 0.035, 0.09], [0.042, 0.065, 0.2], BLACK); this.box(F, [0, 0.045, 0.3], [0.042, 0.045, 0.24], GUN); this.rod(F, [0, 0.045, 0.4], [0, 0.045, 0.52], 0.009, BLACK); this.rod(F, [0, 0.045, 0.48], [0, 0.045, 0.66], 0.019, [0.14, 0.13, 0.11, 3]);
      this.rod(F, [0, 0.045, -0.02], [0, 0.045, -0.2], 0.014, BLACK); this.box(F, [0, 0.02, -0.2], [0.034, 0.1, 0.13], GUN); this.seg(TAPER, inn(F, [0, 0.01, 0]), inn(F, [0, -0.09, -0.04]), 0.018, 0.026, BLACK, F.l); if (!out) { this.box(F, [0, -0.04, 0.1], [0.024, 0.11, 0.06], GUN); this.box(F, [0, -0.115, 0.115], [0.024, 0.07, 0.058], GUN); }
      this.rod(F, [0, 0.112, 0.03], [0, 0.112, 0.17], 0.021, BLACK); this.box(F, [0, 0.082, 0.1], [0.03, 0.035, 0.09], BLACK); this.box(F, [0.034, 0.05, 0.33], [0.03, 0.03, 0.07], [0.35, 0.31, 0.22]); this.rod(F, [0, 0.02, 0.32], [0, -0.055, 0.31], 0.014, BLACK);
    } else {
      const wood: C = [0.36, 0.2, 0.1]; this.box(F, [0, 0.035, 0.08], [0.036, 0.06, 0.27], BLACK); this.box(F, [0, 0.03, 0.31], [0.042, 0.045, 0.17], wood); this.rod(F, [0, 0.055, 0.2], [0, 0.055, 0.42], 0.012, BLACK); this.rod(F, [0, 0.035, 0.35], [0, 0.035, 0.63], 0.0085, BLACK); this.box(F, [0, 0.065, 0.57], [0.008, 0.055, 0.012], BLACK);
      this.seg(TUBE, inn(F, [0, 0.02, -0.04]), inn(F, [0, -0.025, -0.31]), 0.018, 0.04, wood, F.l); this.seg(TAPER, inn(F, [0, 0.01, 0]), inn(F, [0, -0.085, -0.035]), 0.016, 0.022, wood, F.l); if (!out) for (let i = 0; i < 3; i++) this.box(frame(inn(F, [0, -0.03 - i * 0.05, 0.12 + i * i * 0.011]), Math.atan2(F.f[0], F.f[2]), Math.asin(clamp(F.f[1], -1, 1)) + 0.12 + i * 0.16), [0, 0, 0], [0.024, 0.066, 0.055], BLACK);
    }
  }

  man(m: Man, w: World, dt: number) {
    const dead = !m.alive, squad = m.squad, air = m.role === 'airman', sit = m.sit && !dead, k = m.low, kS = clamp(1 - k, 0, 1), kP = clamp(k - 1, 0, 1);
    let F = frame([m.x, m.y + m.perch, m.z], m.yaw);
    if (dead) { // he goes over the way the bullet went, and comes to rest along the slope
      const t = clamp(m.deadT / 0.8, 0, 1), e = t * t * (3 - 2 * t), fx = Math.sin(m.fallYaw), fz = Math.cos(m.fallYaw), rise = Math.atan2(w.space.y(m.x + fx * 1.5, m.z + fz * 1.5) - m.y, 1.5), a = (Math.PI / 2 - rise) * e * (1 - kP), axis: V = [fz, 0, -fx], rot = (v: V): V => { const c = Math.cos(a), s = Math.sin(a), d = dot(axis, v) * (1 - c), x = crs(axis, v); return [v[0] * c + x[0] * s + axis[0] * d, v[1] * c + x[1] * s + axis[1] * d, v[2] * c + x[2] * s + axis[2] * d]; };
      F = { o: [m.x, m.y + 0.13 * e, m.z], l: rot(F.l), u: rot(F.u), f: rot(F.f) };
    }
    const K = (a: V, b: V, c: V): V => k < 1 ? mix(a, b, k) : mix(b, c, k - 1), run = clamp(m.speed / 4, 0, 1), walk = dead ? 0 : clamp(m.speed / 1.2, 0, 1), ph = m.phase, bob = Math.abs(Math.sin(ph)) * 0.035 * walk * (1 - kP);
    const hip: V = sit ? [0, 0.15, 0] : K([0, 0.93 + bob, 0], [0, 0.46 + bob, -0.12], [0, 0.14, -0.36]), sho: V = sit ? [0, 0.6, -0.1] : K([0, 1.41 + bob, 0.03 + run * 0.16], [0, 0.9 + bob, 0.1 + run * 0.1], [0, 0.22, 0.1]), head: V = sit ? [0, 0.83, -0.03] : K([0, 1.625 + bob, 0.07 + run * 0.22], [0, 1.11 + bob, 0.2 + run * 0.1], [0, 0.34, 0.3]);
    const T = frame(inn(F, head), 0); T.l = F.l; T.u = F.u; T.f = F.f; const aim = dead || sit || air ? 0 : m.aimK;
    // legs
    const vary = m.id * 7 % 11, tun = TUNICS[vary % TUNICS.length], vest = VESTS[vary % VESTS.length], lead = m.post?.role === 'leader', cloth: C = squad ? CAMO : air ? [0.3, 0.35, 0.25] : lead ? [0.72, 0.7, 0.64] : tun;
    for (const s of [1, -1]) {
      const sw = Math.sin(ph + (s > 0 ? 0 : Math.PI)), up = Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI))), a: V = add(hip, [s * 0.095, -0.03, 0]), st = walk * (0.24 + run * 0.3) * (kS + 0.55 * (1 - kS)) * (1 - kP);
      let foot: V = sit ? [s * 0.16, 0.07, 0.62 + s * 0.05] : K([s * (0.1 + 0.03 * (1 - walk)), 0.07, 0.02 + s * 0.05 * (1 - walk)], [s * 0.14, 0.07, (s > 0 ? 0.24 : -0.34) * (1 - walk)], [s * 0.2, 0.07, -1.16 + sw * 0.12 * walk]); foot = add(foot, [0, up * st * 0.42, sw * st]);
      const kn = joint(a, foot, 0.45, 0.44, sit ? [s * 0.5, 1, 0.2] : kP > 0.5 ? [s, -0.3, 0.4] : [s * 0.12, 0.05, 1]), A = inn(F, a), Kn = inn(F, kn), Ft = inn(F, foot), loose = squad || air ? 1 : 1.22;
      this.seg(TAPER, A, Kn, 0.092 * loose, 0.095 * loose, cloth, F.l); this.seg(TAPER, Kn, Ft, 0.066 * loose, 0.068 * loose, cloth, F.l); if (squad) this.ball({ ...F, o: Kn }, [0, 0, 0.012], [0.062, 0.075, 0.058], KIT);
      const bt = kP > 0.5 && !dead ? { ...F, o: Ft, u: F.f, f: [-F.u[0], -F.u[1], -F.u[2]] as V } : { ...F, o: Ft }; this.box(bt, [0, -0.015, 0.05], [0.092, 0.085, 0.25], squad ? [0.33, 0.27, 0.19] : air ? [0.1, 0.1, 0.1] : [0.2, 0.15, 0.11]);
    }
    // trunk
    const H = inn(F, hip), S = inn(F, sho), tu = nrm(sub(S, H)), B: Frame = { o: mix(H, S, 0.55), l: F.l, u: tu, f: crs(F.l, tu) }; if (dot(B.f, F.f) < 0 && kP < 0.5) B.f = [-B.f[0], -B.f[1], -B.f[2]];
    const L = len(sub(S, H)); this.seg(TUBE, add(H, tu, -0.06), add(S, tu, -0.02), 0.158, 0.112, cloth, F.l); this.ball({ ...B, o: S }, [0, -0.045, 0], [0.2, 0.085, 0.105], cloth);
    if (squad) {
      this.seg(TUBE, add(H, tu, 0.13), add(S, tu, -0.05), 0.172, 0.142, KIT, F.l); this.seg(TUBE, add(H, tu, 0), add(H, tu, 0.07), 0.168, 0.128, [0.2, 0.19, 0.14], F.l);
      for (const l of [-0.085, 0, 0.085]) this.box(B, [l, -L * 0.2, 0.158], [0.074, 0.14, 0.05], [0.3, 0.29, 0.2]); this.box(B, [0, 0.07, -0.21], [0.29, 0.4, 0.17], [0.34, 0.32, 0.23]); this.box(B, [0, -0.02, -0.31], [0.21, 0.2, 0.05], [0.3, 0.28, 0.2]); this.box(B, [0.12, 0.11, 0.14], [0.055, 0.12, 0.045], BLACK); this.rod(B, [0.13, 0.16, -0.16], [0.15, 0.5, -0.18], 0.004, BLACK);
    } else if (!air) { // a long shirt, a waistcoat, a chest rig
      this.seg(TAPER, add(H, dir(F, [0, 1, 0]), sit ? 0 : lerp(-0.34, -0.08, clamp(k, 0, 1))), add(H, tu, 0.2), 0.215, 0.185, cloth, F.l); this.seg(TUBE, add(H, tu, 0.1), add(S, tu, -0.03), 0.17, 0.126, vest, F.l);
      if (!lead) for (const l of [-0.09, -0.03, 0.03, 0.09]) this.box(B, [l, -L * 0.12, 0.135], [0.05, 0.17, 0.045], [0.3, 0.29, 0.18]); if (vary % 3 === 0) this.seg(TUBE, inn(B, [0.17, 0.2, -0.02]), inn(B, [-0.15, -0.15, 0.08]), 0.05, 0.03, [0.4, 0.35, 0.28], F.f);
    }
    // arms and what they hold
    const gunYaw = lerp(0.95, 0, aim), gunPitch = lerp(-0.55, m.pitch, aim), rest: V = sit ? [-0.14, 0.32, 0.22] : [-0.13, sho[1] - 0.36, sho[2] + 0.2], at: V = mix(rest, kP > 0.5 ? [-0.06, 0.2, 0.38] : [-0.055, head[1] - 0.14, head[2] + 0.17], Math.max(aim, kP)), kick = m.kick * 0.04;
    const gy = m.yaw + (squad && kP > 0.5 ? 0 : gunYaw), gp = kP > 0.5 && squad ? m.pitch * aim : gunPitch, G: Frame = dead ? { o: inn(F, [-0.4, 0.95, 0.12]), l: F.f, u: [-F.l[0], -F.l[1], -F.l[2]], f: F.u } : frame(inn(F, add(at, [0, 0, -kick])), gy, gp);
    const shL = inn(F, add(sho, [0.185, -0.05, 0])), shR = inn(F, add(sho, [-0.185, -0.05, 0])); let hR = inn(G, [0, -0.03, -0.01]), hL = inn(G, [0.012, 0.0, m.weapon.id === 'rifle' ? 0.3 : 0.27]);
    if (dead) { hR = inn(F, add(sho, [-0.42, -0.25, 0.1])); hL = inn(F, add(sho, [0.4, 0.12, 0.05])); } else if (air) { hR = inn(F, [-0.05, 0.24, -0.24]); hL = inn(F, [0.05, 0.24, -0.24]); } else if (sit) { hR = inn(F, [-0.22, 0.34, 0.34]); hL = inn(F, [0.2, 0.34, 0.36]); }
    else if (m.reloadT) { const q = Math.sin(m.reloadT * 3) * 0.5 + 0.5; hL = mix(inn(G, [0.02, -0.12, 0.13]), inn(B, [0.05, -0.1, 0.2]), q); } else if (m.weapon.id === 'rifle' && m.cycleT > 0.4 && m.cycleT < 1.2) hR = inn(G, [-0.075, 0.05, 0.02 - Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) * 0.09]);
    for (const [a, h, s] of [[shL, hL, 1], [shR, hR, -1]] as [V, V, number][]) { const el = joint(a, h, 0.29, 0.27, dir(F, air ? [s * 0.8, 0, -0.6] : kP > 0.5 ? [s * 0.9, -0.7, 0] : [s * 0.75, -1, -0.15])); this.seg(TAPER, a, el, 0.062, 0.062, cloth, F.l); this.seg(TAPER, el, h, 0.05, 0.05, cloth, F.l); this.ball({ ...F, o: h }, [0, 0, 0], [0.043, 0.047, 0.05], squad ? GLOVE : SKIN); }
    if (air) this.seg(TUBE, add(mix(hL, hR, 0.1), F.u, 0.03), add(mix(hL, hR, 0.9), F.u, 0.03), 0.03, 0.03, [0.8, 0.8, 0.78]); else if (!sit) this.gun(G, m.weapon.id, m.cycleT > 0.4 && m.cycleT < 1.2 ? Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) : 0, kP > 0.5, m.reloadT > 0.8);
    // neck, head, what he wears on it
    this.seg(TUBE, add(S, tu, -0.04), inn(T, [0, -0.06, -0.01]), 0.055, 0.058, squad ? CAMO : SKIN, F.l); this.ball(T, [0, 0, 0], [0.076, 0.112, 0.095], SKIN); this.ball(T, [0, -0.012, 0.095], [0.013, 0.024, 0.02], SKIN);
    if (squad) {
      this.ball(T, [0, 0.032, -0.008], [0.108, 0.105, 0.128], [0.4, 0.38, 0.28, 1]); this.box(T, [0, 0.03, 0.105], [0.17, 0.028, 0.06], [0.36, 0.34, 0.25]); for (const s of [1, -1]) this.ball(T, [s * 0.1, -0.012, 0], [0.025, 0.042, 0.035], BLACK); this.box(T, [0, 0.085, 0.12], [0.04, 0.05, 0.035], BLACK); this.ball(T, [0, -0.06, 0.03], [0.066, 0.05, 0.068], CAMO);
      const on = w.setup.light === 'night' ? [0.005, 0.135] : [0.12, 0.135]; for (const s of [1, -1]) this.rod(T, [s * 0.032, on[0], on[1] - 0.03], [s * 0.032, on[0] + (on[0] > 0.1 ? 0.06 : 0), on[1] + 0.045], 0.018, BLACK);
    } else if (air) this.ball(T, [0, 0.03, -0.022], [0.082, 0.098, 0.092], [0.17, 0.12, 0.08]);
    else {
      this.ball(T, [0, -0.062, 0.032], [0.07, 0.075, 0.072], [0.1, 0.08, 0.07]); this.ball(T, [0, 0.02, -0.03], [0.081, 0.095, 0.088], [0.09, 0.07, 0.06]); const hat: C = lead ? [0.86, 0.85, 0.8] : HATS[vary % HATS.length];
      if (lead || vary % 3 === 1) { this.ball(T, [0.008, 0.085, -0.01], [0.13, 0.062, 0.142], hat); this.ball(T, [-0.012, 0.118, -0.018], [0.108, 0.056, 0.118], hat); this.seg(TUBE, inn(T, [0.07, 0.07, -0.1]), inn(T, [0.1, -0.26, -0.1]), 0.035, 0.014, hat, F.l); }
      else { this.ball(T, [0, 0.07, 0], [0.112, 0.03, 0.12], hat); this.ball(T, [0, 0.095, 0], [0.095, 0.036, 0.102], hat); }
      if (m.post?.role === 'radio') this.box({ ...F, o: inn(F, [0.1, sit ? 0.42 : 1.1, 0.2]) }, [0, 0, 0], [0.05, 0.16, 0.035], BLACK);
    }
  }
  private sway = 0;
  gather(w: World, cam: Eye, dt: number, hide: boolean) {
    this.to = this.data; for (const d of this.data) d.reset(); for (const d of this.hand) d.reset(); this.sway += dt;
    for (const m of w.all()) if (m !== w.me) this.man(m, w, dt);
    // the flag on the wall, blown out by the wind there
    { const p = w.map.flag, y = w.space.t.heightAt(p.x, p.z), v = w.wind.at(p.x, p.z, 6, w.time), s = Math.hypot(v.x, v.z), u: V = [v.x / s, 0, v.z / s], lift = clamp(s / 7, 0.05, 1); let a: V = [p.x, y + 5.7, p.z]; for (let i = 0; i < 7; i++) { const wob = Math.sin(this.sway * (3 + s) - i * 1.1) * 0.22 * (i + 1) / 7, d = nrm([u[0] * lift + u[2] * wob, -(1 - lift) * 0.9 - 0.05, u[2] * lift - u[0] * wob]), b = add(a, d, 0.26), z = nrm(crs(d, [0, 1, 0.01])), up = crs(z, d), c: V = mix(a, b, 0.5); this.put(BOX, [d[0] * 0.28, d[1] * 0.28, d[2] * 0.28], [up[0] * 0.95, up[1] * 0.95, up[2] * 0.95], [z[0] * 0.02, z[1] * 0.02, z[2] * 0.02], c, [0.13, 0.17, 0.12]); a = b; } }
    const me = w.me; if (hide || !me.alive) return; this.to = this.hand;
    // your own arms: carried low, up to the eye, dipping with each step and with the reload
    const E = frame([cam.ex, cam.ey, cam.ez], cam.yaw, cam.pitch), a = smoothstep(0, 1, me.aimK), wk = clamp(me.speed / 2, 0, 1.6), p = me.phase, id = me.weapon.id, re = me.reloadT ? Math.sin(clamp(1 - me.reloadT / me.weapon.reload, 0, 1) * Math.PI) : 0, runK = clamp((me.speed - 3) / 1.2, 0, 1), up = id === 'rifle' ? 0.135 : 0.112;
    const at: V = mix([-0.155 + Math.sin(p) * 0.012 * wk, -0.25 - Math.abs(Math.cos(p)) * 0.012 * wk + Math.sin(this.sway * 1.3) * 0.002 - re * 0.09 - runK * 0.05, 0.42], [0, -up - 0.001, 0.26], a), G0 = frame(inn(E, add(at, [0, 0, -me.kick * 0.05])), cam.yaw + lerp(0.05, 0, a) + runK * 0.75 + re * 0.35, cam.pitch + me.kick * 0.03 - runK * 0.35 + re * 0.25);
    if (me.bandageT) G0.o = inn(E, [-0.25, -0.5, 0.2]);
    const bolt = id === 'rifle' && me.cycleT > 0.35 && me.cycleT < 1.25 ? Math.sin((me.cycleT - 0.35) / 0.9 * Math.PI) : 0; this.gun(G0, id, bolt, me.low > 1.5, me.reloadT > 1);
    let hR = inn(G0, bolt ? [-0.078, 0.045 + bolt * 0.03, 0.015 - bolt * 0.09] : [0, -0.035, -0.012]), hL = inn(G0, [0.012, 0.0, id === 'rifle' ? 0.33 : 0.29]); if (re) hL = mix(inn(G0, [0.02, -0.13, 0.12]), inn(E, [0.12, -0.42, 0.2]), Math.sin(me.reloadT * 3) * 0.5 + 0.5); if (me.bandageT) { hL = inn(E, [0.02 + Math.sin(this.sway * 9) * 0.05, -0.2, 0.34]); hR = inn(E, [0.05, -0.23 + Math.cos(this.sway * 9) * 0.04, 0.36]); }
    for (const [s, h] of [[1, hL], [-1, hR]] as [number, V][]) { const sh = inn(E, [s * 0.2, -0.3, -0.12]), el = joint(sh, h, 0.3, 0.27, dir(E, [s * 0.9, -1, -0.2])); this.seg(TAPER, el, h, 0.052, 0.052, CAMO, E.l); this.seg(TAPER, sh, el, 0.062, 0.062, CAMO, E.l); this.seg(TUBE, mix(el, h, 0.86), add(h, sub(h, el), 0.02), 0.038, 0.036, GLOVE, E.l); const g: Frame = { ...G0, o: h }; this.ball(g, [0, 0, 0.005], [0.04, 0.046, 0.05], GLOVE); for (let i = 0; i < 4; i++) this.rod(g, [s * -0.018, 0.022 - (s > 0 ? 0 : i * 0.019), s > 0 ? -0.03 + i * 0.021 : 0.03], [s * -0.04, 0.012 - (s > 0 ? 0 : i * 0.019), s > 0 ? -0.03 + i * 0.021 : 0.05], 0.0105, GLOVE); }
  }
}
