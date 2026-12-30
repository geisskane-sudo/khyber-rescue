// The Khyber map as it stands today in the story: an armed band has moved into the Old Fort and holds two airmen there.
// The band, the airmen and the operation are invented.
import { buildKhyberMap, FORT, PATHS, trackX } from './khyberMap';
import type { MapResult } from './types';

export interface Lamp { x: number; z: number; up: number; reach: number; power: number; fire: boolean }
export interface P { x: number; z: number }
export interface Post { name: string; role: 'leader' | 'radio' | 'sentry' | 'patrol' | 'yard'; route: P[]; /** yaw looked along at a post, and how far to either side */ face?: number; sweep?: number; wait: [number, number]; perch?: number; sit?: boolean; /** he never leaves this post, whatever happens */ keep?: boolean }
/** a dog, or a herd of n goats, and how far they stray from their place */
export interface Herd { kind: 'dog' | 'goats'; at: P; n: number; roam: number }
/** someone who lives here: where he works (one place: he sits there), and the ground before his door */
export interface Folk { name: string; route: P[]; home?: P }
/** a truck and its men, who go up and down this road, and how long they halt at each end (s) */
export interface Run { road: P[]; crew: number; wait: [number, number] }
export interface Drop { name: string; at: P; rv: P; rvName: string; text: string }
export interface Compound extends MapResult { lamps: Lamp[]; posts: Post[]; beasts: Herd[]; folk: Folk[]; trucks: Run[]; airmen: { x: number; z: number; yaw: number }[]; mast: P; flag: P; drops: Drop[]; reinforce: P; yard: P; crates: { x: number; z: number; yaw: number }[]; /** where the commander runs from fire */ shelter: P[]; /** "in the fort" */ at: string }

const at = (x: number, z: number): P => ({ x: FORT.x + x, z: FORT.z + z });
export function buildCompound(): Compound {
  const m = buildKhyberMap(), t = m.terrain;
  const box = (x: number, z: number, w: number, d: number, h: number, yaw: number, kind: 'sangar' | 'wall') => t.addBox({ ...at(x, z), w, d, h, yaw, kind });
  // sandbag and stone breastworks at the gate and the two breaches
  box(3.5, 23, 5, 1, 1.15, 0.1, 'sangar'); box(23.5, 9, 1, 5, 1.15, 0, 'sangar'); box(3, -21.5, 6, 1, 1.15, 0, 'sangar');
  t.finalizeCover();
  const S = 0, N = Math.PI, E = Math.PI / 2;
  const down = PATHS[1], half = down.filter((_, i) => i % 3 === 0).map(p => ({ x: p.x, z: p.z }));
  const west = PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -330 && p.z < -60).map(p => ({ x: p.x, z: p.z }));
  return {
    ...m,
    lamps: [{ ...at(-4, 5), up: 0.5, reach: 16, power: 1.5, fire: true }, { ...at(-7.5, 15.6), up: 2.7, reach: 13, power: 0.9, fire: false }, { ...at(8, -1.6), up: 2.3, reach: 11, power: 0.8, fire: false }],
    mast: at(-12, -4), flag: at(16.5, 14), yard: at(0, 2), at: 'in the fort', shelter: [at(-11, 11), at(14, 11), at(-11, -12), at(14, -12)], reinforce: { x: m.landmarks.kotal.x, z: m.landmarks.kotal.z },
    crates: [{ ...at(-10, 1), yaw: 0.2 }, { ...at(13, 6), yaw: 1.3 }, { ...at(-14, 9), yaw: 0.7 }],
    airmen: [{ ...at(6.6, -1.2), yaw: S }, { ...at(8.6, -1.2), yaw: S }],
    posts: [
      { name: 'The commander', role: 'leader', route: [at(1, 6), at(9, 5), at(-7, 9), at(3, 1)], wait: [9, 20] },
      { name: 'The radio operator', role: 'radio', route: [at(-11, -2.6)], face: E, sweep: 0.5, wait: [20, 40], sit: true },
      { name: 'Tower sentry', role: 'sentry', route: [at(-16, -14)], face: S - 0.7, sweep: 1.5, wait: [7, 14], perch: 7, keep: true },
      { name: 'Gate sentry', role: 'sentry', route: [at(1.6, 21.6)], face: S, sweep: 0.9, wait: [6, 12], keep: true },
      { name: 'East sentry', role: 'sentry', route: [at(22, 8)], face: E, sweep: 0.9, wait: [6, 12] },
      { name: 'North sentry', role: 'sentry', route: [at(4, -20)], face: N, sweep: 0.9, wait: [6, 12] },
      { name: 'Guard of the prisoners', role: 'yard', route: [at(4.3, 1.8), at(11, 1.8)], wait: [12, 26], keep: true },
      { name: 'Man by the fire', role: 'yard', route: [at(-4.4, 6.9)], face: N, sweep: 0.7, wait: [15, 30], sit: true },
      { name: 'Path patrol', role: 'patrol', route: half, wait: [3, 8] }, { name: 'Path patrol', role: 'patrol', route: half.map(p => ({ x: p.x + 1.6, z: p.z + 1.4 })), wait: [3, 8] },
      { name: 'Picquet on the neck', role: 'sentry', route: [{ x: -283, z: -322 }], face: -E, sweep: 1.3, wait: [6, 12] },
      { name: 'Wall walker', role: 'patrol', route: [at(-24, 22), at(-24, -22), at(-24, 22), at(12, 24)], wait: [8, 16] },
      { name: 'Col patrol', role: 'patrol', route: west, wait: [6, 14] }, { name: 'Col patrol', role: 'patrol', route: west.map(p => ({ x: p.x + 2, z: p.z + 1 })), wait: [6, 14] },
    ],
    // (first places, to be made random with the missions: the hamlet, the fort yard, and a herd with its dog in each valley you may come by)
    beasts: [
      { kind: 'dog', at: { x: 52, z: 88 }, n: 1, roam: 18 }, { kind: 'dog', at: at(-9, 13), n: 1, roam: 10 },
      { kind: 'goats', at: { x: -395, z: 160 }, n: 9, roam: 16 }, { kind: 'dog', at: { x: -385, z: 172 }, n: 1, roam: 22 },
      { kind: 'goats', at: { x: 325, z: -106 }, n: 9, roam: 16 }, { kind: 'dog', at: { x: 316, z: -98 }, n: 1, roam: 22 },
    ],
    // (first places, as for the animals; every door is in the south wall)
    folk: [
      { name: 'A farmer', route: [{ x: 74, z: 120 }, { x: 40, z: 128 }, { x: 96, z: 84 }], home: { x: 67, z: 84.4 } }, { name: 'An old man', route: [{ x: 41, z: 84 }], home: { x: 37, z: 81.9 } }, { name: 'A boy\'s father', route: [{ x: 30, z: 40 }, { x: 14, z: 72 }, { x: -4, z: 60 }], home: { x: 12, z: 59.4 } },
      { name: 'A farmer', route: [{ x: -150, z: 62 }, { x: -118, z: 20 }, { x: -170, z: 60 }], home: { x: -159.4, z: 4.8 } },
      { name: 'A goatherd', route: [{ x: -388, z: 164 }] }, { name: 'A goatherd', route: [{ x: 318, z: -101 }] },
    ],
    // (the valley road, from the head of the gorge to well south of the hamlet)
    trucks: [{ road: Array.from({ length: 116 }, (_, i) => ({ x: trackX(-440 + i * 8), z: -440 + i * 8 })), crew: 3, wait: [60, 200] }],
    drops: [
      { name: 'West', at: { x: -132, z: 276 }, rv: { x: -300, z: 250 }, rvName: 'the bend of the side valley', text: 'You come in on foot from the south-west, by the mouth of the side valley.' },
      { name: 'East', at: { x: 205, z: -66 }, rv: { x: 400, z: -116 }, rvName: 'the head of the eastern valley', text: 'You come in on foot from the south-east, by the lower end of the valley south of the long ridge.' },
    ],
  };
}
