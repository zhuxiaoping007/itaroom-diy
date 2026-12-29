import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  FileCode2,
  Image as ImageIcon,
  MessageSquarePlus,
  Monitor,
  Send,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import {
  AtmosphereMode,
  ExportPreset,
  ExportResolution,
  RoomStyleId,
  WallpaperExportOptions,
} from '../../types/room';
import { MORANDI_WALLPAPER_PRESETS, ROOM_STYLES } from '../../constants/roomStyles';
import {
  isXhsContainer,
  postXhsComment,
  publishXhsNote,
  saveImageToXhsAlbum,
  shareXhsMiniTool,
  triggerHaptic,
} from '../../utils/xhsBridge';

interface ExportModalProps {
  isOpen: boolean;
  roomStyle: RoomStyleId;
  atmosphere: AtmosphereMode;
  placedCount: number;
  onRenderPreview: (options: WallpaperExportOptions) => Promise<string>;
  onCaptureFullImage: (options: WallpaperExportOptions) => Promise<string>;
  onExportWebPng: (options: WallpaperExportOptions) => Promise<void>;
  onExportWebHtml: (options: WallpaperExportOptions) => Promise<void>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const PRESET_LIST: Array<{
  id: ExportPreset;
  label: string;
  desc: string;
  aspectClass: string;
}> = [
  {
    id: 'xhs-3x4',
    label: '小红书 3:4 笔记图',
    desc: '1200×1600 竖版居中构图',
    aspectClass: 'aspect-[3/4] max-h-[260px] mx-auto',
  },
  {
    id: 'phone-9x16',
    label: '手机壁纸 9:16',
    desc: '1080×1920 全面屏锁屏',
    aspectClass: 'aspect-[9/16] max-h-[260px] mx-auto',
  },
  {
    id: 'desktop-16x9',
    label: '横版高清 16:9',
    desc: '1920×1080 留白构图',
    aspectClass: 'aspect-video w-full',
  },
];

const ATMOSPHERE_LABEL: Record<AtmosphereMode, string> = {
  afternoon: '午后晴天',
  sunset: '黄昏暖阳',
  night: '夜间电竞',
};

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  roomStyle,
  atmosphere,
  placedCount,
  onRenderPreview,
  onCaptureFullImage,
  onExportWebPng,
  onExportWebHtml,
  onToast,
  onClose,
}) => {
  // Web PC Desktop Export state
  const [webExportMode, setWebExportMode] = useState<'html' | 'png'>(__TOY_BUILD__?'png':'html');
  const [resolution, setResolution] = useState<ExportResolution>('4k');

  // Shared & XHS state
  const [preset, setPreset] = useState<ExportPreset>(
    __WEB_BUILD__ ? 'desktop-16x9' : 'xhs-3x4'
  );
  const [useGoldenAngle, setUseGoldenAngle] = useState(true);
  const [rightOffset, setRightOffset] = useState(0.18);
  const [bgColorTop, setBgColorTop] = useState('#B9AFA0');
  const [bgColorBottom, setBgColorBottom] = useState('#8F8475');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isBusy, setIsBusy] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [actionHint, setActionHint] = useState<string | null>(null);

  const inXhs = __XHS_BUILD__ ? isXhsContainer() : false;

  useEffect(() => {
    if (!isOpen) return;
    setActionHint(null);
    if (atmosphere === 'night') {
      setBgColorTop('#242A40');
      setBgColorBottom('#131726');
    } else if (atmosphere === 'sunset') {
      setBgColorTop('#D4BCA6');
      setBgColorBottom('#A68872');
    } else {
      const theme = ROOM_STYLES[roomStyle];
      setBgColorTop(theme.wallpaperBgTop);
      setBgColorBottom(theme.wallpaperBgBottom);
    }

    if (__XHS_BUILD__) {
      const styleName = ROOM_STYLES[roomStyle].name;
      const atmoName = ATMOSPHERE_LABEL[atmosphere];
      setNoteTitle(`我的3D痛房·${styleName}`.slice(0, 20));
      setNoteContent(
        `用痛房工坊搭了一间「${styleName} × ${atmoName}」3D 痛房，一共摆了 ${placedCount} 件谷子，立牌和流麻都能点开把玩。\n\n#痛房 #二次元房间 #谷美 #吧唧 #流麻 #痛房工坊`
      );
    }
  }, [isOpen, roomStyle, atmosphere, placedCount]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const effectivePreset = preset;
    const timer = window.setTimeout(() => {
      onRenderPreview({
        preset: effectivePreset,
        resolution: __WEB_BUILD__ ? resolution : '2k',
        bgColorTop,
        bgColorBottom,
        rightOffset: effectivePreset === 'desktop-16x9' ? rightOffset : 0,
        useGoldenAngle,
      }).then((url) => {
        if (!cancelled && url) {
          setPreviewUrl(url);
        }
      });
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isOpen,
    preset,
    resolution,
    bgColorTop,
    bgColorBottom,
    rightOffset,
    useGoldenAngle,
    onRenderPreview,
  ]);

  if (!isOpen) return null;

  // ==================== PC WEB BUILD: Interactive .html + 2K/4K PNG Export ====================
  if (__WEB_BUILD__) {
    const handleWebDownload = async () => {
      setIsBusy('web');
      try {
        const opts: WallpaperExportOptions = {
          preset,
          resolution,
          bgColorTop,
          bgColorBottom,
          rightOffset:preset==='desktop-16x9'?rightOffset:0,
          useGoldenAngle,
        };
        if (webExportMode === 'html') {
          await onExportWebHtml(opts);
        } else {
          await onExportWebPng(opts);
        }
        onClose();
      } finally {
        setIsBusy(null);
      }
    };

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="pastel-scroll max-h-[92cqh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-studio-line bg-studio-soft p-5 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-studio-ink">导出壁纸</h2>
              <p className="text-[11px] text-studio-secondary">
                {__TOY_BUILD__?'选择构图与图片比例':'支持交互式 HTML 壁纸与静态 PNG'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {!__TOY_BUILD__ && <button
              type="button"
              onClick={() => {setWebExportMode('html');setPreset('desktop-16x9');setUseGoldenAngle(true)}}
              className={`flex items-start gap-3 rounded-xl border bg-studio-paper p-3 text-left transition ${
                webExportMode === 'html'
                  ? 'border-studio-accent ring-1 ring-studio-accent'
                  : 'border-studio-line hover:border-studio-accent'
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-studio-tint text-studio-active">
                <FileCode2 className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-studio-ink">
                    交互式动态壁纸 (.html)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-studio-secondary">
                  锁定右侧视角，点击谷子可放大把玩
                </p>
              </div>
            </button>}

            <button
              type="button"
              onClick={() => setWebExportMode('png')}
              className={`flex items-start gap-3 rounded-xl border bg-studio-paper p-3 text-left transition ${
                webExportMode === 'png'
                  ? 'border-studio-accent ring-1 ring-studio-accent'
                  : 'border-studio-line hover:border-studio-accent'
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-studio-soft text-studio-ink">
                <ImageIcon className="h-4 w-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-studio-ink">
                  超清静态壁纸 (.png)
                </span>
                <p className="mt-0.5 text-[11px] leading-relaxed text-studio-secondary">
                  桌面、手机、笔记图
                </p>
              </div>
            </button>
          </div>

          {webExportMode==='png' && <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_LIST.map(p=><button key={p.id} onClick={()=>setPreset(p.id)} aria-pressed={p.id===preset}
              className={'rounded-lg px-3 py-2 text-xs '+(p.id===preset?'bg-studio-brand text-white':'border bg-studio-paper')}>{p.id==='xhs-3x4'?'笔记图 3:4':p.label}</button>)}
          </div>}
          <div className="relative mt-3.5 aspect-video w-full overflow-hidden rounded-xl border border-studio-line bg-black/5">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="壁纸预览"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="skeleton-shimmer flex h-full w-full items-center justify-center text-xs font-medium text-studio-secondary">
                渲染预览中...
              </div>
            )}

            {preset==='desktop-16x9' && <div className="pointer-events-none absolute inset-y-3 left-3 flex w-[28%] flex-col justify-between rounded-lg border border-dashed border-white/55 bg-white/10 p-2.5 backdrop-blur-[1px]">
              <span className="inline-flex w-fit items-center gap-1 rounded-md bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white">
                <Monitor className="h-3 w-3" />
                图标留白区
              </span>
              <div className="grid w-14 grid-cols-2 gap-1.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-5 w-5 rounded border border-white/60 bg-white/25"
                  />
                ))}
              </div>
            </div>}
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-studio-line bg-studio-paper p-3.5">
              {preset!=='desktop-16x9' ? <p className="text-xs">{preset==='xhs-3x4'?'1200 × 1600':'1080 × 1920'}</p> : webExportMode === 'png' ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResolution('2k')}
                    className={`rounded-lg border p-2 text-left transition ${
                      resolution === '2k'
                        ? 'border-studio-accent bg-studio-soft ring-1 ring-studio-accent'
                        : 'border-studio-line hover:border-studio-accent'
                    }`}
                  >
                    <span className="text-[10px] font-medium text-studio-secondary">2K QHD</span>
                    <div className="text-sm font-semibold text-studio-ink">2560 × 1440</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResolution('4k')}
                    className={`rounded-lg border p-2 text-left transition ${
                      resolution === '4k'
                        ? 'border-studio-accent bg-studio-soft ring-1 ring-studio-accent'
                        : 'border-studio-line hover:border-studio-accent'
                    }`}
                  >
                    <span className="text-[10px] font-medium text-studio-secondary">4K UHD</span>
                    <div className="text-sm font-semibold text-studio-ink">3840 × 2160</div>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] leading-relaxed text-studio-secondary">
                  导出为单文件自包含 HTML，可直接浏览器打开或导入 Wallpaper Engine / Lively Wallpaper。
                </p>
              )}

              {webExportMode === 'png' && (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-xs font-medium text-studio-ink">
                    <Camera className="h-3.5 w-3.5" />
                    <span>视角</span>
                  </span>
                  <div className="flex rounded-lg bg-studio-soft p-0.5">
                    <button
                      type="button"
                      onClick={() => setUseGoldenAngle(true)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        useGoldenAngle
                          ? 'bg-studio-tint text-studio-active'
                          : 'text-studio-ink hover:text-studio-ink'
                      }`}
                    >
                      等轴视角
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseGoldenAngle(false)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        !useGoldenAngle
                          ? 'bg-studio-tint text-studio-active'
                          : 'text-studio-ink hover:text-studio-ink'
                      }`}
                    >
                      当前视角
                    </button>
                  </div>
                </div>
              )}

              {preset==='desktop-16x9' && <div className="flex items-center gap-2.5">
                <span className="shrink-0 text-xs font-medium text-studio-ink">
                  右偏比例
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.28}
                  step={0.01}
                  value={rightOffset}
                  onChange={(e) => setRightOffset(parseFloat(e.target.value))}
                  className="pastel-slider flex-1"
                />
                <span className="w-9 text-right text-xs font-medium tabular-nums text-studio-ink">
                  {Math.round(rightOffset * 100)}%
                </span>
              </div>}
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-studio-line bg-studio-paper p-3.5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-studio-ink">
                    背景底色
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={bgColorTop}
                      onChange={(e) => setBgColorTop(e.target.value)}
                      title="顶部背景色"
                      className="h-5 w-6 cursor-pointer rounded border border-studio-line bg-transparent p-0"
                    />
                    <input
                      type="color"
                      value={bgColorBottom}
                      onChange={(e) => setBgColorBottom(e.target.value)}
                      title="底部背景色"
                      className="h-5 w-6 cursor-pointer rounded border border-studio-line bg-transparent p-0"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {MORANDI_WALLPAPER_PRESETS.map((p) => {
                    const active =
                      bgColorTop.toLowerCase() === p.top.toLowerCase() &&
                      bgColorBottom.toLowerCase() === p.bottom.toLowerCase();
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setBgColorTop(p.top);
                          setBgColorBottom(p.bottom);
                        }}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                          active
                            ? 'border-studio-accent bg-studio-soft text-studio-ink'
                            : 'border-studio-line text-studio-ink hover:border-studio-accent'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
                          style={{
                            background: `linear-gradient(135deg, ${p.top}, ${p.bottom})`,
                          }}
                        />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-studio-line bg-studio-paper px-3.5 py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={Boolean(isBusy)}
                  onClick={handleWebDownload}
                  className="flex items-center gap-1.5 rounded-lg bg-studio-brand px-4 py-2 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {isBusy
                      ? '导出中...'
                      : webExportMode === 'html'
                        ? '导出 HTML'
                        : preset==='desktop-16x9'?`导出 ${resolution.toUpperCase()} PNG`:'导出 PNG'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== XIAOHONGSHU MINITOOL BUILD ====================
  const currentOptions: WallpaperExportOptions = {
    preset,
    resolution: '2k',
    bgColorTop,
    bgColorBottom,
    rightOffset: preset === 'desktop-16x9' ? rightOffset : 0,
    useGoldenAngle,
  };

  const renderImageForAction = async (): Promise<string | null> => {
    const dataUrl = await onCaptureFullImage(currentOptions);
    if (!dataUrl) {
      setActionHint('生成痛房图片失败，请稍后重试');
      return null;
    }
    return dataUrl;
  };

  const handlePublishNote = async () => {
    setIsBusy('note');
    setActionHint(null);
    triggerHaptic('medium');
    try {
      const dataUrl = await renderImageForAction();
      if (!dataUrl) return;
      const res = await publishXhsNote({
        title: noteTitle,
        content: noteContent,
        imageDataUrl: dataUrl,
      });
      setActionHint(res.message);
      if (res.ok) {
        onToast(res.message);
        onClose();
      }
    } finally {
      setIsBusy(null);
    }
  };

  const handleSaveAlbum = async () => {
    setIsBusy('album');
    setActionHint(null);
    triggerHaptic('light');
    try {
      const dataUrl = await renderImageForAction();
      if (!dataUrl) return;
      const res = await saveImageToXhsAlbum(dataUrl);
      setActionHint(res.message);
      if (res.ok) {
        onToast(res.message);
      }
    } finally {
      setIsBusy(null);
    }
  };

  const handleShareImage = async () => {
    setIsBusy('share-img');
    setActionHint(null);
    try {
      const dataUrl = await renderImageForAction();
      if (!dataUrl) return;
      const res = await shareXhsMiniTool({ type: 'image', imageDataUrl: dataUrl });
      setActionHint(res.message);
      if (res.ok) onToast(res.message);
    } finally {
      setIsBusy(null);
    }
  };

  const handleShareCard = async () => {
    setIsBusy('share-card');
    setActionHint(null);
    try {
      const res = await shareXhsMiniTool({ type: 'card' });
      setActionHint(res.message);
      if (res.ok) onToast(res.message);
    } finally {
      setIsBusy(null);
    }
  };

  const handlePostComment = async () => {
    setIsBusy('comment');
    setActionHint(null);
    try {
      const dataUrl = await renderImageForAction();
      if (!dataUrl) return;
      const res = await postXhsComment({
        content: noteTitle || '来看看我的 3D 痛房！',
        imageDataUrl: dataUrl,
        snapshotInfo: { roomStyle, atmosphere, placedCount },
      });
      setActionHint(res.message);
      if (res.ok) {
        onToast(res.message);
        onClose();
      }
    } finally {
      setIsBusy(null);
    }
  };

  const activePresetMeta =
    PRESET_LIST.find((p) => p.id === preset) ?? PRESET_LIST[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="pastel-scroll xhs-safe-bottom max-h-[92cqh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-studio-line bg-studio-soft p-4 shadow-xl sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-studio-ink">
              晒图与发笔记
            </h2>
            <p className="text-[11px] text-studio-secondary">
              支持 3:4 笔记首图与 9:16 手机壁纸
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {PRESET_LIST.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`rounded-xl border bg-studio-paper p-2 text-left transition ${
                  active
                    ? 'border-studio-accent ring-1 ring-studio-accent'
                    : 'border-studio-line hover:border-studio-accent'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold text-studio-ink">
                  {item.id === 'xhs-3x4' ? (
                    <ImageIcon className="h-3.5 w-3.5" />
                  ) : (
                    <Smartphone className="h-3.5 w-3.5" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
                <p className="mt-0.5 truncate text-[10px] text-studio-secondary">{item.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col items-center justify-center rounded-xl border border-studio-line bg-studio-paper p-3">
            <div
              className={`relative overflow-hidden rounded-lg border border-studio-line bg-black/5 ${activePresetMeta.aspectClass}`}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="痛房构图预览"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="skeleton-shimmer flex h-48 w-44 items-center justify-center text-xs font-medium text-studio-secondary">
                  渲染中...
                </div>
              )}
            </div>

            <div className="mt-2.5 flex w-full items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[11px] font-medium text-studio-ink">
                <Camera className="h-3.5 w-3.5" />
                <span>视角</span>
              </span>
              <div className="flex rounded-lg bg-studio-soft p-0.5">
                <button
                  type="button"
                  onClick={() => setUseGoldenAngle(true)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    useGoldenAngle
                      ? 'bg-studio-tint text-studio-active'
                      : 'text-studio-ink'
                  }`}
                >
                  等轴视角
                </button>
                <button
                  type="button"
                  onClick={() => setUseGoldenAngle(false)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    !useGoldenAngle
                      ? 'bg-studio-tint text-studio-active'
                      : 'text-studio-ink'
                  }`}
                >
                  当前视角
                </button>
              </div>
            </div>

            {preset === 'desktop-16x9' && (
              <div className="mt-2 flex w-full items-center gap-2">
                <span className="shrink-0 text-[11px] font-medium text-studio-ink">
                  右偏留白
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.26}
                  step={0.01}
                  value={rightOffset}
                  onChange={(e) => setRightOffset(parseFloat(e.target.value))}
                  className="pastel-slider flex-1"
                />
                <span className="w-9 text-right text-[11px] font-medium tabular-nums text-studio-ink">
                  {Math.round(rightOffset * 100)}%
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-studio-line bg-studio-paper p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-studio-ink">
                  背景色
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={bgColorTop}
                    onChange={(e) => setBgColorTop(e.target.value)}
                    title="顶部背景色"
                    className="h-5 w-6 cursor-pointer rounded border border-studio-line bg-transparent p-0"
                  />
                  <input
                    type="color"
                    value={bgColorBottom}
                    onChange={(e) => setBgColorBottom(e.target.value)}
                    title="底部背景色"
                    className="h-5 w-6 cursor-pointer rounded border border-studio-line bg-transparent p-0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MORANDI_WALLPAPER_PRESETS.map((p) => {
                  const active =
                    bgColorTop.toLowerCase() === p.top.toLowerCase() &&
                    bgColorBottom.toLowerCase() === p.bottom.toLowerCase();
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setBgColorTop(p.top);
                        setBgColorBottom(p.bottom);
                      }}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                        active
                          ? 'border-studio-accent bg-studio-soft text-studio-ink'
                          : 'border-studio-line text-studio-ink hover:border-studio-accent'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
                        style={{
                          background: `linear-gradient(135deg, ${p.top}, ${p.bottom})`,
                        }}
                      />
                      <span className="truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-studio-line bg-studio-paper p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-studio-ink">
                  笔记草稿
                </span>
                <span className="text-[10px] tabular-nums text-studio-secondary">
                  {noteTitle.length}/20
                </span>
              </div>
              <input
                type="text"
                maxLength={20}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="笔记标题..."
                className="w-full rounded-lg border border-studio-line bg-studio-soft px-2.5 py-1.5 text-xs font-medium text-studio-ink outline-none focus:border-studio-accent focus:bg-studio-paper"
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="输入搭配说明..."
                className="w-full resize-none rounded-lg border border-studio-line bg-studio-soft px-2.5 py-1.5 text-[11px] text-studio-ink outline-none focus:border-studio-accent focus:bg-studio-paper"
              />
            </div>
          </div>
        </div>

        {actionHint ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-studio-line bg-studio-paper px-3 py-2 text-xs font-medium text-studio-ink">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{actionHint}</span>
          </div>
        ) : !inXhs ? (
          <div className="mt-3 rounded-xl border border-studio-line bg-studio-paper px-3 py-2 text-[11px] text-studio-secondary">
            当前为浏览器预览模式；在小红书 App 内打开可调用原生发笔记与存相册能力。
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={Boolean(isBusy)}
            onClick={handleShareCard}
            className="flex items-center gap-1 rounded-lg border border-studio-line bg-studio-paper px-3 py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-50"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>分享小工具</span>
          </button>

          <button
            type="button"
            disabled={Boolean(isBusy)}
            onClick={handleShareImage}
            className="flex items-center gap-1 rounded-lg border border-studio-line bg-studio-paper px-3 py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-50"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{isBusy === 'share-img' ? '生成中...' : '私信晒图'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(isBusy)}
            onClick={handlePostComment}
            className="flex items-center gap-1 rounded-lg border border-studio-line bg-studio-paper px-3 py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-50"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>{isBusy === 'comment' ? '准备中...' : '晒评论区'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(isBusy)}
            onClick={handleSaveAlbum}
            className="flex items-center gap-1.5 rounded-lg border border-studio-line bg-studio-paper px-3.5 py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isBusy === 'album' ? '保存中...' : '保存到相册'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(isBusy)}
            onClick={handlePublishNote}
            className="flex items-center gap-1.5 rounded-lg bg-studio-brand px-4 py-2 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{isBusy === 'note' ? '唤起中...' : '发笔记'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
