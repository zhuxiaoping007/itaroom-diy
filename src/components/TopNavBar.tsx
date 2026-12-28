import {
  Camera,
  FolderOpen,
  Gauge,
  MonitorPlay,
  Moon,
  Redo2,
  RotateCcw,
  Sun,
  Sunset,
  Undo2,
} from 'lucide-react';
import type { AtmosphereMode } from '../types/room';

interface TopNavBarProps {
  atmosphere: AtmosphereMode;
  qualityTier: 'smooth' | 'high';
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onToggleQualityTier: () => void;
  onOpenDesktopPreview: () => void;
  onOpenReset: () => void;
  onOpenSlots: () => void;
  onOpenExport: () => void;
}

const times = [
  ['afternoon', '午后', Sun],
  ['sunset', '黄昏', Sunset],
  ['night', '夜间', Moon],
] as const;

export function TopNavBar({
  atmosphere,
  qualityTier,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onChangeAtmosphere,
  onToggleQualityTier,
  onOpenDesktopPreview,
  onOpenReset,
  onOpenSlots,
  onOpenExport,
}: TopNavBarProps) {
  return (
    <header className="studio-header xhs-safe-top">
      <div className="studio-bar">
        <h1>
          痛房工坊<small>2.0.0</small>
        </h1>
        <div className="studio-history">
          <button title="撤销 (⌘ / Ctrl Z)" aria-label="撤销" disabled={!canUndo} onClick={onUndo}>
            <Undo2 />
          </button>
          <button
            title="重做 (⌘ / Ctrl Shift Z)"
            aria-label="重做"
            disabled={!canRedo}
            onClick={onRedo}
          >
            <Redo2 />
          </button>
        </div>
        <div className="studio-times" role="group" aria-label="光照">
          {times.map(([id, name, Icon]) => (
            <button
              key={id}
              title={name}
              aria-label={name}
              aria-pressed={atmosphere === id}
              onClick={() => onChangeAtmosphere(id)}
            >
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div className="studio-actions">
          <button title="切换 3D 渲染画质" className="studio-quality" onClick={onToggleQualityTier}>
            <Gauge />
            {qualityTier === 'high' ? '精致' : '流畅'}
          </button>
          <button title="沉浸赏玩" aria-label="沉浸赏玩" onClick={onOpenDesktopPreview}>
            <MonitorPlay />
            <span>沉浸赏玩</span>
          </button>
          <button title="房间存档" aria-label="房间存档" onClick={onOpenSlots}>
            <FolderOpen />
            <span>存档</span>
          </button>
          <button title="空房与重置" className="studio-reset" onClick={onOpenReset}>
            <RotateCcw />
            重置
          </button>
          <button
            aria-label={__WEB_BUILD__ ? '导出壁纸' : '晒图发笔记'}
            className="studio-primary"
            onClick={onOpenExport}
          >
            <Camera />
            {__WEB_BUILD__ ? '导出' : '晒图'}
            <span>{__WEB_BUILD__ ? '壁纸' : '发笔记'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
