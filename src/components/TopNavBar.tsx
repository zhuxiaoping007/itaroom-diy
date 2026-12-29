import { HouseCat } from './Studio/CraftIcons';
import { Camera, FolderOpen, Gauge, MonitorPlay, Moon, Redo2, Sun, Sunset, Undo2 } from 'lucide-react';
import type { AtmosphereMode } from '../types/room';

interface TopNavBarProps {
  mobileView?: React.ReactNode;
  isLandscape: boolean;
  onToggleOrientation: () => void;
  atmosphere: AtmosphereMode;
  qualityTier: 'smooth' | 'high';
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onToggleQualityTier: () => void;
  onOpenDesktopPreview: () => void;
  onOpenSlots: () => void;
  onOpenExport: () => void;
}

const times = [
  ['afternoon', '午后', Sun],
  ['sunset', '黄昏', Sunset],
  ['night', '夜间', Moon],
] as const;

export function TopNavBar({
  mobileView,
  isLandscape,
  onToggleOrientation,
  atmosphere,
  qualityTier,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onChangeAtmosphere,
  onToggleQualityTier,
  onOpenDesktopPreview,
  onOpenSlots,
  onOpenExport,
}: TopNavBarProps) {
  return (
    <header className="studio-header xhs-safe-top">
      <div className="studio-bar">
        <div className="studio-identity">
          <h1>
            <HouseCat />
            <span>
              痛房工坊<small>ItaRoom</small>
            </span>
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
            {mobileView}
          </div>
        </div>
        <div
          className="studio-times"
          style={{ '--choice': times.findIndex(([id]) => atmosphere === id) } as React.CSSProperties}
          role="group"
          aria-label="光照"
        >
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
          {mobileView && (
            <button
              type="button"
              className="studio-orientation"
              title={isLandscape ? '切换到竖屏' : '切换到横屏'}
              onClick={onToggleOrientation}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="9" width="18" height="12" rx="2.5" />
                <path d="M17 14v2M22 7a9 9 0 0 0-10-5l-3 1m3-2L9 3l3 3" />
              </svg>
              {isLandscape ? '竖屏' : '横屏'}
            </button>
          )}
          <button title="沉浸赏玩" aria-label="沉浸赏玩" onClick={onOpenDesktopPreview}>
            <MonitorPlay />
            <span>沉浸赏玩</span>
          </button>
          <button title="房间存档" aria-label="房间存档" onClick={onOpenSlots}>
            <FolderOpen />
            <span>存档</span>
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
