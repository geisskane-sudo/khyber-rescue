// Every sound is made here from noise and simple tones, so there is nothing to download. Far sounds arrive late, as they do.
import type { GameEvent, World } from '../sim/world';
import { angleDiff, clamp } from '../core/math';
export class Sound {
  private c: AudioContext | null = null; private out!: GainNode; private buf!: AudioBuffer; private windG!: GainNode; private windF!: BiquadFilterNode; volume = 0.8; private cricket = 0;
  start() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch { return; } const c = this.c; this.out = c.createGain(); const lim = c.createDynamicsCompressor(); this.out.connect(lim); lim.connect(c.destination); this.setVolume(this.volume);
    this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(); n.buffer = this.buf; n.loop = true; this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 300; this.windF.Q.value = 0.6; this.windG = c.createGain(); this.windG.gain.value = 0; n.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.out); n.start();
  }
  setVolume(v: number) { this.volume = v; if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  hush(on: boolean) { if (this.c) this.out.gain.setTargetAtTime(on ? 0 : this.volume, this.c.currentTime, 0.1); }
  private noise(freq: number, q: number, dur: number, gain: number, at = 0, pan = 0, type: BiquadFilterType = 'lowpass', to = freq * 0.4) {
    const c = this.c; if (!c || gain < 0.002) return; const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0006, t + dur); p.pan.value = pan; s.connect(f); f.connect(g); g.connect(p); p.connect(this.out); s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.05);
  }
  private tone(f0: number, f1: number, dur: number, gain: number, at = 0, pan = 0, type: OscillatorType = 'sine', band = 0) {
    const c = this.c; if (!c || gain < 0.002) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0006, t + dur); p.pan.value = pan;
    if (band) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = band; f.Q.value = 1.4; o.connect(f); f.connect(g); } else o.connect(g); g.connect(p); p.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }
  play(e: GameEvent, w: World) {
    if (!this.c) return; const me = w.me, dx = e.x - me.x, dz = e.z - me.z, d = e.mine ? 0 : Math.hypot(dx, dz), pan = d < 1 ? 0 : clamp(Math.sin(angleDiff(Math.atan2(dx, dz), me.yaw)) * 0.8, -0.8, 0.8), late = d / 340, near = 1 / (1 + d / 12);
    switch (e.type) {
      case 'shot':
        if (e.w === 'ak') { const g = 0.9 / (1 + d / 90); this.noise(Math.max(500, 5200 - d * 9), 0.5, 0.22, g, late, pan); this.tone(150, 45, 0.18, g * 0.8, late, pan); this.noise(700, 0.5, 1.4, g * 0.25, late + 0.09, pan, 'lowpass', 150); }
        else { const g = (e.w === 'rifle' ? 0.8 : 0.45) / (1 + d / 25); this.noise(2600, 0.6, 0.13, g, late, pan); this.tone(120, 50, 0.12, g * 0.8, late, pan); if (e.w === 'rifle') this.noise(1800, 0.5, 1.6, g * 0.18, late + 0.12, pan, 'lowpass', 200); }
        break;
      case 'crack': this.noise(7000, 0.4, 0.05, 0.5 * (e.k ?? 1) * (e.mine ? 1 : near), 0, pan, 'highpass', 5000); break;
      case 'dust': this.noise(900, 0.6, 0.12, 0.5 * near, late, pan); break;
      case 'spark': this.noise(3200, 2, 0.08, 0.5 * near, late, pan, 'bandpass'); this.tone(2400, 900, 0.35, 0.1 * near, late, pan, 'triangle'); break;
      case 'blood': this.noise(420, 0.7, 0.09, 0.6 / (1 + d / 130), late, pan); break;
      case 'step': { const v = (e.k ?? 1) > 3 ? 0.16 : 0.07; this.noise(950 + Math.random() * 500, 0.8, 0.09, v * (e.mine ? 1 : near * 1.6), 0, pan, 'bandpass'); break; }
      case 'bolt': if (e.mine || d < 15) for (const [t, f] of [[0.45, 2600], [0.62, 1900], [0.95, 2100], [1.12, 3000]]) this.noise(f, 5, 0.045, 0.22 * (e.mine ? 1 : near), t, pan, 'bandpass'); break;
      case 'reload': if (e.mine || d < 25) for (const [t, f] of [[0.5, 1500], [1.6, 1200], [2.2, 2300]]) this.noise(f, 4, 0.06, 0.25 * (e.mine ? 1 : near), t, pan, 'bandpass'); break;
      case 'dry': case 'click': this.noise(3200, 6, 0.03, 0.3, 0, 0, 'bandpass'); break;
      case 'shout': { const g = 0.5 * (e.k ?? 1) / (1 + d / 60), b = 150 + (Math.abs(e.x * 7) % 50); for (let i = 0; i < 3; i++) this.tone(b * (1.15 + i * 0.12), b * (0.95 + i * 0.05), 0.2 + 0.06 * i, g, late + i * 0.24, pan, 'sawtooth', 850 + i * 220); break; }
      case 'hurt': if (e.mine) { this.tone(180, 90, 0.25, 0.4, 0, 0, 'sawtooth', 500); this.noise(300, 0.7, 0.2, 0.7); } break;
      case 'bark': { const k = e.k ?? 1, g = 0.75 * k / (1 + d / 55), b = 420 + Math.random() * 60; if (k < 0.3) { this.tone(95, 80, 0.9, g * 1.6, late, pan, 'sawtooth', 260); break; } this.tone(b, b * 0.55, 0.13, g, late, pan, 'sawtooth', 900); this.noise(1500, 1.2, 0.11, g * 0.6, late, pan, 'bandpass', 600); this.noise(500, 0.6, 0.5, g * 0.08, late + 0.1, pan); break; }
      case 'bleat': { const g = 0.4 * (e.k ?? 1) / (1 + d / 35), b = 430 + Math.random() * 130; for (let i = 0; i < 7; i++) this.tone(b * (i % 2 ? 1.06 : 0.97), b * 0.95, 0.075, g * (1 - i * 0.09), late + i * 0.07, pan, 'sawtooth', 1300); break; }
      case 'engine': { const k = e.k ?? 1, g = 0.3 * k / (1 + d / 45); this.tone(46 + k * 34, 45 + k * 34, 0.3, g, late, pan, 'sawtooth', 130); this.noise(240 + k * 160, 0.7, 0.32, g * 0.5, late, pan, 'lowpass', 200); break; }
      case 'radio': this.noise(2400, 3, 0.09, 0.07, 0, 0, 'bandpass'); break;
    }
  }
  tick(w: World, dt: number) {
    if (!this.c) return; const v = w.windAt(w.me.eye()), s = Math.hypot(v.x, v.z), t = this.c.currentTime; this.windG.gain.setTargetAtTime(clamp(s * s * 0.0028 + s * 0.006, 0, 0.3), t, 0.4); this.windF.frequency.setTargetAtTime(170 + s * 55, t, 0.5);
    if (w.setup.light === 'night') { this.cricket -= dt; if (this.cricket < 0) { this.cricket = 0.7 + Math.random() * 2.5; const p = Math.random() * 1.6 - 0.8, f = 3900 + Math.random() * 500; for (let i = 0; i < 4; i++) this.tone(f, f, 0.035, 0.01, i * 0.05, p); } }
  }
}
