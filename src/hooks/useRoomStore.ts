import { ROOM_STYLES } from '../constants/roomStyles';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type {
  AtmosphereMode,
  BeddingConfig,
  Decor,
  GoodsAsset,
  OutdoorSceneId,
  PlacedGoodsItem as Item,
  RoomPersistedState,
  RoomStyleId,
} from '../types/room';
import { DEFAULT_BEDDING } from '../constants/roomConfig';
import { getDefaultMonitorWallpaper } from '../constants/defaultSamples';
import { ANIME_ART } from '../constants/animeAssets';
import { buildDefaultAnimeRoom } from '../constants/defaultAnimeRoom';
import { loadArchiveSafe, saveArchiveSafe } from '../utils/storage';
import type { Slot, Snapshot } from '../platform/archive';
import { shelfId } from '../three/layout';
import { anchorItem, Arrangement, findSpace, Placement } from './placement';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

interface State extends Snapshot {
  room: RoomPersistedState & { decor: Decor };
  allow360Orbit: boolean;
}

function initial(source?: Snapshot): State {
  const room = source?.room;
  return {
    goodsBox: source?.goodsBox ?? [],
    allow360Orbit: source?.allow360Orbit ?? false,
    room: {
      placedItems: room?.placedItems ?? [],
      atmosphere: room?.atmosphere ?? 'afternoon',
      roomStyle: room?.roomStyle ?? 'wood',
      outdoorScene: room?.outdoorScene ?? 'city',
      monitorWallpaper: room?.monitorWallpaper ?? getDefaultMonitorWallpaper(),
      bedding: { ...DEFAULT_BEDDING, ...room?.bedding },
      lightboxImages:
        room?.lightboxImages?.length === 2
          ? room.lightboxImages
          : [ANIME_ART.frierenKv.dataUrl, ANIME_ART.oshinokoKv.dataUrl],
      decor: room?.decor ?? {},
    },
  };
}

const noSpace = '没有足够的空位，请缩小谷子或先腾出位置';
const emptySlots = (): Slot[] => [null, null, null];

// A single synchronous model lets successive commands in the same React event
// see the new item and selection. Snapshots share immutable images and assets.
export function createRoomEditor(notify: () => void) {
  let current = initial();
  let slots = emptySlots();
  let selected: string | null = null;
  let notice: string | null = null;
  let hydrated = false;
  let writable = false;
  let unreadable = false;
  const past: State[] = [],
    future: State[] = [];
  let gesture: 'idle' | 'started' | 'changed' = 'idle';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = Promise.resolve();

  function enqueue(action: () => Promise<boolean>) {
    const result = pending.then(action);
    pending = result.then(
      () => {},
      () => {},
    );
    return result;
  }
  function warn(message: string) {
    notice = message;
    notify();
    return false;
  }
  async function persist(state: State, nextSlots: Slot[]) {
    if (!writable) return warn('当前无法保存，请检查本机存储');
    const result = await saveArchiveSafe({ current: state, slots: nextSlots });
    if (!result.ok) return warn(result.message);
    slots = nextSlots;
    notify();
    return true;
  }
  function flush() {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    return enqueue(() => persist(current, slots));
  }
  function changed() {
    if (selected && !current.room.placedItems.some((i) => i.id === selected)) selected = null;
    if (writable) {
      clearTimeout(timer);
      timer = setTimeout(flush, 320);
    }
    notify();
  }
  function edit(next: State) {
    if (gesture !== 'changed') {
      past.push(current);
      if (past.length > 50) past.shift();
    }
    if (gesture === 'started') gesture = 'changed';
    future.length = 0;
    current = next;
    changed();
  }
  function travel(from: State[], to: State[]) {
    const next = from.pop();
    if (!next) return;
    gesture = 'idle';
    to.push(current);
    current = next;
    selected = null;
    changed();
  }
  function patchRoom(patch: Partial<State['room']>) {
    edit({ ...current, room: { ...current.room, ...patch } });
  }
  function update(id: string, transform: (item: Item) => Item) {
    if (!current.room.placedItems.some((i) => i.id === id)) return;
    patchRoom({ placedItems: current.room.placedItems.map((i) => (i.id === id ? transform(i) : i)) });
  }
  function assets() {
    return new Map(current.goodsBox.map((asset) => [asset.id, asset]));
  }
  function place(batch: GoodsAsset[], target?: Placement, original?: Item) {
    const map = assets();
    const items = [...current.room.placedItems];
    const added: GoodsAsset[] = [];
    let count = 0;
    for (const asset of batch) {
      const base: Item = {
        position: [0, 0, 0],
        surface: 'horizontal',
        rotation: 0,
        scale: 1,
        flipX: false,
        tilt: asset.type === 'cushion' ? 0.34 : undefined,
        ...original,
        id: createId('item3d'),
        assetId: asset.id,
      };
      const isNew = !map.has(asset.id);
      if (isNew) map.set(asset.id, asset);
      const item = target
        ? anchorItem({ ...base, ...target })
        : findSpace([base], map, items, 'row', original)?.[0];
      if (!item) {
        if (isNew) map.delete(asset.id);
        continue;
      }
      if (isNew) added.push(asset);
      items.push(item);
      selected = item.id;
      count++;
    }
    if (count)
      edit({
        ...current,
        goodsBox: added.length ? [...added, ...current.goodsBox] : current.goodsBox,
        room: { ...current.room, placedItems: items },
      });
    if (count !== batch.length) warn(count ? `已摆放 ${count} 件，剩余谷子没有合适的空位` : noSpace);
    return count;
  }
  async function demoState(keepCustom: boolean, harbor = false) {
    const demo = await buildDefaultAnimeRoom(harbor);

    const custom = keepCustom ? current.goodsBox.filter((a) => !a.id.startsWith('demo-')) : [];
    return initial({ room: demo.roomState, goodsBox: [...custom, ...demo.goodsBox] });
  }
  async function hydrate(active: () => boolean) {
    const result = await loadArchiveSafe();
    if (!active()) return;
    if (result.status === 'ok') {
      current = initial(result.data.current);
      slots = result.data.slots;
      writable = true;
    } else {
      unreadable = result.status === 'error';
      if (result.status !== 'empty') notice = result.message;
      try {
        const demo = await demoState(false, true);
        if (!active()) return;
        current = demo;
      } catch {
        if (!active()) return;
        notice ??= '示例房间加载失败，可以稍后重新载入';
      }
      writable = result.status === 'empty';
    }
    hydrated = true;
    notify();
  }
  function changeSlot(index: number, slot: Slot) {
    return enqueue(async () => {
      if (!Number.isInteger(index) || index < 0 || index >= slots.length || (!slot && !slots[index]))
        return false;
      const next = slots.slice();
      next[index] = slot;
      return persist(current, next);
    });
  }
  const actions = {
    dismissStorageNotice: () => {
      notice = null;
      notify();
    },
    beginEdit: () => {
      gesture = 'started';
    },
    endEdit: () => {
      gesture = 'idle';
    },
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    saveSlot: (index: number, name: string) =>
      changeSlot(index, { ...current, name: name.trim().slice(0, 24) || `我的房间 ${index + 1}` }),
    deleteSlot: (index: number) => changeSlot(index, null),
    loadSlot: (index: number) =>
      enqueue(async () => {
        const slot = slots[index];
        if (!slot) return false;
        selected = null;
        edit(initial(slot));
        return true;
      }),
    setAtmosphere: (atmosphere: AtmosphereMode) => patchRoom({ atmosphere }),
    setRoomStyle: (roomStyle: RoomStyleId) => {
      if (roomStyle === current.room.roomStyle) return;
      const { bedding } = current.room;
      const currentTheme = ROOM_STYLES[current.room.roomStyle],
        next = ROOM_STYLES[roomStyle];
      const palette = (theme: typeof currentTheme) => ({
        duvetColor: theme.bedDuvet,
        pillowColor: theme.pillowColor,
        sheetColor: theme.bedSheet,
      });
      const automatic = [
        DEFAULT_BEDDING,
        palette(currentTheme),
        { duvetColor: '#F6F1EA', sheetColor: '#C5D3C8', pillowColor: '#FAF7F2' },
      ].some(
        (p) =>
          p.duvetColor === bedding.duvetColor &&
          p.pillowColor === bedding.pillowColor &&
          p.sheetColor === bedding.sheetColor,
      );
      patchRoom({
        roomStyle,
        bedding:
          automatic && !bedding.duvetImageUrl && !bedding.pillowImageUrl
            ? { ...bedding, ...palette(next) }
            : bedding,
      });
    },
    setOutdoorScene: (outdoorScene: OutdoorSceneId) => patchRoom({ outdoorScene }),
    setMonitorWallpaper: (monitorWallpaper: string) => patchRoom({ monitorWallpaper }),
    setDecor: (patch: Partial<Decor>) => patchRoom({ decor: { ...current.room.decor, ...patch } }),
    setBedding: (patch: Partial<BeddingConfig>) =>
      patchRoom({ bedding: { ...current.room.bedding, ...patch } }),
    setAllow360Orbit: (value: boolean | ((old: boolean) => boolean)) => {
      edit({
        ...current,
        allow360Orbit: typeof value === 'function' ? value(current.allow360Orbit) : value,
      });
    },
    setLightboxImage(index: 0 | 1, url: string) {
      const lightboxImages: [string, string] = [...current.room.lightboxImages];
      lightboxImages[index] = url;
      patchRoom({ lightboxImages });
    },
    setSelectedItemId(id: string | null) {
      selected = id;
      notify();
    },
    addGoodsAsset(asset: Omit<GoodsAsset, 'id' | 'createdAt'>) {
      const saved = { ...asset, id: createId('asset'), createdAt: Date.now() };
      edit({ ...current, goodsBox: [saved, ...current.goodsBox] });
      return saved;
    },
    deleteGoodsAsset(id: string) {
      edit({
        ...current,
        goodsBox: current.goodsBox.filter((a) => a.id !== id),
        room: { ...current.room, placedItems: current.room.placedItems.filter((i) => i.assetId !== id) },
      });
    },
    placeBatch: (batch: GoodsAsset[]) => place(batch),
    placeGoodsInRoom: (asset: GoodsAsset, target?: Placement) =>
      place([asset], target) ? selected : null,
    duplicatePlacedItem(id: string) {
      const item = current.room.placedItems.find((i) => i.id === id);
      const asset = current.goodsBox.find((a) => a.id === item?.assetId);
      return asset && place([asset], undefined, item) ? selected : null;
    },
    removePlacedItem: (id: string) =>
      patchRoom({ placedItems: current.room.placedItems.filter((i) => i.id !== id) }),
    updatePlacedItem(id: string, patch: Partial<Item>) {
      update(id, (item) =>
        patch.position || patch.surface
          ? anchorItem({ ...item, anchor: undefined, shelf: undefined, ...patch })
          : { ...item, ...patch },
      );
    },
    scalePlacedItem: (id: string, delta: number) =>
      update(id, (item) => ({
        ...item,
        scale: Math.max(0.3, Math.min(3, +(item.scale + delta).toFixed(2))),
      })),
    rotatePlacedItem: (id: string, delta: number) =>
      update(id, (item) => ({ ...item, rotation: item.rotation + delta })),
    toggleFlipX: (id: string) => update(id, (item) => ({ ...item, flipX: !item.flipX })),
    toggleCushionTilt: (id: string) =>
      update(id, (item) => ({ ...item, tilt: (item.tilt ?? 0.34) > 0.05 ? 0 : 0.34 })),
    cyclePlacedSurface(id: string) {
      const items = current.room.placedItems;
      const original = items.find((i) => i.id === id);
      if (!original) return false;
      const next = findSpace(
        [{ ...original, rotation: 0 }],
        assets(),
        items.filter((i) => i !== original),
        'row',
        original,
        true,
      );
      if (!next) return warn(noSpace);
      update(id, () => next[0]);
      return true;
    },
    clearShelf(id: string) {
      const items = current.room.placedItems;
      const target = items.find((i) => i.id === id);
      const shelf = target ? shelfId(target) : id;
      const kept = items.filter((i) => shelfId(i) !== shelf);
      if (kept.length < items.length) patchRoom({ placedItems: kept });
      return items.length - kept.length;
    },
    arrangeItems(ids: string[], mode: Arrangement) {
      const items = current.room.placedItems;
      const byId = new Map(items.map((i) => [i.id, i]));
      const unique = new Set(ids);
      const group = [...unique].map((id) => byId.get(id)).filter((i): i is Item => !!i);
      if (!group.length) return false;
      const next = findSpace(
        group,
        assets(),
        items.filter((i) => !unique.has(i.id)),
        mode,
        group[0],
      );
      if (!next) return warn(noSpace);
      for (const item of next) byId.set(item.id, item);
      patchRoom({ placedItems: [...byId.values()] });
      return true;
    },
    async resetRoomOnly() {
      selected = null;
      edit({ ...initial(), goodsBox: current.goodsBox });
      return (await flush()) ?? !unreadable;
    },
    resetAll: () =>
      enqueue(async () => {
        const next = initial();
        if (unreadable || (writable && !(await persist(next, emptySlots())))) return false;
        current = next;
        slots = emptySlots();
        selected = null;
        past.length = future.length = 0;
        gesture = 'idle';
        notify();
        return true;
      }),
    async restoreAnimeDemoRoom(harbor = false) {
      const next = await demoState(true, harbor);
      selected = null;
      edit(next);
    },
  };
  return {
    hydrate,
    flush,
    view: () => ({
      ...actions,
      ...current.room,
      goodsBox: current.goodsBox,
      allow360Orbit: current.allow360Orbit,
      selectedItemId: selected,
      isHydrated: hydrated,
      storageNotice: notice,
      slotNames: slots.map((s) => s?.name ?? ''),
      canUndo: !!past.length,
      canRedo: !!future.length,
    }),
  };
}

export function useRoomStore() {
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [model] = useState(() => createRoomEditor(refresh));
  useEffect(() => {
    let active = true;
    void model.hydrate(() => active);
    const onHide = () => {
      if (document.hidden) void model.flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', model.flush);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', model.flush);
      void model.flush();
    };
  }, [model]);
  const view = model.view();
  const assetMap = useMemo(() => new Map(view.goodsBox.map((a) => [a.id, a])), [view.goodsBox]);
  return { ...view, assetMap };
}
