import { GoodsAsset, RoomPersistedState } from '../types/room';
import {
  Archive,
  Slot,
  ReadResult,
  WriteResult,
  legacyArchive,
  validateArchive,
  readFailure,
  serial,
} from './archive';

const DB_NAME =
  typeof __TOY_BUILD__ !== 'undefined' && __TOY_BUILD__ ? 'itaroom_toy_db_v1' : 'itaroom_web_db_v1';
const STORE_NAME = 'kv';
const GOODS_BOX_KEY = 'itaroom_goods_box_v2';
const ROOM_STATE_KEY = 'itaroom_room_state_3d_v5';

function openWebDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

const REVISION = 'itaroom_revision';
const SLOT_KEYS = [0, 1, 2].map((i) => 'itaroom_slot_' + i);
let revision: string | undefined;
let saved: Archive | undefined;

export function loadArchiveSafe(): Promise<ReadResult> {
  return serial(async () => {
    try {
      const db = await openWebDb();
      const store = db.transaction(STORE_NAME).objectStore(STORE_NAME);
      db.close();
      const read = <T>(key: string) =>
        new Promise<T | undefined>((resolve, reject) => {
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      const [version, goodsBox, room, ...slots] = await Promise.all([
        read<string>(REVISION),
        read<GoodsAsset[]>(GOODS_BOX_KEY),
        read<Partial<RoomPersistedState> & { allow360Orbit?: boolean }>(ROOM_STATE_KEY),
        ...SLOT_KEYS.map((key) => read<Slot>(key)),
      ] as const);
      revision = version;
      saved = undefined;
      if (version === undefined) return legacyArchive(goodsBox, room);
      if (!room || !goodsBox) return readFailure;
      const result = validateArchive({
        current: { goodsBox, room, allow360Orbit: room.allow360Orbit },
        slots: slots.map((slot) => slot ?? null),
      });
      if (result.status === 'ok') saved = result.data;
      return result;
    } catch {
      return readFailure;
    }
  });
}

export function saveArchiveSafe(data: Archive): Promise<WriteResult> {
  return serial(async () => {
    const version = Date.now().toString(36) + Math.random().toString(36).slice(2);
    let stale = false;
    try {
      const db = await openWebDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      db.close();
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore(STORE_NAME);
        const check = store.get(REVISION);
        check.onsuccess = () => {
          // Another tab may already have committed changes to one of the slots.
          stale = check.result !== revision;
          if (stale) return tx.abort();
          try {
            const { goodsBox, room, allow360Orbit } = data.current;
            // During a drag only the room changes. Do not clone the entire media library.
            if (goodsBox !== saved?.current.goodsBox) store.put(goodsBox, GOODS_BOX_KEY);
            store.put({ ...room, allow360Orbit }, ROOM_STATE_KEY);
            data.slots.forEach((slot, i) => {
              if (slot === saved?.slots[i]) return;
              if (slot) store.put(slot, SLOT_KEYS[i]);
              else store.delete(SLOT_KEYS[i]);
            });
            store.put(version, REVISION);
          } catch {
            tx.abort();
          }
        };
      });
      revision = version;
      saved = data;
      return { ok: true };
    } catch {
      return {
        ok: false,
        message: stale
          ? '其他页面已更新房间，请重新打开后再保存'
          : '本地存储写入失败，已保留上次存档，请检查剩余空间',
      };
    }
  });
}

export async function getStorageQuotaInfo(): Promise<{ usedBytes: number; limitBytes: number } | null> {
  try {
    const estimate = await navigator.storage?.estimate();
    if (estimate?.usage !== undefined && estimate.quota)
      return { usedBytes: estimate.usage, limitBytes: estimate.quota };
  } catch {
    /* Storage estimates are optional. */
  }
  return null;
}
