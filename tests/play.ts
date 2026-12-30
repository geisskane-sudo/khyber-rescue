// A simple bot plays the whole mission with the player's own controls: walks in, finds the airmen, shoots on the
// spotter's calls, walks out. Shows that it can be won and how it goes. Run: node scripts/run.mjs tests/play.ts [seeds]
import { World, STEP, type Setup } from '../src/sim/world';
import { buildCompound } from '../src/map/compound';
import type { Man } from '../src/sim/man';
const map = buildCompound(), N = +(process.argv[2] ?? 3);
function play(setup: Setup) {
  const w = new World(setup, map), log: string[] = [], tick = (s: number, f?: () => void) => { for (let i = 0; i < s / STEP && !w.result; i++) { f?.(); w.step(); w.events.length = 0; } };
  const spots: { x: number; z: number; n: number; d: number }[] = [], T = () => [w.airmen[0].chest(), w.guards[0].chest(), w.guards[1].chest()];
  for (let x = -740; x < 740; x += 12) for (let z = -540; z < 300; z += 12) { if (!w.pf.isPassable(x, z, 'foot') || map.terrain.slopeAt(x, z) > 0.55 || !w.pf.connected(w.me.x, w.me.z, x, z, 'foot')) continue; const y = w.space.y(x, z) + 0.42, n = T().filter(p => w.space.sight(x, y, z, p.x, p.y, p.z) > 0.4).length, R = Math.hypot(x - map.landmarks.fort.x, z - map.landmarks.fort.z); if (n === 3 && R > 300) spots.push({ x, z, n, d: Math.hypot(x - w.me.x, z - w.me.z) + R * 0.3 }); }
  spots.sort((a, b) => a.d - b.d); const s = spots[0]; if (!s) return { ok: false, log: ['no spot'] };
  const walk = (x: number, z: number, max: number) => { let path = w.pf.find(w.me.x, w.me.z, x, z, 'foot'), t = 0; while (path.length && t < max && !w.result) { const p = path[0]; if (Math.hypot(p.x - w.me.x, p.z - w.me.z) < 1.5) { path.shift(); continue; } w.input.yaw = Math.atan2(p.x - w.me.x, p.z - w.me.z); w.input.f = 1; w.setStance(w.me, 0); tick(0.1); t += 0.1; if (w.me.speed < 0.1 && t % 5 < 0.1) path = w.pf.find(w.me.x, w.me.z, x, z, 'foot'); } w.input.f = 0; return t; };
  log.push(`walk to ${Math.round(s.x)},${Math.round(s.z)}: ${Math.round(walk(s.x, s.z, 900))} s`); w.setStance(w.me, 2); tick(4);
  const at = (m: Man) => { const e = w.me.eye(), p = m.chest(); w.input.yaw = Math.atan2(p.x - e.x, p.z - e.z) - w.sway.x; w.input.pitch = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) - w.sway.y; w.input.aim = true; w.input.steady = true; w.optic = { from: e, yaw: w.input.yaw, pitch: w.input.pitch, mag: 20 }; };
  tick(3, () => at(w.airmen[0])); w.optic = null; log.push(`confirmed ${w.tasks[0].done}`);
  for (const g of [w.guards[0], w.guards[1]]) { let n = 0; while (g.alive && n < 8 && !w.result && w.me.role === 'sniper') { let t = 0; while (t < 60 && !w.result && (w.sees(w.me, g.chest()) < 0.2 || g.speed > 0.2)) { tick(0.5, () => at(g)); t += 0.5; } w.ask(); tick(2, () => at(g)); if (!w.call) break; w.me.dialUp = w.call.up / 1000; w.me.dialRight = w.call.wind / 1000; tick(0.4, () => at(g)); w.input.fire = true; tick(0.05, () => at(g)); w.input.fire = false; n++; tick(2.5, () => at(g)); } log.push(`${g.name}: ${g.alive ? 'alive' : 'dead'} after ${n}`); }
  w.input.aim = false; w.to = null; w.command('follow'); log.push(`alarm ${w.alarmT < 0 ? 'no' : Math.round(w.alarmT)}, help ${w.reinforced}`); log.push(`out: ${Math.round(walk(w.drop.rv.x, w.drop.rv.z, 900))} s`); tick(20);
  return { ok: !!w.result?.won, log, w };
}
let won = 0; for (let d = 0; d < 2; d++) for (let s = 1; s <= N; s++) { const r = play({ drop: d, light: 'night', seed: s * 17 }); if (r.ok) won++; console.log(d ? 'East' : 'West', s, r.ok ? 'WON ' : 'lost', r.log.join(' | '), r.w ? `t ${Math.round(r.w.time)} shots ${r.w.stats.shots} hp ${r.w.squad.map(m => Math.round(m.hp))}` : ''); }
console.log(`${won} of ${N * 2} won`); process.exit(won ? 0 : 1);
