import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BedDouble,
  Camera,
  Compass,
  Mountain,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
  X,
} from 'lucide-react';
import { useRoomStore } from './hooks/useRoomStore';
import { useXhsWindowInfo } from './hooks/useXhsWindowInfo';
import { TopNavBar } from './components/TopNavBar';
import { SidebarContainer } from './components/Sidebar/SidebarContainer';
import { GoodsWorkshop } from './components/Sidebar/GoodsWorkshop';
import { GoodsBox } from './components/Sidebar/GoodsBox';
import { RoomCanvas3D, RoomCanvas3DHandle } from './components/Scene3D/RoomCanvas3D';
import { GoodsInspectorModal } from './components/Scene3D/GoodsInspectorModal';
import { WallpaperPlayerView } from './components/Scene3D/WallpaperPlayerView';
import { MonitorWallpaperModal } from './components/Modals/MonitorWallpaperModal';
import { BeddingModal } from './components/Modals/BeddingModal';
import { ExportModal } from './components/Modals/ExportModal';
import { ConfirmResetModal } from './components/Modals/ConfirmResetModal';
import { OUTDOOR_SCENES, ROOM_STYLES } from './constants/roomStyles';
import { triggerHaptic } from './utils/xhsBridge';
import {
  downloadPngDataUrl,
  exportInteractiveWallpaperHtml,
} from '@platform/desktopExport';
import {
  InteractiveWallpaperPayload,
  PlacementSurface,
  WallpaperExportOptions,
} from './types/room';

function formatTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
    now.getHours()
  )}${pad(now.getMinutes())}`;
}

type ImagePickerTarget =
  | { kind: 'monitor' }
  | { kind: 'lightbox'; index: 0 | 1 }
  | null;

type MobileSheet = 'workshop' | 'box' | 'decor' | null;

const STYLE_LIST = Object.values(ROOM_STYLES);
const SCENE_LIST = Object.values(OUTDOOR_SCENES);

export const App: React.FC = () => {
  const store = useRoomStore();
  const { isCompactLayout } = useXhsWindowInfo();
  const canvasRef = useRef<RoomCanvas3DHandle | null>(null);

  const [qualityTier, setQualityTier] = useState<'smooth' | 'high'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 'smooth' : 'high'
  );
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>(null);
  const [imagePickerTarget, setImagePickerTarget] = useState<ImagePickerTarget>(null);
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);
  const [desktopPreviewOpen, setDesktopPreviewOpen] = useState(false);
  const [beddingModalOpen, setBeddingModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pageVisible, setPageVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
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
    [store]
  );

  const handleExportWebPng = useCallback(
    async (options: WallpaperExportOptions) => {
      if (!__WEB_BUILD__ || !canvasRef.current) return;
      const dataUrl = await canvasRef.current.captureWallpaper(options, false);
      if (!dataUrl) return;
      downloadPngDataUrl(
        dataUrl,
        `itaroom-3d-wallpaper-${options.resolution}-${formatTimestamp()}.png`
      );
      showToast(
        options.resolution === '4k'
          ? '已导出 4K (3840×2160) 3D 痛房桌面壁纸！'
          : '已导出 2K (2560×1440) 3D 痛房桌面壁纸！'
      );
    },
    [showToast]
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
    [buildInteractivePayload, showToast]
  );

  const handleDropGoodsAsset = useCallback(
    (
      assetId: string,
      placement?: { position: [number, number, number]; surface: PlacementSurface }
    ) => {
      const asset = store.assetMap.get(assetId);
      if (asset) {
        store.placeGoodsInRoom(asset, placement);
        triggerHaptic('light');
        showToast(`已将「${asset.name}」吸附摆入 3D 房间`);
      }
    },
    [store, showToast]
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

  const inspectedAsset = inspectedAssetId
    ? store.assetMap.get(inspectedAssetId) ?? null
    : null;

  const isOverlayCoveringMainCanvas =
    !pageVisible || Boolean(inspectedAsset) || desktopPreviewOpen;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F8F8FA] text-[#18181B]">
      <TopNavBar
        atmosphere={store.atmosphere}
        roomStyle={store.roomStyle}
        outdoorScene={store.outdoorScene}
        qualityTier={qualityTier}
        isCompact={isCompactLayout}
        onChangeAtmosphere={store.setAtmosphere}
        onChangeRoomStyle={store.setRoomStyle}
        onChangeOutdoorScene={store.setOutdoorScene}
        onToggleQualityTier={() => {
          setQualityTier((prev) => {
            const next = prev === 'smooth' ? 'high' : 'smooth';
            showToast(
              next === 'high'
                ? '已切换为精致光影档位'
                : '已切换为流畅省电档位'
            );
            return next;
          });
        }}
        onOpenDesktopPreview={() => setDesktopPreviewOpen(true)}
        onOpenBedding={() => setBeddingModalOpen(true)}
        onOpenReset={() => setResetModalOpen(true)}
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

      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {!isCompactLayout && (
          <SidebarContainer
            goodsBox={store.goodsBox}
            onAddGoodsAsset={store.addGoodsAsset}
            onPlaceGoods={(asset) => {
              store.placeGoodsInRoom(asset);
              triggerHaptic('light');
              showToast(`已将「${asset.name}」摆入 3D 房间`);
            }}
            onDeleteGoodsAsset={store.deleteGoodsAsset}
            onToast={showToast}
          />
        )}

        <RoomCanvas3D
          ref={canvasRef}
          atmosphere={store.atmosphere}
          roomStyle={store.roomStyle}
          outdoorScene={store.outdoorScene}
          allow360Orbit={store.allow360Orbit}
          qualityTier={qualityTier}
          isCompact={isCompactLayout}
          paused={isOverlayCoveringMainCanvas}
          onToggle360Orbit={() => store.setAllow360Orbit((v) => !v)}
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
          onClickLightbox={(index) =>
            setImagePickerTarget({ kind: 'lightbox', index })
          }
          onDropGoodsAsset={handleDropGoodsAsset}
        />

        {toastMsg && (
          <div
            style={{ top: isCompactLayout ? '48px' : '16px' }}
            className="pointer-events-none absolute left-1/2 z-40 flex max-w-[90vw] -translate-x-1/2 items-center rounded-xl bg-[#18181B]/90 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md sm:left-auto sm:right-5 sm:translate-x-0"
          >
            <span className="truncate">{toastMsg}</span>
          </div>
        )}
      </main>

      {/* Mobile Bottom Dock */}
      {isCompactLayout && (
        <nav className="xhs-safe-bottom z-30 shrink-0 border-t border-[#ECECEF] bg-white/95 px-2.5 py-2 backdrop-blur-md">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() =>
                setMobileSheet((s) => (s === 'workshop' ? null : 'workshop'))
              }
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                mobileSheet === 'workshop'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-[#F1F2F6]'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              <span>制作谷子</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileSheet((s) => (s === 'box' ? null : 'box'))}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                mobileSheet === 'box'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-[#F1F2F6]'
              }`}
            >
              <div className="relative">
                <Archive className="h-4 w-4" />
                {store.goodsBox.length > 0 && (
                  <span
                    className={`absolute -right-2.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-medium tabular-nums ${
                      mobileSheet === 'box'
                        ? 'bg-white text-[#18181B]'
                        : 'bg-[#18181B] text-white'
                    }`}
                  >
                    {store.goodsBox.length}
                  </span>
                )}
              </div>
              <span>谷子盒</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setMobileSheet((s) => (s === 'decor' ? null : 'decor'))
              }
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                mobileSheet === 'decor'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-[#F1F2F6]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>装潢视角</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileSheet(null);
                setExportModalOpen(true);
              }}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl bg-[#18181B] py-1.5 text-[11px] font-medium text-white active:scale-[0.98]"
            >
              <Camera className="h-4 w-4" />
              <span>晒图笔记</span>
            </button>
          </div>
        </nav>
      )}

      {/* Mobile Bottom Sheet Drawer */}
      {isCompactLayout && mobileSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/35 backdrop-blur-[2px]"
          onClick={() => setMobileSheet(null)}
        >
          <div
            className="xhs-safe-bottom flex h-[78vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#ECECEF] bg-[#F8F8FA] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#ECECEF] bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                {mobileSheet === 'workshop' && (
                  <span className="text-sm font-semibold text-[#18181B]">
                    制作谷子
                  </span>
                )}
                {mobileSheet === 'box' && (
                  <span className="text-sm font-semibold text-[#18181B]">
                    我的谷子盒
                    {store.goodsBox.length > 0 ? ` (${store.goodsBox.length})` : ''}
                  </span>
                )}
                {mobileSheet === 'decor' && (
                  <span className="text-sm font-semibold text-[#18181B]">
                    装潢与视角
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileSheet(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F1F2F6] hover:text-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mobileSheet === 'workshop' ? (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <GoodsWorkshop
                  onSaveToBox={(asset) => {
                    const saved = store.addGoodsAsset(asset);
                    triggerHaptic('light');
                    showToast(`「${saved.name}」已存入谷子盒`);
                  }}
                  onCreateAndPlace={(asset) => {
                    const saved = store.addGoodsAsset(asset);
                    store.placeGoodsInRoom(saved);
                    triggerHaptic('medium');
                    setMobileSheet(null);
                    showToast(`「${saved.name}」已摆入房间`);
                  }}
                />
              </div>
            ) : (
              <div className="pastel-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
                {mobileSheet === 'box' && (
                  <GoodsBox
                    items={store.goodsBox}
                    onPlace={(asset) => {
                      store.placeGoodsInRoom(asset);
                      triggerHaptic('light');
                      setMobileSheet(null);
                      showToast(`已将「${asset.name}」摆入 3D 房间`);
                    }}
                    onDelete={(id) => {
                      store.deleteGoodsAsset(id);
                      showToast('已从谷子盒移除');
                    }}
                    onSwitchToWorkshop={() => setMobileSheet('workshop')}
                  />
                )}

                {mobileSheet === 'decor' && (
                  <div className="space-y-4 pb-3">
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#71717A]">
                        <Palette className="h-3.5 w-3.5" />
                        <span>房间风格</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {STYLE_LIST.map((st) => {
                          const active = store.roomStyle === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => store.setRoomStyle(st.id)}
                              className={`rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                                active
                                  ? 'bg-[#18181B] text-white'
                                  : 'bg-[#F1F2F6] text-[#52525B] hover:text-[#18181B]'
                              }`}
                            >
                              {st.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#71717A]">
                        <Mountain className="h-3.5 w-3.5" />
                        <span>窗外景色</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SCENE_LIST.map((sc) => {
                          const active = store.outdoorScene === sc.id;
                          return (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => store.setOutdoorScene(sc.id)}
                              className={`rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                                active
                                  ? 'bg-[#18181B] text-white'
                                  : 'bg-[#F1F2F6] text-[#52525B] hover:text-[#18181B]'
                              }`}
                            >
                              {sc.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheet(null);
                          setBeddingModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#ECECEF] bg-white py-2.5 text-xs font-medium text-[#18181B]"
                      >
                        <BedDouble className="h-4 w-4" />
                        <span>床品定制</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => store.setAllow360Orbit((v) => !v)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${
                          store.allow360Orbit
                            ? 'bg-[#18181B] text-white'
                            : 'border border-[#ECECEF] bg-white text-[#18181B]'
                        }`}
                      >
                        <Compass className="h-4 w-4" />
                        <span>
                          {store.allow360Orbit ? '360° 环绕' : '等轴锁定'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          canvasRef.current?.resetCamera();
                          setMobileSheet(null);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#ECECEF] bg-white py-2.5 text-xs font-medium text-[#18181B]"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>复位视角</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheet(null);
                          setResetModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#ECECEF] bg-white py-2.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>清空重置</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D Close-Up Playable Inspector Overlay */}
      <GoodsInspectorModal
        asset={inspectedAsset}
        onClose={() => setInspectedAssetId(null)}
      />

      {/* Fullscreen Playable Preview Mode */}
      {desktopPreviewOpen && (
        <WallpaperPlayerView
          payload={desktopPreviewPayload}
          onExitPreview={() => setDesktopPreviewOpen(false)}
        />
      )}

      <MonitorWallpaperModal
        isOpen={imagePickerTarget !== null}
        title={
          imagePickerTarget?.kind === 'lightbox'
            ? '更换痛柜发光灯箱插画'
            : '更换电脑显示器壁纸'
        }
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
        onRestoreDemoRoom={async () => {
          await store.restoreAnimeDemoRoom();
          showToast('已恢复精选日漫痛房装潢');
        }}
        onResetRoomOnly={async () => {
          await store.resetRoomOnly();
          showToast('已重置 3D 房间摆放与风格设置');
        }}
        onResetAll={async () => {
          await store.resetAll();
          showToast('已清空全部房间与谷子盒数据');
        }}
        onClose={() => setResetModalOpen(false)}
      />
    </div>
  );
};

export default App;
