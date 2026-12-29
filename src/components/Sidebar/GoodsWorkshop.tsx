import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  AcrylicShape,
  BadgeFinish,
  CardAspect,
  CardPaperFinish,
  CardSubType,
  ClearCardTemplate,
  CushionShape,
  CutoutMode,
  FigureBackMode,
  FigureBaseStyle,
  FigureFinish,
  FigurePackaging,
  FigureSourceMode,
  FoilTint,
  GoodsAsset,
  GoodsSynthesisOptions,
  GoodsType,
  HoloPattern,
  KeychainHardware,
  PosterAspect,
  PosterFrame,
  QuicksandPreset,
  QuicksandSequinMix,
  SandLayer,
} from '../../types/room';
import {
  createPresetSandRecipes,
  createSandLayerId,
  GOODS_TYPE_META,
  LEFT_WALL_SKEW_Y,
  QUICKSAND_PRESETS,
  QUICKSAND_SHAPE_META,
  QUICKSAND_SWATCH_PALETTE,
  SAND_DENSITY_META,
} from '../../constants/roomConfig';
import {
  compressImageDataUrl,
  detectImageTransparency,
  loadImage,
  readFileAsDataUrl,
} from '../../utils/imageLoader';
import { synthesizeGoods } from '../../utils/goodsSynthesizer';
import { InlineColorPicker } from '../Common/ColorPickerPopover';
import {
  applyWandBackgroundRemoval,
  removeCharacterBackground,
  WandSeedPoint,
} from '../../utils/aiCutout';

interface GoodsWorkshopProps {
  onSaveToBox: (asset: Omit<GoodsAsset, 'id' | 'createdAt'>) => void;
  onCreateAndPlace: (asset: Omit<GoodsAsset, 'id' | 'createdAt'>) => void;
}

const GOODS_TABS: Array<{ id: GoodsType; label: string }> = [
  { id: 'badge', label: '吧唧' },
  { id: 'stand', label: '立牌' },
  { id: 'quicksand', label: '流麻' },
  { id: 'card', label: '小卡' },
  { id: 'poster', label: '海报' },
  { id: 'keychain', label: '钥匙扣' },
  { id: 'cushion', label: '抱枕' },
  { id: 'figure', label: '3D 手办' },
];

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer select-none items-center justify-between gap-2 py-1">
    <span className="text-xs font-medium text-studio-ink">{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="sr-only"
    />
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 ${
        checked ? 'bg-studio-brand' : 'bg-studio-line'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        }`}
      />
    </span>
  </label>
);

export const GoodsWorkshop: React.FC<GoodsWorkshopProps> = ({
  onSaveToBox,
  onCreateAndPlace,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [sourceName, setSourceName] = useState<string>('');
  const [sourceHasNativeAlpha, setSourceHasNativeAlpha] = useState(false);

  const [cutoutMode, setCutoutMode] = useState<CutoutMode>('none');
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [cutoutLoading, setCutoutLoading] = useState(false);
  const [_cutoutProgress, setCutoutProgress] = useState<string>('');

  // Contiguous Magic Wand click-to-remove background state (for Quicksand & Clearcard)
  const [wandSeeds, setWandSeeds] = useState<WandSeedPoint[]>([]);
  const [wandTolerance, setWandTolerance] = useState<number>(34);
  const [wandProtectSubject, setWandProtectSubject] = useState<boolean>(true);
  const [wandCutoutUrl, setWandCutoutUrl] = useState<string | null>(null);
  const [wandLoading, setWandLoading] = useState<boolean>(false);
  const [wandPickingMode, setWandPickingMode] = useState<boolean>(false);

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [rawSourceImg, setRawSourceImg] = useState<HTMLImageElement | null>(null);
  const [hasTransparency, setHasTransparency] = useState(false);
  const userDisabledCutoutRef = useRef(false);

  const [goodsType, setGoodsType] = useState<GoodsType>('stand');
  const [customName, setCustomName] = useState('');

  // Crop / pan state
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [cropZoom, setCropZoom] = useState(1);

  // Type-specific finishes
  const [badgeFinish, setBadgeFinish] = useState<BadgeFinish>('holo');
  const [acrylicShape, setAcrylicShape] = useState<AcrylicShape>('auto');
  const [posterFrame, setPosterFrame] = useState<PosterFrame>('washi');
  const [posterAspect, setPosterAspect] = useState<PosterAspect>('auto');
  const [posterLeftWallSkew, setPosterLeftWallSkew] = useState(false);
  const [keychainHardware, setKeychainHardware] = useState<KeychainHardware>('clasp');
  const [cushionShape, setCushionShape] = useState<CushionShape>('square');
  const [quicksandPreset, setQuicksandPreset] = useState<QuicksandPreset>('sakura');
  const [quicksandSequins] = useState<QuicksandSequinMix>('star');
  const [quicksandRecipes, setQuicksandRecipes] = useState<SandLayer[]>(() =>
    createPresetSandRecipes('sakura')
  );
  const [quicksandUsePhotoBg, setQuicksandUsePhotoBg] = useState<boolean>(true);
  const [collapsedRecipeIds, setCollapsedRecipeIds] = useState<Record<string, boolean>>(() => {
    const initial = createPresetSandRecipes('sakura');
    const map: Record<string, boolean> = {};
    initial.forEach((r, idx) => {
      if (idx > 0) map[r.id] = true;
    });
    return map;
  });
  const [inlineColorLayerId, setInlineColorLayerId] = useState<string | null>(null);

  const updateSandLayer = (layerId: string, patch: Partial<SandLayer>) => {
    setQuicksandRecipes((prev) =>
      prev.map((layer) => (layer.id === layerId ? { ...layer, ...patch } : layer))
    );
  };

  const [cardSubType, setCardSubType] = useState<CardSubType>('holocard');
  const [cardAspect, setCardAspect] = useState<CardAspect>('5.5:8.5');
  const [cardPaperFinish, setCardPaperFinish] = useState<CardPaperFinish>('glossy');
  const [polaroidFrame, setPolaroidFrame] = useState(true);
  const [polaroidCaption, setPolaroidCaption] = useState('My Oshi');
  const [clearCardTemplate, setClearCardTemplate] = useState<ClearCardTemplate>('camera');
  const [holoPattern, setHoloPattern] = useState<HoloPattern>('rainbow');
  const [foilTint, setFoilTint] = useState<FoilTint>('gold');
  const [figureSourceMode, setFigureSourceMode] = useState<FigureSourceMode>('2d-sculpt');
  const [figureGlbDataUrl, setFigureGlbDataUrl] = useState<string>('');
  const [figureGlbName, setFigureGlbName] = useState<string>('');
  const [figureFinish, setFigureFinish] = useState<FigureFinish>('pvc');
  const [figureBackMode, setFigureBackMode] = useState<FigureBackMode>('ivory');
  const [figureBaseStyle, setFigureBaseStyle] = useState<FigureBaseStyle>('classic');
  const [figureBaseColor, setFigureBaseColor] = useState<string>('#282B3A');
  const [figureMagicGlow, setFigureMagicGlow] = useState<boolean>(true);
  const [figureNameplate, setFigureNameplate] = useState<string>('');
  const [figurePackaging, setFigurePackaging] = useState<FigurePackaging>('bare');
  const [showFigureColorPicker, setShowFigureColorPicker] = useState<boolean>(false);

  // Synthesized preview
  const [previewResult, setPreviewResult] = useState<{
    dataUrl: string;
    width: number;
    height: number;
    cushionTextureDataUrl?: string;
    quicksandBgDataUrl?: string;
    quicksandFgDataUrl?: string;
    figureCutoutDataUrl?: string;
  } | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  const supportsCutout =
    goodsType === 'stand' ||
    goodsType === 'keychain' ||
    goodsType === 'quicksand' ||
    (goodsType === 'figure' && (!__WEB_BUILD__ || figureSourceMode === '2d-sculpt')) ||
    (goodsType === 'card' && cardSubType === 'clearcard');

  const supportsWand =
    goodsType === 'quicksand' ||
    (goodsType === 'figure' && (!__WEB_BUILD__ || figureSourceMode === '2d-sculpt')) ||
    (goodsType === 'card' && cardSubType === 'clearcard');

  // Detect native alpha & keep raw image reference; auto-split non-transparent uploads for quicksand/clearcard/figure
  useEffect(() => {
    if (!sourceUrl) {
      setRawSourceImg(null);
      setSourceHasNativeAlpha(false);
      return;
    }
    let cancelled = false;
    loadImage(sourceUrl).then((img) => {
      if (cancelled) return;
      setRawSourceImg(img);
      const isNativeAlpha = detectImageTransparency(img);
      setSourceHasNativeAlpha(isNativeAlpha);
      if (
        (goodsType === 'quicksand' ||
          goodsType === 'figure' ||
          (goodsType === 'card' && cardSubType === 'clearcard')) &&
        !isNativeAlpha &&
        !userDisabledCutoutRef.current
      ) {
        setCutoutMode((prev) => (prev === 'none' ? 'ai' : prev));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, goodsType, cardSubType]);

  // Reset cutout/wand state when user picks a different source image
  const resetSourceState = (newUrl: string, newName: string) => {
    userDisabledCutoutRef.current = false;
    setSourceUrl(newUrl);
    setSourceName(newName);
    setCutoutUrl(null);
    setWandSeeds([]);
    setWandCutoutUrl(null);
    setWandPickingMode(false);
    setOffsetX(0);
    setOffsetY(0);
    setCropZoom(1);
  };

  const handleSelectGoodsType = (nextType: GoodsType) => {
    setGoodsType(nextType);
    if (nextType !== 'quicksand' && nextType !== 'card' && nextType !== 'figure') {
      setWandPickingMode(false);
    }
    if (
      (nextType === 'quicksand' || nextType === 'figure') &&
      !sourceHasNativeAlpha &&
      !userDisabledCutoutRef.current
    ) {
      setCutoutMode((prev) => (prev === 'none' ? 'ai' : prev));
    }
  };

  const handleSelectCardSubType = (nextSub: CardSubType) => {
    setCardSubType(nextSub);
    if (nextSub !== 'clearcard') {
      setWandPickingMode(false);
    } else if (!sourceHasNativeAlpha && !userDisabledCutoutRef.current) {
      setCutoutMode((prev) => (prev === 'none' ? 'ai' : prev));
    }
  };

  // Run AI character cutout when AI mode is active OR when Wand subject-protection lock is enabled
  useEffect(() => {
    const needsAiCutout =
      Boolean(sourceUrl) &&
      supportsCutout &&
      (cutoutMode === 'ai' || (supportsWand && cutoutMode === 'wand' && wandProtectSubject));

    if (!needsAiCutout) {
      if (!sourceUrl || !supportsCutout || cutoutMode === 'none') {
        setCutoutLoading(false);
        setCutoutProgress('');
      }
      return;
    }

    let cancelled = false;
    setCutoutLoading(true);
    setCutoutProgress(
      cutoutMode === 'wand'
        ? '正在生成人物与关键物件保护掩膜...'
        : '正在识别人物与关键物件轮廓...'
    );
    removeCharacterBackground(sourceUrl, (msg) => {
      if (!cancelled) setCutoutProgress(msg);
    })
      .then((res) => {
        if (cancelled) return;
        setCutoutUrl(res.dataUrl);
        setCutoutLoading(false);
        setCutoutProgress(
          cutoutMode === 'wand'
            ? '已开启主体保护'
            : '已完成智能抠图'
        );
      })
      .catch(() => {
        if (!cancelled) {
          setCutoutLoading(false);
          setCutoutProgress('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, supportsCutout, supportsWand, cutoutMode, wandProtectSubject]);

  // Run contiguous Magic-Wand flood-fill whenever wand seeds or protection mask updates
  useEffect(() => {
    if (!sourceUrl || !supportsWand || cutoutMode !== 'wand' || wandSeeds.length === 0) {
      if (wandSeeds.length === 0 || !sourceUrl) {
        setWandCutoutUrl(null);
      }
      setWandLoading(false);
      return;
    }

    let cancelled = false;
    setWandLoading(true);
    applyWandBackgroundRemoval(
      sourceUrl,
      wandSeeds,
      wandProtectSubject,
      wandProtectSubject ? cutoutUrl : null
    )
      .then((resUrl) => {
        if (!cancelled) {
          setWandCutoutUrl(resUrl);
          setWandLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setWandLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, supportsWand, cutoutMode, wandSeeds, wandProtectSubject, cutoutUrl]);

  const effectiveSourceUrl = useMemo(() => {
    if (supportsWand && cutoutMode === 'wand') {
      return wandCutoutUrl || sourceUrl;
    }
    if (supportsCutout && cutoutMode === 'ai' && cutoutUrl) {
      return cutoutUrl;
    }
    return sourceUrl;
  }, [supportsWand, supportsCutout, cutoutMode, wandCutoutUrl, cutoutUrl, sourceUrl]);

  // Load effective image & detect alpha
  useEffect(() => {
    if (!effectiveSourceUrl) {
      setLoadedImg(null);
      setHasTransparency(false);
      setPreviewResult(null);
      return;
    }
    let cancelled = false;
    loadImage(effectiveSourceUrl).then((img) => {
      if (cancelled) return;
      setLoadedImg(img);
      const isTransparent = detectImageTransparency(img);
      setHasTransparency(isTransparent);
      if (!isTransparent && acrylicShape === 'auto') {
        setAcrylicShape('rounded');
      } else if (isTransparent) {
        setAcrylicShape('auto');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [effectiveSourceUrl]);

  const synthOptions: GoodsSynthesisOptions = useMemo(
    () => ({
      type: goodsType,
      offsetX,
      offsetY,
      cropZoom,
      hasTransparency,
      badgeFinish,
      acrylicShape,
      posterFrame,
      posterAspect,
      keychainHardware,
      cushionShape,
      quicksandPreset,
      quicksandSequins,
      quicksandRecipes,
      quicksandUsePhotoBg: !sourceHasNativeAlpha && quicksandUsePhotoBg,
      cardSubType,
      cardAspect,
      cardPaperFinish,
      polaroidFrame,
      polaroidCaption,
      clearCardTemplate,
      holoPattern,
      foilTint,
      figureSourceMode,
      figureGlbName: __WEB_BUILD__ ? figureGlbName : '',
      figureFinish,
      figureBackMode,
      figureBaseStyle,
      figureBaseColor,
      figureMagicGlow,
      figureNameplate:
        figureNameplate.trim() ||
        (__WEB_BUILD__ && figureSourceMode === 'glb-3d' && figureGlbName
          ? figureGlbName.replace(/\.[^.]+$/, '')
          : sourceName),
      figurePackaging,
    }),
    [
      goodsType,
      offsetX,
      offsetY,
      cropZoom,
      hasTransparency,
      badgeFinish,
      acrylicShape,
      posterFrame,
      posterAspect,
      keychainHardware,
      cushionShape,
      quicksandPreset,
      quicksandSequins,
      quicksandRecipes,
      sourceHasNativeAlpha,
      quicksandUsePhotoBg,
      cardSubType,
      cardAspect,
      cardPaperFinish,
      polaroidFrame,
      polaroidCaption,
      clearCardTemplate,
      holoPattern,
      foilTint,
      figureSourceMode,
      figureGlbName,
      figureFinish,
      figureBackMode,
      figureBaseStyle,
      figureBaseColor,
      figureMagicGlow,
      figureNameplate,
      sourceName,
      figurePackaging,
    ]
  );

  // Debounced live synthesis preview
  useEffect(() => {
    let cancelled = false;
    const isGlbReady =
      __WEB_BUILD__ &&
      goodsType === 'figure' &&
      figureSourceMode === 'glb-3d' &&
      Boolean(figureGlbDataUrl);

    if (!loadedImg && !isGlbReady) {
      setPreviewResult(null);
      setIsSynthesizing(false);
      return;
    }

    setIsSynthesizing(true);
    const timer = window.setTimeout(async () => {
      let targetImg = loadedImg;
      if (!targetImg) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        targetImg = await loadImage(c.toDataURL('image/png'));
      }
      const res = await synthesizeGoods(targetImg, synthOptions, rawSourceImg);
      if (!cancelled) {
        setPreviewResult(res);
        setIsSynthesizing(false);
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loadedImg, synthOptions, rawSourceImg, goodsType, figureSourceMode, figureGlbDataUrl]);

  // Drag-pan inside preview stage
  const dragPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    initOffX: number;
    initOffY: number;
  }>({ active: false, startX: 0, startY: 0, initOffX: 0, initOffY: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragPanRef.current.active) return;
      const dx = (e.clientX - dragPanRef.current.startX) / 90;
      const dy = (e.clientY - dragPanRef.current.startY) / 90;
      setOffsetX(Math.max(-1, Math.min(1, dragPanRef.current.initOffX + dx)));
      setOffsetY(Math.max(-1, Math.min(1, dragPanRef.current.initOffY + dy)));
    };
    const onUp = () => {
      dragPanRef.current.active = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const rawDataUrl = await readFileAsDataUrl(file);
    const dataUrl = __XHS_BUILD__
      ? await compressImageDataUrl(rawDataUrl, 1024)
      : rawDataUrl;
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    resetSourceState(dataUrl, cleanName);
  };

  const handleGlbSelected = async (file: File) => {
    if (!__WEB_BUILD__) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) return;
    const dataUrl = await readFileAsDataUrl(file);
    setFigureGlbDataUrl(dataUrl);
    setFigureGlbName(file.name);
    setFigureSourceMode('glb-3d');
  };

  const buildPayload = (): Omit<GoodsAsset, 'id' | 'createdAt'> | null => {
    if (!previewResult) return null;
    if (__WEB_BUILD__ && goodsType === 'figure' && figureSourceMode === 'glb-3d' && !figureGlbDataUrl) {
      return null;
    }
    const meta = GOODS_TYPE_META[goodsType];
    const baseLabel =
      __WEB_BUILD__ && goodsType === 'figure' && figureSourceMode === 'glb-3d' && figureGlbName
        ? figureGlbName.replace(/\.[^.]+$/, '')
        : sourceName;
    const finalName = customName.trim() || `${baseLabel}·${meta.shortLabel}`;
    return {
      name: finalName,
      type: goodsType,
      imageDataUrl: previewResult.dataUrl,
      cushionTextureDataUrl: previewResult.cushionTextureDataUrl,
      quicksandBgDataUrl: previewResult.quicksandBgDataUrl,
      quicksandFgDataUrl: previewResult.quicksandFgDataUrl,
      quicksandPreset: goodsType === 'quicksand' ? quicksandPreset : undefined,
      quicksandSequins: goodsType === 'quicksand' ? quicksandSequins : undefined,
      quicksandRecipes:
        goodsType === 'quicksand'
          ? quicksandRecipes.map((r) => ({ ...r }))
          : undefined,
      badgeFinish: goodsType === 'badge' ? badgeFinish : undefined,
      cardSubType: goodsType === 'card' ? cardSubType : undefined,
      cardPaperFinish: goodsType === 'card' ? cardPaperFinish : undefined,
      holoPattern: goodsType === 'card' ? holoPattern : undefined,
      foilTint: goodsType === 'card' ? foilTint : undefined,
      figureSourceMode:
        goodsType === 'figure'
          ? __WEB_BUILD__
            ? figureSourceMode
            : '2d-sculpt'
          : undefined,
      figureGlbDataUrl:
        __WEB_BUILD__ && goodsType === 'figure' && figureSourceMode === 'glb-3d'
          ? figureGlbDataUrl
          : undefined,
      figureGlbName:
        __WEB_BUILD__ && goodsType === 'figure' && figureSourceMode === 'glb-3d'
          ? figureGlbName
          : undefined,
      figureCutoutDataUrl: previewResult.figureCutoutDataUrl,
      figureFinish: goodsType === 'figure' ? figureFinish : undefined,
      figureBackMode: goodsType === 'figure' ? figureBackMode : undefined,
      figureBaseStyle: goodsType === 'figure' ? figureBaseStyle : undefined,
      figureBaseColor: goodsType === 'figure' ? figureBaseColor : undefined,
      figureMagicGlow: goodsType === 'figure' ? figureMagicGlow : undefined,
      figureNameplate:
        goodsType === 'figure' ? figureNameplate.trim() || baseLabel : undefined,
      figurePackaging: goodsType === 'figure' ? figurePackaging : undefined,
      width: previewResult.width,
      height: previewResult.height,
      defaultWidthInRoom: meta.defaultWidthInRoom,
      defaultSkewY:
        goodsType === 'poster' && posterLeftWallSkew ? LEFT_WALL_SKEW_Y : 0,
    };
  };

  const isPreviewBusy = isSynthesizing || cutoutLoading || wandLoading;
  const isGlbMissing =
    __WEB_BUILD__ &&
    goodsType === 'figure' &&
    figureSourceMode === 'glb-3d' &&
    !figureGlbDataUrl;

  const pillClass = (active: boolean) =>
    active
      ? 'bg-studio-tint text-studio-active'
      : 'bg-studio-soft text-studio-ink hover:bg-studio-soft hover:text-studio-ink';

  const segItemClass = (active: boolean) =>
    active
      ? 'bg-studio-tint text-studio-active'
      : 'text-studio-ink hover:text-studio-ink';

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-studio-soft">
      {/* Hidden image input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* PART 1: Fixed Compact Asset Bar */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) handleFileSelected(file);
        }}
        className="shrink-0 border-b border-studio-line bg-studio-paper px-3 py-2"
      >
        {sourceUrl ? (
          <div className="flex items-center gap-2.5">
            <img
              src={sourceUrl}
              alt={sourceName}
              className="h-8 w-8 shrink-0 rounded-md border border-studio-line bg-studio-soft object-cover"
            />
            <p className="min-w-0 flex-1 truncate text-xs font-medium text-studio-ink">
              {sourceName}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 rounded-md border border-studio-line bg-studio-paper px-2.5 py-1 text-[11px] font-medium text-studio-ink transition hover:bg-studio-soft"
            >
              更换图片
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-studio-line bg-studio-soft py-2 text-xs font-medium text-studio-ink transition hover:border-studio-accent hover:bg-studio-paper"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>上传自定义图片</span>
          </button>
        )}
      </div>

      {/* PART 2a: Fixed-Height Preview Stage */}
      <div className="shrink-0 border-b border-studio-line bg-studio-paper px-3 py-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-medium text-studio-secondary">
            {supportsWand && cutoutMode === 'wand' && wandPickingMode
              ? '点选去除背景'
              : '预览'}
          </span>
          {supportsWand && cutoutMode === 'wand' && wandPickingMode && (
            <button
              type="button"
              onClick={() => setWandPickingMode(false)}
              className="text-[11px] font-medium text-studio-ink hover:underline"
            >
              返回预览
            </button>
          )}
        </div>

        {supportsWand && cutoutMode === 'wand' && wandPickingMode && sourceUrl ? (
          <div className="checkerboard-pastel relative flex h-[172px] select-none items-center justify-center overflow-hidden rounded-lg border border-studio-line">
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
                );
                const ny = Math.max(
                  0,
                  Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))
                );
                setWandSeeds((prev) => [
                  ...prev,
                  { nx, ny, tolerance: wandTolerance },
                ]);
              }}
              className="relative inline-block max-h-[154px] max-w-[90%] cursor-crosshair"
            >
              <img
                src={wandCutoutUrl || sourceUrl}
                alt="点选抠图画布"
                draggable={false}
                className={`block max-h-[154px] max-w-full object-contain transition-opacity duration-150 ${
                  wandLoading ? 'opacity-55' : 'opacity-100'
                }`}
              />
              {wandSeeds.map((seed, idx) => (
                <span
                  key={`${seed.nx}-${seed.ny}-${idx}`}
                  style={{
                    left: `${seed.ny >= 0 ? seed.nx * 100 : 0}%`,
                    top: `${seed.ny * 100}%`,
                  }}
                  className="pointer-events-none absolute flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white bg-studio-brand text-[9px] font-medium text-white shadow"
                >
                  {idx + 1}
                </span>
              ))}
              {wandLoading && (
                <div className="skeleton-shimmer pointer-events-none absolute inset-0 rounded-md opacity-70" />
              )}
            </div>
          </div>
        ) : !sourceUrl &&
          !(__WEB_BUILD__ && goodsType === 'figure' && figureSourceMode === 'glb-3d' && figureGlbDataUrl) ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelected(file);
            }}
            className="checkerboard-pastel flex h-[172px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-studio-line text-studio-secondary transition hover:border-studio-accent hover:text-studio-ink"
          >
            <Upload className="h-5 w-5" />
            <span className="text-xs font-medium">上传自定义图片预览</span>
          </button>
        ) : (
          <div
            onMouseDown={(e) => {
              dragPanRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                initOffX: offsetX,
                initOffY: offsetY,
              };
            }}
            className="checkerboard-pastel relative flex h-[172px] cursor-grab select-none items-center justify-center overflow-hidden rounded-lg border border-studio-line active:cursor-grabbing"
          >
            {previewResult ? (
              <div className="relative flex max-h-[154px] max-w-[90%] items-center justify-center">
                <img
                  src={previewResult.dataUrl}
                  alt="周边预览"
                  draggable={false}
                  className={`max-h-[154px] max-w-full object-contain transition-all duration-150 ${
                    goodsType === 'poster' && posterLeftWallSkew ? '-skew-y-12' : ''
                  } ${isPreviewBusy ? 'opacity-50' : 'opacity-100'}`}
                />
                {isPreviewBusy && (
                  <div className="skeleton-shimmer pointer-events-none absolute inset-0 rounded-md opacity-75" />
                )}
              </div>
            ) : (
              <div
                className={`skeleton-shimmer h-[116px] w-[88px] ${
                  goodsType === 'badge' || cushionShape === 'round'
                    ? 'rounded-full'
                    : 'rounded-xl'
                }`}
              />
            )}
          </div>
        )}

        {/* Compact Zoom Slider */}
        <div className={`mt-2 flex items-center gap-2 ${!sourceUrl ? 'opacity-45' : ''}`}>
          <span className="text-[11px] font-medium text-studio-secondary">缩放</span>
          <input
            type="range"
            min={1}
            max={2.8}
            step={0.05}
            disabled={!sourceUrl}
            value={cropZoom}
            onChange={(e) => setCropZoom(parseFloat(e.target.value))}
            className="pastel-slider flex-1 disabled:cursor-not-allowed"
          />
          <span className="w-8 text-right text-[11px] font-medium tabular-nums text-studio-ink">
            {cropZoom.toFixed(1)}x
          </span>
          <button
            type="button"
            disabled={!sourceUrl}
            onClick={() => {
              setOffsetX(0);
              setOffsetY(0);
              setCropZoom(1);
            }}
            title="重置构图"
            className="flex h-6 w-6 items-center justify-center rounded-md text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink disabled:pointer-events-none"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* PART 2b: Independently Scrollable Categories & Craft Settings */}
      <div className="pastel-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5">
        {/* Goods Type Grid */}
        <div className="grid grid-cols-4 gap-1">
          {GOODS_TABS.map((tab) => {
            const active = goodsType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectGoodsType(tab.id)}
                className={`rounded-md px-1.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                  active
                )}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Single Flat White Craft Settings Section */}
        <div className="space-y-3 rounded-xl border border-studio-line bg-studio-paper p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-studio-secondary">工艺设置</span>
          </div>

          {/* Stand & Keychain smart cutout switch */}
          {(goodsType === 'stand' || goodsType === 'keychain') && (
            <div className="border-b border-studio-line pb-2">
              <ToggleRow
                label="智能人物抠图"
                checked={cutoutMode === 'ai'}
                onChange={(checked) => {
                  userDisabledCutoutRef.current = !checked;
                  setCutoutMode(checked ? 'ai' : 'none');
                }}
              />
            </div>
          )}

          {/* Wand-capable cutout segmented bar */}
          {supportsWand && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-studio-soft p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    userDisabledCutoutRef.current = false;
                    setCutoutMode('ai');
                    setWandPickingMode(false);
                  }}
                  className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                    cutoutMode === 'ai'
                  )}`}
                >
                  自动抠图
                </button>
                <button
                  type="button"
                  onClick={() => {
                    userDisabledCutoutRef.current = false;
                    setCutoutMode('wand');
                    setWandPickingMode(true);
                  }}
                  className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                    cutoutMode === 'wand'
                  )}`}
                >
                  点选抠除
                </button>
                <button
                  type="button"
                  onClick={() => {
                    userDisabledCutoutRef.current = true;
                    setCutoutMode('none');
                    setWandPickingMode(false);
                  }}
                  className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                    cutoutMode === 'none'
                  )}`}
                >
                  原图
                </button>
              </div>

              {cutoutMode === 'wand' && (
                <div className="space-y-2 border-t border-studio-line pt-2">
                  <ToggleRow
                    label="主体防误抠保护"
                    checked={wandProtectSubject}
                    onChange={setWandProtectSubject}
                  />
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-[11px] font-medium text-studio-secondary">
                      容差
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={75}
                      step={1}
                      value={wandTolerance}
                      onChange={(e) => {
                        const nextTol = parseInt(e.target.value, 10);
                        setWandTolerance(nextTol);
                        setWandSeeds((prev) =>
                          prev.length > 0
                            ? prev.map((s, idx) =>
                                idx === prev.length - 1
                                  ? { ...s, tolerance: nextTol }
                                  : s
                              )
                            : prev
                        );
                      }}
                      className="pastel-slider flex-1"
                    />
                    <span className="w-6 text-right text-[11px] font-medium tabular-nums text-studio-ink">
                      {wandTolerance}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWandPickingMode((v) => !v)}
                      className="rounded-md bg-studio-soft px-2.5 py-1 text-[11px] font-medium text-studio-ink transition hover:bg-studio-soft"
                    >
                      {wandPickingMode ? '完成点选' : '进入点选'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={wandSeeds.length === 0}
                        onClick={() => setWandSeeds((prev) => prev.slice(0, -1))}
                        className="flex items-center gap-1 rounded-md bg-studio-soft px-2 py-1 text-[11px] font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-40"
                      >
                        <Undo2 className="h-3 w-3" />
                        <span>撤销</span>
                      </button>
                      <button
                        type="button"
                        disabled={wandSeeds.length === 0}
                        onClick={() => {
                          setWandSeeds([]);
                          setWandCutoutUrl(null);
                        }}
                        className="rounded-md bg-studio-soft px-2 py-1 text-[11px] font-medium text-[#DC2626] transition hover:bg-[#FEF2F2] disabled:opacity-40"
                      >
                        清空
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {goodsType === 'quicksand' && !sourceHasNativeAlpha && (
                <div className="grid grid-cols-2 gap-0.5 rounded-lg bg-studio-soft p-0.5">
                  <button
                    type="button"
                    onClick={() => setQuicksandUsePhotoBg(true)}
                    className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                      quicksandUsePhotoBg
                    )}`}
                  >
                    原图底板
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuicksandUsePhotoBg(false)}
                    className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                      !quicksandUsePhotoBg
                    )}`}
                  >
                    纯色流沙底
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Badge */}
          {goodsType === 'badge' && (
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'glossy', label: '高光' },
                  { id: 'holo', label: '镭射膜' },
                  { id: 'glitter', label: '星幻膜' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBadgeFinish(opt.id)}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${pillClass(
                    badgeFinish === opt.id
                  )}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Stand */}
          {goodsType === 'stand' && (
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'auto', label: '透明轮廓', disabled: !hasTransparency },
                  { id: 'rounded', label: '圆角矩形', disabled: false },
                  { id: 'arch', label: '拱形立牌', disabled: false },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => setAcrylicShape(opt.id)}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                    opt.disabled
                      ? 'cursor-not-allowed bg-studio-soft text-[#C4C4C8]'
                      : pillClass(acrylicShape === opt.id)
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Poster */}
          {goodsType === 'poster' && (
            <div className="space-y-3">
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                  比例
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {(['auto', '2:3', '3:2', '1:1', '3:4'] as const).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setPosterAspect(ar)}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        posterAspect === ar
                      )}`}
                    >
                      {ar === 'auto' ? '原图' : ar}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                  边框
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'washi', label: '和纸胶带' },
                      { id: 'scroll', label: '挂画轴' },
                      { id: 'wood', label: '木框' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPosterFrame(f.id)}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${pillClass(
                        posterFrame === f.id
                      )}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-studio-line pt-2">
                <ToggleRow
                  label="默认贴左墙"
                  checked={posterLeftWallSkew}
                  onChange={setPosterLeftWallSkew}
                />
              </div>
            </div>
          )}

          {/* Keychain */}
          {goodsType === 'keychain' && (
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'clasp', label: '金属扣环' },
                  { id: 'chain', label: '银色珠链' },
                ] as const
              ).map((hw) => (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => setKeychainHardware(hw.id)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                    keychainHardware === hw.id
                  )}`}
                >
                  {hw.label}
                </button>
              ))}
            </div>
          )}

          {/* Cushion */}
          {goodsType === 'cushion' && (
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'square', label: '方形抱枕' },
                  { id: 'round', label: '圆形抱枕' },
                ] as const
              ).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setCushionShape(sh.id)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                    cushionShape === sh.id
                  )}`}
                >
                  {sh.label}
                </button>
              ))}
            </div>
          )}

          {/* Quicksand */}
          {goodsType === 'quicksand' && (
            <div className="space-y-3 border-t border-studio-line pt-2.5">
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                  快捷预设
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(QUICKSAND_PRESETS) as QuicksandPreset[]).map((pid) => {
                    const p = QUICKSAND_PRESETS[pid];
                    const active = quicksandPreset === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => {
                          const nextRecipes = createPresetSandRecipes(pid);
                          const nextCollapsed: Record<string, boolean> = {};
                          nextRecipes.forEach((r, i) => {
                            if (i > 0) nextCollapsed[r.id] = true;
                          });
                          setQuicksandPreset(pid);
                          setQuicksandRecipes(nextRecipes);
                          setCollapsedRecipeIds(nextCollapsed);
                          setInlineColorLayerId(null);
                        }}
                        className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition ${pillClass(
                          active
                        )}`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                          style={{ backgroundColor: p.swatch }}
                        />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layer List Header */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-studio-secondary">
                    流沙分层
                  </span>
                  <button
                    type="button"
                    disabled={quicksandRecipes.length >= 3}
                    onClick={() => {
                      const fallbackChoices: Array<
                        Pick<SandLayer, 'color' | 'shape' | 'size' | 'density'>
                      > = [
                        { color: '#7EC8FF', shape: 'crystal', size: 1.4, density: 'accent' },
                        { color: '#FFD56B', shape: 'star', size: 1.15, density: 'standard' },
                        { color: '#FFB7D5', shape: 'sakura', size: 1.5, density: 'accent' },
                      ];
                      const pick =
                        fallbackChoices[quicksandRecipes.length % fallbackChoices.length];
                      const newId = createSandLayerId();
                      setQuicksandRecipes((prev) =>
                        prev.length >= 3
                          ? prev
                          : [
                              ...prev,
                              {
                                id: newId,
                                color: pick.color,
                                shape: pick.shape,
                                size: pick.size,
                                density: pick.density,
                              },
                            ]
                      );
                      setCollapsedRecipeIds((prev) => {
                        const next: Record<string, boolean> = { ...prev };
                        delete next[newId];
                        return next;
                      });
                    }}
                    className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-studio-ink transition hover:bg-studio-soft disabled:cursor-not-allowed disabled:text-studio-secondary disabled:hover:bg-transparent"
                  >
                    <Plus className="h-3 w-3" />
                    <span>
                      {quicksandRecipes.length >= 3
                        ? '已满 (3/3)'
                        : `添加 (${quicksandRecipes.length}/3)`}
                    </span>
                  </button>
                </div>

                {/* Compact Photoshop-style Collapsible Layer Rows */}
                <div className="divide-y divide-[#ECECEF] border-t border-studio-line">
                  {quicksandRecipes.map((layer, idx) => {
                    const isCollapsed = Boolean(collapsedRecipeIds[layer.id]);
                    const isColorOpen = inlineColorLayerId === layer.id;
                    const shapeShort =
                      QUICKSAND_SHAPE_META.find((m) => m.id === layer.shape)?.short ?? '圆砂';
                    const densityLabel =
                      SAND_DENSITY_META.find((d) => d.id === layer.density)?.label ?? '标准';

                    return (
                      <div key={layer.id} className="py-1.5">
                        {/* Clickable whole-row layer header */}
                        <div
                          onClick={() =>
                            setCollapsedRecipeIds((prev) => ({
                              ...prev,
                              [layer.id]: !prev[layer.id],
                            }))
                          }
                          className="-mx-1 flex cursor-pointer items-center justify-between gap-2 rounded-md px-1 py-1 transition hover:bg-studio-soft"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInlineColorLayerId((prev) =>
                                  prev === layer.id ? null : layer.id
                                );
                              }}
                              title="调整颜色"
                              className={`h-4 w-4 shrink-0 rounded-full border transition ${
                                isColorOpen
                                  ? 'border-studio-accent ring-2 ring-studio-accent/20'
                                  : 'border-black/15 hover:scale-110'
                              }`}
                              style={{ backgroundColor: layer.color }}
                            />
                            <span className="shrink-0 text-xs font-medium text-studio-ink">
                              流沙 #{idx + 1}
                            </span>
                            <span className="truncate text-[11px] text-studio-secondary">
                              {shapeShort} · {layer.size.toFixed(2)}x · {densityLabel}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-0.5">
                            {quicksandRecipes.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (inlineColorLayerId === layer.id) {
                                    setInlineColorLayerId(null);
                                  }
                                  setQuicksandRecipes((prev) =>
                                    prev.length > 1
                                      ? prev.filter((item) => item.id !== layer.id)
                                      : prev
                                  );
                                }}
                                title="移除"
                                className="flex h-5 w-5 items-center justify-center rounded text-studio-secondary transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                            <span className="flex h-5 w-5 items-center justify-center text-studio-secondary">
                              {isCollapsed ? (
                                <ChevronRight className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Inline Color Picker (in-flow, no nested modal) */}
                        {isColorOpen && (
                          <InlineColorPicker
                            color={layer.color}
                            onChange={(hex) => updateSandLayer(layer.id, { color: hex })}
                            swatches={QUICKSAND_SWATCH_PALETTE}
                            onClose={() => setInlineColorLayerId(null)}
                          />
                        )}

                        {/* Expanded Layer Controls */}
                        {!isCollapsed && (
                          <div className="mt-2 space-y-2.5 pb-1 pl-6 pr-0.5">
                            {/* Shape */}
                            <div>
                              <span className="mb-1 block text-[11px] font-medium text-studio-secondary">
                                形状
                              </span>
                              <div className="grid grid-cols-3 gap-1">
                                {QUICKSAND_SHAPE_META.map((sh) => (
                                  <button
                                    key={sh.id}
                                    type="button"
                                    onClick={() => updateSandLayer(layer.id, { shape: sh.id })}
                                    className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition ${pillClass(
                                      layer.shape === sh.id
                                    )}`}
                                  >
                                    {sh.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Grain Size (single continuous slider only) */}
                            <div className="flex items-center gap-2">
                              <span className="shrink-0 text-[11px] font-medium text-studio-secondary">
                                粒径
                              </span>
                              <input
                                type="range"
                                min={0.4}
                                max={2.2}
                                step={0.05}
                                value={layer.size}
                                onChange={(e) =>
                                  updateSandLayer(layer.id, {
                                    size: parseFloat(e.target.value),
                                  })
                                }
                                className="pastel-slider flex-1"
                              />
                              <span className="w-9 text-right text-[11px] font-medium tabular-nums text-studio-ink">
                                {layer.size.toFixed(2)}x
                              </span>
                            </div>

                            {/* Density Segmented Control */}
                            <div className="flex items-center gap-2">
                              <span className="shrink-0 text-[11px] font-medium text-studio-secondary">
                                浓度
                              </span>
                              <div className="grid flex-1 grid-cols-3 gap-0.5 rounded-lg bg-studio-soft p-0.5">
                                {SAND_DENSITY_META.map((dm) => (
                                  <button
                                    key={dm.id}
                                    type="button"
                                    onClick={() => updateSandLayer(layer.id, { density: dm.id })}
                                    className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                                      layer.density === dm.id
                                    )}`}
                                  >
                                    {dm.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Card */}
          {goodsType === 'card' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-studio-soft p-0.5">
                {(
                  [
                    { id: 'photocard', label: '小卡' },
                    { id: 'clearcard', label: '透卡' },
                    { id: 'holocard', label: '镭射卡' },
                    { id: 'foilcard', label: '闪光卡' },
                  ] as const
                ).map((ct) => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => handleSelectCardSubType(ct.id)}
                    className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                      cardSubType === ct.id
                    )}`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: '5.5:8.5', label: '标准小卡' },
                    { id: '1:1', label: '方形色纸' },
                  ] as const
                ).map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => setCardAspect(ar.id)}
                    className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                      cardAspect === ar.id
                    )}`}
                  >
                    {ar.label}
                  </button>
                ))}
              </div>

              {cardSubType === 'photocard' && (
                <div className="space-y-2 border-t border-studio-line pt-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCardPaperFinish('matte')}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        cardPaperFinish === 'matte'
                      )}`}
                    >
                      哑光
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardPaperFinish('glossy')}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        cardPaperFinish === 'glossy'
                      )}`}
                    >
                      亮面
                    </button>
                  </div>
                  <ToggleRow
                    label="拍立得白边"
                    checked={polaroidFrame}
                    onChange={setPolaroidFrame}
                  />
                  {polaroidFrame && (
                    <input
                      type="text"
                      value={polaroidCaption}
                      onChange={(e) => setPolaroidCaption(e.target.value)}
                      placeholder="底部签名文字..."
                      className="w-full rounded-lg border border-studio-line bg-studio-soft px-2.5 py-1.5 text-xs text-studio-ink outline-none placeholder:text-studio-secondary focus:border-studio-accent focus:bg-studio-paper"
                    />
                  )}
                </div>
              )}

              {cardSubType === 'clearcard' && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'camera', label: '相机框' },
                      { id: 'music', label: '播放器' },
                      { id: 'minimal', label: '纯透明' },
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setClearCardTemplate(tpl.id)}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        clearCardTemplate === tpl.id
                      )}`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              )}

              {cardSubType === 'holocard' && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'rainbow', label: '彩虹镭射' },
                      { id: 'shattered', label: '碎玻璃' },
                      { id: 'starlight', label: '星幻细闪' },
                    ] as const
                  ).map((hp) => (
                    <button
                      key={hp.id}
                      type="button"
                      onClick={() => setHoloPattern(hp.id)}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        holoPattern === hp.id
                      )}`}
                    >
                      {hp.label}
                    </button>
                  ))}
                </div>
              )}

              {cardSubType === 'foilcard' && (
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'gold', label: '烫金边' },
                      { id: 'silver', label: '烫银边' },
                    ] as const
                  ).map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      onClick={() => setFoilTint(ft.id)}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${pillClass(
                        foilTint === ft.id
                      )}`}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Figure */}
          {goodsType === 'figure' && (
            <div className="space-y-3 border-t border-studio-line pt-2.5">
              {__WEB_BUILD__ && (
                <>
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                      模型来源
                    </span>
                    <div className="grid grid-cols-2 gap-0.5 rounded-lg bg-studio-soft p-0.5">
                      <button
                        type="button"
                        onClick={() => setFigureSourceMode('2d-sculpt')}
                        className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                          figureSourceMode === '2d-sculpt'
                        )}`}
                      >
                        2D 生成浮雕
                      </button>
                      <button
                        type="button"
                        onClick={() => setFigureSourceMode('glb-3d')}
                        className={`rounded-md py-1 text-[11px] font-medium transition ${segItemClass(
                          figureSourceMode === 'glb-3d'
                        )}`}
                      >
                        导入 GLB
                      </button>
                    </div>
                  </div>

                  {figureSourceMode === 'glb-3d' && (
                    <div>
                      <input
                        ref={glbInputRef}
                        type="file"
                        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleGlbSelected(file);
                          e.target.value = '';
                        }}
                      />
                      <div
                        onClick={() => glbInputRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file) handleGlbSelected(file);
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed border-studio-line bg-studio-soft px-3 py-2 transition hover:border-studio-accent"
                      >
                        <Upload className="h-4 w-4 shrink-0 text-studio-ink" />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-studio-ink">
                          {figureGlbName || '选择 .glb / .gltf 文件'}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}

              {(!__WEB_BUILD__ || figureSourceMode === '2d-sculpt') && (
                <>
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                      涂装
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'pvc', label: 'PVC 半哑光' },
                          { id: 'pearl', label: '珠光漆' },
                          { id: 'crystal', label: '水晶透明' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFigureFinish(f.id)}
                          className={`rounded-md px-1.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                            figureFinish === f.id
                          )}`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                      背壳
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'ivory', label: '象牙白' },
                          { id: 'warm-grey', label: '暖灰' },
                          { id: 'character-tint', label: '角色主色' },
                        ] as const
                      ).map((bm) => (
                        <button
                          key={bm.id}
                          type="button"
                          onClick={() => setFigureBackMode(bm.id)}
                          className={`rounded-md px-1.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                            figureBackMode === bm.id
                          )}`}
                        >
                          {bm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Base & Nameplate */}
              <div className="space-y-2.5 border-t border-studio-line pt-2.5">
                <span className="block text-[11px] font-medium text-studio-secondary">
                  地台
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'classic', label: '圆形底座' },
                      { id: 'acrylic-star', label: '亚克力星芒' },
                      { id: 'magic-circle', label: '魔法阵' },
                      { id: 'terrain-grass', label: '草地石板' },
                    ] as const
                  ).map((bs) => (
                    <button
                      key={bs.id}
                      type="button"
                      onClick={() => setFigureBaseStyle(bs.id)}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${pillClass(
                        figureBaseStyle === bs.id
                      )}`}
                    >
                      {bs.label}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowFigureColorPicker((v) => !v)}
                      className={`flex items-center gap-1.5 rounded-md border px-2 py-1 transition ${
                        showFigureColorPicker
                          ? 'border-studio-accent bg-studio-soft'
                          : 'border-studio-line bg-studio-paper hover:border-studio-accent'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: figureBaseColor }}
                      />
                      <span className="font-mono text-[10px] font-medium text-studio-ink">
                        {figureBaseColor.toUpperCase()}
                      </span>
                    </button>
                    {['#282B3A', '#FFF8FC', '#FF6EA8', '#58B8FF', '#955BFF', '#FFD447'].map(
                      (hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setFigureBaseColor(hex)}
                          className={`h-4 w-4 rounded-full border transition hover:scale-110 ${
                            figureBaseColor.toUpperCase() === hex
                              ? 'border-studio-accent ring-1 ring-studio-accent ring-offset-1'
                              : 'border-black/15'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      )
                    )}
                  </div>

                  {showFigureColorPicker && (
                    <InlineColorPicker
                      color={figureBaseColor}
                      onChange={(hex) => setFigureBaseColor(hex)}
                      onClose={() => setShowFigureColorPicker(false)}
                    />
                  )}
                </div>

                {figureBaseStyle === 'magic-circle' && (
                  <ToggleRow
                    label="魔法阵微光"
                    checked={figureMagicGlow}
                    onChange={setFigureMagicGlow}
                  />
                )}

                <input
                  type="text"
                  value={figureNameplate}
                  onChange={(e) => setFigureNameplate(e.target.value)}
                  placeholder="铭牌刻字..."
                  className="w-full rounded-lg border border-studio-line bg-studio-soft px-2.5 py-1.5 text-xs text-studio-ink outline-none placeholder:text-studio-secondary focus:border-studio-accent focus:bg-studio-paper"
                />
              </div>

              {/* Packaging */}
              <div className="border-t border-studio-line pt-2.5">
                <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                  包装形态
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'bare', label: '裸摆' },
                      { id: 'dustbox', label: '防尘罩' },
                      { id: 'windowbox', label: '开窗彩盒' },
                    ] as const
                  ).map((pk) => (
                    <button
                      key={pk.id}
                      type="button"
                      onClick={() => setFigurePackaging(pk.id)}
                      className={`rounded-md px-1.5 py-1.5 text-[11px] font-medium transition ${pillClass(
                        figurePackaging === pk.id
                      )}`}
                    >
                      {pk.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PART 3: Sticky Footer */}
      <div className="shrink-0 space-y-2 border-t border-studio-line bg-studio-paper px-3 py-2.5">
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="输入周边名称..."
          className="w-full rounded-lg border border-studio-line bg-studio-soft px-2.5 py-1.5 text-xs font-medium text-studio-ink outline-none transition placeholder:text-studio-secondary focus:border-studio-accent focus:bg-studio-paper"
        />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!previewResult || isGlbMissing}
            onClick={() => {
              const payload = buildPayload();
              if (payload) onSaveToBox(payload);
            }}
            className="rounded-lg border border-studio-line bg-studio-paper py-2 text-xs font-medium text-studio-ink transition hover:bg-studio-soft disabled:opacity-40"
          >
            存入谷子盒
          </button>
          <button
            type="button"
            disabled={!previewResult || isGlbMissing}
            onClick={() => {
              const payload = buildPayload();
              if (payload) onCreateAndPlace(payload);
            }}
            className="rounded-lg bg-studio-brand py-2 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-40"
          >
            摆入房间
          </button>
        </div>
      </div>
    </div>
  );
};
