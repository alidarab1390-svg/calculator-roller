import { lazy, Suspense } from 'react';
import { useSettings } from '../store/settings';
import type { Part } from './Viewer3D';
const V = lazy(() => import('./Viewer3D').then(m => ({ default: m.Viewer3D })));
export function Lazy3D(props: { parts: Part[]; height?: number; autoRotate?: boolean; controls?: boolean; background?: string }) {
  const on = useSettings(s => s.enable3d);
  if (!on) return <div className="rounded-lg border border-dashed border-line grid place-items-center text-xs text-tx2" style={{ height: props.height ?? 320 }}>نمایش سه‌بعدی در تنظیمات غیرفعال است · 3D disabled</div>;
  return <Suspense fallback={<div className="rounded-lg border border-line bg-bg2 animate-pulse" style={{ height: props.height ?? 320 }} />}><V {...props} /></Suspense>;
}
