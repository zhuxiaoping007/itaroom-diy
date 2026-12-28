import React from 'react';
import {
  Copy,
  FlipHorizontal2,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react';
import { GoodsType, PlacedGoodsItem, PlacementSurface } from '../../types/room';

interface FloatingToolbar3DProps {
  item: PlacedGoodsItem;
  assetType?: GoodsType;
  screenX: number;
  screenY: number;
  containerWidth: number;
  containerHeight: number;
  onInspect: () => void;
  onScale: (delta: number) => void;
  onSetScale?: (scale: number) => void;
  onRotate: (deltaRad: number) => void;
  onCycleSurface: () => void;
  onToggleTilt: () => void;
  onFlipX: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

const SURFACE_LABELS: Record<PlacementSurface, string> = {
  horizontal: '平面',
  'wall-left': '左墙',
  'wall-back': '后墙',
  'wall-right': '右墙',
};

export const FloatingToolbar3D: React.FC<FloatingToolbar3DProps> = ({
  item,
  assetType,
  screenX,
  screenY,
  containerWidth,
  containerHeight,
  onInspect,
  onScale,
  onSetScale,
  onRotate,
  onCycleSurface,
  onToggleTilt,
  onFlipX,
  onDuplicate,
  onRemove,
}) => {
  const isNarrow = containerWidth < 640;
  const toolbarWidth = assetType === 'figure' ? 520 : 430;
  const clampedX = Math.max(
    toolbarWidth / 2 + 12,
    Math.min(containerWidth - toolbarWidth / 2 - 12, screenX)
  );
  const clampedY = Math.max(108, Math.min(containerHeight - 28, screenY));

  return (
    <div
      style={
        isNarrow
          ? undefined
          : {
              left: `${clampedX}px`,
              top: `${clampedY}px`,
              transform: 'translate(-50%, -100%)',
            }
      }
      data-goods-tools=""
      className={
        isNarrow
          ? 'no-scrollbar pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-20px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-xl border border-black/5 px-2 py-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur-md'
          : 'pointer-events-auto absolute z-20 flex items-center gap-0.5 rounded-xl border border-black/5 px-1.5 py-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur-md'
      }
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onInspect}
        title="3D 检视把玩"
        className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-studio-brand px-2.5 text-[11px] font-medium text-white transition hover:brightness-110"
      >
        <Search className="h-3 w-3" />
        <span>把玩</span>
      </button>

      <div className="mx-1 h-4 w-px bg-black/10" />

      <button
        type="button"
        onClick={() => onScale(-0.15)}
        title="缩小"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-ink transition hover:bg-black/5 hover:text-studio-ink"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[34px] text-center text-[11px] font-medium tabular-nums text-studio-ink">
        {Math.round(item.scale * 100)}%
      </span>
      <button
        type="button"
        onClick={() => onScale(0.15)}
        title="放大"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-ink transition hover:bg-black/5 hover:text-studio-ink"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      {assetType === 'figure' && onSetScale && (
        <div className="ml-0.5 flex items-center gap-0.5 rounded-lg bg-studio-soft p-0.5">
          {(
            [
              { label: 'Q版', val: 0.4 },
              { label: '1/7', val: 1.0 },
              { label: '1/4', val: 1.6 },
            ] as const
          ).map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSetScale(preset.val)}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition ${
                Math.abs(item.scale - preset.val) < 0.08
                  ? 'bg-studio-tint text-studio-active'
                  : 'text-studio-ink hover:text-studio-ink'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      <div className="mx-1 h-4 w-px bg-black/10" />

      <button
        type="button"
        onClick={() => onRotate(-Math.PI / 12)}
        title="逆时针旋转 15°"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-ink transition hover:bg-black/5 hover:text-studio-ink"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onRotate(Math.PI / 12)}
        title="顺时针旋转 15°"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-ink transition hover:bg-black/5 hover:text-studio-ink"
      >
        <RotateCw className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onCycleSurface}
        title="切换吸附面"
        className="flex h-7 items-center gap-1 rounded-lg bg-studio-soft px-2 text-[11px] font-medium text-studio-ink transition hover:bg-studio-soft"
      >
        <Layers className="h-3 w-3" />
        <span>{SURFACE_LABELS[item.surface]}</span>
      </button>

      {assetType === 'cushion' && item.surface === 'horizontal' && (
        <button
          type="button"
          onClick={onToggleTilt}
          title="切换姿态"
          className={`flex h-7 items-center rounded-lg px-2 text-[11px] font-medium transition ${
            (item.tilt ?? 0.34) > 0.05
              ? 'bg-studio-tint text-studio-active'
              : 'bg-studio-soft text-studio-ink hover:text-studio-ink'
          }`}
        >
          {(item.tilt ?? 0.34) > 0.05 ? '斜靠' : '平放'}
        </button>
      )}

      <button
        type="button"
        onClick={onFlipX}
        title="水平翻转"
        className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
          item.flipX
            ? 'bg-studio-tint text-studio-active'
            : 'text-studio-ink hover:bg-black/5 hover:text-studio-ink'
        }`}
      >
        <FlipHorizontal2 className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onDuplicate}
        title="复制"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-ink transition hover:bg-black/5 hover:text-studio-ink"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onRemove}
        title="移除"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-secondary transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
