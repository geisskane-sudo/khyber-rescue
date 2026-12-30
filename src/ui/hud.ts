// What is drawn over the picture: the sights, the compass in the hand, and a few lines of text. No arrows and no markers.
import type { World } from '../sim/world';
import { STANCES, type Man } from '../sim/man';
import type { Eye } from '../render/eye';
import { bearing, three } from './bearing';
import { clamp, angleDiff } from '../core/math';

const $ = (id: string) => document.getElementById(id)!;
export class Hud {
  private g: CanvasRenderingContext2D; private card = 0; private cardV = 0; private said = -1; compassUp = 0; compass = false; private taskT = 14; private windText = ''; private windT = 0; private shown = new Map<string, string>();
  constructor(private cv: HTMLCanvasElement) { this.g = cv.getContext('2d')!; }
  reset() { this.said = -1; this.taskT = 14; this.compass = false; this.windT = 0; $('says').innerHTML = ''; this.card = 0; }
  tasks() { this.taskT = this.taskT > 0 ? 0 : 12; }
  readWind(w: World) { const v = w.windAt(w.me.eye()), s = Math.hypot(v.x, v.z); this.windText = w.me.speed > 0.3 ? 'Stand still to read the wind.' : `Wind here ${s.toFixed(1)} m/s, from ${three(bearing(Math.atan2(-v.x, -v.z)))}°`; this.windT = 6; }
  private set(id: string, html: string) { if (this.shown.get(id) !== html) { this.shown.set(id, html); $(id).innerHTML = html; } }

  draw(w: World, eye: Eye, o: { mag: number; scoped: boolean; glass: boolean; nv: boolean }, dt: number) {
    const c = this.cv, r = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = this.g, me = w.me; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    if (o.scoped) this.sights(g, W, H, r, w, eye, o);
    if (!(o.scoped && document.documentElement.classList.contains('touch'))) this.drawCompass(g, W, H, r, w, dt); // (a small screen has no room for both)
    // text
    const hp = !me.alive ? 'Dead' : me.bleed ? `<b class="bad">${document.documentElement.classList.contains('touch') ? 'Bleeding' : 'Bleeding: press H'}</b>` : me.hp < 45 ? '<b class="bad">Badly hurt</b>' : me.hp < 80 ? 'Hurt' : 'Unhurt';
    this.set('me', `<h2>${me.name} <span>${me.title}</span></h2><p>${me.reloadT ? 'Reloading' : me.bandageT ? 'Bandaging' : w.cuffing ? 'Tying his hands' : `${me.mag} loaded, ${me.spare} magazine${me.spare === 1 ? '' : 's'}`}</p><p>${STANCES[me.stance]} · ${hp}</p>${!document.documentElement.classList.contains('touch') && w.cuffable() ? '<p>E to tie his hands</p>' : ''}`);
    const kin = w.ordered, all = kin.length === w.others.filter(m => m.alive).length, line1 = (m: Man) => {
      const d = Math.hypot(m.x - me.x, m.z - me.z), far = d < 8 ? '' : `, ${Math.round(d / 5) * 5} m off`, lead = m.order.lead;
      return !m.alive ? '<b class="bad">dead</b>' : `${m.order.kind === 'follow' ? lead && lead !== me ? `with ${lead.name}` : 'with you' : m.order.kind === 'move' ? 'moving' : 'holding'}${far}${m.free ? ', free to fire' : ''}${m.bleed || m.hp < 60 ? ', <b class="bad">hurt</b>' : ''}`; };
    this.set('other', `<h2><span>${!kin.length ? 'You are alone' : `Orders to ${all ? kin.length > 1 ? 'everyone' : kin[0].name : kin[0].name}`}</span></h2>${w.squad.map((m, i) => m === me ? '' : `<p data-man="${i}" class="${kin.includes(m) ? '' : 'dim'}"><b>${m.name}</b> ${m.title}: ${line1(m)}</p>`).join('')}${kin.length && !document.documentElement.classList.contains('touch') ? '<p class="keys-l">1 follow me, 2 hold, 3 go where I look, 4 free to fire, Q choose who</p>' : ''}`);
    this.taskT -= dt; $('tasks').classList.toggle('off', this.taskT <= 0); this.set('tasks', `<h2>Orders</h2>${w.tasks.map(t => `<p class="${t.done ? 'done' : ''}">${t.text}</p>`).join('')}`);
    this.windT -= dt; const call = w.call && w.time - w.call.t < 60 ? w.call : null; let line = this.windT > 0 ? this.windText : '';
    if (call && me.role === 'sniper' && !(o.scoped && document.documentElement.classList.contains('touch'))) line += `${line ? '<br>' : ''}Last call: ${Math.round(call.range)} m, up ${call.up.toFixed(1)}, ${Math.abs(call.wind) < 0.05 ? 'no wind' : `${Math.abs(call.wind).toFixed(1)} ${call.wind < 0 ? 'left' : 'right'}`}`; this.set('note', line);
    if (w.says.length && (w.says[w.says.length - 1] as { t: number }).t !== this.said) { const from = this.said; for (const s of w.says) if (s.t > from) { const p = document.createElement('p'); if (s.who) { const b = document.createElement('b'); b.textContent = s.who + ': '; p.append(b); } p.append(s.text); p.className = s.kind; $('says').append(p); setTimeout(() => p.classList.add('off'), 5200); setTimeout(() => p.remove(), 6000); } this.said = w.says[w.says.length - 1].t; while ($('says').children.length > 4) $('says').firstElementChild!.remove(); }
  }
  private sights(g: CanvasRenderingContext2D, W: number, H: number, r: number, w: World, eye: Eye, o: { mag: number; glass: boolean; nv: boolean }) {
    const me = w.me, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.475, mil = H / 2 / Math.tan(eye.fov / 2) * 0.001, small = me.role !== 'sniper' && !o.glass, Q = small ? R * 0.92 : R;
    g.fillStyle = '#020303'; g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, Q, 0, Math.PI * 2, true); g.fill('evenodd'); const sh = g.createRadialGradient(cx, cy, Q * 0.86, cx, cy, Q * 1.004); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.95)'); g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, Q * 1.004, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, Q, 0, 7); g.clip(); const dark = o.nv ? 'rgba(0,16,8,.92)' : w.setup.light === 'night' ? 'rgba(0,0,0,.95)' : 'rgba(12,12,12,.9)', lit = o.nv ? '#eafff0' : '#ff3b28'; g.strokeStyle = dark; g.fillStyle = dark;
    if (small) { // a bright dot, with marks below it for 300, 400 and 500 m
      g.lineWidth = 1.5 * r; for (const [a, b] of [[-R, -5 * mil], [5 * mil, R]]) { g.beginPath(); g.moveTo(cx + a, cy); g.lineTo(cx + b, cy); g.stroke(); } for (const [u, n] of [[1.4, 3], [2.5, 4], [3.9, 5]]) { const y = cy + u * mil; g.beginPath(); g.moveTo(cx - 1.4 * mil, y); g.lineTo(cx + 1.4 * mil, y); g.stroke(); if (mil > 2.4) { g.font = `600 ${11 * r}px "Saira Semi Condensed", sans-serif`; g.fillText(String(n), cx + 1.8 * mil, y + 4 * r); } }
      g.fillStyle = lit; g.beginPath(); g.arc(cx, cy, 2.6 * r, 0, 7); g.fill();
    } else {
      g.lineWidth = Math.max(1, 0.9 * r); g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx - 0.25 * mil, cy); g.moveTo(cx + 0.25 * mil, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy - 0.25 * mil); g.moveTo(cx, cy + 0.25 * mil); g.lineTo(cx, cy + R); g.stroke(); g.lineWidth = 4 * r; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 10.5 * mil, cy); g.lineTo(cx + s * R * 1.1, cy); g.stroke(); }
      g.lineWidth = Math.max(1, r); g.font = `600 ${clamp(mil * 0.75, 9 * r, 14 * r)}px "Saira Semi Condensed", sans-serif`; g.textBaseline = 'middle'; const half = mil > 7 * r; g.beginPath(); for (let i = half ? 1 : 2; i <= 24; i++) { const v = i / 2, big = i % 2 === 0, k = (big ? 0.28 : 0.15) * mil; for (const s of [-1, 1]) { if (v <= 10) { g.moveTo(cx + s * v * mil, cy - k); g.lineTo(cx + s * v * mil, cy + k); } if (s > 0 || v <= 5) { g.moveTo(cx - k, cy + s * v * mil); g.lineTo(cx + k, cy + s * v * mil); } } if (big && v % 2 === 0 && mil > 8 * r) { g.fillText(String(v), cx + 0.45 * mil, cy + v * mil); if (v <= 10) { g.textAlign = 'center'; g.fillText(String(v), cx - v * mil, cy + 0.75 * mil); g.fillText(String(v), cx + v * mil, cy + 0.75 * mil); g.textAlign = 'left'; } } } g.stroke();
      g.fillStyle = lit; g.beginPath(); g.arc(cx, cy, Math.max(1.3 * r, mil * 0.05), 0, 7); g.fill();
    }
    g.restore(); g.textBaseline = 'alphabetic'; g.fillStyle = '#e8e6da'; g.font = `600 ${17 * r}px "Saira Semi Condensed", sans-serif`; const L: string[] = [];
    if (document.documentElement.classList.contains('touch')) return; if (me.role === 'sniper') { const e = me.dialUp * 1000, q = me.dialRight * 1000; L.push(`Elevation ${e.toFixed(1)} up`, `Windage ${Math.abs(q) < 0.05 ? '0.0' : `${Math.abs(q).toFixed(1)} ${q < 0 ? 'left' : 'right'}`}`, `${o.mag.toFixed(0)}×`, me.breath < 5.9 ? `Breath ${'▮'.repeat(Math.ceil(me.breath))}${'▯'.repeat(6 - Math.ceil(me.breath))}` : 'Hold Shift to steady'); }
    else if (o.glass) { const c = w.call && w.time - w.call.t < 60 ? w.call : null; L.push(c ? `${Math.round(c.range)} m` : 'F to range', `Wind call ${Math.abs(w.windCall).toFixed(1)} m/s ${w.windCall === 0 ? '' : w.windCall > 0 ? 'from left' : 'from right'}`, c ? `Up ${c.up.toFixed(1)}, hold ${Math.abs(c.wind).toFixed(1)} ${c.wind < 0 ? 'left' : 'right'}` : '', w.request ? 'Sniper on it' : c ? 'Click to send it' : '', `${o.mag.toFixed(0)}×`); }
    const x = Math.min(cx + Q + 18 * r, W - 190 * r); L.filter(Boolean).forEach((s, i) => { g.lineWidth = 4 * r; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(s, x, cy - 40 * r + i * 26 * r); g.fillText(s, x, cy - 40 * r + i * 26 * r); });
  }
  private drawCompass(g: CanvasRenderingContext2D, W: number, H: number, r: number, w: World, dt: number) {
    // the card swings on its needle and takes a moment to settle; it will not settle while you walk
    const want = bearing(w.me.yaw) * Math.PI / 180, shake = w.me.speed * 0.05 * Math.sin(w.time * 8); this.cardV += (angleDiff(this.card, want + shake) * 22 - this.cardV * 4.2) * dt; this.card += this.cardV * dt;
    this.compassUp += ((this.compass ? 1 : 0) - this.compassUp) * Math.min(1, dt * 9); if (this.compassUp < 0.02) return;
    const R = Math.min(118 * r, Math.max(H * 0.17, 74 * r), W * 0.2), cx = W / 2, lift = H > W && document.documentElement.classList.contains('touch') ? 165 * r : 0, cy = H - lift - R * (lift ? 1.65 : 1.18) + (1 - this.compassUp) * (R * 2.8 + lift), night = w.setup.light === 'night', glow = night ? '#b9f2b0' : '#f3efe0'; g.save(); g.translate(cx, cy);
    g.fillStyle = '#39412c'; g.strokeStyle = '#1b2014'; g.lineWidth = 3 * r; g.beginPath(); g.roundRect(-R * 1.18, -R * 1.3, R * 2.36, R * 2.9, R * 0.2); g.fill(); g.stroke(); g.fillStyle = '#23291b'; g.beginPath(); g.arc(0, 0, R * 1.08, 0, 7); g.fill(); g.fillStyle = '#10130d'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.save(); g.rotate(-this.card); g.strokeStyle = glow; g.fillStyle = glow; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let a = 0; a < 360; a += 5) { g.save(); g.rotate(a * Math.PI / 180); const big = a % 30 === 0; g.lineWidth = (big ? 2 : 1) * r; g.beginPath(); g.moveTo(0, -R * 0.97); g.lineTo(0, -R * (big ? 0.84 : 0.9)); g.stroke(); if (a % 90 === 0) { g.font = `700 ${R * 0.25}px "Saira Semi Condensed", sans-serif`; g.fillText('NESW'[a / 90], 0, -R * 0.67); } else if (big) { g.font = `600 ${R * 0.14}px "Saira Semi Condensed", sans-serif`; g.fillText(String(a), 0, -R * 0.72); } g.restore(); }
    g.fillStyle = '#d2402c'; g.beginPath(); g.moveTo(0, -R * 0.52); g.lineTo(R * 0.09, -R * 0.12); g.lineTo(-R * 0.09, -R * 0.12); g.fill(); g.restore();
    g.fillStyle = glow; g.beginPath(); g.moveTo(0, -R * 0.98); g.lineTo(R * 0.07, -R * 1.16); g.lineTo(-R * 0.07, -R * 1.16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r; g.beginPath(); g.moveTo(0, -R * 0.97); g.lineTo(0, -R * 0.78); g.stroke();
    g.fillStyle = '#0c0f0a'; g.beginPath(); g.roundRect(-R * 0.34, -R * 0.02, R * 0.68, R * 0.36, R * 0.06); g.fill(); g.fillStyle = glow; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${R * 0.27}px "Saira Semi Condensed", sans-serif`; g.fillText(three((this.card * 180 / Math.PI % 360 + 360) % 360) + '°', 0, R * 0.17); g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
}
