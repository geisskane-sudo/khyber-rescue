// Smoke, dust, sparks, flames and tracer: soft points that drift on the same wind the bullets fly through.
import type { Terrain } from '../terrain/terrain';
import type { World } from '../sim/world';
import type { Eye } from './eye';
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s0: number; s1: number; r: number; g: number; b: number; a: number; glow: boolean; drift: number; seed: number }
export class Puffs {
  list: Puff[] = []; out = new Float32Array(4000 * 8); flash: { x: number; y: number; z: number; k: number } | null = null; private fireT = 0; private wispT = 0; private seed = 0;
  constructor(private t: Terrain) {}
  add(p: Partial<Puff> & { x: number; y: number; z: number }) { if (this.list.length < 1500) this.list.push({ vx: 0, vy: 0, vz: 0, t: 0, life: 1, s0: 0.2, s1: 1, r: 0.7, g: 0.6, b: 0.5, a: 0.5, glow: false, drift: 1, seed: this.seed++ % 97, ...p }); }
  dust(x: number, y: number, z: number, k: number) { for (let i = 0; i < 7; i++) this.add({ x, y: y + 0.05, z, vx: (Math.random() - 0.5) * 1.2, vy: (0.8 + Math.random() * 2.2) * k, vz: (Math.random() - 0.5) * 1.2, life: 1.2 + Math.random() * 1.6, s0: 0.15 * k, s1: (0.9 + Math.random() * 1.1) * k, r: 0.8, g: 0.7, b: 0.55, a: 0.5 }); }
  spark(x: number, y: number, z: number) { this.dust(x, y, z, 0.5); for (let i = 0; i < 5; i++) this.add({ x, y, z, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 5, life: 0.12 + Math.random() * 0.2, s0: 0.05, s1: 0.02, r: 1, g: 0.75, b: 0.35, a: 0.9, glow: true, drift: 0 }); }
  shot(x: number, y: number, z: number, hushed: boolean) { this.flash = { x, y, z, k: hushed ? 0.15 : 1 }; if (!hushed) this.add({ x, y, z, life: 0.06, s0: 0.5, s1: 0.8, r: 1, g: 0.8, b: 0.45, a: 0.95, glow: true, drift: 0 }); for (let i = 0; i < 2; i++) this.add({ x, y, z, vy: 0.3, life: 0.7 + Math.random() * 0.5, s0: 0.1, s1: 0.9, r: 0.7, g: 0.7, b: 0.72, a: hushed ? 0.12 : 0.25 }); }
  blood(x: number, y: number, z: number) { for (let i = 0; i < 4; i++) this.add({ x, y, z, vx: (Math.random() - 0.5) * 1.5, vy: Math.random(), vz: (Math.random() - 0.5) * 1.5, life: 0.35 + Math.random() * 0.25, s0: 0.08, s1: 0.4, r: 0.35, g: 0.08, b: 0.06, a: 0.55 }); }
  update(w: World, dt: number, look: { x: number; z: number }) {
    if (this.flash && (this.flash.k -= dt * 14) <= 0) this.flash = null;
    for (const p of this.list) {
      p.t += dt; const v = p.drift ? w.wind.at(p.x, p.z, p.y - this.t.heightAt(p.x, p.z), w.time) : { x: 0, z: 0 }, k = p.drift ? 1 - Math.exp(-dt * 2.2) : 0;
      p.vx += (v.x * p.drift - p.vx) * k; p.vz += (v.z * p.drift - p.vz) * k; if (p.drift) p.vy *= 1 - Math.min(1, dt * 1.6); else p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    this.list = this.list.filter(p => p.t < p.life);
    // the fire in the yard: flames, and a column of smoke that shows which way the wind lies there
    this.fireT += dt; const f = w.map.lamps.find(l => l.fire); if (f && this.fireT > 0.05) { this.fireT = 0; const y = this.t.heightAt(f.x, f.z); this.add({ x: f.x + (Math.random() - 0.5) * 0.4, y: y + 0.25, z: f.z + (Math.random() - 0.5) * 0.4, vy: 1.4, life: 0.35 + Math.random() * 0.25, s0: 0.5, s1: 0.12, r: 1, g: 0.55, b: 0.18, a: 0.75, glow: true, drift: 0.25 }); if (Math.random() < 0.3) this.add({ x: f.x, y: y + 1, z: f.z, vy: 2.6, life: 7 + Math.random() * 4, s0: 0.5, s1: 4.5, r: 0.6, g: 0.58, b: 0.56, a: 0.2 }); }
    // wisps of dust running over the ground, near you and where you look
    this.wispT += dt; const s = w.wind.speed; if (this.wispT > 2.2 / s) { this.wispT = 0; const me = w.me, near = Math.random() < 0.5, x = (near ? me.x : look.x) + (Math.random() - 0.5) * 70, z = (near ? me.z : look.z) + (Math.random() - 0.5) * 70; if (this.t.inBounds(x, z, 4)) this.add({ x, y: this.t.heightAt(x, z) + 0.25, z, vy: 0.1, life: 3 + Math.random() * 2, s0: 0.5, s1: 3, r: 0.8, g: 0.7, b: 0.55, a: 0.05 + s * 0.012 }); }
  }
  gather(cam: Eye, w: World): number {
    const o = this.out, L: { d: number; p: Puff }[] = []; for (const p of this.list) L.push({ d: (p.x - cam.ex) ** 2 + (p.z - cam.ez) ** 2, p }); L.sort((a, b) => b.d - a.d);
    let n = 0; const put = (x: number, y: number, z: number, s: number, r: number, g: number, b: number, a: number, seed: number) => { if (n < 4000) { o.set([x, y, z, s, r + seed * 4, g, b, a], n * 8); n++; } };
    for (const { d, p } of L) { const k = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k); let a = p.a * (p.glow ? 1 - k * 0.6 : Math.min(1, k * 8) * (1 - k)); if (!p.glow) a *= Math.min(1, Math.sqrt(d) / (s * 1.5 + 0.4)); put(p.x, p.y, p.z, s, p.r, p.g, p.b, p.glow ? 2 + Math.min(0.99, a) : a, p.seed); }
    for (const b of w.bullets) if (b.tracer) for (let i = 0; i < 5; i++) put(b.x - b.vx * i * 0.0011, b.y - b.vy * i * 0.0011, b.z - b.vz * i * 0.0011, 0.14, 0.6, 1, 0.45, 2.9 - i * 0.12, 0);
    for (const l of w.map.lamps) if (!l.fire) put(l.x, this.t.heightAt(l.x, l.z) + l.up, l.z, 0.34, 1, 0.82, 0.5, 2.95, 1);
    return n;
  }
}
