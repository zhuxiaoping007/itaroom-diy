import React, { useState } from 'react';
import { Archive, ChevronLeft, ChevronRight, Wand2 } from 'lucide-react';
import { GoodsAsset } from '../../types/room';
import { GoodsWorkshop } from './GoodsWorkshop';
import { GoodsBox } from './GoodsBox';

interface SidebarContainerProps {
  goodsBox: GoodsAsset[];
  onAddGoodsAsset: (asset: Omit<GoodsAsset, 'id' | 'createdAt'>) => GoodsAsset;
  onPlaceGoods: (asset: GoodsAsset) => void;
  onDeleteGoodsAsset: (id: string) => void;
  onToast: (msg: string) => void;
}

export const SidebarContainer: React.FC<SidebarContainerProps> = ({
  goodsBox,
  onAddGoodsAsset,
  onPlaceGoods,
  onDeleteGoodsAsset,
  onToast,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'workshop' | 'box'>('workshop');

  if (collapsed) {
    return (
      <aside className="relative z-20 flex h-full w-11 shrink-0 flex-col items-center border-r border-[#ECECEF] bg-white py-2.5">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="展开侧边栏"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] transition hover:bg-[#F1F2F6] hover:text-[#18181B]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setCollapsed(false);
              setActiveTab('workshop');
            }}
            title="制作谷子"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              activeTab === 'workshop'
                ? 'bg-[#18181B] text-white'
                : 'text-[#52525B] hover:bg-[#F1F2F6] hover:text-[#18181B]'
            }`}
          >
            <Wand2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCollapsed(false);
              setActiveTab('box');
            }}
            title="我的谷子盒"
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition ${
              activeTab === 'box'
                ? 'bg-[#18181B] text-white'
                : 'text-[#52525B] hover:bg-[#F1F2F6] hover:text-[#18181B]'
            }`}
          >
            <Archive className="h-4 w-4" />
            {goodsBox.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#18181B] px-1 text-[9px] font-medium tabular-nums text-white ring-2 ring-white">
                {goodsBox.length}
              </span>
            )}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="relative z-20 flex h-full min-h-0 w-[360px] shrink-0 flex-col overflow-hidden border-r border-[#ECECEF] bg-[#F8F8FA]">
      {/* Fixed Header Tabs */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[#ECECEF] bg-white px-3 py-2">
        <div className="flex flex-1 rounded-lg bg-[#F1F2F6] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('workshop')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'workshop'
                ? 'bg-[#18181B] text-white'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>制作谷子</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('box')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'box'
                ? 'bg-[#18181B] text-white'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>我的谷子盒</span>
            {goodsBox.length > 0 && (
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                  activeTab === 'box'
                    ? 'bg-white/15 text-white/90'
                    : 'bg-black/5 text-[#71717A]'
                }`}
              >
                {goodsBox.length}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="收起侧边栏"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#71717A] transition hover:bg-[#F1F2F6] hover:text-[#18181B]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Tab Body */}
      {activeTab === 'workshop' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <GoodsWorkshop
            onSaveToBox={(asset) => {
              const saved = onAddGoodsAsset(asset);
              onToast(`「${saved.name}」已存入谷子盒`);
            }}
            onCreateAndPlace={(asset) => {
              const saved = onAddGoodsAsset(asset);
              onPlaceGoods(saved);
              onToast(`「${saved.name}」已摆入房间`);
            }}
          />
        </div>
      ) : (
        <div className="pastel-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <GoodsBox
            items={goodsBox}
            onPlace={onPlaceGoods}
            onDelete={(id) => {
              onDeleteGoodsAsset(id);
              onToast('已从谷子盒移除');
            }}
            onSwitchToWorkshop={() => setActiveTab('workshop')}
          />
        </div>
      )}
    </aside>
  );
};
