// Every place a mission can be set in, and the missions drawn for it. Run: node scripts/run.mjs tests/places.ts [draws]
import { World, STEP } from '../src/sim/world';
import { drawPlan, overlooked, level } from '../src/sim/plan';
import { PLACES, PLACE_IDS, pitch } from '../src/map/places';
import { buildCompound, type P } from '../src/map/compound';
import { Space } from '../src/sim/space';
import { PathFinder } from '../src/terrain/pathfind';
let bad = 0; const check = (ok: unknown, m: string) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const map = buildCompound(), t = map.terrain, N = +(process.argv[2] ?? 6), D = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
for (const id of PLACE_IDS) {
  const p = PLACES[id]; pitch(t, [id]); const s = new Space(t), pf = new PathFinder(t); pf.isPassable(0, 0, 'foot');
  const foot: [string, P][] = [...p.leader.flatMap((l, i) => l.map((q, k) => [`leader ${i}.${k}`, q] as [string, P])), ...p.radio.map((q, i) => [`radio ${i}`, q.p] as [string, P]), ...p.sentries.filter(q => !q.perch).map((q, i) => [`sentry ${i}`, q.p] as [string, P]), ...p.idle.map((q, i) => [`idle ${i}`, q.p] as [string, P]), ...p.shelter.map((q, i) => [`shelter ${i}`, q] as [string, P]), ['yard', p.yard], ['fire', p.fire]];
  const inside = foot.filter(([, q]) => t.insideBox(q.x, q.z, 0.35) && t.insideBox(q.x, q.z, 0.35)!.kind !== 'rubble').map(a => a[0]); check(!inside.length, `${id}: everyone has room to stand ${inside}`);
  const cut = foot.filter(([, q]) => { const n = pf.nearestPassable(q.x, q.z, 'foot'); return D(n, q) > 7 || !pf.connected(n.x, n.z, 0, 300, 'foot'); }).map(a => a[0]); check(!cut.length, `${id}: every post can be reached ${cut}`);
  const off = p.sentries.filter(q => q.perch && !t.boxes.some(b => b.kind === 'tower' && D(b, q.p) < 2.5)).length; check(!off, `${id}: tower men are on towers`);
  // ground to shoot from: a man lying 250 to 700 m off with a clear view of a man standing there, counted by eighths of the compass
  const see = (q: P, sit = false) => { const o = new Set<number>(); let n = 0; for (let x = -760; x < 760; x += 20) for (let z = -560; z < 560; z += 20) { const d = Math.hypot(x - q.x, z - q.z); if (d < 250 || d > 700 || !pf.isPassable(x, z, 'foot') || t.slopeAt(x, z) > 0.55 || !pf.connected(x, z, 0, 300, 'foot')) continue; if (s.sight(x, s.y(x, z) + 0.42, z, q.x, s.y(q.x, q.z) + (sit ? 0.6 : 1.25), q.z) > 0.3) { n++; o.add(Math.floor((Math.atan2(x - q.x, z - q.z) + Math.PI) / (Math.PI / 4)) % 8); } } return { n, o: o.size }; };
  p.leader.forEach((l, i) => { const v = l.map(q => see(q)); check(v.filter(a => a.o >= 2 && a.n >= 8).length >= 2, `${id}: the commander's round ${i} can be shot at (${v.map(a => `${a.n}/${a.o}`).join(' ')})`); });
  p.radio.forEach((q, i) => { const v = see(q.p, true); check(v.o >= 2 && v.n >= 8, `${id}: the set ${i} can be shot at (${v.n} spots, ${v.o} sides)`); });
}
const home = new World({ drop: 0, light: 'night', seed: 1 }, map); let slow = 0;
for (const id of PLACE_IDS) for (let k = 0; k < N; k++) {
  const seed = 1000 + k * 37, t0 = performance.now(), plan = drawPlan({ map, space: home.space, pf: home.pf }, seed, id), ms = performance.now() - t0; slow = Math.max(slow, ms);
  const w = new World({ drop: 0, light: 'night', seed, plan }, map), c = PLACES[id].c, d = plan.layout.drops[0], g = { map, space: w.space, pf: w.pf }, men = w.guards.filter(g => !g.ride).length;
  const fair = !overlooked(g, c, d.at) && !overlooked(g, c, d.rv) && level(g, d.rv) && D(d.at, c) >= 450 && D(w.me, d.at) < 45;
  for (const m of w.squad) m.order = { kind: 'hold', x: m.x, z: m.z, run: false }; const went = new Set<number>(); for (let i = 0; i < 180 / STEP; i++) { w.step(); w.events.length = 0; for (const q of w.guards) if (q.speed > 0.5) went.add(q.id); }
  const moved = went.size, lost = w.guards.filter(q => !q.perch && t.insideBox(q.x, q.z, 0) && t.insideBox(q.x, q.z, 0)!.kind !== 'rubble').length;
  const same = JSON.stringify(drawPlan({ map, space: home.space, pf: home.pf }, seed, id)) === JSON.stringify(plan);
  const beast = w.beasts.every(b => D(b.home, d.at) > 150 && !t.insideBox(b.x, b.z, 0)) && w.folk.every(f => f.civ!.route.every(q => D(q, d.at) > 150)); check(beast, `${id} ${seed}: nobody and no animal where you are set down`);
  check(fair && w.alarmT < 0 && moved >= 3 && !lost && same && men >= 8 && men <= 17, `${id} ${seed}: ${men} men, ${moved} on the move, start ${Math.round(D(d.at, c))} m off, out ${Math.round(D(d.rv, c))} m${plan.other ? ', or ' + plan.other : ''}, help from ${Math.round(D(plan.layout.reinforce, c))} m, drawn in ${Math.round(ms)} ms${fair ? '' : ' UNFAIR'}${w.alarmT < 0 ? '' : ' ALARM'}${lost ? ' STUCK' : ''}${same ? '' : ' NOT THE SAME TWICE'}`);
}
{ const p = drawPlan({ map, space: home.space, pf: home.pf }, 5); console.log(p.brief.map(b => `  ${b.h}: ${b.t}`).join('\n')); const q = new World({ drop: 0, light: 'night', seed: 1 }, map); check(!t.boxes.some(b => b.kind === 'tent') && q.airmen.length === 2, 'the first mission is as it was, with nothing left standing'); }
console.log(`slowest draw ${Math.round(slow)} ms`); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
