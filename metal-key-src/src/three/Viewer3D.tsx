// Parametric 3D extrusion of the same loops used for properties and the 2D drawing. Units: mm (scene scaled 1:1000 → m).
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, OrthographicCamera, PerspectiveCamera, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { Loop } from '../engine/geometry';
import { signedArea } from '../engine/geometry';
import { Box, Eye, Maximize, Scissors, Grid3x3 } from 'lucide-react';

export const FINISHES: Record<string, { fa: string; en: string; color: string; metalness: number; roughness: number }> = {
  carbon: { fa: 'فولاد کربنی', en: 'Carbon steel', color: '#5d6570', metalness: 0.85, roughness: 0.48 },
  stainless: { fa: 'استیل', en: 'Stainless', color: '#c9cfd6', metalness: 1, roughness: 0.22 },
  brushed: { fa: 'استیل برس‌خورده', en: 'Brushed stainless', color: '#b7bec7', metalness: 1, roughness: 0.38 },
  polished: { fa: 'فولاد صیقلی', en: 'Polished steel', color: '#d7dce2', metalness: 1, roughness: 0.08 },
  aluminium: { fa: 'آلومینیوم', en: 'Aluminium', color: '#d6dbe0', metalness: 0.9, roughness: 0.32 },
  copper: { fa: 'مس', en: 'Copper', color: '#c27a4d', metalness: 1, roughness: 0.3 },
  brass: { fa: 'برنج', en: 'Brass', color: '#c9a548', metalness: 1, roughness: 0.3 },
  bronze: { fa: 'برنز', en: 'Bronze', color: '#a0703c', metalness: 1, roughness: 0.38 },
  castiron: { fa: 'چدن', en: 'Cast iron', color: '#4a4d52', metalness: 0.6, roughness: 0.75 },
  galvanized: { fa: 'گالوانیزه', en: 'Galvanized', color: '#aab3ba', metalness: 0.8, roughness: 0.45 },
  painted: { fa: 'رنگ‌شده', en: 'Painted', color: '#2f6f9f', metalness: 0.1, roughness: 0.55 },
  rubber: { fa: 'لاستیک', en: 'Rubber', color: '#202326', metalness: 0, roughness: 0.9 },
};
export const finishForFamily = (f?: string) => (!f ? 'carbon' : ['austenitic', 'ferritic', 'martensitic', 'duplex'].includes(f) ? 'brushed' : f === 'aluminium' ? 'aluminium' : f === 'copper' ? 'brass' : ['gray', 'ductile'].includes(f) ? 'castiron' : f === 'titanium' ? 'stainless' : 'carbon');

export function loopsToShapes(loops: Loop[]): THREE.Shape[] {
  const outers = loops.filter(l => signedArea(l) > 0), holes = loops.filter(l => signedArea(l) < 0);
  return outers.map(o => {
    const s = new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x / 1000, y / 1000)));
    for (const h of holes) {
      const [hx, hy] = h[0]; // hole belongs to outer if its first point is inside (ray cast)
      let inside = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [xi, yi] = o[i], [xj, yj] = o[j]; if ((yi > hy) !== (yj > hy) && hx < (xj - xi) * (hy - yi) / (yj - yi) + xi) inside = !inside; }
      if (inside) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x / 1000, y / 1000))));
    }
    return s;
  });
}

export interface Part { loops: Loop[]; length: number; finish?: string; position?: [number, number, number]; rotation?: [number, number, number] }
function Extrusion({ part, wire, transparent, cut }: { part: Part; wire: boolean; transparent: boolean; cut: boolean }) {
  const geom = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(loopsToShapes(part.loops), { depth: part.length / 1000, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, -part.length / 2000); g.computeVertexNormals(); return g;
  }, [part.loops, part.length]);
  useEffect(() => () => geom.dispose(), [geom]);
  const f = FINISHES[part.finish ?? 'carbon'];
  const plane = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)], []);
  return <mesh geometry={geom} position={part.position} rotation={part.rotation} castShadow receiveShadow>
    <meshStandardMaterial color={f.color} metalness={f.metalness} roughness={f.roughness} wireframe={wire} transparent={transparent} opacity={transparent ? 0.45 : 1} side={THREE.DoubleSide} clippingPlanes={cut ? plane : []} envMapIntensity={1.1} />
  </mesh>;
}
function Fit({ size, view }: { size: number; view: string }) {
  const { camera, controls } = useThree() as any;
  useEffect(() => {
    const d = size * 1.6; const v = { iso: [d * 0.8, d * 0.55, d * 0.9], front: [0, 0, d * 1.3], side: [d * 1.3, 0, 0], top: [0, d * 1.3, 0.0001] }[view.trim()] ?? [d, d, d];
    camera.position.set(v[0], v[1], v[2]); camera.near = size / 1000; camera.far = size * 100;
    if ((camera as THREE.OrthographicCamera).isOrthographicCamera) (camera as THREE.OrthographicCamera).zoom = 300 / size;
    camera.updateProjectionMatrix(); controls?.target.set(0, 0, 0); controls?.update();
  }, [size, view, camera, controls]);
  return null;
}
function Clip({ on }: { on: boolean }) { const { gl } = useThree(); useEffect(() => { gl.localClippingEnabled = on; }, [on, gl]); return null; }

export function Viewer3D({ parts, height = 320, autoRotate = false, controls = true, background }: { parts: Part[]; height?: number; autoRotate?: boolean; controls?: boolean; background?: string }) {
  const [wire, setWire] = useState(false), [trans, setTrans] = useState(false), [cut, setCut] = useState(false), [view, setView] = useState('iso'), [ortho, setOrtho] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const size = useMemo(() => {
    let m = 0.1; for (const p of parts) { m = Math.max(m, p.length / 1000); for (const l of p.loops) for (const [x, y] of l) m = Math.max(m, Math.abs(x) / 500, Math.abs(y) / 500); } return m;
  }, [parts]);
  const btn = (on: boolean) => `w-8 h-8 grid place-items-center rounded-md border ${on ? 'bg-acc/20 border-acc/50 text-acc' : 'bg-card/80 border-line text-tx2'} hover:text-tx`;
  return (
    <div ref={wrap} className="relative rounded-lg overflow-hidden border border-line" style={{ height, background: background ?? 'radial-gradient(ellipse at 50% 35%, rgb(var(--elev)), rgb(var(--bg2)))' }}>
      <Canvas shadows={false} dpr={[1, 1.75]} frameloop={autoRotate ? 'always' : 'demand'} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        {ortho ? <OrthographicCamera makeDefault position={[1, 1, 1]} /> : <PerspectiveCamera makeDefault fov={35} position={[1, 1, 1]} />}
        <ambientLight intensity={0.35} /><directionalLight position={[3, 5, 4]} intensity={1.6} /><directionalLight position={[-4, 2, -3]} intensity={0.5} />
        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer intensity={2} position={[0, 4, 3]} scale={[8, 2, 1]} /><Lightformer intensity={1} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#9fd8ff" /><Lightformer intensity={0.8} position={[4, -1, 2]} scale={[4, 4, 1]} />
          </Environment>
        </Suspense>
        <Clip on={cut} />
        {parts.map((p, i) => <Extrusion key={i} part={p} wire={wire} transparent={trans} cut={cut} />)}
        <OrbitControls makeDefault enableDamping={false} autoRotate={autoRotate} autoRotateSpeed={0.6} enablePan={controls} enableZoom={controls} />
        <Fit size={size} view={view} />
      </Canvas>
      {controls && <div className="absolute top-2 end-2 flex flex-wrap gap-1 justify-end max-w-[70%] no-print">
        {['iso', 'front', 'side', 'top'].map(v => <button key={v} className={btn(view.trim() === v) + ' !w-auto px-2 text-[11px] code'} onClick={() => setView(v === view ? v + ' ' : v)}>{v}</button>)}
        <button className={btn(ortho)} title="orthographic" onClick={() => setOrtho(!ortho)}><Box size={14} /></button>
        <button className={btn(wire)} title="wireframe" onClick={() => setWire(!wire)}><Grid3x3 size={14} /></button>
        <button className={btn(trans)} title="transparent" onClick={() => setTrans(!trans)}><Eye size={14} /></button>
        <button className={btn(cut)} title="section cut" onClick={() => setCut(!cut)}><Scissors size={14} /></button>
        <button className={btn(false)} title="full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())}><Maximize size={14} /></button>
      </div>}
      <div className="absolute bottom-2 start-2 text-[10px] text-tx2 pointer-events-none">نمایش بصری · Visual only</div>
    </div>
  );
}
