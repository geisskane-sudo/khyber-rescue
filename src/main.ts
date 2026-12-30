// Start-up, the controls, and the loop that ties the operation, the picture and the sound together.
import { buildCompound } from './map/compound';
import { World, STEP, type Setup } from './sim/world';
import type { Stance } from './sim/man';
import { aimDir, dope, WEAPONS } from './sim/ballistics';
import { Renderer } from './render/renderer';
import { Eye } from './render/eye';
import { Hud } from './ui/hud';
import { PaperMap } from './ui/map';
import { Sound } from './ui/sound';
import { load, save } from './ui/settings';
import { clamp, lerp } from './core/math';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const show = (id: string, on: boolean) => $(id).classList.toggle('hidden', !on);
const st = load(), sound = new Sound(); sound.volume = st.volume;
let world: World, ren: Renderer, hud: Hud, paper: PaperMap; const eye = new Eye(), keys = new Set<string>();
let mode: 'load' | 'menu' | 'play' | 'pause' | 'end' = 'load', nv = false, glass = false, fire = false, aim = false, locked = false, mag = { rifle: 8, carbine: 2, glass: 12 }, mouse = { x: 0.5, y: 0.5 }, adsK = 0;

function begin(setup: Setup) {
  world = new World(setup, world?.map); hud.reset(); paper.drop = world.drop; paper.clear(); nv = setup.light === 'night'; glass = false; aim = false; fire = false; keys.clear(); mode = 'play'; paper.open = false;
  for (const i of ['menu', 'pause', 'end', 'map', 'card']) show(i, false); show('play', true); sound.start(); sound.hush(false); grab();
  world.say('', setup.light === 'night' ? 'You are on the ground. Press M for the map, G for the compass.' : 'You are on the ground. Press M for the map, G for the compass.', 'info');
}
const cv = $<HTMLCanvasElement>('gl');
function grab() { if (mode !== 'play' || paper.open) return; try { const p = cv.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* the frame may not allow it: the mouse still turns the head */ } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === cv; if (was && !locked && mode === 'play' && !paper.open) pause(true); });
function pause(on: boolean) { if (on && mode === 'play') { mode = 'pause'; show('pause', true); if (locked) document.exitPointerLock(); sound.hush(true); keys.clear(); fire = false; } else if (!on && mode === 'pause') { mode = 'play'; show('pause', false); sound.hush(false); grab(); } }
function toggleMap() { paper.open = !paper.open; show('map', paper.open); if (paper.open) { if (locked) document.exitPointerLock(); fire = false; aim = false; paper.paint(); } else grab(); }

/** how far the sights are brought up, and at what power */
const scoped = () => mode === 'play' && (glass || (world.me.aimK > 0.92 && world.me.aim));
const power = () => glass ? mag.glass : mag[world.me.weapon.id as 'rifle' | 'carbine'];
function turn(dx: number, dy: number) { const i = world.input, k = 0.0021 * st.sens / (scoped() ? power() * 0.85 : 1); i.yaw -= dx * k; i.pitch = clamp(i.pitch - dy * k * (st.invert ? -1 : 1), -1.35, 1.35); }
window.addEventListener('mousemove', e => { mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; if (mode === 'play' && !paper.open) turn(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180)); });
cv.addEventListener('mousedown', e => { if (mode !== 'play' || paper.open) return; if (!locked) grab(); if (e.button === 0) { if (glass) world.send(); else fire = true; } if (e.button === 2) { if (glass) glass = false; else aim = !aim; } e.preventDefault(); });
window.addEventListener('mouseup', e => { if (e.button === 0) fire = false; }); window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('wheel', e => { if (mode !== 'play' || paper.open || !scoped()) return; const k = e.deltaY < 0 ? 1.15 : 1 / 1.15; if (glass) mag.glass = clamp(mag.glass * k, 8, 30); else { const id = world.me.weapon.id as 'rifle' | 'carbine', o = WEAPONS[id].optic; mag[id] = clamp(mag[id] * k, o[0], o[1]); } }, { passive: true });
const look = () => { const e = world.me.eye(), a = world.sights(world.me), d = aimDir(a.yaw, a.pitch); return world.space.ray(e.x, e.y, e.z, e.x + d[0] * 1700, e.y + d[1] * 1700, e.z + d[2] * 1700); };
const HELD = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']);
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
  if (k === 'Escape' || k === 'KeyP') { if (paper.open) toggleMap(); else if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); return; }
  if (mode !== 'play') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(k)) e.preventDefault();
  if (HELD.has(k)) { keys.add(k); return; } const w = world, m = w.me, d = m.role === 'sniper';
  if (k === 'ArrowUp' || k === 'ArrowDown') { if (d) { m.dialUp = clamp(m.dialUp + (k === 'ArrowUp' ? 1e-4 : -1e-4), 0, 0.03); sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); } return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { const s = k === 'ArrowRight' ? 1 : -1; if (d) { m.dialRight = clamp(m.dialRight + s * 1e-4, -0.01, 0.01); sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); } else w.adjust(-s * 0.5); return; }
  if (e.repeat) return;
  switch (k) {
    case 'KeyM': toggleMap(); break; case 'KeyG': hud.compass = !hud.compass; break; case 'KeyN': nv = !nv; sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); break;
    case 'KeyC': w.setStance(m, (m.stance === 1 ? 0 : 1) as Stance); break; case 'KeyZ': w.setStance(m, (m.stance === 2 ? 1 : 2) as Stance); break;
    case 'Space': if (m.stance > 0 && !w.map.terrain.insideBox(m.x + Math.sin(m.yaw) * 0.75, m.z + Math.cos(m.yaw) * 0.75, 0.15)) w.setStance(m, (m.stance - 1) as Stance); else w.hop(m); break;
    case 'KeyR': w.reload(m); break; case 'KeyH': w.bandage(m); break; case 'KeyF': w.ask(); break; case 'KeyK': hud.readWind(w); break;
    case 'KeyT': w.swap(); aim = false; glass = false; break; case 'KeyB': if (!d) { glass = !glass; aim = false; } else w.say('', 'Only the spotter carries the spotting scope. Press T to switch to him.', 'info'); break;
    case 'KeyL': show('card', $('card').classList.contains('hidden')); break; case 'Tab': hud.tasks(); break; case 'Backspace': m.dialUp = m.dialRight = 0; break;
    case 'Digit1': w.command('follow'); break; case 'Digit2': w.command('hold'); break; case 'Digit3': { const h = look(); if (h && Math.hypot(h.x - m.x, h.z - m.z) < 260) w.command('move', { x: h.x, z: h.z }); else w.say('', 'Look at nearer ground to send him there.', 'info'); break; }
    case 'Digit4': if (w.other.alive) { w.other.free = !w.other.free; w.say(w.other.role === 'sniper' ? 'Sniper' : 'Spotter', w.other.free ? 'Weapons free.' : 'Holding fire.'); } break;
  }
});
window.addEventListener('keyup', e => keys.delete(e.code)); window.addEventListener('blur', () => { keys.clear(); fire = false; if (mode === 'play' && !paper.open) pause(true); });

let last = 0, acc = 0, fpsN = 0, fpsT = 0, menuT = 0, endT = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (mode === 'load') return;
  fpsN++; fpsT += dt; if (fpsT > 0.5) { ren.adapt(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  const w = world, asp = cv.clientWidth / Math.max(1, cv.clientHeight), play = mode === 'play';
  if (play) {
    const i = w.input, on = !paper.open; i.f = on ? (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) : 0; i.r = on ? (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) : 0; const sh = keys.has('ShiftLeft') || keys.has('ShiftRight'); i.run = sh; i.steady = sh; i.fire = fire && on; i.aim = aim && !glass;
    if ((i.f || i.r) && glass) glass = false; if (i.run && i.f > 0 && !w.me.aim) aim = false;
    // a frame that will not hold the mouse: keep turning while it rests at the edge of the picture
    if (!locked && on) { const ex = mouse.x < 0.04 ? mouse.x / 0.04 - 1 : mouse.x > 0.96 ? (mouse.x - 0.96) / 0.04 : 0, ey = mouse.y < 0.04 ? mouse.y / 0.04 - 1 : mouse.y > 0.96 ? (mouse.y - 0.96) / 0.04 : 0; if (ex || ey) turn(ex * dt * 1100, ey * dt * 700); }
    const a = w.sights(w.me); w.optic = scoped() ? { from: w.me.eye(), yaw: a.yaw, pitch: a.pitch, mag: power() } : null;
    acc = Math.min(acc + dt, 0.12); while (acc >= STEP) { w.step(); acc -= STEP; }
    for (const e of w.events) { sound.play(e, w); if (e.type === 'dust') ren.puffs.dust(e.x, e.y, e.z, e.k ?? 1); else if (e.type === 'spark') ren.puffs.spark(e.x, e.y, e.z); else if (e.type === 'blood') ren.puffs.blood(e.x, e.y, e.z); else if (e.type === 'shot') ren.puffs.shot(e.x, e.y, e.z, e.w !== 'ak'); } w.events.length = 0; sound.tick(w, dt);
    if (w.result) { endT += dt; if (endT > 2.2) finish(); } else endT = 0;
  } else if (mode === 'menu') { menuT += dt; w.time += dt; for (const g of w.guards) g.brain!.look += 0; }
  // the eye
  const m = w.me, sc = scoped() && play; let target: { x: number; z: number } | null = null;
  if (mode === 'menu') { const a = 0.75 + Math.sin(menuT * 0.035) * 0.22, f = w.map.landmarks.fort, x = f.x + Math.sin(a) * 47, z = f.z + Math.cos(a) * 47, y = Math.max(w.space.y(x, z) + 3, w.space.y(f.x, f.z) + 9); eye.set(x, y, z, Math.atan2(f.x + 9 - x, f.z - z) , -0.13, 1, asp); }
  else {
    const e = m.eye(), live = play || mode === 'pause', yaw = live ? w.input.yaw + w.sway.x : m.yaw, pit = (live ? w.input.pitch + w.sway.y : m.pitch) + m.kick * 0.006, bob = Math.sin(m.phase * 2) * 0.018 * clamp(m.speed / 2, 0, 1.5); adsK = m.aimK;
    const dead = !m.alive; eye.set(e.x, dead ? m.y + 0.35 : e.y + bob, e.z, yaw, dead ? 0.25 : pit, sc ? power() : lerp(1, 1.12, adsK), asp);
    if (sc && power() > 3) { const h = look(); target = h ?? { x: m.x + Math.sin(yaw) * 300, z: m.z + Math.cos(yaw) * 300 }; }
  }
  const at = target ?? { x: m.x + Math.sin(m.yaw) * 25, z: m.z + Math.cos(m.yaw) * 25 }; if (mode !== 'pause') ren.puffs.update(w, dt, at);
  ren.bodies.gather(w, eye, dt, mode === 'menu' || sc || mode === 'end'); ren.render(eye, w, { nv: nv && mode !== 'menu', hurt: mode === 'menu' ? 0 : clamp(1 - m.hp / 100, 0, 1) * 0.8 + clamp(1 - (w.time - m.hitT) * 2, 0, 1) * 0.5, scoped: sc, dead: !m.alive && mode !== 'menu' ? 1 : 0 }, target, dt);
  if (play) hud.draw(w, eye, { mag: sc ? power() : 1, scoped: sc, glass, nv }, dt);
}
function finish() {
  mode = 'end'; if (locked) document.exitPointerLock(); const w = world, r = w.result!, s = w.stats; show('end', true); show('play', false); show('map', false); paper.open = false; endT = 0;
  $('end-h').textContent = r.won ? 'Mission done' : 'Mission failed'; $('end-t').textContent = r.text;
  $('end-s').innerHTML = [['Time', `${Math.floor(w.time / 60)} min ${Math.round(w.time % 60)} s`], ['Shots fired', String(s.shots)], ['Hits', String(s.hits)], ['Longest hit', s.longest ? `${Math.round(s.longest)} m` : 'none'], ['Alarm', w.alarmT < 0 ? 'never raised' : `after ${Math.floor(w.alarmT / 60)} min ${Math.round(w.alarmT % 60)} s`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
function menu() { mode = 'menu'; for (const i of ['pause', 'end', 'play', 'map', 'card']) show(i, false); paper.open = false; show('menu', true); sound.hush(true); world = new World({ drop: st.drop, light: st.light, seed: 4 }, world.map); }

function wire() {
  const pick = (name: 'drop' | 'light', v: string) => { if (name === 'drop') st.drop = +v; else st.light = v as typeof st.light; save(st); mark(); };
  const mark = () => { document.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(st[b.dataset.pick as 'drop' | 'light'])))); $('drop-t').textContent = world.map.drops[st.drop].text; if (mode === 'menu') world.setup.light = st.light; };
  document.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => pick(b.dataset.pick as 'drop', b.dataset.v!)); mark();
  const go = () => begin({ drop: st.drop, light: st.light, seed: (Date.now() ^ Math.random() * 1e9) >>> 0 }); $('go').onclick = go; $('again').onclick = go; $('restart').onclick = go; $('resume').onclick = () => pause(false); $('quit').onclick = menu; $('to-menu').onclick = menu; $('map-close').onclick = toggleMap; $('map-clear').onclick = () => paper.clear();
  const sens = $<HTMLInputElement>('sens'), vol = $<HTMLInputElement>('vol'), q = $<HTMLSelectElement>('quality'), inv = $<HTMLInputElement>('invert'); sens.value = String(st.sens); vol.value = String(st.volume); q.value = st.quality; inv.checked = st.invert;
  sens.oninput = () => { st.sens = +sens.value; save(st); }; vol.oninput = () => { st.volume = +vol.value; sound.volume = st.volume; save(st); }; q.onchange = () => { st.quality = q.value as typeof st.quality; ren.setQuality(st.quality); save(st); }; inv.onchange = () => { st.invert = inv.checked; save(st); };
  $('card-rows').innerHTML = dope(WEAPONS.rifle).map(c => `<tr><td>${c.range}</td><td>${c.up.toFixed(1)}</td><td>${(c.wind * 4).toFixed(1)}</td><td>${c.time.toFixed(1)}</td></tr>`).join('');
  window.addEventListener('resize', () => { if (paper.open) paper.paint(); });
}
async function boot() {
  const note = (t: string) => { $('load-t').textContent = t; return new Promise(r => setTimeout(r, 30)); };
  try {
    await note('Shaping the hills'); const map = buildCompound(); world = new World({ drop: st.drop, light: st.light, seed: 4 }, map);
    await note('Lighting the valley'); ren = new Renderer(cv, map); ren.setQuality(st.quality);
    await note('Printing the map'); try { await Promise.race([document.fonts.load('600 20px "Saira Semi Condensed"'), new Promise(r => setTimeout(r, 1500))]); } catch { /* the plain face will do */ } hud = new Hud($<HTMLCanvasElement>('hud')); paper = new PaperMap($<HTMLCanvasElement>('paper'), map, world.drop);
    wire(); show('loading', false); mode = 'menu'; show('menu', true); requestAnimationFrame(frame);
  } catch (e) { $('load-t').textContent = 'The game could not start: ' + (e instanceof Error ? e.message.split('\n')[0] : String(e)); console.error(e); }
}
Object.assign(window, { __kr: { get world() { return world; }, get ren() { return ren; }, eye, begin, get mode() { return mode; }, set nv(v: boolean) { nv = v; }, set aim(v: boolean) { aim = v; }, set glass(v: boolean) { glass = v; }, mag, map: toggleMap, get hud() { return hud; } } });
void boot();
