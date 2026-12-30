import type { PlaceId } from '../map/places';
export interface Settings { sens: number; quality: 'high' | 'medium' | 'low'; volume: number; invert: boolean; full: boolean; drop: number; light: 'any' | 'night' | 'dawn' | 'day'; mission: 'random' | 'fort'; place: 'any' | PlaceId }
const KEY = 'khyber-rescue.settings', D: Settings = { sens: 1, quality: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', volume: 0.8, invert: false, full: false, drop: 0, light: 'night', mission: 'random', place: 'any' };
export function load(): Settings { try { return { ...D, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...D }; } }
export function save(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* the page may not keep anything */ } }
