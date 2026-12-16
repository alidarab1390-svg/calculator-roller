// 1D cutting-stock: FFD + BFD heuristics, best of both, with a lower bound to report proven optimality.
import { CalcError, num } from './validate';
export interface CutReq { length: number; qty: number; label?: string }
export interface Bar { stock: number; cuts: { length: number; label?: string }[]; used: number; waste: number; fromOffcut?: boolean }
export interface CutResult { bars: Bar[]; newBars: number; lowerBound: number; proven: boolean; utilisation: number; totalWaste: number; method: string }

export function optimiseCuts(stockLen: number, reqs: CutReq[], kerf = 0, trim = 0, offcuts: number[] = []): CutResult {
  num(stockLen, 'طول شاخه', { gt: 0 }); num(kerf, 'عرض برش', { min: 0 }); num(trim, 'پرت ابتدا/انتها', { min: 0 });
  const usable = stockLen - 2 * trim;
  const pieces: { length: number; label?: string }[] = [];
  for (const r of reqs) {
    num(r.length, 'طول قطعه', { gt: 0 }); num(r.qty, 'تعداد', { gt: 0, int: true });
    if (r.length > usable && !offcuts.some(o => o >= r.length)) throw new CalcError('long', `قطعه ${r.length} از طول مفید شاخه (${usable}) بلندتر است`, `Piece ${r.length} longer than usable bar ${usable}`);
    for (let i = 0; i < r.qty; i++) pieces.push({ length: r.length, label: r.label });
  }
  if (pieces.length > 5000) throw new CalcError('big', 'تعداد قطعات بیش از ۵۰۰۰ است', 'More than 5000 pieces');
  pieces.sort((a, b) => b.length - a.length);
  const run = (best: boolean) => {
    const bars: Bar[] = offcuts.map(o => ({ stock: o, cuts: [], used: 0, waste: 0, fromOffcut: true }));
    const cap = (b: Bar) => (b.fromOffcut ? b.stock : usable);
    const need = (b: Bar, L: number) => b.used + (b.cuts.length ? kerf : 0) + L;
    for (const p of pieces) {
      let target: Bar | undefined;
      for (const b of bars) {
        if (need(b, p.length) <= cap(b) + 1e-9 && (!target || (best && cap(b) - need(b, p.length) < cap(target) - need(target, p.length)))) { target = b; if (!best) break; }
      }
      if (!target) { target = { stock: stockLen, cuts: [], used: 0, waste: 0 }; bars.push(target); }
      target.used = need(target, p.length); target.cuts.push(p);
    }
    const used = bars.filter(b => b.cuts.length);
    for (const b of used) b.waste = b.stock - b.used;
    return used;
  };
  const a = run(false), b = run(true);
  const score = (x: Bar[]) => x.filter(z => !z.fromOffcut).length * 1e9 + x.reduce((s, z) => s + z.waste, 0);
  const bars = score(b) < score(a) ? b : a;
  const newBars = bars.filter(z => !z.fromOffcut).length;
  const offcutCap = offcuts.reduce((s, o) => s + o, 0);
  const totalPieces = pieces.reduce((s, p) => s + p.length + kerf, 0) - kerf;
  const lowerBound = Math.max(0, Math.ceil((totalPieces - offcutCap) / (usable + kerf) - 1e-9));
  const totalStock = bars.reduce((s, z) => s + z.stock, 0);
  const totalWaste = bars.reduce((s, z) => s + z.waste, 0);
  return { bars, newBars, lowerBound, proven: newBars <= lowerBound, utilisation: totalStock ? (totalStock - totalWaste) / totalStock : 0, totalWaste, method: score(b) < score(a) ? 'Best-Fit Decreasing' : 'First-Fit Decreasing' };
}
