// Input validation shared by all engineering calculations.
export class CalcError extends Error {
  constructor(public code: string, public fa: string, public en: string) { super(en); }
}
export function num(v: unknown, name: string, opts: { min?: number; gt?: number; int?: boolean } = {}): number {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  if (typeof n !== 'number' || Number.isNaN(n)) throw new CalcError('nan', `مقدار «${name}» عدد معتبر نیست`, `${name} is not a valid number`);
  if (!Number.isFinite(n)) throw new CalcError('inf', `مقدار «${name}» نامحدود است`, `${name} must be finite`);
  if (opts.gt !== undefined && !(n > opts.gt)) throw new CalcError('range', `«${name}» باید بزرگ‌تر از ${opts.gt} باشد`, `${name} must be > ${opts.gt}`);
  if (opts.min !== undefined && n < opts.min) throw new CalcError('range', `«${name}» نباید کمتر از ${opts.min} باشد`, `${name} must be ≥ ${opts.min}`);
  if (opts.int && !Number.isInteger(n)) throw new CalcError('int', `«${name}» باید عدد صحیح باشد`, `${name} must be an integer`);
  return n;
}
export const pos = (v: unknown, name: string) => num(v, name, { gt: 0 });
