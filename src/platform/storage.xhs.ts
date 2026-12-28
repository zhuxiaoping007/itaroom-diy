import { GoodsAsset, RoomPersistedState } from '../types/room';
import { resolveQuicksandRecipes } from '../constants/roomConfig';
import {
  getBuildVersion,
  getClientVersion,
  isClientVersionAtLeast,
  XhsMiniToolApi,
} from '../utils/xhsBridge';

const STORAGE_MIN_CLIENT_VERSION = 9460; // 客户端 9.46.0
const GOODS_INDEX_KEY = 'itaroom_goods_index_v1';
const GOODS_ITEM_PREFIX = 'itaroom_goods_item_';
const ROOM_STATE_KEY = 'itaroom_room_state_v1';
const MAX_KEY_CHARS = 900_000; // 单 key 上限 1MB，留足安全余量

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

async function resolveStorageMiniTool(): Promise<
  | { ready: true; miniTool: XhsMiniToolApi }
  | { ready: false; status: 'unavailable' | 'version_too_low'; message: string }
> {
  const buildVersion = await getBuildVersion();
  const miniTool = window.xhs && window.xhs.miniTool;

  if (buildVersion === null) {
    return {
      ready: false,
      status: 'unavailable',
      message: '当前为预览环境或版本未知，作品数据仅暂存于当前会话（未启用持久化存储）',
    };
  }

  const clientVersion = getClientVersion(buildVersion);
  if (!isClientVersionAtLeast(buildVersion, STORAGE_MIN_CLIENT_VERSION)) {
    return {
      ready: false,
      status: 'version_too_low',
      message: `当前小红书版本 (${clientVersion ?? '旧版'}) 低于 9.46.0，请升级客户端以持久保存房间与谷子`,
    };
  }

  if (
    !miniTool ||
    typeof miniTool.getStorage !== 'function' ||
    typeof miniTool.setStorage !== 'function' ||
    typeof miniTool.removeStorage !== 'function'
  ) {
    return {
      ready: false,
      status: 'unavailable',
      message: '容器 Storage 接口不可用，作品暂存于当前会话',
    };
  }

  return { ready: true, miniTool };
}

async function readJsonKey<T>(
  miniTool: XhsMiniToolApi,
  key: string
): Promise<StorageReadResult<T>> {
  try {
    const res = await miniTool.getStorage!({ key });
    const raw = res ? res.data : null;
    if (raw === null || raw === undefined || raw === '') {
      return { status: 'empty' };
    }
    const parsed = JSON.parse(raw) as T;
    return { status: 'ok', data: parsed };
  } catch (err) {
    console.warn(`Storage read/parse failed for key "${key}":`, err);
    return {
      status: 'error',
      message: '读取历史存档失败，已保留当前画面状态，不会覆盖原存档',
    };
  }
}

async function writeJsonKey(
  miniTool: XhsMiniToolApi,
  key: string,
  value: unknown
): Promise<StorageWriteResult> {
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return { ok: false, status: 'error', message: '存档数据序列化失败' };
  }

  if (serialized.length > MAX_KEY_CHARS) {
    return {
      ok: false,
      status: 'quota_exceeded',
      message: '单件谷子或图片数据过大（接近 1MB 上限），请尝试使用更小尺寸的图片',
    };
  }

  try {
    const res = await miniTool.setStorage!({ key, data: serialized });
    if (res && res.errMsg && res.errMsg !== 'setStorage:ok') {
      return { ok: false, status: 'error', message: '容器未确认保存成功，请稍后重试' };
    }
    return { ok: true, status: 'ok' };
  } catch (err) {
    console.warn(`Storage write failed for key "${key}":`, err);
    return {
      ok: false,
      status: 'error',
      message: '保存失败，当前修改暂保留在内存中（请检查空间配额）',
    };
  }
}

export async function loadGoodsBoxSafe(): Promise<StorageReadResult<GoodsAsset[]>> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { status: resolved.status, message: resolved.message };
  }

  const indexRes = await readJsonKey<string[]>(resolved.miniTool, GOODS_INDEX_KEY);
  if (indexRes.status === 'empty') {
    return { status: 'empty', data: [] };
  }
  if (indexRes.status === 'error' || !Array.isArray(indexRes.data)) {
    return {
      status: 'error',
      message: indexRes.message || '谷子盒索引读取失败，已保留现有状态',
    };
  }

  const assets: GoodsAsset[] = [];
  for (const id of indexRes.data) {
    if (typeof id !== 'string' || !id) continue;
    const itemRes = await readJsonKey<GoodsAsset>(
      resolved.miniTool,
      `${GOODS_ITEM_PREFIX}${id}`
    );
    if (itemRes.status === 'error') {
      return {
        status: 'error',
        message: '部分谷子读取失败，为避免覆盖存档已暂停自动写入',
      };
    }
    if (itemRes.status === 'ok' && itemRes.data) {
      const item = itemRes.data;
      assets.push(
        item.type === 'quicksand' &&
          (!item.quicksandRecipes || item.quicksandRecipes.length === 0)
          ? { ...item, quicksandRecipes: resolveQuicksandRecipes(item) }
          : item
      );
    }
  }

  return { status: assets.length > 0 ? 'ok' : 'empty', data: assets };
}

export async function saveGoodsBoxSafe(items: GoodsAsset[]): Promise<StorageWriteResult> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { ok: false, status: resolved.status, message: resolved.message };
  }

  const prevIdxRes = await readJsonKey<string[]>(resolved.miniTool, GOODS_INDEX_KEY);
  const prevIds = new Set(
    prevIdxRes.status === 'ok' && Array.isArray(prevIdxRes.data) ? prevIdxRes.data : []
  );
  const nextIds = items.map((it) => it.id);
  const nextIdSet = new Set(nextIds);

  for (const item of items) {
    const res = await writeJsonKey(
      resolved.miniTool,
      `${GOODS_ITEM_PREFIX}${item.id}`,
      item
    );
    if (!res.ok) {
      return res;
    }
  }

  const idxWrite = await writeJsonKey(resolved.miniTool, GOODS_INDEX_KEY, nextIds);
  if (!idxWrite.ok) return idxWrite;

  // Clean up deleted goods keys only after new index is confirmed saved
  for (const oldId of prevIds) {
    if (!nextIdSet.has(oldId)) {
      try {
        await resolved.miniTool.removeStorage!({ key: `${GOODS_ITEM_PREFIX}${oldId}` });
      } catch {
        // Non-fatal orphan key
      }
    }
  }

  return { ok: true, status: 'ok' };
}

export async function loadRoomStateSafe(): Promise<
  StorageReadResult<Partial<RoomPersistedState>>
> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { status: resolved.status, message: resolved.message };
  }
  return readJsonKey<Partial<RoomPersistedState>>(resolved.miniTool, ROOM_STATE_KEY);
}

export async function saveRoomStateSafe(
  state: RoomPersistedState
): Promise<StorageWriteResult> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { ok: false, status: resolved.status, message: resolved.message };
  }

  let candidate: RoomPersistedState = state;
  if (JSON.stringify(candidate).length > MAX_KEY_CHARS) {
    // Strip oversized custom base64 images only as a last resort to keep room layout saveable
    candidate = {
      ...state,
      bedding: {
        ...state.bedding,
        duvetImageUrl:
          state.bedding.duvetImageUrl && state.bedding.duvetImageUrl.length > 260_000
            ? undefined
            : state.bedding.duvetImageUrl,
        pillowImageUrl:
          state.bedding.pillowImageUrl && state.bedding.pillowImageUrl.length > 260_000
            ? undefined
            : state.bedding.pillowImageUrl,
      },
    };
  }

  return writeJsonKey(resolved.miniTool, ROOM_STATE_KEY, candidate);
}

export async function clearRoomOnlySafe(): Promise<StorageWriteResult> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { ok: false, status: resolved.status, message: resolved.message };
  }
  try {
    await resolved.miniTool.removeStorage!({ key: ROOM_STATE_KEY });
    return { ok: true, status: 'ok' };
  } catch {
    return { ok: false, status: 'error', message: '清空房间存档失败' };
  }
}

export async function clearAllStorageSafe(): Promise<StorageWriteResult> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready) {
    return { ok: false, status: resolved.status, message: resolved.message };
  }
  try {
    const idxRes = await readJsonKey<string[]>(resolved.miniTool, GOODS_INDEX_KEY);
    if (idxRes.status === 'ok' && Array.isArray(idxRes.data)) {
      for (const id of idxRes.data) {
        await resolved.miniTool.removeStorage!({ key: `${GOODS_ITEM_PREFIX}${id}` });
      }
    }
    await resolved.miniTool.removeStorage!({ key: GOODS_INDEX_KEY });
    await resolved.miniTool.removeStorage!({ key: ROOM_STATE_KEY });
    return { ok: true, status: 'ok' };
  } catch {
    return { ok: false, status: 'error', message: '清空全部存档失败' };
  }
}

export async function getStorageQuotaInfo(): Promise<{
  usedBytes: number;
  limitBytes: number;
} | null> {
  const resolved = await resolveStorageMiniTool();
  if (!resolved.ready || typeof resolved.miniTool.getStorageInfo !== 'function') {
    return null;
  }
  try {
    const info = await resolved.miniTool.getStorageInfo();
    return { usedBytes: info.usedBytes, limitBytes: info.limitBytes };
  } catch {
    return null;
  }
}
