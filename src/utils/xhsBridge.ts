/**
 * 小红书小工具容器原生桥接层（严格遵循《小工具容器能力清单》2026-12-11）
 * - 自动处理版本检测（buildVersion 末 3 位忽略）
 * - 逐级判空与参数校验
 * - 普通浏览器预览时优雅提示并降级，绝不伪造成功或触发禁用能力
 */

export interface XhsRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface XhsWindowInfo {
  errMsg?: string;
  pixelRatio: number;
  screenWidth: number;
  screenHeight: number;
  windowWidth: number;
  windowHeight: number;
  statusBarHeight: number;
  screenTop: number;
  safeArea: XhsRect;
  gestureArea?: XhsRect;
  menuButtons?: {
    capsule?: XhsRect | null;
    back?: XhsRect | null;
    me?: XhsRect | null;
    share?: XhsRect | null;
  };
}

export interface XhsLaunchOptions {
  miniToolEnv?: {
    buildVersion?: number | string;
    userDataPath?: string;
    windowInfo?: XhsWindowInfo;
  };
}

export interface XhsGyroscopeFrame {
  x: number;
  y: number;
  z: number;
}

export interface XhsMiniToolApi {
  getLaunchOptions?: () => Promise<XhsLaunchOptions>;
  getWindowInfo?: () => Promise<XhsWindowInfo>;
  writeTempFile?: (opts: { data: string }) => Promise<{ errMsg?: string; filePath: string }>;
  saveImageToPhotosAlbum?: (opts: { filePath: string }) => Promise<{ errMsg?: string }>;
  saveMediaToPhotosAlbum?: (opts: {
    items: Array<{
      type: 'image' | 'video' | 'livePhoto';
      filePath?: string;
      coverFilePath?: string;
      videoFilePath?: string;
    }>;
  }) => Promise<{
    errMsg?: string;
    results: Array<{ index: number; errCode: number; errMsg: string }>;
  }>;
  postNote?: (opts: {
    title?: string;
    content?: string;
    pageType?: 'video_publish' | 'photo_publish' | 'slides_edit';
    mediaInfo: {
      image_resources?: Array<{ url: string }>;
      video_resources?: { video_url: string; cover_url?: string };
      live_photo_resources?: Array<{ url: string; video_url: string }>;
    };
  }) => Promise<{ errMsg?: string }>;
  share?: (opts: {
    type: 'card' | 'image';
    image_resource?: string;
  }) => Promise<{ errMsg?: string }>;
  interactionOpenApi?: (opts: {
    payload: {
      action: 'post_comment';
      content?: string;
      media_bean?: Array<{ media_type: 'image'; cover_image_url: string }>;
      miniToolSnapshotInfo?: string;
    };
    saveToAlbum?: boolean;
  }) => Promise<{
    errMsg?: string;
    routed?: boolean;
    savedToAlbum?: boolean;
    albumFailReason?: string;
  }>;
  setStorage?: (opts: {
    key: string;
    data: string;
    encrypt?: boolean;
  }) => Promise<{ errMsg?: string }>;
  getStorage?: (opts: {
    key: string;
    encrypt?: boolean;
  }) => Promise<{ errMsg?: string; data: string | null }>;
  getStorageInfo?: () => Promise<{
    errMsg?: string;
    keys: string[];
    usedBytes: number;
    limitBytes: number;
  }>;
  removeStorage?: (opts: { key: string }) => Promise<{ errMsg?: string }>;
  clearStorage?: () => Promise<{ errMsg?: string }>;
  vibrateShort?: (opts: { type: 'heavy' | 'medium' | 'light' }) => Promise<{ errMsg?: string }>;
  vibrateLong?: () => Promise<{ errMsg?: string }>;
  startGyroscope?: (opts?: { interval?: 'ui' | 'normal' }) => Promise<{ errMsg?: string }>;
  stopGyroscope?: () => Promise<{ errMsg?: string }>;
  onGyroscopeChange?: (cb: (frame: XhsGyroscopeFrame) => void) => void;
  offGyroscopeChange?: (cb?: (frame: XhsGyroscopeFrame) => void) => void;
  setKeepScreenOn?: (opts: { keepScreenOn: boolean }) => Promise<{ errMsg?: string }>;
}

interface XhsGlobal {
  launchOptions?: XhsLaunchOptions;
  miniTool?: XhsMiniToolApi;
}

declare global {
  interface Window {
    xhs?: XhsGlobal;
  }
}

export interface XhsActionResult {
  ok: boolean;
  message: string;
  unavailable?: boolean;
}

export interface XhsLayoutInsets {
  contentTop: number;
  safeBottom: number;
  safeLeft: number;
  safeRight: number;
  windowWidth: number;
  windowHeight: number;
  isCapsule: boolean;
}

let cachedBuildVersion: number | null | undefined = undefined;

export function isXhsContainer(): boolean {
  return Boolean(typeof window !== 'undefined' && window.xhs && window.xhs.miniTool);
}

export function readBuildVersion(launchOptions?: XhsLaunchOptions | null): number | null {
  const miniToolEnv = launchOptions && launchOptions.miniToolEnv;
  const value = miniToolEnv && miniToolEnv.buildVersion;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? version : null;
}

export async function getBuildVersion(): Promise<number | null> {
  if (cachedBuildVersion !== undefined && cachedBuildVersion !== null) {
    return cachedBuildVersion;
  }
  const xhs = typeof window !== 'undefined' ? window.xhs : undefined;
  const syncBuildVersion = readBuildVersion(xhs && xhs.launchOptions);
  if (syncBuildVersion !== null) {
    cachedBuildVersion = syncBuildVersion;
    return syncBuildVersion;
  }

  const miniTool = xhs && xhs.miniTool;
  if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') {
    return null;
  }

  try {
    const launchOptions = await miniTool.getLaunchOptions();
    const parsed = readBuildVersion(launchOptions);
    if (parsed !== null) {
      cachedBuildVersion = parsed;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getClientVersion(buildVersion: number | null): number | null {
  return buildVersion !== null && Number.isSafeInteger(buildVersion) && buildVersion > 0
    ? Math.floor(buildVersion / 1000)
    : null;
}

export function isClientVersionAtLeast(
  buildVersion: number | null,
  minimumClientVersion: number
): boolean {
  const clientVersion = getClientVersion(buildVersion);
  return clientVersion !== null && clientVersion >= minimumClientVersion;
}

export async function getMiniToolForClient<K extends keyof XhsMiniToolApi>(
  minimumClientVersion: number,
  methodNames: K[]
): Promise<XhsMiniToolApi | null> {
  const buildVersion = await getBuildVersion();
  if (!isClientVersionAtLeast(buildVersion, minimumClientVersion)) {
    return null;
  }
  const miniTool = window.xhs && window.xhs.miniTool;
  if (!miniTool || !methodNames.every((name) => typeof miniTool[name] === 'function')) {
    return null;
  }
  return miniTool;
}

function isVisibleRect(rect?: XhsRect | null): rect is XhsRect {
  return Boolean(rect && rect.width > 0 && rect.height > 0);
}

export function computeInsetsFromWindowInfo(info?: XhsWindowInfo | null): XhsLayoutInsets {
  const fallbackWidth = typeof window !== 'undefined' ? window.innerWidth : 390;
  const fallbackHeight = typeof window !== 'undefined' ? window.innerHeight : 844;
  if (!info || !info.safeArea) {
    return {
      contentTop: 0,
      safeBottom: 0,
      safeLeft: 0,
      safeRight: 0,
      windowWidth: fallbackWidth,
      windowHeight: fallbackHeight,
      isCapsule: false,
    };
  }

  const menuButtons = info.menuButtons || {};
  const capsule = menuButtons.capsule;
  const hasCapsule = isVisibleRect(capsule);
  const buttonRects = hasCapsule
    ? [capsule]
    : [menuButtons.back, menuButtons.me, menuButtons.share].filter(isVisibleRect);

  const safeTop = Number.isFinite(info.safeArea.top) ? info.safeArea.top : 0;
  const maxBottom = buttonRects.reduce((top, rect) => Math.max(top, rect.bottom), safeTop);
  const contentTop = Math.max(0, Math.round(maxBottom + (buttonRects.length > 0 ? 8 : 0)));

  const winW = Number.isFinite(info.windowWidth) && info.windowWidth > 0 ? info.windowWidth : fallbackWidth;
  const winH = Number.isFinite(info.windowHeight) && info.windowHeight > 0 ? info.windowHeight : fallbackHeight;
  const safeBottom = Math.max(0, Math.round(winH - (info.safeArea.bottom ?? winH)));
  const gestureRight =
    info.gestureArea && info.gestureArea.width > 0 ? info.gestureArea.right : 0;
  const safeLeft = Math.max(0, Math.round(Math.max(info.safeArea.left ?? 0, gestureRight)));
  const safeRight = Math.max(0, Math.round(winW - (info.safeArea.right ?? winW)));

  return {
    contentTop,
    safeBottom,
    safeLeft,
    safeRight,
    windowWidth: winW,
    windowHeight: winH,
    isCapsule: hasCapsule,
  };
}

export function getSyncWindowInsets(): XhsLayoutInsets {
  const syncInfo = window.xhs?.launchOptions?.miniToolEnv?.windowInfo;
  return computeInsetsFromWindowInfo(syncInfo);
}

export async function fetchMeasuredWindowInsets(): Promise<XhsLayoutInsets> {
  const miniTool = await getMiniToolForClient(9490, ['getWindowInfo']);
  if (!miniTool || !miniTool.getWindowInfo) {
    return getSyncWindowInsets();
  }
  try {
    const info = await miniTool.getWindowInfo();
    return computeInsetsFromWindowInfo(info);
  } catch {
    return getSyncWindowInsets();
  }
}

export async function writeBase64ToTempFile(dataUrl: string): Promise<string | null> {
  const miniTool = window.xhs && window.xhs.miniTool;
  if (!miniTool || typeof miniTool.writeTempFile !== 'function') return null;
  try {
    const res = await miniTool.writeTempFile({ data: dataUrl });
    return res && res.filePath ? res.filePath : null;
  } catch {
    return null;
  }
}

export async function saveImageToXhsAlbum(dataUrl: string): Promise<XhsActionResult> {
  if (!isXhsContainer()) {
    return {
      ok: false,
      unavailable: true,
      message: '请在小红书 App 小工具内打开，即可一键保存高清痛房图到系统相册',
    };
  }

  const tempPath = await writeBase64ToTempFile(dataUrl);
  const filePath = tempPath || dataUrl;

  const modernTool = await getMiniToolForClient(9560, ['saveMediaToPhotosAlbum']);
  if (modernTool && modernTool.saveMediaToPhotosAlbum) {
    try {
      const res = await modernTool.saveMediaToPhotosAlbum({
        items: [{ type: 'image', filePath }],
      });
      const first = res.results && res.results[0];
      if (first && first.errCode === 0) {
        return { ok: true, message: '已保存到手机系统相册' };
      }
      return {
        ok: false,
        message: first?.errMsg || '保存相册失败，请检查相册授权',
      };
    } catch (err) {
      const msg = (err as { errMsg?: string; errCode?: number })?.errMsg;
      const code = (err as { errCode?: number })?.errCode;
      if (code === 20001) {
        return { ok: false, message: '未获得相册权限，请在系统设置中允许访问相册' };
      }
      return { ok: false, message: msg || '保存相册失败，请稍后重试' };
    }
  }

  const legacyTool = await getMiniToolForClient(9420, ['saveImageToPhotosAlbum']);
  if (legacyTool && legacyTool.saveImageToPhotosAlbum) {
    try {
      await legacyTool.saveImageToPhotosAlbum({ filePath });
      return { ok: true, message: '已保存到手机系统相册' };
    } catch (err) {
      const msg = (err as { errMsg?: string })?.errMsg;
      return { ok: false, message: msg || '保存相册失败，请确认已开启相册权限' };
    }
  }

  return {
    ok: false,
    unavailable: true,
    message: '当前小红书客户端版本暂不支持保存相册（需 9.42 及以上版本）',
  };
}

export async function publishXhsNote(params: {
  title: string;
  content: string;
  imageDataUrl: string;
}): Promise<XhsActionResult> {
  if (!isXhsContainer()) {
    return {
      ok: false,
      unavailable: true,
      message: '请在小红书 App 小工具内打开，即可一键带图唤起笔记发布页',
    };
  }

  const miniTool = window.xhs && window.xhs.miniTool;
  if (!miniTool || typeof miniTool.postNote !== 'function') {
    return {
      ok: false,
      unavailable: true,
      message: '当前小红书客户端版本暂不支持直接发笔记，可先保存相册后再发布',
    };
  }

  const tempPath = await writeBase64ToTempFile(params.imageDataUrl);
  const imageUrl = tempPath || params.imageDataUrl;
  const safeTitle = params.title.trim().slice(0, 20);
  const safeContent = params.content.trim().slice(0, 1000);

  try {
    await miniTool.postNote({
      title: safeTitle || undefined,
      content: safeContent || undefined,
      pageType: 'photo_publish',
      mediaInfo: {
        image_resources: [{ url: imageUrl }],
      },
    });
    return { ok: true, message: '已为你带图打开小红书笔记发布页' };
  } catch (err) {
    const msg = (err as { errMsg?: string })?.errMsg;
    return { ok: false, message: msg || '未能唤起笔记发布页，可先保存到相册' };
  }
}

export async function shareXhsMiniTool(params: {
  type: 'card' | 'image';
  imageDataUrl?: string;
}): Promise<XhsActionResult> {
  if (!isXhsContainer()) {
    return {
      ok: false,
      unavailable: true,
      message: '请在小红书 App 全屏小工具容器内使用分享功能',
    };
  }

  const miniTool = await getMiniToolForClient(9530, ['share']);
  if (!miniTool || !miniTool.share) {
    return {
      ok: false,
      unavailable: true,
      message: '当前小红书客户端版本暂不支持容器分享（需 9.53+）',
    };
  }

  try {
    if (params.type === 'image') {
      if (!params.imageDataUrl) {
        return { ok: false, message: '缺少分享图片' };
      }
      const tempPath = await writeBase64ToTempFile(params.imageDataUrl);
      await miniTool.share({
        type: 'image',
        image_resource: tempPath || params.imageDataUrl,
      });
    } else {
      await miniTool.share({ type: 'card' });
    }
    return { ok: true, message: '已唤起小红书分享面板' };
  } catch (err) {
    const e = err as { errCode?: number; errMsg?: string };
    if (e?.errCode === 15502) {
      return { ok: false, message: '仅全屏打开小工具时支持分享面板' };
    }
    if (e?.errCode === 15503) {
      return { ok: false, message: '今日分享次数已达上限，明天再来吧' };
    }
    return { ok: false, message: e?.errMsg || '分享面板唤起失败' };
  }
}

export async function postXhsComment(params: {
  content: string;
  imageDataUrl: string;
  snapshotInfo?: Record<string, unknown>;
}): Promise<XhsActionResult> {
  if (!isXhsContainer()) {
    return {
      ok: false,
      unavailable: true,
      message: '请在小红书 App 内打开以晒图到笔记评论区',
    };
  }

  const miniTool = await getMiniToolForClient(9490, ['interactionOpenApi', 'writeTempFile']);
  if (!miniTool || !miniTool.interactionOpenApi) {
    return {
      ok: false,
      unavailable: true,
      message: '当前客户端版本不支持从评论区发图（需 9.49+）',
    };
  }

  const filePath = await writeBase64ToTempFile(params.imageDataUrl);
  if (!filePath) {
    return { ok: false, message: '生成临时评论图片失败，请改用保存相册' };
  }

  let snapshotStr: string | undefined;
  if (params.snapshotInfo) {
    const raw = JSON.stringify(params.snapshotInfo);
    if (raw.length <= 1800) {
      snapshotStr = raw;
    }
  }

  try {
    const res = await miniTool.interactionOpenApi({
      payload: {
        action: 'post_comment',
        content: params.content.trim().slice(0, 300),
        media_bean: [{ media_type: 'image', cover_image_url: filePath }],
        miniToolSnapshotInfo: snapshotStr,
      },
      saveToAlbum: true,
    });
    if (res && res.routed === false) {
      return { ok: false, message: '当前入口未关联评论区，请使用「发小红书笔记」' };
    }
    return { ok: true, message: '已带着你的痛房作品前往评论区' };
  } catch (err) {
    const msg = (err as { errMsg?: string })?.errMsg;
    return { ok: false, message: msg || '无法拉起评论区，请改用发笔记或存相册' };
  }
}

export async function triggerHaptic(
  type: 'light' | 'medium' | 'heavy' = 'light'
): Promise<void> {
  const miniTool = await getMiniToolForClient(9500, ['vibrateShort']);
  if (!miniTool || !miniTool.vibrateShort) return;
  try {
    await miniTool.vibrateShort({ type });
  } catch {
    // Non-blocking tactile feedback
  }
}

export async function setXhsKeepScreenOn(keepScreenOn: boolean): Promise<void> {
  const miniTool = await getMiniToolForClient(9550, ['setKeepScreenOn']);
  if (!miniTool || !miniTool.setKeepScreenOn) return;
  try {
    await miniTool.setKeepScreenOn({ keepScreenOn: Boolean(keepScreenOn) });
  } catch {
    // Non-blocking
  }
}

export async function startXhsGyroscope(
  onFrame: (frame: XhsGyroscopeFrame) => void
): Promise<XhsActionResult> {
  const miniTool = await getMiniToolForClient(9500, [
    'startGyroscope',
    'stopGyroscope',
    'onGyroscopeChange',
    'offGyroscopeChange',
  ]);
  if (
    !miniTool ||
    !miniTool.onGyroscopeChange ||
    !miniTool.startGyroscope ||
    !miniTool.offGyroscopeChange
  ) {
    return {
      ok: false,
      unavailable: true,
      message: '当前环境不支持手机陀螺仪（需小红书 App 9.50+）',
    };
  }
  try {
    miniTool.onGyroscopeChange(onFrame);
    await miniTool.startGyroscope({ interval: 'ui' });
    return { ok: true, message: '已开启手机陀螺仪体感互动' };
  } catch (err) {
    miniTool.offGyroscopeChange(onFrame);
    const e = err as { errCode?: number; errMsg?: string };
    if (e?.errCode === 10002) {
      return { ok: false, message: '当前设备没有可用的陀螺仪传感器' };
    }
    return { ok: false, message: e?.errMsg || '启动陀螺仪失败' };
  }
}

export async function stopXhsGyroscope(
  onFrame: (frame: XhsGyroscopeFrame) => void
): Promise<void> {
  const miniTool = await getMiniToolForClient(9500, [
    'stopGyroscope',
    'offGyroscopeChange',
  ]);
  if (!miniTool) return;
  try {
    if (miniTool.stopGyroscope) {
      await miniTool.stopGyroscope();
    }
  } catch {
    // Ignore stop error
  } finally {
    if (miniTool.offGyroscopeChange) {
      miniTool.offGyroscopeChange(onFrame);
    }
  }
}
