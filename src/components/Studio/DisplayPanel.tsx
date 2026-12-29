import { useState } from 'react';
import { Columns3, Grid2X2, LocateFixed, Rows3 } from 'lucide-react';
import type { useRoomStore } from '../../hooks/useRoomStore';
import type { PlacedGoodsItem } from '../../types/room';
import { shelfId } from '../../three/layout';
import { GOODS_TYPE_META } from '../../constants/roomConfig';
import { Confirm } from './Dialog';

const layouts = [
  ['row', '等距行', Columns3],
  ['column', '等距列', Rows3],
  ['grid', '网格', Grid2X2],
] as const;
const labels: Record<string, string> = {
  'wall-left': '左墙',
  'wall-back': '后墙',
  'wall-right': '右墙',
  pegboard:'洞洞板',
  floor: '地板',
  desk: '书桌',
  chair: '椅子',
  coffee: '茶几',
  cabinet: '痛柜',
  bed: '床',
  fixed: '置物架',
  rug: '地毯',
  plant: '花盆',
  left: '左格',
  right: '右格',
};

function shelfName(id: string) {
  return id
    .split(':')
    .map((part) => labels[part] || (/^\d+$/.test(part) ? part + ' cm' : part))
    .join(' · ');
}

export function DisplayPanel({
  store,
  onLocate,
  onToast,
  onOpenBox,
}: {
  store: ReturnType<typeof useRoomStore>;
  onLocate: (id: string) => void;
  onToast: (message: string) => void;
  onOpenBox: () => void;
}) {
  const { placedItems, assetMap } = store;
  const [chosen, setChosen] = useState<string[]>(() =>
    store.selectedItemId ? [store.selectedItemId] : []
  );
  const [clearing, setClearing] = useState<string | null>(null);
  const groups = new Map<string, PlacedGoodsItem[]>();
  const valid = new Set<string>();
  for (const item of placedItems) {
    const key = shelfId(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
    valid.add(item.id);
  }
  const selected = chosen.filter((id) => valid.has(id));
  const target = clearing ? groups.get(clearing) : undefined;
  const toggle = (ids: string[], active: boolean) =>
    setChosen(
      active ? selected.filter((id) => !ids.includes(id)) : Array.from(new Set([...selected, ...ids]))
    );

  return (
    <>
      <div className="studio-sticky">
        <div className="studio-heading">
          <h3>已摆放 {placedItems.length} 件</h3>
          <button disabled={!selected.length} onClick={() => setChosen([])}>
            取消选择 ({selected.length})
          </button>
        </div>
        {placedItems.length > 0 && (
          <>
            <div className="studio-grid grid-cols-3">
              {layouts.map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  disabled={selected.length < 2}
                  onClick={() => {
                    const ok = store.arrangeItems(selected, mode);
                    onToast(
                      ok ? '已排列 ' + selected.length + ' 件谷子' : '空间不够，试试少选几件或缩小摆件。'
                    );
                  }}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </div>
            {selected.length === 1 ? (
              <small className="studio-hint-inline">再勾选 1 件即可排列</small>
            ) : (
              <small className="studio-hint">勾选两件以上，优先排在第一件所在的位置。</small>
            )}
          </>
        )}
      </div>
      {!placedItems.length && (
        <div className="studio-empty">
          <p>房间里还没有摆件。</p>
          <button className="studio-primary" onClick={onOpenBox}>
            打开谷子盒
          </button>
        </div>
      )}
      {Array.from(groups, ([key, items]) => {
        const ids = items.map(({ id }) => id);
        const all = ids.every((id) => selected.includes(id));
        return (
          <section key={key}>
            <div className="studio-heading">
              <strong>
                {shelfName(key)} ({ids.length})
              </strong>
              <div className="flex shrink-0">
                <button onClick={() => toggle(ids, all)}>{all ? '取消' : '全选'}</button>
                <button className="text-red-700" onClick={() => setClearing(key)}>
                  {key.startsWith('wall-')
                    ? '清空此墙'
                    : key.startsWith('cabinet')
                      ? '清空一格'
                      : '清空此处'}
                </button>
              </div>
            </div>
            {items.map(({ id, assetId }) => {
              const asset = assetMap.get(assetId);
              const index = selected.indexOf(id);
              return (
                <div key={id} className="studio-item" data-focused={store.selectedItemId === id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={index >= 0}
                      onChange={() => toggle([id], index >= 0)}
                    />
                    {asset && <img src={asset.imageDataUrl} loading="lazy" alt="" />}
                    <span className="min-w-0">
                      <span className="block truncate" title={asset?.name}>
                        {asset?.name || '未命名'}
                      </span>
                      <small>
                        {asset && GOODS_TYPE_META[asset.type].shortLabel}
                        {index >= 0 && ' · 第 ' + (index + 1) + ' 件'}
                      </small>
                    </span>
                  </label>
                  <button onClick={() => onLocate(id)}>
                    <LocateFixed />
                    定位
                  </button>
                </div>
              );
            })}
          </section>
        );
      })}
      {clearing && target && (
        <Confirm
          title={'清空' + shelfName(clearing) + '？'}
          action="确认清空"
          onClose={() => setClearing(null)}
          onConfirm={() => {
            const count = store.clearShelf(target[0].id);
            setClearing(null);
            onToast('已收起 ' + count + ' 件谷子');
          }}
        >
          此处的 {target.length} 件摆件都会被收起，谷子盒中的素材将保留。
        </Confirm>
      )}
    </>
  );
}
