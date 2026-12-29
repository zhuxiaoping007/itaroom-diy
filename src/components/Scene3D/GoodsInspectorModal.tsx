import { studioDelta, localPoint } from '../../utils/studioCoordinates';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Compass, RefreshCw, RotateCcw, Sparkles, X } from 'lucide-react';
import { GoodsAsset } from '../../types/room';
import { GOODS_TYPE_META } from '../../constants/roomConfig';
import { loadDataUrlTexture } from '../../three/proceduralTextures';
import { createHoloOverlayMaterial } from '../../three/holoShader';
import { QuicksandBlock3D, QuicksandBlockHandle } from '../../three/quicksandPhysics';
import { TinBadge3D } from '../../three/TinBadge3D';
import { Figure3D } from '../../three/Figure3D';
import {
  createSquarePillowGeometries,
  getOpaqueCushionTextureSet,
} from '../../three/pillowBuilder';
import {
  setXhsKeepScreenOn,
  startXhsGyroscope,
  stopXhsGyroscope,
  triggerHaptic,
  XhsGyroscopeFrame,
} from '../../utils/xhsBridge';

interface GoodsInspectorModalProps {
  asset: GoodsAsset | null;
  onClose: () => void;
}

interface InspectableStageProps {
  asset: GoodsAsset;
  rotTargetRef: React.MutableRefObject<{ x: number; y: number; z: number }>;
  hoverTiltRef: React.MutableRefObject<{ x: number; y: number }>;
  quicksandRef: React.RefObject<QuicksandBlockHandle>;
  turntableEnabled: boolean;
  isDraggingRef: React.MutableRefObject<{ active: boolean; lx: number; ly: number }>;
}

const InspectableStage: React.FC<InspectableStageProps> = ({
  asset,
  rotTargetRef,
  hoverTiltRef,
  quicksandRef,
  turntableEnabled,
  isDraggingRef,
}) => {
  const pivotRef = useRef<THREE.Group | null>(null);
  const [, setTexTick] = useState(0);

  const texture = useMemo(() => {
    if (
      asset.type === 'cushion' ||
      asset.type === 'quicksand' ||
      asset.type === 'figure'
    ) {
      return null;
    }
    return loadDataUrlTexture(asset.imageDataUrl, () => setTexTick((n) => n + 1));
  }, [asset.type, asset.imageDataUrl]);

  const cushionTex = useMemo(() => {
    if (asset.type !== 'cushion') return null;
    return getOpaqueCushionTextureSet(asset, () => setTexTick((n) => n + 1));
  }, [asset]);

  const pillowGeos = useMemo(() => {
    if (asset.type !== 'cushion') return null;
    return createSquarePillowGeometries(1.65, 1.65, 0.58);
  }, [asset.type]);

  useEffect(() => {
    return () => {
      if (pillowGeos) {
        pillowGeos.topGeo.dispose();
        pillowGeos.bottomGeo.dispose();
        pillowGeos.seamGeo.dispose();
      }
    };
  }, [pillowGeos]);

  // Dynamic optical shader for holo/foil cards, holo badges, and glossy acrylic sheen
  const holoMat = useMemo(() => {
    if (asset.type === 'card' && asset.cardSubType === 'holocard') {
      return createHoloOverlayMaterial(asset.holoPattern ?? 'rainbow');
    }
    if (asset.type === 'card' && asset.cardSubType === 'foilcard') {
      return createHoloOverlayMaterial('foil', asset.foilTint ?? 'gold');
    }
    if (
      asset.type === 'badge' &&
      (asset.badgeFinish === 'holo' || asset.badgeFinish === 'glitter')
    ) {
      return createHoloOverlayMaterial(
        asset.badgeFinish === 'holo' ? 'rainbow' : 'starlight'
      );
    }
    if (asset.type === 'stand' || asset.type === 'keychain') {
      return createHoloOverlayMaterial('foil', 'silver');
    }
    return null;
  }, [asset]);

  useEffect(() => {
    return () => {
      holoMat?.dispose();
    };
  }, [holoMat]);

  useFrame((state, delta) => {
    const grp = pivotRef.current;
    if (!grp) return;

    if (turntableEnabled && !isDraggingRef.current.active) {
      rotTargetRef.current.y += delta * 0.55;
    }

    const targetX = rotTargetRef.current.x + hoverTiltRef.current.y * 0.22;
    const targetY = rotTargetRef.current.y + hoverTiltRef.current.x * 0.28;
    const targetZ = rotTargetRef.current.z;

    const smooth = 1 - Math.exp(-8 * delta);
    grp.rotation.x += (targetX - grp.rotation.x) * smooth;
    grp.rotation.y += (targetY - grp.rotation.y) * smooth;
    grp.rotation.z += (targetZ - grp.rotation.z) * smooth;

    if (holoMat) {
      holoMat.uniforms.uTime.value = state.clock.elapsedTime;
      holoMat.uniforms.uTilt.value.set(grp.rotation.y, grp.rotation.x);
      holoMat.uniforms.uIntensity.value =
        asset.type === 'stand' || asset.type === 'keychain' ? 0.35 : 1.05;
    }
  });

  const aspect = Math.max(0.45, Math.min(2.0, asset.width / Math.max(1, asset.height)));
  const heroH = 2.05;
  const heroW = heroH * aspect;

  return (
    <group ref={pivotRef}>
      {asset.type === 'quicksand' && (
        <QuicksandBlock3D
          ref={quicksandRef}
          asset={asset}
          width={1.45}
          height={2.08}
          depth={0.078}
          mode="inspector"
        />
      )}

      {asset.type === 'figure' && (
        <group position={[0, -1.04, 0]}>
          <Figure3D asset={asset} targetHeight={2.08} detailed />
        </group>
      )}

      {asset.type === 'card' && texture && (
        <group>
          {asset.cardSubType !== 'clearcard' && (
            <mesh castShadow>
              <boxGeometry args={[heroW, heroH, 0.024]} />
              <meshStandardMaterial color="#FAF7F2" roughness={0.55} />
            </mesh>
          )}
          <mesh position={[0, 0, 0.015]}>
            <planeGeometry args={[heroW, heroH]} />
            <meshPhysicalMaterial
              map={texture}
              transparent
              opacity={1}
              alphaTest={asset.cardSubType === 'clearcard' ? 0.02 : 0.04}
              side={THREE.DoubleSide}
              roughness={
                asset.cardSubType === 'photocard' && asset.cardPaperFinish === 'matte'
                  ? 0.78
                  : 0.14
              }
              clearcoat={asset.cardPaperFinish === 'matte' ? 0 : 0.9}
            />
          </mesh>
          {holoMat && (
            <mesh position={[0, 0, 0.02]} material={holoMat}>
              <planeGeometry args={[heroW, heroH]} />
            </mesh>
          )}
        </group>
      )}

      {asset.type === 'badge' && texture && (
        <TinBadge3D
          radius={0.98}
          thickness={0.16}
          frontTexture={texture}
          holoMat={holoMat}
          detailed
        />
      )}

      {(asset.type === 'stand' || asset.type === 'keychain' || asset.type === 'poster') &&
        texture && (
          <group>
            {asset.type === 'stand' && (
              <mesh position={[0, -heroH / 2 + 0.04, 0]} scale={[1, 1, 0.55]}>
                <cylinderGeometry args={[0.58, 0.62, 0.07, 36]} />
                <meshPhysicalMaterial
                  color="#DFF3FF"
                  transparent
                  opacity={0.78}
                  roughness={0.1}
                  clearcoat={1}
                />
              </mesh>
            )}
            <mesh>
              <planeGeometry args={[heroW, heroH]} />
              <meshPhysicalMaterial
                map={texture}
                transparent
                alphaTest={0.06}
                side={THREE.DoubleSide}
                roughness={asset.type === 'poster' ? 0.55 : 0.12}
                clearcoat={asset.type === 'poster' ? 0 : 0.92}
              />
            </mesh>
            {holoMat && (
              <mesh position={[0, 0, 0.01]} material={holoMat}>
                <planeGeometry args={[heroW, heroH]} />
              </mesh>
            )}
          </group>
        )}

      {asset.type === 'cushion' && pillowGeos && cushionTex && (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={pillowGeos.topGeo} castShadow>
            <meshStandardMaterial
              map={cushionTex.frontMap}
              bumpMap={cushionTex.bumpMap}
              bumpScale={0.01}
              roughness={0.88}
              metalness={0}
              side={THREE.FrontSide}
            />
          </mesh>
          <mesh geometry={pillowGeos.bottomGeo} castShadow>
            <meshStandardMaterial
              color={cushionTex.backColor}
              bumpMap={cushionTex.bumpMap}
              bumpScale={0.01}
              roughness={0.92}
              metalness={0}
              side={THREE.FrontSide}
            />
          </mesh>
          <mesh geometry={pillowGeos.seamGeo}>
            <meshStandardMaterial color="#EFEAE0" roughness={0.9} metalness={0} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const GoodsInspectorModal: React.FC<GoodsInspectorModalProps> = ({
  asset,
  onClose,
}) => {
  const quicksandRef = useRef<QuicksandBlockHandle>(null);
  const rotTargetRef = useRef({ x: 0.06, y: -0.22, z: 0 });
  const hoverTiltRef = useRef({ x: 0, y: 0 });
  const [turntableEnabled, setTurntableEnabled] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroNotice, setGyroNotice] = useState<string | null>(null);
  const lastShakeAtRef = useRef<number>(0);
  const draggingRef = useRef<{ active: boolean; lx: number; ly: number }>({
    active: false,
    lx: 0,
    ly: 0,
  });

  // Keep screen on while inspecting 3D goods (§3.20)
  useEffect(() => {
    if (!asset) return;
    setXhsKeepScreenOn(true);
    const onVisibility = () => {
      setXhsKeepScreenOn(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      setXhsKeepScreenOn(false);
    };
  }, [asset]);

  // Gyroscope interactive tilt & shake (§3.14)
  useEffect(() => {
    if (!asset || !gyroEnabled) return;

    const handleFrame = (frame: XhsGyroscopeFrame) => {
      const clampVal = (v: number) => Math.max(-1.2, Math.min(1.2, v));
      hoverTiltRef.current = {
        x: clampVal(frame.y * 0.45),
        y: clampVal(frame.x * 0.45),
      };
      const mag = Math.hypot(frame.x, frame.y, frame.z);
      const now = Date.now();
      if (asset.type === 'quicksand' && mag > 3.2 && now - lastShakeAtRef.current > 650) {
        lastShakeAtRef.current = now;
        quicksandRef.current?.shake();
        triggerHaptic('light');
      }
    };

    let active = true;
    startXhsGyroscope(handleFrame).then((res) => {
      if (!active) return;
      if (!res.ok) {
        setGyroEnabled(false);
        setGyroNotice(res.message);
      } else {
        setGyroNotice('晃动手机即可互动');
      }
    });

    return () => {
      active = false;
      stopXhsGyroscope(handleFrame);
    };
  }, [asset, gyroEnabled]);

  useEffect(() => {
    if (!asset) return;
    rotTargetRef.current = { x: 0.06, y: -0.2, z: 0 };
    setTurntableEnabled(false);
    setGyroEnabled(false);
    setGyroNotice(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [asset, onClose]);

  if (!asset) return null;

  const meta = GOODS_TYPE_META[asset.type];

  return (
    <div
      className="xhs-safe-top xhs-safe-bottom fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink-900/75 p-3 backdrop-blur-md sm:p-4"
      onClick={onClose}
    >
      {/* Top Info Pill */}
      <div
        className="mb-2.5 flex w-full max-w-2xl items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-white shadow-lg backdrop-blur-md sm:mb-3 sm:px-4 sm:py-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">
            {meta.shortLabel}
          </span>
          <h3 className="text-sm font-extrabold">{asset.name}</h3>
          <span className="hidden text-xs text-white/70 sm:inline">
            · 拖拽 360° 翻转看反光与细节
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/25"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Interactive 3D Close-Up Stage */}
      <div
        className="relative h-[58cqh] w-full max-w-3xl touch-none cursor-grab overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-b from-white/10 to-black/25 shadow-2xl active:cursor-grabbing sm:h-[66cqh]"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          draggingRef.current = { active: true, lx: e.clientX, ly: e.clientY };
        }}
        onPointerMove={(e) => {
          const { x, y } = localPoint(e.currentTarget, e);
          hoverTiltRef.current = { x: x * 2 - 1, y: y * 2 - 1 };

          if (draggingRef.current.active) {
            const { x: dx, y: dy } = studioDelta(
              e.clientX - draggingRef.current.lx, e.clientY - draggingRef.current.ly
            );
            draggingRef.current.lx = e.clientX;
            draggingRef.current.ly = e.clientY;
            rotTargetRef.current.y += dx * 0.011;
            rotTargetRef.current.x = Math.max(
              -Math.PI,
              Math.min(Math.PI, rotTargetRef.current.x + dy * 0.011)
            );
          }
        }}
        onPointerUp={() => {
          draggingRef.current.active = false;
        }}
        onPointerLeave={() => {
          draggingRef.current.active = false;
          hoverTiltRef.current = { x: 0, y: 0 };
        }}
      >
        <Canvas
          resize={{ offsetSize: true }}
          camera={{ position: [0, 0, 4.4], fov: 36 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.95} />
          <directionalLight position={[3, 4, 4]} intensity={1.7} color="#FFF8EF" />
          <directionalLight position={[-3, -2, 3]} intensity={0.85} color="#CBE5FF" />
          <directionalLight position={[2.2, 3.2, -4.5]} intensity={1.55} color="#E6F1FF" />
          <directionalLight position={[-2.5, -1.5, -3.5]} intensity={0.75} color="#FFF4E6" />
          <pointLight position={[0, 2, 3]} intensity={1.1} color="#FFD7EC" />

          <InspectableStage
            asset={asset}
            rotTargetRef={rotTargetRef}
            hoverTiltRef={hoverTiltRef}
            quicksandRef={quicksandRef}
            turntableEnabled={turntableEnabled}
            isDraggingRef={draggingRef}
          />
          {asset.type === 'figure' && (
            <spotLight
              position={[0, 3.6, 1.5]}
              angle={0.48}
              penumbra={0.6}
              intensity={1.6}
              color="#FFF5E0"
            />
          )}
        </Canvas>
      </div>

      {gyroNotice && (
        <div
          className="mt-2 rounded-lg bg-white/15 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {gyroNotice}
        </div>
      )}

      {/* Bottom Interactive Play Controls */}
      <div
        className="mt-3 flex flex-wrap items-center justify-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {asset.type === 'quicksand' && (
          <>
            <button
              type="button"
              onClick={() => {
                rotTargetRef.current.z += Math.PI;
                triggerHaptic('medium');
              }}
              className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-medium text-[#18181B] shadow-md transition hover:bg-white/90 active:scale-95 sm:px-4 sm:py-2"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>上下颠倒</span>
            </button>
            <button
              type="button"
              onClick={() => {
                quicksandRef.current?.shake();
                triggerHaptic('medium');
              }}
              className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>摇一摇</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setGyroNotice(null);
            setGyroEnabled((v) => !v);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition active:scale-95 ${
            gyroEnabled
              ? 'bg-white text-[#18181B] shadow-md'
              : 'border border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          <span>{gyroEnabled ? '体感互动中' : '手机陀螺仪'}</span>
        </button>

        {asset.type === 'figure' && (
          <button
            type="button"
            onClick={() => setTurntableEnabled((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition active:scale-95 ${
              turntableEnabled
                ? 'bg-white text-[#18181B] shadow-md'
                : 'border border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${turntableEnabled ? 'animate-spin' : ''}`} />
            <span>
              {turntableEnabled
                ? '暂停自动旋转'
                : '开启自动旋转'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            rotTargetRef.current = { x: 0.06, y: -0.2, z: 0 };
          }}
          className="flex items-center gap-1.5 rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/25"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>复位角度</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl border border-white/20 bg-black/30 px-4 py-2.5 text-xs font-bold text-white/85 transition hover:bg-black/50"
        >
          关闭检视 (ESC)
        </button>
      </div>
    </div>
  );
};
