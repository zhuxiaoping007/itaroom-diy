import {
  AtmosphereMode,
  BeddingConfig,
  GoodsAsset,
  GoodsType,
  QuicksandPreset,
  QuicksandShape,
  SandLayer,
  SandLayerDensity,
} from '../types/room';

// Unified 1 unit = 1 meter L-shaped isometric diorama scale
export const ROOM_SIZE = 4.5;
export const ROOM_HALF = ROOM_SIZE / 2; // 2.25 (X: -2.25..+2.25, Z: -2.25..+2.25)
export const WALL_HEIGHT = 2.65;
export const WALL_THICK = 0.18;
export const FLOOR_THICK = 0.22;

// 45° isometric micro-tilt perspective matching Reference Image 2
export const GOLDEN_CAM_POS: [number, number, number] = [6.8, 5.4, 6.8];
export const GOLDEN_CAM_TARGET: [number, number, number] = [-0.08, 1.08, -0.08];
export const CAM_FOV = 29;

export const LEFT_WALL_SKEW_Y = -0.22;

export const DEFAULT_BEDDING: BeddingConfig = {
  duvetColor: '#EFECE5',
  sheetColor: '#9FBAAE',
  pillowColor: '#F3EFE8',
  presetPattern: 'solid',
  printMode: 'single',
  printScale: 1,
};

/**
 * Strictly normalized metric physical height (meters) per goods type when userScale = 1.0.
 */
export const PHYSICAL_GOODS_HEIGHT_M: Record<GoodsType, number> = {
  badge: 0.15,
  keychain: 0.16,
  stand: 0.24,
  poster: 0.62,
  cushion: 0.42,
  quicksand: 0.15, // ~0.105m wide x 0.15m high x 0.032m thick visual block
  card: 0.17,      // ~5.5:8.5 collectible card or 1:1 shikishi
  figure: 0.25,    // 1/7 scale collectible PVC figure (~25cm total height)
};

export const QUICKSAND_PRESETS: Record<
  QuicksandPreset,
  {
    name: string;
    swatch: string;
    bgTop: string;
    bgBottom: string;
    particles: [string, string, string];
    recipes: Array<Omit<SandLayer, 'id'>>;
  }
> = {
  galaxy: {
    name: '星河银蓝',
    swatch: '#3B9BFF',
    bgTop: '#B9DCFF',
    bgBottom: '#658CE0',
    particles: ['#3B9BFF', '#A86BFF', '#FFE169'],
    recipes: [
      { color: '#3B9BFF', shape: 'sand', size: 0.55, density: 'base' },
      { color: '#A86BFF', shape: 'crystal', size: 1.45, density: 'accent' },
      { color: '#FFE169', shape: 'star', size: 1.05, density: 'standard' },
    ],
  },
  sakura: {
    name: '樱花细闪粉',
    swatch: '#FF6EA8',
    bgTop: '#FFE4F0',
    bgBottom: '#F59CC2',
    particles: ['#FF6EA8', '#FFD447', '#FFF5FA'],
    recipes: [
      { color: '#FF6EA8', shape: 'sand', size: 0.55, density: 'base' },
      { color: '#FFD447', shape: 'star', size: 1.05, density: 'standard' },
      { color: '#FFF5FA', shape: 'sakura', size: 1.5, density: 'accent' },
    ],
  },
  sunsetGold: {
    name: '碎金落日',
    swatch: '#FF6B4A',
    bgTop: '#FFE5BD',
    bgBottom: '#EE8C66',
    particles: ['#FF6B4A', '#FFC837', '#FFF2B8'],
    recipes: [
      { color: '#FF6B4A', shape: 'sand', size: 0.6, density: 'base' },
      { color: '#FFC837', shape: 'hex', size: 1.1, density: 'standard' },
      { color: '#FFF2B8', shape: 'star', size: 1.5, density: 'accent' },
    ],
  },
  aurora: {
    name: '极光幻彩紫',
    swatch: '#955BFF',
    bgTop: '#DFCCFF',
    bgBottom: '#7E65D9',
    particles: ['#955BFF', '#22E5C4', '#FF75B5'],
    recipes: [
      { color: '#955BFF', shape: 'sand', size: 0.55, density: 'base' },
      { color: '#22E5C4', shape: 'hex', size: 1.05, density: 'standard' },
      { color: '#FF75B5', shape: 'heart', size: 1.5, density: 'accent' },
    ],
  },
  snow: {
    name: '雪夜纯白',
    swatch: '#58B8FF',
    bgTop: '#F7FBFF',
    bgBottom: '#C5D8EC',
    particles: ['#FFFFFF', '#58B8FF', '#FFE680'],
    recipes: [
      { color: '#FFFFFF', shape: 'sand', size: 0.55, density: 'base' },
      { color: '#58B8FF', shape: 'crystal', size: 1.25, density: 'standard' },
    ],
  },
};

export const QUICKSAND_SWATCH_PALETTE: Array<{ hex: string; label: string }> = [
  { hex: '#FFFFFF', label: '珠光纯白' },
  { hex: '#FFB7D5', label: '樱花软粉' },
  { hex: '#7EC8FF', label: '晴空冰蓝' },
  { hex: '#FFD56B', label: '碎金蜂蜜' },
  { hex: '#C59BFF', label: '星云淡紫' },
  { hex: '#7FF0D8', label: '薄荷冰绿' },
  { hex: '#FFA07A', label: '落日蜜桃' },
  { hex: '#FF6B8B', label: '草莓红宝石' },
];

export const QUICKSAND_SHAPE_META: Array<{
  id: QuicksandShape;
  label: string;
  short: string;
}> = [
  { id: 'sand', label: '圆砂', short: '圆砂' },
  { id: 'hex', label: '六角亮片', short: '六角' },
  { id: 'star', label: '小星星', short: '星星' },
  { id: 'heart', label: '爱心', short: '爱心' },
  { id: 'sakura', label: '樱花', short: '樱花' },
  { id: 'crystal', label: '碎钻冰晶', short: '碎钻' },
];

export const SAND_DENSITY_META: Array<{
  id: SandLayerDensity;
  label: string;
}> = [
  { id: 'accent', label: '少许' },
  { id: 'standard', label: '标准' },
  { id: 'base', label: '打底' },
];

export const SAND_DENSITY_WEIGHT: Record<SandLayerDensity, number> = {
  accent: 0.45,
  standard: 1.0,
  base: 1.85,
};

const VALID_SHAPES = new Set<QuicksandShape>([
  'sand',
  'hex',
  'star',
  'heart',
  'sakura',
  'crystal',
]);

let sandIdSeq = 1;
export function createSandLayerId(): string {
  sandIdSeq += 1;
  return `sand-${Date.now().toString(36)}-${sandIdSeq}`;
}

export function createPresetSandRecipes(presetId: QuicksandPreset): SandLayer[] {
  const preset = QUICKSAND_PRESETS[presetId] ?? QUICKSAND_PRESETS.sakura;
  return preset.recipes.map((r, idx) => ({
    id: `sand-${presetId}-${idx + 1}`,
    color: r.color,
    shape: r.shape,
    size: r.size,
    density: r.density,
  }));
}

export function resolveQuicksandRecipes(
  source: Pick<
    GoodsAsset,
    | 'quicksandRecipes'
    | 'quicksandPreset'
    | 'quicksandColors'
    | 'quicksandShapes'
    | 'quicksandGrainSize'
    | 'quicksandSequins'
  >
): SandLayer[] {
  if (Array.isArray(source.quicksandRecipes) && source.quicksandRecipes.length > 0) {
    return source.quicksandRecipes.slice(0, 3).map((r, idx) => ({
      id: typeof r.id === 'string' && r.id ? r.id : `sand-norm-${idx + 1}`,
      color: typeof r.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(r.color)
        ? r.color
        : '#FFFFFF',
      shape: VALID_SHAPES.has(r.shape) ? r.shape : 'sand',
      size: Math.max(0.4, Math.min(2.2, Number(r.size) || 1.0)),
      density:
        r.density === 'accent' || r.density === 'standard' || r.density === 'base'
          ? r.density
          : 'standard',
    }));
  }

  // Legacy quicksandColors / quicksandShapes / quicksandGrainSize migration
  const hasLegacyColors =
    Array.isArray(source.quicksandColors) && source.quicksandColors.length > 0;
  const hasLegacyShapes =
    Array.isArray(source.quicksandShapes) && source.quicksandShapes.length > 0;

  if (hasLegacyColors || hasLegacyShapes) {
    const preset = QUICKSAND_PRESETS[source.quicksandPreset ?? 'sakura'] ?? QUICKSAND_PRESETS.sakura;
    const cols = hasLegacyColors ? source.quicksandColors! : [...preset.particles];
    const shps = hasLegacyShapes
      ? source.quicksandShapes!.filter((s) => VALID_SHAPES.has(s))
      : (['sand', source.quicksandSequins === 'heart' ? 'heart' : 'star'] as QuicksandShape[]);
    const baseSize = Math.max(0.4, Math.min(2.2, Number(source.quicksandGrainSize) || 1.0));
    const count = Math.min(3, Math.max(cols.length, Math.min(3, shps.length || 1)));
    const layers: SandLayer[] = [];
    for (let i = 0; i < count; i++) {
      layers.push({
        id: `sand-migrated-${i + 1}`,
        color: cols[i % cols.length],
        shape: shps[i % Math.max(1, shps.length)] ?? 'sand',
        size: baseSize,
        density: i === 0 ? 'base' : 'standard',
      });
    }
    return layers;
  }

  const baseRecipes = createPresetSandRecipes(source.quicksandPreset ?? 'sakura');
  if (source.quicksandSequins === 'heart' && baseRecipes.length > 1) {
    baseRecipes[1] = { ...baseRecipes[1], shape: 'heart' };
  }
  return baseRecipes;
}

export const GOODS_TYPE_META: Record<
  GoodsType,
  {
    label: string;
    shortLabel: string;
    defaultWidthInRoom: number;
    badgeBg: string;
    badgeText: string;
    hint: string;
  }
> = {
  badge: {
    label: '吧唧徽章',
    shortLabel: '吧唧',
    defaultWidthInRoom: 0.15,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '金属3D立体圆徽章，默认吸附在书桌上方大洞洞板上',
  },
  stand: {
    label: '亚克力立牌',
    shortLabel: '立牌',
    defaultWidthInRoom: 0.2,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '支持AI自动人物抠图生成异形透明包边，适合摆在发光痛柜与桌面亚克力盒内',
  },
  poster: {
    label: '海报 / 挂画',
    shortLabel: '海报',
    defaultWidthInRoom: 0.46,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '可悬挂在洞洞板上方或右侧床墙上，自动贴合墙面法线',
  },
  keychain: {
    label: '亚克力钥匙扣',
    shortLabel: '钥匙扣',
    defaultWidthInRoom: 0.14,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '支持AI人物抠图+透明包边，默认挂在木质洞洞板上',
  },
  cushion: {
    label: '抱枕 / 靠垫',
    shortLabel: '抱枕',
    defaultWidthInRoom: 0.42,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '3D实心方形绒布抱枕（42×42×15cm），默认斜靠在右侧单人床上',
  },
  quicksand: {
    label: '流麻亚克力',
    shortLabel: '流麻',
    defaultWidthInRoom: 0.105,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '厚实晶莹流沙麻将砖，点击放大检视可180°颠倒看真实阻尼流沙飘落！',
  },
  card: {
    label: '纸片 / 小卡',
    shortLabel: '纸片谷',
    defaultWidthInRoom: 0.11,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '支持拍立得小卡、PVC透卡、彩虹镭射卡与逆向烫金闪卡，3D检视可看动态闪光',
  },
  figure: {
    label: '3D 手办',
    shortLabel: '手办',
    defaultWidthInRoom: 0.16,
    badgeBg: 'bg-[#F1F2F6]',
    badgeText: 'text-[#52525B]',
    hint: '距离场立体浮雕 1/7 手办（支持 PVC/珠光/水晶涂装、魔法阵发光地台、防尘罩微射灯与开窗彩盒），3D 检视可开启电动展台自动旋转',
  },
};

export const ATMOSPHERE_META: Record<
  AtmosphereMode,
  { label: string; desc: string }
> = {
  afternoon: { label: '午后晴天', desc: '窗外明媚日光与展示柜暖光灯带交织' },
  sunset: { label: '黄昏暖阳', desc: '温柔橙金长投影与温馨串灯' },
  night: { label: '夜间电竞', desc: '深蓝夜色 + 痛柜射灯、发光画框与串灯点亮' },
};
