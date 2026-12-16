import { useRef, useState } from 'react';
import { Camera, Upload, RotateCcw, Trash2 } from 'lucide-react';
import { useL } from '../store/settings';
import { Card, Chip, Field, Note, PageHead } from '../ui/kit';
import { useFmt } from '../ui/format';

type P = [number, number];
const MAX = 25 * 1024 * 1024;
// Measures distances on a photo/drawing using a known reference length. Everything stays in the browser (object URL); nothing is uploaded.
export default function ImageId() {
  const L = useL(); const f = useFmt();
  const [url, setUrl] = useState<string | null>(null); const [size, setSize] = useState<[number, number]>([1, 1]);
  const [ref, setRef] = useState<P[]>([]); const [refLen, setRefLen] = useState('100');
  const [meas, setMeas] = useState<{ a: P; b: P }[]>([]); const [pend, setPend] = useState<P | null>(null);
  const [mode, setMode] = useState<'ref' | 'meas'>('ref'); const [err, setErr] = useState('');
  const svg = useRef<SVGSVGElement>(null);
  const load = (file?: File) => {
    setErr(''); if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|bmp)$/.test(file.type)) { setErr(L('فقط تصویر PNG/JPG/WEBP پذیرفته می‌شود. PDF و DXF در این نسخه پشتیبانی نمی‌شوند.', 'Only PNG/JPG/WEBP images are accepted.')); return; }
    if (file.size > MAX) { setErr(L('حجم فایل بیش از ۲۵ مگابایت است', 'File larger than 25 MB')); return; }
    if (url) URL.revokeObjectURL(url);
    const u = URL.createObjectURL(file); const img = new Image(); img.onload = () => { setSize([img.naturalWidth, img.naturalHeight]); setUrl(u); setRef([]); setMeas([]); setMode('ref'); }; img.src = u;
  };
  const pt = (e: React.MouseEvent): P => { const r = svg.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * size[0], (e.clientY - r.top) / r.height * size[1]]; };
  const click = (e: React.MouseEvent) => {
    const p = pt(e);
    if (mode === 'ref') { const n = ref.length >= 2 ? [p] : [...ref, p]; setRef(n); if (n.length === 2) setMode('meas'); return; }
    if (!pend) setPend(p); else { setMeas([...meas, { a: pend, b: p }]); setPend(null); }
  };
  const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const scale = ref.length === 2 && +refLen > 0 ? +refLen / dist(ref[0], ref[1]) : null; // mm per px
  const sw = Math.max(size[0], size[1]) / 400;
  return <>
    <PageHead icon={<Camera size={20} />} title={L('اندازه‌گیری و شناسایی از تصویر', 'Image / drawing measurement')} sub={L('پردازش کاملاً محلی — تصویر از دستگاه شما خارج نمی‌شود', 'Fully local — the image never leaves your device')} />
    <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
      <Card>
        {!url ? <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-line rounded-xl py-16 cursor-pointer hover:border-acc">
          <Upload size={28} className="text-tx2" /><span className="font-medium">{L('انتخاب تصویر یا گرفتن عکس', 'Choose or capture an image')}</span><span className="muted text-xs">PNG · JPG · WEBP ≤ 25 MB</span>
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => load(e.target.files?.[0])} /></label>
          : <div className="relative select-none"><img src={url} alt="" className="w-full rounded-lg" draggable={false} />
            <svg ref={svg} viewBox={`0 0 ${size[0]} ${size[1]}`} className="absolute inset-0 w-full h-full cursor-crosshair" onClick={click}>
              {ref.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={sw * 3} fill="#F59E0B" />)}
              {ref.length === 2 && <path d={`M${ref[0][0]} ${ref[0][1]}L${ref[1][0]} ${ref[1][1]}`} stroke="#F59E0B" strokeWidth={sw * 1.5} />}
              {meas.map((m, i) => <g key={i}><path d={`M${m.a[0]} ${m.a[1]}L${m.b[0]} ${m.b[1]}`} stroke="#20C7B5" strokeWidth={sw * 1.5} /><circle cx={m.a[0]} cy={m.a[1]} r={sw * 2.5} fill="#20C7B5" /><circle cx={m.b[0]} cy={m.b[1]} r={sw * 2.5} fill="#20C7B5" />
                {scale && <text x={(m.a[0] + m.b[0]) / 2} y={(m.a[1] + m.b[1]) / 2 - sw * 5} fontSize={sw * 12} fill="#fff" stroke="#000" strokeWidth={sw} paintOrder="stroke" textAnchor="middle">{f(dist(m.a, m.b) * scale, 1)}</text>}</g>)}
              {pend && <circle cx={pend[0]} cy={pend[1]} r={sw * 3} fill="#20C7B5" />}
            </svg></div>}
        {err && <div className="mt-2"><Note tone="bad">{err}</Note></div>}
      </Card>
      <div className="space-y-4">
        <Card title={L('مراحل', 'Steps')}>
          <ol className="text-sm leading-7 list-decimal ps-5">
            <li className={mode === 'ref' ? 'text-acc' : ''}>{L('دو سر یک بعد معلوم (مرجع) را روی تصویر کلیک کنید', 'Click both ends of a known reference length')}</li>
            <li>{L('طول واقعی مرجع را وارد کنید', 'Enter its real length')}</li>
            <li className={mode === 'meas' ? 'text-acc' : ''}>{L('برای هر اندازه، دو نقطه کلیک کنید', 'Click two points per measurement')}</li></ol>
          <Field className="mt-2" label={L('طول مرجع', 'Reference length')} unit="mm" value={refLen} onChange={setRefLen} />
          <div className="flex gap-2 mt-3 flex-wrap"><button className="btn-outline" onClick={() => { setRef([]); setMode('ref'); }}><RotateCcw size={14} />{L('مرجع جدید', 'New reference')}</button>
            <button className="btn-outline" onClick={() => { setMeas([]); setPend(null); }}><Trash2 size={14} />{L('پاک‌کردن اندازه‌ها', 'Clear')}</button>
            {url && <label className="btn-outline cursor-pointer"><Upload size={14} />{L('تصویر دیگر', 'Other image')}<input type="file" accept="image/*" className="hidden" onChange={e => load(e.target.files?.[0])} /></label>}</div>
        </Card>
        <Card title={L('اندازه‌ها', 'Measurements')}>
          {!scale ? <p className="muted">{L('ابتدا مرجع را تعیین کنید', 'Set the reference first')}</p> : meas.length ? meas.map((m, i) => <div key={i} className="flex justify-between py-1 border-b border-line/50 text-sm"><span className="text-tx2">#{i + 1}</span><span className="num">{f(dist(m.a, m.b) * scale, 2)} mm</span></div>) : <p className="muted">{L('هنوز اندازه‌ای ثبت نشده', 'None yet')}</p>}
          {scale && <p className="text-[11px] text-tx2 mt-2">{L(`مقیاس: ${f(scale, 4)} mm/px`, `Scale: ${f(scale, 4)} mm/px`)}</p>}
        </Card>
        <Note tone="warn">{L('دقت به عمود بودن دوربین، اعوجاج لنز و هم‌صفحه بودن مرجع با جسم وابسته است؛ خطای چند درصدی محتمل است. برای شناسایی مقطع، اعداد را در «محاسبات مهندسی ← شناسایی معکوس مقطع» وارد کنید. خواندن خودکار متن (OCR) جدول‌های نقشه در این نسخه پیاده‌سازی نشده است.', 'Accuracy depends on perspective and lens distortion. OCR is not implemented in this version.')}</Note>
        <Chip tone="ok">{L('بدون ارسال به سرور', 'No upload')}</Chip>
      </div>
    </div>
  </>;
}
