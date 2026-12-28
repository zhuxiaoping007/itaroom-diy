import React from 'react';
import {
  BedDouble,
  Camera,
  Gauge,
  MonitorPlay,
  Moon,
  RotateCcw,
  Sun,
  Sunset,
} from 'lucide-react';
import { AtmosphereMode, OutdoorSceneId, RoomStyleId } from '../types/room';
import { OUTDOOR_SCENES, ROOM_STYLES } from '../constants/roomStyles';

interface TopNavBarProps {
  atmosphere: AtmosphereMode;
  roomStyle: RoomStyleId;
  outdoorScene: OutdoorSceneId;
  qualityTier: 'smooth' | 'high';
  isCompact: boolean;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onChangeRoomStyle: (id: RoomStyleId) => void;
  onChangeOutdoorScene: (id: OutdoorSceneId) => void;
  onToggleQualityTier: () => void;
  onOpenDesktopPreview: () => void;
  onOpenBedding: () => void;
  onOpenReset: () => void;
  onOpenExport: () => void;
}

const STYLE_LIST = Object.values(ROOM_STYLES);
const SCENE_LIST = Object.values(OUTDOOR_SCENES);

const ATMOSPHERE_ITEMS: Array<{
  id: AtmosphereMode;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'afternoon', label: '午后', shortLabel: '午后', icon: Sun },
  { id: 'sunset', label: '黄昏', shortLabel: '黄昏', icon: Sunset },
  { id: 'night', label: '夜间', shortLabel: '夜间', icon: Moon },
];

export const TopNavBar: React.FC<TopNavBarProps> = ({
  atmosphere,
  roomStyle,
  outdoorScene,
  qualityTier,
  isCompact,
  onChangeAtmosphere,
  onChangeRoomStyle,
  onChangeOutdoorScene,
  onToggleQualityTier,
  onOpenDesktopPreview,
  onOpenBedding,
  onOpenReset,
  onOpenExport,
}) => {
  return (
    <header className="xhs-safe-top z-30 shrink-0 border-b border-[#ECECEF] bg-white/95 backdrop-blur-md">
      <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-4">
        {/* Clean Brand Wordmark */}
        <div className="flex min-w-0 shrink-0 items-baseline gap-2">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#18181B]">
            痛房工坊
          </h1>
          <span className="hidden text-[12px] font-medium text-[#8E8E93] 2xl:inline">
            ItaRoom
          </span>
        </div>

        {/* Center Atmosphere, Style & Scenery Single Row */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 overflow-x-auto">
          {/* Atmosphere Segmented Control */}
          <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#F1F2F6] p-0.5">
            {ATMOSPHERE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = atmosphere === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeAtmosphere(item.id)}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{isCompact ? item.shortLabel : item.label}</span>
                </button>
              );
            })}
          </div>

          {!isCompact && (
            <>
              {/* Room Styles */}
              <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#F1F2F6] p-0.5">
                <span className="px-1.5 text-[10px] font-medium text-[#8E8E93]">
                  风格
                </span>
                {STYLE_LIST.map((st) => {
                  const active = roomStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChangeRoomStyle(st.id)}
                      title={st.desc}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {st.name}
                    </button>
                  );
                })}
              </div>

              {/* Outdoor Scenery Views */}
              <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#F1F2F6] p-0.5">
                <span className="px-1.5 text-[10px] font-medium text-[#8E8E93]">
                  窗景
                </span>
                {SCENE_LIST.map((sc) => {
                  const active = outdoorScene === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => onChangeOutdoorScene(sc.id)}
                      title={sc.desc}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {sc.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleQualityTier}
            title="切换 3D 渲染画质"
            className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition ${
              qualityTier === 'high'
                ? 'bg-[#F1F2F6] text-[#18181B]'
                : 'text-[#52525B] hover:bg-[#F1F2F6] hover:text-[#18181B]'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>{qualityTier === 'high' ? '精致' : '流畅'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDesktopPreview}
            title="沉浸赏玩"
            className="flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-[#52525B] transition hover:bg-[#F1F2F6] hover:text-[#18181B]"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">沉浸赏玩</span>
          </button>

          {!isCompact && (
            <>
              <button
                type="button"
                onClick={onOpenBedding}
                className="flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-[#52525B] transition hover:bg-[#F1F2F6] hover:text-[#18181B]"
              >
                <BedDouble className="h-3.5 w-3.5" />
                <span>床品定制</span>
              </button>

              <button
                type="button"
                onClick={onOpenReset}
                title="清空重置"
                className="flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-[#52525B] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">重置</span>
              </button>

              <div className="mx-0.5 h-4 w-px bg-[#ECECEF]" />

              <button
                type="button"
                onClick={onOpenExport}
                className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#18181B] px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#27272A] active:scale-[0.98]"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{__WEB_BUILD__ ? '导出壁纸' : '晒图发笔记'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
