import { BarChart3, BookOpen, Box, Calculator, Camera, ClipboardCheck, Coins, Factory, FileText, FlaskConical, FolderKanban, GitCompare, Heart, History, Home, KeyRound, Layers, Library, Network, PenTool, Ruler, Scale, Scissors, Settings, Shapes, Target, Flame, Repeat } from 'lucide-react';
export interface NavItem { to: string; fa: string; en: string; icon: any; group: string }
export const NAV: NavItem[] = [
  { to: '/', fa: 'داشبورد', en: 'Dashboard', icon: Home, group: 'main' },
  { to: '/materials', fa: 'کلید فلزات', en: 'Metal Key', icon: KeyRound, group: 'material' },
  { to: '/equivalents', fa: 'معادل‌یابی جهانی', en: 'Global equivalents', icon: Network, group: 'material' },
  { to: '/finder', fa: 'نزدیک‌ترین گرید', en: 'Smart grade finder', icon: Target, group: 'material' },
  { to: '/reverse', fa: 'آنالیز شیمیایی', en: 'Chemical analysis', icon: FlaskConical, group: 'material' },
  { to: '/compare', fa: 'مقایسه متریال', en: 'Compare', icon: GitCompare, group: 'material' },
  { to: '/sections', fa: 'بانک مقاطع و پروفیل‌ها', en: 'Sections & profiles', icon: Shapes, group: 'section' },
  { to: '/custom', fa: 'ترسیم مقطع سفارشی', en: 'Custom section', icon: PenTool, group: 'section' },
  { to: '/weight', fa: 'محاسبه وزن', en: 'Weight', icon: Scale, group: 'calc' },
  { to: '/price', fa: 'محاسبه قیمت', en: 'Pricing', icon: Coins, group: 'calc' },
  { to: '/engineering', fa: 'محاسبات مهندسی', en: 'Engineering calcs', icon: Calculator, group: 'calc' },
  { to: '/cutting', fa: 'بهینه‌سازی برش', en: 'Cutting optimiser', icon: Scissors, group: 'calc' },
  { to: '/units', fa: 'تبدیل واحد', en: 'Units', icon: Ruler, group: 'calc' },
  { to: '/heat', fa: 'عملیات حرارتی و جوشکاری', en: 'Heat treatment & welding', icon: Flame, group: 'calc' },
  { to: '/asaroll', fa: 'مهندسی آسارول (BOM)', en: 'ASAROLL engineering', icon: Factory, group: 'calc' },
  { to: '/image', fa: 'شناسایی از تصویر', en: 'Image / drawing ID', icon: Camera, group: 'doc' },
  { to: '/certificate', fa: 'بررسی گواهی متریال', en: 'Certificate checker', icon: ClipboardCheck, group: 'doc' },
  { to: '/standards', fa: 'بانک استانداردها', en: 'Standards', icon: Library, group: 'doc' },
  { to: '/suppliers', fa: 'بانک تأمین‌کنندگان', en: 'Suppliers', icon: Layers, group: 'data' },
  { to: '/prices', fa: 'قیمت‌های ثبت‌شده', en: 'Recorded prices', icon: BarChart3, group: 'data' },
  { to: '/favorites', fa: 'علاقه‌مندی‌ها', en: 'Favourites', icon: Heart, group: 'data' },
  { to: '/history', fa: 'تاریخچه', en: 'History', icon: History, group: 'data' },
  { to: '/projects', fa: 'پروژه‌های شخصی', en: 'Projects', icon: FolderKanban, group: 'data' },
  { to: '/reports', fa: 'گزارش‌ها', en: 'Reports', icon: FileText, group: 'data' },
  { to: '/settings', fa: 'تنظیمات', en: 'Settings', icon: Settings, group: 'data' },
];
export const MOBILE_NAV = [
  { to: '/', fa: 'خانه', en: 'Home', icon: Home }, { to: '/search', fa: 'جستجو', en: 'Search', icon: BookOpen },
  { to: '/sections', fa: 'مقاطع', en: 'Sections', icon: Box }, { to: '/weight', fa: 'محاسبات', en: 'Calc', icon: Calculator }, { to: '/more', fa: 'بیشتر', en: 'More', icon: Repeat },
];
