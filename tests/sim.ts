// The rules without a browser. Run: node scripts/run.mjs tests/sim.ts
import { World, STEP } from '../src/sim/world';
import { solve, zero } from '../src/sim/ballistics';
import { buildCompound } from '../src/map/compound';
let bad = 0; const check = (ok: unknown, m: string) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const map = buildCompound(), mk = (seed = 1, drop = 0, light: 'night' | 'day' = 'night') => { const w = new World({ drop, light, seed }, map); w.squad[2].order.kind = 'hold'; return w; }; // (the third man waits unless a test wants him)
const run = (w: World, s: number, f?: () => void) => { for (let i = 0; i < s / STEP && !w.result; i++) { f?.(); w.step(); w.events.length = 0; } };
const put = (w: World, k: number, x: number, z: number, st: 0 | 1 | 2 = 2) => { const m = w.squad[k]; m.x = x; m.z = z; m.y = w.space.walkY(x, z); m.stance = st; m.low = st; m.path = []; m.order = { kind: 'hold', x, z, run: false }; };

// 1. an untouched night stays quiet, and nobody falls off the map or gets stuck
{ const w = mk(); for (const m of w.squad) m.order.kind = 'hold'; const seen = new Set<number>(); run(w, 240, () => { for (const g of w.guards) if (g.speed > 0.5) seen.add(g.id); });
  check(w.alarmT < 0 && !w.guards.some(g => g.brain!.mood === 'alert'), 'left alone, the fort raises no alarm in four minutes'); check(seen.size >= 5, `patrols walk (${seen.size} men moved)`); }
// 2. a true solution hits at every range; the same shot with the wind ignored misses far out
const spots: [number, number][] = [[-552, -92], [-560, -100], [400, 0], [560, 0]];
for (const [x, z] of spots) {
  const w = mk(3); w.wind.speed = 6; put(w, 0, x, z); const m = w.me, g = w.guards[0]; g.brain!.waitT = 999; run(w, 1); w.me.low = 2; const e = m.eye(), p = g.chest(), D = Math.hypot(p.x - e.x, p.z - e.z);
  if (w.sees(m, p) < 0.05) { console.log('  (no line from', x, z, ')'); continue; }
  const s = solve(m.weapon, e, p, (a, b, c) => w.windAt({ x: a, y: b, z: c })), yaw = Math.atan2(p.x - e.x, p.z - e.z), pitch = Math.atan2(p.y - e.y, D);
  m.dialUp = s.up - zero(m.weapon); m.dialRight = s.right; w.input.yaw = yaw; w.input.pitch = pitch; w.fire(m, yaw, pitch, { man: g, p }); run(w, 3);
  check(!g.alive, `a true solution kills at ${Math.round(D)} m (up ${(m.dialUp * 1000).toFixed(1)}, ${(s.right * 1000).toFixed(1)} right)`);
}
// 3. the spotter's call is good enough to hit with
{ let hit = 0, n = 0; for (let seed = 1; seed <= 12; seed++) { const w = mk(seed); put(w, 0, -552, -92); put(w, 1, -550, -91); const g = w.guards[0]; run(w, 0.5); const p = g.chest(), e = w.me.eye(); if (w.sees(w.me, p) < 0.1) continue; n++;
  const aim = () => { const q = g.chest(), f = w.me.eye(); w.input.yaw = Math.atan2(q.x - f.x, q.z - f.z); w.input.pitch = Math.atan2(q.y - f.y, Math.hypot(q.x - f.x, q.z - f.z)); }; aim(); w.step(); w.ask(); run(w, 2.2, aim); if (!w.call) continue;
  w.me.dialUp = w.call.up / 1000; w.me.dialRight = w.call.wind / 1000; aim(); w.fire(w.me, w.input.yaw, w.input.pitch); run(w, 2); if (g.hp < 100) hit++; }
  check(n > 4 && hit / n > 0.5, `shooting on the spotter's call at ~400 m hits ${hit} of ${n}`); }
// 4. as the spotter, 'send it' makes the sniper fire
{ const w = mk(5); put(w, 0, -552, -92); put(w, 1, -550, -91); w.swap(); check(w.me.role === 'spotter', 'switching men'); const g = w.guards[0]; const aim = () => { const q = g.chest(), f = w.me.eye(); w.input.yaw = Math.atan2(q.x - f.x, q.z - f.z); w.input.pitch = Math.atan2(q.y - f.y, Math.hypot(q.x - f.x, q.z - f.z)); }; aim(); run(w, 0.3, aim); w.ask(); w.send(); run(w, 6, aim); check(w.stats.shots === 1, 'the sniper fires on the spotter\'s word: ' + (g.alive ? 'missed' : 'hit')); }
// 5. walking up to the gate ends badly
{ const w = mk(7); put(w, 0, -224, -288, 0); put(w, 1, -226, -287, 0); run(w, 60); check(w.alarmT >= 0, 'standing at the gate raises the alarm'); check(w.squad.some(m => m.hp < 100), 'and they shoot'); console.log('   squad', w.squad.map(m => Math.round(m.hp)), 'after', Math.round(w.time), 's'); }
// 6. the mission can be won
{ const w = mk(9); put(w, 0, -552, -92); put(w, 1, -550, -91); w.guards[0].hp = 0; w.kill(w.guards[0], 0); w.kill(w.guards[1], 0); w.tasks[0].done = true; const r = w.drop.rv; put(w, 0, r.x, r.z); put(w, 1, r.x + 2, r.z); run(w, 0.1); check(!w.result, 'two of three at the meeting place: not yet'); put(w, 2, r.x, r.z + 2); run(w, 0.1); check(w.result?.won, 'all three there: won'); }
// 7. the radio brings help, and does not if he is dead
{ const w = mk(11); w.alarm(); run(w, 95); check(w.reinforced, 'ninety seconds on the radio brings more men'); const v = mk(11); v.alarm(); v.kill(v.guards[1], 0); run(v, 95); check(!v.reinforced, 'no radio operator, no help'); }
// 8. your mate follows
// 9. caught close up by one man you have a few seconds, but not if you stand there; and a crowd does not all fire at once
{ const t: number[] = []; for (let seed = 1; seed <= 10; seed++) { const w = mk(seed), g = w.guards[3], a = Math.PI / 4; w.guards = w.guards.filter(o => o.post!.role === 'leader' || o === g); w.guards[0].x = -700; w.guards[0].brain!.thinkT = 1e9; for (const m of w.squad.slice(1)) { w.kill(m, 0); m.x = 700; }
    let x = 0, z = 0; for (let i = 0; i < 400; i++) { g.x = -500 + i % 20 * 25; g.z = -200 + Math.floor(i / 20) * 20; g.y = w.space.walkY(g.x, g.z); x = g.x + Math.sin(a) * 25; z = g.z + Math.cos(a) * 25; if (w.pf.isPassable(g.x, g.z, 'foot') && w.space.sight(g.x, g.y + 1.08, g.z, x, w.space.walkY(x, z) + 1.25, z) > 0.95) break; }
    put(w, 0, x, z, 0); g.yaw = a; const b = g.brain!; b.mood = 'alert'; b.sure = 1; b.last = { x, z }; b.lastT = 0; run(w, 30); t.push(w.squad[0].alive ? 30 : w.time); }
  t.sort((a, b) => a - b); check(t[5] > 5 && t[5] < 14, `standing 25 m from one guard at night, you last ${t[5].toFixed(1)} s (${t[0].toFixed(1)} to ${t[9].toFixed(1)})`); }
{ const w = mk(7); put(w, 0, -224, -288, 0); put(w, 1, -226, -287, 0); let most = 0; run(w, 30, () => { most = Math.max(most, w.guards.filter(g => g.alive && g.brain!.fireT > w.time).length); }); check(most > 0 && most <= 3, `no more than three fire at once (${most})`); }
{ const w = mk(13); put(w, 0, w.squad[0].x, w.squad[0].z, 0); w.command('follow'); w.input.yaw = Math.PI; w.input.f = 1; run(w, 40); check(w.others.every(m => Math.hypot(w.me.x - m.x, w.me.z - m.z) < 12), 'your mates keep up');
  w.input.f = 0; run(w, 12); const [a, b] = w.others; check(Math.hypot(a.x - b.x, a.z - b.z) > 1.5, `and stand apart when you stop (${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)} m)`); }
// 10. three men: switching round, orders to one or to all, the dead passed over
{ const w = mk(17), [a, b, c] = w.squad; w.command('follow'); w.nextTo(); check(w.ordered.length === 1 && w.ordered[0] === b, 'orders can go to one man'); w.command('hold'); check(b.order.kind === 'hold' && c.order.kind === 'follow', 'and only he obeys');
  w.nextTo(); w.nextTo(); check(w.ordered.length === 2, 'and go round to everyone again'); w.swap(); check(w.me === b, 'the next man'); check(a.order.kind === 'hold' && c.order.lead === a, 'the man you left holds; those with him stay with him');
  w.swap(); w.swap(); check(w.me === a, 'and round to the first'); w.kill(b, 0); w.swap(); check(w.me === c, 'a dead man is passed over'); w.kill(c, 0); run(w, 0.1); check(w.me === a && !w.result, 'when you die you are the next man living'); w.command('follow'); w.loose(); w.nextTo(); w.kill(a, 0); run(w, 0.1); check(w.result && !w.result.won, 'all dead: lost'); }
{ const w = mk(19), p = w.pf.nearestPassable(w.me.x + 20, w.me.z, 'foot'); w.command('move', p); const [a, b] = w.others; run(w, 40); check(w.others.every(m => m.order.kind === 'hold' && Math.hypot(m.x - p.x, m.z - p.z) < 12) && Math.hypot(a.x - b.x, a.z - b.z) > 1.5, 'men sent to one spot arrive, side by side'); }
// 11. after an alarm they hunt in pairs over different ground, while the gate, the tower and the prisoners stay guarded; then they stay wary
{ const w = mk(2), last = { x: -190, z: -215 }; put(w, 0, -560, 180); put(w, 1, -558, 180); w.squad.slice(2).forEach(m => { m.alive = false; m.x = 900; }); for (const g of w.guards) if (Math.hypot(g.x + 220, g.z + 297) < 130) { const b = g.brain!; b.mood = 'alert'; b.wary = true; b.last = { ...last }; b.lastT = 0; } w.alarm(); const kept = w.guards.filter(g => g.post!.keep); run(w, 150);
  const out = w.guards.filter(g => g.brain!.mood === 'search' && !g.post!.keep), pairs = out.filter(g => g.brain!.pal?.brain!.pal === g); check(pairs.length >= 8 && new Set(pairs.map(g => g.brain!.sector)).size >= pairs.length / 2, `they search in pairs over different ground (${pairs.length} men, ${new Set(pairs.map(g => g.brain!.sector)).size} pieces)`);
  check(kept.length === 3 && kept.every(g => Math.hypot(g.x - g.post!.route[0].x, g.z - g.post!.route[0].z) < 10), 'the gate, the tower and the prisoners stay guarded'); const six = w.guards.slice(14); run(w, 60); check(six.length === 6 && six.every(g => Math.hypot(g.x - last.x, g.z - last.z) < 120), 'the reinforcements reach the search');
  run(w, 400); check(w.guards.every(g => g.brain!.mood === 'routine') && w.guards.filter(g => g.brain!.wary).length > 10, 'in the end they give up, but stay wary'); }
{ const w = mk(3); put(w, 0, -560, 180); put(w, 1, -558, 180); w.squad.slice(2).forEach((m, i) => put(w, 2 + i as 1, -556, 180)); run(w, 1); const n = w.says.length; w.alarm(); run(w, 95); check(w.reinforced && w.says.length === n, 'nothing on the screen tells you of the alarm or of more men coming'); }
{ const w = mk(4, 1, 'day'), y = w.input.yaw; for (const g of w.guards) g.brain!.thinkT = 1e9; w.input.f = 1; w.input.run = true; let most = 0; run(w, 15, () => { most = Math.max(most, Math.abs(w.sway.x), Math.abs(w.sway.y)); }); check(w.me.wind < 90 && w.input.yaw === y && most < 0.004, `running does not turn your head (${(most * 57.3).toFixed(2)} degrees)`);
  w.input.f = 0; w.input.run = false; w.input.aim = true; let up = 0; run(w, 6, () => { up = Math.max(up, Math.abs(w.sway.x)); }); check(up > 0.004, 'but the sights still swing when you are out of breath'); }
// 12. in danger a squadmate gets behind something by himself, and a new order still moves him
{ const y = map.yard, w = mk(23), m = w.squad[2], g = w.guards[0]; w.guards = [g, w.guards[1]]; w.guards[1].x = -700; g.brain!.thinkT = 1e9; g.x = y.x; g.z = y.z; g.y = w.space.walkY(y.x, y.z); run(w, 0.1);
  let n = 0, hid = 0, near = 0, went = 0, late = 0; for (let i = 0; i < 400 && n < 12; i++) { const a = i * 2.4, d = 60 + i % 12 * 10, x = y.x + Math.sin(a) * d, z = y.z + Math.cos(a) * d, e = { x: g.x, y: g.y + 1.6, z: g.z }; if (!map.terrain.inBounds(x, z, 40) || !w.pf.isPassable(x, z, 'foot') || w.space.ray(e.x, e.y, e.z, x, w.space.walkY(x, z) + 0.32, z)) continue; n++;
    put(w, 2, x, z, 0); m.cover = m.hunt = null; m.closing = false; w.foes.clear(); w.foes.set(g, { ...e, t: w.time }); m.dangerT = w.time; run(w, 7); if (w.space.ray(e.x, e.y, e.z, m.x, m.chest().y, m.z)) hid++; if (Math.hypot(m.x - x, m.z - z) < 15.5) near++;
    const p = w.pf.nearestPassable(m.x + 12, m.z, 'foot'); if (!w.pf.connected(m.x, m.z, p.x, p.z, 'foot') || Math.hypot(p.x - m.x, p.z - m.z) < 5) continue; late++; w.to = m; const from = { x: m.x, z: m.z }; w.command('move', p); const o = m.order; m.dangerT = w.time; run(w, 5); if (Math.hypot(m.x - from.x, m.z - from.z) > 2) went++; else console.log('   ', m.order.kind, m.speed.toFixed(2), m.low, m.bandageT, m.stuckT.toFixed(1), Math.hypot(p.x - m.x, p.z - m.z).toFixed(1), o.kind); }
  check(n === 12 && hid >= 9, `caught in the open, he is out of sight within 7 s (${hid} of ${n})`); check(near === n, 'without going more than 15 m'); check(late > 5 && went === late, `and a new order moves him even in danger (${went} of ${late})`); }
{ const w = mk(15), t = performance.now(); run(w, 20); console.log('ms per simulated second', ((performance.now() - t) / 20).toFixed(1)); w.alarm(); for (const g of w.guards) { g.brain!.mood = 'alert'; g.brain!.last = { x: w.me.x, z: w.me.z }; g.brain!.lastT = w.time; } const t2 = performance.now(); run(w, 20); console.log('  in a fight', ((performance.now() - t2) / 20).toFixed(1)); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
