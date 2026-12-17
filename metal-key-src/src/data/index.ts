import { MATERIALS } from './materials';
import { EQUIVALENCES } from './equivalents';
import { PROFILES, SERIES } from './profiles';
import { buildIndex, search, type Hit } from '../engine/search';
import type { Material, Equivalence } from './types';
import type { ProfileSize } from './profiles';

export const DB_VERSION = '2026.12.17-a';
export const DB_DATE = '2026-12-16';
export const matById = new Map(MATERIALS.map(m => [m.id, m]));
export const getMat = (id: string) => matById.get(id);
export const equivalentsOf = (id: string): (Equivalence & { other: Material })[] =>
  EQUIVALENCES.filter(e => e.a === id || e.b === id).map(e => ({ ...e, other: matById.get(e.a === id ? e.b : e.a)! })).filter(e => e.other);

export type SearchItem = { kind: 'material'; m: Material } | { kind: 'profile'; p: ProfileSize };
const items: SearchItem[] = [...MATERIALS.map(m => ({ kind: 'material' as const, m })), ...PROFILES.map(p => ({ kind: 'profile' as const, p }))];
const index = buildIndex(items, it => it.kind === 'material'
  ? [{ text: it.m.name }, ...it.m.designations.map(d => ({ text: d.value, alias: true })), ...(it.m.aliases ?? []).map(a => ({ text: a, alias: true })), ...(it.m.nameFa ? [{ text: it.m.nameFa, alias: true }] : [])]
  : [{ text: it.p.name }, ...(it.p.nps ? [{ text: `DN${it.p.nps}`, alias: true }] : [])]);
export const searchAll = (q: string, limit = 30): Hit<SearchItem>[] => search(index, q, limit);

/** Parse free-form section queries like "SHS 100x100x5", "CHS 168.3x6.3", "RHS 120x60x4", "Ø50", "pipe 114.3x6". */
export function parseSectionQuery(q: string): { family: string; params: Record<string, number>; name: string } | null {
  const s = q.trim().toUpperCase().replace(/[×*]/g, 'X').replace(/,/g, '.');
  let m = s.match(/^(SHS|RHS)\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'RHS', params: { H: +m[2], B: +m[3], t: +m[4], ro: 0 }, name: `${m[1]} ${m[2]}×${m[3]}×${m[4]}` };
  m = s.match(/^(SHS)\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'RHS', params: { H: +m[2], B: +m[2], t: +m[3], ro: 0 }, name: `SHS ${m[2]}×${m[2]}×${m[3]}` };
  m = s.match(/^(CHS|PIPE|TUBE|لوله)\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'CHS', params: { D: +m[2], t: +m[3] }, name: `CHS ${m[2]}×${m[3]}` };
  m = s.match(/^(?:Ø|⌀|D|ROUND)\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'ROUND', params: { D: +m[1] }, name: `Ø${m[1]}` };
  m = s.match(/^(?:FLAT|FL)\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'SQ', params: { b: +m[1], t: +m[2] }, name: `FL ${m[1]}×${m[2]}` };
  m = s.match(/^L\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)$/);
  if (m) return { family: 'L', params: { a: +m[1], b: +m[2], t: +m[3], r1: 0, r2: 0 }, name: `L ${m[1]}×${m[2]}×${m[3]} (sharp corners)` };
  return null;
}
export { MATERIALS, EQUIVALENCES, PROFILES, SERIES };
export { profilesOf } from './profiles';
