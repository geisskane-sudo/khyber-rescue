// Start-up, the controls, and the loop that ties the operation, the picture and the sound together.
import { buildCompound, type Compound } from './map/compound';
import { World, STEP, type Setup } from './sim/world';
import { drawPlan } from './sim/plan';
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
let base: Compound, now: Setup; let world: World, ren: Renderer, hud: Hud, paper: PaperMap; const eye = new Eye(), keys = new Set<string>();
const isTouch = () => document.documentElement.classList.contains('touch');
let mode: 'load' | 'menu' | 'play' | 'pause' | 'end' = 'load', nv = false, glass = false, fire = false, aim = false, locked = false, mag = { rifle: 8, carbine: 2, glass: 12 }, mouse = { x: 0.5, y: 0.5 }, adsK = 0;
const thumb = { x: 0, y: 0, run: false }; let steady = false, more = false;

function begin(setup: Setup) {
  now = setup; world = new World(setup, base); hud.reset(); paper.drop = world.drop; paper.clear(); nv = setup.light === 'night'; glass = false; aim = false; fire = false; keys.clear(); mode = 'play'; paper.open = false;
  for (const i of ['menu', 'pause', 'end', 'map', 'card', 'orders']) show(i, false); show('play', true); show('touch', isTouch()); thumb.x = thumb.y = 0; steady = more = false; sound.start(); sound.hush(false); grab(); full();
  world.say('', isTouch() ? 'You are on the ground. Your men are with you. Open the map and take a bearing.' : 'You are on the ground and your men are with you. Press M for the map, G for the compass.', 'info');
}
const cv = $<HTMLCanvasElement>('gl');
function grab() { if (mode !== 'play' || paper.open || isTouch()) return; try { const p = cv.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* the frame may not allow it: the mouse still turns the head */ } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === cv; if (locked && mode !== 'play') { document.exitPointerLock(); return; } /* asked for just before a pause */ if (was && !locked && mode === 'play' && !paper.open) pause(true); });
/** full screen may only be asked for by a click, and Escape always leaves it: so the choice is kept, and Start and Carry on go back to it */
function full(asked = false) {
  const d = document, no = () => { st.full = false; save(st); tick(); if (asked) d.querySelectorAll('[data-full-no]').forEach(e => { e.textContent = 'This page or browser does not allow it.'; }); };
  if (!st.full) { if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); return; } if (d.fullscreenElement) return;
  try { d.documentElement.requestFullscreen().catch(no); } catch { no(); }
}
const tick = () => document.querySelectorAll<HTMLInputElement>('[data-full]').forEach(b => { b.checked = st.full; });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && mode === 'play' && !paper.open) pause(true); });
function pause(on: boolean) { if (on && mode === 'play') { mode = 'pause'; show('pause', true); show('touch', false); if (locked) document.exitPointerLock(); sound.hush(true); keys.clear(); fire = false; } else if (!on && mode === 'pause') { mode = 'play'; show('pause', false); show('touch', isTouch()); sound.hush(false); grab(); } }
function toggleMap() { paper.open = !paper.open; show('map', paper.open); show('touch', isTouch() && !paper.open); if (paper.open) { if (locked) document.exitPointerLock(); fire = false; aim = false; paper.paint(); } else grab(); }

/** how far the sights are brought up, and at what power */
const scoped = () => mode === 'play' && (glass || (world.me.aimK > 0.92 && world.me.aim));
const power = () => glass ? mag.glass : mag[world.me.weapon.id as 'rifle' | 'carbine'];
function turn(dx: number, dy: number) { const i = world.input, k = 0.0021 * st.sens / (scoped() ? power() * 0.85 : 1) * (isTouch() ? scoped() ? 1.25 : 2.3 : 1); i.yaw -= dx * k; i.pitch = clamp(i.pitch - dy * k * (st.invert ? -1 : 1), -1.35, 1.35); }
window.addEventListener('mousemove', e => { mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; if (mode === 'play' && !paper.open && !isTouch()) turn(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180)); });
cv.addEventListener('mousedown', e => { if (mode !== 'play' || paper.open) return; if (!locked) grab(); if (e.button === 0) { if (glass) world.send(); else fire = true; } if (e.button === 2) { if (glass) glass = false; else aim = !aim; } e.preventDefault(); });
window.addEventListener('mouseup', e => { if (e.button === 0) fire = false; }); window.addEventListener('contextmenu', e => e.preventDefault());
function zoom(k: number) { if (glass) mag.glass = clamp(mag.glass * k, 8, 30); else { const id = world.me.weapon.id as 'rifle' | 'carbine', o = WEAPONS[id].optic; mag[id] = clamp(mag[id] * k, o[0], o[1]); } }
window.addEventListener('wheel', e => { if (mode === 'play' && !paper.open && scoped()) zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: true });
const look = () => { const e = world.me.eye(), a = world.sights(world.me), d = aimDir(a.yaw, a.pitch); return world.space.ray(e.x, e.y, e.z, e.x + d[0] * 1700, e.y + d[1] * 1700, e.z + d[2] * 1700); };
const HELD = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']);
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (mode === 'play' && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(k)) e.preventDefault();
  if (mode === 'play' && HELD.has(k)) keys.add(k); else press(k, e.repeat);
});
/** one key, or the button on a touch screen that stands for it */
function press(k: string, repeat = false) {
  if (k === 'Escape' || k === 'KeyP') { if (paper.open) toggleMap(); else if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); return; }
  if (mode !== 'play') return; const w = world, m = w.me, d = m.role === 'sniper';
  if (k === 'ArrowUp' || k === 'ArrowDown') { if (d) { m.dialUp = clamp(m.dialUp + (k === 'ArrowUp' ? 1e-4 : -1e-4), 0, 0.03); sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); } return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { const s = k === 'ArrowRight' ? 1 : -1; if (d) { m.dialRight = clamp(m.dialRight + s * 1e-4, -0.01, 0.01); sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); } else w.adjust(-s * 0.5); return; }
  if (repeat) return;
  switch (k) {
    case 'KeyM': toggleMap(); break; case 'KeyG': hud.compass = !hud.compass; break; case 'KeyN': nv = !nv; sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); break;
    case 'KeyC': w.setStance(m, (m.stance === 1 ? 0 : 1) as Stance); break; case 'KeyZ': w.setStance(m, (m.stance === 2 ? 1 : 2) as Stance); break;
    case 'Space': if (m.stance > 0 && !w.map.terrain.insideBox(m.x + Math.sin(m.yaw) * 0.75, m.z + Math.cos(m.yaw) * 0.75, 0.15)) w.setStance(m, (m.stance - 1) as Stance); else w.hop(m); break;
    case 'Stance': w.setStance(m, ((m.stance + 1) % 3) as Stance); break; case 'Aim': aim = !(aim || glass); glass = false; break; case 'More': more = !more; break;
    case 'KeyV': if (d && w.call) { m.dialUp = Math.round(w.call.up * 10) / 1e4; m.dialRight = Math.round(w.call.wind * 10) / 1e4; sound.play({ type: 'click', x: 0, y: 0, z: 0, mine: true }, w); } else w.say('', !d ? 'Only the sniper\'s sights can be set.' : 'No call to set. Ask for the range first.', 'info'); break;
    case 'KeyR': w.reload(m); break; case 'KeyH': w.bandage(m); break; case 'KeyE': w.cuff(); break; case 'KeyF': w.ask(); break; case 'KeyK': hud.readWind(w); break;
    case 'KeyT': w.swap(); aim = false; glass = false; break; case 'KeyB': if (!d) { glass = !glass; aim = false; } else w.say('', 'Only the spotter carries the spotting scope. Switch to him first.', 'info'); break;
    case 'KeyL': show('card', $('card').classList.contains('hidden')); break; case 'Tab': hud.tasks(); break; case 'Backspace': m.dialUp = m.dialRight = 0; break;
    case 'Digit1': w.command('follow'); break; case 'Digit2': w.command('hold'); break; case 'Digit3': { const h = look(); if (h && Math.hypot(h.x - m.x, h.z - m.z) < 260) w.command('move', { x: h.x, z: h.z }); else w.say('', 'Look at nearer ground to send them there.', 'info'); break; }
    case 'Digit4': w.loose(); break; case 'KeyQ': w.nextTo(); break;
  }
}
window.addEventListener('keyup', e => keys.delete(e.code)); window.addEventListener('blur', () => { keys.clear(); fire = false; if (mode === 'play' && !paper.open) pause(true); });

let last = 0, acc = 0, fpsN = 0, fpsT = 0, menuT = 0, endT = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (mode === 'load') return;
  fpsN++; fpsT += dt; if (fpsT > 0.5) { ren.adapt(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  const w = world, asp = cv.clientWidth / Math.max(1, cv.clientHeight), play = mode === 'play';
  if (play) {
    const i = w.input, on = !paper.open; i.f = on ? (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) : 0; i.r = on ? (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) : 0; const sh = keys.has('ShiftLeft') || keys.has('ShiftRight'); i.run = sh; i.steady = sh || steady; if (on && (thumb.x || thumb.y)) { i.f = -thumb.y; i.r = thumb.x; i.run = thumb.run; } i.fire = fire && on; i.aim = aim && !glass;
    if ((i.f || i.r) && glass) glass = false; if (i.run && i.f > 0 && !w.me.aim) aim = false;
    // a frame that will not hold the mouse: keep turning while it rests at the edge of the picture
    if (!locked && on && !isTouch()) { const ex = mouse.x < 0.04 ? mouse.x / 0.04 - 1 : mouse.x > 0.96 ? (mouse.x - 0.96) / 0.04 : 0, ey = mouse.y < 0.04 ? mouse.y / 0.04 - 1 : mouse.y > 0.96 ? (mouse.y - 0.96) / 0.04 : 0; if (ex || ey) turn(ex * dt * 1100, ey * dt * 700); }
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
  if (play && isTouch()) pad();
  if (play) hud.draw(w, eye, { mag: sc ? power() : 1, scoped: sc, glass, nv }, dt);
}
function finish() {
  mode = 'end'; if (locked) document.exitPointerLock(); const w = world, r = w.result!, s = w.stats; show('end', true); show('play', false); show('touch', false); show('map', false); paper.open = false; endT = 0;
  $('again').textContent = now.plan ? 'Try this one again' : 'Go again'; show('new', !!now.plan);
  $('end-h').textContent = r.won ? 'Mission done' : 'Mission failed'; $('end-t').textContent = r.text;
  $('end-s').innerHTML = [['Time', `${Math.floor(w.time / 60)} min ${Math.round(w.time % 60)} s`], ['Shots fired', String(s.shots)], ['Hits', String(s.hits)], ['Longest hit', s.longest ? `${Math.round(s.longest)} m` : 'none'], ['Alarm', w.alarmT < 0 ? 'never raised' : `after ${Math.floor(w.alarmT / 60)} min ${Math.round(w.alarmT % 60)} s`], ...(s.civilians ? [['Civilians killed', String(s.civilians)]] : []), ...(s.cuffed ? [['Civilians tied up', String(s.cuffed)]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
function menu() { mode = 'menu'; for (const i of ['pause', 'end', 'play', 'map', 'card', 'touch', 'orders']) show(i, false); paper.open = false; show('menu', true); sound.hush(true); world = quiet(); }
/** the fort, going about its business behind the menu */
const quiet = () => new World({ drop: st.drop, light: st.light === 'any' ? 'night' : st.light, seed: 4 }, base);
const roll = () => (Date.now() ^ Math.random() * 1e9) >>> 0, light = (): Setup['light'] => st.light === 'any' ? (['night', 'dawn', 'day'] as const)[Math.floor(Math.random() * 3)] : st.light;
const LIGHT = { night: 'Night', dawn: 'First light', day: 'Day' };
/** draw a mission and read out the orders for it */
function orders() {
  if (mode !== 'menu') menu(); show('menu', false); show('orders', true); show('set-off', false); $('orders-b').innerHTML = '<p>Drawing up your orders</p>';
  setTimeout(() => {
    if (mode !== 'menu') return; const seed = roll();
    try { const plan = drawPlan({ map: base, space: world.space, pf: world.pf }, seed, st.place); now = { drop: 0, light: light(), seed, plan }; $('orders-b').innerHTML = `<p class="needs-light">${LIGHT[now.light]}</p>` + plan.brief.map(b => `<h3>${b.h}</h3><p>${b.t}</p>`).join(''); show('set-off', true); }
    catch (e) { console.error(e); $('orders-b').innerHTML = '<p>No fair mission could be found this time. Draw another.</p>'; }
  }, 40);
}

// ---- a touch screen: the left thumb walks, the right one looks, buttons do what the keys do ----
const text = new Map<string, string>(), put = (id: string, s: string) => { if (text.get(id) !== s) { text.set(id, s); $(id).textContent = s; } };
function pad() {
  const w = world, m = w.me, sn = m.role === 'sniper', sc = scoped(); document.documentElement.classList.toggle('scoped', sc); $('touch').classList.toggle('spotter', m.role === 'spotter'); $('touch').classList.toggle('carbine', !sn); show('dial', sc); $('touch').classList.toggle('small', !sn && !glass); show('more', more); document.documentElement.classList.toggle('more', more); put('t-who', w.to ? `Orders to ${w.to.name}` : 'Orders to all'); show('t-use', !!w.cuffable()); show('t-bandage', m.bleed > 0 && !m.bandageT && m.bandages > 0);
  const on: Record<string, boolean> = { compass: hud.compass, nv, glass, aim: aim || glass, more }; document.querySelectorAll<HTMLElement>('#touch [data-on]').forEach(b => b.classList.toggle('on', on[b.dataset.on!]));
  put('t-stance', ['Crouch', 'Lie down', 'Stand up'][m.stance]); put('t-fire', glass ? 'Send it' : 'Fire');
  if (sc) { const c = w.call && w.time - w.call.t < 60 ? w.call : null, W = sn ? m.dialRight * 1000 : 0; put('d-up', `Up ${(m.dialUp * 1000).toFixed(1)}`); put('d-wind', sn ? `${Math.abs(W) < 0.05 ? 'Wind 0' : `${Math.abs(W).toFixed(1)} ${W < 0 ? 'left' : 'right'}`}` : w.windCall ? `${Math.abs(w.windCall).toFixed(1)} from ${w.windCall > 0 ? 'left' : 'right'}` : 'Wind 0'); put('d-zoom', `${power().toFixed(power() < 5 ? 1 : 0)}×`); put('dial-t', c ? `${Math.round(c.range)} m, up ${c.up.toFixed(1)}, ${Math.abs(c.wind) < 0.05 ? 'no wind' : `${Math.abs(c.wind).toFixed(1)} ${c.wind < 0 ? 'left' : 'right'}`}` : 'Press Range on a target'); }
}
function touches() {
  const T = new Map<number, { x: number; y: number; stick: boolean; wait?: boolean }>(), st0 = { x: 0, y: 0 }, R = 44, stick = $('stick'), knob = stick.firstElementChild as HTMLElement; let gap = 0;
  const drop = (id: number) => { if (T.get(id)?.stick) { thumb.x = thumb.y = 0; thumb.run = false; stick.classList.add('hidden'); } T.delete(id); gap = 0; };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || mode !== 'play') return; e.preventDefault(); more = false; try { cv.setPointerCapture(e.pointerId); } catch { /* it has gone already */ }
    const s = !scoped() && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3 && ![...T.values()].some(t => t.stick); T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: s });
    if (s) { st0.x = e.clientX; st0.y = e.clientY; stick.style.left = `${e.clientX}px`; stick.style.top = `${e.clientY}px`; knob.style.transform = ''; stick.classList.remove('hidden'); }
  });
  const slide = (e: PointerEvent) => {
    const t = T.get(e.pointerId); if (!t || mode !== 'play') return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (t.wait) { if (Math.hypot(dx, dy) < 10) return; t.wait = false; t.x = e.clientX; t.y = e.clientY; return; } t.x = e.clientX; t.y = e.clientY;
    if (t.stick) {
      // a thumb that goes well past the ring brings the ring along, so there is always room to push and to come back
      const far = Math.hypot(e.clientX - st0.x, e.clientY - st0.y) / R; if (far > 1.25) { const q = 1 - 1.25 / far; st0.x += (e.clientX - st0.x) * q; st0.y += (e.clientY - st0.y) * q; stick.style.left = `${st0.x}px`; stick.style.top = `${st0.y}px`; }
      const x = (e.clientX - st0.x) / R, y = (e.clientY - st0.y) / R, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; thumb.x = l < 0.18 ? 0 : x * k; thumb.y = l < 0.18 ? 0 : y * k; thumb.run = l > (thumb.run ? 0.85 : 1.08) && y < -0.5 * l; knob.style.transform = `translate(${x * k * R}px, ${y * k * R}px)`; stick.classList.toggle('run', thumb.run); return;
    }
    const L = [...T.values()].filter(q => !q.stick && !q.wait); if (L.length === 2 && scoped()) { const g = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y); if (gap) zoom(g / gap); gap = g; return; } turn(dx, dy);
  };
  cv.addEventListener('pointermove', slide); for (const n of ['pointerup', 'pointercancel'] as const) cv.addEventListener(n, e => drop(e.pointerId));
  // the fire button: press it, and slide on it to keep the aim
  const hold = (id: string, down: () => void, up: () => void) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* gone */ } b.classList.add('on'); T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: false }); down(); }); b.addEventListener('pointermove', slide); for (const n of ['pointerup', 'pointercancel'] as const) b.addEventListener(n, e => { b.classList.remove('on'); T.delete(e.pointerId); gap = 0; up(); }); };
  hold('t-fire', () => { if (glass) world.send(); else fire = true; }, () => { fire = false; }); hold('t-steady', () => { steady = true; }, () => { steady = false; });
  document.querySelectorAll<HTMLElement>('#touch [data-k]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); const k = b.dataset.k!; press(k); if (k !== 'More' && k !== 'KeyQ') more = false; }));
  $('other').addEventListener('pointerdown', e => { const i = (e.target as HTMLElement).closest<HTMLElement>('[data-man]')?.dataset.man; if (mode === 'play' && i) { e.preventDefault(); world.pick(world.squad[+i]); } });
  // a thumb resting on one of the lower buttons can still slide to look round
  document.querySelectorAll<HTMLElement>('.t-act [data-k]').forEach(b => { b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') T.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: false, wait: true }); }); b.addEventListener('pointermove', slide); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(n, e => drop(e.pointerId)); });
  document.querySelectorAll<HTMLElement>('#touch [data-hold], #touch [data-zoom]').forEach(b => { let h = 0; const go = () => b.dataset.hold ? press(b.dataset.hold, true) : zoom(b.dataset.zoom === '1' ? 1.08 : 1 / 1.08), stop = () => { clearInterval(h); h = 0; }; b.addEventListener('pointerdown', e => { e.preventDefault(); stop(); go(); const t0 = performance.now(); h = window.setInterval(() => { if (mode !== 'play') stop(); else if (performance.now() - t0 > 350) go(); }, 70); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(n, stop); });
  const begun = () => { if (!isTouch()) { document.documentElement.classList.add('touch'); if (mode === 'play') show('touch', !paper.open); } }; if (matchMedia('(pointer: coarse)').matches) { begun(); mag = { rifle: 12, carbine: 2, glass: 14 }; } window.addEventListener('touchstart', begun, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { T.clear(); thumb.x = thumb.y = 0; thumb.run = steady = false; stick.classList.add('hidden'); if (mode === 'play' && !paper.open) pause(true); } }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
}
function wire() {
  touches();
  const pick = (name: 'drop' | 'light' | 'mission' | 'place', v: string) => { if (name === 'drop') st.drop = +v; else (st as unknown as Record<string, string>)[name] = v; save(st); mark(); };
  const mark = () => { document.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(st[b.dataset.pick as 'drop' | 'light' | 'mission' | 'place'])))); $('drop-t').textContent = base.drops[st.drop].text; show('for-random', st.mission === 'random'); show('for-fort', st.mission === 'fort'); if (mode === 'menu') world.setup.light = st.light === 'any' ? 'night' : st.light; };
  document.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => pick(b.dataset.pick as 'drop', b.dataset.v!)); mark();
  const go = () => st.mission === 'random' ? orders() : begin({ drop: st.drop, light: light(), seed: roll() }), again = () => now.plan ? begin(now) : begin({ ...now, seed: roll() }); $('go').onclick = go; $('again').onclick = again; $('restart').onclick = again; $('set-off').onclick = () => begin(now); $('another').onclick = orders; $('new').onclick = orders; $('orders-back').onclick = menu; $('resume').onclick = () => { pause(false); full(); }; $('quit').onclick = menu; $('to-menu').onclick = menu; $('map-close').onclick = toggleMap; $('map-clear').onclick = () => paper.clear();
  const sens = $<HTMLInputElement>('sens'), vol = $<HTMLInputElement>('vol'), q = $<HTMLSelectElement>('quality'), inv = $<HTMLInputElement>('invert'); sens.value = String(st.sens); vol.value = String(st.volume); q.value = st.quality; inv.checked = st.invert;
  sens.oninput = () => { st.sens = +sens.value; save(st); }; vol.oninput = () => { st.volume = +vol.value; sound.volume = st.volume; save(st); }; q.onchange = () => { st.quality = q.value as typeof st.quality; ren.setQuality(st.quality); save(st); }; inv.onchange = () => { st.invert = inv.checked; save(st); };
  tick(); document.querySelectorAll<HTMLInputElement>('[data-full]').forEach(b => { b.onchange = () => { st.full = b.checked; save(st); tick(); full(true); }; });
  $('card-rows').innerHTML = dope(WEAPONS.rifle).map(c => `<tr><td>${c.range}</td><td>${c.up.toFixed(1)}</td><td>${(c.wind * 4).toFixed(1)}</td><td>${c.time.toFixed(1)}</td></tr>`).join('');
  window.addEventListener('resize', () => { if (paper.open) paper.paint(); });
}
async function boot() {
  const note = (t: string) => { $('load-t').textContent = t; return new Promise(r => setTimeout(r, 30)); };
  try {
    await note('Shaping the hills'); const map = base = buildCompound(); world = quiet();
    await note('Lighting the valley'); ren = new Renderer(cv, map); ren.setQuality(st.quality);
    await note('Printing the map'); try { await Promise.race([document.fonts.load('600 20px "Saira Semi Condensed"'), new Promise(r => setTimeout(r, 1500))]); } catch { /* the plain face will do */ } hud = new Hud($<HTMLCanvasElement>('hud')); paper = new PaperMap($<HTMLCanvasElement>('paper'), map, world.drop);
    wire(); show('loading', false); mode = 'menu'; show('menu', true); requestAnimationFrame(frame);
  } catch (e) { $('load-t').textContent = 'The game could not start: ' + (e instanceof Error ? e.message.split('\n')[0] : String(e)); console.error(e); }
}
Object.assign(window, { __kr: { get world() { return world; }, get ren() { return ren; }, eye, begin, get mode() { return mode; }, set nv(v: boolean) { nv = v; }, set aim(v: boolean) { aim = v; }, set glass(v: boolean) { glass = v; }, get mag() { return mag; }, map: toggleMap, get hud() { return hud; } } });
void boot();
