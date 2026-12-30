// Draws the country, the men and the gear. The ground, trees, crops, shadow map and sky come from Khyber 1879's renderer;
// the men, the view model, lamps, grass and the night-vision picture are this game's own. Reads the world, never changes it.
import { createProgram, uniforms, MeshBuilder, uploadMesh, InstanceData, drawInstanced, type GPUMesh } from './gl';
import * as S from './shaders';
import * as M from './meshes';
import { LEAF_LAYERS, LEAF_SIZE, buildTree, leafTexture } from './foliage';
import { buildCrops, buildTuft, cropTexture, CROP_ATTR, CROP_INST, CROP_N, CROP_SIZE, type CropPlot } from './crops';
import { Ground, HIGH_WALL, bareInWinter } from '../terrain/terrain';
import { smoothstep, clamp, lerp, mat4, lookAt, ortho, multiply, invert } from '../core/math';
import { fbm } from '../core/rng';
import type { Light, World as Game } from '../sim/world';
import type { Compound } from '../map/compound';
import { Bodies, LIMB_ATTR, LIMB_INST, LIMB_N } from './bodies';
import { gearMeshes } from './gear';
import type { Eye } from './eye';
import { Puffs } from './puffs';
import dustUrl from '../../assets/ground_dust.webp';
import gravelUrl from '../../assets/ground_gravel.webp';
import plasterUrl from '../../assets/wall_plaster.webp';
import rockUrl from '../../assets/rock_face.webp';

interface Prop { mesh: GPUMesh; data: InstanceData; det?: 'plaster' | 'rock'; seen?: InstanceData; r?: number; h?: number }
interface Grove { late: number; mesh: GPUMesh[]; data: InstanceData; seen: InstanceData[] }
const PROP_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 3 }];
const TERRAIN_ATTR = [{ loc: 0, size: 3 }, { loc: 1, size: 3 }, { loc: 2, size: 3 }, { loc: 3, size: 1 }];
const LEAF_ATTR = [...PROP_ATTR, { loc: 3, size: 4 }];
const PROP_INST = [{ loc: 4, size: 3 }, { loc: 5, size: 1 }, { loc: 6, size: 3 }, { loc: 7, size: 3 }];
const GROUND_COL: [number, number, number][] = [
  [0.76, 0.62, 0.43], [0.66, 0.57, 0.48], [0.55, 0.45, 0.38], [0.85, 0.75, 0.58],
  [0.64, 0.6, 0.39], [0.73, 0.62, 0.47], [0.72, 0.7, 0.64], [0.56, 0.54, 0.35],
  [0.42, 0.45, 0.42], [0.7, 0.68, 0.6], [0.5, 0.52, 0.32],
  // standing crop, ploughland, flooded plot, bank, ditch
  [0.7, 0.58, 0.38], [0.5, 0.38, 0.27], [0.45, 0.5, 0.5], [0.7, 0.62, 0.42], [0.42, 0.4, 0.3],
  // pine-needle forest floor, nullah bed, vineyard trenches, karez spoil
  [0.36, 0.38, 0.24], [0.68, 0.62, 0.5], [0.52, 0.44, 0.3], [0.82, 0.74, 0.58],
  // green crops (young wheat, clover, lucerne)
  [0.45, 0.56, 0.26],
];

/** the moon (or, by day, the sun): one place in the sky, because the hills' own shadows are worked out once from it */
export const SUN = (() => { const v = [-0.74, 0.58, 0.34]; const l = Math.hypot(...v); return v.map(x => x / l) as [number, number, number]; })();
type Look = { sunCol: number[]; skyCol: number[]; gndCol: number[]; fogSun: number[]; fogAway: number[]; fogDen: number; hazeY: number; zen: number[]; overcast: number; cloud: number };
const LOOKS: Record<Light | 'nv', Look> = {
  day: { sunCol: [0.98, 0.84, 0.66], skyCol: [0.52, 0.56, 0.66], gndCol: [0.4, 0.35, 0.29], fogSun: [0.95, 0.8, 0.6], fogAway: [0.62, 0.67, 0.76], fogDen: 0.00026, hazeY: 45, zen: [0.42, 0.55, 0.72], overcast: 0, cloud: 1 },
  dawn: { sunCol: [0.62, 0.42, 0.36], skyCol: [0.26, 0.28, 0.38], gndCol: [0.15, 0.135, 0.13], fogSun: [0.66, 0.46, 0.42], fogAway: [0.27, 0.31, 0.42], fogDen: 0.0004, hazeY: 60, zen: [0.18, 0.24, 0.42], overcast: 0, cloud: 0.7 },
  night: { sunCol: [0.17, 0.2, 0.28], skyCol: [0.062, 0.076, 0.112], gndCol: [0.026, 0.026, 0.032], fogSun: [0.085, 0.095, 0.135], fogAway: [0.045, 0.055, 0.085], fogDen: 0.0003, hazeY: 45, zen: [0.016, 0.024, 0.052], overcast: 0, cloud: 0.13 },
  // what the tubes make of the same night: the light is turned up here, before the picture is drawn, so it does not break into bands
  nv: { sunCol: [0.62, 0.62, 0.62], skyCol: [0.33, 0.33, 0.33], gndCol: [0.15, 0.15, 0.15], fogSun: [0.34, 0.34, 0.34], fogAway: [0.24, 0.24, 0.24], fogDen: 0.0003, hazeY: 45, zen: [0.16, 0.16, 0.16], overcast: 0, cloud: 0.4 },
};
let LOOK: Look = LOOKS.night;
const SHADOW_SIZE = 2048;
type U = Record<string, WebGLUniformLocation | null>;
const LAMPS = 6;
const LIT_UNIFORMS = ['uLamp', 'uLampPow', 'uVP', 'uSun', 'uCam', 'uSunCol', 'uSkyCol', 'uGndCol', 'uFogSun', 'uFogAway', 'uFogDen', 'uHazeY', 'uLightVP', 'uLightNear', 'uShadow', 'uTexel', 'uShadowOn'];

export interface View { nv: boolean; hurt: number; scoped: boolean; dead: number }
export class Renderer {
  gl: WebGL2RenderingContext;
  private progTerrain: WebGLProgram; private uT: U; private progProp: WebGLProgram; private uP: U; private progLeaf: WebGLProgram; private uLf: U; private depthLeaf: WebGLProgram; private dLf: U;
  private progLimb: WebGLProgram; private uB: U; private depthLimb: WebGLProgram; private dB: U; private progGrass: WebGLProgram; private uG: U;
  private progPoint: WebGLProgram; private uPt: U; private progSky: WebGLProgram; private uS: U; private progPost: WebGLProgram; private uPo: U;
  private depthTerrain: WebGLProgram; private dT: U; private depthProp: WebGLProgram; private dP: U;
  private terrainMesh!: GPUMesh; private backdropMesh: GPUMesh | null = null; private props: Prop[] = []; private groves: Grove[] = [];
  private leafTex!: WebGLTexture; private clock = 0; gust = { x: 1, z: 0 };
  private detTex: Partial<Record<'plaster' | 'rock', { tex: WebGLTexture; mean: number[]; scale: number; gain: number }>> = {};
  private limbs: GPUMesh[]; private limbsFine: GPUMesh[]; bodies = new Bodies(); puffs: Puffs;
  private grass!: GPUMesh; private grassData = new InstanceData(8, 2048); private pebble!: GPUMesh; private pebbleData = new InstanceData(10, 512); private grassAt = { x: 1e9, z: 0 }; private grassFresh = true;
  private pointVAO: WebGLVertexArrayObject; private pointBuf: WebGLBuffer;
  private shadowFB: WebGLFramebuffer | null = null; private shadowTex: WebGLTexture | null = null;
  private lightVP = mat4(); private nearVP = mat4(); private nearOn = false; private invVP = mat4();
  private sceneFB: WebGLFramebuffer | null = null; private sceneMS: WebGLFramebuffer | null = null;
  private sceneTex: WebGLTexture | null = null; private msColor: WebGLRenderbuffer | null = null; private msDepth: WebGLRenderbuffer | null = null;
  private resolveDepth: WebGLRenderbuffer | null = null; private fbW = 0; private fbH = 0; private samples = 0; private emptyVAO: WebGLVertexArrayObject;
  painterly = true; quality: 'high' | 'medium' | 'low' = 'high'; sharp = 1; private slow = 0; private quick = 0; private drops = 0;
  private world: { terrain: Compound['terrain']; map: Compound };
  private lampU = new Float32Array(LAMPS * 4); private lampPow = new Float32Array(LAMPS);
  stats = { propTris: 0, limbTris: 0, grass: 0, drawCalls: 0 };
  /** a little coarser while the machine cannot keep up, sharp again when it can (called twice a second) */
  adapt(fps: number) {
    this.slow = fps < 40 ? this.slow + 1 : 0; this.quick = fps > 56 ? this.quick + 1 : 0;
    if (this.slow >= 4 && this.sharp > 0.7) { this.sharp = this.sharp > 0.9 ? 0.85 : 0.7; this.slow = 0; this.drops++; }
    else if (this.quick >= 20 * this.drops && this.sharp < 1) { this.sharp = this.sharp < 0.8 ? 0.85 : 1; this.quick = 0; }
  }
  setQuality(q: 'high' | 'medium' | 'low') { this.quality = q; this.painterly = true; this.grassAt.x = 1e9; }

  constructor(public canvas: HTMLCanvasElement, map: Compound) {
    this.world = { terrain: map.terrain, map };
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser cannot draw the game (WebGL2 is missing).');
    this.gl = gl; const prog = (v: string, f: string, extra: string[]) => { const p = createProgram(gl, v, f); return [p, uniforms(gl, p, [...LIT_UNIFORMS, ...extra])] as [WebGLProgram, U]; };
    [this.progTerrain, this.uT] = prog(S.TERRAIN_VS, S.TERRAIN_FS, ['uBounds', 'uLower', 'uDust', 'uGravel', 'uMask', 'uDustMean', 'uGravelMean', 'uTex', 'uRock', 'uRockMean', 'uRockOn', 'uSeen', 'uSeenK']);
    [this.progProp, this.uP] = prog(S.PROP_VS, S.PROP_FS, ['uAlpha', 'uDet', 'uDetMean', 'uDetOn', 'uDetScale', 'uDetGain']);
    [this.progLeaf, this.uLf] = prog(S.LEAF_VS, S.LEAF_FS, ['uWind', 'uEye', 'uNear', 'uLeaf', 'uCover']); [this.depthLeaf, this.dLf] = prog(S.LEAF_VS, S.LEAF_DEPTH_FS, ['uWind', 'uEye', 'uNear', 'uLeaf']);
    [this.progLimb, this.uB] = prog(S.LIMB_VS, S.LIMB_FS, []); [this.depthLimb, this.dB] = prog(S.LIMB_VS, S.DEPTH_FS, []);
    [this.progGrass, this.uG] = prog(S.GRASS_VS, S.GRASS_FS, ['uWind', 'uReach']);
    [this.progPoint, this.uPt] = prog(S.POINT_VS, S.POINT_FS, ['uScale']); [this.progSky, this.uS] = prog(S.SKY_VS, S.SKY_FS, ['uInvVP', 'uZen', 'uOvercast', 'uCloud', 'uStars']);
    [this.progPost, this.uPo] = prog(S.SKY_VS, S.POST_FS, ['uTex', 'uRes', 'uNV', 'uTime', 'uHurt', 'uScoped', 'uDead']);
    [this.depthTerrain, this.dT] = prog(S.TERRAIN_VS, S.DEPTH_FS, ['uLower']); [this.depthProp, this.dP] = prog(S.PROP_VS, S.DEPTH_FS, []);
    this.emptyVAO = gl.createVertexArray()!; this.puffs = new Puffs(map.terrain);
    this.initShadowMap(); this.buildTerrain(); this.buildProps(); this.initGroundTextures();
    [this.limbs, this.limbsFine] = [false, true].map(f => gearMeshes(f).map(m => uploadMesh(gl, m, LIMB_ATTR, LIMB_INST)));
    this.pointVAO = gl.createVertexArray()!; this.pointBuf = gl.createBuffer()!; gl.bindVertexArray(this.pointVAO); gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
    for (const [l, n, o] of [[0, 3, 0], [1, 1, 12], [2, 4, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }
    gl.bindVertexArray(null);
  }
  private buildProps() {
    const t = this.world.terrain, gl = this.gl;
    const mk = (mb: MeshBuilder) => ({ mesh: uploadMesh(gl, mb, PROP_ATTR, PROP_INST), data: new InstanceData(10, 64) });
    const house = mk(M.buildHouse()), wall = mk(M.buildWall()), sangar = mk(M.buildSangar()), rubble = mk(M.buildRock()), scrub = mk(M.buildScrubClump()), tent = mk(M.buildTent(0));
    const put = (d: InstanceData, ...v: number[]) => { const o = d.push(); d.arr.set(v.length < 10 ? [...v, 1, 1, 1] : v, o); };
    this.boxProps = { house: house.data, wall: wall.data, sangar: sangar.data, rubble: rubble.data, tent: tent.data }; this.fillBoxes();
    const hsh = (x: number, z: number, k: number) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    const rockSets = [0, 1, 2, 3].map(k => mk(M.buildRockShape(k)));
    for (const r of t.rocks) { const k = Math.floor(hsh(r.x, r.z, 1) * 4) % 4, tint = 0.88 + hsh(r.x, r.z, 2) * 0.22, warm = hsh(r.x, r.z, 4) * 0.06, sq = 0.8 + hsh(r.x, r.z, 5) * 0.4; put(rockSets[k].data, r.x, t.heightAt(r.x, r.z) - r.s * (k === 2 ? 0.06 : 0.15), r.z, r.yaw, r.s * sq, r.s * (k === 3 ? 0.95 : 0.8), r.s / sq, tint + warm, tint, tint - warm); }
    const species: M.TreeSpecies[] = ['chinar', 'walnut', 'mulberry', 'poplar', 'willow', 'fruit', 'tamarisk', 'pine', 'oak', 'olive'], sets = new Map<M.TreeSpecies, Grove>(); this.initLeaves();
    const grove = (sp: M.TreeSpecies) => { let g = sets.get(sp); if (!g) { const mesh = ([0, 1, 2] as const).map(l => uploadMesh(gl, buildTree(sp, l, false), LEAF_ATTR, PROP_INST)); g = { late: sp === 'pine' ? 2 : 1, mesh, data: new InstanceData(10, 64), seen: mesh.map(() => new InstanceData(10, 64)) }; this.groves.push(g); sets.set(sp, g); } return g; };
    for (const tr of t.trees) {
      const y = t.heightAt(tr.x, tr.z), v = 0.9 + hsh(tr.x, tr.z, 6) * 0.2, yaw = hsh(tr.x, tr.z, 7) * 6.28;
      if (tr.kind === 'scrub') { put(scrub.data, tr.x, y - 0.1, tr.z, yaw, tr.r * 0.75, tr.h, tr.r * 0.75, v, v, v * 0.95); continue; }
      const sp = (tr.kind === 'pine' ? 'pine' : species.includes(tr.sp as M.TreeSpecies) ? tr.sp : 'mulberry') as M.TreeSpecies, row = sp === 'mulberry' && tr.h > 4 * tr.r, rr = row ? tr.r * 1.8 : tr.r, hh = row ? tr.h * 0.6 : tr.h;
      put(grove(sp).data, tr.x, y - 0.1, tr.z, yaw, rr * 2.2, hh, rr * 2.2, v, v, v);
    }
    const crate = mk(M.buildWall([0.34, 0.36, 0.24])), pole = mk(M.buildWall([0.3, 0.3, 0.3])); this.stores = { crate: crate.data, pole: pole.data }; this.furnish(this.world.map);
    this.props = [{ ...house, det: 'plaster' }, { ...wall, det: 'plaster' }, { ...sangar, det: 'rock' }, ...rockSets.map(r => ({ ...r, det: 'rock' as const })), scrub, { ...rubble, det: 'plaster' }, { ...tent, det: 'plaster' }, crate, pole];
    this.initCrops();
    // dry grass about the feet: a tuft of narrow blades
    const gb = new MeshBuilder(6); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.05, h = 0.6 + (k * 37 % 10) / 22, lx = Math.sin(a), lz = Math.cos(a), w = 0.012, x = lx * r, z = lz * r, b = gb.count; gb.vertex(x - lz * w, 0, z + lx * w, 0, k / 9, 0); gb.vertex(x + lz * w, 0, z - lx * w, 0, k / 9, 0); gb.vertex(x + lx * 0.12 - lz * w * 0.7, h * 0.6, z + lz * 0.12 + lx * w * 0.7, 0.6, k / 9, 0); gb.vertex(x + lx * 0.12 + lz * w * 0.7, h * 0.6, z + lz * 0.12 - lx * w * 0.7, 0.6, k / 9, 0); gb.vertex(x + lx * 0.3, h, z + lz * 0.3, 1, k / 9, 0); gb.tri(b, b + 1, b + 2); gb.tri(b + 1, b + 3, b + 2); gb.tri(b + 2, b + 3, b + 4); }
    this.grass = uploadMesh(gl, gb, [{ loc: 0, size: 3 }, { loc: 1, size: 3 }], [{ loc: 4, size: 4 }, { loc: 5, size: 4 }]); this.pebble = uploadMesh(gl, M.buildRockShape(1), PROP_ATTR, PROP_INST);
  }
  /** stores in the yard, the legs of the lamps, the radio mast: set out afresh for each mission */
  private stores!: { crate: InstanceData; pole: InstanceData }; private furnished: unknown = null;
  private furnish(m: Compound) {
    const t = this.world.terrain, { crate, pole } = this.stores; crate.reset(); pole.reset(); this.furnished = m;
    const put = (d: InstanceData, ...v: number[]) => { const o = d.push(); d.arr.set(v.length < 10 ? [...v, 1, 1, 1] : v, o); };
    const G = (x: number, z: number) => t.heightAt(x, z);
    for (const c of m.crates) for (let k = 0; k < 4; k++) { const a = (k % 2) * 1.15 - 0.5, up = k > 2 ? 0.5 : 0, b = k === 2 ? 0.75 : 0; const x = c.x + a * Math.cos(c.yaw) + b * Math.sin(c.yaw), z = c.z - a * Math.sin(c.yaw) + b * Math.cos(c.yaw); put(crate, x, G(x, z) + up, z, c.yaw + k * 0.06, 1.05, 0.5, 0.6, 0.85 + k * 0.08, 0.85 + k * 0.08, 0.85); }
    for (const l of m.lamps) if (!l.fire) put(pole, l.x, G(l.x, l.z), l.z, 0, 0.06, l.up + 0.05, 0.06); 
    put(pole, m.mast.x, G(m.mast.x, m.mast.z), m.mast.z, 0, 0.07, 9.5, 0.07); for (const [a, h] of [[0.4, 8.8], [0.7, 7.9], [1, 7]]) put(pole, m.mast.x, G(m.mast.x, m.mast.z) + h, m.mast.z, 0.5, a * 1.6, 0.035, 0.035);
    put(crate, m.mast.x + 0.2, G(m.mast.x, m.mast.z), m.mast.z + 0.9, 0.1, 0.9, 0.62, 0.55, 0.7, 0.7, 0.8); put(pole, m.flag.x, G(m.flag.x, m.flag.z), m.flag.z, 0, 0.06, 6.2, 0.06);
  }
  /** grass and loose stones round the eye, always the same ones in the same places. Worked out a square at a time and kept, so a few steps cost
   * little; the shader raises each tuft from nothing as he comes near, so none springs up. Further off they stand thinner and broader */
  private plots = new Map<string, { g: number[]; p: number[] }>();
  private get grassReach() { return this.quality === 'high' ? 95 : 45; }
  private plot(a: number, b: number) {
    const id = `${a},${b}`; let o = this.plots.get(id); if (o) return o; o = { g: [], p: [] }; if (this.plots.size > 900) this.plots.clear(); this.plots.set(id, o);
    const t = this.world.terrain, C = 0.8, N = 15, D: Partial<Record<Ground, number>> = { [Ground.Scrub]: 0.62, [Ground.Dirt]: 0.26, [Ground.Field]: 0.5, [Ground.Green]: 0.4, [Ground.Scree]: 0.12, [Ground.Bank]: 0.7, [Ground.Orchard]: 0.6, [Ground.Village]: 0.05 };
    for (let j = b * N; j < b * N + N; j++) for (let i = a * N; i < a * N + N; i++) {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, h = s - Math.floor(s), h2 = (h * 97.13) % 1, h3 = (h * 911.7) % 1, h4 = (h * 5417.3) % 1, x = (i + h2) * C, z = (j + h3) * C; if (!t.inBounds(x, z, 2)) continue;
      const q = t.ground[t.idxAt(x, z)] as Ground, patch = 0.35 + 1.1 * smoothstep(-0.25, 0.3, fbm(x / 9, z / 9, 77, 2)), y = t.heightAt(x, z);
      // the last number: the share of the full reach at which this tuft or stone appears
      if (h < (D[q] ?? 0) * patch) o.g.push(x, y - 0.03, z, h2 * 6.28, 0.32 + h3 * 0.4, 0.75 + h2 * 0.4, h3, 0.3 + 0.7 * h4 * h4);
      else if (h > 0.86) { const k = 0.05 + h2 * h2 * 0.2, v = 0.95 + h3 * 0.3; o.p.push(x, y - k * 0.12, z, h3 * 6.28, k * 1.3, k, k, v, v, v); }
    }
    return o;
  }
  private strew(x0: number, z0: number, m: Float32Array) {
    const S = 12, R = this.grassReach, g = this.grassData, p = this.pebbleData, moved = Math.hypot(x0 - this.grassAt.x, z0 - this.grassAt.z) > 3; if (moved) this.grassAt = { x: x0, z: z0 };
    this.grassFresh = moved; if (moved) { g.reset(); const A = Math.floor((x0 - R - 3) / S), B = Math.floor((z0 - R - 3) / S); for (let b = B; b * S < z0 + R + 3; b++) for (let a = A; a * S < x0 + R + 3; a++) { const d = Math.hypot(a * S + S / 2 - x0, b * S + S / 2 - z0) - S * 0.71 - 3; if (d > R) continue; const q = this.plot(a, b).g; for (let i = 0; i < q.length; i += 8) { if (Math.hypot(q[i] - x0, q[i + 2] - z0) - 3 > R * q[i + 7]) continue; const o = g.push(); for (let j = 0; j < 8; j++) g.arr[o + j] = q[i + j]; } } }
    // stones: only those in view, each reaching as far as its size deserves
    p.reset(); const P = this.quality === 'high' ? 70 : 32; for (let b = Math.floor((z0 - P) / S); b * S < z0 + P; b++) for (let a = Math.floor((x0 - P) / S); a * S < x0 + P; a++) {
      if (Math.hypot(a * S + S / 2 - x0, b * S + S / 2 - z0) > P + S * 0.71) continue; const q = this.plot(a, b).p; for (let i = 0; i < q.length; i += 10) { const x = q[i], y = q[i + 1], z = q[i + 2], r = P * Math.min(1, 0.3 + (q[i + 5] - 0.05) * 5), k = 1 - smoothstep(r * 0.65, r, Math.hypot(x - x0, z - z0)); if (k < 0.03) continue; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -0.5 || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + 1) continue; const o = p.push(), A = p.arr; for (let j = 0; j < 10; j++) A[o + j] = q[i + j]; A[o + 4] *= k; A[o + 5] *= k; A[o + 6] *= k; }
    }
  }
  private readonly snowing = false;
  /** a thin, patchy fall lying on gentle ground (steep faces and the lee of rocks stay dark) */
  private snowCover(x: number, z: number, ay: number): number {
    const patch = 0.5 + 0.25 * Math.sin(x * 0.031 + Math.sin(z * 0.017) * 2) + 0.25 * Math.sin(z * 0.043 - x * 0.012);
    const flat = Math.min(1, Math.max(0, (ay - 0.8) * 6));
    return Math.min(0.92, flat * (0.62 + 0.35 * patch));
  }
  private buildTerrain() {
    const t = this.world.terrain, gl = this.gl;
    const mb = new MeshBuilder(10);
    const { nx, nz, res } = t;
    const H = t.heights;
    const hAt = (i: number, j: number) => H[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
    const cols = new Float32Array(nx * nz * 3);
    const verts: number[] = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = t.minX + i * res, z = t.minZ + j * res, idx = j * nx + i;
        const y = H[idx];
        // normals from a wider stencil blended with the local one: softer, less faceted shading
        const hx = (hAt(i + 1, j) - hAt(i - 1, j)) * 0.5 + (hAt(i + 2, j) - hAt(i - 2, j)) * 0.25;
        const hz = (hAt(i, j + 1) - hAt(i, j - 1)) * 0.5 + (hAt(i, j + 2) - hAt(i, j - 2)) * 0.25;
        let ax = -hx, ay = 2 * res, az = -hz; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
        let [r, g, b] = GROUND_COL[t.ground[idx]];
        const gt = t.ground[idx];
        if (gt === Ground.Dirt || gt === Ground.Scree || gt === Ground.Cliff) {
          // natural ground: continuous gradation dirt → scree → rock with (smoothed) slope
          let sl = 0;
          for (const [di, dj] of [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]]) {
            const ii = Math.max(1, Math.min(nx - 2, i + di)), jj = Math.max(1, Math.min(nz - 2, j + dj));
            sl += Math.hypot(hAt(ii + 1, jj) - hAt(ii - 1, jj), hAt(ii, jj + 1) - hAt(ii, jj - 1)) / (2 * res);
          }
          sl /= 5;
          const k1 = Math.min(1, Math.max(0, (sl - 0.15) / 0.4)), k2 = Math.min(1, Math.max(0, (sl - 0.55) / 0.5));
          const D = GROUND_COL[Ground.Dirt], Sc = GROUND_COL[Ground.Scree], C = GROUND_COL[Ground.Cliff];
          r = lerp(lerp(D[0], Sc[0], k1), C[0], k2); g = lerp(lerp(D[1], Sc[1], k1), C[1], k2); b = lerp(lerp(D[2], Sc[2], k1), C[2], k2);
        }
        // large-scale warm/cool variation, like broad brush washes
        const wash = fbm(x / 150, z / 150, 991, 3);
        r *= 1 + wash * 0.1; g *= 1 + wash * 0.04; b *= 1 - wash * 0.06;
        // rock strata on steep faces: alternating warm and cool bands
        const steep = Math.max(0, Math.min(1, (0.85 - ay) * 2.2));
        if (steep > 0) {
          const band = Math.sin(y * 0.33 + fbm(x / 60, z / 60, 17, 2) * 4);
          const k = steep * 0.09;
          r *= 1 + band * k * 1.2; g *= 1 + band * k * 0.6; b *= 1 - band * k * 0.2;
        }
        // cavity darkening: concave ground (gullies, foot of slopes) is darker
        let avg = 0;
        for (const [di, dj] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) avg += hAt(i + di, j + dj);
        avg /= 8;
        const cav = Math.max(0.72, Math.min(1.08, 1 - (avg - y) * 0.03));
        r *= cav; g *= cav; b *= cav;
        // altitude: cooler violet-grey high up, snow on the highest gentle slopes (winter 1878–79)
        const alt = Math.min(1, Math.max(0, (y - 140) / 200));
        r = lerp(r, 0.6, alt * 0.35); g = lerp(g, 0.56, alt * 0.35); b = lerp(b, 0.58, alt * 0.35);
        let snow = Math.min(1, Math.max(0, (y - 285) / 40)) * Math.max(0, ay - 0.55) * 2.2;
        if (this.snowing) snow = Math.max(snow, this.snowCover(x, z, ay));
        r = lerp(r, 0.93, Math.min(1, snow)); g = lerp(g, 0.94, Math.min(1, snow)); b = lerp(b, 0.97, Math.min(1, snow));
        // baked sun shadow by ray-marching the heightfield toward the sun
        let shade = 1;
        const hl = Math.hypot(SUN[0], SUN[2]);
        const stepH = 8, rise = (SUN[1] / hl) * stepH;
        const bd0 = this.world.map.backdrop;
        for (let k = 1; k < 110; k++) {
          const px = x + (SUN[0] / hl) * stepH * k, pz = z + (SUN[2] / hl) * stepH * k;
          const gh = t.inBounds(px, pz) ? t.heightAt(px, pz) : bd0 ? bd0(px, pz) : -1e9;
          if (gh > y + rise * k + 0.5) { shade = 0; break; }
        }
        cols[idx * 3] = r; cols[idx * 3 + 1] = g; cols[idx * 3 + 2] = b;
        verts.push(x, y, z, ax, ay, az, shade);
      }
    // soften colour edges between ground types (two separable box-blur passes, radius 2 cells)
    const tmp = new Float32Array(cols.length);
    for (let pass = 0; pass < 2; pass++) {
      const src = pass === 0 ? cols : tmp, dst = pass === 0 ? tmp : cols;
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++)
          for (let c = 0; c < 3; c++) {
            let sum = 0, n = 0;
            for (let k = -2; k <= 2; k++) {
              const ii = pass === 0 ? i + k : i, jj = pass === 0 ? j : j + k;
              if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
              sum += src[(jj * nx + ii) * 3 + c]; n++;
            }
            dst[(j * nx + i) * 3 + c] = sum / n;
          }
    }
    // keep the track and village crisp: re-sharpen where the ground type is a man-made surface
    for (let idx = 0; idx < nx * nz; idx++) {
      const g = t.ground[idx];
      if (g === Ground.Ploughed || g === Ground.Flooded || g === Ground.Crop) {
        // plots keep crisp edges so the patchwork reads from the air: standing crops pale straw,
        // ploughland dark earth, flooded plots catch the sky
        const k = g === Ground.Crop ? 0.75 : this.snowing ? 0.18 : 0.5, [r, gg, b] = GROUND_COL[g];
        cols[idx * 3] = lerp(cols[idx * 3], r, k); cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], gg, k); cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], b, k);
      }
      if (g === Ground.Track || g === Ground.Village) { const [r, gg, b] = GROUND_COL[g]; cols[idx * 3] = lerp(cols[idx * 3], r, 0.6); cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], gg, 0.6); cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], b, 0.6); }
    }
    // green plots (owner, 2026-11-18: 'mixtures of green'): each its own shade, with faint rows; fallow plots
    // a little paler or darker so the patchwork reads from the air
    const GREENS = [[0.42, 0.56, 0.24], [0.5, 0.6, 0.28], [0.36, 0.5, 0.21], [0.55, 0.63, 0.33], [0.46, 0.58, 0.3], [0.4, 0.52, 0.27]];
    t.plots.forEach((pl, k) => {
      if (pl.type !== Ground.Green && pl.type !== Ground.Field) return;
      if (this.snowing) return; // the fallow lies under the same snow as the ground about it
      const h = Math.abs(Math.sin(k * 12.9898 + pl.x * 0.013) * 43758.5453) % 1;
      const base = pl.type === Ground.Green ? GREENS[Math.floor(h * GREENS.length)] : GROUND_COL[Ground.Field].map(v => v * (0.92 + h * 0.16));
      const c = Math.cos(pl.yaw), sn = Math.sin(pl.yaw), cu = pl.x * c - pl.z * sn, cv = pl.x * sn + pl.z * c;
      const R = Math.hypot(pl.w, pl.d) / 2;
      const i0 = Math.max(0, Math.floor((pl.x - R - t.minX) / res)), i1 = Math.min(nx - 1, Math.ceil((pl.x + R - t.minX) / res));
      const j0 = Math.max(0, Math.floor((pl.z - R - t.minZ) / res)), j1 = Math.min(nz - 1, Math.ceil((pl.z + R - t.minZ) / res));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const idx = j * nx + i; if (t.ground[idx] !== pl.type) continue;
        const x = t.minX + i * res, z = t.minZ + j * res, u = x * c - z * sn, v = x * sn + z * c;
        if (Math.abs(u - cu) > pl.w / 2 || Math.abs(v - cv) > pl.d / 2) continue;
        const row = pl.type === Ground.Green ? 1 + 0.07 * Math.sin(v * 1.6) : 1;
        const k2 = 0.75;
        cols[idx * 3] = lerp(cols[idx * 3], base[0] * row, k2); cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], base[1] * row, k2); cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], base[2] * row, k2);
      }
    });
    // green river banks: the low ground beside the water
    if (t.waterLevel > -1e8) for (let idx = 0; idx < nx * nz; idx++) {
      const g = t.ground[idx]; if (g === Ground.Water || g === Ground.Ford || g === Ground.Village || g === Ground.Track || g === Ground.Gravel) continue;
      const hh = t.heights[idx] - t.waterLevel; if (hh > 4) continue;
      const k3 = Math.max(0, Math.min(1, (4 - hh) / 3)) * 0.55;
      cols[idx * 3] = lerp(cols[idx * 3], 0.44, k3); cols[idx * 3 + 1] = lerp(cols[idx * 3 + 1], 0.55, k3); cols[idx * 3 + 2] = lerp(cols[idx * 3 + 2], 0.28, k3);
    }
    for (let idx = 0; idx < nx * nz; idx++) {
      const o = idx * 7;
      mb.vertex(verts[o], verts[o + 1], verts[o + 2], verts[o + 3], verts[o + 4], verts[o + 5], cols[idx * 3], cols[idx * 3 + 1], cols[idx * 3 + 2], verts[o + 6]);
    }
    const T = 32;
    for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
      const at = mb.idx.length, i1 = Math.min(ti + T, nx - 1), j1 = Math.min(tj + T, nz - 1);
      let lo = Infinity, hi = -Infinity;
      for (let j = tj; j < j1; j++) for (let i = ti; i < i1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        mb.tri(a, c, b); mb.tri(b, c, d);
      }
      for (let j = tj; j <= j1; j++) for (let i = ti; i <= i1; i++) { const y = verts[(j * nx + i) * 7 + 1]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
      this.tiles.push({ at, n: mb.idx.length - at, x: t.minX + (ti + i1) / 2 * res, y: (lo + hi) / 2, z: t.minZ + (tj + j1) / 2 * res, r: Math.hypot((i1 - ti) * res, (j1 - tj) * res, hi - lo) / 2 });
    }
    this.terrainMesh = uploadMesh(gl, mb, TERRAIN_ATTR);
    // backdrop beyond the playable area
    const bd = this.world.map.backdrop;
    if (bd) {
      const B = new MeshBuilder(10);
      const hl2 = Math.hypot(SUN[0], SUN[2]);
      // cells of 24 m near the field, growing with distance out to the horizon (2026-12-22)
      const step = 24, far = this.world.map.far ?? 0;
      const axis = (half: number, near: number) => {
        const p: number[] = []; let v = 0, st = step;
        while (v < Math.max(near, far)) { v += st; if (v > near) st *= 1.09; p.push(v); }
        // a line just outside the field's edge and one a little within, so the two grounds meet without a slot between them
        const q0 = p.filter(q => q < half - 16 || q > half + 8); q0.push(half - 10, half + 0.4); q0.sort((a, b) => a - b);
        return [...q0.slice().reverse().map(q => -q), 0, ...q0];
      };
      const XS = axis(t.width / 2, far ? t.width / 2 + 500 : t.width * 1.2), ZS = axis(t.depth / 2, far ? t.depth / 2 + 500 : t.depth * 1.3);
      const bx = XS.length - 1, bz = ZS.length - 1;
      const ex = t.width / 2 - 6, ez = t.depth / 2 - 6, cl = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      // it meets the field's edge at the field's own height and in its colours, and parts from them with distance
      const H = (px: number, pz: number) => {
        if (t.inBounds(px, pz)) return t.heightAt(px, pz) - 2.5;
        const qx = cl(px, ex), qz = cl(pz, ez), k = 1 - smoothstep(0, 160, Math.hypot(px - qx, pz - qz)), h0 = bd(px, pz);
        const h = k > 0 ? h0 + (t.heightAt(qx, qz) - bd(qx, qz)) * k : h0;
        return h;
      };
      const edgeCol = (px: number, pz: number, spread: number) => {
        const qx = cl(px, ex), qz = cl(pz, ez), c = [0, 0, 0]; let n = 0;
        for (let u = -4; u <= 4; u++) {
          const xx = cl(Math.abs(px) > ex && Math.abs(px) - ex > Math.abs(pz) - ez ? qx : qx + u * spread, ex), zz = cl(Math.abs(px) > ex && Math.abs(px) - ex > Math.abs(pz) - ez ? qz + u * spread : qz, ez);
          const q = t.idxAt(xx, zz) * 3; for (let m = 0; m < 3; m++) c[m] += cols[q + m]; n++;
        }
        return c.map(v => v / n);
      };
      // heights once over the grid; the shadows are read off it
      const Y = new Float32Array((bx + 1) * (bz + 1));
      for (let j = 0; j <= bz; j++) for (let i = 0; i <= bx; i++) Y[j * (bx + 1) + i] = H(XS[i], ZS[j]);
      const cell = (A: number[], v: number) => { let lo = 0, hi = A.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= v) lo = m; else hi = m - 1; } return lo; };
      const G = (px: number, pz: number) => {
        const i = cell(XS, px), j = cell(ZS, pz), u = Math.min(1, Math.max(0, (px - XS[i]) / (XS[i + 1] - XS[i]))), v = Math.min(1, Math.max(0, (pz - ZS[j]) / (ZS[j + 1] - ZS[j]))), o = j * (bx + 1) + i;
        return (Y[o] * (1 - u) + Y[o + 1] * u) * (1 - v) + (Y[o + bx + 1] * (1 - u) + Y[o + bx + 2] * u) * v;
      };
      for (let j = 0; j <= bz; j++)
        for (let i = 0; i <= bx; i++) {
          const x = XS[i], z = ZS[j];
          const y = Y[j * (bx + 1) + i];
          const e = Math.max(4, Math.min(20, Math.hypot(x, z) / 150));
          const hx = (H(x + e, z) - H(x - e, z)) * 4 / e, hz = (H(x, z + e) - H(x, z - e)) * 4 / e;
          let ax = -hx, ay = 8, az = -hz; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
          const alt = Math.min(1, Math.max(0, (y - 140) / 200));
          let snow = Math.min(1, Math.max(0, (y - 285) / 40)) * Math.max(0, ay - 0.5) * 2;
          if (this.snowing) snow = Math.max(snow, this.snowCover(x, z, ay) + 0.15);
          // dust on the flat, rock on the slopes, with patches of scrub and old fields on the open plain
          const kr = 1 - smoothstep(0.8, 0.97, ay), patch = far ? smoothstep(0.02, 0.3, fbm(x / 260, z / 260, 771, 4)) * (1 - kr) * 0.45 : 0;
          const flat = far ? GROUND_COL[Ground.Dirt] : [0.74, 0.62, 0.45], rock = [0.6, 0.51, 0.44], gn = GROUND_COL[Ground.Scrub];
          const base = [0, 1, 2].map(m => lerp(lerp(flat[m], gn[m], patch), rock[m], kr));
          let r = lerp(base[0], 0.6, alt * 0.4), g = lerp(base[1], 0.56, alt * 0.4), b = lerp(base[2], 0.58, alt * 0.4);
          r = lerp(r, 0.93, Math.min(1, snow)); g = lerp(g, 0.94, Math.min(1, snow)); b = lerp(b, 0.97, Math.min(1, snow));
          const dOut = Math.hypot(x - cl(x, ex), z - cl(z, ez)), ke = 1 - smoothstep(20, 380, dOut);
          if (ke > 0) { const c = edgeCol(x, z, 6 + dOut * 0.15); r = lerp(r, c[0], ke); g = lerp(g, c[1], ke); b = lerp(b, c[2], ke); }
          let sh = 1;
          const rise2 = (SUN[1] / hl2) * 24;
          for (let k = 1; k < 40; k++) { if (G(x + SUN[0] / hl2 * 24 * k, z + SUN[2] / hl2 * 24 * k) > y + rise2 * k + 1) { sh = 0; break; } }
          B.vertex(x, y, z, ax, ay, az, r, g, b, sh);
        }
      for (let j = 0; j < bz; j++)
        for (let i = 0; i < bx; i++) {
          // skip cells wholly inside the battlefield: the real terrain covers them, and the coarse
          // backdrop would otherwise poke through hollows as pale patches
          const x0 = XS[i], z0 = ZS[j];
          if (t.inBounds(x0 - step, z0 - step) && t.inBounds(x0 + 2 * step, z0 + 2 * step)) continue;
          const a = j * (bx + 1) + i, b = a + 1, c = a + bx + 1, d = c + 1;
          B.tri(a, c, b); B.tri(b, c, d);
        }
      this.backdropMesh = uploadMesh(gl, B, TERRAIN_ATTR);
    }
  }

  private boxProps!: { house: InstanceData; wall: InstanceData; sangar: InstanceData; rubble: InstanceData; tent: InstanceData };
  private boxVer = -1;
  /** walls, houses, sangars and rubble heaps: refilled whenever a structure is breached or brought down */
  private fillBoxes() {
    const t = this.world.terrain, P = this.boxProps;
    this.boxVer = t.version;
    for (const d of Object.values(P)) d.reset();
    const put = (d: InstanceData, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, r = 1, g = 1, b = 1) => {
      const o = d.push(), a = d.arr;
      a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; a[o + 4] = sx; a[o + 5] = sy; a[o + 6] = sz; a[o + 7] = r; a[o + 8] = g; a[o + 9] = b;
    };
    for (const b of t.boxes) {
      // seat the box on the lowest ground under its footprint
      let y = Infinity;
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.min(y, t.heightAt(b.x + ox * b.w / 2 * Math.cos(b.yaw), b.z + oz * b.d / 2));
      const v = 0.92 + ((b.x * 7 + b.z * 13) % 10) / 100;
      if (b.kind === 'house' || b.kind === 'tower') put(P.house, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, v, v, v);
      else if (b.kind === 'tent') put(P.tent, b.x, y - 0.05, b.z, b.yaw, b.w, b.h, b.d, 0.62 * v, 0.6 * v, 0.48 * v);
      else if (b.brick && b.kind === 'wall') put(P.wall, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, 0.93, 0.87, 0.92);
      else if (b.kind === 'wall') put(P.wall, b.x, y - 0.3, b.z, b.yaw, b.w, b.h + 0.3, b.d, v, v * 0.98, v * 0.95);
      else if (b.kind === 'rubble') {
        // a heap of broken mud brick: lumps strewn over the footprint, highest in the middle
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        const n = Math.max(6, Math.min(60, Math.round(b.w * b.d / 1.2)));
        let seed = Math.abs(Math.round(b.x * 13.7 + b.z * 7.3)) + 1;
        const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (let i = 0; i < n; i++) {
          const lx = (rnd() - 0.5) * b.w, lz = (rnd() - 0.5) * b.d;
          const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
          const mid = 1 - Math.max(Math.abs(lx) / (b.w / 2), Math.abs(lz) / (b.d / 2)) * 0.6;
          const sz = (1.0 + rnd() * 1.1) * Math.max(0.9, b.h * 1.5) * mid;
          const sh = 0.85 + rnd() * 0.15;
          put(P.rubble, x, t.heightAt(x, z) - sz * 0.25, z, rnd() * 6.28, sz * 1.3, sz * 0.75, sz * 1.1, 1.08 * sh, 0.95 * sh, 0.78 * sh);
        }
      }
      else if (b.kind === 'abatis') {
        // felled pines dragged across the way, branches outward: long dark trunks and green-brown heaps of boughs
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        let seed = Math.abs(Math.round(b.x * 11.3 + b.z * 5.9)) + 7;
        const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (let lx = -b.w / 2 + 2; lx <= b.w / 2 - 1; lx += 2.6) {
          const lz = (rnd() - 0.5) * b.d * 0.5, x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
          const yaw = b.yaw + (rnd() - 0.5) * 0.9;
          put(P.rubble, x, t.heightAt(x, z) - 0.1, z, yaw, 6 + rnd() * 3, 0.55, 0.55, 0.42, 0.3, 0.2);
          const bx = x + (rnd() - 0.5) * 2, bz = z + (rnd() - 0.5) * 2;
          put(P.rubble, bx, t.heightAt(bx, bz) - 0.3, bz, rnd() * 6.28, 3 + rnd() * 1.5, 1.4 + rnd() * 0.5, 2.6 + rnd(), 0.3, 0.38 + rnd() * 0.06, 0.22);
        }
      }
      else put(P.sangar, b.x, y - 0.2, b.z, b.yaw, b.w, b.h + 0.2, b.d, 1, 1, 1);
    }
  }

  /** the props that show in a view (the camera's, or the sun's), into p.seen; those too small to see are left out */
  private seeProp(p: Prop, m: Float32Array, minPx: number): InstanceData {
    const d = p.data; if (d.n < 2) return d; // (single whole-map meshes: crops, bridge)
    if (p.r === undefined) { p.r = Math.hypot(p.mesh.reach![0], p.mesh.reach![2]); p.h = p.mesh.reach![1]; }
    const o = p.seen ??= new InstanceData(d.stride, d.n), a = d.arr, sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    o.reset();
    for (let i = 0, k = 0; i < d.n; i++, k += d.stride) {
      const h = p.h! * a[k + 5], R = Math.max(p.r * Math.max(a[k + 4], a[k + 6]), h * 0.5), x = a[k], y = a[k + 1] + h * 0.5, z = a[k + 2];
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < -R || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + R * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + R * (sy + 1)) continue;
      if (minPx && R * this.view.px < minPx * w) continue;
      const q = o.push(), b = o.arr; for (let j = 0; j < d.stride; j++) b[q + j] = a[k + j];
    }
    this.stats.propTris += p.mesh.count / 3 * o.n;
    return o;
  }
  private initLeaves() {
    const gl = this.gl; this.leafTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.leafTex);
    leafTexture().forEach((d, l) => gl.texImage3D(gl.TEXTURE_2D_ARRAY, l, gl.RGBA8, LEAF_SIZE >> l, LEAF_SIZE >> l, LEAF_LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /** the trees in a view, each at the level of detail its height on the camera's screen deserves */
  private drawTrees(cam: Eye, sun?: Float32Array): number {
    const gl = this.gl, shadow = !!sun, m = sun ?? cam.vp, u = shadow ? this.dLf : this.uLf, wind = this.gust, wl = Math.hypot(wind.x, wind.z), px = this.view.px / 1.9;
    // heights in pixels: leaves above the first, plain crowns above the second, nothing below the third
    const [near, mid] = this.quality === 'high' ? [17, 9] : this.quality === 'medium' ? [55, 24] : [160, 50];
    const sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    gl.useProgram(shadow ? this.depthLeaf : this.progLeaf);
    if (shadow) gl.uniformMatrix4fv(u.uVP, false, m); else this.setLit(u, cam.vp, cam);
    gl.uniform4f(u.uWind, wl > 0.01 ? wind.x / wl : 1, wl > 0.01 ? wind.z / wl : 0, clamp(0.45 + wl * 0.25, 0.45, 1.8), this.clock % 3600);
    gl.uniform4f(u.uEye, cam.ex, cam.ey, cam.ez, px);
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.leafTex); gl.uniform1i(u.uLeaf, 8); gl.activeTexture(gl.TEXTURE0);
    const soft = !shadow && this.painterly && !!this.sceneMS;
    if (!shadow) { gl.uniform1f(u.uCover, soft ? 1 : 0); if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.CULL_FACE); }
    let calls = 0;
    for (const g of this.groves) {
      const d = g.data, a = d.arr; for (const s of g.seen) s.reset();
      for (let i = 0, k = 0; i < d.n; i++, k += 10) {
        const h = a[k + 5], R = Math.max(a[k + 4] * 0.62, h * 0.55), x = a[k], y = a[k + 1] + h * 0.5, z = a[k + 2], w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -R || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + R * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + R * (sy + 1)) continue;
        const tall = h * px / Math.max(1, Math.hypot(a[k] - cam.ex, a[k + 1] - cam.ey, a[k + 2] - cam.ez)); if (tall < 1.5) continue;
        // (the light's view of a far tree makes do with its plain crown)
        const s = g.seen[Math.min(g.seen.length - 1, tall > near * g.late * (shadow ? 5 : 1) ? 0 : tall > mid * g.late * (shadow ? 3 : 1) ? 1 : 2)], q = s.push(), b = s.arr; for (let j = 0; j < 10; j++) b[q + j] = a[k + j];
      }
    }
    // the nearest first, so that they hide what is behind them
    for (let l = 0; l < 3; l++) for (const g of this.groves) {
      const s = g.seen[l]; if (!s || !s.n) continue;
      gl.uniform1f(u.uNear, near * g.late); drawInstanced(gl, g.mesh[l], s, true); calls++; this.stats.propTris += g.mesh[l].count / 3 * s.n;
    }
    if (!shadow) { if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE); }
    return calls;
  }
  private crops: CropPlot[] = []; private cropBlock: GPUMesh | null = null; private cropOne = new InstanceData(CROP_N, 1);
  private tufts: GPUMesh[] = []; private tuftData = [new InstanceData(CROP_N, 256), new InstanceData(CROP_N, 256)];
  private progCrop!: WebGLProgram; private uCr!: U; private cropTex!: WebGLTexture;
  private initCrops() {
    const gl = this.gl, b = buildCrops(this.world.terrain, this.snowing); if (!b) return;
    this.crops = b.plots; this.cropBlock = uploadMesh(gl, b.block, CROP_ATTR, CROP_INST);
    const o = this.cropOne.push(); this.cropOne.arr.fill(0, o, o + CROP_N); this.cropOne.arr.fill(1, o + 8, o + 11);
    this.tufts = [buildTuft(44), buildTuft(18)].map(m => uploadMesh(gl, m, CROP_ATTR, CROP_INST));
    this.progCrop = createProgram(gl, S.CROP_VS, S.CROP_FS); this.uCr = uniforms(gl, this.progCrop, [...LIT_UNIFORMS, 'uWind', 'uEye', 'uNearR', 'uLeaf', 'uCover']);
    this.cropTex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.cropTex);
    cropTexture().forEach((d, l) => gl.texImage3D(gl.TEXTURE_2D_ARRAY, l, gl.RGBA8, CROP_SIZE >> l, CROP_SIZE >> l, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /** standing crops: the blocks, and tufts of stalks about the camera */
  private drawCrops(cam: Eye): number {
    if (!this.cropBlock) return 0;
    const gl = this.gl, u = this.uCr, m = cam.vp, wind = this.gust, wl = Math.hypot(wind.x, wind.z), sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]);
    const R = this.quality === 'high' ? 110 : this.quality === 'medium' ? 45 : 0;
    for (const d of this.tuftData) d.reset();
    if (R) for (const p of this.crops) {
      if (Math.hypot(p.x - cam.ex, p.z - cam.ez) > p.r + R) continue;
      const a = p.tiles;
      for (let k = 0; k < a.length; k += CROP_N) {
        const x = a[k], y = a[k + 1], z = a[k + 2], d = Math.hypot(x - cam.ex, z - cam.ez); if (d > R * 0.95 || Math.abs(y - cam.ey) > R) continue;
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -2.5 || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + 2.5 * (sx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + 2.5 * (sy + 1)) continue;
        const t = this.tuftData[d < R * 0.42 ? 0 : 1], q = t.push(); for (let j = 0; j < CROP_N; j++) t.arr[q + j] = a[k + j];
      }
    }
    gl.useProgram(this.progCrop); this.setLit(u, cam.vp, cam);
    gl.uniform4f(u.uWind, wl > 0.01 ? wind.x / wl : 1, wl > 0.01 ? wind.z / wl : 0, clamp(0.45 + wl * 0.25, 0.45, 1.6), this.clock % 3600);
    gl.uniform3f(u.uEye, cam.ex, cam.ey, cam.ez); gl.uniform1f(u.uNearR, R);
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.cropTex); gl.uniform1i(u.uLeaf, 8); gl.activeTexture(gl.TEXTURE0);
    const soft = this.painterly && !!this.sceneMS; gl.uniform1f(u.uCover, soft ? 1 : 0);
    if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.CULL_FACE);
    let calls = 0;
    this.tufts.forEach((t, i) => { const d = this.tuftData[i]; if (d.n) { drawInstanced(gl, t, d); calls++; this.stats.propTris += t.count / 3 * d.n; } });
    drawInstanced(gl, this.cropBlock, this.cropOne, false); this.stats.propTris += this.cropBlock.count / 3;
    if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE);
    return calls + 1;
  }
  /** the ground in square tiles, so that only those in the view are drawn */
  private tiles: { at: number; n: number; x: number; y: number; z: number; r: number }[] = [];
  private drawGround(m: Float32Array): number {
    const gl = this.gl, sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]), size = this.terrainMesh.indexType === gl.UNSIGNED_INT ? 4 : 2;
    let calls = 0, at = -1, n = 0;
    const flush = () => { if (n) { gl.drawElements(gl.TRIANGLES, n, this.terrainMesh.indexType, at * size); calls++; } n = 0; };
    for (const t of this.tiles) {
      const w = m[3] * t.x + m[7] * t.y + m[11] * t.z + m[15];
      if (w < -t.r || Math.abs(m[0] * t.x + m[4] * t.y + m[8] * t.z + m[12]) > w + t.r * (sx + 1) || Math.abs(m[1] * t.x + m[5] * t.y + m[9] * t.z + m[13]) > w + t.r * (sy + 1)) continue;
      if (n && at + n === t.at) n += t.n; else { flush(); at = t.at; n = t.n; }
    }
    flush();
    return calls;
  }
  private initShadowMap() {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    const T = gl.TEXTURE_2D_ARRAY; // layer 0: the whole view; layer 1: the ground close to the camera, much sharper
    gl.bindTexture(T, tex);
    gl.texStorage3D(T, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 2);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, 0, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (ok) { this.shadowFB = fb; this.shadowTex = tex; }
    else console.warn('Shadow map unavailable; rendering without real-time shadows.');
  }

  /** (re)create the multisampled scene buffer and its resolve texture */
  private ensureSceneFB(w: number, h: number) {
    if (this.fbW === w && this.fbH === h && this.sceneFB) return;
    const gl = this.gl;
    for (const f of [this.sceneFB, this.sceneMS]) if (f) gl.deleteFramebuffer(f);
    for (const r of [this.msColor, this.msDepth, this.resolveDepth]) if (r) gl.deleteRenderbuffer(r);
    if (this.sceneTex) gl.deleteTexture(this.sceneTex);
    this.fbW = w; this.fbH = h;
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    this.sceneTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.sceneFB = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sceneTex, 0);
    this.resolveDepth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.resolveDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.resolveDepth);
    let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.sceneMS = null;
    if (ok && this.samples > 1) {
      const ms = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      this.msColor = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msColor);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msColor);
      this.msDepth = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msDepth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msDepth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.sceneMS = ms;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) { console.warn('Post-processing unavailable; drawing directly.'); this.painterly = false; }
  }

  // ---- ground textures (dust and gravel) and the map of where the gravel lies ----
  private groundTex: { dust: WebGLTexture; gravel: WebGLTexture; mask: WebGLTexture; dustMean: number[]; gravelMean: number[] } | null = null;
  private initGroundTextures() {
    const gl = this.gl, t = this.world.terrain;
    // how stony the ground is, per terrain cell (steep slopes are added in the shader)
    const ROCK: Partial<Record<Ground, number>> = { [Ground.Scree]: 1, [Ground.Cliff]: 1, [Ground.Gravel]: 0.9, [Ground.Ford]: 0.75, [Ground.Nullah]: 0.8, [Ground.Karez]: 0.5, [Ground.Scrub]: 0.35, [Ground.Dirt]: 0.12, [Ground.Forest]: 0.2 };
    const m = new Uint8Array(t.nx * t.nz);
    for (let i = 0; i < m.length; i++) m[i] = Math.round((ROCK[t.ground[i] as Ground] ?? 0) * 255);
    const mask = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, mask);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, t.nx, t.nz, 0, gl.RED, gl.UNSIGNED_BYTE, m);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const load = (url: string, done: (tex: WebGLTexture, mean: number[]) => void) => this.loadDetail(url, done);
    let dust: [WebGLTexture, number[]] | null = null, gravel: [WebGLTexture, number[]] | null = null;
    const ready = () => { if (dust && gravel) this.groundTex = { dust: dust[0], gravel: gravel[0], mask, dustMean: dust[1], gravelMean: gravel[1] }; };
    load(dustUrl, (tx, mn) => { dust = [tx, mn]; ready(); });
    load(gravelUrl, (tx, mn) => { gravel = [tx, mn]; ready(); });
    load(plasterUrl, (tx, mn) => { this.detTex.plaster = { tex: tx, mean: mn, scale: 3.2, gain: 1.6 }; });
    load(rockUrl, (tx, mn) => { this.detTex.rock = { tex: tx, mean: mn, scale: 2.2, gain: 1.3 }; });
  }
  /** a repeating photographic texture with mipmaps, and its mean colour (so shaders can use it as grain round 1.0) */
  private loadDetail(url: string, done: (tex: WebGLTexture, mean: number[]) => void) {
    const gl = this.gl;
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        // its mean colour, so the shader can use it as grain round 1.0
        const cv = document.createElement('canvas'); cv.width = cv.height = 32;
        const g = cv.getContext('2d')!; g.drawImage(img, 0, 0, 32, 32);
        const px = g.getImageData(0, 0, 32, 32).data, mean = [0, 0, 0];
        for (let i = 0; i < px.length; i += 4) { mean[0] += px[i]; mean[1] += px[i + 1]; mean[2] += px[i + 2]; }
        done(tex, mean.map(v => v / (px.length / 4) / 255));
      };
      img.src = url;
    }
  }

  private aimMap(out: Float32Array, tx: number, tz: number, yaw: number, half: number) {
    // centre a little ahead of the target, toward where the camera looks
    const cx = tx - Math.sin(yaw) * half * 0.35, cz = tz - Math.cos(yaw) * half * 0.35;
    const cy = this.world.terrain.heightAt(tx, tz);
    // snap to shadow texels along the light's axes to stop shimmering
    const view = mat4();
    lookAt(view, cx + SUN[0] * 1500, cy + SUN[1] * 1500, cz + SUN[2] * 1500, cx, cy, cz);
    const texel = (half * 2) / SHADOW_SIZE;
    view[12] = Math.round(view[12] / texel) * texel; view[13] = Math.round(view[13] / texel) * texel;
    const proj = mat4();
    ortho(proj, -half, half, -half, half, 900, 2400);
    multiply(out, proj, view);
  }

  private setLit(u: U, vp: Float32Array, cam: Eye) {
    const gl = this.gl; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uSun, SUN[0], SUN[1], SUN[2]); gl.uniform3f(u.uCam, cam.ex, cam.ey, cam.ez);
    gl.uniform3fv(u.uSunCol, LOOK.sunCol); gl.uniform3fv(u.uSkyCol, LOOK.skyCol); gl.uniform3fv(u.uGndCol, LOOK.gndCol); gl.uniform3fv(u.uFogSun, LOOK.fogSun); gl.uniform3fv(u.uFogAway, LOOK.fogAway); gl.uniform1f(u.uFogDen, LOOK.fogDen); gl.uniform1f(u.uHazeY, LOOK.hazeY);
    gl.uniformMatrix4fv(u.uLightVP, false, this.lightVP); gl.uniformMatrix4fv(u.uLightNear, false, this.nearVP); gl.uniform1i(u.uShadow, 1); gl.uniform1f(u.uTexel, 1 / SHADOW_SIZE);
    gl.uniform1f(u.uShadowOn, this.shadowFB && this.quality === 'high' ? this.nearOn ? 2 : 1 : 0);
    if (u.uLamp) { gl.uniform4fv(u.uLamp, this.lampU); gl.uniform1fv(u.uLampPow, this.lampPow); }
  }
  private view = { px: 1 };
  /** `near`: your own arms and weapon; otherwise all the other men, each in as much detail as he needs */
  private drawLimbs(near: boolean) { const B = this.bodies; for (const [M, D] of near ? [[this.limbsFine, B.hand]] as const : [[this.limbs, B.data], [this.limbsFine, B.fine]] as const) M.forEach((m, k) => { if (D[k].n) { drawInstanced(this.gl, m, D[k], true); this.stats.limbTris += m.count / 3 * D[k].n; } }); }
  private shadowPass(cam: Eye) {
    const gl = this.gl; if (!this.shadowFB) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB); gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    for (let near = 0; near < (this.nearOn ? 2 : 1); near++) {
      const vp = near ? this.nearVP : this.lightVP; gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.shadowTex, 0, near); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depthTerrain); gl.uniformMatrix4fv(this.dT.uVP, false, vp); gl.uniform1f(this.dT.uLower, 0); gl.bindVertexArray(this.terrainMesh.vao); this.drawGround(vp);
      gl.useProgram(this.depthProp); gl.uniformMatrix4fv(this.dP.uVP, false, vp); for (const p of this.props) if (p.data.n) { const s = this.seeProp(p, vp, 0); if (s.n) drawInstanced(gl, p.mesh, s, true); }
      this.drawTrees(cam, vp); gl.useProgram(this.depthLimb); gl.uniformMatrix4fv(this.dB.uVP, false, vp); this.drawLimbs(false);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** `aim`: the ground looked at through a glass, where the wide shadow map is laid; `v`: how the picture is finished */
  render(cam: Eye, w: Game, v: View, aim: { x: number; z: number } | null, dt: number) {
    const gl = this.gl, t = this.world.terrain; this.clock += dt; if (t.version !== this.boxVer) this.fillBoxes(); if (w.map !== this.furnished) this.furnish(w.map); this.stats.propTris = this.stats.limbTris = 0;
    const dpr = (this.quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)) * this.sharp, cw = Math.max(1, Math.floor(this.canvas.clientWidth * dpr)), ch = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    const e = w.me.eye(); this.gust = w.windAt({ x: e.x, y: e.y + 2, z: e.z }); this.view.px = cam.proj[5] * ch / 2 * 1.9;
    LOOK = LOOKS[v.nv ? w.setup.light === 'day' ? 'day' : 'nv' : w.setup.light];
    // lamps and the fire: the nearest few that matter, stronger to the tubes than to the eye
    const day = w.setup.light === 'day'; this.lampPow.fill(0); w.map.lamps.slice(0, LAMPS).forEach((l, i) => { const f = l.fire ? 0.82 + 0.12 * Math.sin(this.clock * 11) + 0.08 * Math.sin(this.clock * 17.3 + 1) : 1; this.lampU.set([l.x, t.heightAt(l.x, l.z) + l.up + (l.fire ? 0.5 : 0), l.z, l.reach], i * 4); this.lampPow[i] = l.power * f * (day ? 0.15 : v.nv ? 0.34 : 1); });
    // the light of a truck's headlamps on the road before it, in a slot the fort's lamps leave free
    { const i = w.map.lamps.length, tr = w.trucks.find(q => q.lights); if (tr && !day && i < LAMPS - 1) { const p = tr.out(0, 1.6, 9); this.lampU.set([p.x, p.y, p.z, 22], i * 4); this.lampPow[i] = v.nv ? 0.9 : 2.2; } }
    const flash = this.puffs.flash; if (flash && !day) { const i = LAMPS - 1; this.lampU.set([flash.x, flash.y, flash.z, 14], i * 4); this.lampPow[i] = flash.k * (v.nv ? 0.8 : 1.6); }
    this.nearOn = !aim; const yaw = cam.yaw + Math.PI; if (aim) this.aimMap(this.lightVP, aim.x, aim.z, yaw, 90); else { this.aimMap(this.lightVP, cam.ex, cam.ez, yaw, 170); this.aimMap(this.nearVP, cam.ex, cam.ez, yaw, 26); }
    if (this.quality === 'high') this.shadowPass(cam); this.ensureSceneFB(cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneMS ?? this.sceneFB); gl.viewport(0, 0, cw, ch); gl.clearColor(LOOK.fogAway[0], LOOK.fogAway[1], LOOK.fogAway[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.shadowTex); gl.activeTexture(gl.TEXTURE0);
    invert(this.invVP, cam.vp); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(this.progSky); this.setLit(this.uS, cam.vp, cam); gl.uniformMatrix4fv(this.uS.uInvVP, false, this.invVP); gl.uniform3fv(this.uS.uZen, LOOK.zen); gl.uniform1f(this.uS.uOvercast, 0); gl.uniform1f(this.uS.uCloud, LOOK.cloud); gl.uniform1f(this.uS.uStars, w.setup.light === 'night' ? v.nv ? 1.6 : 1 : 0);
    gl.bindVertexArray(this.emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    // the ground
    gl.useProgram(this.progTerrain); this.setLit(this.uT, cam.vp, cam); gl.uniform4f(this.uT.uBounds, t.minX, t.minZ, -t.minX, -t.minZ); gl.uniform1f(this.uT.uLower, 0); gl.uniform3f(this.uT.uSeenK, 0, 0, 0); gl.uniform1i(this.uT.uSeen, 9);
    const gt = this.groundTex; gl.uniform1f(this.uT.uTex, gt ? 1 : 0); gl.uniform1i(this.uT.uDust, 3); gl.uniform1i(this.uT.uGravel, 4); gl.uniform1i(this.uT.uMask, 5); gl.uniform1i(this.uT.uRock, 7); gl.uniform1f(this.uT.uRockOn, 0);
    if (gt) { for (const [n, x] of [[3, gt.dust], [4, gt.gravel], [5, gt.mask]] as const) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); } gl.uniform3fv(this.uT.uDustMean, gt.dustMean); gl.uniform3fv(this.uT.uGravelMean, gt.gravelMean); const rk = this.detTex.rock; if (rk) { gl.uniform1f(this.uT.uRockOn, 1); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, rk.tex); gl.uniform3fv(this.uT.uRockMean, rk.mean); } gl.activeTexture(gl.TEXTURE0); }
    gl.bindVertexArray(this.terrainMesh.vao); this.drawGround(cam.vp);
    if (this.backdropMesh) { gl.uniform1f(this.uT.uLower, 1.2); gl.bindVertexArray(this.backdropMesh.vao); gl.drawElements(gl.TRIANGLES, this.backdropMesh.count, this.backdropMesh.indexType, 0); }
    // walls, houses, rocks, trees, crops, grass
    gl.useProgram(this.progProp); this.setLit(this.uP, cam.vp, cam); gl.uniform1f(this.uP.uAlpha, 1); gl.uniform1i(this.uP.uDet, 6);
    const det = (k?: 'plaster' | 'rock') => { const d = k && this.detTex[k]; gl.uniform1f(this.uP.uDetOn, d ? 1 : 0); if (d) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, d.tex); gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(this.uP.uDetMean, d.mean); gl.uniform1f(this.uP.uDetScale, d.scale); gl.uniform1f(this.uP.uDetGain, d.gain); } };
    for (const p of this.props) if (p.data.n) { const s = this.seeProp(p, cam.vp, 1.2); if (s.n) { det(p.det); drawInstanced(gl, p.mesh, s, true); } }
    if (this.quality !== 'low') { this.strew(cam.ex, cam.ez, cam.vp); det('rock'); if (this.pebbleData.n) drawInstanced(gl, this.pebble, this.pebbleData, true); }
    this.drawTrees(cam); this.drawCrops(cam); gl.disable(gl.CULL_FACE);
    if (this.quality !== 'low' && this.grassData.n) { const g = this.gust, L = Math.hypot(g.x, g.z) || 1; gl.useProgram(this.progGrass); this.setLit(this.uG, cam.vp, cam); gl.uniform4f(this.uG.uWind, g.x / L, g.z / L, clamp(L / 6, 0.1, 1.6), this.clock % 3600); gl.uniform1f(this.uG.uReach, this.grassReach); this.stats.grass = this.grassData.n; if (this.grassFresh) drawInstanced(gl, this.grass, this.grassData, true); else { gl.bindVertexArray(this.grass.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.grass.count, this.grass.indexType, 0, this.grassData.n); } }
    // the men
    gl.useProgram(this.progLimb); this.setLit(this.uB, cam.vp, cam); this.drawLimbs(false);
    // smoke, dust, fire, tracers
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.progPoint); this.setLit(this.uPt, cam.vp, cam); gl.uniform1f(this.uPt.uScale, ch * cam.proj[5] / 2); gl.bindVertexArray(this.pointVAO); gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf); gl.depthMask(false);
    const n = this.puffs.gather(cam, w); if (n) { gl.bufferData(gl.ARRAY_BUFFER, this.puffs.out.subarray(0, n * 8), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    // your own hands and rifle, with their own depth so they never sink into a wall
    if (this.bodies.hand.some(d => d.n)) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.progLimb); this.setLit(this.uB, cam.handVP, cam); gl.uniform1f(this.uB.uShadowOn, 0); this.drawLimbs(true); }
    gl.enable(gl.CULL_FACE);
    if (this.sceneMS) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.sceneMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sceneFB); gl.blitFramebuffer(0, 0, cw, ch, 0, 0, cw, ch, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(this.progPost); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.uniform1i(this.uPo.uTex, 0); gl.uniform2f(this.uPo.uRes, cw, ch);
    gl.uniform1f(this.uPo.uNV, v.nv ? 1 : 0); gl.uniform1f(this.uPo.uTime, this.clock % 100); gl.uniform1f(this.uPo.uHurt, v.hurt); gl.uniform1f(this.uPo.uScoped, v.scoped ? 1 : 0); gl.uniform1f(this.uPo.uDead, v.dead); gl.bindVertexArray(this.emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }
}
