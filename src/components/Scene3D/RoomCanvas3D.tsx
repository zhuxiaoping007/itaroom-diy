import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, SSAO } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Compass, RotateCcw } from 'lucide-react';
import {
  AtmosphereMode,
  BeddingConfig,
  GoodsAsset,
  OutdoorSceneId,
  PlacedGoodsItem,
  PlacementSurface,
  RoomStyleId,
  WallpaperExportOptions,
} from '../../types/room';
import {
  CAM_FOV,
  GOLDEN_CAM_POS,
  GOLDEN_CAM_TARGET,
} from '../../constants/roomConfig';
import { ROOM_STYLES } from '../../constants/roomStyles';
import { checkWebGL2Support, computeSafeDpr } from '../../utils/webglCompat';
import { RoomShell3D } from './RoomShell3D';
import { OutdoorScenery3D } from './OutdoorScenery3D';
import { RoomFurniture3D } from './RoomFurniture3D';
import { RoomLighting3D } from './RoomLighting3D';
import {
  classifySurfaceFromNormal,
  getNormalPlacementOffset,
  hasPlacedGoodsAncestor,
  isVisibleInHierarchy,
  PlacedGoods3D,
} from './PlacedGoods3D';
import { FloatingToolbar3D } from './FloatingToolbar3D';

export interface RoomCanvas3DHandle {
  resetCamera: () => void;
  captureWallpaper: (
    options: WallpaperExportOptions,
    previewOnly?: boolean
  ) => Promise<string>;
}

interface SceneBridgeProps {
  allow360Orbit: boolean;
  isDraggingGoods: boolean;
  selectedItem: PlacedGoodsItem | null;
  assetMap: Map<string, GoodsAsset>;
  containerSize: { width: number; height: number };
  onProjectSelected: (pos: { x: number; y: number } | null) => void;
  bridgeRef: React.MutableRefObject<{
    resetCamera: () => void;
    captureWallpaper: (
      options: WallpaperExportOptions,
      previewOnly?: boolean
    ) => Promise<string>;
    raycastPlacement: (
      ndcX: number,
      ndcY: number,
      asset?: GoodsAsset
    ) => { position: [number, number, number]; surface: PlacementSurface } | null;
  } | null>;
}

const SceneBridge: React.FC<SceneBridgeProps> = ({
  allow360Orbit,
  isDraggingGoods,
  selectedItem,
  containerSize,
  onProjectSelected,
  bridgeRef,
}) => {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const lastScreenRef = useRef<string>('');

  useEffect(() => {
    (window as unknown as { __itaroomCam?: THREE.Camera }).__itaroomCam = camera;
    return () => {
      delete (window as unknown as { __itaroomCam?: THREE.Camera }).__itaroomCam;
    };
  }, [camera]);

  useFrame(() => {
    if (!selectedItem) {
      if (lastScreenRef.current !== '') {
        lastScreenRef.current = '';
        onProjectSelected(null);
      }
      return;
    }
    const worldVec = new THREE.Vector3(
      selectedItem.position[0],
      selectedItem.position[1] + 0.24 * selectedItem.scale,
      selectedItem.position[2]
    );
    worldVec.project(camera);
    const sx = Math.round(((worldVec.x + 1) / 2) * containerSize.width);
    const sy = Math.round(((-worldVec.y + 1) / 2) * containerSize.height);
    const key = `${sx},${sy}`;
    if (key !== lastScreenRef.current) {
      lastScreenRef.current = key;
      onProjectSelected({ x: sx, y: sy });
    }
  });

  useEffect(() => {
    bridgeRef.current = {
      resetCamera: () => {
        camera.position.set(...GOLDEN_CAM_POS);
        if (controlsRef.current) {
          controlsRef.current.target.set(...GOLDEN_CAM_TARGET);
          controlsRef.current.update();
        }
      },
      raycastPlacement: (ndcX: number, ndcY: number, asset?: GoodsAsset) => {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        const targets: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (
            obj.userData?.surfaceType &&
            isVisibleInHierarchy(obj) &&
            !hasPlacedGoodsAncestor(obj)
          ) {
            targets.push(obj);
          }
        });
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length === 0) return null;
        const hit = hits[0];
        const localNormal = hit.face?.normal ?? new THREE.Vector3(0, 1, 0);
        const worldNormal = localNormal
          .clone()
          .transformDirection(hit.object.matrixWorld)
          .normalize();
        const surface = classifySurfaceFromNormal(worldNormal);
        const offsetDist = getNormalPlacementOffset(
          asset?.type ?? 'stand',
          surface,
          1
        );
        const pos = hit.point.clone().addScaledVector(worldNormal, offsetDist);
        return {
          surface,
          position: [
            Math.max(-2.235, Math.min(2.235, pos.x)),
            Math.max(0.02, Math.min(2.55, pos.y)),
            Math.max(-2.235, Math.min(2.235, pos.z)),
          ],
        };
      },
      captureWallpaper: async (options, previewOnly = false) => {
        const preset = options.preset ?? (__WEB_BUILD__ ? 'desktop-16x9' : 'xhs-3x4');
        const desktopW = options.resolution === '4k' && __WEB_BUILD__ ? 3840 : 2560;
        const desktopH = options.resolution === '4k' && __WEB_BUILD__ ? 2160 : 1440;
        const baseDims =
          preset === 'xhs-3x4'
            ? { w: 1200, h: 1600, pw: 600, ph: 800 }
            : preset === 'phone-9x16'
              ? { w: 1080, h: 1920, pw: 540, ph: 960 }
              : {
                  w: __WEB_BUILD__ ? desktopW : 1920,
                  h: __WEB_BUILD__ ? desktopH : 1080,
                  pw: 960,
                  ph: 540,
                };
        const maxCap = __WEB_BUILD__ ? 4096 : 2048;
        const maxTex = Math.min(gl.capabilities.maxTextureSize || maxCap, maxCap);
        const rawW = previewOnly ? baseDims.pw : baseDims.w;
        const rawH = previewOnly ? baseDims.ph : baseDims.h;
        const capScale = Math.min(1, maxTex / Math.max(rawW, rawH));
        const targetW = Math.max(320, Math.round(rawW * capScale));
        const targetH = Math.max(320, Math.round(rawH * capScale));

        const persp = camera as THREE.PerspectiveCamera;
        const prevPos = persp.position.clone();
        const prevQuat = persp.quaternion.clone();
        const prevAspect = persp.aspect;
        const prevSize = gl.getSize(new THREE.Vector2());
        const prevDpr = gl.getPixelRatio();
        const prevBg = scene.background;

        const hiddenNodes: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (obj.userData?.isEditorUi && obj.visible) {
            obj.visible = false;
            hiddenNodes.push(obj);
          }
        });

        let dataUrl = '';
        try {
          if (options.useGoldenAngle) {
            persp.position.set(...GOLDEN_CAM_POS);
            persp.lookAt(...GOLDEN_CAM_TARGET);
          }

          persp.aspect = targetW / targetH;
          if (preset === 'desktop-16x9' && options.rightOffset > 0) {
            const offsetX = -Math.round(targetW * options.rightOffset);
            persp.setViewOffset(targetW, targetH, offsetX, 0, targetW, targetH);
          } else {
            persp.clearViewOffset();
          }
          persp.updateProjectionMatrix();

          // Render with transparent background for clean Morandi studio backdrop compositing
          scene.background = null;
          gl.setPixelRatio(1);
          gl.setSize(targetW, targetH, false);
          gl.render(scene, persp);

          const outCanvas = document.createElement('canvas');
          outCanvas.width = targetW;
          outCanvas.height = targetH;
          const ctx = outCanvas.getContext('2d')!;

          const bgGrad = ctx.createLinearGradient(0, 0, targetW, targetH);
          bgGrad.addColorStop(0, options.bgColorTop);
          bgGrad.addColorStop(1, options.bgColorBottom);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, targetW, targetH);

          const vig = ctx.createRadialGradient(
            targetW * 0.62,
            targetH * 0.52,
            targetW * 0.12,
            targetW * 0.5,
            targetH * 0.5,
            targetW * 0.85
          );
          vig.addColorStop(0, 'rgba(255,255,255,0.08)');
          vig.addColorStop(1, 'rgba(20,16,28,0.18)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, targetW, targetH);

          ctx.drawImage(gl.domElement, 0, 0, targetW, targetH);
          dataUrl = outCanvas.toDataURL('image/png');
        } finally {
          scene.background = prevBg;
          for (const node of hiddenNodes) {
            node.visible = true;
          }
          persp.clearViewOffset();
          persp.position.copy(prevPos);
          persp.quaternion.copy(prevQuat);
          persp.aspect = prevAspect;
          persp.updateProjectionMatrix();
          gl.setPixelRatio(prevDpr);
          gl.setSize(prevSize.x, prevSize.y, false);
          gl.render(scene, persp);
        }

        return dataUrl;
      },
    };
  }, [bridgeRef, camera, gl, scene]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingGoods}
      target={GOLDEN_CAM_TARGET}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.2}
      maxDistance={16}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minAzimuthAngle={allow360Orbit ? -Infinity : 0.06}
      maxAzimuthAngle={allow360Orbit ? Infinity : Math.PI / 2 - 0.06}
    />
  );
};

interface RoomCanvas3DProps {
  atmosphere: AtmosphereMode;
  roomStyle: RoomStyleId;
  outdoorScene: OutdoorSceneId;
  allow360Orbit: boolean;
  qualityTier: 'smooth' | 'high';
  isCompact: boolean;
  paused?: boolean;
  onToggle360Orbit: () => void;
  monitorWallpaper: string;
  bedding: BeddingConfig;
  lightboxImages: [string, string];
  placedItems: PlacedGoodsItem[];
  assetMap: Map<string, GoodsAsset>;
  selectedItemId: string | null;
  onSelectItem: (id: string | null) => void;
  onInspectItem: (item: PlacedGoodsItem) => void;
  onUpdatePlacedItem: (id: string, patch: Partial<PlacedGoodsItem>) => void;
  onScalePlacedItem: (id: string, delta: number) => void;
  onRotatePlacedItem: (id: string, deltaRad: number) => void;
  onCyclePlacedSurface: (id: string) => void;
  onToggleCushionTilt: (id: string) => void;
  onToggleFlipX: (id: string) => void;
  onDuplicatePlacedItem: (id: string) => void;
  onRemovePlacedItem: (id: string) => void;
  onClickMonitor: () => void;
  onClickBed: () => void;
  onClickLightbox: (index: 0 | 1) => void;
  onDropGoodsAsset: (
    assetId: string,
    placement?: { position: [number, number, number]; surface: PlacementSurface }
  ) => void;
}

export const RoomCanvas3D = forwardRef<RoomCanvas3DHandle, RoomCanvas3DProps>(
  (
    {
      atmosphere,
      roomStyle,
      outdoorScene,
      allow360Orbit,
      qualityTier,
      isCompact,
      paused = false,
      onToggle360Orbit,
      monitorWallpaper,
      bedding,
      lightboxImages,
      placedItems,
      assetMap,
      selectedItemId,
      onSelectItem,
      onInspectItem,
      onUpdatePlacedItem,
      onScalePlacedItem,
      onRotatePlacedItem,
      onCyclePlacedSurface,
      onToggleCushionTilt,
      onToggleFlipX,
      onDuplicatePlacedItem,
      onRemovePlacedItem,
      onClickMonitor,
      onClickBed,
      onClickLightbox,
      onDropGoodsAsset,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const bridgeRef = useRef<SceneBridgeProps['bridgeRef']['current']>(null);

    const [containerSize, setContainerSize] = useState({ width: 1000, height: 640 });
    const [isDraggingGoods, setIsDraggingGoods] = useState(false);
    const isDraggingGoodsRef = useRef(false);
    const lastGoodsInteractionEndRef = useRef(0);
    const [webglSupported] = useState(() => checkWebGL2Support());

    const handleGoodsDragStateChange = useCallback((dragging: boolean) => {
      isDraggingGoodsRef.current = dragging;
      setIsDraggingGoods(dragging);
      if (!dragging) {
        lastGoodsInteractionEndRef.current = performance.now();
      }
    }, []);

    const isFurnitureClickSuppressed = useCallback(
      () =>
        isDraggingGoodsRef.current ||
        performance.now() - lastGoodsInteractionEndRef.current < 400,
      []
    );
    const [contextLost, setContextLost] = useState(false);
    const [canvasEpoch, setCanvasEpoch] = useState(0);
    const [toolbarScreenPos, setToolbarScreenPos] = useState<{
      x: number;
      y: number;
    } | null>(null);

    const theme = ROOM_STYLES[roomStyle];
    const safeDpr = useMemo(
      () => computeSafeDpr(containerSize.width, containerSize.height, qualityTier),
      [containerSize.width, containerSize.height, qualityTier]
    );

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const update = () => {
        setContainerSize({
          width: Math.max(320, el.clientWidth),
          height: Math.max(240, el.clientHeight),
        });
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        resetCamera: () => bridgeRef.current?.resetCamera(),
        captureWallpaper: async (options, previewOnly) => {
          if (!bridgeRef.current) return '';
          return bridgeRef.current.captureWallpaper(options, previewOnly);
        },
      }),
      []
    );

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = document.activeElement?.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;

        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItemId) {
          e.preventDefault();
          onRemovePlacedItem(selectedItemId);
        } else if (e.key === 'Escape') {
          onSelectItem(null);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedItemId) {
          e.preventDefault();
          onDuplicatePlacedItem(selectedItemId);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedItemId, onRemovePlacedItem, onSelectItem, onDuplicatePlacedItem]);

    const handleDrop = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const assetId = e.dataTransfer.getData('application/x-itaroom-asset');
        if (!assetId || !containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const asset = assetMap.get(assetId);
        const hit = bridgeRef.current?.raycastPlacement(ndcX, ndcY, asset) ?? undefined;
        lastGoodsInteractionEndRef.current = performance.now();
        onDropGoodsAsset(assetId, hit);
      },
      [assetMap, onDropGoodsAsset]
    );

    const selectedItem = useMemo(
      () => placedItems.find((it) => it.id === selectedItemId) ?? null,
      [placedItems, selectedItemId]
    );

    const canvasBgHex =
      atmosphere === 'night'
        ? '#1A1F33'
        : atmosphere === 'sunset'
          ? '#B99C84'
          : theme.wallpaperBgBottom;

    if (!webglSupported) {
      return (
        <div className="flex h-full w-full flex-1 items-center justify-center bg-[#F8F8FA] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#ECECEF] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#18181B]">
              当前设备暂不支持 WebGL 2 3D 渲染
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#71717A]">
              请升级客户端或系统 WebView 后重试。
            </p>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-itaroom-asset')) {
            e.preventDefault();
          }
        }}
        onDrop={handleDrop}
        className="relative h-full w-full flex-1 touch-none overflow-hidden select-none"
      >
        <Canvas
          key={canvasEpoch}
          shadows
          frameloop={paused || contextLost ? 'never' : 'always'}
          dpr={safeDpr}
          camera={{
            position: GOLDEN_CAM_POS,
            fov: CAM_FOV,
            near: 0.08,
            far: 60,
          }}
          gl={{
            antialias: qualityTier === 'high',
            alpha: true,
            stencil: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: atmosphere === 'night' ? 0.96 : 1.05,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.addEventListener(
              'webglcontextlost',
              (event) => {
                event.preventDefault();
                setContextLost(true);
              },
              false
            );
            canvas.addEventListener(
              'webglcontextrestored',
              () => {
                setContextLost(false);
              },
              false
            );
          }}
          onPointerMissed={() => onSelectItem(null)}
        >
          <color attach="background" args={[canvasBgHex]} />

          <RoomLighting3D
            atmosphere={atmosphere}
            theme={theme}
            outdoorScene={outdoorScene}
          />

          <RoomShell3D theme={theme} />

          <OutdoorScenery3D sceneId={outdoorScene} atmosphere={atmosphere} />

          <RoomFurniture3D
            theme={theme}
            atmosphere={atmosphere}
            monitorWallpaper={monitorWallpaper}
            bedding={bedding}
            lightboxImages={lightboxImages}
            onClickMonitor={() => {
              if (!isFurnitureClickSuppressed()) onClickMonitor();
            }}
            onClickBed={() => {
              if (!isFurnitureClickSuppressed()) onClickBed();
            }}
            onClickLightbox={(idx) => {
              if (!isFurnitureClickSuppressed()) onClickLightbox(idx);
            }}
          />

          {placedItems.map((item) => {
            const asset = assetMap.get(item.assetId);
            if (!asset) return null;
            return (
              <PlacedGoods3D
                key={item.id}
                item={item}
                asset={asset}
                isSelected={item.id === selectedItemId}
                onSelect={onSelectItem}
                onUpdate={onUpdatePlacedItem}
                onDragStateChange={handleGoodsDragStateChange}
              />
            );
          })}

          {qualityTier === 'high' && (
            <EffectComposer enableNormalPass multisampling={0} stencilBuffer>
              <SSAO
                worldDistanceThreshold={0.9}
                worldDistanceFalloff={0.35}
                worldProximityThreshold={0.5}
                worldProximityFalloff={0.2}
                samples={8}
                rings={3}
                radius={0.16}
                intensity={1.55}
                luminanceInfluence={0.5}
              />
              <Bloom
                mipmapBlur
                luminanceThreshold={1.15}
                intensity={0.35}
              />
            </EffectComposer>
          )}

          <SceneBridge
            allow360Orbit={allow360Orbit}
            isDraggingGoods={isDraggingGoods}
            selectedItem={selectedItem}
            assetMap={assetMap}
            containerSize={containerSize}
            onProjectSelected={setToolbarScreenPos}
            bridgeRef={bridgeRef}
          />
        </Canvas>

        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F8F8FA]/90 p-6 backdrop-blur-sm">
            <div className="max-w-xs rounded-2xl border border-[#ECECEF] bg-white p-5 text-center shadow-lg">
              <p className="text-sm font-semibold text-[#18181B]">
                3D 渲染画面已暂停
              </p>
              <p className="mt-1.5 text-xs text-[#71717A]">
                WebGL 上下文已释放，房间与谷子数据已保留。
              </p>
              <button
                type="button"
                onClick={() => {
                  setContextLost(false);
                  setCanvasEpoch((n) => n + 1);
                }}
                className="mt-4 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
              >
                恢复画面
              </button>
            </div>
          </div>
        )}

        {/* Selected 3D Goods Floating Quick Edit Toolbar */}
        {!isDraggingGoods && selectedItem && toolbarScreenPos && (
          <FloatingToolbar3D
            item={selectedItem}
            assetType={assetMap.get(selectedItem.assetId)?.type}
            screenX={toolbarScreenPos.x}
            screenY={toolbarScreenPos.y}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            onInspect={() => onInspectItem(selectedItem)}
            onScale={(d) => onScalePlacedItem(selectedItem.id, d)}
            onSetScale={(nextScale) =>
              onUpdatePlacedItem(selectedItem.id, { scale: nextScale })
            }
            onRotate={(r) => onRotatePlacedItem(selectedItem.id, r)}
            onCycleSurface={() => onCyclePlacedSurface(selectedItem.id)}
            onToggleTilt={() => onToggleCushionTilt(selectedItem.id)}
            onFlipX={() => onToggleFlipX(selectedItem.id)}
            onDuplicate={() => onDuplicatePlacedItem(selectedItem.id)}
            onRemove={() => onRemovePlacedItem(selectedItem.id)}
          />
        )}

        {/* Bottom-right Viewport Controls */}
        {!isCompact && (
          <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex items-center gap-0.5 rounded-xl border border-black/5 bg-white/85 px-1.5 py-1 shadow-[0_2px_12px_rgba(0,0,0,0.06)] backdrop-blur-md">
            <button
              type="button"
              onClick={onToggle360Orbit}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                allow360Orbit
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-black/5 hover:text-[#18181B]'
              }`}
              title="切换 360° 环绕观察"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{allow360Orbit ? '360° 环绕' : '等轴锁定'}</span>
            </button>

            <div className="mx-0.5 h-3.5 w-px bg-black/10" />

            <button
              type="button"
              onClick={() => bridgeRef.current?.resetCamera()}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#52525B] transition hover:bg-black/5 hover:text-[#18181B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>复位视角</span>
            </button>
          </div>
        )}
      </div>
    );
  }
);
