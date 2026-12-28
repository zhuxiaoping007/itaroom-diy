import { GoodsAsset, RoomPersistedState } from '../types/room';
import { resolveQuicksandRecipes } from '../constants/roomConfig';

const DB_NAME = 'itaroom_web_db_v1';
const STORE_NAME = 'kv';
const GOODS_BOX_KEY = 'itaroom_goods_box_v2';
const ROOM_STATE_KEY = 'itaroom_room_state_3d_v5';

export type StorageLoadStatus =
  | 'ok'
  | 'empty'
  | 'unavailable'
  | 'version_too_low'
  | 'error';

export interface StorageReadResult<T> {
  status: StorageLoadStatus;
  data?: T;
  message?: string;
}

export interface StorageWriteResult {
  ok: boolean;
  status: 'ok' | 'unavailable' | 'version_too_low' | 'quota_exceeded' | 'error';
  message?: string;
}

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

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB get error'));
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('IndexedDB put error'));
  });
}

async function idbDel(key: string): Promise<void> {
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('IndexedDB delete error'));
  });
}

export async function loadGoodsBoxSafe(): Promise<StorageReadResult<GoodsAsset[]>> {
  try {
    const data = await idbGet<GoodsAsset[]>(GOODS_BOX_KEY);
    if (!Array.isArray(data) || data.length === 0) {
      return { status: 'empty', data: [] };
    }
    const normalized = data.map((item) =>
      item &&
      item.type === 'quicksand' &&
      (!item.quicksandRecipes || item.quicksandRecipes.length === 0)
        ? { ...item, quicksandRecipes: resolveQuicksandRecipes(item) }
        : item
    );
    return { status: 'ok', data: normalized };
  } catch (err) {
    console.warn('Failed to load goods box from IndexedDB:', err);
    return { status: 'error', message: '读取本地 IndexedDB 谷子盒失败' };
  }
}

export async function saveGoodsBoxSafe(items: GoodsAsset[]): Promise<StorageWriteResult> {
  try {
    await idbSet(GOODS_BOX_KEY, items);
    return { ok: true, status: 'ok' };
  } catch (err) {
    console.warn('Failed to save goods box to IndexedDB:', err);
    return { ok: false, status: 'error', message: '保存到本地 IndexedDB 失败' };
  }
}

export async function loadRoomStateSafe(): Promise<
  StorageReadResult<Partial<RoomPersistedState>>
> {
  try {
    const data = await idbGet<Partial<RoomPersistedState>>(ROOM_STATE_KEY);
    if (!data) return { status: 'empty' };
    return { status: 'ok', data };
  } catch (err) {
    console.warn('Failed to load 3D room state from IndexedDB:', err);
    return { status: 'error', message: '读取本地 IndexedDB 房间状态失败' };
  }
}

export async function saveRoomStateSafe(
  state: RoomPersistedState
): Promise<StorageWriteResult> {
  try {
    await idbSet(ROOM_STATE_KEY, state);
    return { ok: true, status: 'ok' };
  } catch (err) {
    console.warn('Failed to save 3D room state to IndexedDB:', err);
    return { ok: false, status: 'error', message: '保存房间状态到本地 IndexedDB 失败' };
  }
}

export async function clearRoomOnlySafe(): Promise<StorageWriteResult> {
  try {
    await idbDel(ROOM_STATE_KEY);
    return { ok: true, status: 'ok' };
  } catch {
    return { ok: false, status: 'error', message: '清空房间缓存失败' };
  }
}

export async function clearAllStorageSafe(): Promise<StorageWriteResult> {
  try {
    await Promise.all([idbDel(GOODS_BOX_KEY), idbDel(ROOM_STATE_KEY)]);
    return { ok: true, status: 'ok' };
  } catch {
    return { ok: false, status: 'error', message: '清空全部缓存失败' };
  }
}

export async function getStorageQuotaInfo(): Promise<{
  usedBytes: number;
  limitBytes: number;
} | null> {
  return null;
}
