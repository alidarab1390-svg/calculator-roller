import { lazy, Suspense, useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, Database, Download, Languages, Moon, Settings as Cog, Sun, Monitor, Wifi, WifiOff, Search } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { NAV, MOBILE_NAV } from './nav';
import { applyLang, applyTheme, useL, useSettings } from './store/settings';
import { Logo, AsarollWordmark } from './ui/Logo';
import { PrintHeader, PrintFooter } from './ui/PrintFrame';
import { DB_DATE, DB_VERSION } from './data';
import { CommandPalette } from './ui/CommandPalette';
import Dashboard from './pages/Dashboard';

const P = (f: () => Promise<{ default: any }>) => lazy(f);
const routes: [string, any][] = [
  ['/materials', P(() => import('./pages/Materials'))], ['/m/:id', P(() => import('./pages/MaterialDetail'))], ['/equivalents', P(() => import('./pages/Equivalents'))],
  ['/finder', P(() => import('./pages/Finder'))], ['/reverse', P(() => import('./pages/Reverse'))], ['/compare', P(() => import('./pages/Compare'))],
  ['/sections', P(() => import('./pages/Sections'))], ['/section/:series/:size?', P(() => import('./pages/SectionDetail'))], ['/custom', P(() => import('./pages/CustomSection'))],
  ['/weight', P(() => import('./pages/Weight'))], ['/price', P(() => import('./pages/Price'))], ['/engineering', P(() => import('./pages/Engineering'))],
  ['/cutting', P(() => import('./pages/Cutting'))], ['/units', P(() => import('./pages/Units'))], ['/heat', P(() => import('./pages/Heat'))], ['/asaroll', P(() => import('./pages/Asaroll'))],
  ['/image', P(() => import('./pages/ImageId'))], ['/certificate', P(() => import('./pages/Certificate'))], ['/standards', P(() => import('./pages/Standards'))],
  ['/suppliers', P(() => import('./pages/Suppliers'))], ['/prices', P(() => import('./pages/Prices'))], ['/favorites', P(() => import('./pages/Favorites'))],
  ['/history', P(() => import('./pages/HistoryPage'))], ['/projects', P(() => import('./pages/Projects'))], ['/reports', P(() => import('./pages/Reports'))],
  ['/settings', P(() => import('./pages/SettingsPage'))], ['/search', P(() => import('./pages/SearchPage'))], ['/more', P(() => import('./pages/More'))], ['/widget', P(() => import('./pages/Widget'))],
];

function useOnline() { const [on, set] = useState(navigator.onLine); useEffect(() => { const a = () => set(true), b = () => set(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b); }; }, []); return on; }

export default function App() {
  const { lang, theme, sidebarCollapsed: col, set } = useSettings(); const L = useL(); const online = useOnline(); const loc = useLocation(); const nav = useNavigate();
  const [palette, setPalette] = useState(false);
  const { needRefresh: [needRefresh], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW();
  const [installEvt, setInstallEvt] = useState<any>(null);
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => { if (theme !== 'system') return; const mq = matchMedia('(prefers-color-scheme: dark)'); const f = () => applyTheme('system'); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [theme]);
  useEffect(() => applyLang(lang), [lang]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  useEffect(() => { const f = (e: Event) => { e.preventDefault(); setInstallEvt(e); }; addEventListener('beforeinstallprompt', f); return () => removeEventListener('beforeinstallprompt', f); }, []);
  useEffect(() => { document.querySelector('main')?.scrollTo(0, 0); }, [loc.pathname]);
  if (loc.pathname === '/widget') return <Suspense fallback={null}><Routes><Route path="/widget" element={(() => { const W = routes.find(r => r[0] === '/widget')![1]; return <W />; })()} /></Routes></Suspense>;
  const nextTheme = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
  const groups = ['main', 'material', 'section', 'calc', 'doc', 'data'];
  return (
    <div className="h-full flex">
      <aside className={`hidden lg:flex flex-col shrink-0 border-e border-line bg-bg2/70 backdrop-blur transition-[width] duration-200 ${col ? 'w-[68px]' : 'w-[248px]'}`}>
        <div className="flex items-center gap-2 px-3 h-14 border-b border-line">
          <Logo size={34} />
          {!col && <div className="leading-tight min-w-0"><div className="flex items-center gap-1.5 ltr"><AsarollWordmark height={15} link /><span className="text-[12px] font-bold tracking-wide text-acc">METAL KEY</span></div><div className="text-[10px] text-tx2 truncate">{L('کلید هوشمند فلزات و مقاطع', 'Materials Intelligence for Engineering')}</div></div>}
        </div>
        <nav className="flex-1 overflow-y-auto scroll-thin py-2">
          {groups.map(g => <div key={g} className="mb-1.5">{NAV.filter(n => n.group === g).map((n, i) => {
            const idx = NAV.indexOf(n) + 1;
            return <NavLink key={n.to} to={n.to} end={n.to === '/'} title={L(n.fa, n.en)} className={({ isActive }) => `group flex items-center gap-3 mx-2 px-2.5 h-9 rounded-lg text-[13px] transition-colors ${isActive ? 'bg-acc/12 text-acc font-medium' : 'text-tx2 hover:text-tx hover:bg-elev'}`}>
              <n.icon size={17} className="shrink-0" />{!col && <><span className="truncate flex-1">{L(n.fa, n.en)}</span><span className="text-[10px] num opacity-40">{String(idx).padStart(2, '0')}</span></>}
            </NavLink>; })}{g !== 'data' && <div className="mx-4 my-1.5 border-t border-line/60" />}</div>)}
        </nav>
        <button className="h-10 border-t border-line text-tx2 hover:text-tx grid place-items-center" onClick={() => set({ sidebarCollapsed: !col })} aria-label="collapse">
          {(col !== (lang === 'en')) ? <ChevronsLeft size={16} /> : <ChevronsRight size={16} />}
        </button>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-14 shrink-0 flex items-center gap-2 px-3 md:px-5 border-b border-line bg-bg/80 backdrop-blur z-20">
          <div className="lg:hidden flex items-center gap-2 ltr"><AsarollWordmark height={17} link /><span className="text-[11px] font-bold text-acc hidden min-[360px]:inline">METAL KEY</span></div>
          <button onClick={() => setPalette(true)} className="hidden md:flex items-center gap-2 h-9 px-3 rounded-lg border border-line bg-bg2 text-tx2 text-sm w-[340px] hover:border-acc/50">
            <Search size={15} /><span className="flex-1 text-start">{L('جستجوی سریع…', 'Quick search…')}</span><kbd className="code text-[10px] border border-line rounded px-1.5">Ctrl K</kbd>
          </button>
          <div className="flex-1" />
          <span className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] px-2 h-7 rounded-md border ${online ? 'text-ok border-ok/30' : 'text-warn border-warn/30'}`}>{online ? <Wifi size={13} /> : <WifiOff size={13} />}{online ? L('آنلاین', 'Online') : L('آفلاین', 'Offline')}</span>
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] px-2 h-7 rounded-md border border-line text-tx2" title={L('نسخه بانک اطلاعاتی محلی', 'Local database version')}><Database size={13} /><bdi className="code">{DB_VERSION}</bdi></span>
          {installEvt && <button className="btn-outline !h-8 text-xs" onClick={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null); }}><Download size={14} />{L('نصب', 'Install')}</button>}
          <button className="btn-ghost !h-9 !px-2" onClick={() => set({ lang: lang === 'fa' ? 'en' : 'fa' })} title="FA / EN"><Languages size={17} /><span className="text-xs code">{lang === 'fa' ? 'EN' : 'FA'}</span></button>
          <button className="btn-ghost !h-9 !px-2" onClick={() => set({ theme: nextTheme })} title={theme}>{theme === 'dark' ? <Moon size={17} /> : theme === 'light' ? <Sun size={17} /> : <Monitor size={17} />}</button>
          <button className="btn-ghost !h-9 !px-2 hidden sm:inline-flex" onClick={() => nav('/settings')}><Cog size={17} /></button>
        </header>
        {(needRefresh || offlineReady) && <div className="no-print px-4 py-2 text-xs bg-acc/10 border-b border-acc/30 flex items-center gap-3">
          {needRefresh ? <>{L('نسخه جدید برنامه/بانک اطلاعاتی آماده است. داده‌های شخصی حفظ می‌شوند.', 'A new version is ready. Personal data is kept.')}<button className="btn-primary !h-7 text-xs" onClick={() => updateServiceWorker(true)}>{L('به‌روزرسانی', 'Update')}</button></>
            : L(`برنامه برای استفاده آفلاین آماده است (بانک ${DB_DATE}).`, `Ready for offline use (database ${DB_DATE}).`)}
        </div>}
        <main className="flex-1 overflow-y-auto scroll-thin">
          <div className="max-w-[1500px] mx-auto px-3 md:px-6 py-5 pb-28 lg:pb-10">
            <PrintHeader />
            <Suspense fallback={<div className="muted p-10 text-center">{L('در حال بارگذاری…', 'Loading…')}</div>}>
              <Routes>
                <Route path="/" element={<Dashboard openPalette={() => setPalette(true)} />} />
                {routes.map(([p, C]) => <Route key={p} path={p} element={<C />} />)}
                <Route path="*" element={<div className="muted p-10 text-center">{L('صفحه پیدا نشد', 'Page not found')}</div>} />
              </Routes>
            </Suspense>
            <PrintFooter />
          </div>
        </main>
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-bg2/95 backdrop-blur pb-safe">
          <div className="grid grid-cols-5">{MOBILE_NAV.map(n => <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 h-14 text-[11px] ${isActive ? 'text-acc' : 'text-tx2'}`}><n.icon size={20} />{L(n.fa, n.en)}</NavLink>)}</div>
        </nav>
      </div>
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
    </div>
  );
}
