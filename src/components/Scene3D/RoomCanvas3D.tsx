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
import type { EffectComposer } from 'postprocessing';
import { RoomEffects } from './RoomEffects';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Compass, RotateCcw } from 'lucide-react';
import {
  AtmosphereMode,
  BeddingConfig,
  GoodsAsset,
  OutdoorSceneId,
  PlacedGoodsItem,
  RoomStyleId,
  WallpaperExportOptions,
} from '../../types/room';
import { CAM_FOV, GOLDEN_CAM_POS } from '../../constants/roomConfig';
import { ROOM_STYLES } from '../../constants/roomStyles';
import { checkWebGL2Support, computeSafeDpr } from '../../utils/webglCompat';
import { RoomShell3D } from './RoomShell3D';
import { OutdoorScenery3D } from './OutdoorScenery3D';
import { RoomFurniture3D } from './RoomFurniture3D';
import { RoomLighting3D } from './RoomLighting3D';
import { PlacedGoods3D } from './PlacedGoods3D';
import { pickSurface, type DropPoint } from '../../three/placement';
import { Layout } from './FurnitureUnit';
import { frameRoom, frameZone } from '../../three/framing';
import { identifyAnchor, renderedItem } from '../../three/layout';
import type { CameraShot, Decor, FurnitureId, FurniturePose } from '../../types/room';
import { FloatingToolbar3D } from './FloatingToolbar3D';

export interface RoomCanvas3DHandle {
  focus: (shot: CameraShot) => void;
  locate: (id: string) => void;
  resetCamera: () => void;
  captureWallpaper: (options: WallpaperExportOptions, previewOnly?: boolean) => Promise<string>;
}

interface SceneBridgeProps {
  decor: Decor;
  placedItems: PlacedGoodsItem[];
  composer: React.RefObject<EffectComposer>;
  allow360Orbit: boolean;
  isDraggingGoods: boolean;
  selectedItem: PlacedGoodsItem | null;
  assetMap: Map<string, GoodsAsset>;
  containerSize: { width: number; height: number };
  onProjectSelected: (pos: { x: number; y: number } | null) => void;
  bridgeRef: React.MutableRefObject<{
    focus: (shot: CameraShot) => void;
    locate: (id: string) => void;
    resetCamera: () => void;
    captureWallpaper: (options: WallpaperExportOptions, previewOnly?: boolean) => Promise<string>;
    raycastPlacement: (ndcX: number, ndcY: number, asset?: GoodsAsset) => DropPoint | null;
  } | null>;
}

const SceneBridge: React.FC<SceneBridgeProps> = ({
  decor,
  placedItems,
  composer,
  assetMap,
  allow360Orbit,
  isDraggingGoods,
  selectedItem,
  containerSize,
  onProjectSelected,
  bridgeRef,
}) => {
  const { gl, scene, camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const lastScreenRef = useRef<string>('');

  const activeShot = useRef<CameraShot>('home');
  const located = useRef<string>();
  const state = useRef({ placedItems, decor });
  state.current = { placedItems, decor };
  const frame = useCallback(
    (shot: CameraShot, itemId?: string) => {
      const cam = camera as THREE.PerspectiveCamera;
      const controls = controlsRef.current;
      if (!controls) return;
      const { decor, placedItems } = state.current;
      const item = placedItems.find((it) => it.id === itemId);
      activeShot.current = shot;
      located.current = item?.id;
      const point = item
        ? new THREE.Vector3(...renderedItem(item, decor).position).add(
            new THREE.Vector3(0, item.surface === 'horizontal' ? 0.11 : 0, 0),
          )
        : undefined;
      const aspect = size.width / Math.max(1, size.height);
      cam.aspect = aspect;
      const target = shot === 'home' ? frameRoom(cam, aspect) : frameZone(cam, shot, decor, point);
      controls.target.copy(target);
      controls.update();
    },
    [camera, size.width, size.height],
  );
  useEffect(() => {
    frame(activeShot.current, located.current);
  }, [frame]);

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
      selectedItem.position[2],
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
      resetCamera: () => frame('home'),
      focus: frame,
      locate: (id) => {
        const item = state.current.placedItems.find((it) => it.id === id);
        if (!item) return;
        const unit = identifyAnchor(item);
        frame(
          item.surface === 'wall-left' || unit === 'desk'
            ? 'desk'
            : unit === 'bed' || item.position[0] > 0.6
              ? 'bed'
              : 'cabinet',
          id,
        );
      },
      raycastPlacement: (x, y, asset) =>
        asset
          ? pickSurface(
              scene,
              camera,
              new THREE.Vector2(x, y),
              state.current.decor,
              asset,
              state.current.placedItems,
              assetMap,
            )
          : null,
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
        const prevZoom = persp.zoom;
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
            frameRoom(persp, targetW / targetH, preset === 'desktop-16x9' ? options.rightOffset : 0);
          } else {
            persp.clearViewOffset();
            persp.aspect = targetW / targetH;
            if (preset === 'desktop-16x9' && options.rightOffset > 0)
              persp.setViewOffset(
                targetW,
                targetH,
                -Math.round(targetW * options.rightOffset),
                0,
                targetW,
                targetH,
              );
            persp.updateProjectionMatrix();
          }

          // Render with transparent background for clean Morandi studio backdrop compositing
          scene.background = null;
          gl.setPixelRatio(1);
          gl.setSize(targetW, targetH, false);
          if (composer.current) {
            composer.current.setSize(targetW, targetH, false);
            composer.current.render(0);
          } else gl.render(scene, persp);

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
            targetW * 0.85,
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
          persp.zoom = prevZoom;
          persp.updateProjectionMatrix();
          gl.setPixelRatio(prevDpr);
          gl.setSize(prevSize.x, prevSize.y, false);
          if (composer.current) {
            composer.current.setSize(prevSize.x, prevSize.y, false);
            composer.current.render(0);
          } else gl.render(scene, persp);
        }

        return dataUrl;
      },
    };
  }, [bridgeRef, camera, gl, scene, frame, composer, assetMap]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingGoods}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.2}
      maxDistance={38}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minAzimuthAngle={allow360Orbit ? -Infinity : 0.06}
      maxAzimuthAngle={allow360Orbit ? Infinity : Math.PI / 2 - 0.06}
    />
  );
};

interface RoomCanvas3DProps {
  decor: Decor;
  editingFurniture: FurnitureId | null;
  onFurnitureChange: (id: FurnitureId, pose: FurniturePose) => void;
  onBeginEdit: () => void;
  onEndEdit: () => void;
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
  onDropGoodsAsset: (assetId: string, placement?: DropPoint) => void;
}

export const RoomCanvas3D = forwardRef<RoomCanvas3DHandle, RoomCanvas3DProps>(
  (
    {
      decor,
      editingFurniture,
      onFurnitureChange,
      onBeginEdit,
      onEndEdit,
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
    ref,
  ) => {
    const composer = useRef<EffectComposer>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const bridgeRef = useRef<SceneBridgeProps['bridgeRef']['current']>(null);

    const [containerSize, setContainerSize] = useState({ width: 1000, height: 640 });
    const [isDraggingGoods, setIsDraggingGoods] = useState(false);
    const isDraggingGoodsRef = useRef(false);
    const lastGoodsInteractionEndRef = useRef(0);
    const [webglSupported] = useState(() => checkWebGL2Support());

    const handleGoodsDragStateChange = useCallback(
      (dragging: boolean) => {
        if (isDraggingGoodsRef.current !== dragging) {
          if (dragging) onBeginEdit();
          else onEndEdit();
        }
        isDraggingGoodsRef.current = dragging;
        setIsDraggingGoods(dragging);
        if (!dragging) {
          lastGoodsInteractionEndRef.current = performance.now();
        }
      },
      [onBeginEdit, onEndEdit],
    );

    const isFurnitureClickSuppressed = useCallback(
      () => isDraggingGoodsRef.current || performance.now() - lastGoodsInteractionEndRef.current < 400,
      [],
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
      [containerSize.width, containerSize.height, qualityTier],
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
        focus: (shot) => bridgeRef.current?.focus(shot),
        locate: (id) => bridgeRef.current?.locate(id),
        resetCamera: () => bridgeRef.current?.resetCamera(),
        captureWallpaper: async (options, previewOnly) => {
          if (!bridgeRef.current) return '';
          return bridgeRef.current.captureWallpaper(options, previewOnly);
        },
      }),
      [],
    );

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = document.activeElement?.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || paused || editingFurniture) return;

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
    }, [
      paused,
      editingFurniture,
      selectedItemId,
      onRemovePlacedItem,
      onSelectItem,
      onDuplicatePlacedItem,
    ]);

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
      [assetMap, onDropGoodsAsset],
    );

    const selectedItem = useMemo(
      () => placedItems.find((it) => it.id === selectedItemId) ?? null,
      [placedItems, selectedItemId],
    );

    const backdrop =
      atmosphere === 'night'
        ? ['#353852', '#10162a']
        : atmosphere === 'sunset'
          ? ['#ffe0bf', '#b28383']
          : roomStyle === 'cyber'
            ? ['#46466c', '#1c1f33']
            : [theme.wallpaperBgTop, '#f5f1eb'];
    const background = 'radial-gradient(ellipse at 53% 50%, ' + backdrop[0] + ', ' + backdrop[1] + ')';
    if (!webglSupported) {
      return (
        <div className="flex h-full w-full flex-1 items-center justify-center bg-[#F8F8FA] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#ECECEF] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#18181B]">当前设备暂不支持 WebGL 2 3D 渲染</h2>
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
        style={{ background }}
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
              false,
            );
            canvas.addEventListener(
              'webglcontextrestored',
              () => {
                setContextLost(false);
              },
              false,
            );
          }}
          onPointerMissed={() => onSelectItem(null)}
        >
          <Layout.Provider
            value={{
              decor,
              placedItems,
              assetMap,
              editingFurniture,
              onFurnitureChange,
              onDrag: handleGoodsDragStateChange,
            }}
          >
            <RoomLighting3D
              decor={decor}
              items={placedItems}
              high={qualityTier === 'high'}
              atmosphere={atmosphere}
              theme={theme}
              outdoorScene={outdoorScene}
            />

            <RoomShell3D theme={theme} decor={decor} atmosphere={atmosphere} />

            <OutdoorScenery3D sceneId={outdoorScene} atmosphere={atmosphere} />

            <RoomFurniture3D
              decor={decor}
              variants={decor.variants}
              theme={theme}
              atmosphere={atmosphere}
              monitorWallpaper={monitorWallpaper}
              bedding={bedding}
              lightboxImages={lightboxImages}
              onClickMonitor={() => {
                if (!editingFurniture && !isFurnitureClickSuppressed()) onClickMonitor();
              }}
              onClickBed={() => {
                if (!editingFurniture && !isFurnitureClickSuppressed()) onClickBed();
              }}
              onClickLightbox={(idx) => {
                if (!editingFurniture && !isFurnitureClickSuppressed()) onClickLightbox(idx);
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
          </Layout.Provider>
          {qualityTier === 'high' && <RoomEffects ref={composer} />}
          <SceneBridge
            decor={decor}
            placedItems={placedItems}
            composer={composer}
            allow360Orbit={allow360Orbit}
            isDraggingGoods={isDraggingGoods}
            selectedItem={selectedItem ? renderedItem(selectedItem, decor) : null}
            assetMap={assetMap}
            containerSize={containerSize}
            onProjectSelected={setToolbarScreenPos}
            bridgeRef={bridgeRef}
          />
        </Canvas>

        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F8F8FA]/90 p-6 backdrop-blur-sm">
            <div className="max-w-xs rounded-2xl border border-[#ECECEF] bg-white p-5 text-center shadow-lg">
              <p className="text-sm font-semibold text-[#18181B]">3D 渲染画面已暂停</p>
              <p className="mt-1.5 text-xs text-[#71717A]">WebGL 上下文已释放，房间与谷子数据已保留。</p>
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
        {!editingFurniture && !isDraggingGoods && selectedItem && toolbarScreenPos && (
          <FloatingToolbar3D
            item={selectedItem}
            assetType={assetMap.get(selectedItem.assetId)?.type}
            screenX={toolbarScreenPos.x}
            screenY={toolbarScreenPos.y}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            onInspect={() => onInspectItem(selectedItem)}
            onScale={(d) => onScalePlacedItem(selectedItem.id, d)}
            onSetScale={(nextScale) => onUpdatePlacedItem(selectedItem.id, { scale: nextScale })}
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
  },
);
