import React, { useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, SSAO } from '@react-three/postprocessing';
import * as THREE from 'three';
import { ArrowLeft } from 'lucide-react';
import { InteractiveWallpaperPayload } from '../../types/room';
import {
  CAM_FOV,
  GOLDEN_CAM_POS,
  GOLDEN_CAM_TARGET,
} from '../../constants/roomConfig';
import { ROOM_STYLES } from '../../constants/roomStyles';
import { computeSafeDpr } from '../../utils/webglCompat';
import { RoomShell3D } from './RoomShell3D';
import { OutdoorScenery3D } from './OutdoorScenery3D';
import { RoomFurniture3D } from './RoomFurniture3D';
import { RoomLighting3D } from './RoomLighting3D';
import { PlacedGoods3D } from './PlacedGoods3D';
import { GoodsInspectorModal } from './GoodsInspectorModal';

interface WallpaperPlayerViewProps {
  payload: InteractiveWallpaperPayload;
  onExitPreview?: () => void;
}

const LockedCameraRig: React.FC<{ rightOffset: number }> = ({ rightOffset }) => {
  const { camera, size } = useThree();

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    persp.position.set(...GOLDEN_CAM_POS);
    persp.lookAt(...GOLDEN_CAM_TARGET);
    persp.aspect = size.width / Math.max(1, size.height);
    const shiftX = -Math.round(size.width * rightOffset);
    persp.setViewOffset(size.width, size.height, shiftX, 0, size.width, size.height);
    persp.updateProjectionMatrix();
    return () => {
      persp.clearViewOffset();
    };
  }, [camera, size.width, size.height, rightOffset]);

  // Subtle ambient camera micro-breathing (~0.015m) so the locked diorama feels alive
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    camera.position.x = GOLDEN_CAM_POS[0] + Math.sin(t * 0.45) * 0.018;
    camera.position.y = GOLDEN_CAM_POS[1] + Math.cos(t * 0.35) * 0.012;
    camera.lookAt(...GOLDEN_CAM_TARGET);
  });

  return null;
};

const noop = () => {};

/**
 * Full-screen locked 45° isometric interactive desktop wallpaper view:
 * - Zero camera rotation or editor chrome
 * - Room cleanly positioned on the right side of the 16:9 screen (leaving left space for desktop icons)
 * - Hovering any goods highlights it; clicking opens the 3D Close-Up Playable Inspector!
 */
export const WallpaperPlayerView: React.FC<WallpaperPlayerViewProps> = ({
  payload,
  onExitPreview,
}) => {
  const { roomState, assets, exportOptions } = payload;
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const dpr = useMemo(
    () =>
      typeof window !== 'undefined'
        ? computeSafeDpr(window.innerWidth, window.innerHeight, 'smooth')
        : 1.5,
    []
  );

  const theme = ROOM_STYLES[roomState.roomStyle] ?? ROOM_STYLES.wood;

  const assetMap = useMemo(
    () => new Map(assets.map((a) => [a.id, a])),
    [assets]
  );

  const inspectedAsset = inspectedAssetId
    ? assetMap.get(inspectedAssetId) ?? null
    : null;

  useEffect(() => {
    if (!onExitPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inspectedAssetId) {
        onExitPreview();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitPreview, inspectedAssetId]);

  const bgStyle: React.CSSProperties = {
    background: `radial-gradient(circle at 62% 50%, rgba(255,255,255,0.12) 0%, rgba(20,16,28,0.18) 100%), linear-gradient(135deg, ${exportOptions.bgColorTop} 0%, ${exportOptions.bgColorBottom} 100%)`,
  };

  return (
    <div
      style={bgStyle}
      className="fixed inset-0 z-40 h-screen w-screen overflow-hidden select-none"
    >
      <Canvas
        shadows
        frameloop={pageVisible && !inspectedAssetId ? 'always' : 'never'}
        dpr={dpr}
        camera={{
          position: GOLDEN_CAM_POS,
          fov: CAM_FOV,
          near: 0.08,
          far: 60,
        }}
        gl={{
          antialias: true,
          alpha: true,
          stencil: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: roomState.atmosphere === 'night' ? 0.96 : 1.05,
        }}
      >
        <LockedCameraRig rightOffset={exportOptions.rightOffset} />

        <RoomLighting3D
          atmosphere={roomState.atmosphere}
          theme={theme}
          outdoorScene={roomState.outdoorScene}
        />

        <RoomShell3D theme={theme} />

        <OutdoorScenery3D
          sceneId={roomState.outdoorScene}
          atmosphere={roomState.atmosphere}
        />

        <RoomFurniture3D
          theme={theme}
          atmosphere={roomState.atmosphere}
          monitorWallpaper={roomState.monitorWallpaper}
          bedding={roomState.bedding}
          lightboxImages={roomState.lightboxImages}
          onClickMonitor={noop}
          onClickBed={noop}
          onClickLightbox={noop}
        />

        {roomState.placedItems.map((item) => {
          const asset = assetMap.get(item.assetId);
          if (!asset) return null;
          return (
            <PlacedGoods3D
              key={item.id}
              item={item}
              asset={asset}
              isSelected={false}
              isPlayMode
              onSelect={noop}
              onInspect={(it) => setInspectedAssetId(it.assetId)}
              onUpdate={noop}
              onDragStateChange={noop}
            />
          );
        })}

        {typeof window !== 'undefined' && window.innerWidth >= 1024 && (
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
            <Bloom mipmapBlur luminanceThreshold={1.15} intensity={0.35} />
          </EffectComposer>
        )}
      </Canvas>

      {/* Subtle hint on left only in in-app preview mode (zero chrome in exported desktop HTML!) */}
      {onExitPreview && (
        <>
          <div
            style={{ top: 'calc(var(--xhs-top, 0px) + 12px)' }}
            className="pointer-events-none absolute left-4 max-w-[60vw] rounded-xl border border-white/20 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md sm:left-6 sm:px-3.5 sm:py-2 sm:text-xs"
          >
            <span>点击房间内谷子可放大把玩</span>
          </div>

          <button
            type="button"
            onClick={onExitPreview}
            style={{ top: 'calc(var(--xhs-top, 0px) + 12px)' }}
            className="absolute right-4 flex items-center gap-1.5 rounded-xl border border-black/5 bg-white/90 px-3.5 py-2 text-xs font-medium text-[#18181B] shadow-md backdrop-blur-md transition hover:bg-white sm:right-6 sm:px-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>退出赏玩</span>
          </button>
        </>
      )}

      <GoodsInspectorModal
        asset={inspectedAsset}
        onClose={() => setInspectedAssetId(null)}
      />
    </div>
  );
};
