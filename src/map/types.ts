import type { Terrain } from '../terrain/terrain';
export interface Landmark { name: string; x: number; z: number }
export interface MapResult {
  terrain: Terrain; landmarks: Record<string, Landmark>;
  /** height function for scenery beyond the playable area */
  backdrop?: (x: number, z: number) => number; far?: number;
}
