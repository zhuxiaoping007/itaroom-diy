import { useState } from 'react';
import { Check, PackageOpen, Plus, Trash2 } from 'lucide-react';
import type { GoodsAsset, GoodsType } from '../../types/room';
import { GOODS_TYPE_META } from '../../constants/roomConfig';
import { Confirm } from '../Studio/Dialog';

interface GoodsBoxProps {
  items: GoodsAsset[];
  onPlace: (asset: GoodsAsset) => void;
  onPlaceBatch: (assets: GoodsAsset[]) => number;
  onDelete: (id: string) => void;
  onSwitchToWorkshop: () => void;
}

const categories = [
  'all',
  'badge',
  'stand',
  'quicksand',
  'card',
  'poster',
  'keychain',
  'cushion',
  'figure',
] as const;

export function GoodsBox({
  items,
  onPlace,
  onPlaceBatch,
  onDelete,
  onSwitchToWorkshop,
}: GoodsBoxProps) {
  const [filter, setFilter] = useState<'all' | GoodsType>('all');
  const [selection, setSelection] = useState<string[] | null>(null);
  const [removing, setRemoving] = useState<GoodsAsset | null>(null);
  const filtered = items.filter((item) => filter === 'all' || item.type === filter);
  const selected = items.filter(({ id }) => selection?.includes(id));
  const all = filtered.every(({ id }) => selection?.includes(id));

  return (
    <>
      <div className="studio-sticky">
        <div className="studio-heading">
          <h3>谷子盒 · {items.length}</h3>
          <div className="flex">
            {selection && filtered.length > 0 && (
              <button
                onClick={() =>
                  setSelection(
                    all
                      ? selection.filter((id) => !filtered.some((item) => item.id === id))
                      : Array.from(new Set([...selection, ...filtered.map((item) => item.id)]))
                  )
                }
              >
                {all ? '取消全选' : '全选本类'}
              </button>
            )}
            <button disabled={!items.length} onClick={() => setSelection(selection ? null : [])}>
              {selection ? '取消' : '批量摆入'}
            </button>
          </div>
        </div>
        {items.length > 0 && (
          <div className="studio-filters">
            {categories.map((type) => (
              <button key={type} onClick={() => setFilter(type)} aria-pressed={filter === type}>
                {type === 'all' ? '全部' : GOODS_TYPE_META[type].shortLabel}
              </button>
            ))}
          </div>
        )}
        {selection ? (
          <button
            className="studio-primary mt-2 w-full"
            disabled={!selected.length}
            onClick={() => {
              if (onPlaceBatch(selected)) setSelection(null);
            }}
          >
            摆入已选 {selected.length} 件
          </button>
        ) : (
          items.length > 0 && <small className="studio-hint">点按摆入，也可拖到房间里的指定位置。</small>
        )}
      </div>
      {filtered.length === 0 ? (
        <div className="studio-empty">
          <PackageOpen />
          <p>{items.length === 0 ? '还没有保存的谷子' : '这个分类下还没有谷子'}</p>
          <button className="studio-primary" onClick={onSwitchToWorkshop}>
            前往制作
          </button>
        </div>
      ) : (
        <div className="studio-assets">
          {filtered.map((asset) => {
            const active = selection?.includes(asset.id);
            return (
              <div key={asset.id} className="relative min-w-0">
                <button
                  className="studio-asset"
                  aria-pressed={active}
                  draggable={!selection}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('application/x-itaroom-asset', asset.id);
                    event.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => {
                    if (!selection) onPlace(asset);
                    else
                      setSelection(
                        active ? selection.filter((id) => id !== asset.id) : [...selection, asset.id]
                      );
                  }}
                >
                  <span className="checkerboard-pastel">
                    <img src={asset.imageDataUrl} alt="" draggable={false} loading="lazy" />
                  </span>
                  <span className="truncate" title={asset.name}>
                    {asset.name}
                  </span>
                  <small>
                    {GOODS_TYPE_META[asset.type].shortLabel}
                    {active ? <Check /> : selection ? '选择' : <Plus />}
                  </small>
                </button>
                {!selection && (
                  <button
                    title="删除"
                    aria-label={'删除' + asset.name}
                    className="studio-delete"
                    onClick={() => setRemoving(asset)}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {removing && (
        <Confirm
          title="删除谷子？"
          action="删除"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            onDelete(removing.id);
            setRemoving(null);
          }}
        >
          「{removing.name}」会从谷子盒和当前房间中移除。
        </Confirm>
      )}
    </>
  );
}
