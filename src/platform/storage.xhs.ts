import { GoodsAsset, RoomPersistedState } from '../types/room';
import { buildDefaultAnimeRoom } from '../constants/defaultAnimeRoom';
import {
  Archive,
  ReadResult,
  WriteResult,
  legacyArchive,
  validateArchive,
  readFailure,
  serial,
} from './archive';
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

// The root is the only mutable key. New chunks are staged before switching it.
// All four snapshots share identical images, including multi-part GLB data.
const ROOT = 'itaroom_archive_v1';
const BACKUP = ROOT + '_backup';
const PART = 'itaroom_part_';
interface Manifest {
  meta: string[];
  media: string[][];
}
let committed = new Map<string, string>(); // chunk text -> immutable key
let legacyKeys: string[] = [];

async function read(api: XhsMiniToolApi, key: string) {
  const result = await api.getStorage!({ key });
  if (!result || (result.errMsg && result.errMsg !== 'getStorage:ok')) throw Error('read');
  return result.data || null;
}

async function write(api: XhsMiniToolApi, key: string, data: string) {
  const result = await api.setStorage!({ key, data });
  if (!result || (result.errMsg && result.errMsg !== 'setStorage:ok')) throw Error('write');
}

async function discard(api: XhsMiniToolApi, keys: string[]) {
  for (const key of keys) {
    try {
      await api.removeStorage!({ key });
    } catch {
      /* orphan, never referenced */
    }
  }
}

async function loadLegacy(api: XhsMiniToolApi): Promise<ReadResult> {
  const index = await read(api, GOODS_INDEX_KEY);
  const ids = index ? JSON.parse(index) : [];
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string' || !id)) return readFailure;
  const goods: GoodsAsset[] = [];
  const keys = ids.map((id) => GOODS_ITEM_PREFIX + id);
  for (const key of keys) {
    const asset = await read(api, key);
    if (!asset) return readFailure;
    goods.push(JSON.parse(asset));
  }
  const room = await read(api, ROOM_STATE_KEY);
  legacyKeys = [...keys, GOODS_INDEX_KEY, ROOM_STATE_KEY];
  return legacyArchive(goods, room ? (JSON.parse(room) as RoomPersistedState) : undefined);
}

export function loadArchiveSafe(): Promise<ReadResult> {
  return serial(async () => {
    try {
      const resolved = await resolveStorageMiniTool();
      if (!resolved.ready) return resolved;
      const api = resolved.miniTool;
      let root = await read(api, ROOT);
      if (!root || !root.endsWith('}')) {
        const fallback = await read(api, BACKUP);
        if (fallback) root = fallback;
      }
      committed = new Map();
      legacyKeys = [];
      if (!root) return await loadLegacy(api);
      const manifest: Manifest = JSON.parse(root);
      const cache = new Map<string, string>();
      async function join(keys: string[]) {
        const parts: string[] = [];
        for (const key of keys) {
          if (!key.startsWith(PART)) throw Error('invalid key');
          const part = cache.get(key) ?? (await read(api, key));
          if (part === null) throw Error('missing chunk');
          cache.set(key, part);
          parts.push(part);
        }
        return parts.join('');
      }
      const meta = await join(manifest.meta);
      const media: string[] = [];
      for (const keys of manifest.media) media.push(await join(keys));
      const data: Archive = JSON.parse(meta, (_, value) => {
        if (value?.$media === undefined) return value;
        const text = media[value.$media];
        if (text === undefined) throw Error('missing media');
        return text;
      });
      const examples = new Map<string, GoodsAsset>();
      for (const snapshot of [data.current, ...data.slots]) {
        if (!snapshot) continue;
        for (const asset of snapshot.goodsBox) {
          if (!asset.id.startsWith('demo-') || asset.imageDataUrl !== undefined) continue;
          if (!examples.has(asset.id)) {
            const demo = await buildDefaultAnimeRoom(asset.id.startsWith('demo-harbor-'));
            for (const item of demo.goodsBox) examples.set(item.id, item);
          }
          const original = examples.get(asset.id);
          if (!original) return readFailure;
          Object.assign(asset, original, { createdAt: asset.createdAt });
        }
      }
      for (const [key, text] of cache) committed.set(text, key);
      return validateArchive(data);
    } catch {
      return readFailure;
    }
  });
}

function pack(data: Archive) {
  const next = new Map<string, string>();
  const staged = new Map<string, string>();
  const generation = Date.now().toString(36) + Math.random().toString(36).slice(2);
  function split(value: string) {
    const keys: string[] = [];
    // ASCII data URLs use larger chunks. Avoid splitting UTF-16 surrogate pairs.
    const size = /^[\x20-\x7e]+$/.test(value) ? 760000 : 210000;
    for (let i = 0; i < value.length;) {
      let end = i + size;
      if (/[\ud800-\udbff]/.test(value.charAt(end - 1))) end--;
      const part = value.slice(i, end);
      i = end;
      let key = next.get(part) ?? committed.get(part);
      if (!key) {
        key = PART + generation + '_' + staged.size;
        staged.set(key, part);
      }
      keys.push(key);
      next.set(part, key);
    }
    return keys;
  }
  const manifest: Manifest = { meta: [], media: [] };
  const refs = new Map<string, number>();
  const meta = JSON.stringify(data, (_, value) => {
    // Only bundled, immutable examples use references. User assets are always complete.
    if (value?.id?.startsWith('demo-') && value.imageDataUrl !== undefined) {
      return { id: value.id, createdAt: value.createdAt };
    }
    if (typeof value !== 'string' || value.length < 2048) return value;
    let id = refs.get(value);
    if (id === undefined) {
      id = manifest.media.length;
      manifest.media.push(split(value));
      refs.set(value, id);
    }
    return { $media: id };
  });
  manifest.meta = split(meta);
  return { next, staged, root: JSON.stringify(manifest) };
}

export function saveArchiveSafe(data: Archive): Promise<WriteResult> {
  return serial(async () => {
    const failure: WriteResult = { ok: false, message: '完整存档写入失败，请检查剩余空间后重试' };
    try {
      const resolved = await resolveStorageMiniTool();
      if (!resolved.ready) return { ok: false, message: resolved.message };
      const api = resolved.miniTool;
      const { next, staged, root } = pack(data);
      const created: string[] = [];
      try {
        for (const [key, part] of staged) {
          created.push(key);
          await write(api, key, part);
          if ((await read(api, key)) !== part) throw Error('incomplete chunk');
        }
      } catch {
        await discard(api, created);
        return failure;
      }
      // A bridge may signal success after a truncated write. Keep the old
      // index and its chunks reachable until the new index reads back intact.
      const previous = await read(api, ROOT);
      const backup = previous?.endsWith('}') ? previous : await read(api, BACKUP);
      if (backup && backup === previous) {
        try {
          await write(api, BACKUP, backup);
          if ((await read(api, BACKUP)) !== backup) throw Error('incomplete backup');
        } catch {
          await discard(api, [...created, BACKUP]);
          return failure;
        }
      }
      try {
        await write(api, ROOT, root);
      } catch {
        /* Resolve ambiguous status by reading. */
      }
      const written = await read(api, ROOT);
      if (written !== root) {
        if (written !== backup) {
          if (backup) {
            try {
              await write(api, ROOT, backup);
            } catch {
              /* Recovery index remains available. */
            }
          } else await discard(api, [ROOT]);
        }
        if ((await read(api, ROOT)) === backup) await discard(api, [BACKUP]);
        await discard(api, created);
        return failure;
      }
      await discard(api, [BACKUP]);
      const unused = [...legacyKeys];
      for (const [part, key] of committed) if (!next.has(part)) unused.push(key);
      committed = next;
      legacyKeys = [];
      await discard(api, unused);
      return { ok: true };
    } catch {
      return failure;
    }
  });
}
