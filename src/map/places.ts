// The places a mission can be set in, made by hand on the one map: for each, where its people may be put. `sim/plan.ts`
// draws a mission from these. Only structures special to a mission (tents, a road barrier) come and go; see `pitch`.
import { FORT, PATHS, trackX } from './khyberMap';
import type { Box, Terrain } from '../terrain/terrain';
import type { Lamp, P, Post } from './compound';

export type PlaceId = 'fort' | 'hamlet' | 'farm' | 'block' | 'camp';
type Spot = { p: P; face?: number; sweep?: number; perch?: number; sit?: boolean; /** the chief way in: whoever has it never leaves it */ keep?: boolean };
export interface Place {
  id: PlaceId; /** as in "at the farmstead" */ at: string; name: string; c: P; yard: P;
  /** the commander walks one of these rounds; the operator sits at one of these sets */
  leader: P[][]; radio: Spot[]; sentries: Spot[]; idle: Spot[];
  fire: P; lamps: Lamp[]; flag: P; crates: { x: number; z: number; yaw: number }[];
  /** where the commander runs from fire: he takes the one farthest from it */ shelter: P[];
  boxes: Omit<Box, 'q'>[]; /** which ends of the road help can come from */ help: ('north' | 'south')[];
  /** the only ways a patrol can walk, where the ground is too steep for a round to be made up */ paths?: () => P[][];
}
const S = 0, N = Math.PI, E = Math.PI / 2, W = -E;
const lamp = (p: P, up: number, reach = 12, power = 0.85): Lamp => ({ ...p, up, reach, power, fire: false });

function fort(): Place {
  const a = (x: number, z: number): P => ({ x: FORT.x + x, z: FORT.z + z });
  return {
    id: 'fort', at: 'in the Old Fort', name: 'the Old Fort', c: FORT, yard: a(0, 2),
    leader: [[a(1, 6), a(9, 5), a(-7, 9), a(3, 1)], [a(-4, 9), a(5, 9), a(13, 8), a(2, 2)], [a(-1, -8), a(-7, -7), a(-8, 3), a(1, 3)]],
    radio: [{ p: a(-11, -2.6), face: E }, { p: a(6, -0.9), face: S }, { p: a(1, 12), face: N }],
    sentries: [{ p: a(1.6, 21.6), face: S, keep: true }, { p: a(-16, -14), face: S - 0.7, sweep: 1.5, perch: 7 }, { p: a(22, 8), face: E }, { p: a(4, -20), face: N }, { p: { x: -283, z: -322 }, face: W, sweep: 1.3 }, { p: a(-23, 20), face: S - 0.8 }, { p: a(22, 19), face: S + 0.8 }],
    idle: [{ p: a(-4.4, 6.9), face: N, sit: true }, { p: a(4.3, 1.8), face: S }, { p: a(11, 1.8), face: S }],
    fire: a(-4, 5), lamps: [lamp(a(-7.5, 15.6), 2.7, 13, 0.9), lamp(a(8, -1.6), 2.3, 11, 0.8)], flag: a(16.5, 14),
    crates: [{ ...a(-10, 1), yaw: 0.2 }, { ...a(13, 6), yaw: 1.3 }, { ...a(-14, 9), yaw: 0.7 }],
    shelter: [a(-11, 11), a(14, 11), a(-11, -12), a(14, -12)], boxes: [], help: ['north', 'south'],
    paths: () => [PATHS[1].filter((_, i) => i % 3 === 0), PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -330 && p.z < -60), PATHS[4].filter((p, i) => i % 6 === 0 && p.z > -460 && p.z < -250)],
  };
}
function hamlet(): Place {
  const a = (x: number, z: number): P => ({ x: 52 + x, z: 72 + z });
  return {
    id: 'hamlet', at: 'in the hamlet', name: 'the hamlet', c: a(0, 0), yard: a(0, 13),
    leader: [[a(-6, 14), a(6, 13), a(12, 17), a(0, 18)], [a(0, 25), a(-10, 26), a(-4, 14), a(6, 16)], [a(8, 26), a(20, 26), a(10, 17), a(0, 15)]],
    radio: [{ p: a(-13, 13), face: S }, { p: a(12, 14), face: S }, { p: a(-24, 14), face: W }],
    sentries: [{ p: a(1, 27), face: S, keep: true }, { p: a(19, -19), face: S + 0.3, sweep: 1.7, perch: 10 }, { p: a(-26, -4), face: W }, { p: a(26, 4), face: E }, { p: a(4, -26), face: N }, { p: a(38, 37), face: S + 0.6 }, { p: a(-36, 26), face: W + 0.6 }],
    idle: [{ p: a(3, 14.5), face: N, sit: true }, { p: a(-3, 9.6), face: S }, { p: a(17, 13.5), face: S }],
    fire: a(3, 12.6), lamps: [lamp(a(-5, 20.8), 2.6, 13, 0.9), lamp(a(-9.5, 10.4), 2.3)], flag: a(19, 19),
    crates: [{ ...a(-18, 16), yaw: 0.1 }, { ...a(17, 17), yaw: 1.4 }], shelter: [a(-18, 19), a(18, 14), a(-7.5, 11), a(8, 11.5)], boxes: [], help: ['north', 'south'],
  };
}
function farm(): Place {
  const Y = 0.22, c = Math.cos(Y), s = Math.sin(Y), a = (u: number, v: number): P => ({ x: -163 + u * c + v * s, z: 15 - u * s + v * c });
  return {
    id: 'farm', at: 'at the farmstead', name: 'the farmstead west of the road', c: a(0, 0), yard: a(0, 3),
    leader: [[a(-4, 6), a(6, 5), a(9, -2), a(-2, -2)], [a(0, 12), a(1, 21), a(-6, 8), a(5, 4)], [a(-11, 8), a(-10, -3), a(2, -5), a(-3, 5)]],
    radio: [{ p: a(-12.5, 2), face: E }, { p: a(6, 10), face: W }, { p: a(1, -8), face: S }],
    sentries: [{ p: a(2, 21), face: Y, keep: true }, { p: a(17, 17), face: Y + 0.6, sweep: 1.6, perch: 8 }, { p: a(-17, 17), face: Y - 0.7, sweep: 1.6, perch: 7.3 }, { p: a(-17, -17), face: N + 0.7, sweep: 1.6, perch: 7.6 }, { p: a(21, -2), face: E + Y }, { p: a(3, -22), face: N + Y }, { p: a(-22, 0), face: W + Y }],
    idle: [{ p: a(-3, 1.8), face: N, sit: true }, { p: a(7, -8.5), face: S }, { p: a(-8, 13), face: E }],
    fire: a(-3, 0), lamps: [lamp(a(5.2, 15.4), 2.7, 13, 0.9), lamp(a(-2.6, -9.6), 2.3)], flag: a(12, 12),
    crates: [{ ...a(12, 1), yaw: 0.3 }, { ...a(-13, -4), yaw: 1.4 }], shelter: [a(-13, 12), a(12, 12), a(-13, -7), a(13, -9)], boxes: [], help: ['north', 'south'],
  };
}
function block(): Place {
  const z0 = -458, a = (x: number, z: number): P => ({ x: trackX(z0) + x, z: z0 + z });
  const wall = (x: number, z: number, w: number, d: number): Place['boxes'][number] => ({ ...a(x, z), w, d, h: 1.15, yaw: 0, kind: 'sangar' }), tent = (x: number, z: number, yaw: number): Place['boxes'][number] => ({ ...a(x, z), w: 4.6, d: 3.4, h: 2.4, yaw, kind: 'tent' });
  return {
    id: 'block', at: 'at the roadblock', name: 'a roadblock at the head of the gorge', c: a(0, 0), yard: a(8, 2),
    leader: [[a(6, 3), a(14, 0), a(9, -8), a(2, -3)], [a(-6, 2), a(3, 5), a(9, 6), a(2, -4)], [a(16, -3), a(24, 2), a(14, 7), a(7, 1)]],
    radio: [{ p: a(20, 7), face: W }, { p: a(12, -12), face: S }, { p: a(-10, -5), face: E }],
    sentries: [{ p: a(-2, 13), face: S, keep: true }, { p: a(2, -17), face: N }, { p: a(-18, 4), face: W }, { p: a(34, 0), face: E }, { p: a(24, 24), face: S + 0.5 }, { p: a(20, -24), face: N - 0.6 }, { p: a(-14, -18), face: N + 0.6 }],
    idle: [{ p: a(10, 3.9), face: N, sit: true }, { p: a(3.6, 9), face: S }, { p: a(18, -4), face: W }],
    fire: a(10, 2), lamps: [lamp(a(4, 9.4), 2.4, 13, 0.9), lamp(a(17, 3), 2.2)], flag: a(5.5, -9),
    crates: [{ ...a(13, 8), yaw: 0.2 }, { ...a(25, -5), yaw: 1.2 }], shelter: [a(28, 9), a(28, -11), a(-9, 8), a(-9, -10)],
    boxes: [wall(-3.6, 9.5, 4, 1), wall(3.8, 11, 4, 1), wall(3.4, -14, 4, 1), wall(-4, -12.6, 4, 1), tent(22, 11, 0.2), tent(30, 5, 1.5), tent(23, -10, -0.2)], help: ['south'],
  };
}
function camp(): Place {
  const a = (x: number, z: number): P => ({ x: 200 + x, z: -433 + z });
  const tent = (x: number, z: number, yaw: number): Place['boxes'][number] => ({ ...a(x, z), w: 4.6, d: 3.4, h: 2.4, yaw, kind: 'tent' }), wall = (x: number, z: number, w: number, d: number): Place['boxes'][number] => ({ ...a(x, z), w, d, h: 1.15, yaw: 0, kind: 'sangar' });
  return {
    id: 'camp', at: 'at the camp', name: 'a camp behind the long ridge', c: a(0, 0), yard: a(0, 0),
    leader: [[a(-6, 3), a(5, 4), a(9, -3), a(-2, -4)], [a(-16, 2), a(-7, 5), a(2, 3), a(-4, -4)], [a(14, 4), a(6, 6), a(-1, 3), a(8, -4)]],
    radio: [{ p: a(-11, -4), face: S }, { p: a(12, -1), face: S }, { p: a(0, 8.5), face: S }],
    sentries: [{ p: a(-32, 2), face: W, keep: true }, { p: a(-22, 14), face: S - 0.6 }, { p: a(3, 17), face: S }, { p: a(24, 12), face: S + 0.7 }, { p: a(34, -2), face: E }, { p: a(18, -16), face: N - 0.4 }, { p: a(-12, -18), face: N }],
    idle: [{ p: a(-1, 1.9), face: N, sit: true }, { p: a(-13, 3), face: S }, { p: a(15, -4), face: S }],
    fire: a(-1, 0), lamps: [lamp(a(-8, -5), 2.3), lamp(a(10, -5.5), 2.3)], flag: a(4.5, -11),
    crates: [{ ...a(-17, -8), yaw: 0.2 }, { ...a(-14, -9), yaw: 0.3 }, { ...a(20, 3), yaw: 1.2 }], shelter: [a(-25, 7), a(21, -8), a(-16, 9), a(18, 9)],
    boxes: [tent(-12, -9, 0.1), tent(-4, -11, -0.1), tent(12, -10, 0.15), tent(18, -5, 1.4), tent(-19, -3, 1.5), wall(3, 14.8, 5, 1), wall(-29.5, 2, 1, 5)], help: ['north', 'south'],
  };
}
export const PLACES: Record<PlaceId, Place> = { fort: fort(), hamlet: hamlet(), farm: farm(), block: block(), camp: camp() };
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

const standing = new WeakMap<Terrain, Box[][]>();
/** put up the tents and barriers of these places, and take down whatever the last mission put up. One world at a time to a map. */
export function pitch(t: Terrain, ids: PlaceId[]) {
  for (const l of standing.get(t) ?? []) t.replaceBoxes(l, []);
  const now = ids.map(i => PLACES[i].boxes.map(b => ({ ...b }) as Box)).filter(l => l.length); for (const l of now) t.replaceBoxes([], l); standing.set(t, now);
}
