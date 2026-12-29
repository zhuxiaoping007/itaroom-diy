import { studioDelta } from '../../utils/studioCoordinates';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Monitor, RotateCcw, Upload, X } from 'lucide-react';
import { loadImage, readFileAsDataUrl } from '../../utils/imageLoader';

interface MonitorWallpaperModalProps {
  isOpen: boolean;
  title?: string;
  previewAspect?: 'video' | 'square';
  onSelectWallpaper: (dataUrl: string) => void;
  onClose: () => void;
}

interface CropRect {
  sx: number;
  sy: number;
  cropW: number;
  cropH: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function computeCropSourceRect(
  imgW: number,
  imgH: number,
  targetAspect: number,
  zoom: number,
  panX: number,
  panY: number
): CropRect {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const imgAspect = safeW / safeH;

  let baseW: number;
  let baseH: number;
  if (imgAspect > targetAspect) {
    baseH = safeH;
    baseW = safeH * targetAspect;
  } else {
    baseW = safeW;
    baseH = safeW / targetAspect;
  }

  const safeZoom = Math.max(1, Math.min(3, zoom));
  const cropW = baseW / safeZoom;
  const cropH = baseH / safeZoom;

  const maxOffsetX = Math.max(0, (safeW - cropW) / 2);
  const maxOffsetY = Math.max(0, (safeH - cropH) / 2);

  // Dragging right (panX > 0) shifts visible image right -> sx decreases
  const sx = (safeW - cropW) / 2 - clamp(panX, -1, 1) * maxOffsetX;
  const sy = (safeH - cropH) / 2 - clamp(panY, -1, 1) * maxOffsetY;

  return { sx, sy, cropW, cropH };
}

export const MonitorWallpaperModal: React.FC<MonitorWallpaperModalProps> = ({
  isOpen,
  title = '更换电脑显示器壁纸',
  previewAspect = 'video',
  onSelectWallpaper,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    initPanX: number;
    initPanY: number;
  }>({ active: false, startX: 0, startY: 0, initPanX: 0, initPanY: 0 });

  const targetAspect = previewAspect === 'square' ? 1 : 0.76 / 0.42;

  // Reset state whenever modal closes
  useEffect(() => {
    if (!isOpen) {
      setLoadedImg(null);
      setZoom(1);
      setPanX(0);
      setPanY(0);
      setIsDragging(false);
    }
  }, [isOpen]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Draw live aspect-locked crop preview canvas
  useEffect(() => {
    if (!isOpen || !loadedImg || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const outW = previewAspect === 'square' ? 640 : 760;
    const outH = previewAspect === 'square' ? 640 : 420;
    if (canvas.width !== outW || canvas.height !== outH) {
      canvas.width = outW;
      canvas.height = outH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { sx, sy, cropW, cropH } = computeCropSourceRect(
      loadedImg.naturalWidth,
      loadedImg.naturalHeight,
      targetAspect,
      zoom,
      panX,
      panY
    );

    ctx.fillStyle = '#1A1B20';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(loadedImg, sx, sy, cropW, cropH, 0, 0, outW, outH);
  }, [isOpen, loadedImg, previewAspect, targetAspect, zoom, panX, panY]);

  // Window pointermove / pointerup for smooth drag panning
  useEffect(() => {
    if (!isOpen || !loadedImg) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active || !stageRef.current) return;
      const stageW = Math.max(1, stageRef.current.clientWidth);
      const stageH = Math.max(1, stageRef.current.clientHeight);

      const { cropW, cropH } = computeCropSourceRect(
        loadedImg.naturalWidth,
        loadedImg.naturalHeight,
        targetAspect,
        zoom,
        0,
        0
      );
      const maxOffsetX = Math.max(0, (loadedImg.naturalWidth - cropW) / 2);
      const maxOffsetY = Math.max(0, (loadedImg.naturalHeight - cropH) / 2);

      const { x: dxPx, y: dyPx } = studioDelta(
        e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY
      );

      // Convert screen delta to source-image pixel delta, then normalize to [-1, 1]
      const nextPanX =
        maxOffsetX > 0.5
          ? clamp(
              dragRef.current.initPanX + (dxPx * (cropW / stageW)) / maxOffsetX,
              -1,
              1
            )
          : 0;
      const nextPanY =
        maxOffsetY > 0.5
          ? clamp(
              dragRef.current.initPanY + (dyPx * (cropH / stageH)) / maxOffsetY,
              -1,
              1
            )
          : 0;

      setPanX(nextPanX);
      setPanY(nextPanY);
    };

    const onPointerUp = () => {
      if (dragRef.current.active) {
        dragRef.current.active = false;
        setIsDragging(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isOpen, loadedImg, targetAspect, zoom]);

  const handleUpload = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const rawUrl = await readFileAsDataUrl(file);
    const img = await loadImage(rawUrl);
    setLoadedImg(img);
    setZoom(1);
    setPanX(0);
    setPanY(0);
  }, []);

  const handleConfirmCrop = () => {
    if (!loadedImg) return;
    const outW = previewAspect === 'square' ? 768 : 960;
    const outH = previewAspect === 'square' ? 768 : 530;
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const { sx, sy, cropW, cropH } = computeCropSourceRect(
      loadedImg.naturalWidth,
      loadedImg.naturalHeight,
      targetAspect,
      zoom,
      panX,
      panY
    );

    ctx.fillStyle = '#1A1B20';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(loadedImg, sx, sy, cropW, cropH, 0, 0, outW, outH);

    onSelectWallpaper(c.toDataURL('image/jpeg', 0.9));
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-studio-line bg-studio-paper p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
            e.target.value = '';
          }}
        />

        {/* Minimal Header (no subtitle) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-studio-soft text-studio-ink">
              <Monitor className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-studio-ink">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!loadedImg ? (
          /* State 1: Upload custom image dropzone */
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleUpload(file);
            }}
            className="mt-4 flex h-52 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-studio-line bg-studio-soft transition hover:border-studio-accent hover:bg-studio-paper"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-studio-paper text-studio-ink shadow-sm border border-studio-line">
              <Upload className="h-4 w-4" />
            </div>
            <span className="text-xs font-medium text-studio-ink">上传自定义图片</span>
          </div>
        ) : (
          /* State 2: Interactive aspect-locked region selector */
          <div className="mt-4 space-y-3">
            <div
              ref={stageRef}
              onPointerDown={(e) => {
                e.preventDefault();
                dragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  initPanX: panX,
                  initPanY: panY,
                };
                setIsDragging(true);
              }}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.1 : -0.1;
                setZoom((z) => clamp(+(z + delta).toFixed(2), 1, 3));
              }}
              className={`relative mx-auto touch-none select-none overflow-hidden rounded-xl border border-studio-line bg-[#1A1B20] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              } ${
                previewAspect === 'square'
                  ? 'aspect-square max-w-[300px]'
                  : 'aspect-[76/42] w-full'
              }`}
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
              />
              {/* Subtle rule-of-thirds grid while dragging */}
              {isDragging && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/35" />
                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/35" />
                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/35" />
                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/35" />
                </div>
              )}
            </div>

            {/* Zoom bar */}
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-[11px] font-medium text-studio-secondary">缩放</span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="pastel-slider flex-1"
              />
              <span className="w-8 text-right text-[11px] font-medium tabular-nums text-studio-ink">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPanX(0);
                  setPanY(0);
                }}
                title="重置"
                className="flex h-6 w-6 items-center justify-center rounded-md text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between border-t border-studio-line pt-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-studio-line bg-studio-paper px-3 py-1.5 text-xs font-medium text-studio-ink transition hover:bg-studio-soft"
              >
                重新选图
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-studio-line bg-studio-paper px-3 py-1.5 text-xs font-medium text-studio-ink transition hover:bg-studio-soft"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCrop}
                  className="rounded-lg bg-studio-brand px-3.5 py-1.5 text-xs font-medium text-white transition hover:brightness-110"
                >
                  确认应用
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
