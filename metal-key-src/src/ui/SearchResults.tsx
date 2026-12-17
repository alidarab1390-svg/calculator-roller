import { Link } from 'react-router-dom';
import { Shapes, KeyRound, Calculator } from 'lucide-react';
import { parseSectionQuery, searchAll } from '../data';
import { familyPath } from '../data/families';
import { useL } from '../store/settings';
import { Chip, Code } from './kit';
import { logHistory } from '../store/db';

const KIND = { exact: ['دقیق', 'exact', 'ok'], alias: ['نام مترادف', 'alias', 'acc'], prefix: ['شروع مشابه', 'prefix', 'steel'], contains: ['شامل', 'contains', 'steel'], fuzzy: ['تقریبی (غلط تایپی)', 'fuzzy', 'warn'], family: ['خانواده', 'family', 'steel'] } as const;

export function SearchResults({ q, onPick, limit = 20 }: { q: string; onPick?: () => void; limit?: number }) {
  const L = useL();
  if (!q.trim()) return null;
  const all = searchAll(q, 400); const hits = all[0]?.kind === 'family' ? all : all.slice(0, limit); const parsed = parseSectionQuery(q);
  const done = () => { logHistory({ kind: 'search', label: q }); onPick?.(); };
  if (!hits.length && !parsed) return <div className="muted p-4 text-center">{L('نتیجه‌ای پیدا نشد. نام، شماره متریال یا مقطع را بررسی کنید (مثلاً 42CrMo4، 1.7225، IPE 200، SHS 100x100x5).', 'No results. Try 42CrMo4, 1.7225, IPE 200, SHS 100x100x5.')}</div>;
  const multi = hits.filter(h => h.score >= 95).length > 1; const famCount = hits.filter(h => h.kind === 'family').length;
  return (
    <div className="divide-y divide-line/60">
      {famCount > 0 && hits[0].kind === 'family' && <div className="px-3 py-2 text-[11px] text-tx2">{L(`${famCount} گرید در این خانواده — برای نتیجه دقیق‌تر نام یا شماره را هم بنویسید (مثلاً «استیل 316»).`, `${famCount} grades in this family — add a name or number to narrow down.`)}</div>}
      {multi && <div className="px-3 py-2 text-[11px] text-warn">{L('چند نتیجه با تطابق کامل وجود دارد — گرید و استاندارد صحیح را انتخاب کنید.', 'Several exact matches — pick the correct grade and standard.')}</div>}
      {parsed && <Link to={`/weight?f=${parsed.family}&${new URLSearchParams(Object.entries(parsed.params).map(([k, v]) => [k, String(v)])).toString()}`} onClick={done} className="flex items-center gap-3 px-3 py-2.5 hover:bg-elev">
        <Calculator size={16} className="text-acc" /><div className="flex-1"><Code className="text-sm">{parsed.name}</Code><div className="text-[11px] text-tx2">{L('مقطع پارامتریک — محاسبه وزن و خواص', 'Parametric section — weight & properties')}</div></div><Chip tone="acc">{L('مقطع', 'section')}</Chip></Link>}
      {hits.map((h, i) => {
        const k = KIND[h.kind];
        if (h.item.kind === 'material') { const m = h.item.m; const fam = familyPath(m.family).map(f => L(f.fa, f.en)).slice(-2).join(' / ');
          const market = m.designations.find(d => d.sys === 'Iran market');
          return <Link key={i} to={`/m/${m.id}`} onClick={done} className="flex items-center gap-3 px-3 py-2.5 hover:bg-elev">
            <KeyRound size={16} className="text-acc shrink-0" />
            <div className="flex-1 min-w-0"><div className="flex items-center gap-2 flex-wrap"><Code className="text-sm font-medium">{m.name}</Code>
              {m.designations.filter(d => d.sys === 'W.Nr').map(d => <Code key={d.value} className="text-xs text-tx2">{d.value}</Code>)}{market && <Chip tone="warn">{market.value}</Chip>}</div>
              <div className="text-[11px] text-tx2 break-words leading-5">{fam}{h.kind !== 'exact' && h.kind !== 'family' && <> · {L('مطابقت با', 'matched')} <bdi className="code">{h.matched}</bdi></>}</div></div>
            <Chip tone={k[2] as any}>{L(k[0], k[1])}</Chip></Link>; }
        const p = h.item.p;
        return <Link key={i} to={`/section/${p.series}/${encodeURIComponent(p.id)}`} onClick={done} className="flex items-center gap-3 px-3 py-2.5 hover:bg-elev">
          <Shapes size={16} className="text-acc2 shrink-0" /><div className="flex-1"><Code className="text-sm">{p.name}</Code><div className="text-[11px] text-tx2">{p.series}{p.catMass ? ` · ${p.catMass} kg/m` : ''}</div></div><Chip tone={k[2] as any}>{L(k[0], k[1])}</Chip></Link>;
      })}
    </div>
  );
}
