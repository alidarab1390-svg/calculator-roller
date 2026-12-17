import { ReactNode, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV } from '../nav';
import { Check, Copy, Info } from 'lucide-react';
import { STATUS_META, type Status } from '../data/types';
import { useL } from '../store/settings';
import { copy } from './format';

export const Card = ({ children, className = '', title, actions, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode; pad?: boolean }) => (
  <section className={`card ${className}`}>
    {(title || actions) && <header className="flex items-center justify-between gap-2 px-4 pt-3 pb-2"><h3 className="h2">{title}</h3><div className="flex gap-1">{actions}</div></header>}
    <div className={pad ? 'px-4 pb-4 pt-1' : ''}>{children}</div>
  </section>
);
const TONES = { ok: 'text-ok border-ok/30 bg-ok/10', acc: 'text-acc border-acc/30 bg-acc/10', warn: 'text-warn border-warn/30 bg-warn/10', bad: 'text-bad border-bad/30 bg-bad/10', steel: 'text-steel border-steel/30 bg-steel/10' };
export const Chip = ({ tone = 'steel', children, title }: { tone?: keyof typeof TONES; children: ReactNode; title?: string }) => <span title={title} className={`chip ${TONES[tone]}`}>{children}</span>;
export function StatusChip({ s, short }: { s: Status; short?: boolean }) {
  const L = useL(); const m = STATUS_META[s];
  const label = L(m.fa, m.en);
  return <Chip tone={m.tone} title={label}>{short ? label.split(' — ')[0] : label}</Chip>;
}
export const Code = ({ children, className = '' }: { children: ReactNode; className?: string }) => <bdi className={`code ${className}`}>{children}</bdi>;
export function CopyBtn({ text, small }: { text: string; small?: boolean }) {
  const [ok, setOk] = useState(false);
  return <button aria-label="copy" className={`btn-ghost ${small ? '!h-7 !px-1.5 !min-w-0' : ''}`} onClick={() => { copy(text); setOk(true); setTimeout(() => setOk(false), 1200); }}>{ok ? <Check size={14} className="text-ok" /> : <Copy size={14} />}</button>;
}
export function Field({ label, unit, value, onChange, step = 'any', min, hint, error, type = 'number', className = '' }: {
  label: ReactNode; unit?: string; value: string | number; onChange: (v: string) => void; step?: string; min?: number; hint?: string; error?: string; type?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label flex items-center gap-1">{label}{hint && <span title={hint}><Info size={12} /></span>}</span>
      <div className="relative">
        <input className={`input num ${unit ? 'pe-14' : ''} ${error ? '!border-bad' : ''}`} dir="ltr" inputMode={type === 'number' ? 'decimal' : undefined} type={type} step={step} min={min} value={value} onChange={e => onChange(e.target.value)} />
        {unit && <span className="absolute inset-y-0 end-3 flex items-center text-xs text-tx2 pointer-events-none code">{unit}</span>}
      </div>
      {error && <span className="text-[11px] text-bad mt-1 block">{error}</span>}
    </label>
  );
}
export function Select<T extends string>({ label, value, onChange, options, className = '' }: { label?: ReactNode; value: T; onChange: (v: T) => void; options: { v: T; l: ReactNode }[]; className?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <select className="input" value={value} onChange={e => onChange(e.target.value as T)}>{options.map(o => <option key={o.v} value={o.v}>{typeof o.l === 'string' ? o.l : o.v}</option>)}</select>
    </label>
  );
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { v: T; l: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto scroll-thin border-b border-line no-print" role="tablist">
      {tabs.map(t => <button key={t.v} role="tab" aria-selected={value === t.v} onClick={() => onChange(t.v)}
        className={`px-3 h-10 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${value === t.v ? 'border-acc text-tx font-medium' : 'border-transparent text-tx2 hover:text-tx'}`}>{t.l}</button>)}
    </div>
  );
}
export const Empty = ({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 gap-2">
    <div className="text-tx2 opacity-70">{icon}</div><div className="font-medium">{title}</div>{text && <p className="muted max-w-md">{text}</p>}{action}
  </div>
);
export const Note = ({ tone = 'warn', children }: { tone?: 'warn' | 'acc' | 'bad'; children: ReactNode }) => (
  <div className={`rounded-lg border px-3 py-2 text-xs leading-6 ${tone === 'warn' ? 'border-warn/30 bg-warn/5 text-tx' : tone === 'bad' ? 'border-bad/30 bg-bad/5' : 'border-acc/30 bg-acc/5'}`}>{children}</div>
);
export const KV = ({ k, v, unit, mono = true }: { k: ReactNode; v: ReactNode; unit?: string; mono?: boolean }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-line/50 last:border-0 text-sm">
    <span className="text-tx2">{k}</span><span className={mono ? 'num ltr' : ''}>{v}{unit && <span className="text-tx2 text-xs ms-1 code">{unit}</span>}</span>
  </div>
);
const GROUP_LABEL: Record<string, [string, string]> = { material: ['متریال', 'MATERIALS'], section: ['مقاطع', 'SECTIONS'], calc: ['محاسبات', 'CALCULATIONS'], doc: ['اسناد و استاندارد', 'DOCUMENTS'], data: ['داده‌های من', 'MY DATA'], main: ['', ''] };
/** Page header. Each part of the app gets its own look so pages do not all read the same:
 *  materials = RAL 4007 plate with hatch, sections = blueprint grid, calculations = ledger with big index,
 *  documents = paper sheet with folded corner, my data = minimal underline. */
export function PageHead({ title, sub, actions, icon }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  const L = useL(); const loc = useLocation();
  const n = NAV.find(x => x.to !== '/' && (loc.pathname === x.to || loc.pathname.startsWith(x.to + '/'))) ?? NAV.find(x => loc.pathname.startsWith(x.to) && x.to !== '/');
  const group = n?.group ?? 'data'; const idx = n ? String(NAV.indexOf(n) + 1).padStart(2, '0') : '';
  const eyebrow = <div className="code text-[10px] tracking-[0.25em] opacity-80">{idx && <span className="me-2">{idx}</span>}{GROUP_LABEL[group]?.[1]}</div>;
  const act = actions && <div className="flex flex-wrap gap-2 no-print">{actions}</div>;
  if (group === 'material') return (
    <div className="relative overflow-hidden rounded-2xl ral-bg pat-hatch text-white mb-5 px-4 sm:px-6 py-5">
      <div className="absolute -end-6 -bottom-10 text-[120px] leading-none font-black opacity-[.07] code select-none pointer-events-none">{idx}</div>
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">{icon && <div className="w-12 h-12 rounded-xl bg-white/12 ring-1 ring-white/25 grid place-items-center shrink-0">{icon}</div>}
          <div className="min-w-0">{eyebrow}<h1 className="text-xl md:text-2xl font-bold tracking-tight">{title}</h1>{sub && <p className="text-white/75 text-sm mt-0.5">{sub}</p>}</div></div>
        {act && <div className="[&_.btn-outline]:border-white/30 [&_.btn-outline]:text-white [&_.btn-outline:hover]:bg-white/10 [&_.btn-primary]:!bg-white [&_.btn-primary]:!text-[rgb(var(--ral))]">{act}</div>}
      </div>
    </div>);
  if (group === 'section') return (
    <div className="relative overflow-hidden rounded-2xl border border-acc2/30 bg-card pat-blueprint mb-5 px-4 sm:px-6 py-5">
      <svg className="absolute end-4 top-3 opacity-40 hidden sm:block" width="160" height="40" viewBox="0 0 160 40" fill="none" stroke="rgb(var(--acc2))" strokeWidth="1"><path d="M4 30h152M4 24v12M156 24v12" /><path d="M4 30l8-3v6zM156 30l-8-3v6z" fill="rgb(var(--acc2))" /><text x="80" y="22" textAnchor="middle" fontSize="10" fill="rgb(var(--acc2))" stroke="none" className="code">b = 160</text></svg>
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">{icon && <div className="w-12 h-12 rounded-md border-2 border-dashed border-acc2/60 text-acc2 grid place-items-center shrink-0">{icon}</div>}
          <div className="min-w-0"><div className="text-acc2">{eyebrow}</div><h1 className="h1">{title}</h1>{sub && <p className="muted mt-0.5">{sub}</p>}</div></div>{act}
      </div>
    </div>);
  if (group === 'calc') return (
    <div className="relative mb-5 flex flex-wrap items-stretch gap-0 rounded-2xl overflow-hidden border border-line bg-card">
      <div className="ral-bg text-white grid place-items-center px-4 sm:px-5 min-w-[76px]"><div className="text-center"><div className="code text-3xl font-black leading-none">{idx}</div><div className="mt-1 opacity-80 [&>svg]:mx-auto">{icon}</div></div></div>
      <div className="flex-1 min-w-0 pat-ledger px-4 py-4 flex flex-wrap items-end justify-between gap-3 border-s-4 border-acc2">
        <div className="min-w-0"><div className="text-acc2">{eyebrow}</div><h1 className="h1">{title}</h1>{sub && <p className="muted mt-0.5">{sub}</p>}</div>{act}
      </div>
    </div>);
  if (group === 'doc') return (
    <div className="relative mb-5 rounded-lg bg-card border border-line shadow-[0_1px_0_rgb(var(--line)),0_8px_24px_-12px_rgb(var(--ral)/.35)] px-4 sm:px-6 py-5" style={{ clipPath: 'polygon(28px 0, 100% 0, 100% 100%, 0 100%, 0 28px)' }}>
      <div className="absolute left-0 top-0 w-7 h-7 bg-acc/15 border-b border-r border-acc/30 rounded-br-md" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">{icon && <div className="w-12 h-12 rounded-full border-2 border-acc text-acc grid place-items-center shrink-0 rotate-[-8deg]">{icon}</div>}
          <div className="min-w-0"><div className="text-acc">{eyebrow}</div><h1 className="h1 font-serif">{title}</h1>{sub && <p className="muted mt-0.5">{sub}</p>}</div></div>{act}
      </div>
    </div>);
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5 pb-3 border-b-2 border-acc/70">
      <div className="flex items-center gap-3 min-w-0">{icon && <div className="w-10 h-10 rounded-lg bg-acc/10 text-acc grid place-items-center">{icon}</div>}<div className="min-w-0"><div className="text-tx2">{eyebrow}</div><h1 className="h1">{title}</h1>{sub && <p className="muted mt-0.5">{sub}</p>}</div></div>
      {act}
    </div>);
}
