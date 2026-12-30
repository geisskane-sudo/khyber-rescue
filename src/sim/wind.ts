// The wind over the hills: one general wind that gusts and veers, stronger on crests, weaker in hollows, stronger higher
// above the ground. A bullet feels it all the way along its flight, so the wind at the target can differ from yours.
import type { Terrain } from '../terrain/terrain';
import { clamp } from '../core/math';

const CELL = 32;
export class Wind {
  private ex: Float32Array; private gx: number; private gz: number;
  /** speed m/s in the open, and the way it blows TOWARDS (yaw) */
  constructor(private t: Terrain, public speed: number, public dir: number) {
    this.gx = Math.ceil(t.width / CELL) + 1; this.gz = Math.ceil(t.depth / CELL) + 1; this.ex = new Float32Array(this.gx * this.gz);
    for (let j = 0; j < this.gz; j++) for (let i = 0; i < this.gx; i++) {
      const x = t.minX + i * CELL, z = t.minZ + j * CELL; let m = 0;
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = k % 2 ? 90 : 170; m += t.heightAt(x + Math.sin(a) * r, z + Math.cos(a) * r) / 12; }
      this.ex[j * this.gx + i] = clamp(0.8 + (t.heightAt(x, z) - m) / 70, 0.4, 1.5);
    }
  }
  private open(x: number, z: number) {
    const u = clamp((x - this.t.minX) / CELL, 0, this.gx - 1.001), v = clamp((z - this.t.minZ) / CELL, 0, this.gz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.gx + i, e = this.ex;
    return (e[k] * (1 - a) + e[k + 1] * a) * (1 - b) + (e[k + this.gx] * (1 - a) + e[k + this.gx + 1] * a) * b;
  }
  at(x: number, z: number, up: number, time: number): { x: number; z: number } {
    const along = x * Math.sin(this.dir) + z * Math.cos(this.dir), p = time * 0.32 - along * 0.012;
    const gust = 1 + 0.2 * Math.sin(p) + 0.12 * Math.sin(p * 2.3 + 1.7) + 0.06 * Math.sin(p * 5.1);
    const a = this.dir + 0.16 * Math.sin(time * 0.071 + x * 0.004) + 0.07 * Math.sin(time * 0.23 + 2), s = this.speed * gust * this.open(x, z) * clamp(0.78 + up * 0.03, 0.7, 1.25);
    return { x: Math.sin(a) * s, z: Math.cos(a) * s };
  }
}
