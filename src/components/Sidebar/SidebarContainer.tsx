import { studioDelta } from '../../utils/studioCoordinates';
import { useEffect, useState, useRef } from 'react';
import { ChevronLeft, ChevronDown } from 'lucide-react';
import { CraftIcon } from '../Studio/CraftIcons';
import type { useRoomStore } from '../../hooks/useRoomStore';
import type { FurnitureId, FurniturePose, GoodsAsset } from '../../types/room';
import { triggerHaptic } from '../../utils/xhsBridge';
import { GoodsWorkshop } from './GoodsWorkshop';
import { GoodsBox } from './GoodsBox';
import { DecorPanel, FurniturePanel } from '../Studio/DecorPanel';
import { DisplayPanel } from '../Studio/DisplayPanel';

const tools = [
  ['decor', '装修'],
  ['furniture', '家具'],
  ['workshop', '制作谷子'],
  ['box', '谷子盒'],
  ['display', '陈列'],
] as const;
export type StudioTool = (typeof tools)[number][0];

interface SidebarContainerProps {
  store: ReturnType<typeof useRoomStore>;
  active: StudioTool | null;
  isCompact: boolean;
  onOpen: (tool: StudioTool | null) => void;
  furniture: FurnitureId;
  onSelect: (id: FurnitureId) => void;
  onChange: (id: FurnitureId, pose: FurniturePose) => void;
  onBedding: () => void;
  onReset: () => void;
  onLocate: (id: string) => void;
  onToast: (msg: string) => void;
}

export function SidebarContainer({
  store,
  active,
  isCompact,
  onOpen,
  furniture,
  onSelect,
  onChange,
  onBedding,
  onReset,
  onLocate,
  onToast,
}: SidebarContainerProps) {
  const touchStart = useRef(0);
  const dragged = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [active]);
  function place(asset: GoodsAsset) {
    const id = store.placeGoodsInRoom(asset);
    if (!id) {
      onToast('找不到合适的空位，请先整理陈列。');
      return;
    }
    triggerHaptic('light');
    onToast('已摆入「' + asset.name + '」');
    if (isCompact) onOpen(null);
  }

  return (
    <aside
      className="studio-sidebar"
      data-tool={active || 'closed'}
      data-expanded={expanded ? 'true' : undefined}
    >
      <nav className="studio-tabs" aria-label="工作台">
        {tools.map(([id, label]) => (
          <button
            key={id}
            aria-label={label}
            aria-expanded={active === id}
            title={active === id ? '收起' + label : label}
            onClick={() => {
              if (id === 'workshop') setHasDraft(true);
              onOpen(active === id ? null : id);
            }}
          >
            <CraftIcon tool={id} />
            <span>{label}</span>
            {(id === 'box' || id === 'display') && (
              <small aria-hidden="true">
                {id === 'box' ? store.goodsBox.length : store.placedItems.length}
              </small>
            )}
          </button>
        ))}
      </nav>
      {active && isCompact && (
        <button
          className="studio-grab"
          aria-label={expanded ? '收起部分面板' : '收起面板'}
          onClick={() => {
            if (dragged.current) {
              dragged.current = false;
              return;
            }
            onOpen(null);
          }}
          onPointerDown={(event) => {
            touchStart.current = studioDelta(event.clientX, event.clientY).y;
            dragged.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={(event) => {
            const delta = studioDelta(event.clientX, event.clientY).y - touchStart.current;
            if (delta < -24) {
              dragged.current = true;
              setExpanded(true);
            } else if (delta > 24) {
              dragged.current = true;
              if (expanded) setExpanded(false);
              else onOpen(null);
            }
          }}
        >
          <i />
          <ChevronDown />
        </button>
      )}
      {active && !isCompact && (
        <button
          className="studio-collapse"
          aria-label="收起侧边栏"
          title="收起侧边栏"
          onClick={() => onOpen(null)}
        >
          <ChevronLeft />
        </button>
      )}

      {hasDraft && (
        <div className="studio-workshop pastel-scroll" hidden={active !== 'workshop'}>
          <GoodsWorkshop
            onSaveToBox={(asset) => {
              const saved = store.addGoodsAsset(asset);
              triggerHaptic('light');
              onToast('「' + saved.name + '」已存入谷子盒');
            }}
            onCreateAndPlace={(asset) => {
              store.beginEdit();
              try {
                place(store.addGoodsAsset(asset));
              } finally {
                store.endEdit();
              }
            }}
          />
        </div>
      )}

      {active && active !== 'workshop' && (
        <div key={active} className="studio-ui studio-scroll pastel-scroll">
          {active === 'decor' && <DecorPanel store={store} onBedding={onBedding} onReset={onReset} />}
          {active === 'furniture' && (
            <FurniturePanel
              store={store}
              selected={furniture}
              onSelect={onSelect}
              onChange={onChange}
              onBedding={onBedding}
            />
          )}
          {active === 'box' && (
            <GoodsBox
              items={store.goodsBox}
              onPlace={place}
              onPlaceBatch={(assets) => {
                const count = store.placeBatch(assets);
                if (count) triggerHaptic('medium');
                onToast(
                  count === assets.length
                    ? '已摆入 ' + count + ' 件谷子'
                    : '已摆入 ' + count + ' 件，另有 ' + (assets.length - count) + ' 件没有空位',
                );
                if (count && isCompact) onOpen(null);
                return count;
              }}
              onDelete={(id) => {
                store.deleteGoodsAsset(id);
                onToast('已从谷子盒移除');
              }}
              onSwitchToWorkshop={() => {
                setHasDraft(true);
                onOpen('workshop');
              }}
            />
          )}
          {active === 'display' && (
            <DisplayPanel
              store={store}
              onLocate={onLocate}
              onToast={onToast}
              onOpenBox={() => onOpen('box')}
            />
          )}
        </div>
      )}
    </aside>
  );
}
