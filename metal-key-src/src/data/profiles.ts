// Standard section catalogue. Dimensions as published in the cited standards (status: unverified until checked
// against the official edition). Section properties are CALCULATED from geometry; catalogue mass is shown separately.
import { en10219Radii } from '../engine/shapes';

export interface ProfileSize { id: string; series: string; name: string; family: string; params: Record<string, number>; catMass?: number; source: string; legacy?: boolean; schedule?: string; nps?: string }
export interface Series { id: string; fa: string; en: string; family: string; source: string; std: string; note?: string; group: string }

export const SERIES: Series[] = [
  { id: 'IPE', fa: 'تیرآهن IPE', en: 'IPE — European I beam', family: 'I', source: 'EN10365', std: 'EN 10365 / DIN 1025-5', group: 'beam' },
  { id: 'HEA', fa: 'تیرآهن بال‌پهن HEA', en: 'HEA — wide flange (light)', family: 'I', source: 'EN10365', std: 'EN 10365 / DIN 1025-3', group: 'beam' },
  { id: 'HEB', fa: 'تیرآهن بال‌پهن HEB', en: 'HEB — wide flange', family: 'I', source: 'EN10365', std: 'EN 10365 / DIN 1025-2', group: 'beam' },
  { id: 'UPN', fa: 'ناودانی UPN', en: 'UPN — tapered channel', family: 'UPN', source: 'DIN1026-1', std: 'DIN 1026-1 / EN 10365', group: 'channel', note: 'geometry approximated (8% slope, radii omitted) — catalogue mass governs' },
  { id: 'L', fa: 'نبشی بال مساوی', en: 'Equal angle', family: 'L', source: 'EN10056-1', std: 'EN 10056-1', group: 'angle' },
  { id: 'SHS', fa: 'قوطی مربعی (سرد نورد)', en: 'SHS cold-formed', family: 'RHS', source: 'EN10219-2', std: 'EN 10219-2', group: 'hollow', note: 'corner radii per EN 10219-2 calculation values' },
  { id: 'RHS', fa: 'قوطی مستطیلی (سرد نورد)', en: 'RHS cold-formed', family: 'RHS', source: 'EN10219-2', std: 'EN 10219-2', group: 'hollow', note: 'corner radii per EN 10219-2 calculation values' },
  { id: 'PIPE', fa: 'لوله فولادی (اسکجول)', en: 'Steel pipe (schedule)', family: 'CHS', source: 'ASME-B36.10M', std: 'ASME B36.10M', group: 'hollow', note: 'DN/NPS are nominal sizes — OD shown is the actual outside diameter' },
];

const mk = (series: string, family: string, source: string) => (name: string, params: Record<string, number>, catMass?: number, extra: Partial<ProfileSize> = {}): ProfileSize =>
  ({ id: `${series}-${name}`.replace(/\s+/g, ''), series, name, family, params, catMass, source, ...extra });

const ipe = mk('IPE', 'I', 'EN10365');
const IPE: ProfileSize[] = ([
  [80, 46, 3.8, 5.2, 5, 6.0], [100, 55, 4.1, 5.7, 7, 8.1], [120, 64, 4.4, 6.3, 7, 10.4], [140, 73, 4.7, 6.9, 7, 12.9], [160, 82, 5.0, 7.4, 9, 15.8],
  [180, 91, 5.3, 8.0, 9, 18.8], [200, 100, 5.6, 8.5, 12, 22.4], [220, 110, 5.9, 9.2, 12, 26.2], [240, 120, 6.2, 9.8, 15, 30.7], [270, 135, 6.6, 10.2, 15, 36.1],
  [300, 150, 7.1, 10.7, 15, 42.2], [330, 160, 7.5, 11.5, 18, 49.1], [360, 170, 8.0, 12.7, 18, 57.1], [400, 180, 8.6, 13.5, 21, 66.3], [450, 190, 9.4, 14.6, 21, 77.6],
  [500, 200, 10.2, 16.0, 21, 90.7], [550, 210, 11.1, 17.2, 24, 106], [600, 220, 12.0, 19.0, 24, 122],
] as number[][]).map(([h, b, tw, tf, r, m]) => ipe(`IPE ${h}`, { h, b, tw, tf, r }, m));

const hea = mk('HEA', 'I', 'EN10365');
const HEA: ProfileSize[] = ([
  [100, 96, 100, 5, 8, 12, 16.7], [120, 114, 120, 5, 8, 12, 19.9], [140, 133, 140, 5.5, 8.5, 12, 24.7], [160, 152, 160, 6, 9, 15, 30.4], [180, 171, 180, 6, 9.5, 15, 35.5],
  [200, 190, 200, 6.5, 10, 18, 42.3], [220, 210, 220, 7, 11, 18, 50.5], [240, 230, 240, 7.5, 12, 21, 60.3], [260, 250, 260, 7.5, 12.5, 24, 68.2], [280, 270, 280, 8, 13, 24, 76.4], [300, 290, 300, 8.5, 14, 27, 88.3],
] as number[][]).map(([n, h, b, tw, tf, r, m]) => hea(`HEA ${n}`, { h, b, tw, tf, r }, m));

const heb = mk('HEB', 'I', 'EN10365');
const HEB: ProfileSize[] = ([
  [100, 100, 6, 10, 12, 20.4], [120, 120, 6.5, 11, 12, 26.7], [140, 140, 7, 12, 12, 33.7], [160, 160, 8, 13, 15, 42.6], [180, 180, 8.5, 14, 15, 51.2],
  [200, 200, 9, 15, 18, 61.3], [220, 220, 9.5, 16, 18, 71.5], [240, 240, 10, 17, 21, 83.2], [260, 260, 10, 17.5, 24, 93.0], [280, 280, 10.5, 18, 24, 103],
  [300, 300, 11, 19, 27, 117], [320, 300, 11.5, 20.5, 27, 127], [340, 300, 12, 21.5, 27, 134], [360, 300, 12.5, 22.5, 27, 142], [400, 300, 13.5, 24, 27, 155],
  [450, 300, 14, 26, 27, 171], [500, 300, 14.5, 28, 27, 187], [600, 300, 15.5, 30, 27, 212],
] as number[][]).map(([h, b, tw, tf, r, m]) => heb(`HEB ${h}`, { h, b, tw, tf, r }, m));

const upn = mk('UPN', 'UPN', 'DIN1026-1');
const UPN: ProfileSize[] = ([
  [80, 45, 6, 8, 8.64], [100, 50, 6, 8.5, 10.6], [120, 55, 7, 9, 13.4], [140, 60, 7, 10, 16.0], [160, 65, 7.5, 10.5, 18.8], [180, 70, 8, 11, 22.0],
  [200, 75, 8.5, 11.5, 25.3], [220, 80, 9, 12.5, 29.4], [240, 85, 9.5, 13, 33.2], [260, 90, 10, 14, 37.9], [280, 95, 10, 15, 41.8], [300, 100, 10, 16, 46.2],
] as number[][]).map(([h, b, tw, tf, m]) => upn(`UPN ${h}`, { h, b, tw, tf }, m));

const ang = mk('L', 'L', 'EN10056-1');
const L: ProfileSize[] = ([
  [20, 3, 3.5], [25, 3, 3.5], [30, 3, 5], [40, 4, 6], [50, 5, 7], [60, 6, 8], [70, 7, 9], [80, 8, 10], [90, 9, 11], [100, 10, 12], [120, 12, 13], [150, 15, 16],
] as number[][]).map(([a, t, r1]) => ang(`L ${a}×${a}×${t}`, { a, b: a, t, r1, r2: r1 / 2 }));

const shs = mk('SHS', 'RHS', 'EN10219-2');
const SHS: ProfileSize[] = ([[20, 2], [30, 2], [40, 3], [50, 3], [60, 4], [80, 4], [100, 5], [120, 6], [150, 6], [200, 8], [250, 10]] as number[][])
  .map(([B, t]) => shs(`SHS ${B}×${B}×${t}`, { B, H: B, t, ro: 0 }));
const rhs = mk('RHS', 'RHS', 'EN10219-2');
const RHS: ProfileSize[] = ([[40, 20, 2], [60, 40, 3], [80, 40, 3], [100, 50, 4], [120, 60, 4], [150, 100, 5], [200, 100, 6], [250, 150, 8], [300, 200, 10]] as number[][])
  .map(([H, B, t]) => rhs(`RHS ${H}×${B}×${t}`, { B, H, t, ro: 0 }));

// ASME B36.10M — OD (mm) and wall (mm) by schedule. Only combinations listed here are selectable.
export const PIPE_TABLE: { nps: string; dn: number; od: number; walls: Record<string, number> }[] = [
  { nps: '1/2', dn: 15, od: 21.3, walls: { '10': 2.11, '40': 2.77, 'STD': 2.77, '80': 3.73, 'XS': 3.73, '160': 4.78 } },
  { nps: '3/4', dn: 20, od: 26.7, walls: { '10': 2.11, '40': 2.87, 'STD': 2.87, '80': 3.91, 'XS': 3.91, '160': 5.56 } },
  { nps: '1', dn: 25, od: 33.4, walls: { '10': 2.77, '40': 3.38, 'STD': 3.38, '80': 4.55, 'XS': 4.55, '160': 6.35 } },
  { nps: '1 1/4', dn: 32, od: 42.2, walls: { '10': 2.77, '40': 3.56, 'STD': 3.56, '80': 4.85, 'XS': 4.85, '160': 6.35 } },
  { nps: '1 1/2', dn: 40, od: 48.3, walls: { '10': 2.77, '40': 3.68, 'STD': 3.68, '80': 5.08, 'XS': 5.08, '160': 7.14 } },
  { nps: '2', dn: 50, od: 60.3, walls: { '10': 2.77, '40': 3.91, 'STD': 3.91, '80': 5.54, 'XS': 5.54, '160': 8.74 } },
  { nps: '2 1/2', dn: 65, od: 73.0, walls: { '10': 3.05, '40': 5.16, 'STD': 5.16, '80': 7.01, 'XS': 7.01, '160': 9.53 } },
  { nps: '3', dn: 80, od: 88.9, walls: { '10': 3.05, '40': 5.49, 'STD': 5.49, '80': 7.62, 'XS': 7.62, '160': 11.13 } },
  { nps: '4', dn: 100, od: 114.3, walls: { '10': 3.05, '40': 6.02, 'STD': 6.02, '80': 8.56, 'XS': 8.56, '160': 13.49 } },
  { nps: '5', dn: 125, od: 141.3, walls: { '40': 6.55, 'STD': 6.55, '80': 9.53, 'XS': 9.53 } },
  { nps: '6', dn: 150, od: 168.3, walls: { '10': 3.40, '40': 7.11, 'STD': 7.11, '80': 10.97, 'XS': 10.97, '160': 18.26 } },
  { nps: '8', dn: 200, od: 219.1, walls: { '10': 3.76, '40': 8.18, 'STD': 8.18, '80': 12.70, 'XS': 12.70, '160': 23.01 } },
  { nps: '10', dn: 250, od: 273.0, walls: { '10': 4.19, '40': 9.27, 'STD': 9.27, '80': 15.09, 'XS': 12.70 } },
  { nps: '12', dn: 300, od: 323.8, walls: { '10': 4.57, '40': 10.31, 'STD': 9.53, '80': 17.48, 'XS': 12.70 } },
];
const pipe = mk('PIPE', 'CHS', 'ASME-B36.10M');
const PIPES: ProfileSize[] = PIPE_TABLE.flatMap(r => Object.entries(r.walls).filter(([s]) => ['40', '80'].includes(s))
  .map(([s, t]) => pipe(`NPS ${r.nps} SCH ${s}`, { D: r.od, t }, undefined, { schedule: s, nps: r.nps })));

export const PROFILES: ProfileSize[] = [...IPE, ...HEA, ...HEB, ...UPN, ...L, ...SHS, ...RHS, ...PIPES];
export const profilesOf = (series: string) => PROFILES.filter(p => p.series === series);
export { en10219Radii };
