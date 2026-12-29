import { createContext, useContext, useMemo, useRef, useEffect } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { origin, units } from '../../three/layout';
import type { Decor, FurnitureId, FurniturePose, PlacedGoodsItem, GoodsAsset } from '../../types/room';

interface LayoutContext {
  decor: Decor;
  placedItems?: PlacedGoodsItem[];
  assetMap?: Map<string, GoodsAsset>;
  editingFurniture?: FurnitureId | null;
  onFurnitureChange?: (id: FurnitureId, pose: FurniturePose) => void;
  onDrag?: (active: boolean) => void;
}
export const Layout = createContext<LayoutContext>({ decor: {} });
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let shadeMap: THREE.CanvasTexture;
function footprint() {
  if (shadeMap) return shadeMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(128, 128);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      const u = Math.abs((i - 63.5) / 64),
        v = Math.abs((j - 63.5) / 64);
      const d = Math.pow(u ** 5 + v ** 5, 0.2);
      const a = Math.max(0, 1 - d * d);
      image.data.set([255, 255, 255, Math.round(255 * a * a)], (i + 128 * j) * 4);
    }
  ctx.putImageData(image, 0, 0);
  shadeMap = new THREE.CanvasTexture(canvas);
  return shadeMap;
}
export function SoftShade({ w, d, opacity = 0.32 }: { w: number; d: number; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial
        map={footprint()}
        color="#301f29"
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export function FurnitureUnit({ id, children }: { id: FurnitureId; children: React.ReactNode }) {
  const { decor, editingFurniture, onFurnitureChange, onDrag } = useContext(Layout);
  const { camera, gl } = useThree();
  const active = editingFurniture === id;
  const { x, z, w, d } = units[id];
  const pose = decor.furniture?.[id] ?? origin;
  const drag = useRef<{ start: THREE.Vector3; pose: FurniturePose; pointer: number } | null>(null);
  const callbacks = useRef({ onFurnitureChange, onDrag });
  callbacks.current = { onFurnitureChange, onDrag };
  const ray = useMemo(() => new THREE.Raycaster(), []);
  function start(e: ThreeEvent<PointerEvent>) {
    if (!active || e.button !== 0 || drag.current) return;
    const hit = e.ray.intersectPlane(plane, new THREE.Vector3());
    if (!hit) return;
    e.stopPropagation();
    drag.current = { start: hit, pose, pointer: e.pointerId };
    gl.domElement.setPointerCapture(e.pointerId);
    onDrag?.(true);
  }
  useEffect(() => {
    if (!active) return;
    function move(e: PointerEvent) {
      const state = drag.current;
      if (!state || state.pointer !== e.pointerId) return;
      const r = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(
          (2 * (e.clientX - r.left)) / r.width - 1,
          1 - (2 * (e.clientY - r.top)) / r.height,
        ),
        camera,
      );
      const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
      if (!hit) return;
      const delta = hit.sub(state.start);
      callbacks.current.onFurnitureChange?.(id, {
        ...state.pose,
        x: Math.round((state.pose.x + delta.x) * 100) / 100,
        z: Math.round((state.pose.z + delta.z) * 100) / 100,
      });
    }
    function end(e?: PointerEvent) {
      if (!drag.current || (e && e.pointerId !== drag.current.pointer)) return;
      drag.current = null;
      callbacks.current.onDrag?.(false);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      end();
    };
  }, [active, id, camera, gl, ray]);
  return (
    <group
      position={[x + pose.x, 0, z + pose.z]}
      rotation={[0, pose.angle, 0]}
      userData={{ unit: id }}
      onPointerDown={active ? start : undefined}
    >
      <group position={[-x, 0, -z]}>{children}</group>
      <group position={[0, id === 'chair' ? 0.022 : 0.005, 0]}>
        <SoftShade w={w * 1.4} d={d * 1.4} opacity={id === 'rug' ? 0.18 : 0.42} />
      </group>
      {active && (
        <group position={[0, 0.027, 0]} userData={{ isEditorUi: true }}>
          {[-1, 1].map((sign) => (
            <group key={sign}>
              <mesh position={[sign * (w / 2 + 0.02), 0, 0]}>
                <boxGeometry args={[0.018, 0.012, d + 0.05]} />
                <meshBasicMaterial color="#ff986f" depthTest={false} transparent opacity={0.95} />
              </mesh>
              <mesh position={[0, 0, sign * (d / 2 + 0.02)]}>
                <boxGeometry args={[w + 0.05, 0.012, 0.018]} />
                <meshBasicMaterial color="#ff986f" depthTest={false} transparent opacity={0.95} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
