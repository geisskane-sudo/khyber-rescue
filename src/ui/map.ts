// The paper map: contours, tracks, water and names, and a pencil. It does not show where you are; that is what the
// compass, the shape of the hills and the pencil are for.
import type { Compound, Drop } from '../map/compound';
import { Ground } from '../terrain/terrain';
import { valleyCenter, trackX, PATHS } from '../map/khyberMap';
import { bearing, three } from './bearing';
import { clamp } from '../core/math';

const PX = 2; // drawn at 2 px to the metre
export class PaperMap {
  private sheet: HTMLCanvasElement; private g: CanvasRenderingContext2D; lines: { x0: number; z0: number; x1: number; z1: number }[] = []; marks: { x: number; z: number }[] = []; private drag: { x0: number; z0: number; x1: number; z1: number } | null = null;
  private zoom = 1; private cx = 0; private cz = 0; open = false; private pan: { x: number; y: number; cx: number; cz: number } | null = null;
  constructor(private cv: HTMLCanvasElement, private m: Compound, public drop: Drop) {
    this.g = cv.getContext('2d')!; this.sheet = this.draw();
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { const p = this.at(e); if (e.button === 0) this.drag = { x0: p.x, z0: p.z, x1: p.x, z1: p.z }; else if (e.button === 2) this.mark(p, 14 / this.zoom); else this.pan = { x: e.clientX, y: e.clientY, cx: this.cx, cz: this.cz }; this.paint(); });
    cv.addEventListener('mousemove', e => { if (this.pan) { const s = this.scale(); this.cx = this.pan.cx - (e.clientX - this.pan.x) / s; this.cz = this.pan.cz - (e.clientY - this.pan.y) / s; this.hold(); } if (this.drag) { const p = this.at(e); this.drag.x1 = p.x; this.drag.z1 = p.z; } if (this.drag || this.pan) this.paint(); });
    // fingers: one draws a line, a tap marks a spot, two zoom and move
    const F = new Map<number, { x: number; y: number }>(); let was: { g: number; x: number; y: number } | null = null, many = false;
    const both = () => { const [a, b] = [...F.values()], r = cv.getBoundingClientRect(); return { g: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2 }; };
    cv.addEventListener('touchstart', e => { e.preventDefault(); for (const q of e.changedTouches) F.set(q.identifier, { x: q.clientX, y: q.clientY }); if (F.size === 1) { const p = this.at(e.changedTouches[0]); this.drag = { x0: p.x, z0: p.z, x1: p.x, z1: p.z }; many = false; } else { this.drag = null; many = true; was = F.size === 2 ? both() : null; } this.paint(); }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (const q of e.changedTouches) if (F.has(q.identifier)) F.set(q.identifier, { x: q.clientX, y: q.clientY }); if (this.drag) { const p = this.at(e.changedTouches[0]); this.drag.x1 = p.x; this.drag.z1 = p.z; } else if (F.size === 2 && was) { const n = both(), s0 = this.scale(), mx = was.x / s0 + this.cx, mz = was.y / s0 + this.cz; this.zoom = clamp(this.zoom * n.g / Math.max(1, was.g), 1, 6); const s1 = this.scale(); this.cx = mx - n.x / s1; this.cz = mz - n.y / s1; this.hold(); was = n; } this.paint(); }, { passive: false });
    const lift = (e: TouchEvent) => { e.preventDefault(); for (const q of e.changedTouches) F.delete(q.identifier); was = null; const d = this.drag; if (d && !many && !F.size) { const px = Math.hypot(d.x1 - d.x0, d.z1 - d.z0) * this.scale(); if (px < 10) { this.drag = null; this.mark({ x: d.x0, z: d.z0 }, 22 / this.scale()); } else { this.lines.push(d); if (this.lines.length > 6) this.lines.shift(); } } this.drag = null; this.paint(); };
    cv.addEventListener('touchend', lift, { passive: false }); cv.addEventListener('touchcancel', lift, { passive: false });
    window.addEventListener('mouseup', () => { if (this.drag && Math.hypot(this.drag.x1 - this.drag.x0, this.drag.z1 - this.drag.z0) > 8) { this.lines.push(this.drag); if (this.lines.length > 6) this.lines.shift(); } this.drag = null; this.pan = null; if (this.open) this.paint(); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = this.at(e); this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.25 : 0.8), 1, 5); const q = this.at(e); this.cx += p.x - q.x; this.cz += p.z - q.z; this.hold(); this.paint(); }, { passive: false });
  }
  private mark(p: { x: number; z: number }, near: number) { const i = this.marks.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) < near); if (i >= 0) this.marks.splice(i, 1); else this.marks.push(p); }
  clear() { this.lines = []; this.marks = []; this.paint(); }
  private scale() { const t = this.m.terrain; return Math.min(this.cv.clientWidth / t.width, this.cv.clientHeight / t.depth) * this.zoom; }
  private hold() { const t = this.m.terrain, k = 1 - 1 / this.zoom; this.cx = clamp(this.cx, -t.width / 2 * k, t.width / 2 * k); this.cz = clamp(this.cz, -t.depth / 2 * k, t.depth / 2 * k); }
  private at(e: { clientX: number; clientY: number }) { const r = this.cv.getBoundingClientRect(), s = this.scale(); return { x: (e.clientX - r.left - r.width / 2) / s + this.cx, z: (e.clientY - r.top - r.height / 2) / s + this.cz }; }
  private draw(): HTMLCanvasElement {
    const t = this.m.terrain, c = document.createElement('canvas'), W = c.width = t.width * PX, H = c.height = t.depth * PX, g = c.getContext('2d')!, { nx, nz, res } = t, h = t.heights, X = (x: number) => (x - t.minX) * PX, Z = (z: number) => (z - t.minZ) * PX;
    // paper, with the hills lightly shaded from the north-west
    const im = document.createElement('canvas'); im.width = nx; im.height = nz; const ig = im.getContext('2d')!, d = ig.createImageData(nx, nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = h[j * nx + Math.min(nx - 1, i + 1)] - h[j * nx + Math.max(0, i - 1)], b = h[Math.min(nz - 1, j + 1) * nx + i] - h[Math.max(0, j - 1) * nx + i], s = clamp((a + b) / 16, -1, 1), k = j * nx + i, q = t.ground[k], field = q === Ground.Field || q === Ground.Green || q === Ground.Crop || q === Ground.Ploughed, o = k * 4; d.data[o] = 236 + s * 17 - (field ? 22 : 0); d.data[o + 1] = 231 + s * 18 - (field ? 6 : 0); d.data[o + 2] = 211 + s * 20 - (field ? 28 : 0); d.data[o + 3] = 255; }
    ig.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(im, -PX * res / 2, -PX * res / 2, W + PX * res, H + PX * res);
    // contours every 10 m, a heavier one each 50
    const sm = new Float32Array(h.length); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let s = 0, n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = i + u, b = j + v; if (a >= 0 && b >= 0 && a < nx && b < nz) { s += h[b * nx + a]; n++; } } sm[j * nx + i] = s / n; }
    let top = 0; for (const v of sm) top = Math.max(top, v); g.lineCap = 'round';
    for (let L = 10; L < top; L += 10) {
      g.beginPath(); for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = sm[j * nx + i] - L, b = sm[j * nx + i + 1] - L, e = sm[(j + 1) * nx + i + 1] - L, f = sm[(j + 1) * nx + i] - L, P: number[] = [], x = i * res * PX, y = j * res * PX, R = res * PX;
        if (a > 0 !== b > 0) P.push(x + R * a / (a - b), y); if (b > 0 !== e > 0) P.push(x + R, y + R * b / (b - e)); if (e > 0 !== f > 0) P.push(x + R * f / (f - e), y + R); if (f > 0 !== a > 0) P.push(x, y + R * a / (a - f));
        for (let k = 0; k + 3 < P.length; k += 4) { g.moveTo(P[k], P[k + 1]); g.lineTo(P[k + 2], P[k + 3]); }
      }
      const big = L % 50 === 0; g.strokeStyle = big ? 'rgba(146,84,42,.85)' : 'rgba(166,106,62,.42)'; g.lineWidth = big ? 2.2 : 1.1; g.stroke();
      if (big) { g.fillStyle = '#8a4a22'; g.font = '600 23px "Saira Semi Condensed", sans-serif'; let last = -1e9; for (let j = 14; j < nz - 14; j += 7) for (let i = 14; i < nx - 14; i++) if (sm[j * nx + i] > L !== sm[j * nx + i + 1] > L && i * 7 + j * 13 - last > 900) { last = i * 7 + j * 13; g.fillText(String(L), i * res * PX - 12, j * res * PX + 6); break; } }
    }
    // the stream, tracks and buildings
    g.strokeStyle = '#3f7fa8'; g.lineWidth = 4; g.beginPath(); for (let z = t.minZ; z <= -t.minZ; z += 8) { let b = 1e9, bx = 0; for (let x = valleyCenter(z) - 60; x < valleyCenter(z) + 40; x += 4) { const y = t.heightAt(x, z); if (y < b) { b = y; bx = x; } } z === t.minZ ? g.moveTo(X(bx), Z(z)) : g.lineTo(X(bx), Z(z)); } g.stroke();
    const way = (P: { x: number; z: number }[], w: number, dash: number[]) => { g.strokeStyle = '#5b442e'; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.stroke(); g.setLineDash([]); };
    const road = []; for (let z = t.minZ; z <= -t.minZ; z += 8) road.push({ x: trackX(z), z }); way(road, 5, []); for (const p of PATHS) way(p, 4, [12, 9]);
    for (const b of t.boxes) { if (b.kind === 'rubble') continue; g.save(); g.translate(X(b.x), Z(b.z)); g.rotate(-b.yaw); g.fillStyle = b.kind === 'house' || b.kind === 'tower' ? '#2e2a26' : '#5a5048'; g.fillRect(-b.w / 2 * PX, -Math.max(b.d, 1.4) / 2 * PX, b.w * PX, Math.max(b.d, 1.4) * PX); g.restore(); }
    // the grid, 100 m squares
    g.strokeStyle = 'rgba(40,70,110,.28)'; g.lineWidth = 1; g.fillStyle = 'rgba(40,70,110,.95)'; g.font = '600 25px "Saira Semi Condensed", sans-serif';
    for (let x = t.minX; x <= -t.minX; x += 100) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); const n = String((x - t.minX) / 100 + 20); g.fillText(n, X(x) + 5, 26); g.fillText(n, X(x) + 5, H - 8); } for (let z = t.minZ; z <= -t.minZ; z += 100) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke(); const n = String(62 - (z - t.minZ) / 100); g.fillText(n, 6, Z(z) - 6); g.fillText(n, W - 36, Z(z) - 6); }
    const name = (s: string, x: number, z: number, big = false) => { g.font = `${big ? 600 : 500} ${big ? 38 : 30}px "Saira Semi Condensed", sans-serif`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(238,233,214,.85)'; g.strokeText(s, X(x), Z(z)); g.fillStyle = '#262320'; g.fillText(s, X(x), Z(z)); g.textAlign = 'left'; }, L = this.m.landmarks;
    name('Old Fort', L.fort.x + 4, L.fort.z - 32, true); name('The gorge', L.gorge.x + 62, L.gorge.z + 6); name('Long ridge', L.ridge.x + 70, L.ridge.z - 20, true); name('Hamlet', L.village.x + 62, L.village.z + 5); name('Gun Knoll', L.gunHill.x, L.gunHill.z - 28); name('Western heights', L.westHeights.x, L.westHeights.z + 42, true); name('The col', L.flankCol.x - 48, L.flankCol.z + 4); name('East crags', L.snipeEast.x + 30, L.snipeEast.z - 14);
    return c;
  }
  paint() {
    const c = this.cv, r = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r); if (!W || !H) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = this.g, t = this.m.terrain, s = this.scale() * r, X = (x: number) => W / 2 + (x - this.cx) * s, Z = (z: number) => H / 2 + (z - this.cz) * s; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ded8c0'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(this.sheet, X(t.minX), Z(t.minZ), t.width * s, t.depth * s);
    const f = 15 * r, text = (q: string, x: number, y: number, col: string) => { g.font = `600 ${f}px "Saira Semi Condensed", sans-serif`; g.lineWidth = 4 * r; g.strokeStyle = 'rgba(240,235,218,.95)'; g.strokeText(q, x, y); g.fillStyle = col; g.fillText(q, x, y); };
    const RED = '#a3211a', D = this.drop; g.strokeStyle = RED; g.lineWidth = 2.5 * r;
    { const x = X(D.at.x), y = Z(D.at.z), k = 8 * r; g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke(); text('Set down near here', x + 12 * r, y + 5 * r, RED); }
    { const x = X(D.rv.x), y = Z(D.rv.z); g.strokeStyle = RED; g.lineWidth = 2.5 * r; g.beginPath(); g.arc(x, y, 9 * r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 2 * r, 0, 7); g.stroke(); text('Way out', x - 26 * r, y - 14 * r, RED); }
    g.strokeStyle = '#22262e'; for (const l of [...this.lines, ...(this.drag ? [this.drag] : [])]) { const dx = l.x1 - l.x0, dz = l.z1 - l.z0; g.lineWidth = 2 * r; g.beginPath(); g.moveTo(X(l.x0), Z(l.z0)); g.lineTo(X(l.x1), Z(l.z1)); g.stroke(); g.beginPath(); g.arc(X(l.x0), Z(l.z0), 3 * r, 0, 7); g.stroke(); text(`${three(bearing(Math.atan2(dx, dz)))}°  ${Math.round(Math.hypot(dx, dz) / 5) * 5} m`, X(l.x1) + 8 * r, Z(l.z1) - 6 * r, '#22262e'); }
    for (const m of this.marks) { const x = X(m.x), y = Z(m.z), k = 6 * r; g.lineWidth = 2.4 * r; g.beginPath(); g.moveTo(x, y - k * 1.3); g.lineTo(x + k * 1.1, y + k * 0.8); g.lineTo(x - k * 1.1, y + k * 0.8); g.closePath(); g.stroke(); }
    // scale and north
    const q = 200 * s, x = W - Math.max(q, 130 * r) - 24 * r, y = H - 26 * r; g.fillStyle = 'rgba(240,235,218,.92)'; g.fillRect(x - 10 * r, y - 26 * r, Math.max(q, 130 * r) + 20 * r, 40 * r); g.strokeStyle = '#22262e'; g.lineWidth = 2 * r; g.beginPath(); g.moveTo(x, y - 5 * r); g.lineTo(x, y); g.lineTo(x + q, y); g.lineTo(x + q, y - 5 * r); g.stroke(); g.fillStyle = '#22262e'; g.font = `600 ${13 * r}px "Saira Semi Condensed", sans-serif`; g.fillText('200 m. North is up.', x, y - 10 * r);
  }
}
