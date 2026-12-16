export type Status = 'verified' | 'manufacturer' | 'reference' | 'calculated' | 'estimated' | 'user' | 'unverified' | 'missing';
export const STATUS_META: Record<Status, { fa: string; en: string; tone: 'ok' | 'acc' | 'warn' | 'bad' | 'steel' }> = {
  verified: { fa: 'تأییدشده', en: 'Verified', tone: 'ok' },
  manufacturer: { fa: 'داده تولیدکننده', en: 'Manufacturer data', tone: 'acc' },
  reference: { fa: 'داده مرجع', en: 'Reference data', tone: 'acc' },
  calculated: { fa: 'محاسباتی', en: 'Calculated', tone: 'acc' },
  estimated: { fa: 'تخمینی', en: 'Estimated', tone: 'warn' },
  user: { fa: 'واردشده توسط کاربر', en: 'User provided', tone: 'steel' },
  unverified: { fa: 'تأییدنشده — نیازمند تطبیق با متن رسمی', en: 'Unverified — check against official text', tone: 'warn' },
  missing: { fa: 'اطلاعات معتبر موجود نیست', en: 'No valid data', tone: 'bad' },
};
export type LimitType = 'range' | 'max' | 'min' | 'balance' | 'nominal';
export interface Limit { min?: number; max?: number; type: LimitType }
export interface Chem { basis: 'cast' | 'product' | 'nominal'; source: string; status: Status; limits: Record<string, Limit>; note?: string }
export interface Mech {
  condition: string; size?: string; Re?: number; ReMax?: number; Rm?: [number, number?]; A?: number; KV?: string;
  HBW?: [number, number?]; source: string; status: Status; note?: string;
}
export interface Designation { sys: string; value: string; note?: string; legacy?: boolean }
export interface Material {
  id: string; name: string; nameFa?: string; family: string; designations: Designation[]; aliases?: string[];
  density?: { value: number; status: Status; note?: string }; chem?: Chem; mech?: Mech[]; app?: string; forms?: string[];
  ambiguous?: string; trade?: boolean;
}
export type EqType = 'identical' | 'standard' | 'close' | 'similar' | 'commercial' | 'conditional' | 'incompatible' | 'insufficient';
export const EQ_META: Record<EqType, { fa: string; en: string; tone: 'ok' | 'acc' | 'warn' | 'bad' | 'steel' }> = {
  identical: { fa: 'نام‌گذاری یکسان', en: 'Identical designation', tone: 'ok' },
  standard: { fa: 'معادل مستند استاندارد', en: 'Standard equivalent', tone: 'ok' },
  close: { fa: 'معادل نزدیک', en: 'Close equivalent', tone: 'acc' },
  similar: { fa: 'گرید مشابه', en: 'Similar grade', tone: 'steel' },
  commercial: { fa: 'نام/جایگزین رایج تجاری', en: 'Commercial alternative', tone: 'steel' },
  conditional: { fa: 'جایگزین مشروط به تأیید مهندسی', en: 'Conditional substitute', tone: 'warn' },
  incompatible: { fa: 'نامناسب', en: 'Incompatible', tone: 'bad' },
  insufficient: { fa: 'اطلاعات ناکافی', en: 'Insufficient data', tone: 'bad' },
};
export interface Equivalence { a: string; b: string; type: EqType; why: string; check?: string }
