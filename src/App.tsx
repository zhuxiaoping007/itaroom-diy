import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleAlert,
  Check,
  BedDouble,
  Compass,
  Gauge,
  House,
  LampDesk,
  RotateCcw,
  Rows3,
} from 'lucide-react';
import { moveFurniture } from './three/layout';
import { RoomSlots } from './components/Studio/RoomSlots';
import './components/Studio/Studio.css';
import { useRoomStore } from './hooks/useRoomStore';
import { useXhsWindowInfo } from './hooks/useXhsWindowInfo';
import { TopNavBar } from './components/TopNavBar';
import { SidebarContainer, type StudioTool } from './components/Sidebar/SidebarContainer';
import { RoomCanvas3D, RoomCanvas3DHandle } from './components/Scene3D/RoomCanvas3D';
import { GoodsInspectorModal } from './components/Scene3D/GoodsInspectorModal';
import { WallpaperPlayerView } from './components/Scene3D/WallpaperPlayerView';
import { MonitorWallpaperModal } from './components/Modals/MonitorWallpaperModal';
import { BeddingModal } from './components/Modals/BeddingModal';
import { ExportModal } from './components/Modals/ExportModal';
import { ConfirmResetModal } from './components/Modals/ConfirmResetModal';
import { ROOM_STYLES } from './constants/roomStyles';
import { triggerHaptic } from './utils/xhsBridge';
import { downloadPngDataUrl, exportInteractiveWallpaperHtml } from '@platform/desktopExport';
import {
  CameraShot,
  FurnitureId,
  FurniturePose,
  InteractiveWallpaperPayload,
  PlacementSurface,
  WallpaperExportOptions,
} from './types/room';

function formatTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
    now.getHours(),
  )}${pad(now.getMinutes())}`;
}

type ImagePickerTarget = { kind: 'monitor' } | { kind: 'lightbox'; index: 0 | 1 } | null;

const shots = [
  ['home', '全屋', House],
  ['desk', '书桌', LampDesk],
  ['cabinet', '痛柜', Rows3],
  ['bed', '床边', BedDouble],
] as const;

export const App: React.FC = () => {
  const store = useRoomStore();
  const { isCompactLayout, isLandscape, toggleOrientation } = useXhsWindowInfo();
  const canvasRef = useRef<RoomCanvas3DHandle | null>(null);

  const [qualityTier, setQualityTier] = useState<'smooth' | 'high'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 'smooth' : 'high',
  );
  const [currentShot, setCurrentShot] = useState<CameraShot | null>('home');
  const [activeTool, setActiveTool] = useState<StudioTool | null>(isCompactLayout ? null : 'decor');
  const [furniture, setFurniture] = useState<FurnitureId>('desk');
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [roomKey, setRoomKey] = useState(0);
  const [imagePickerTarget, setImagePickerTarget] = useState<ImagePickerTarget>(null);
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);
  const [desktopPreviewOpen, setDesktopPreviewOpen] = useState(false);
  const [beddingModalOpen, setBeddingModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pageVisible, setPageVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
  );
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onVisibilityChange = () => {
      setPageVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  const handleRenderPreview = useCallback(async (options: WallpaperExportOptions) => {
    if (!canvasRef.current) return '';
    return canvasRef.current.captureWallpaper(options, true);
  }, []);

  const handleCaptureFullImage = useCallback(async (options: WallpaperExportOptions) => {
    if (!canvasRef.current) return '';
    return canvasRef.current.captureWallpaper(options, false);
  }, []);

  const buildInteractivePayload = useCallback(
    (exportOptions: WallpaperExportOptions): InteractiveWallpaperPayload => {
      const usedAssetIds = new Set(store.placedItems.map((it) => it.assetId));
      const usedAssets = store.goodsBox.filter((a) => usedAssetIds.has(a.id));
      return {
        roomState: {
          decor: store.decor,
          placedItems: store.placedItems,
          atmosphere: store.atmosphere,
          roomStyle: store.roomStyle,
          outdoorScene: store.outdoorScene,
          monitorWallpaper: store.monitorWallpaper,
          bedding: store.bedding,
          lightboxImages: store.lightboxImages,
        },
        assets: usedAssets,
        exportOptions,
      };
    },
    [store],
  );

  const handleExportWebPng = useCallback(
    async (options: WallpaperExportOptions) => {
      if (!__WEB_BUILD__ || !canvasRef.current) return;
      try {
        const dataUrl = await canvasRef.current.captureWallpaper(options, false);
        if (!dataUrl.startsWith('data:image/png;base64,')) throw new Error('PNG 渲染失败');
        // Read the actual IHDR size without decoding a second full-resolution bitmap.
        const start = dataUrl.indexOf(',') + 1;
        const bytes = Uint8Array.from(atob(dataUrl.slice(start, start + 32)), (c) => c.charCodeAt(0));
        const header = new DataView(bytes.buffer);
        const width = header.getUint32(16);
        const height = header.getUint32(20);
        downloadPngDataUrl(dataUrl, `itaroom-3d-wallpaper-${width}x${height}-${formatTimestamp()}.png`);
        showToast(`已导出 ${width}×${height} PNG 壁纸`);
      } catch {
        showToast('导出 PNG 失败，请降低分辨率后重试。');
      }
    },
    [showToast],
  );

  const handleExportWebHtml = useCallback(
    async (options: WallpaperExportOptions) => {
      if (!__WEB_BUILD__) return;
      try {
        await exportInteractiveWallpaperHtml(buildInteractivePayload(options));
        showToast('已导出可交互动态桌面壁纸 (.html)！');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '导出交互式 HTML 失败');
      }
    },
    [buildInteractivePayload, showToast],
  );

  const handleDropGoodsAsset = useCallback(
    (assetId: string, placement?: { position: [number, number, number]; surface: PlacementSurface }) => {
      const asset = store.assetMap.get(assetId);
      if (asset && store.placeGoodsInRoom(asset, placement)) {
        triggerHaptic('light');
        showToast(`已将「${asset.name}」吸附摆入 3D 房间`);
      }
    },
    [store, showToast],
  );

  const desktopPreviewPayload = useMemo<InteractiveWallpaperPayload>(() => {
    const theme = ROOM_STYLES[store.roomStyle];
    const bgTop =
      store.atmosphere === 'night'
        ? '#242A40'
        : store.atmosphere === 'sunset'
          ? '#D4BCA6'
          : theme.wallpaperBgTop;
    const bgBottom =
      store.atmosphere === 'night'
        ? '#131726'
        : store.atmosphere === 'sunset'
          ? '#A68872'
          : theme.wallpaperBgBottom;
    return buildInteractivePayload({
      preset: isCompactLayout ? 'xhs-3x4' : 'desktop-16x9',
      resolution: '2k',
      bgColorTop: bgTop,
      bgColorBottom: bgBottom,
      rightOffset: isCompactLayout ? 0 : 0.14,
      useGoldenAngle: true,
    });
  }, [store.roomStyle, store.atmosphere, isCompactLayout, buildInteractivePayload]);

  const inspectedAsset = inspectedAssetId ? (store.assetMap.get(inspectedAssetId) ?? null) : null;

  const isOverlayCoveringMainCanvas = !pageVisible || Boolean(inspectedAsset) || desktopPreviewOpen;

  const editingBlocked =
    isOverlayCoveringMainCanvas ||
    slotsOpen ||
    resetModalOpen ||
    exportModalOpen ||
    beddingModalOpen ||
    !!imagePickerTarget;
  const openTool = (tool: StudioTool | null) => {
    if (tool === 'furniture') store.setSelectedItemId(null);
    setActiveTool(tool);
  };
  const changeFurniture = (id: FurnitureId, pose: FurniturePose) => {
    store.setDecor(moveFurniture(store.decor, id, pose));
  };
  const focus = (shot: CameraShot) => {
    store.setSelectedItemId(null);
    setCurrentShot(shot);
    canvasRef.current?.focus(shot);
  };
  const afterRoomChange = () => {
    setRoomKey((key) => key + 1);
    openTool(isCompactLayout ? null : 'decor');
    focus('home');
  };
  const toggleQuality = () => {
    const next = qualityTier === 'smooth' ? 'high' : 'smooth';
    setQualityTier(next);
    showToast(next === 'high' ? '已切换为精致光影' : '已切换为流畅省电');
  };

  useEffect(() => {
    if (editingBlocked) return;
    const keydown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,textarea,select,[contenteditable],dialog'))
      )
        return;
      if (event.key === 'Escape') {
        if (!store.selectedItemId) setActiveTool(null);
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      if (event.shiftKey || key === 'y') store.redo();
      else store.undo();
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [editingBlocked, store.selectedItemId, store.undo, store.redo]);

  const viewControls = (
    <nav className="studio-view" aria-label="视角设置">
      <button
        title="切换 360° 环绕"
        aria-label="360° 环绕"
        aria-pressed={store.allow360Orbit}
        onClick={() => store.setAllow360Orbit((value) => !value)}
      >
        <Compass />
        <span>{store.allow360Orbit ? '360° 环绕' : '等轴锁定'}</span>
      </button>
      <button title="复位视角" aria-label="复位视角" onClick={() => focus('home')}>
        <RotateCcw />
        <span>复位视角</span>
      </button>
      {isCompactLayout && (
        <button
          className="mobile-quality"
          title="切换画质"
          aria-label="切换画质"
          aria-pressed={qualityTier === 'high'}
          onClick={toggleQuality}
        >
          <Gauge />
          <span>{qualityTier === 'high' ? '精致' : '流畅'}</span>
        </button>
      )}
    </nav>
  );
  if (!store.isHydrated)
    return (
      <div className="studio-loading" role="status">
        正在打开房间…
      </div>
    );

  return (
    <div
      className="studio-shell"
      data-style={store.roomStyle}
      data-atmosphere={store.atmosphere}
      data-open={Boolean(activeTool)}
    >
      <div aria-hidden="true" className="studio-sky">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <TopNavBar
        mobileView={isCompactLayout ? viewControls : undefined}
        isLandscape={isLandscape}
        onToggleOrientation={toggleOrientation}
        atmosphere={store.atmosphere}
        qualityTier={qualityTier}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        onUndo={store.undo}
        onRedo={store.redo}
        onChangeAtmosphere={store.setAtmosphere}
        onToggleQualityTier={toggleQuality}
        onOpenDesktopPreview={() => setDesktopPreviewOpen(true)}
        onOpenSlots={() => setSlotsOpen(true)}
        onOpenExport={() => setExportModalOpen(true)}
      />

      {store.storageNotice && (
        <div className="z-20 flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/95 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
          <span className="truncate">{store.storageNotice}</span>
          <button
            type="button"
            onClick={store.dismissStorageNotice}
            className="shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-amber-700 hover:bg-amber-100"
          >
            知道了
          </button>
        </div>
      )}

      <main className="studio-main">
        <SidebarContainer
          key={roomKey}
          store={store}
          active={activeTool}
          isCompact={isCompactLayout}
          onOpen={openTool}
          furniture={furniture}
          onSelect={setFurniture}
          onChange={changeFurniture}
          onBedding={() => setBeddingModalOpen(true)}
          onReset={() => setResetModalOpen(true)}
          onLocate={(id) => {
            store.setSelectedItemId(id);
            setCurrentShot(null);
            canvasRef.current?.locate(id);
          }}
          onToast={showToast}
        />
        <div className="studio-viewport">
          <RoomCanvas3D
            decor={store.decor}
            editingFurniture={activeTool === 'furniture' && !editingBlocked ? furniture : null}
            onFurnitureChange={changeFurniture}
            onBeginEdit={store.beginEdit}
            onEndEdit={store.endEdit}
            ref={canvasRef}
            atmosphere={store.atmosphere}
            roomStyle={store.roomStyle}
            outdoorScene={store.outdoorScene}
            allow360Orbit={store.allow360Orbit}
            qualityTier={qualityTier}
            onCameraMove={() => setCurrentShot(null)}
            onBlank={() => {
              if (isCompactLayout && activeTool && !store.selectedItemId) openTool(null);
            }}
            paused={editingBlocked}
            monitorWallpaper={store.monitorWallpaper}
            bedding={store.bedding}
            lightboxImages={store.lightboxImages}
            placedItems={store.placedItems}
            assetMap={store.assetMap}
            selectedItemId={store.selectedItemId}
            onSelectItem={store.setSelectedItemId}
            onInspectItem={(it) => setInspectedAssetId(it.assetId)}
            onUpdatePlacedItem={store.updatePlacedItem}
            onScalePlacedItem={store.scalePlacedItem}
            onRotatePlacedItem={store.rotatePlacedItem}
            onCyclePlacedSurface={store.cyclePlacedSurface}
            onToggleCushionTilt={store.toggleCushionTilt}
            onToggleFlipX={store.toggleFlipX}
            onDuplicatePlacedItem={store.duplicatePlacedItem}
            onRemovePlacedItem={store.removePlacedItem}
            onClickMonitor={() => setImagePickerTarget({ kind: 'monitor' })}
            onClickBed={() => setBeddingModalOpen(true)}
            onClickLightbox={(index) => setImagePickerTarget({ kind: 'lightbox', index })}
            onDropGoodsAsset={handleDropGoodsAsset}
          />
          <nav className="studio-shots" aria-label="快捷机位">
            {shots.map(([id, label, Icon]) => (
              <button key={id} aria-pressed={currentShot === id} onClick={() => focus(id)}>
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          {!isCompactLayout && viewControls}
        </div>
        {toastMsg && (
          <div className="studio-toast" role="status">
            {/失败|无法|没有|不足|找不到/.test(toastMsg) ? <CircleAlert /> : <Check />}
            {toastMsg}
          </div>
        )}
      </main>

      {slotsOpen && (
        <RoomSlots
          store={store}
          onClose={() => setSlotsOpen(false)}
          onToast={showToast}
          onLoaded={afterRoomChange}
        />
      )}

      {/* 3D Close-Up Playable Inspector Overlay */}
      <GoodsInspectorModal asset={inspectedAsset} onClose={() => setInspectedAssetId(null)} />

      {/* Fullscreen Playable Preview Mode */}
      {desktopPreviewOpen && (
        <WallpaperPlayerView
          payload={desktopPreviewPayload}
          onExitPreview={() => setDesktopPreviewOpen(false)}
        />
      )}

      <MonitorWallpaperModal
        isOpen={imagePickerTarget !== null}
        title={imagePickerTarget?.kind === 'lightbox' ? '更换痛柜发光灯箱插画' : '更换电脑显示器壁纸'}
        previewAspect={imagePickerTarget?.kind === 'lightbox' ? 'square' : 'video'}
        onSelectWallpaper={(url) => {
          if (imagePickerTarget?.kind === 'lightbox') {
            store.setLightboxImage(imagePickerTarget.index, url);
            showToast(`展示柜发光画框 #${imagePickerTarget.index + 1} 已更换`);
          } else {
            store.setMonitorWallpaper(url);
            showToast('显示器桌面壁纸已更换');
          }
        }}
        onClose={() => setImagePickerTarget(null)}
      />

      <BeddingModal
        isOpen={beddingModalOpen}
        bedding={store.bedding}
        goodsBox={store.goodsBox}
        onChangeBedding={store.setBedding}
        onClose={() => setBeddingModalOpen(false)}
      />

      <ExportModal
        isOpen={exportModalOpen}
        roomStyle={store.roomStyle}
        atmosphere={store.atmosphere}
        placedCount={store.placedItems.length}
        onRenderPreview={handleRenderPreview}
        onCaptureFullImage={handleCaptureFullImage}
        onExportWebPng={handleExportWebPng}
        onExportWebHtml={handleExportWebHtml}
        onToast={showToast}
        onClose={() => setExportModalOpen(false)}
      />

      <ConfirmResetModal
        isOpen={resetModalOpen}
        onRestoreDemoRoom={async (harbor) => {
          await store.restoreAnimeDemoRoom(harbor);
          afterRoomChange();
          showToast(harbor ? '已换上月湾猫舍收藏' : '已恢复日漫混搭陈列');
        }}
        onResetRoomOnly={async () => {
          await store.resetRoomOnly();
          afterRoomChange();
          showToast('已重置 3D 房间摆放与风格设置');
        }}
        onResetAll={async () => {
          if (!(await store.resetAll())) throw new Error('清空失败');
          afterRoomChange();
          showToast('已清空全部房间与谷子盒数据');
        }}
        onClose={() => setResetModalOpen(false)}
      />
    </div>
  );
};

export default App;
