import { useSettings } from '../store/settings';
const FA = '۰۱۲۳۴۵۶۷۸۹';
export const toFaDigits = (s: string) => s.replace(/\d/g, d => FA[+d]);
export function fmt(v: number | undefined | null, dp = 2, digits: 'fa' | 'en' = 'en', group = true): string {
  if (v === undefined || v === null || Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return '∞';
  const s = v.toLocaleString('en-US', { maximumFractionDigits: dp, minimumFractionDigits: 0, useGrouping: group });
  return digits === 'fa' ? toFaDigits(s).replace(/,/g, '٬').replace(/\./g, '٫') : s;
}
export const useFmt = () => { const d = useSettings(s => s.digits); return (v: number | undefined | null, dp = 2) => fmt(v, dp, d); };
/** Smart precision: show ~4 significant figures for engineering values. */
export const sig = (v: number) => (Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 10 ? 2 : 3);
export function downloadText(name: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' }); const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/** CSV export with formula-injection protection (cells starting with = + - @ are prefixed). */
export function toCSV(rows: (string | number | undefined)[][], brand = true) {
  if (brand) { const s = useSettings.getState(); rows = [[`${s.company} ${s.companyEn}`.trim(), s.website, s.phone, s.email], [s.address, s.products], ['ASAROLL METAL KEY', new Date().toISOString().slice(0, 10)], [], ...rows]; }
  const esc = (c: string | number | undefined) => { let s = c === undefined ? '' : String(c); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + rows.map(r => r.map(esc).join(',')).join('\r\n');
}
export const copy = (s: string) => navigator.clipboard?.writeText(s).catch(() => {});
