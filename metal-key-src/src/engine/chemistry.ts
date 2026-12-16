// Chemistry comparison: reverse identification from an analysis, grade-vs-grade differences, carbon equivalent.
import type { Limit, Material } from '../data/types';

export type Method = 'OES' | 'XRF' | 'ICP' | 'other';
/** Elements a typical handheld XRF cannot measure reliably (light elements). */
export const XRF_UNRELIABLE = ['C', 'B', 'N', 'O', 'H', 'Li', 'Be'];
export interface Measured { el: string; value: number; unc?: number }
export type ElStatus = 'in' | 'out' | 'unmeasured' | 'unspecified' | 'unreliable';
export interface ElCheck { el: string; status: ElStatus; measured?: number; limit?: Limit; delta?: number }
export interface Candidate { material: Material; score: number; coverage: number; checks: ElCheck[]; outCount: number; confidence: 'high' | 'medium' | 'low'; tests: string[] }

const lo = (l: Limit) => l.type === 'max' ? 0 : (l.min ?? 0);
const hi = (l: Limit) => l.type === 'min' ? Infinity : (l.max ?? Infinity);

/** Distance outside a limit (0 if inside), considering measurement uncertainty. */
export function outside(v: number, l: Limit, unc = 0): number {
  if (l.type === 'balance') return 0;
  const a = lo(l), b = hi(l);
  if (v + unc < a) return a - (v + unc);
  if (v - unc > b) return (v - unc) - b;
  return 0;
}

export function identify(meas: Measured[], materials: Material[], method: Method): Candidate[] {
  const m = new Map(meas.filter(x => Number.isFinite(x.value)).map(x => [x.el, x]));
  const out: Candidate[] = [];
  for (const mat of materials) {
    const lim = mat.chem?.limits; if (!lim || !Object.keys(lim).length) continue;
    const checks: ElCheck[] = []; let specified = 0, covered = 0, penalty = 0, outCount = 0;
    for (const [el, l] of Object.entries(lim)) {
      if (l.type === 'balance') continue;
      specified++;
      const x = m.get(el);
      if (!x) { checks.push({ el, status: 'unmeasured', limit: l }); continue; }
      if (method === 'XRF' && XRF_UNRELIABLE.includes(el)) { checks.push({ el, status: 'unreliable', measured: x.value, limit: l }); continue; }
      covered++;
      const d = outside(x.value, l, x.unc ?? 0);
      const width = Math.max(hi(l) === Infinity ? lo(l) : hi(l) - lo(l), 0.02, (hi(l) === Infinity ? lo(l) : hi(l)) * 0.1);
      if (d > 0) { outCount++; penalty += Math.min(3, d / width); }
      checks.push({ el, status: d > 0 ? 'out' : 'in', measured: x.value, limit: l, delta: d });
    }
    // measured alloying elements the grade does not specify (e.g. Ni 9% against a carbon steel)
    for (const [el, x] of m) if (!(el in lim) && el !== 'Fe' && x.value >= 0.5) { checks.push({ el, status: 'unspecified', measured: x.value }); penalty += Math.min(3, x.value / 1); outCount++; }
    if (!specified || !covered) continue;
    const coverage = covered / specified;
    const score = Math.max(0, 100 * coverage * (1 - penalty / (covered + 1)));
    const tests: string[] = [];
    if (checks.some(c => c.status === 'unreliable' && c.el === 'C')) tests.push('اندازه‌گیری کربن با OES یا روش احتراقی (C/S analyzer)');
    if (checks.some(c => c.status === 'unmeasured')) tests.push('اندازه‌گیری عناصر اندازه‌گیری‌نشده: ' + checks.filter(c => c.status === 'unmeasured').map(c => c.el).join(', '));
    const confidence = coverage >= 0.85 && outCount === 0 ? 'high' : coverage >= 0.6 && outCount <= 1 ? 'medium' : 'low';
    out.push({ material: mat, score, coverage, checks, outCount, confidence, tests });
  }
  return out.sort((a, b) => b.score - a.score || b.coverage - a.coverage);
}

export interface ElDiff { el: string; a?: Limit; b?: Limit; overlap: boolean; midDelta?: number }
const mid = (l: Limit) => (l.type === 'max' ? (l.max ?? 0) / 2 : l.type === 'min' ? (l.min ?? 0) : ((l.min ?? 0) + (l.max ?? 0)) / 2);
export function chemDiff(a: Material, b: Material): ElDiff[] {
  const A = a.chem?.limits ?? {}, B = b.chem?.limits ?? {};
  const els = [...new Set([...Object.keys(A), ...Object.keys(B)])];
  return els.map(el => {
    const la = A[el], lb = B[el];
    if (!la || !lb || la.type === 'balance' || lb.type === 'balance') return { el, a: la, b: lb, overlap: !!(la && lb) };
    const overlap = lo(la) <= hi(lb) && lo(lb) <= hi(la);
    return { el, a: la, b: lb, overlap, midDelta: mid(lb) - mid(la) };
  });
}

/** IIW carbon equivalent CEV = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15, evaluated at the limits' maxima (upper bound). */
export function cevMax(mat: Material): number | null {
  const L = mat.chem?.limits; if (!L?.C) return null;
  const v = (el: string) => { const l = L[el]; return !l ? 0 : l.type === 'min' ? (l.min ?? 0) : (l.max ?? l.min ?? 0); };
  return v('C') + v('Mn') / 6 + (v('Cr') + v('Mo') + v('V')) / 5 + (v('Ni') + v('Cu')) / 15;
}
/** Approximate remaining base element (e.g. Fe) from the maxima/minima — clearly labelled as approximate. */
export function balanceRange(mat: Material): [number, number] | null {
  const L = mat.chem?.limits; if (!L) return null;
  let minSum = 0, maxSum = 0;
  for (const l of Object.values(L)) { if (l.type === 'balance') continue; minSum += l.type === 'max' ? 0 : (l.min ?? 0); maxSum += l.type === 'min' ? (l.min ?? 0) : (l.max ?? 0); }
  return [Math.max(0, 100 - maxSum), 100 - minSum];
}

/** Engineering similarity between two grades with adjustable weights. Not a probability of successful substitution. */
export interface SimWeights { chem: number; mech: number; hard: number; density: number }
/** Assumed residual ceilings used ONLY for similarity scoring when one grade does not specify an element (inference, not standard data). */
export const RESIDUAL: Record<string, number> = { Cr: 0.4, Ni: 0.4, Mo: 0.1, Cu: 0.4, V: 0.05, Ti: 0.05, Nb: 0.05, W: 0.1, Co: 0.1, B: 0.0008 };
const SKIP_IF_MISSING = new Set(['P', 'S', 'N', 'Al', 'Pb', 'Ca', 'Sn', 'As', 'Sb', 'O', 'H', 'Zr', 'Bi', 'Se', 'Te']);
/** Per-element chemistry closeness in [0,1]: 0 when ranges do not overlap, 0.5 + 0.5·Jaccard when they do. */
export function chemSimilarity(a: Material, b: Material): { v: number | null; n: number; details: { el: string; v: number; assumed: boolean }[] } {
  if (!a.chem || !b.chem || a.chem.status === 'missing' || b.chem.status === 'missing') return { v: null, n: 0, details: [] };
  const A = a.chem.limits, B = b.chem.limits; const details: { el: string; v: number; assumed: boolean }[] = [];
  for (const el of new Set([...Object.keys(A), ...Object.keys(B)])) {
    let la = A[el], lb = B[el]; let assumed = false;
    if (la?.type === 'balance' || lb?.type === 'balance') continue;
    if (!la || !lb) {
      if (SKIP_IF_MISSING.has(el) || RESIDUAL[el] === undefined) continue;
      const r: Limit = { type: 'max', max: RESIDUAL[el] }; if (!la) la = r; else lb = r; assumed = true;
    }
    const a0 = lo(la), a1 = hi(la), b0 = lo(lb), b1 = hi(lb);
    const inter = Math.min(a1, b1) - Math.max(a0, b0);
    let v = 0;
    if (inter >= 0) { const uni = Math.max(a1, b1) - Math.min(a0, b0); v = isFinite(uni) && uni > 0 ? 0.5 + 0.5 * inter / uni : 1; }
    details.push({ el, v, assumed });
  }
  return { v: details.length ? details.reduce((s, d) => s + d.v, 0) / details.length : null, n: details.length, details };
}
export function similarity(a: Material, b: Material, w: SimWeights) {
  const parts: { key: keyof SimWeights; v: number | null }[] = [];
  const cs = chemSimilarity(a, b);
  parts.push({ key: 'chem', v: cs.v });
  const ma = a.mech?.find(m => m.Re), mb = b.mech?.find(m => m.Re && m.condition === ma?.condition);
  parts.push({ key: 'mech', v: ma?.Re && mb?.Re ? 1 - Math.min(1, Math.abs(ma.Re - mb.Re) / Math.max(ma.Re, mb.Re)) : null });
  const ha = a.mech?.find(m => m.HBW), hb = b.mech?.find(m => m.HBW);
  parts.push({ key: 'hard', v: ha?.HBW && hb?.HBW ? 1 - Math.min(1, Math.abs(ha.HBW[0] - hb.HBW[0]) / Math.max(ha.HBW[0], hb.HBW[0])) : null });
  parts.push({ key: 'density', v: a.density && b.density ? 1 - Math.min(1, Math.abs(a.density.value - b.density.value) / a.density.value * 10) : null });
  const avail = parts.filter(p => p.v !== null);
  const wsum = avail.reduce((s, p) => s + w[p.key], 0), total = parts.reduce((s, p) => s + w[p.key], 0);
  const score = wsum ? avail.reduce((s, p) => s + w[p.key] * (p.v as number), 0) / wsum * 100 : 0;
  const coverage = total ? wsum / total : 0;
  // ranking key: unknown criteria are not rewarded — they count as 0.5 (neutral) instead of being ignored
  const rank = total ? (avail.reduce((s, p) => s + w[p.key] * (p.v as number), 0) + (total - wsum) * 0.5) / total * 100 : 0;
  return { score, coverage, rank, parts, chem: cs };
}
