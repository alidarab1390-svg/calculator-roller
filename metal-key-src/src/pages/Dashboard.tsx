import { useMemo, useRef, useState } from 'react';
import { AsarollWordmark } from '../ui/Logo';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, Phone, Mail, MapPin, Camera, ClipboardPaste, Mic, Search, Upload, X, Heart, History, Calculator, Shapes, Coins, FolderKanban } from 'lucide-react';
import { useL, useSettings, ASAROLL_URL } from '../store/settings';
import { SearchResults } from '../ui/SearchResults';
import { MINI } from '../ui/Mini';
import { Lazy3D } from '../three/Lazy3D';
import { buildSection } from '../engine/shapes';
import { PROFILES, getMat, MATERIALS, DB_DATE } from '../data';
import { db } from '../store/db';
import { useLive } from '../store/live';
import { Card, Chip, Code, KV } from '../ui/kit';
import { useFmt } from '../ui/format';

const QUICK = [
  { to: '/materials', fa: 'شناسایی متریال', en: 'Identify material', m: 'key' }, { to: '/equivalents', fa: 'معادل‌یابی', en: 'Equivalents', m: 'eq' },
  { to: '/weight', fa: 'محاسبه وزن', en: 'Weight', m: 'weight' }, { to: '/reverse', fa: 'آنالیز شیمیایی', en: 'Chemical analysis', m: 'chem' },
  { to: '/sections', fa: 'مقاطع صنعتی', en: 'Sections', m: 'sections' }, { to: '/price', fa: 'محاسبه قیمت', en: 'Pricing', m: 'price' },
  { to: '/compare', fa: 'مقایسه', en: 'Compare', m: 'compare' }, { to: '/image', fa: 'اسکن نقشه', en: 'Scan drawing', m: 'scan' },
];
const HERO = ['IPE 200', 'SHS 100×100×5', 'L 80×80×8', 'NPS 4 SCH 40'];

export default function Dashboard({ openPalette }: { openPalette: () => void }) {
  const L = useL(); const nav = useNavigate(); const f = useFmt();
  const [q, setQ] = useState(''); const [listening, setListening] = useState(false); const inp = useRef<HTMLInputElement>(null);
  const parts = useMemo(() => {
    const ps = HERO.map(n => PROFILES.find(p => p.name === n)!).filter(Boolean);
    const xs = [-0.33, -0.11, 0.11, 0.33];
    const out = ps.map((p, i) => ({ loops: buildSection(p.family, p.params).built.loops, length: 900, finish: i === 1 ? 'galvanized' : i === 3 ? 'brushed' : 'carbon', position: [xs[i], 0, 0] as [number, number, number], rotation: [0, 0, 0] as [number, number, number] }));
    out.push({ loops: buildSection('ROUND', { D: 60 }).built.loops, length: 1100, finish: 'polished', position: [0, -0.17, 0.05], rotation: [0, Math.PI / 2, 0] });
    return out;
  }, []);
  const hist = useLive(() => db.history.orderBy('at').reverse().limit(30).toArray(), [], []);
  const favs = useLive(() => db.favorites.orderBy('at').reverse().limit(8).toArray(), [], []);
  const prices = useLive(() => db.prices.orderBy('date').reverse().limit(5).toArray(), [], []);
  const projects = useLive(() => db.projects.orderBy('at').reverse().limit(5).toArray(), [], []);
  const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
  const voice = () => { if (!SR) return; const r = new SR(); r.lang = 'fa-IR'; r.onresult = (e: any) => setQ(e.results[0][0].transcript); r.onend = () => setListening(false); setListening(true); r.start(); };
  const co = useSettings();
  const feat = getMat('42crmo4')!; const qt = feat.mech?.[1];
  const searches = [...new Map((hist ?? []).filter(h => h.kind === 'search').map(h => [h.label, h])).values()].slice(0, 8);
  const calcs = (hist ?? []).filter(h => h.kind === 'calc').slice(0, 5);
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden card metal-grad">
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-4 p-4 sm:p-5 md:p-8">
          <div className="flex flex-col justify-center min-w-0">
            <div className="mb-3"><AsarollWordmark height={34} className="max-w-full" link /></div>
            <div className="text-[10px] sm:text-[11px] tracking-[0.15em] sm:tracking-[0.25em] text-acc code mb-2 truncate">MATERIALS INTELLIGENCE FOR ENGINEERING</div>
            <h1 className="text-xl sm:text-2xl md:text-4xl font-bold leading-tight">{L('از شناسایی متریال تا محاسبات مهندسی', 'From material identification to engineering calculation')}</h1>
            <p className="muted mt-2">{L(`${MATERIALS.length} گرید · ${PROFILES.length} سایز مقطع استاندارد · کاملاً آفلاین روی همین دستگاه`, `${MATERIALS.length} grades · ${PROFILES.length} standard sizes · fully offline on this device`)}</p>
            <div className="mt-5 relative">
              <div className="flex items-center gap-1 h-14 rounded-xl border border-line bg-bg2 ps-4 pe-1.5 focus-within:border-acc focus-within:ring-4 focus-within:ring-acc/15 transition">
                <Search size={20} className="text-acc shrink-0" />
                <input ref={inp} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && q && nav('/search?q=' + encodeURIComponent(q))}
                  className="flex-1 min-w-0 bg-transparent outline-none text-[15px] px-2" placeholder={L('نام متریال، شماره استاندارد، آنالیز یا مقطع موردنظر را وارد کنید...', 'Enter a material, standard number, analysis or section...')} aria-label="search" />
                {q && <button className="btn-ghost !px-2" onClick={() => { setQ(''); inp.current?.focus(); }} aria-label="clear"><X size={16} /></button>}
                <button className="btn-ghost !px-2 hidden min-[360px]:inline-flex" title={L('جای‌گذاری', 'Paste')} onClick={async () => { try { setQ(await navigator.clipboard.readText()); } catch { inp.current?.focus(); } }}><ClipboardPaste size={17} /></button>
                <button className="btn-ghost !px-2 hidden sm:inline-flex" title={L('دوربین', 'Camera')} onClick={() => nav('/image')}><Camera size={17} /></button>
                <button className="btn-ghost !px-2 hidden sm:inline-flex" title={L('آپلود تصویر', 'Upload')} onClick={() => nav('/image')}><Upload size={17} /></button>
                {SR && <button className={`btn-ghost !px-2 ${listening ? 'text-bad' : ''}`} title={L('جستجوی صوتی', 'Voice')} onClick={voice}><Mic size={17} /></button>}
                <button className="btn-primary !h-11 !px-3 sm:!px-4 shrink-0" onClick={() => (q ? nav('/search?q=' + encodeURIComponent(q)) : openPalette())}>{L('جستجو', 'Search')}</button>
              </div>
              {q && <div className="absolute z-30 inset-x-0 top-full mt-2 card shadow-2xl max-h-[55vh] overflow-y-auto scroll-thin"><SearchResults q={q} limit={10} /></div>}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">{['MO40', '1.7225', 'CK45', 'ST37', 'S355J2', '304L', '316L', 'Hardox 450', 'IPE 200', 'HEB 300', 'SHS 100x100x5', 'CHS 168.3x6.3'].map(x =>
              <button key={x} onClick={() => setQ(x)} className="code text-[11px] px-2 h-7 rounded-md border border-line text-tx2 hover:text-acc hover:border-acc/50">{x}</button>)}</div>
          </div>
          <div className="min-h-[260px] min-w-0"><Lazy3D parts={parts} height={300} autoRotate controls={false} background="transparent" /></div>
        </div>
      </section>

      {/* bento: one large RAL tile, mixed sizes and finishes instead of eight identical cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 auto-rows-[112px]">
        {QUICK.map((c, i) => {
          const big = i === 0, wide = i === 4, tint = i === 2 || i === 7, dash = i === 5;
          const cls = big ? 'col-span-2 row-span-2 ral-bg pat-hatch text-white border-transparent'
            : wide ? 'col-span-2 bg-card pat-blueprint border-acc2/30'
            : tint ? 'bg-acc/10 border-acc/20' : dash ? 'bg-card border-dashed border-acc2/50' : 'bg-card';
          return <Link key={c.to} to={c.to} className={`card ${cls} p-4 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg transition group overflow-hidden relative`}>
            <div className={big ? 'text-white/90 [&_svg]:w-16 [&_svg]:h-16' : wide ? 'text-acc2' : 'text-acc/80 group-hover:text-acc'}>{MINI[c.m]}</div>
            {big && <div className="absolute end-3 top-2 code text-[64px] font-black opacity-10 leading-none">01</div>}
            <div className={`${big ? 'text-lg font-bold' : 'text-sm font-medium'}`}>{L(c.fa, c.en)}{big && <div className="text-xs font-normal text-white/70 mt-1">{L(`${MATERIALS.length} گرید با نام‌های EN، DIN، ASTM، AISI، JIS و بازار ایران`, `${MATERIALS.length} grades with EN, DIN, ASTM, AISI, JIS and market names`)}</div>}</div>
          </Link>; })}
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-line bg-line">
        {[[MATERIALS.length, L('گرید متریال', 'grades')], [new Set(MATERIALS.map(m => m.family)).size, L('خانواده', 'families')], [new Set(MATERIALS.flatMap(m => m.designations.map(d => d.sys.split(' ')[0]))).size, L('سیستم نام‌گذاری', 'designation systems')], [PROFILES.length, L('سایز مقطع', 'section sizes')]].map(([n, t], i) =>
          <div key={i} className="bg-card px-4 py-3"><div className={`code text-2xl md:text-3xl font-black ${i % 2 ? 'text-acc2' : 'text-acc'}`}>{n}</div><div className="text-xs text-tx2">{t}</div></div>)}
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <Card title={<span className="flex items-center gap-2"><Code>42CrMo4</Code><span className="text-tx2 text-xs code">1.7225 · MO40</span></span>} actions={<Link to="/m/42crmo4" className="btn-outline !h-8 text-xs">{L('شناسنامه', 'Datasheet')}</Link>}>
          <KV k={L('چگالی (معمول)', 'Density (typical)')} v={f(feat.density!.value / 1000, 2)} unit="g/cm³" />
          <KV k={L(`Re حداقل (${qt?.condition}, ${qt?.size})`, `Re min (${qt?.condition}, ${qt?.size})`)} v={qt?.Re} unit="MPa" />
          <KV k="Rm" v={`${qt?.Rm?.[0]}–${qt?.Rm?.[1]}`} unit="MPa" />
          <p className="text-[11px] text-warn mt-2">{L('مقادیر تأییدنشده — پیش از استفاده با متن رسمی EN 10083-3 تطبیق دهید.', 'Unverified — check against EN 10083-3.')}</p>
        </Card>
        <Card title={<span className="flex items-center gap-2"><History size={16} />{L('آخرین جستجوها', 'Recent searches')}</span>}>
          {searches.length ? <div className="flex flex-wrap gap-1.5">{searches.map(s => <button key={s.id} onClick={() => setQ(s.label)} className="code text-xs px-2 h-7 rounded-md bg-elev hover:text-acc">{s.label}</button>)}</div> : <p className="muted">{L('هنوز جستجویی ثبت نشده است.', 'No searches yet.')}</p>}
          <div className="mt-4 text-xs text-tx2 flex items-center gap-2"><Calculator size={14} />{L('آخرین محاسبات', 'Recent calculations')}</div>
          {calcs.length ? calcs.map(c => <Link key={c.id} to={c.route ?? '/weight'} className="block text-sm py-1 hover:text-acc truncate">{c.label}</Link>) : <p className="muted text-xs mt-1">—</p>}
        </Card>
        <Card title={<span className="flex items-center gap-2"><Heart size={16} />{L('علاقه‌مندی‌ها', 'Favourites')}</span>}>
          {favs?.length ? favs.map(x => <Link key={x.key} to={x.kind === 'material' ? `/m/${x.key.slice(2)}` : `/section/${x.key.split('/')[1]}/${encodeURIComponent(x.key.split('/').slice(2).join('/'))}`} className="flex items-center justify-between py-1.5 text-sm hover:text-acc"><Code>{x.label}</Code><Chip>{x.kind === 'material' ? L('متریال', 'material') : L('مقطع', 'section')}</Chip></Link>)
            : <p className="muted">{L('با دکمه ♥ در صفحه متریال یا مقطع، موارد را اینجا نگه دارید.', 'Use ♥ on a material or section page.')}</p>}
        </Card>
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <Card title={<span className="flex items-center gap-2"><Shapes size={16} />{L('مقاطع پرکاربرد', 'Popular sections')}</span>}>
          <div className="grid grid-cols-2 gap-1.5">{['IPE 200', 'IPE 300', 'HEB 200', 'UPN 160', 'L 50×50×5', 'SHS 100×100×5', 'RHS 100×50×4', 'NPS 6 SCH 40'].map(n => { const p = PROFILES.find(x => x.name === n)!;
            return <Link key={n} to={`/section/${p.series}/${encodeURIComponent(p.id)}`} className="code text-xs px-2 h-8 rounded-md bg-elev flex items-center hover:text-acc">{n}</Link>; })}</div>
        </Card>
        <Card title={<span className="flex items-center gap-2"><Coins size={16} />{L('آخرین قیمت‌های ثبت‌شده', 'Latest recorded prices')}</span>} actions={<Link to="/prices" className="btn-ghost !h-8 text-xs">{L('همه', 'All')}</Link>}>
          {prices?.length ? prices.map(p => <div key={p.id} className="flex justify-between text-sm py-1"><Code>{p.grade}</Code><span className="num">{f(p.price, 0)} <span className="text-tx2 text-xs">{p.currency}/{p.unit}</span> <span className="text-tx2 text-[11px]">{p.date}</span></span></div>)
            : <p className="muted">{L('قیمتی ثبت نشده. هیچ قیمت پیش‌فرض یا ساختگی در برنامه وجود ندارد.', 'No prices recorded. The app ships no default prices.')}</p>}
        </Card>
        <Card title={<span className="flex items-center gap-2"><FolderKanban size={16} />{L('پروژه‌های اخیر', 'Recent projects')}</span>} actions={<Link to="/projects" className="btn-ghost !h-8 text-xs">{L('همه', 'All')}</Link>}>
          {projects?.length ? projects.map(p => <Link key={p.id} to="/projects" className="flex justify-between text-sm py-1 hover:text-acc"><span>{p.name}</span><span className="text-tx2 text-xs">{p.date}</span></Link>) : <p className="muted">{L('پروژه‌ای ایجاد نشده است.', 'No projects yet.')}</p>}
        </Card>
      </section>
      <section className="card ral-bg text-white p-5 md:p-6 grid md:grid-cols-[auto_1fr_auto] gap-4 items-center">
        <a href={ASAROLL_URL} target="_blank" rel="noopener noreferrer" className="bg-white rounded-lg px-3 py-2 inline-flex w-fit"><AsarollWordmark height={30} className="brand-fixed" /></a>
        <div className="min-w-0"><div className="font-bold text-base">{co.company} <span className="opacity-70 text-sm ltr">{co.companyEn}</span></div>
          {co.products && <p className="text-sm opacity-90 mt-1 leading-6">{co.products}</p>}
          {co.address && <p className="text-xs opacity-75 mt-1 flex items-center gap-1.5"><MapPin size={13} className="shrink-0" />{co.address}</p>}</div>
        <div className="flex flex-col gap-1.5 text-sm ltr">
          {co.website && <a href={ASAROLL_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline"><Globe size={15} />{co.website}</a>}
          {co.phone && <a href={'tel:' + co.phone.replace(/[^\d+]/g, '')} className="flex items-center gap-2 hover:underline"><Phone size={15} />{co.phone}</a>}
          {co.email && <a href={'mailto:' + co.email} className="flex items-center gap-2 hover:underline"><Mail size={15} />{co.email}</a>}
        </div>
      </section>
      <p className="text-center text-[11px] text-tx2">{L(`بانک اطلاعاتی محلی · آخرین به‌روزرسانی ${DB_DATE} · داده‌های شخصی فقط روی همین دستگاه ذخیره می‌شوند (همگام‌سازی بین دستگاه‌ها فعال نیست).`, `Local database · updated ${DB_DATE} · personal data stays on this device (no cross-device sync).`)}</p>
    </div>
  );
}
