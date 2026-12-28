import React from 'react';
import { OutdoorSceneId, RoomStyleId } from '../../types/room';
import { OUTDOOR_SCENES, ROOM_STYLES } from '../../constants/roomStyles';

interface StyleSceneryDockProps {
  roomStyle: RoomStyleId;
  outdoorScene: OutdoorSceneId;
  onChangeRoomStyle: (id: RoomStyleId) => void;
  onChangeOutdoorScene: (id: OutdoorSceneId) => void;
}

const STYLE_LIST = Object.values(ROOM_STYLES);
const SCENE_LIST = Object.values(OUTDOOR_SCENES);

export const StyleSceneryDock: React.FC<StyleSceneryDockProps> = ({
  roomStyle,
  outdoorScene,
  onChangeRoomStyle,
  onChangeOutdoorScene,
}) => {
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-20 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5">
      {/* Room Styles */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-black/5 bg-white/85 px-1.5 py-1 shadow-[0_2px_12px_rgba(0,0,0,0.06)] backdrop-blur-md">
        <span className="px-1.5 text-[10px] font-medium text-[#8E8E93] hidden lg:inline">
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
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-black/5 hover:text-[#18181B]'
              }`}
            >
              {st.name}
            </button>
          );
        })}
      </div>

      {/* Outdoor Scenery Views */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-black/5 bg-white/85 px-1.5 py-1 shadow-[0_2px_12px_rgba(0,0,0,0.06)] backdrop-blur-md">
        <span className="px-1.5 text-[10px] font-medium text-[#8E8E93] hidden lg:inline">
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
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:bg-black/5 hover:text-[#18181B]'
              }`}
            >
              {sc.name}
            </button>
          );
        })}
      </div>
    </div>
  );
};
