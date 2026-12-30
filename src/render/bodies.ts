// Men and their gear, hung each frame on a simple skeleton from shapes baked in gear.ts: feet, knees, hips, shoulders,
// elbows and hands are worked out from how the man stands, walks, aims, sits or falls. The same code draws your own arms.
import { InstanceData } from './gl';
import { S } from './gear';
import type { Man } from '../sim/man';
import type { World } from '../sim/world';
import type { Weapon } from '../sim/ballistics';
import type { Eye } from './eye';
import { angleDiff, clamp, lerp, smoothstep } from '../core/math';
import { beasts } from './beasts';
import { trucks } from './trucks';

export const LIMB_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 4 }], LIMB_INST = [{ loc: 4, size: 4 }, { loc: 5, size: 4 }, { loc: 6, size: 4 }, { loc: 7, size: 4 }], LIMB_N = 16;
const { TUBE, BALL, BOX } = S;
type V = [number, number, number]; type C = [number, number, number, number?];
/** a frame turned about its own up axis, its left axis, or its forward axis */
const turned = (F: Frame, a: number): Frame => { const c = Math.cos(a), s = Math.sin(a), mixd = (p: V, q: V, i: number, j: number): V => [p[0] * i + q[0] * j, p[1] * i + q[1] * j, p[2] * i + q[2] * j]; return { o: F.o, u: F.u, l: mixd(F.l, F.f, c, s), f: mixd(F.f, F.l, c, -s) }; };
const nodded = (F: Frame, a: number): Frame => { const c = Math.cos(a), s = Math.sin(a); return { o: F.o, l: F.l, f: add([F.f[0] * c, F.f[1] * c, F.f[2] * c], F.u, -s), u: add([F.u[0] * c, F.u[1] * c, F.u[2] * c], F.f, s) }; };
const tilted = (F: Frame, a: number): Frame => { const c = Math.cos(a), s = Math.sin(a); return { o: F.o, f: F.f, l: add([F.l[0] * c, F.l[1] * c, F.l[2] * c], F.u, s), u: add([F.u[0] * c, F.u[1] * c, F.u[2] * c], F.l, -s) }; };
/** what the picture remembers of a man from one frame to the next: his eased speed and heading over the ground, and which way his hips face */
interface Gait { v: number; f: number; l: number; hips: number; turning: number; t: number }
/** one foot through one stride (0 to 1): on the ground it goes back exactly as fast as he goes forward, so it does not slide */
function stride(q: number, duty: number, reach: number, lift: number): { z: number; y: number; toe: number } {
  if (q < duty) { const t = q / duty, up = smoothstep(0.65, 1, t); return { z: reach * (1 - 2 * t), y: up * 0.07, toe: up * 0.6 - 0.28 * smoothstep(0.18, 0, t) }; }
  const t = (q - duty) / (1 - duty), e = t * t * (3 - 2 * t); return { z: reach * (2 * e - 1), y: Math.sin(Math.PI * t) * lift + 0.07 * (1 - t) ** 2, toe: 0.6 * (1 - t) ** 1.5 - 0.28 * smoothstep(0.6, 1, t) };
}

/** men nearer than this, as seen (a glass brings them closer), are drawn with every detail */
const NEAR = 16;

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

const GLOVE: C = [0.215, 0.205, 0.15], BLACK: C = [0.075, 0.078, 0.082, 5], STEEL: C = [0.4, 0.4, 0.4, 3], CAMO: C = [0.47, 0.44, 0.32, 1], KIT: C = [0.32, 0.31, 0.22], PLAIN: C = [1, 1, 1], SKINS: C[] = [[0.54, 0.375, 0.265, 4], [0.47, 0.32, 0.22, 4], [0.58, 0.42, 0.31, 4], [0.42, 0.285, 0.195, 4]];
/** the same camouflage, laid differently on each limb */
const camo = (k: number): C => [CAMO[0], CAMO[1], CAMO[2], 1 + k * 0.05];
const TUNICS: C[] = [[0.5, 0.46, 0.38], [0.36, 0.34, 0.31], [0.3, 0.33, 0.36], [0.47, 0.38, 0.28], [0.27, 0.29, 0.23], [0.55, 0.52, 0.46]], VESTS: C[] = [[0.16, 0.14, 0.12], [0.24, 0.2, 0.15], [0.17, 0.2, 0.17], [0.2, 0.2, 0.23]], HATS: C[] = [[0.42, 0.36, 0.28], [0.2, 0.19, 0.19], [0.55, 0.5, 0.42], [0.35, 0.27, 0.2]];

export class Bodies {
  /** one list for each shape: men far off, men close by, and your own arms and weapon */
  data = Array.from({ length: S.COUNT }, () => new InstanceData(LIMB_N, 64)); fine = Array.from({ length: S.COUNT }, () => new InstanceData(LIMB_N, 16)); hand = Array.from({ length: S.COUNT }, () => new InstanceData(LIMB_N, 8)); private to = this.data;
  private put(k: number, x: V, y: V, z: V, o: V, c: C) { const d = this.to[k], i = d.push(); d.arr.set([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], c[0], c[1], c[2], c[3] ?? 0], i); }
  /** a round piece from a to b, rx across `side` and rz the other way */
  private seg(k: number, a: V, b: V, rx: number, rz: number, c: C, side: V = [1, 0, 0.01]) { const y = sub(b, a), u = nrm(y); let x = nrm(add(side, u, -dot(side, u))); if (!isFinite(x[0]) || len(x) < 0.5) x = nrm(crs(u, [0, 0, 1])); const z = crs(x, u); this.put(k, [x[0] * rx, x[1] * rx, x[2] * rx], y, [z[0] * rz, z[1] * rz, z[2] * rz], a, c); }
  private ball(F: Frame, p: V, r: V, c: C) { const s = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k]; this.put(BALL, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c); }
  private box(F: Frame, p: V, r: V, c: C) { const s = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k]; this.put(BOX, s(F.l, r[0]), s(F.u, r[1]), s(F.f, r[2]), inn(F, p), c); }
  /** a baked piece set down in a frame, stretched `up` along its second axis */
  private set(k: number, F: Frame, c: C, up = 1) { this.put(k, F.l, [F.u[0] * up, F.u[1] * up, F.u[2] * up], F.f, F.o, c); }
  private rod(F: Frame, a: V, b: V, r: number, c: C) { this.seg(TUBE, inn(F, a), inn(F, b), r, r, c, F.l); }

  /** a weapon in its own frame: the middle is the pistol grip, forward is down the barrel */
  gun(F: Frame, id: Weapon['id'], bolt = 0, legs = true, out = false) {
    if (id === 'rifle') {
      this.set(S.RIFLE, F, PLAIN); if (!out) this.set(S.MAG_RIFLE, F, PLAIN);
      this.rod(F, [-0.012, 0.071, 0.012 - bolt * 0.09], [-0.066, 0.042 + bolt * 0.05, 0.004 - bolt * 0.09], 0.0048, STEEL); this.ball(F, [-0.072, 0.039 + bolt * 0.053, 0.003 - bolt * 0.09], [0.0115, 0.0115, 0.0115], BLACK);
      for (const s of [1, -1]) if (legs) { this.rod(F, [s * 0.016, 0.016, 0.425], [s * 0.09, -0.125, 0.446], 0.0075, BLACK); this.rod(F, [s * 0.085, -0.115, 0.444], [s * 0.128, -0.2, 0.456], 0.005, STEEL); this.ball(F, [s * 0.13, -0.204, 0.456], [0.011, 0.009, 0.013], BLACK); } else { this.rod(F, [s * 0.018, 0.012, 0.425], [s * 0.022, 0.012, 0.58], 0.0075, BLACK); this.rod(F, [s * 0.022, 0.012, 0.57], [s * 0.024, 0.012, 0.65], 0.005, STEEL); this.ball(F, [s * 0.024, 0.012, 0.655], [0.009, 0.011, 0.01], BLACK); }
    } else { this.set(id === 'carbine' ? S.CARBINE : S.AK, F, PLAIN); if (!out) this.set(id === 'carbine' ? S.MAG_CARBINE : S.MAG_AK, F, PLAIN); }
  }

  man(m: Man, w: World, dt: number) {
    const dead = !m.alive, squad = m.squad, air = m.role === 'airman', sit = m.sit && !dead, fall = dead ? clamp(m.deadT / 0.8, 0, 1) : 0, k = dead && m.low < 1 ? Math.max(m.low * (1 - fall), Math.sin(fall * Math.PI) * 0.6) : m.low, kS = clamp(1 - k, 0, 1), kP = clamp(k - 1, 0, 1);
    let g = this.gaits.get(m); if (!g) this.gaits.set(m, g = { v: 0, f: 1, l: 0, hips: m.yaw, turning: 0, t: m.id * 1.7 }); g.t += dt;
    { const e = 1 - Math.exp(-dt * 9), d = Math.hypot(m.vx, m.vz), S = Math.sin(m.yaw), C = Math.cos(m.yaw); g.v += ((dead ? 0 : m.speed) - g.v) * e; if (d > 0.1 && m.speed > 0.1) { g.f += ((m.vx * S + m.vz * C) / d - g.f) * e; g.l += ((m.vx * C - m.vz * S) / d - g.l) * e; }
      // standing still he turns his shoulders first and brings his feet round after them
      const off = angleDiff(g.hips, m.yaw), move = g.v > 0.3 || kP > 0.3 || sit || dead; if (Math.abs(off) > 0.65 || move) g.turning = 1; else if (Math.abs(off) < 0.06) g.turning = 0; if (Math.abs(off) > 1.4 || dead) g.hips = m.yaw - Math.sign(off) * (dead ? 0 : 1.4); if (g.turning) g.hips += angleDiff(g.hips, m.yaw) * (1 - Math.exp(-dt * (move ? 14 : 7))); }
    let F = frame([m.x, m.y + m.perch, m.z], m.yaw);
    if (dead) { // he goes over the way the bullet went, and comes to rest along the slope
      const e = fall * fall * (3 - 2 * fall), fx = Math.sin(m.fallYaw), fz = Math.cos(m.fallYaw), rise = Math.atan2(w.space.y(m.x + fx * 1.5, m.z + fz * 1.5) - m.y, 1.5), a = (Math.PI / 2 - rise) * e * (1 - kP), axis: V = [fz, 0, -fx], rot = (v: V): V => { const c = Math.cos(a), s = Math.sin(a), d = dot(axis, v) * (1 - c), x = crs(axis, v); return [v[0] * c + x[0] * s + axis[0] * d, v[1] * c + x[1] * s + axis[1] * d, v[2] * c + x[2] * s + axis[2] * d]; };
      F = { o: [m.x, m.y + 0.13 * e, m.z], l: rot(F.l), u: rot(F.u), f: rot(F.f) };
    }
    const K = (a: V, b: V, c: V): V => k < 1 ? mix(a, b, k) : mix(b, c, k - 1), run = smoothstep(2.4, 3.6, g.v), walk = clamp(g.v / 0.7, 0, 1), ph = m.phase, up = 1 - kP, still = 1 - walk;
    // he sinks as each foot lands, breathes, and shifts his weight when he stands about
    const bob = -(run > 0.5 ? 0.035 * (1 + Math.cos(2 * ph - 2.2)) : 0.02 * (1 + Math.cos(2 * ph))) * walk * up, idle = still * up * kS * (dead || sit ? 0 : 1), air1 = Math.sin(g.t * 1.5) * 0.004, lean = Math.sin(g.t * 0.37) * 0.018 * idle, aim = dead || sit || air ? 0 : m.aimK, away = g.f < -0.3 ? -1 : 1;
    const hip: V = sit ? [0, 0.15, 0] : K([lean, 0.93 + bob, 0], [0, 0.46 + bob, -0.12], [0, 0.14, -0.36]), sho: V = sit ? [0, 0.63 + air1, -0.09] : K([lean * 0.4, 1.445 + bob + air1, 0.02 + (0.03 * walk + run * 0.14) * away + aim * 0.02], [0, 0.94 + bob + air1, 0.08 + run * 0.1], [0, 0.23, 0.1]), head: V = sit ? [0, 0.825 + air1, -0.02] : K([lean * 0.3 - aim * 0.045, 1.615 - aim * 0.025 + bob * 0.7, 0.06 + (0.03 * walk + run * 0.17) * away + aim * 0.045], [-aim * 0.03, 1.1 + bob * 0.7, 0.17 + run * 0.1], [-aim * 0.02, 0.35, 0.29]);
    const tone = SKINS[squad ? m.role === 'sniper' ? 1 : m.role === 'rifleman' ? 3 : 2 : air ? 2 : m.id * 5 % SKINS.length], T = tilted({ ...F, o: inn(F, head) }, -aim * 0.24);
    /** the hips, which may lag behind, and the shoulders, turned to the weapon and against the step */
    const Hp: Frame = dead || sit ? F : turned(F, angleDiff(g.hips, m.yaw) * up), W = turned(F, (aim * 0.5 * up - Math.cos(ph) * 0.1 * walk * up) * (dead ? 0 : 1));
    // legs
    const vary = m.id * 7 % 11, tun = TUNICS[vary % TUNICS.length], vest = VESTS[vary % VESTS.length], lead = m.post?.role === 'leader', cloth: C = squad ? CAMO : air ? [0.3, 0.35, 0.25] : lead ? [0.72, 0.7, 0.64] : tun;
    for (const s of [1, -1]) {
      const st = stride((ph / (Math.PI * 2) + (s > 0 ? 0 : 0.5)) % 1, lerp(0.5, 0.36, run), lerp(0.36, 0.45, run), lerp(0.1, 0.3, run) + 0.05 * (1 - kS)), a: V = add(hip, [s * 0.095, -0.03, 0]), w = walk * up, crawl = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 0.14 * walk * kP, shuffle = g.turning * still * up * Math.max(0, Math.sin(g.t * 11 + (s > 0 ? 0 : Math.PI))) * 0.05 * (sit || dead ? 0 : 1);
      let foot: V = sit ? [s * 0.16, 0.07, 0.62 + s * 0.05] : K([s * (0.095 + 0.035 * still), 0.07, 0.02 + s * (0.05 + aim * 0.1) * still], [s * 0.14, 0.07 + (s < 0 ? 0.04 : 0) * still, (s > 0 ? 0.24 : -0.5) * still], [s * 0.2, 0.07, -1.16 + crawl]); if (!sit) foot = add(foot, [st.z * g.l * w, st.y * w + shuffle, st.z * g.f * w]); if (dead && m.low < 1) foot = add(foot, [s * 0.06, s > 0 ? 0.17 * fall : 0, 0]);
      const kneel = s < 0 && !sit && !dead ? still * (1 - Math.abs(clamp(k, 0, 2) - 1)) : 0, kn = joint(a, foot, 0.45, 0.44, sit ? [s * 0.5, 1, 0.2] : kP > 0.5 ? [s, -0.3, 0.4] : mix([s * 0.12, 0.05, 1], [-0.1, -1, 0.5], kneel)), A = inn(Hp, a), Kn = inn(Hp, kn), Ft = inn(Hp, foot), loose = squad || air ? 1 : 1.22;
      this.seg(S.LIMB, A, Kn, 0.09 * loose, 0.094 * loose, squad ? camo(s > 0 ? 1 : 2) : cloth, Hp.l); this.seg(S.LIMB, Kn, Ft, 0.067 * loose, 0.07 * loose, squad ? camo(s > 0 ? 3 : 4) : cloth, Hp.l); if (squad) this.ball({ ...Hp, o: Kn }, [0, 0, 0.026], [0.054, 0.068, 0.046], KIT);
      if (squad || air) this.seg(TUBE, mix(Kn, Ft, 0.7), Ft, 0.05, 0.054, squad ? [0.35, 0.285, 0.2] : [0.1, 0.1, 0.1], Hp.l);
      const bt = kP > 0.5 && !dead ? { ...F, o: Ft, u: F.f, f: [-F.u[0], -F.u[1], -F.u[2]] as V } : nodded({ ...Hp, o: Ft }, st.toe * w * (g.f < 0 ? 0.3 : 1) + kneel * 1.1); this.set(S.BOOT, bt, squad ? [0.35, 0.285, 0.2] : air ? [0.1, 0.1, 0.1] : [0.2, 0.15, 0.11]);
    }
    // trunk
    const H = inn(F, hip), Sh = inn(F, sho), tu = nrm(sub(Sh, H)), B: Frame = { o: mix(H, Sh, 0.55), l: W.l, u: tu, f: crs(W.l, tu) }; if (dot(B.f, F.f) < 0 && kP < 0.5) B.f = [-B.f[0], -B.f[1], -B.f[2]];
    const L = len(sub(Sh, H)) / 0.48, trunk: Frame = { ...B, o: H }; this.set(S.TORSO, trunk, squad ? camo(0) : cloth, L);
    if (squad) this.set(S.PLATES, trunk, PLAIN, L);
    else if (!air) { // a long shirt, a waistcoat, a chest rig
      this.seg(S.SKIRT, add(H, dir(F, [0, 1, 0]), sit ? -0.06 : lerp(-0.36, -0.1, clamp(k, 0, 1))), add(H, tu, 0.14), 0.232, 0.198, cloth, Hp.l); this.set(S.VEST, trunk, vest, L);
      if (!lead && !m.civ) this.set(S.RIG, trunk, PLAIN, L); if (vary % 3 === 0) this.seg(TUBE, inn(B, [0.17, 0.2, -0.02]), inn(B, [-0.15, -0.15, 0.08]), 0.05, 0.03, [0.4, 0.35, 0.28], F.f);
    }
    // arms and what they hold
    const reach = m.weapon.id === 'rifle' ? 0.33 : 0.25, gunYaw = lerp(0.95, 0, aim), gunPitch = lerp(-0.55, m.pitch, aim), rest: V = sit ? [-0.14, 0.32, 0.22] : [-0.13 + Math.cos(ph) * 0.012 * walk, sho[1] - 0.385 + bob * 0.4, sho[2] + 0.2], at: V = mix(rest, kP > 0.5 ? [-0.07, m.weapon.id === 'rifle' ? 0.225 : 0.25, m.weapon.id === 'rifle' ? 0.52 : 0.44] : [-0.098, head[1] - (m.weapon.id === 'rifle' ? 0.13 : 0.108), sho[2] + reach + 0.03], Math.max(aim, kP)), kick = m.kick * 0.04;
    const gy = m.yaw + (squad && kP > 0.5 ? 0 : gunYaw), gp = kP > 0.5 && squad ? m.pitch * aim : gunPitch, G: Frame = dead ? { o: inn(F, [-0.4, 0.95, 0.12]), l: F.f, u: [-F.l[0], -F.l[1], -F.l[2]], f: F.u } : frame(inn(F, add(at, [0, 0, -kick])), gy, gp);
    const shL = inn({ ...W, o: Sh }, [0.172, -0.045, 0]), shR = inn({ ...W, o: Sh }, [-0.172, -0.045, 0]); let hR = inn(G, [0, -0.03, -0.01]), hL = inn(G, [0.012, 0.0, (m.weapon.id === 'rifle' ? 0.3 : 0.27) - kP * 0.13]);
    if (dead) { hR = inn(F, add(sho, [-0.42, -0.25, 0.1])); hL = inn(F, add(sho, [0.4, 0.12, 0.05])); } else if (air || m.civ?.cuffed) { hR = inn(F, [-0.05, 0.24, -0.24]); hL = inn(F, [0.05, 0.24, -0.24]); } else if (m.civ && !sit) { // empty hands, by his sides or in the air
      const u = m.civ.hands, sw = Math.cos(ph) * 0.17 * walk; hR = mix(inn(F, add(sho, [-0.25, -0.5, 0.06 - sw])), inn(F, add(sho, [-0.3, 0.24, 0.16])), u); hL = mix(inn(F, add(sho, [0.25, -0.5, 0.06 + sw])), inn(F, add(sho, [0.3, 0.24, 0.16])), u);
    } else if (sit) { hR = inn(F, [-0.22, 0.34, 0.34]); hL = inn(F, [0.2, 0.34, 0.36]); }
    else if (m.reloadT) { const q = Math.sin(m.reloadT * 3) * 0.5 + 0.5; hL = mix(inn(G, [0.02, -0.12, 0.13]), inn(B, [0.05, -0.1, 0.2]), q); } else if (m.weapon.id === 'rifle' && m.cycleT > 0.4 && m.cycleT < 1.2) hR = inn(G, [-0.075, 0.05, 0.02 - Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) * 0.09]);
    for (const [a, h, s] of [[shL, hL, 1], [shR, hR, -1]] as [V, V, number][]) { const el = joint(a, h, 0.29, 0.27, dir(F, air ? [s * 0.8, 0, -0.6] : kP > 0.5 ? [s * 0.9, -0.7, 0] : [s * 0.75, -1, -0.15])); const wr = add(h, nrm(sub(h, el)), -0.055), held: Frame = dead || air || sit || m.civ ? { ...F, o: h } : { ...G, o: h }; this.seg(S.LIMB, a, el, 0.066, 0.066, squad ? camo(s > 0 ? 5 : 6) : cloth, F.l); this.seg(S.LIMB, el, wr, 0.052, 0.052, squad ? camo(s > 0 ? 2 : 1) : cloth, F.l); this.seg(TUBE, wr, add(h, nrm(sub(h, el)), -0.02), 0.028, 0.03, squad ? GLOVE : tone, F.l); this.set(s > 0 ? S.HAND_L : S.HAND_R, held, squad ? GLOVE : tone); }
    if (air) this.seg(TUBE, add(mix(hL, hR, 0.1), F.u, 0.03), add(mix(hL, hR, 0.9), F.u, 0.03), 0.03, 0.03, [0.8, 0.8, 0.78]); else if (m.civ) { if (m.civ.cuffed && !dead) this.seg(TUBE, hL, hR, 0.032, 0.032, BLACK); } else if (!sit) this.gun(G, m.weapon.id, m.cycleT > 0.4 && m.cycleT < 1.2 ? Math.sin((m.cycleT - 0.4) / 0.8 * Math.PI) : 0, kP > 0.5, m.reloadT > 0.8);
    // neck, head, what he wears on it
    this.seg(TUBE, add(Sh, tu, -0.04), inn(T, [0, -0.055, -0.014]), 0.054, 0.056, tone, F.l); this.set(squad || air ? S.HEAD : S.BEARD, T, tone);
    if (squad) { this.set(S.HELMET, T, PLAIN); const down = w.setup.light === 'night', a = down ? 0 : 1.15; this.set(S.TUBES, { o: inn(T, down ? [0, 0.019, 0.122] : [0, 0.12, 0.158]), l: T.l, u: dir(T, [0, Math.cos(a), -Math.sin(a)]), f: dir(T, [0, Math.sin(a), Math.cos(a)]) }, PLAIN); }
    else if (air) this.set(S.HAIR, T, PLAIN);
    else {
      this.set(lead || vary % 3 === 1 ? S.TURBAN : S.PAKOL, T, lead ? [0.86, 0.85, 0.8] : HATS[vary % HATS.length]);
      if (m.post?.role === 'radio') { const r = { ...B, o: inn(B, [0.115, 0.07, 0.15]) }; this.box(r, [0, 0, 0], [0.055, 0.15, 0.035], BLACK); this.rod(r, [0.015, 0.07, 0], [0.015, 0.24, 0], 0.005, BLACK); }
    }
  }
  private sway = 0; private gaits = new WeakMap<Man, Gait>();
  gather(w: World, cam: Eye, dt: number, hide: boolean) {
    for (const l of [this.data, this.fine, this.hand]) for (const d of l) d.reset(); this.sway += dt; const near = NEAR * cam.proj[5] / 1.6;
    for (const m of w.all()) if (m !== w.me) { this.to = Math.hypot(m.x - cam.ex, m.y + 1 - cam.ey, m.z - cam.ez) < near ? this.fine : this.data; this.man(m, w, dt); } this.to = this.data;
    trucks(this.data, this.fine, w, t => Math.hypot(t.x - cam.ex, t.y - cam.ey, t.z - cam.ez) < near * 2);
    beasts(this.data, this.fine, w, b => Math.hypot(b.x - cam.ex, b.y - cam.ey, b.z - cam.ez) < near);
    // the flag on the wall, blown out by the wind there
    { const p = w.map.flag, y = w.space.t.heightAt(p.x, p.z), v = w.wind.at(p.x, p.z, 6, w.time), s = Math.hypot(v.x, v.z), u: V = [v.x / s, 0, v.z / s], lift = clamp(s / 7, 0.05, 1); let a: V = [p.x, y + 5.7, p.z]; for (let i = 0; i < 7; i++) { const wob = Math.sin(this.sway * (3 + s) - i * 1.1) * 0.22 * (i + 1) / 7, d = nrm([u[0] * lift + u[2] * wob, -(1 - lift) * 0.9 - 0.05, u[2] * lift - u[0] * wob]), b = add(a, d, 0.26), z = nrm(crs(d, [0, 1, 0.01])), up = crs(z, d), c: V = mix(a, b, 0.5); this.put(BOX, [d[0] * 0.28, d[1] * 0.28, d[2] * 0.28], [up[0] * 0.95, up[1] * 0.95, up[2] * 0.95], [z[0] * 0.02, z[1] * 0.02, z[2] * 0.02], c, [0.13, 0.17, 0.12]); a = b; } }
    const me = w.me; if (hide || !me.alive) return; this.to = this.hand;
    // your own arms: carried low, up to the eye, dipping with each step and with the reload
    const E = frame([cam.ex, cam.ey, cam.ez], cam.yaw, cam.pitch), a = smoothstep(0, 1, me.aimK), wk = clamp(me.speed / 2, 0, 1.6), p = me.phase, id = me.weapon.id, re = me.reloadT ? Math.sin(clamp(1 - me.reloadT / me.weapon.reload, 0, 1) * Math.PI) : 0, runK = clamp((me.speed - 3) / 1.2, 0, 1), up = id === 'rifle' ? 0.135 : 0.112;
    const at: V = mix([-0.155 + Math.sin(p) * 0.012 * wk, -0.25 - Math.abs(Math.cos(p)) * 0.012 * wk + Math.sin(this.sway * 1.3) * 0.002 - re * 0.09 - runK * 0.05, 0.42], [0, -up - 0.001, 0.26], a), G0 = frame(inn(E, add(at, [0, 0, -me.kick * 0.05])), cam.yaw + lerp(0.05, 0, a) + runK * 0.75 + re * 0.35, cam.pitch + me.kick * 0.03 - runK * 0.35 + re * 0.25);
    if (me.bandageT) G0.o = inn(E, [-0.25, -0.5, 0.2]);
    const bolt = id === 'rifle' && me.cycleT > 0.35 && me.cycleT < 1.25 ? Math.sin((me.cycleT - 0.35) / 0.9 * Math.PI) : 0; this.gun(G0, id, bolt, me.low > 1.5, me.reloadT > 1);
    let hR = inn(G0, bolt ? [-0.078, 0.045 + bolt * 0.03, 0.015 - bolt * 0.09] : [0, -0.03, -0.01]), hL = inn(G0, [0.012, 0.0, id === 'rifle' ? 0.33 : 0.29]); if (re) hL = mix(inn(G0, [0.02, -0.13, 0.12]), inn(E, [0.12, -0.42, 0.2]), Math.sin(me.reloadT * 3) * 0.5 + 0.5); if (me.bandageT) { hL = inn(E, [0.02 + Math.sin(this.sway * 9) * 0.05, -0.2, 0.34]); hR = inn(E, [0.05, -0.23 + Math.cos(this.sway * 9) * 0.04, 0.36]); }
    for (const [s, h] of [[1, hL], [-1, hR]] as [number, V][]) { const sh = inn(E, [s * 0.2, -0.3, -0.12]), el = joint(sh, h, 0.3, 0.27, dir(E, [s * 0.9, -1, -0.2])); const u = nrm(sub(h, el)), wr = add(h, u, -0.06); this.seg(S.LIMB, el, wr, 0.056, 0.056, camo(s > 0 ? 2 : 1), E.l); this.seg(S.LIMB, sh, el, 0.066, 0.066, camo(s > 0 ? 5 : 6), E.l); this.seg(TUBE, add(wr, u, -0.012), add(h, u, -0.018), 0.031, 0.033, GLOVE, E.l); this.set(s > 0 ? S.HAND_L : S.HAND_R, { ...G0, o: h }, GLOVE); }
  }
}
