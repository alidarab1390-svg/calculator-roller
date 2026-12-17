import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export type Theme = 'dark' | 'light' | 'system';
interface Settings {
  lang: 'fa' | 'en'; theme: Theme; digits: 'fa' | 'en'; enable3d: boolean; blueprint: boolean; company: string; companyEn: string; website: string; phone: string; email: string; address: string; reportFooter: string; showLogo: boolean; sidebarCollapsed: boolean;
  set: (p: Partial<Omit<Settings, 'set'>>) => void;
}
export const useSettings = create<Settings>()(persist((set) => ({
  lang: 'fa', theme: 'system', digits: 'en', enable3d: true, blueprint: true, company: 'آسارول', companyEn: 'ASAROLL', website: '', phone: '', email: '', address: '',
  reportFooter: 'طراحی و ساخت: علیرضا داراب — تلفن: 09126033530', showLogo: true, sidebarCollapsed: false,
  set: (p) => set(p),
}), { name: 'mk-settings' }));

export function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#140D14' : '#4A203B');
}
export function applyLang(lang: 'fa' | 'en') { document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'; }
export const useL = () => { const lang = useSettings(s => s.lang); return (fa: string, en: string) => (lang === 'fa' ? fa : en); };
