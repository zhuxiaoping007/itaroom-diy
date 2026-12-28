import type { GoodsAsset, RoomPersistedState } from '../types/room';
import { resolveQuicksandRecipes } from '../constants/roomConfig';

export interface Snapshot {
  room: Partial<RoomPersistedState>;
  goodsBox: GoodsAsset[];
  allow360Orbit?: boolean;
}

export type Slot = (Snapshot & { name: string }) | null;
export interface Archive {
  current: Snapshot;
  slots: Slot[];
}

export type ReadResult =
  | { status: 'ok'; data: Archive }
  | { status: 'empty' }
  | { status: 'unavailable' | 'version_too_low' | 'error'; message: string };
export type WriteResult = { ok: true } | { ok: false; message: string };

export const readFailure: ReadResult = {
  status: 'error',
  message: '存档读取不完整，已暂停自动保存，原存档保持不变',
};

export function legacyArchive(goodsBox?: GoodsAsset[], room?: Partial<RoomPersistedState>): ReadResult {
  if (room === null || (goodsBox !== undefined && !Array.isArray(goodsBox))) return readFailure;
  if (room === undefined && !goodsBox?.length) return { status: 'empty' };
  return validateArchive({
    current: { goodsBox: goodsBox ?? [], room: room ?? {} },
    slots: [null, null, null],
  });
}

export function validateArchive(data: Archive): ReadResult {
  if (
    !data?.current ||
    !Array.isArray(data.slots) ||
    data.slots.length !== 3 ||
    data.slots.some((s) => s !== null && (typeof s?.name !== 'string' || !s.name))
  )
    return readFailure;
  for (const snapshot of [data.current, ...data.slots]) {
    if (snapshot === null) continue;
    if (
      !snapshot?.room ||
      typeof snapshot.room !== 'object' ||
      Array.isArray(snapshot.room) ||
      !Array.isArray(snapshot.goodsBox)
    )
      return readFailure;
    const { placedItems } = snapshot.room;
    if (
      placedItems !== undefined &&
      (!Array.isArray(placedItems) ||
        placedItems.some(
          (p) =>
            !p?.id ||
            !p.assetId ||
            !Array.isArray(p.position) ||
            p.position.length !== 3 ||
            !p.position.every(Number.isFinite),
        ))
    )
      return readFailure;
    for (const item of snapshot.goodsBox) {
      if (!item?.id || !item.type) return readFailure;
      if (item.type === 'quicksand' && !item.quicksandRecipes?.length) {
        item.quicksandRecipes = resolveQuicksandRecipes(item);
      }
    }
  }
  return { status: 'ok', data };
}

// A read or mutation must see the previous commit, including its slot names.
let tail = Promise.resolve();
export function serial<T>(operation: () => Promise<T>): Promise<T> {
  const result = tail.then(operation);
  tail = result.then(
    () => {},
    () => {},
  );
  return result;
}
