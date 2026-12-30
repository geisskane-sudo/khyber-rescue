// What the men are made of: heads, hats, trunks, kit, boots, hands and weapons, each baked once into a single mesh.
// Every shape comes twice: fine, for a man close by or seen through a strong glass, and plain, for all the others.
// First axis left, second up, third forward, in metres.
import { Kit, STUFF, TINT, shade, type Col, type V } from './shapes';
import type { MeshBuilder } from './gl';
import { clamp, lerp, smoothstep } from '../core/math';

export enum S { TUBE, BALL, BOX, TAPER, LIMB, SKIRT, TORSO, PLATES, VEST, RIG, HEAD, BEARD, HELMET, TUBES, TURBAN, PAKOL, HAIR, BOOT, HAND_R, HAND_L, RIFLE, CARBINE, AK, MAG_RIFLE, MAG_CARBINE, MAG_AK, COUNT }
const { cloth, camo, steel, skin, poly, glass } = STUFF;
const BLACK: Col = [0.075, 0.078, 0.082, poly], METAL: Col = [0.095, 0.098, 0.105, steel], HOLE: Col = [0.012, 0.012, 0.012, cloth], LENS: Col = [0.03, 0.035, 0.06, glass], TAN: Col = [0.33, 0.29, 0.21, poly], TAN_D: Col = [0.25, 0.22, 0.16, poly], WEB: Col = [0.33, 0.31, 0.215, cloth], WEB_D: Col = [0.25, 0.235, 0.16, cloth], WEB_L: Col = [0.39, 0.365, 0.26, cloth], CAMO: Col = [0.47, 0.44, 0.32, camo];
const G = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2)), rough = (p: V) => Math.sin(p[0] * 310 + p[1] * 170) * Math.sin(p[1] * 260 - p[2] * 190) * Math.sin(p[2] * 330 + p[0] * 120);

/** plain round pieces, 1 long from y 0, radius 1; and a limb in cloth, creased near the joints */
function lathed(fine: boolean, pr: [number, number][], seg = 12) { const k = new Kit(fine); k.lathe([0, 0, 0], [0, 1, 0], pr, TINT, seg); return k.mesh; }
function limb(fine: boolean) {
  const k = new Kit(fine), n = fine ? 16 : 8, m = fine ? 18 : 5, R: V[][] = [];
  for (let j = 0; j <= m; j++) { const t = j / m, y = -0.05 + t * 1.1, end = Math.sqrt(clamp(1 - Math.max(0, (0.09 - t) / 0.09, (t - 0.94) / 0.06) ** 2, 0.02, 1)), r = lerp(1, 0.66, smoothstep(0.15, 1, t)) * end, w = fine ? 0.05 * (1 - 0.75 * Math.sin(clamp(t, 0, 1) * Math.PI)) + 0.012 : 0; R.push(Array.from({ length: n }, (_, i): V => { const a = i / n * Math.PI * 2, q = r * (1 + w * Math.sin(t * 38 + Math.sin(a + 0.6) * 2.4) + w * 0.5 * Math.sin(a * 3 + t * 9)); return [Math.sin(a) * q, y, Math.cos(a) * q]; })); }
  k.loft(R, p => shade(0.82 + 0.18 * smoothstep(0, 0.22, p[1]) * smoothstep(1.02, 0.84, p[1])), -0.3); return k.mesh;
}
/** the loose tail of a long shirt, from its hem (y 0) up */
function skirt(fine: boolean) {
  const k = new Kit(fine), n = fine ? 28 : 10, m = fine ? 8 : 3;
  k.loft(Array.from({ length: m + 1 }, (_, j) => { const t = j / m, r = lerp(1, 0.72, smoothstep(0, 0.75, t)); return Array.from({ length: n }, (_, i): V => { const a = i / n * Math.PI * 2, q = r * (1 + (fine ? 0.055 : 0) * (1 - t) * Math.sin(a * 7 + t * 2) + 0.03 * Math.sin(a * 3 + 1)); return [Math.sin(a) * q, t, Math.cos(a) * q]; }); }), p => shade(0.8 + 0.2 * smoothstep(0, 0.12, p[1])), -0.2); return k.mesh;
}
/** the trunk from hips (y 0) to shoulders (0.48): height, half width, half depth, how far forward */
const TRUNK: [number, number, number, number][] = [[-0.1, 0.13, 0.09, 0], [-0.07, 0.152, 0.108, 0], [0.02, 0.156, 0.112, 0], [0.13, 0.145, 0.104, 0.004], [0.24, 0.158, 0.112, 0.008], [0.34, 0.176, 0.12, 0.008], [0.41, 0.186, 0.112, 0], [0.45, 0.172, 0.096, -0.006], [0.485, 0.132, 0.08, -0.012], [0.515, 0.088, 0.07, -0.014], [0.545, 0.064, 0.063, -0.012]];
const around = (w: number, d: number, a: number, pow = 0.82): [number, number] => { const s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** pow * w, Math.sign(c) * Math.abs(c) ** pow * d]; };
const trunkAt = (y: number) => { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++; const a = TRUNK[i], b = TRUNK[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
function torso(fine: boolean) {
  const k = new Kit(fine), n = fine ? 24 : 10, ys = fine ? Array.from({ length: 21 }, (_, i) => -0.1 + i * 0.03225) : TRUNK.map(t => t[0]);
  k.loft(ys.map(y => { const [w, d, z] = trunkAt(y); return Array.from({ length: n }, (_, i): V => { const a = i / n * Math.PI * 2, f = fine ? 1 + 0.02 * Math.sin(y * 95 + Math.sin(a * 2) * 2) * smoothstep(0.35, 0.1, y) : 1, [X, Z] = around(w * f, d * f, a); return [X, y, Z + z]; }); }), TINT, -0.2);
  if (fine) for (const x of [1, -1]) k.bend([[0, 0.552, -0.072], [x * 0.052, 0.549, -0.05], [x * 0.068, 0.54, -0.008], [x * 0.052, 0.522, 0.045], [x * 0.012, 0.486, 0.08]], [0.011, 0.012, 0.012, 0.012, 0.009], shade(0.9), 7);
  return k.mesh;
}
/** a soldier's plate carrier, belt, pouches, radio and pack */
function plates(fine: boolean) {
  const k = new Kit(fine), band = (y0: number, y1: number, g: number, c: Col) => k.loft([y0, y0 + 0.008, y1 - 0.008, y1].map((y, j) => { const [w, d, z] = trunkAt((y0 + y1) / 2), e = g - (j % 3 ? 0 : 0.006); return Array.from({ length: fine ? 24 : 10 }, (_, i): V => { const [X, Z] = around(w + e, d + e, i / (fine ? 24 : 10) * Math.PI * 2); return [X, y, Z + z]; }); }), c, 0.5);
  band(0.13, 0.28, 0.016, WEB_D); band(-0.01, 0.045, 0.014, [0.2, 0.19, 0.135, cloth]);
  const front: [number, number][] = [[-0.128, 0.12], [0.128, 0.12], [0.135, 0.16], [0.135, 0.33], [0.095, 0.425], [-0.095, 0.425], [-0.135, 0.33], [-0.135, 0.16]];
  // the plates themselves: a shape seen from the front, bent slightly round the chest
  for (const [z, th] of [[0.128, 1], [-0.12, -1]]) { const ring = (g: number, d: number) => front.map(([x, y]): V => [x * g, 0.27 + (y - 0.27) * g, z + d * th - Math.abs(x) * 0.16 * th]); k.loft([ring(0.96, -0.02), ring(1, -0.008), ring(1, 0.014), ring(0.93, 0.024)], WEB, 0.6); }
  for (const s of [1, -1]) k.strap(s * 0.105, [[0.4, 0.135], [0.46, 0.105], [0.492, 0.03], [0.482, -0.05], [0.42, -0.115]], 0.055, 0.009, WEB_D, -s * 0.008);
  // three magazine pouches, each with a flap, and the top of a magazine showing
  for (const x of [-0.083, 0, 0.083]) { k.box([x, 0.165, 0.166 - Math.abs(x) * 0.16], [0.074, 0.13, 0.036], WEB_L, 0.009); k.box([x, 0.222, 0.168 - Math.abs(x) * 0.16], [0.078, 0.036, 0.042], WEB, 0.008); if (fine) { k.box([x, 0.205, 0.191 - Math.abs(x) * 0.16], [0.02, 0.03, 0.004], WEB_D, 0.001); k.box([x, 0.246, 0.164 - Math.abs(x) * 0.16], [0.056, 0.02, 0.02], BLACK, 0.004); } }
  k.box([0, 0.345, 0.155], [0.13, 0.062, 0.022], WEB_L, 0.007); k.box([0.098, 0.335, 0.142], [0.05, 0.115, 0.036], BLACK, 0.006); k.rod([0.112, 0.39, 0.142], [0.118, 0.5, 0.136], 0.0045, BLACK, 6); k.box([-0.1, 0.325, 0.138], [0.05, 0.075, 0.03], WEB_L, 0.008);
  if (fine) {
    for (const y of [0.29, 0.31]) k.box([0, y, 0.153], [0.2, 0.009, 0.004], WEB_L, 0.001); k.box([0, 0.35, 0.168], [0.07, 0.026, 0.003], [0.2, 0.19, 0.13, cloth], 0.001); k.rod([0.085, 0.392, 0.142], [0.085, 0.405, 0.142], 0.008, BLACK, 8);
    k.bend([[0.1, 0.39, 0.142], [0.07, 0.43, 0.135], [0.09, 0.47, 0.095], [0.11, 0.51, 0.02]], 0.0035, BLACK, 5); k.bend([[-0.09, 0.42, -0.1], [-0.115, 0.5, -0.02], [-0.11, 0.47, 0.09], [-0.085, 0.38, 0.15], [-0.075, 0.3, 0.155]], 0.0065, [0.19, 0.18, 0.13, cloth], 6);
    k.rod([-0.066, 0.365, 0.17], [-0.03, 0.365, 0.17], 0.007, [0.12, 0.13, 0.1, cloth], 6);
  }
  // belt: medical pouch, grenades, dump pouch
  k.box([0.168, -0.02, 0.03], [0.05, 0.12, 0.09], WEB_L, 0.012); k.box([-0.168, -0.03, -0.02], [0.045, 0.13, 0.1], WEB, 0.012); k.box([0.09, -0.005, -0.13], [0.11, 0.09, 0.05], WEB, 0.012); k.box([0, 0.018, 0.132], [0.05, 0.036, 0.012], BLACK, 0.004);
  // the pack
  k.box([0, 0.315, -0.215], [0.285, 0.37, 0.145], WEB, 0.03); k.box([0, 0.49, -0.215], [0.295, 0.075, 0.165], WEB_L, 0.026); k.box([0, 0.24, -0.3], [0.215, 0.19, 0.055], WEB_L, 0.018); for (const s of [1, -1]) k.box([s * 0.158, 0.25, -0.21], [0.05, 0.2, 0.1], WEB_D, 0.018);
  if (fine) { for (const s of [1, -1]) { k.strap(s * 0.075, [[0.53, -0.2], [0.515, -0.302], [0.42, -0.306], [0.34, -0.33], [0.24, -0.334], [0.14, -0.31]], 0.022, 0.0025, WEB_D); k.box([s * 0.075, 0.385, -0.308], [0.03, 0.02, 0.01], BLACK, 0.003); } for (const y of [0.2, 0.235, 0.27]) k.box([0, y, -0.329], [0.19, 0.012, 0.003], WEB_D, 0.001); k.box([0, 0.415, -0.292], [0.19, 0.008, 0.006], WEB_D, 0.002); k.bend([[-0.13, 0.13, -0.24], [0, 0.118, -0.25], [0.13, 0.13, -0.24]], 0.04, [0.3, 0.28, 0.2, cloth], 10); }
  k.bend([[0.13, 0.42, -0.17], [0.14, 0.62, -0.18], [0.155, 0.85, -0.2]], [0.0045, 0.0035, 0.002], BLACK, 5);
  return k.mesh;
}
/** a waistcoat, open down the front */
function vest(fine: boolean) {
  const k = new Kit(fine), n = fine ? 26 : 10, ys = [0.03, 0.1, 0.2, 0.3, 0.38, 0.43, 0.462], P: V[] = [], T: number[] = [], gap = (y: number) => 0.2 + 0.5 * smoothstep(0.25, 0.46, y), g = 0.014;
  for (const e of [g, g - 0.01]) for (const y of ys) { const [w, d, z] = trunkAt(y); for (let i = 0; i <= n; i++) { const q = gap(y), a = q + i / n * (Math.PI * 2 - q * 2), [X, Z] = around(w + e, d + e, a); P.push([X, y, Z + z]); } }
  const m = n + 1, h = ys.length; for (const o of [0, 1]) for (let j = 0; j + 1 < h; j++) for (let i = 0; i < n; i++) { const a = o * m * h + j * m + i; if (o) T.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); else T.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  k.solid(P, T, TINT, 0.2);
  if (fine) for (const s of [1, -1]) { k.box([s * 0.1, 0.13, 0.117], [0.075, 0.075, 0.012], shade(0.85), 0.004); k.bend(ys.map((y): V => { const [w, d, z] = trunkAt(y), [X, Z] = around(w + g, d + g, gap(y)); return [s * X, y, Z + z]; }), 0.006, shade(0.75), 5, 1); }
  return k.mesh;
}
/** a chest rig for curved magazines */
function rig(fine: boolean) {
  const k = new Kit(fine), c: Col = [0.31, 0.3, 0.185, cloth], d: Col = [0.235, 0.225, 0.14, cloth], z = (x: number) => 0.142 - Math.abs(x) * 0.2;
  for (const x of [-0.096, -0.032, 0.032, 0.096]) { k.box([x, 0.2, z(x)], [0.058, 0.18, 0.042], c, 0.011); k.box([x, 0.277, z(x) + 0.004], [0.062, 0.05, 0.046], d, 0.009); if (fine) { k.box([x, 0.245, z(x) + 0.026], [0.014, 0.032, 0.004], [0.2, 0.15, 0.09, cloth], 0.001); k.ball([x, 0.235, z(x) + 0.028], [0.005, 0.005, 0.004], [0.4, 0.33, 0.16, steel], 6); } }
  for (const s of [1, -1]) { k.box([s * 0.148, 0.19, 0.075], [0.035, 0.12, 0.07], c, 0.01); k.strap(s * 0.09, [[0.3, 0.13], [0.4, 0.133], [0.462, 0.09], [0.487, 0.01], [0.465, -0.075], [0.38, -0.127], [0.24, -0.13]], 0.032, 0.004, d, -s * 0.13); k.bend([[s * 0.15, 0.19, 0.06], [s * 0.172, 0.19, 0], [s * 0.12, 0.19, -0.1], [0, 0.19, -0.125]], 0.009, d, 5); }
  return k.mesh;
}

/** the outside of a bare head at height y, angle a from straight ahead */
function face(y: number, a: number): V {
  const c = clamp(y / 0.116, -1, 1), up = y > 0, r = Math.sqrt(Math.max(0, 1 - Math.abs(c) ** (up ? 2.5 : 3.4))), s = Math.sin(a), f = Math.cos(a), jaw = smoothstep(-0.01, -0.105, y);
  let x = s * r * lerp(0.075, 0.057, jaw), z = f * r * (f > 0 ? lerp(0.089, 0.084, jaw) : lerp(0.098, 0.05, jaw)) + 0.012 * jaw; if (f > 0) x *= 1 + 0.1 * f * Math.abs(s);
  if (f > 0) { const q = Math.abs(x), k = smoothstep(0, 0.35, f), nose = smoothstep(0.034, -0.026, y) * smoothstep(-0.044, -0.031, y); z += k * (0.027 * nose * G(x, 0, 0.0085 + 0.006 * smoothstep(0, -0.03, y)) + 0.005 * G(x, 0, 0.012) * G(y, 0.03, 0.014) - 0.0125 * G(q, 0.031, 0.0155) * G(y, 0.02, 0.0125) + 0.005 * G(q, 0.028, 0.02) * G(y, 0.041, 0.008) + 0.005 * G(q, 0.043, 0.016) * G(y, -0.012, 0.016) + 0.0055 * G(x, 0, 0.021) * (G(y, -0.054, 0.0055) + G(y, -0.068, 0.006)) - 0.003 * G(x, 0, 0.026) * G(y, -0.061, 0.004) + 0.007 * G(x, 0, 0.018) * G(y, -0.097, 0.014) - 0.004 * G(q, 0.04, 0.012) * G(y, -0.045, 0.018)); }
  return [x, y, z];
}
/** `grow`: how far hair stands off the skin at a point; below 0 nothing is drawn there */
function skull(k: Kit, col: (p: V) => Col, grow?: (p: V) => number) {
  const n = k.fine ? 36 : 12, m = k.fine ? 34 : 9, R: V[][] = [];
  for (let j = 0; j <= m; j++) { const y = k.fine ? -0.1155 + 0.231 * (0.5 - 0.5 * Math.cos(Math.PI * (0.12 + 0.76 * j / m)) - 0.0351) / 0.9298 : -0.115 * Math.cos(j / m * Math.PI); R.push(Array.from({ length: n }, (_, i): V => { const s = i / n * 2 - 1, a = Math.PI * Math.sign(s) * Math.abs(s) ** (k.fine ? 1.45 : 1), p = face(y, a), g = grow ? grow(p) : 0, l = Math.hypot(...p) || 1; return [p[0] + p[0] / l * g, p[1] + p[1] / l * g, p[2] + p[2] / l * g]; })); }
  k.loft(R, col, -0.3);
}
function head(fine: boolean, beard: boolean) {
  const k = new Kit(fine), H = [0.13, 0.13, 0.14], on = (p: V) => { const q = Math.abs(p[0]), edge = -0.047 + 0.062 * smoothstep(0.036, 0.066, q) + 0.004 * rough(p), low = smoothstep(edge + 0.006, edge - 0.006, p[1]), mouth = smoothstep(0.026, 0.017, q) * smoothstep(-0.047, -0.053, p[1]) * smoothstep(-0.077, -0.071, p[1]), lip = smoothstep(-0.037, -0.042, p[1]) * smoothstep(0.036, 0.029, q) * smoothstep(-0.06, -0.05, p[1]); return smoothstep(-0.03, -0.005, p[2]) * (1 - mouth) * Math.max(low, lip); };
  skull(k, p => {
    const bd = beard ? on(p) : 0, t = 0.85 + 0.6 * rough(p);
    const q = Math.abs(p[0]), F = p[2] > 0.03 ? 1 : 0, dark = 1 - 0.3 * F * G(q, 0.031, 0.015) * G(p[1], 0.021, 0.011) - 0.25 * F * G(p[0], 0, 0.02) * G(p[1], -0.041, 0.006) - 0.3 * smoothstep(-0.095, -0.115, p[1]), lips = F * smoothstep(0.024, 0.016, q) * smoothstep(-0.05, -0.054, p[1]) * smoothstep(-0.073, -0.068, p[1]), warm = F * (G(q, 0.045, 0.014) * G(p[1], -0.015, 0.014) + G(p[0], 0, 0.012) * G(p[1], -0.025, 0.01)) * 0.08, st = beard ? 0 : 0.1 * smoothstep(-0.03, -0.055, p[1]) * smoothstep(-0.01, 0.03, p[2]) * (1 - lips);
    return [lerp(dark * (1 + warm * 0.5 - 0.14 * lips) * (1 - st), H[0] * t, bd), lerp(dark * (1 - warm * 0.5 - 0.24 * lips) * (1 - st * 0.9), H[1] * t, bd), lerp(dark * (1 - warm * 0.5 - 0.2 * lips) * (1 - st * 0.6), H[2] * t, bd), -1];
  }, beard ? p => on(p) * (0.007 + 0.018 * smoothstep(-0.05, -0.105, p[1]) + (fine ? 0.004 * rough(p) : 0)) : undefined);
  if (beard) k.ball([0, -0.115, 0.05], [0.042, 0.042, 0.034], p => { const t = 0.85 + 0.6 * rough(p); return [H[0] * t, H[1] * t, H[2] * t, -1]; }, 14);
  if (fine && !beard) k.bend([[0.021, -0.0605, 0.0775], [0.01, -0.0612, 0.0855], [0, -0.0605, 0.0875], [-0.01, -0.0612, 0.0855], [-0.021, -0.0605, 0.0775]], [0.0012, 0.0016, 0.0016, 0.0016, 0.0012], shade(0.32), 5);
  for (const s of [1, -1]) {
    k.ball([s * 0.077, 0, -0.008], [0.009, 0.029, 0.017], shade(0.92), 10); if (!fine) { k.ball([s * 0.031, 0.02, 0.075], [0.012, 0.006, 0.008], [0.09, 0.07, 0.06, skin], 8); continue; }
    k.ball([s * 0.08, 0.002, -0.003], [0.006, 0.018, 0.009], shade(0.62), 8);
    const e: V = [s * 0.031, 0.019, 0.0645]; k.ball(e, [0.0135, 0.0085, 0.0125], [0.55, 0.52, 0.47, skin], 12); k.ball([e[0], e[1], e[2] + 0.0092], [0.0056, 0.0056, 0.0042], [0.1, 0.062, 0.035, glass], 10); k.ball([e[0], e[1], e[2] + 0.0118], [0.0026, 0.0026, 0.0022], [0.01, 0.01, 0.01, glass], 6);
    k.bend([[s * 0.0155, 0.0205, 0.0755], [s * 0.031, 0.0262, 0.0775], [s * 0.047, 0.0205, 0.0685]], [0.0028, 0.0048, 0.003], shade(0.84), 6); k.bend([[s * 0.017, 0.0125, 0.0735], [s * 0.031, 0.0098, 0.0755], [s * 0.045, 0.0145, 0.068]], [0.002, 0.0034, 0.0022], shade(0.86), 6);
    k.bend([[s * 0.012, 0.037, 0.0865], [s * 0.028, 0.0425, 0.0855], [s * 0.05, 0.037, 0.0725]], [0.0032, 0.0038, 0.002], [0.09, 0.065, 0.045, skin], 6); k.ball([s * 0.0085, -0.034, 0.1], [0.0035, 0.002, 0.004], [0.12, 0.06, 0.045, skin], 6);
  }
  return k.mesh;
}
function hair(fine: boolean) { const k = new Kit(fine), on = (p: V) => p[1] > 0.066 || (p[2] < 0.028 && p[1] > (p[2] > -0.02 ? 0.015 : -0.05)); skull(k, p => { const t = 0.8 + 0.45 * rough(p); return [0.17 * t, 0.115 * t, 0.07 * t, skin]; }, p => on(p) ? 0.011 + (fine ? 0.004 * rough(p) : 0) : -0.012); return k.mesh; }
/** a high-cut helmet in its cover, with rails, night-sight mount, ear defenders, microphone and chin strap */
function helmet(fine: boolean) {
  const k = new Kit(fine), n = fine ? 32 : 12, m = fine ? 10 : 4, o: V = [0, 0.03, -0.006], R: V[][] = [], low = (a: number) => { const f = Math.cos(a); return f > 0 ? lerp(-0.004, 0.019, f) : lerp(-0.004, -0.055, smoothstep(0.1, 0.85, -f)); };
  const pt = (t: number, a: number, g: number): V => { const y1 = clamp((low(a) + g * 0.3) / 0.112, -0.9, 0.9), th = lerp(0.02, Math.acos(y1), t), s = Math.sin(th); return [o[0] + Math.sin(a) * s * (0.107 + g), o[1] + Math.cos(th) * (0.112 + g), o[2] + Math.cos(a) * s * (0.128 + g)]; };
  for (let j = 0; j <= m; j++) R.push(Array.from({ length: n }, (_, i) => pt(j / m, i / n * Math.PI * 2, 0))); R.push(Array.from({ length: n }, (_, i) => pt(1, i / n * Math.PI * 2, -0.012))); R.push(Array.from({ length: n }, (_, i) => pt(0.7, i / n * Math.PI * 2, -0.016)));
  k.loft(R, [0.42, 0.395, 0.29, camo], 0.3, false);
  k.box([0, 0.085, 0.108], [0.04, 0.046, 0.02], BLACK, 0.004, 0.42); for (const s of [1, -1]) { k.ball([s * 0.093, -0.012, 0], [0.026, 0.041, 0.033], [0.17, 0.165, 0.12, poly], 14); if (fine) { k.ball([s * 0.108, -0.012, 0], [0.013, 0.029, 0.022], BLACK, 12); k.bend([[s * 0.104, 0.064, 0.055], [s * 0.112, 0.06, 0], [s * 0.103, 0.045, -0.062]], 0.0075, BLACK, 6); k.bend([[s * 0.102, 0.02, 0.0], [s * 0.108, 0.05, -0.003]], 0.005, BLACK, 6); k.bend([[s * 0.09, 0.03, 0.05], [s * 0.078, -0.045, 0.052], [s * 0.045, -0.1, 0.072], [0, -0.119, 0.088]], 0.0045, WEB_D, 6); } }
  if (fine) { k.bend([[0.1, -0.03, 0.02], [0.09, -0.055, 0.07], [0.045, -0.062, 0.108], [0.02, -0.062, 0.113]], [0.003, 0.0025, 0.0025, 0.007], BLACK, 6); k.box([0, 0.139, -0.03], [0.055, 0.005, 0.07], WEB_L, 0.002, -0.12); k.box([0, 0.075, -0.13], [0.05, 0.05, 0.022], BLACK, 0.007, -0.3); }
  return k.mesh;
}
/** a night sight of two tubes, eyepieces to the rear, looking forward from its middle */
function nightTubes(fine: boolean) { const k = new Kit(fine); for (const s of [1, -1]) { k.lathe([s * 0.032, 0, -0.028], [s * 0.032, 0, 1], [[0, 0.013], [0.004, 0.0185], [0.018, 0.0185], [0.022, 0.0155], [0.05, 0.016], [0.056, 0.0205], [0.076, 0.0205], [0.08, 0.018]], BLACK, 14); k.lathe([s * 0.032, 0, 0.0505], [s * 0.032, 0, 1], [[0, 0.014], [0.002, 0.014]], LENS, 12); } k.box([0, 0.018, 0.004], [0.07, 0.014, 0.03], BLACK, 0.004); k.box([0, 0.036, -0.004], [0.022, 0.04, 0.016], BLACK, 0.003); return k.mesh; }
function turban(fine: boolean) {
  const k = new Kit(fine); k.ball([0, 0.085, -0.012], [0.098, 0.068, 0.108], shade(0.85), 16); if (!fine) { k.ball([0.006, 0.078, -0.01], [0.127, 0.045, 0.138], TINT, 18); k.ball([-0.01, 0.112, -0.016], [0.108, 0.04, 0.118], shade(0.93), 16); }
  // the cloth goes round and round, each turn leaning its own way
  else for (const [y, r, w, tx, tz, c] of [[0.058, 0.101, 0.024, 0.1, 0.16, 0.9], [0.07, 0.104, 0.024, -0.2, 0.1, 1], [0.088, 0.1, 0.025, 0.24, 0.06, 0.94], [0.104, 0.09, 0.025, -0.16, 0.14, 1.02], [0.12, 0.074, 0.024, 0.18, 0.05, 0.95]]) k.bend(Array.from({ length: 21 }, (_, i): V => { const a = i / 20 * Math.PI * 2 + tx * 9, x = Math.sin(a), z = Math.cos(a); return [x * r * 0.96, y + x * tx * 0.09 + z * tz * 0.09, z * r * 1.07 - 0.012]; }), w, p => shade(c * (0.94 + 0.06 * Math.sin(p[1] * 700 + p[0] * 60))), 9, 1, false);
  k.strap(0.075, [[0.075, -0.108], [0, -0.128], [-0.12, -0.125], [-0.24, -0.132]], 0.06, 0.005, shade(0.9), 0.02); return k.mesh;
}
function pakol(fine: boolean) { const k = new Kit(fine); k.lathe([0, 0.04, -0.008], [0, 1, -0.03], [[0, 0.092], [0.004, 0.106], [0.014, 0.112], [0.026, 0.109], [0.031, 0.1], [0.034, 0.108], [0.045, 0.114], [0.058, 0.111], [0.066, 0.095], [0.072, 0.06], [0.074, 0.01]], p => shade(0.9 + 0.1 * smoothstep(0.03, 0.06, p[1])), 26); return k.mesh; }

/** a boot from the ankle: toes forward, the sole 6 cm below */
function boot(fine: boolean) {
  const k = new Kit(fine), n = fine ? 14 : 8, Z: [number, number, number][] = [[-0.078, 0.02, -0.01], [-0.07, 0.034, 0.02], [-0.045, 0.039, 0.045], [0, 0.04, 0.05], [0.035, 0.041, 0.034], [0.07, 0.045, 0.012], [0.11, 0.047, -0.004], [0.145, 0.042, -0.012], [0.166, 0.03, -0.02], [0.174, 0.014, -0.028]];
  k.loft(Z.map(([z, w, top]) => Array.from({ length: n }, (_, i): V => { const [X, Y] = around(w, 1, i / n * Math.PI * 2, 0.7), lo = -0.046, mid = (top + lo) / 2; return [X, mid + Y * (top - lo) / 2, z]; })), TINT, 0.1);
  k.loft(Z.map(([z, w]) => { const W = w + 0.004, up = -0.058 + 0.012 * smoothstep(0.12, 0.175, z); return [[-W, up, z], [W, up, z], [W, -0.036, z], [-W, -0.036, z]] as V[]; }), [0.11, 0.095, 0.08, cloth], 0.7);
  if (fine) for (const [z, y] of [[0.028, 0.041], [0.044, 0.031], [0.06, 0.021], [0.076, 0.012]]) k.bend([[-0.026, y - 0.007, z], [0, y + 0.004, z], [0.026, y - 0.007, z]], 0.0028, [0.13, 0.11, 0.085, cloth], 5, 2); return k.mesh;
}
/** the right hand round a pistol grip, one finger by the trigger; the left hand under a fore-end */
function hand(fine: boolean, left: boolean) {
  const k = new Kit(fine), dark = (p: V) => shade(0.72 + 0.28 * smoothstep(0.018, 0.034, left ? Math.hypot(p[0] + 0.012, p[1] - 0.012) : Math.hypot(p[0], p[2])));
  if (!fine) { // far off: a palm, the fingers together, a thumb
    if (left) { k.ball([-0.004, -0.02, 0], [0.042, 0.022, 0.05], TINT, 14); k.box([-0.043, 0.004, 0.006], [0.02, 0.055, 0.082], TINT); k.box([0.033, 0, -0.012], [0.02, 0.05, 0.035], TINT); }
    else { k.ball([-0.014, -0.008, -0.022], [0.026, 0.044, 0.04], TINT, 14); k.box([-0.006, -0.012, 0.028], [0.058, 0.062, 0.024], TINT); k.box([-0.028, 0.028, 0.025], [0.02, 0.02, 0.09], TINT); } return k.mesh;
  }
  if (left) {
    k.ball([0.002, -0.026, -0.008], [0.036, 0.018, 0.05], dark, 14); k.bend([[0.012, -0.036, -0.075], [0.006, -0.03, -0.045], [0, -0.026, -0.01]], [0.028, 0.029, 0.026], dark, 12);
    for (let i = 0; i < 4; i++) { const z = 0.036 - i * 0.0215; k.bend([[-0.004, -0.029, z], [-0.03, -0.028, z + 0.002], [-0.0475, -0.009, z + 0.003], [-0.046, 0.017, z + 0.003], [-0.039, 0.032, z + 0.002]], [0.0115, 0.0112, 0.0105, 0.0098, 0.0085], dark, 8); if (fine) k.ball([-0.037, -0.0265, z + 0.002], [0.0105, 0.0105, 0.0095], dark, 8); }
    k.bend([[0.02, -0.03, -0.045], [0.034, -0.012, -0.022], [0.034, 0.012, 0.002], [0.026, 0.026, 0.014]], [0.015, 0.0135, 0.0115, 0.0095], dark, 8);
  } else {
    k.ball([-0.017, -0.004, -0.028], [0.021, 0.041, 0.031], dark, 14); k.bend([[-0.008, -0.012, -0.085], [-0.014, -0.006, -0.058], [-0.016, -0.004, -0.03]], [0.027, 0.029, 0.026], dark, 12);
    for (let i = 0; i < 3; i++) { const y = 0.006 - i * 0.0205, b = -i * 0.007; k.bend([[-0.029, y, -0.022 + b], [-0.032, y, 0.012 + b], [-0.016, y - 0.001, 0.036 + b], [0.014, y - 0.002, 0.033 + b], [0.027, y - 0.002, 0.014 + b]], [0.0115, 0.0112, 0.0105, 0.0098, 0.0085], dark, 8); if (fine) k.ball([-0.034, y, 0.008 + b], [0.0095, 0.0105, 0.0105], dark, 8); }
    k.bend([[-0.028, 0.027, -0.015], [-0.032, 0.03, 0.02], [-0.026, 0.028, 0.05], [-0.014, 0.024, 0.07]], [0.0115, 0.0108, 0.0098, 0.0082], dark, 8); k.bend([[-0.012, 0.03, -0.045], [0.014, 0.036, -0.034], [0.028, 0.03, -0.006], [0.026, 0.024, 0.018]], [0.015, 0.0135, 0.0115, 0.0092], dark, 8);
  }
  return k.mesh;
}

const Z = (z: number, y: number, x = 0): V => [x, y, z];
/** a sighting rail: a bar with cross slots */
const rail = (k: Kit, z0: number, z1: number, y: number, w = 0.021, c: Col = METAL) => { k.box([0, y - 0.0025, (z0 + z1) / 2], [w * 0.8, 0.005, z1 - z0], c, 0.001); if (k.fine) for (let z = z0 + 0.003; z < z1 - 0.004; z += 0.0105) k.box([0, y + 0.0015, z + 0.0025], [w, 0.0042, 0.0055], c, 0.0012); else k.box([0, y + 0.001, (z0 + z1) / 2], [w, 0.004, z1 - z0], c); };
const muffler = (k: Kit, y: number, z0: number, z1: number, r: number, c: Col) => { const L = z1 - z0; k.lathe(Z(z0, y), Z(z1, y), [[0, r * 0.6], [0.006, r * 0.92], [0.03, r * 0.92], [0.034, r], [L * 0.5, r], [L - 0.006, r], [L, r * 0.86]], c, 18); if (k.fine) { for (let i = 0; i < 3; i++) k.lathe(Z(z0 + 0.04 + i * 0.012, y), Z(z1, y), [[0, r * 1.005], [0.001, r * 1.035], [0.005, r * 1.035], [0.006, r * 1.005]], c, 18); k.rod(Z(z1 - 0.001, y), Z(z1 + 0.0006, y), 0.0055, HOLE, 10); } };
const screw = (k: Kit, x: number, y: number, z: number) => { if (k.fine) k.rod([x, y, z], [x + Math.sign(x) * 0.0022, y, z], 0.0038, METAL, 6); };
function rifle(fine: boolean) {
  const k = new Kit(fine), st: Col = TAN;
  // stock: a fore-end with slots, the body round the action, a hollowed butt with a raised cheek-piece
  k.plank([[-0.06, 0.072], [0.425, 0.072], [0.438, 0.064], [0.438, 0.034], [0.42, 0.022], [0.21, 0.016], [0.185, -0.002], [0.08, -0.004], [0.05, 0.004], [-0.035, 0.01], [-0.06, 0.03]], 0.05, st, 0.009);
  k.plank([[-0.05, 0.073], [-0.375, 0.07], [-0.382, -0.058], [-0.345, -0.064], [-0.335, -0.02], [-0.3, 0.004], [-0.15, 0.018], [-0.05, 0.016]], 0.036, st, 0.008); k.box([0, 0.0935, -0.245], [0.043, 0.032, 0.17], TAN_D, 0.012); k.plank([[-0.376, 0.076], [-0.396, 0.072], [-0.402, 0.01], [-0.4, -0.062], [-0.378, -0.066]], 0.039, BLACK, 0.006);
  k.lathe(Z(-0.105, 0.071), Z(1, 0.071), [[0, 0.012], [0.004, 0.0175], [0.27, 0.0175], [0.275, 0.0165]], METAL, 16); k.box([-0.0165, 0.074, 0.075], [0.006, 0.016, 0.07], HOLE, 0.001);
  if (fine) { for (const s of [1, -1]) { for (const z of [0.225, 0.29, 0.355]) k.box([s * 0.0248, 0.045, z], [0.002, 0.011, 0.045], HOLE, 0.0008); k.rod([s * 0.017, 0.085, -0.2], [s * 0.026, 0.085, -0.2], 0.009, BLACK, 12); screw(k, s * 0.0248, 0.02, -0.03); screw(k, s * 0.0248, 0.05, 0.17); screw(k, s * 0.0178, 0.0, -0.34); } k.box([0, 0.026, -0.348], [0.0372, 0.05, 0.008], TAN_D, 0.002); k.bend([Z(-0.32, -0.018), Z(-0.31, -0.03), Z(-0.295, -0.015)], 0.0028, METAL, 6); }
  // grip, trigger and guard
  k.plank([[0.02, 0.012], [0.016, -0.018], [0.013, -0.032], [0.006, -0.046], [0.003, -0.066], [-0.006, -0.1], [-0.046, -0.094], [-0.036, -0.045], [-0.031, -0.012], [-0.044, 0.012]], 0.031, BLACK, 0.01); k.bend([Z(0.018, -0.002), Z(0.024, -0.03), Z(0.045, -0.038), Z(0.07, -0.034), Z(0.084, -0.002)], 0.0032, METAL, 6); k.bend([Z(0.036, 0), Z(0.043, -0.012), Z(0.039, -0.026)], 0.0028, METAL, 6);
  // barrel and silencer
  k.lathe(Z(0.17, 0.062), Z(1, 0.062), [[0, 0.0155], [0.05, 0.015], [0.12, 0.0128], [0.74, 0.0115]], METAL, 14); muffler(k, 0.062, 0.9, 1.15, 0.0235, [0.15, 0.142, 0.12, steel]);
  // telescopic sight on its rail and rings, with its drums
  rail(k, -0.07, 0.195, 0.095); const y = 0.135; k.lathe(Z(-0.14, y), Z(1, y), [[0, 0.018], [0.003, 0.0222], [0.03, 0.0228], [0.036, 0.021], [0.05, 0.022], [0.075, 0.022], [0.092, 0.0162], [0.3, 0.0162], [0.36, 0.0275], [0.372, 0.0298], [0.4, 0.0298], [0.404, 0.0285], [0.408, 0.0298], [0.47, 0.0298], [0.472, 0.0275]], BLACK, 22);
  k.lathe(Z(-0.1408, y), Z(1, y), [[0, 0.0165], [0.001, 0.0165]], LENS, 18); k.lathe(Z(0.3322, y), Z(1, y), [[0, 0.0262], [0.001, 0.0262]], LENS, 18);
  for (const z of [-0.012, 0.17]) { k.lathe(Z(z - 0.011, y), Z(1, y), [[0, 0.018], [0.001, 0.0205], [0.021, 0.0205], [0.022, 0.018]], METAL, 16); k.box([0, 0.108, z], [0.03, 0.024, 0.022], METAL, 0.003); if (fine) for (const s of [1, -1]) { k.box([s * 0.021, y, z], [0.007, 0.011, 0.02], METAL, 0.0015); k.rod([s * 0.021, y + 0.005, z], [s * 0.021, y + 0.0085, z], 0.0028, METAL, 6); } }
  k.ball([0, y, 0.082], [0.0205, 0.0205, 0.026], BLACK, 14); k.lathe([0, y + 0.014, 0.082], [0, 1, 0.082], [[0, 0.0135], [0.006, 0.0135]], BLACK, 16); k.lathe([0, y + 0.02, 0.082], [0, 1, 0.082], [[0, 0.0145], [0.001, 0.0158], [0.018, 0.0158], [0.021, 0.0135]], BLACK, 32, 0.07);
  for (const s of [1, -1]) k.lathe([s * 0.014, y, 0.082], [s, y, 0.082], [[0, 0.0125], [0.005, 0.0125], [0.0055, 0.0145], [0.019, 0.0145], [0.021, 0.012]], BLACK, 28, 0.07); if (fine) { k.lathe([0, y + 0.0195, 0.082], [0, 1, 0.082], [[0, 0.0148], [0.0008, 0.0148]], [0.5, 0.5, 0.47, poly], 20); k.box([-0.013, y + 0.017, -0.075], [0.006, 0.014, 0.008], BLACK, 0.002); }
  k.box([0, 0.02, 0.425], [0.034, 0.02, 0.03], METAL, 0.004); return k.mesh;
}
function carbine(fine: boolean) {
  const k = new Kit(fine), y = 0.045;
  k.plank([[-0.03, 0.068], [0.185, 0.068], [0.19, 0.06], [0.19, 0.026], [-0.03, 0.026], [-0.036, 0.04]], 0.034, BLACK, 0.006); k.plank([[-0.034, 0.03], [0.186, 0.028], [0.184, 0.012], [0.136, 0.002], [0.133, -0.022], [0.068, -0.022], [0.064, 0.002], [0.0, 0.002], [-0.034, 0.016]], 0.03, BLACK, 0.004);
  rail(k, -0.03, 0.19, 0.0725); rail(k, 0.195, 0.405, 0.0725, 0.021, TAN_D);
  // an eight-sided fore-end, slotted
  k.lathe(Z(0.19, y), Z(1, y), [[0, 0.0215], [0.004, 0.0245], [0.213, 0.0245], [0.217, 0.0215]], TAN, fine ? 8 : 18); if (fine) for (const z of [0.225, 0.265, 0.305, 0.345, 0.385]) { for (const s of [1, -1]) { k.box([s * 0.0222, y, z], [0.0025, 0.0095, 0.026], HOLE, 0.0008); k.box([s * 0.0157, y - 0.0157, z], [0.008, 0.008, 0.022], TAN_D, 0.003); } }
  k.lathe(Z(0.4, y), Z(1, y), [[0, 0.0095], [0.09, 0.0085]], METAL, 12); muffler(k, y, 0.475, 0.66, 0.019, [0.15, 0.14, 0.115, steel]);
  // stock on its tube
  k.lathe(Z(-0.215, y), Z(1, y), [[0, 0.0135], [0.18, 0.0145], [0.186, 0.018], [0.19, 0.018]], BLACK, 14); k.plank([[-0.105, 0.066], [-0.262, 0.066], [-0.268, -0.062], [-0.25, -0.068], [-0.225, -0.035], [-0.12, 0.018], [-0.105, 0.024]], 0.036, TAN, 0.007); k.plank([[-0.262, 0.068], [-0.274, 0.064], [-0.279, -0.064], [-0.266, -0.068]], 0.038, BLACK, 0.003);
  k.plank([[0.02, 0.006], [0.014, -0.022], [0.008, -0.034], [0.006, -0.05], [-0.01, -0.1], [-0.046, -0.092], [-0.034, -0.04], [-0.03, -0.012], [-0.04, 0.006]], 0.029, TAN_D, 0.009); k.bend([Z(0.016, -0.0), Z(0.02, -0.026), Z(0.04, -0.03), Z(0.064, -0.018)], 0.003, BLACK, 6); k.bend([Z(0.033, 0.004), Z(0.038, -0.008), Z(0.034, -0.02)], 0.0026, METAL, 6);
  if (fine) {
    k.box([-0.0165, 0.05, 0.105], [0.003, 0.018, 0.06], METAL, 0.001); k.box([-0.0195, 0.037, 0.105], [0.004, 0.006, 0.062], BLACK, 0.001); k.bend([[-0.015, 0.053, 0.05], [-0.024, 0.055, 0.04]], 0.0055, BLACK, 8); k.box([0, 0.067, -0.034], [0.036, 0.007, 0.014], METAL, 0.002); for (const s of [1, -1]) { k.rod([s * 0.014, 0.012, 0.012], [s * 0.019, 0.012, 0.012], 0.0045, METAL, 10); k.box([s * 0.0185, 0.015, 0.02], [0.003, 0.005, 0.016], METAL, 0.001); k.rod([s * 0.014, 0.019, 0.17], [s * 0.0165, 0.019, 0.17], 0.004, METAL, 8); k.rod([s * 0.014, 0.022, -0.022], [s * 0.0165, 0.022, -0.022], 0.004, METAL, 8); } k.box([0.0162, 0.014, 0.085], [0.003, 0.016, 0.02], METAL, 0.001);
    k.bend([[0.02, 0.078, 0.3], [0.03, 0.07, 0.27], [0.027, 0.06, 0.235], [0.018, 0.075, 0.215]], 0.0022, BLACK, 5);
  }
  // sight, laser, fore-grip, lamp
  const o = 0.112; k.lathe(Z(0.02, o), Z(1, o), [[0, 0.018], [0.003, 0.0215], [0.03, 0.0215], [0.036, 0.0175], [0.1, 0.0175], [0.112, 0.0225], [0.145, 0.0225], [0.148, 0.02]], BLACK, 20); k.lathe(Z(0.0192, o), Z(1, o), [[0, 0.0165], [0.001, 0.0165]], LENS, 16); k.lathe(Z(0.1675, o), Z(1, o), [[0, 0.0185], [0.001, 0.0185]], LENS, 16);
  k.box([0, 0.0865, 0.094], [0.026, 0.024, 0.06], BLACK, 0.004); k.lathe([0, o + 0.014, 0.082], [0, 1, 0.082], [[0, 0.0095], [0.008, 0.0095], [0.009, 0.0085], [0.013, 0.0085]], BLACK, 14); k.lathe([-0.014, o, 0.082], [-1, o, 0.082], [[0, 0.0095], [0.008, 0.0095], [0.009, 0.0085], [0.013, 0.0085]], BLACK, 14);
  k.box([0.004, 0.0895, 0.335], [0.05, 0.026, 0.072], [0.36, 0.32, 0.23, poly], 0.005); if (fine) for (const x of [-0.008, 0.016]) k.rod([x, 0.09, 0.37], [x, 0.09, 0.3745], 0.0075, LENS, 10);
  k.lathe([0, 0.024, 0.345], [0, -1, 0.31], [[0, 0.0145], [0.012, 0.0125], [0.055, 0.0135], [0.075, 0.0145], [0.08, 0.011]], BLACK, 14); k.lathe([-0.034, 0.047, 0.33], [-0.034, 0.047, 1], [[0, 0.0095], [0.055, 0.0095], [0.062, 0.0125], [0.078, 0.0125]], BLACK, 12); if (fine) k.rod([-0.034, 0.047, 0.407], [-0.034, 0.047, 0.4086], 0.0105, LENS, 12); return k.mesh;
}
function ak(fine: boolean) {
  const k = new Kit(fine), grain = (a: Col) => (p: V): Col => { const t = 0.86 + 0.2 * Math.sin(p[1] * 420 + Math.sin(p[2] * 24) * 2.5 + p[0] * 160); return [a[0] * t, a[1] * t, a[2] * t, a[3]]; }, wood = grain([0.35, 0.175, 0.075, poly]);
  k.plank([[-0.055, 0.05], [-0.05, 0.06], [0.215, 0.056], [0.22, 0.045], [0.22, 0.012], [0.19, 0.006], [-0.03, 0.004], [-0.055, 0.016]], 0.034, METAL, 0.003); k.plank([[-0.048, 0.056], [-0.04, 0.071], [-0.02, 0.0765], [0.15, 0.0765], [0.158, 0.056]], 0.031, METAL, 0.009);
  k.plank([[0.205, 0.05], [0.215, 0.054], [0.395, 0.05], [0.398, 0.024], [0.38, 0.016], [0.3, 0.008], [0.225, 0.012], [0.205, 0.02]], 0.044, wood, 0.01); k.plank([[0.225, 0.056], [0.23, 0.078], [0.375, 0.078], [0.38, 0.056]], 0.031, wood, 0.01);
  k.lathe(Z(0.2, 0.042), Z(1, 0.042), [[0, 0.0095], [0.4, 0.0078]], METAL, 12); k.lathe(Z(0.37, 0.067), Z(1, 0.067), [[0, 0.0085], [0.075, 0.0085], [0.08, 0.006]], METAL, 10); k.plank([[0.425, 0.032], [0.425, 0.05], [0.45, 0.076], [0.462, 0.07], [0.46, 0.032]], 0.019, METAL, 0.002);
  k.box([0, 0.046, 0.568], [0.019, 0.026, 0.02], METAL, 0.003); k.plank([[0.558, 0.055], [0.563, 0.092], [0.574, 0.092], [0.58, 0.055]], 0.011, METAL, 0.002); k.lathe(Z(0.592, 0.042), Z(1, 0.042), [[0, 0.0098], [0.03, 0.0098], [0.034, 0.0085]], METAL, 12); k.box([0, 0.08, 0.2], [0.02, 0.018, 0.045], METAL, 0.003);
  if (fine) { for (let i = 0; i < 5; i++) k.box([0, 0.0755, -0.01 + i * 0.03], [0.026, 0.0045, 0.007], METAL, 0.002); k.box([-0.0162, 0.052, 0.08], [0.003, 0.018, 0.075], HOLE, 0.001); k.bend([[-0.016, 0.054, 0.1], [-0.034, 0.056, 0.104], [-0.042, 0.06, 0.106]], 0.0042, METAL, 7); k.plank([[0.02, 0.034], [0.02, 0.042], [0.115, 0.036], [0.115, 0.028]], 0.003, METAL, 0.0008, -0.0185); k.rod(Z(0.38, 0.026), Z(0.57, 0.028), 0.0022, METAL, 6); for (const s of [1, -1]) for (const z of [-0.03, 0.02, 0.18]) screw(k, s * 0.0172, 0.018, z); k.rod(Z(0.6255, 0.042), Z(0.6266, 0.042), 0.0042, HOLE, 8); k.box([0, 0.092, 0.17], [0.012, 0.003, 0.055], METAL, 0.001, -0.06); }
  k.plank([[-0.045, 0.052], [-0.09, 0.046], [-0.31, 0.022], [-0.316, -0.098], [-0.3, -0.1], [-0.2, -0.045], [-0.1, 0.002], [-0.045, 0.008]], 0.034, wood, 0.012); k.plank([[-0.31, 0.024], [-0.318, 0.018], [-0.324, -0.096], [-0.314, -0.102]], 0.034, METAL, 0.002);
  k.plank([[0.014, 0.008], [0.006, -0.03], [-0.006, -0.088], [-0.04, -0.082], [-0.032, -0.03], [-0.034, 0.008]], 0.026, wood, 0.008); k.bend([Z(0.012, 0.004), Z(0.016, -0.026), Z(0.04, -0.03), Z(0.068, -0.022), Z(0.078, 0.004)], 0.003, METAL, 6); k.bend([Z(0.034, 0.004), Z(0.039, -0.008), Z(0.035, -0.021)], 0.0026, METAL, 6);
  if (fine) k.bend([[0.02, 0.014, 0.385], [0.03, -0.05, 0.28], [0.035, -0.115, 0.05], [0.03, -0.1, -0.13], [0.02, -0.03, -0.23]], 0.0055, [0.3, 0.25, 0.17, cloth], 6); return k.mesh;
}
/** magazines: straight or curved, with ribs */
function magazine(fine: boolean, id: 0 | 1 | 2) {
  const k = new Kit(fine); if (id === 0) { k.box([0, -0.045, 0.133], [0.027, 0.11, 0.082], BLACK, 0.004); k.box([0, -0.102, 0.133], [0.031, 0.009, 0.088], BLACK, 0.003); if (fine) for (const s of [1, -1]) for (const z of [0.115, 0.15]) k.box([s * 0.0135, -0.055, z], [0.002, 0.07, 0.006], BLACK, 0.0008); return k.mesh; }
  const A = id === 1, n = fine ? 7 : 3, L = A ? 0.165 : 0.185, z0 = A ? 0.1 : 0.115, bend = A ? 0.026 : 0.062, d = A ? 0.03 : 0.029, col: Col = A ? TAN : METAL, mid = (t: number): [number, number] => [z0 + bend * t * t, 0.005 - L * t], sidePt = (t: number, s: number): [number, number] => { const a = Math.atan2(2 * bend * t, L), [z, y] = mid(t); return [z + Math.cos(a) * s * d, y + Math.sin(a) * s * d]; };
  k.plank([...Array.from({ length: n + 1 }, (_, i) => sidePt(i / n, 1)), ...Array.from({ length: n + 1 }, (_, i) => sidePt(1 - i / n, -1))], A ? 0.023 : 0.025, col, 0.004); k.plank([sidePt(0.96, 1.08), sidePt(1.02, 1.08), sidePt(1.02, -1.08), sidePt(0.96, -1.08)], 0.027, A ? TAN_D : col, 0.002);
  if (fine) for (const s of [1, -1]) for (const q of A ? [-0.35, 0.35] : [-0.55, 0, 0.55]) k.bend([0.3, 0.5, 0.7, 0.92].map((t): V => { const [z, y] = sidePt(t, q); return [s * (A ? 0.0112 : 0.0122), y, z]; }), 0.0022, col, 5, 2); return k.mesh;
}

export function gearMeshes(fine: boolean): MeshBuilder[] {
  const ball = new Kit(fine), box = new Kit(fine); ball.ball([0, 0, 0], [1, 1, 1], TINT, 16); box.box([0, 0, 0], [1, 1, 1], TINT, 0.07); const f = fine;
  return [lathed(f, [[-0.02, 0.3], [-0.015, 0.7], [0.02, 0.97], [0.98, 0.97], [1.015, 0.7], [1.02, 0.3]]), ball.mesh, box.mesh, lathed(f, [[-0.06, 0.1], [-0.04, 0.6], [0.02, 0.94], [0.3, 1], [0.7, 0.82], [0.98, 0.64], [1.04, 0.4], [1.06, 0.1]]), limb(f), skirt(f), torso(f), plates(f), vest(f), rig(f), head(f, false), head(f, true), helmet(f), nightTubes(f), turban(f), pakol(f), hair(f), boot(f), hand(f, false), hand(f, true), rifle(f), carbine(f), ak(f), magazine(f, 0), magazine(f, 1), magazine(f, 2)];
}
