import React, { useMemo, useState } from 'react';
import { PackageOpen, Plus, Trash2 } from 'lucide-react';
import { GoodsAsset, GoodsType } from '../../types/room';
import { GOODS_TYPE_META } from '../../constants/roomConfig';

interface GoodsBoxProps {
  items: GoodsAsset[];
  onPlace: (asset: GoodsAsset) => void;
  onDelete: (id: string) => void;
  onSwitchToWorkshop: () => void;
}

export const GoodsBox: React.FC<GoodsBoxProps> = ({
  items,
  onPlace,
  onDelete,
  onSwitchToWorkshop,
}) => {
  const [filter, setFilter] = useState<'all' | GoodsType>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((it) => it.type === filter);
  }, [items, filter]);

  return (
    <div className="flex flex-col gap-3">
      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
            filter === 'all'
              ? 'bg-[#18181B] text-white'
              : 'bg-[#F1F2F6] text-[#52525B] hover:bg-[#E4E4E7] hover:text-[#18181B]'
          }`}
        >
          全部{items.length > 0 ? ` ${items.length}` : ''}
        </button>
        {(
          [
            'badge',
            'stand',
            'quicksand',
            'card',
            'poster',
            'keychain',
            'cushion',
            'figure',
          ] as const
        ).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
              filter === t
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F1F2F6] text-[#52525B] hover:bg-[#E4E4E7] hover:text-[#18181B]'
            }`}
          >
            {GOODS_TYPE_META[t].shortLabel}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-[#ECECEF] bg-white px-4 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F2F6] text-[#71717A]">
            <PackageOpen className="h-5 w-5" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#18181B]">
            {items.length === 0 ? '暂无保存的谷子' : '当前分类暂无内容'}
          </p>
          <p className="mt-1 text-[11px] text-[#8E8E93]">
            在制谷工坊完成制作后可存入此处
          </p>
          <button
            type="button"
            onClick={onSwitchToWorkshop}
            className="mt-4 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
          >
            前往制作
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 pb-4">
          {filtered.map((asset) => {
            const meta = GOODS_TYPE_META[asset.type];
            return (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-itaroom-asset', asset.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => onPlace(asset)}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#ECECEF] bg-white p-2 transition hover:border-[#A1A1AA]"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(asset.id);
                  }}
                  title="删除"
                  className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-md bg-white/90 text-[#71717A] opacity-90 shadow-sm transition hover:bg-[#FEF2F2] hover:text-[#DC2626] sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>

                <div className="checkerboard-pastel flex h-24 items-center justify-center rounded-lg border border-[#ECECEF] p-1.5">
                  <img
                    src={asset.imageDataUrl}
                    alt={asset.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain transition-transform duration-150 group-hover:scale-105"
                  />
                </div>

                <div className="mt-2 truncate text-[11px] font-medium text-[#18181B]">
                  {asset.name}
                </div>

                <div className="mt-1 flex items-center justify-between">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
                  >
                    {meta.shortLabel}
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] font-medium text-[#52525B] group-hover:text-[#18181B]">
                    <Plus className="h-3 w-3" />
                    摆入
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
