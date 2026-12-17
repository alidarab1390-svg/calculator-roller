import { describe, expect, it } from 'vitest';
import { area, kgPerMetre, massFromVolume, steppedShaft, volume } from '../src/engine/weight';
import { circleI, rectI, tubeI, gyration, parallelAxis, sectionModulus } from '../src/engine/props';
import { marginPrice, markupPrice, priceBuild, rialToToman } from '../src/engine/pricing';
import { optimiseCuts } from '../src/engine/cutting';
import { convert } from '../src/engine/units';
import { buildSection } from '../src/engine/shapes';
import { sectionProps, circleLoop, orient } from '../src/engine/geometry';
import { normalize, search, buildIndex } from '../src/engine/search';
import { identify, cevMax } from '../src/engine/chemistry';
import { MATERIALS } from '../src/data/materials';
import { PROFILES } from '../src/data/profiles';
import { CalcError } from '../src/engine/validate';

const kg = (A: number, L: number, rho: number) => massFromVolume(A * L, rho);

describe('reference weight tests (spec §53)', () => {
  it('1 round bar D100 L1000 steel ≈ 61.654 kg', () => expect(kg(area.round(100), 1000, 7850)).toBeCloseTo(61.654, 3));
  it('2 plate 1000×1000×10 = 78.5 kg', () => expect(massFromVolume(volume.plate(1000, 1000, 10), 7850)).toBeCloseTo(78.5, 9));
  // spec §53 quotes ≈22.196 kg; exact value is π(100²−80²)/4·1000·7850e-9 = 22.19535 kg (spec rounding is off by 0.0007)
  it('3 tube OD100 ID80 = 22.1953 kg', () => expect(kg(area.tubeOdId(100, 80), 1000, 7850)).toBeCloseTo(22.19535, 5));
  it('3b tube by OD+t equals OD+ID', () => expect(area.tube(100, 10)).toBeCloseTo(area.tubeOdId(100, 80), 9));
  it('5 aluminium bar D100 ≈ 21.206 kg', () => expect(kg(area.round(100), 1000, 2700)).toBeCloseTo(21.206, 3));
  it('kg/m from area', () => expect(kgPerMetre(1000, 7850)).toBeCloseTo(7.85, 9));
  it('hex across flats', () => expect(area.hex(10)).toBeCloseTo(86.6025, 3));
  it('disc & ring', () => { expect(volume.disc(100, 10)).toBeCloseTo(78539.816, 2); expect(volume.ring(100, 50, 10)).toBeCloseTo(58904.862, 2); });
  it('angle sharp & welded I', () => { expect(area.angleSharp(50, 50, 5)).toBe(475); expect(area.weldedI(400, 200, 8, 12)).toBe(2 * 200 * 12 + 376 * 8); });
  it('rhs sharp', () => expect(area.rhsSharp(100, 100, 5)).toBe(1900));
  it('stepped shaft sums steps', () => {
    const r = steppedShaft([{ D: 50, L: 100 }, { D: 60, d: 20, L: 50 }]);
    expect(r.V).toBeCloseTo(Math.PI * 2500 * 100 / 4 + Math.PI * (3600 - 400) * 50 / 4, 6); expect(r.L).toBe(150);
  });
});

describe('section properties (spec §53 test 4)', () => {
  it('rectangle 100×200', () => { const r = rectI(100, 200); expect(r.A).toBe(20000); expect(r.Ix).toBeCloseTo(66666666.67, 1); expect(r.Iy).toBeCloseTo(16666666.67, 1); });
  it('polygon engine agrees with closed form for rectangle incl. plastic modulus', () => {
    const p = buildSection('SQ', { b: 100, t: 200 }).props;
    // b = 100 along x, t = 200 along y
    expect(p.A).toBeCloseTo(20000, 6); expect(p.Ix).toBeCloseTo(66666666.67, 0); expect(p.Iy).toBeCloseTo(16666666.67, 0);
    expect(p.Wplx).toBeCloseTo(100 * 200 ** 2 / 4, 0); expect(p.Wx).toBeCloseTo(100 * 200 ** 2 / 6, 0);
  });
  it('circle/tube closed form', () => {
    expect(circleI(100).I).toBeCloseTo(Math.PI * 1e8 / 64, 3); expect(circleI(100).Jp).toBeCloseTo(2 * circleI(100).I, 6);
    expect(tubeI(100, 80).I).toBeCloseTo(Math.PI * (1e8 - 80 ** 4) / 64, 3);
  });
  it('polygon circle converges to exact', () => { const p = sectionProps([circleLoop(0, 0, 50, 720)]); expect(p.A / (Math.PI * 2500)).toBeCloseTo(1, 4); });
  it('W, i, parallel axis', () => { expect(sectionModulus(1000, 10)).toBe(100); expect(gyration(400, 4)).toBe(10); expect(parallelAxis(10, 2, 3)).toBe(28); });
  it('IPE 200 computed area matches catalogue mass within 1%', () => {
    const p = PROFILES.find(x => x.name === 'IPE 200')!; const s = buildSection('I', p.params).props;
    expect(Math.abs(kgPerMetre(s.A, 7850) / p.catMass! - 1)).toBeLessThan(0.01);
    expect(s.Ix / 1e4).toBeGreaterThan(1900); expect(s.Ix / 1e4).toBeLessThan(1980); // published ≈ 1943 cm⁴
  });
  it('every I/H catalogue entry: geometric mass within 2% of catalogue', () => {
    for (const p of PROFILES.filter(x => x.family === 'I')) {
      const m = kgPerMetre(buildSection('I', p.params).props.A, 7850); expect(Math.abs(m / p.catMass! - 1), p.name).toBeLessThan(0.02);
    }
  });
  it('angle: principal moments differ from Ix/Iy, alpha ≈ 45° for equal legs', () => {
    const s = buildSection('L', { a: 50, b: 50, t: 5, r1: 7, r2: 3.5 }).props;
    expect(Math.abs(Math.abs(s.alpha) - Math.PI / 4)).toBeLessThan(1e-6); expect(s.I1).toBeGreaterThan(s.Ix); expect(s.I2).toBeLessThan(s.Iy);
  });
  it('hollow loop orientation subtracts area', () => {
    const p = sectionProps([circleLoop(0, 0, 50, 720), orient(circleLoop(0, 0, 40, 720), false)]);
    expect(p.A / (Math.PI * (2500 - 1600))).toBeCloseTo(1, 4);
  });
});

describe('pricing (spec §53 test 6)', () => {
  it('markup 20% → 1,200,000', () => expect(markupPrice(1_000_000, 0.2)).toBeCloseTo(1_200_000, 6));
  it('margin 20% → 1,250,000', () => expect(marginPrice(1_000_000, 0.2)).toBeCloseTo(1_250_000, 6));
  it('margin ≥ 100% rejected', () => { expect(() => marginPrice(1, 1)).toThrow(CalcError); expect(() => marginPrice(1, 1.5)).toThrow(CalcError); });
  it('rial → toman /10', () => expect(rialToToman(1_000_000)).toBe(100_000));
  it('price build separates profit and tax', () => {
    const r = priceBuild({ netMassKg: 8, buyMassKg: 10, qty: 2, pricePerKg: 100, processCosts: { turning: 200 }, mode: 'markup', profitPct: 20, taxPct: 10 });
    expect(r.unitCost).toBe(1200); expect(r.unitPrice).toBe(1440); expect(r.tax).toBeCloseTo(144); expect(r.totalWithTax).toBeCloseTo(3168);
    expect(r.scrapPct).toBeCloseTo(20);
  });
  it('rejects net > buy mass and fractional qty', () => {
    expect(() => priceBuild({ netMassKg: 11, buyMassKg: 10, qty: 1, pricePerKg: 1, processCosts: {}, mode: 'markup', profitPct: 0 })).toThrow();
    expect(() => priceBuild({ netMassKg: 1, buyMassKg: 10, qty: 1.5, pricePerKg: 1, processCosts: {}, mode: 'markup', profitPct: 0 })).toThrow();
  });
});

describe('invalid inputs (spec §53)', () => {
  const bad = [() => area.round(-10), () => area.tube(100, 0), () => area.tubeOdId(100, 120), () => area.tube(100, 60), () => massFromVolume(1000, 0),
    () => volume.plate(-1, 10, 10), () => area.round(NaN), () => area.round(Infinity), () => steppedShaft([]), () => buildSection('CHS', { D: 100, t: 50 }),
    () => buildSection('I', { h: 20, b: 100, tw: 5, tf: 10, r: 5 })];
  bad.forEach((f, i) => it(`case ${i + 1} throws`, () => expect(f).toThrow()));
});

describe('cutting optimisation', () => {
  it('packs and proves optimum when lower bound reached', () => {
    const r = optimiseCuts(6000, [{ length: 2000, qty: 6 }], 0);
    expect(r.newBars).toBe(2); expect(r.proven).toBe(true); expect(r.totalWaste).toBe(0);
  });
  it('kerf is accounted for', () => { const r = optimiseCuts(6000, [{ length: 2000, qty: 3 }], 5); expect(r.newBars).toBe(2); });
  it('rejects piece longer than bar', () => expect(() => optimiseCuts(1000, [{ length: 1200, qty: 1 }])).toThrow());
});

describe('units', () => {
  it('MPa ↔ psi', () => expect(convert('stress', 1, 'ksi', 'MPa')).toBeCloseTo(6.894757, 5));
  it('temperature', () => { expect(convert('temperature', 100, '°C', '°F')).toBeCloseTo(212, 9); expect(convert('temperature', 0, '°C', 'K')).toBeCloseTo(273.15, 9); });
  it('density', () => expect(convert('density', 7.85, 'g/cm³', 'kg/m³')).toBeCloseTo(7850, 6));
});

describe('search', () => {
  const idx = buildIndex(MATERIALS, m => [{ text: m.name }, ...m.designations.map(d => ({ text: d.value, alias: true })), ...(m.aliases ?? []).map(a => ({ text: a, alias: true }))]);
  const top = (q: string) => search(idx, q)[0]?.item.id;
  it('normalises Persian digits and separators', () => { expect(normalize('مو ۴۰')).toBe('مو40'); expect(normalize('42 Cr Mo 4')).toBe('42crmo4'); expect(normalize('1.7225')).toBe('17225'); });
  for (const q of ['MO40', 'MO 40', 'mo-40', 'مو ۴۰', 'مو40', '42 Cr Mo 4', '42CrMo4', '1.7225', '17225']) it(`"${q}" → 42CrMo4`, () => expect(top(q)).toBe('42crmo4'));
  it('CK45 → C45E', () => expect(top('CK45')).toBe('c45e'));
  it('ST37 → S235JR', () => expect(top('ST37')).toBe('s235jr'));
  it('limited typo 42CrMo5 still finds 42CrMo4', () => expect(search(idx, '42CrMo5').map(h => h.item.id)).toContain('42crmo4'));
});

describe('reverse chemistry', () => {
  it('a 42CrMo4 analysis ranks 42CrMo4-family first', () => {
    const r = identify([{ el: 'C', value: 0.41 }, { el: 'Si', value: 0.25 }, { el: 'Mn', value: 0.75 }, { el: 'P', value: 0.012 }, { el: 'S', value: 0.02 }, { el: 'Cr', value: 1.05 }, { el: 'Mo', value: 0.2 }], MATERIALS, 'OES');
    expect(['42crmo4', 'scm440', 'aisi4140']).toContain(r[0].material.id); expect(r[0].outCount).toBe(0);
  });
  it('XRF flags carbon as unreliable', () => {
    const r = identify([{ el: 'C', value: 0.41 }, { el: 'Cr', value: 1.05 }, { el: 'Mo', value: 0.2 }, { el: 'Mn', value: 0.75 }], MATERIALS, 'XRF');
    expect(r[0].checks.find(c => c.el === 'C')?.status).toBe('unreliable');
  });
  it('stainless analysis does not match carbon steel', () => {
    const r = identify([{ el: 'C', value: 0.04 }, { el: 'Cr', value: 18.2 }, { el: 'Ni', value: 8.5 }, { el: 'Mn', value: 1.2 }], MATERIALS, 'OES');
    expect(r[0].material.family).toBe('austenitic'); // 304-type wrought or cast (1.4308 / CF8)
    expect(r[0].material.chem?.limits.Mo?.min ?? 0).toBe(0);
    expect(r.slice(0, 6).map(x => x.material.id)).toEqual(expect.arrayContaining(['1.4301']));
  });
  it('CEV of S355J2 upper bound', () => expect(cevMax(MATERIALS.find(m => m.id === 's355j2')!)).toBeCloseTo(0.20 + 1.6 / 6 + 0.55 / 15, 6));
});

import { compositeProps } from '../src/engine/composite';
describe('composite sections (no double counting)', () => {
  const rect = (x: number, y: number, w: number, h: number) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as [number, number][];
  it('two overlapping rectangles: overlap counted once', () => {
    const r = compositeProps([rect(0, 0, 100, 10), rect(45, 0, 10, 100)], []);
    expect(r.A).toBeCloseTo(100 * 10 + 10 * 100 - 10 * 10, 6); // T-shape 1900
  });
  it('identical duplicates do not double area', () => {
    expect(compositeProps([rect(0, 0, 50, 20), rect(0, 0, 50, 20)], []).A).toBeCloseTo(1000, 6);
  });
  it('built-up I from three plates equals analytic', () => {
    const r = compositeProps([rect(-50, 90, 100, 10), rect(-50, -100, 100, 10), rect(-3, -90, 6, 180)], []);
    const I = 100 * 200 ** 3 / 12 - 94 * 180 ** 3 / 12;
    expect(r.Ix).toBeCloseTo(I, 3); expect(r.Cy).toBeCloseTo(0, 9);
  });
  it('overlapping holes subtract once', () => {
    const r = compositeProps([rect(0, 0, 100, 100)], [rect(10, 10, 30, 30), rect(20, 20, 30, 30)]);
    expect(r.A).toBeCloseTo(10000 - (900 + 900 - 400), 6);
  });
  it('hole partly outside material removes only the overlap', () => {
    expect(compositeProps([rect(0, 0, 100, 100)], [rect(90, 90, 20, 20)]).A).toBeCloseTo(10000 - 100, 6);
  });
  it('plastic modulus of rectangle bh²/4', () => {
    expect(compositeProps([rect(0, 0, 40, 100), rect(0, 0, 40, 50)], []).Wplx).toBeCloseTo(40 * 100 ** 2 / 4, 2);
  });
  it('rejects empty / fully removed', () => {
    expect(() => compositeProps([], [])).toThrow();
    expect(() => compositeProps([rect(0, 0, 10, 10)], [rect(-1, -1, 12, 12)])).toThrow();
  });
});

import { similarity } from '../src/engine/chemistry';

describe('grade finder similarity', () => {
  const get = (id: string) => MATERIALS.find(m => m.id === id)!;
  const W = { chem: 35, mech: 25, hard: 10, density: 5 };
  it('42CrMo4 is closer to AISI 4140 than to SAE 1045 (Cr/Mo missing in 1045)', () => {
    const a = get('42crmo4'), x4140 = MATERIALS.find(m => m.name === 'AISI 4140')!, x1045 = MATERIALS.find(m => m.name === 'SAE 1045')!;
    expect(similarity(a, x4140, W).rank).toBeGreaterThan(similarity(a, x1045, W).rank + 10);
    expect(similarity(a, x1045, W).chem.v!).toBeLessThan(0.8);
  });
  it('grade without chemistry is not ranked above a documented close equivalent', () => {
    const a = get('42crmo4'); const hardox = MATERIALS.find(m => m.name === 'Hardox 400')!, x4140 = MATERIALS.find(m => m.name === 'AISI 4140')!;
    expect(similarity(a, hardox, W).rank).toBeLessThan(similarity(a, x4140, W).rank);
  });
});

describe('pipe & pressure grades (2026-12-17)', () => {
  it('search finds A106 / A53 / API 5L / P235GH / TP316L', async () => {
    const { searchAll } = await import('../src/data/index');
    const top = (q: string) => searchAll(q).filter((h: any) => h.item.kind === 'material').slice(0, 3).map((h: any) => h.item.m.id);
    expect(top('A106')).toContain('a106b');
    expect(top('a106 b')[0]).toBe('a106b');
    expect(top('A53')).toContain('a53b');
    expect(top('API 5L X52')).toContain('api5l-x52');
    expect(top('St35.8')).toContain('p235gh');
    expect(top('TP316L')).toContain('316l');
  });
  it('every material source and equivalence id resolves', async () => {
    const { SOURCES } = await import('../src/data/sources');
    const { EQUIVALENCES } = await import('../src/data/equivalents');
    const ids = new Set(MATERIALS.map(m => m.id));
    expect(ids.size).toBe(MATERIALS.length);
    for (const m of MATERIALS) { if (m.chem) expect(SOURCES[m.chem.source], m.id).toBeTruthy(); for (const x of m.mech ?? []) expect(SOURCES[x.source], m.id).toBeTruthy(); }
    for (const e of EQUIVALENCES) { expect(ids.has(e.a), e.a).toBe(true); expect(ids.has(e.b), e.b).toBe(true); }
  });
});

describe('material bank 2026-12-17-b', () => {
  it('finds 1.4313 and stainless by generic word', async () => {
    const { searchAll } = await import('../src/data/index');
    const ids = (q: string, n = 5) => searchAll(q, 200).filter((h: any) => h.item.kind === 'material').slice(0, n).map((h: any) => h.item.m.id);
    expect(ids('1.4313')[0]).toBe('1.4313');
    expect(ids('14313')[0]).toBe('1.4313');
    expect(ids('F6NM')).toContain('1.4313');
    expect(ids('321')).toContain('1.4541');
    expect(ids('استیل ۳۱۶')).toContain('316');
    const st = searchAll('استیل', 200).filter((h: any) => h.item.kind === 'material').map((h: any) => h.item.m.family);
    expect(st.length).toBeGreaterThan(40);
    expect(st.every((f: string) => ['austenitic', 'ferritic', 'martensitic', 'duplex', 'ph', 'heat-res'].includes(f))).toBe(true);
  });
  it('has no duplicate ids and every family exists in the tree', async () => {
    const { familyPath } = await import('../src/data/families');
    expect(new Set(MATERIALS.map(m => m.id)).size).toBe(MATERIALS.length);
    for (const m of MATERIALS) expect(familyPath(m.family).length, m.id).toBeGreaterThan(0);
  });
});

describe('full material bank audit', () => {
  it('every grade is findable by its name and by each designation', async () => {
    const { searchAll } = await import('../src/data/index');
    const miss: string[] = [];
    for (const m of MATERIALS) {
      const top = (q: string) => searchAll(q, 400).filter((h: any) => h.item.kind === 'material').slice(0, 10).map((h: any) => h.item.m.id);
      if (!top(m.name).includes(m.id)) miss.push(`${m.id} by name "${m.name}"`);
      for (const d of m.designations) if (!top(d.value).includes(m.id)) miss.push(`${m.id} by ${d.sys} "${d.value}"`);
    }
    expect(miss).toEqual([]);
  });
  it('every grade has consistent data and every source / equivalence reference resolves', async () => {
    const { SOURCES } = await import('../src/data/sources');
    const { EQUIVALENCES } = await import('../src/data/equivalents');
    const ids = new Set(MATERIALS.map(m => m.id)); const bad: string[] = [];
    for (const m of MATERIALS) {
      if (!m.name || !m.designations.length) bad.push(m.id + ' no name/designation');
      if (m.density && !(m.density.value > 1000 && m.density.value < 25000)) bad.push(m.id + ' density ' + m.density.value);
      if (m.chem) {
        if (!SOURCES[m.chem.source]) bad.push(m.id + ' chem source ' + m.chem.source);
        for (const [el, l] of Object.entries(m.chem.limits)) {
          if (l.min !== undefined && l.max !== undefined && l.min > l.max) bad.push(`${m.id} ${el} min>max`);
          if ((l.max ?? 0) > 100 || (l.min ?? 0) < 0) bad.push(`${m.id} ${el} out of 0-100`);
        }
      }
      for (const k of m.mech ?? []) {
        if (!SOURCES[k.source]) bad.push(m.id + ' mech source ' + k.source);
        if (k.Rm && k.Rm[1] !== undefined && k.Rm[0] > k.Rm[1]) bad.push(m.id + ' Rm min>max');
        if (k.Re && k.Rm && k.Re > (k.Rm[1] ?? k.Rm[0]) ) bad.push(m.id + ' Re>Rm ' + k.condition);
      }
    }
    for (const e of EQUIVALENCES) { if (!ids.has(e.a)) bad.push('eq a ' + e.a); if (!ids.has(e.b)) bad.push('eq b ' + e.b); }
    expect(bad).toEqual([]);
  });
});
