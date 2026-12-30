// Close-up pictures of the men and weapons in still poses, and what they cost to draw. Needs a server. Run: node tests/close.mjs [port] [folder] [shot ...]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const req = createRequire(process.env.PW ?? import.meta.url), { chromium } = req('playwright'), [port = '8080', O = '/tmp/kr/close', ...want] = process.argv.slice(2); mkdirSync(O, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 1.5 });
p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) console.log('console:', m.text().slice(0, 600)); });
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.__kr && __kr.mode === "menu"', null, { timeout: 120000 }); await p.click('#go'); await p.waitForTimeout(500);
await p.evaluate(() => { const w = __kr.world; w.setup.light = 'day'; w.step = () => {}; for (const i of ['play', 'touch']) document.getElementById(i).style.opacity = 0; __kr.nv = false; });
/** the camera at -160, 240 looks along `yaw`; each man: [who, metres ahead, metres left, his turn, stance, aim, dead, phase of his step, speed] */
const shots = {
  mate: { men: [['mate', 1.75, 0, 0.45, 0, 0]], up: 0.27 }, face: { men: [['mate', 0.8, 0, 0.35, 0, 0]], up: 0 }, aim: { men: [['mate', 1.7, 0.1, 1.2, 0, 1]], up: 0.15 }, prone: { men: [['mate', 1.7, 0.2, 0.9, 2, 1]], up: 0.75 }, back: { men: [['mate', 1.75, 0, 2.6, 1, 0]], up: 0.4 },
  guard: { men: [['g1', 1.8, 0.45, 0.4, 0, 0], ['g2', 1.9, -0.45, -0.4, 0, 1]], up: 0.27 }, gface: { men: [['g1', 0.85, 0.24, 0.3, 0, 0], ['lead', 0.85, -0.24, -0.3, 0, 0]], up: 0 }, airman: { men: [['air', 1.6, 0, 0.5, 0, 0]], up: 0.55 }, dead: { men: [['g1', 2.2, 0.2, 1.8, 0, 0, 1]], up: 0.65 },
  walk: { men: [['g1', 4.6, 2.1, 1.57, 0, 0, 0, 0.3, 1.5], ['g2', 4.6, 0.75, 1.57, 0, 0, 0, 1.2, 1.5], ['lead', 4.6, -0.65, 1.57, 0, 0, 0, 1.9, 1.5], ['mate', 4.6, -2.1, 1.57, 0, 0, 0, 2.7, 1.5]], up: 0.18 }, run: { men: [['g1', 4.6, 2.1, 1.57, 0, 0, 0, 0.3, 4.5], ['g2', 4.6, 0.75, 1.57, 0, 0, 0, 1.2, 4.5], ['lead', 4.6, -0.65, 1.57, 0, 0, 0, 1.9, 4.5], ['mate', 4.6, -2.1, 1.57, 0, 0, 0, 2.7, 4.5]], up: 0.18 },
  grass: { men: [], up: 0.08 }, rifle: { men: [], up: 0.05, hands: 'sniper' }, carbine: { men: [], up: 0.05, hands: 'spotter' }, far: { men: [['g1', 17, 1, 0.4, 0, 0], ['g2', 17, -1, -0.6, 0, 1], ['lead', 17, 0, 0, 0, 0]], up: 0.02, mag: 7 },
};
for (const [n, s] of Object.entries(shots)) {
  if (want.length && !want.includes(n)) continue;
  await p.evaluate(s => {
    const w = __kr.world, yaw = 1.19, X = -160, Z = 240, all = w.all(); if (s.hands && w.me.role !== s.hands || !s.hands && w.me.role !== 'sniper') for (let i = 0; i < 3 && w.me.role !== (s.hands ?? 'sniper'); i++) w.swap();
    all.forEach((m, i) => { m.x = X + 60 + i * 3; m.z = Z + 90; m.y = -99; }); const me = w.me; me.x = X; me.z = Z; me.y = w.space.walkY(X, Z); me.low = me.stance = 0; me.speed = 0; me.kick = 0;
    const G = w.guards.filter(g => g.post?.role !== 'leader'), who = { mate: w.squad.find(m => m.role === 'spotter'), g1: G[0], g2: G[1], lead: w.guards.find(g => g.post?.role === 'leader'), air: w.airmen[0] };
    for (const [k, d, l, turn, st, aim, dead, phase, v] of s.men) { const m = who[k]; m.x = X + Math.sin(yaw) * d + Math.cos(yaw) * l; m.z = Z + Math.cos(yaw) * d - Math.sin(yaw) * l; m.y = w.space.walkY(m.x, m.z); m.yaw = yaw + Math.PI + turn; m.low = m.stance = st; m.aimK = aim; m.pitch = 0; m.speed = v ?? 0; m.vx = Math.sin(m.yaw) * m.speed; m.vz = Math.cos(m.yaw) * m.speed; m.phase = phase ?? 0; m.perch = 0; m.sit = k === 'air'; m.alive = true; m.deadT = 0; if (dead) { m.alive = false; m.deadT = 9; m.fallYaw = m.yaw + 2.6; } }
    w.input.yaw = me.yaw = yaw; w.input.pitch = me.pitch = -s.up; const E = __kr.eye; window.__zoom = s.mag ?? 1; window.__hide = !s.hands;
  }, s);
  await p.evaluate(() => { const r = __kr.ren, B = r.bodies; if (!B.__g) { B.__g = B.gather; B.gather = function (w, c, dt, hide) { if (window.__zoom > 1) { const e = w.me.eye(); c.set(e.x, e.y, e.z, w.input.yaw, w.input.pitch, window.__zoom, innerWidth / innerHeight); } const t = performance.now(); B.__g(w, c, dt, hide || window.__hide); window.__ms = performance.now() - t; }; } });
  await p.waitForTimeout(1200); await p.screenshot({ path: `${O}/${n}.png`, timeout: 60000 }); console.log('shot', n, JSON.stringify(await p.evaluate(() => ({ tris: __kr.ren.stats.limbTris ?? __kr.ren.bodies.data.reduce((s, d, i) => s + d.n * [144, 280, 108, 168][i], 0) * 3 + __kr.ren.bodies.hand.reduce((s, d, i) => s + d.n * [144, 280, 108, 168][i], 0), props: __kr.ren.stats.propTris, grass: __kr.ren.stats.grass, ms: +window.__ms.toFixed(2) }))));
}
await b.close();
