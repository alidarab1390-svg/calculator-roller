import { useState } from 'react';
import { Settings, Download, Upload, Trash2 } from 'lucide-react';
import { exportAll, importAll, wipeAll } from '../store/db';
import { useL, useSettings } from '../store/settings';
import { DB_DATE, DB_VERSION } from '../data';
import { Card, Field, Note, PageHead } from '../ui/kit';
import { downloadText } from '../ui/format';

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return <label className="flex items-center justify-between gap-3 py-2 border-b border-line/50 text-sm cursor-pointer"><span>{label}</span>
    <button role="switch" aria-checked={on} onClick={() => set(!on)} className={`w-11 h-6 rounded-full relative transition-colors ${on ? 'bg-acc' : 'bg-line'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on ? 'start-[22px]' : 'start-0.5'}`} /></button></label>;
}
export default function SettingsPage() {
  const L = useL(); const s = useSettings(); const [msg, setMsg] = useState<{ t: 'ok' | 'bad'; m: string } | null>(null);
  const seg = <T extends string>(v: T, opts: [T, string][], set: (v: T) => void) => <div className="flex rounded-lg border border-line overflow-hidden">{opts.map(([k, l]) => <button key={k} onClick={() => set(k)} className={`flex-1 h-9 text-sm ${v === k ? 'bg-acc text-white' : 'hover:bg-elev'}`}>{l}</button>)}</div>;
  const backup = async () => { const d = await exportAll(); downloadText(`metal-key-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ ...d, settings: { lang: s.lang, theme: s.theme, digits: s.digits, company: s.company, companyEn: s.companyEn, website: s.website, phone: s.phone, email: s.email, address: s.address, products: s.products, reportFooter: s.reportFooter } }, null, 1), 'application/json'); };
  const restore = async (f?: File) => {
    if (!f) return; if (f.size > 20 * 1024 * 1024) return setMsg({ t: 'bad', m: L('فایل بزرگ‌تر از ۲۰ مگابایت است', 'File > 20 MB') });
    try { const d = JSON.parse(await f.text()); await importAll(d); setMsg({ t: 'ok', m: L('بازیابی انجام شد (داده‌های هم‌کلید جایگزین شدند).', 'Restored (same keys overwritten).') }); }
    catch (e: any) { setMsg({ t: 'bad', m: L('فایل پشتیبان نامعتبر است: ', 'Invalid backup: ') + (e?.message ?? '') }); }
  };
  return <>
    <PageHead icon={<Settings size={20} />} title={L('تنظیمات', 'Settings')} />
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <Card title={L('نمایش', 'Display')}>
        <span className="label">{L('زبان', 'Language')}</span>{seg(s.lang, [['fa', 'فارسی'], ['en', 'English']], v => s.set({ lang: v }))}
        <span className="label mt-3">{L('پوسته', 'Theme')}</span>{seg(s.theme, [['light', L('روشن', 'Light')], ['dark', L('تیره', 'Dark')], ['system', L('سیستم', 'System')]], v => s.set({ theme: v }))}
        <span className="label mt-3">{L('ارقام', 'Digits')}</span>{seg(s.digits, [['en', '0123'], ['fa', '۰۱۲۳']], v => s.set({ digits: v }))}
        <div className="mt-3"><Toggle on={s.enable3d} set={v => s.set({ enable3d: v })} label={L('نمایش مدل سه‌بعدی (در دستگاه‌های ضعیف خاموش کنید)', 'Enable 3D models')} />
          <Toggle on={s.blueprint} set={v => s.set({ blueprint: v })} label={L('شبکه نقشه فنی (Blueprint)', 'Blueprint grid')} /></div>
      </Card>
      <Card title={L('گزارش‌ها', 'Reports')}>
        <p className="text-[11px] text-tx2 mb-2 leading-5">{L('این اطلاعات در سربرگ و پاورقی همه خروجی‌های چاپ/PDF می‌آید. فیلد خالی چاپ نمی‌شود.', 'Shown on the letterhead/footer of every print/PDF. Empty fields are not printed.')}</p>
        <div className="grid sm:grid-cols-2 gap-2">
          <Field type="text" label={L('نام شرکت (فارسی)', 'Company name (Persian)')} value={s.company} onChange={v => s.set({ company: v.slice(0, 80) })} />
          <Field type="text" label={L('نام شرکت (انگلیسی)', 'Company name (English)')} value={s.companyEn} onChange={v => s.set({ companyEn: v.slice(0, 80) })} />
          <Field type="text" label={L('وب‌سایت', 'Website')} value={s.website} onChange={v => s.set({ website: v.slice(0, 80) })} />
          <Field type="text" label={L('تلفن', 'Phone')} value={s.phone} onChange={v => s.set({ phone: v.slice(0, 60) })} />
          <Field type="text" label={L('ایمیل', 'Email')} value={s.email} onChange={v => s.set({ email: v.slice(0, 80) })} />
          <Field type="text" label={L('نشانی', 'Address')} value={s.address} onChange={v => s.set({ address: v.slice(0, 160) })} />
          <Field type="text" label={L('محصولات (در سربرگ گزارش)', 'Products (report header)')} value={s.products} onChange={v => s.set({ products: v.slice(0, 240) })} />
        </div>
        <Field type="text" className="mt-2" label={L('متن پاورقی گزارش', 'Report footer line')} value={s.reportFooter} onChange={v => s.set({ reportFooter: v.slice(0, 200) })} />
        <Toggle on={s.showLogo} set={v => s.set({ showLogo: v })} label={L('نمایش لوگو در گزارش', 'Show logo on reports')} />
      </Card>
      <Card title={L('نصب و استفاده آفلاین روی دستگاه', 'Install for offline use')}>
        <ul className="text-sm space-y-2 leading-7 list-disc ps-5">
          <li><b>iPhone / iPad:</b> {L('لینک برنامه را در Safari باز کنید ← دکمه اشتراک‌گذاری ← «Add to Home Screen». پس از یک بار باز شدن با اینترنت، بدون اینترنت هم کار می‌کند.', 'Open the link in Safari → Share → “Add to Home Screen”. After opening once online it works offline.')}</li>
          <li><b>Android:</b> {L('در Chrome منوی ⋮ ← «Install app» یا «Add to Home screen».', 'In Chrome: ⋮ menu → “Install app” / “Add to Home screen”.')}</li>
          <li><b>Windows / Linux / macOS:</b> {L('در Chrome یا Edge آیکون نصب در نوار آدرس (یا منو ← «Install ASAROLL METAL KEY»). برنامه در پنجره جدا و در منوی Start/برنامه‌ها اضافه می‌شود.', 'In Chrome or Edge use the install icon in the address bar (or menu → “Install”). It opens in its own window and appears in Start / applications.')}</li>
          <li>{L('راه دیگر: فایل تکی ASAROLL-METAL-KEY.html را روی دستگاه ذخیره کنید و با مرورگر باز کنید؛ بدون نصب و بدون اینترنت کار می‌کند.', 'Alternative: save the single file ASAROLL-METAL-KEY.html and open it in a browser — no install or internet needed.')}</li>
        </ul>
        <Note>{L('داده‌های شخصی (پروژه، قیمت، تأمین‌کننده) فقط در همان مرورگر/دستگاه ذخیره می‌شوند؛ برای انتقال از «پشتیبان‌گیری» استفاده کنید.', 'Personal data stays in that browser/device; use Backup to move it.')}</Note>
      </Card>
      <Card title={L('پشتیبان‌گیری و بازیابی', 'Backup & restore')}>
        <p className="text-sm leading-7 mb-3">{L('علاقه‌مندی‌ها، تاریخچه، تأمین‌کنندگان، قیمت‌ها، پروژه‌ها و یادداشت‌ها فقط در حافظه همین مرورگر (IndexedDB) ذخیره می‌شوند. پاک‌کردن داده‌های مرورگر آن‌ها را حذف می‌کند؛ به‌طور منظم پشتیبان بگیرید.', 'Personal data lives only in this browser (IndexedDB). Back up regularly.')}</p>
        <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={backup}><Download size={15} />{L('دریافت فایل پشتیبان', 'Download backup')}</button>
          <label className="btn-outline cursor-pointer"><Upload size={15} />{L('بازیابی از فایل', 'Restore')}<input type="file" accept="application/json,.json" className="hidden" onChange={e => restore(e.target.files?.[0])} /></label></div>
        {msg && <div className="mt-3"><Note tone={msg.t === 'ok' ? 'acc' : 'bad'}>{msg.m}</Note></div>}
        <Note tone="warn">{L('فایل پشتیبان حاوی قیمت‌ها و اطلاعات محرمانه است؛ آن را رمزگذاری‌نشده در فضای عمومی قرار ندهید.', 'The backup contains confidential prices; store it safely.')}</Note>
      </Card>
      <Card title={L('همگام‌سازی', 'Sync')}>
        <p className="text-sm leading-7">{L('همگام‌سازی بین دستگاه‌ها در این نسخه وجود ندارد (سرور و حساب کاربری راه‌اندازی نشده است). «کار آفلاین» یعنی برنامه و بانک داخلی بدون اینترنت کار می‌کنند؛ «پشتیبان» یعنی فایل JSON که خودتان منتقل می‌کنید؛ «همگام‌سازی» خودکار نیست.', 'Cross-device sync is not available. Offline = app works without internet; backup = manual JSON file.')}</p>
      </Card>
      <Card title={L('درباره', 'About')}>
        <div className="text-sm space-y-1"><div>ASAROLL METAL KEY</div><div className="text-tx2">{L('نسخه بانک اطلاعات', 'Database')}: <bdi className="code">{DB_VERSION}</bdi> ({DB_DATE})</div>
          <div className="text-tx2">{L('همه داده‌های استانداردی «تأییدنشده» علامت خورده‌اند تا با متن رسمی تطبیق داده شوند.', 'All standard data is marked unverified pending official check.')}</div></div>
      </Card>
      <Card title={L('حذف داده‌ها', 'Delete data')}>
        <button className="btn-outline !text-bad !border-bad/40" onClick={async () => { if (confirm(L('همه داده‌های شخصی (پروژه، قیمت، تأمین‌کننده، تاریخچه، علاقه‌مندی) برای همیشه حذف شود؟', 'Permanently delete ALL personal data?')) && confirm(L('مطمئن هستید؟ این کار برگشت‌پذیر نیست.', 'Are you sure? This cannot be undone.'))) { await wipeAll(); setMsg({ t: 'ok', m: L('همه داده‌ها حذف شد', 'All data deleted') }); } }}><Trash2 size={15} />{L('حذف همه داده‌های شخصی', 'Delete all personal data')}</button>
      </Card>
    </div>
  </>;
}
