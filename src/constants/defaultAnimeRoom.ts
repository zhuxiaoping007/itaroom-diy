import { moonHarbor } from './moonHarbor';
import {
  GoodsAsset,
  GoodsSynthesisOptions,
  PlacedGoodsItem,
  RoomPersistedState,
} from '../types/room';
import { ANIME_ART } from './animeAssets';
import {
  createPresetSandRecipes,
  DEFAULT_BEDDING,
  GOODS_TYPE_META,
} from './roomConfig';
import { loadImage } from '../utils/imageLoader';
import { synthesizeGoods } from '../utils/goodsSynthesizer';

export interface DecoratedRoomPayload {
  goodsBox: GoodsAsset[];
  roomState: RoomPersistedState;
}

function makeBaseSynthOptions(
  overrides: Partial<GoodsSynthesisOptions> & Pick<GoodsSynthesisOptions, 'type'>
): GoodsSynthesisOptions {
  return {
    offsetX: 0,
    offsetY: 0,
    cropZoom: 1,
    hasTransparency: false,
    badgeFinish: 'holo',
    acrylicShape: 'rounded',
    posterFrame: 'washi',
    posterAspect: '3:4',
    keychainHardware: 'clasp',
    cushionShape: 'square',
    quicksandPreset: 'sakura',
    quicksandSequins: 'star',
    quicksandRecipes: createPresetSandRecipes('sakura'),
    quicksandUsePhotoBg: true,
    cardSubType: 'holocard',
    cardAspect: '5.5:8.5',
    cardPaperFinish: 'glossy',
    polaroidFrame: false,
    polaroidCaption: '',
    clearCardTemplate: 'minimal',
    holoPattern: 'rainbow',
    foilTint: 'gold',
    figureSourceMode: '2d-sculpt',
    figureGlbName: '',
    figureFinish: 'pvc',
    figureBackMode: 'ivory',
    figureBaseStyle: 'classic',
    figureBaseColor: '#282B3A',
    figureMagicGlow: true,
    figureNameplate: '',
    figurePackaging: 'bare',
    ...overrides,
  };
}

interface DemoAssetSpec {
  id: string;
  name: string;
  imageDataUrl: string;
  synth: Partial<GoodsSynthesisOptions> & Pick<GoodsSynthesisOptions, 'type'>;
  createdOffset: number;
}

const DEMO_ASSET_SPECS: DemoAssetSpec[] = [
  // 1. Pegboard Holo/Glitter Tin Badges
  {
    id: 'demo-badge-frieren',
    name: '芙莉莲·镭射吧唧',
    imageDataUrl: ANIME_ART.charFrieren.dataUrl,
    synth: { type: 'badge', badgeFinish: 'holo', cropZoom: 1.08, offsetY: 0.08 },
    createdOffset: 1,
  },
  {
    id: 'demo-badge-bocchi',
    name: '波奇酱·星幻吧唧',
    imageDataUrl: ANIME_ART.charBocchi.dataUrl,
    synth: { type: 'badge', badgeFinish: 'glitter', cropZoom: 1.08, offsetY: 0.06 },
    createdOffset: 2,
  },
  {
    id: 'demo-badge-ai',
    name: '星野爱·镭射吧唧',
    imageDataUrl: ANIME_ART.charAi.dataUrl,
    synth: { type: 'badge', badgeFinish: 'holo', cropZoom: 1.05, offsetY: 0.06 },
    createdOffset: 3,
  },
  {
    id: 'demo-badge-anya',
    name: '阿尼亚·高光吧唧',
    imageDataUrl: ANIME_ART.charAnya.dataUrl,
    synth: { type: 'badge', badgeFinish: 'glossy', cropZoom: 1.08, offsetY: 0.08 },
    createdOffset: 4,
  },
  {
    id: 'demo-badge-gojo',
    name: '五条悟·星幻吧唧',
    imageDataUrl: ANIME_ART.charGojo.dataUrl,
    synth: { type: 'badge', badgeFinish: 'glitter', cropZoom: 1.05, offsetY: 0.05 },
    createdOffset: 5,
  },

  // 2. Pegboard Keychains & Cards
  {
    id: 'demo-keychain-kita',
    name: '喜多郁代·挂件',
    imageDataUrl: ANIME_ART.charKita.dataUrl,
    synth: { type: 'keychain', keychainHardware: 'chain', acrylicShape: 'rounded', cropZoom: 1.06 },
    createdOffset: 6,
  },
  {
    id: 'demo-keychain-fern',
    name: '菲伦·挂件',
    imageDataUrl: ANIME_ART.charFern.dataUrl,
    synth: { type: 'keychain', keychainHardware: 'clasp', acrylicShape: 'rounded', cropZoom: 1.06 },
    createdOffset: 7,
  },
  {
    id: 'demo-card-ai-holo',
    name: '星野爱·彩虹镭射卡',
    imageDataUrl: ANIME_ART.charAi.dataUrl,
    synth: { type: 'card', cardSubType: 'holocard', holoPattern: 'rainbow', cardAspect: '5.5:8.5' },
    createdOffset: 8,
  },
  {
    id: 'demo-card-violet-foil',
    name: '薇尔莉特·烫金卡',
    imageDataUrl: ANIME_ART.charViolet.dataUrl,
    synth: { type: 'card', cardSubType: 'foilcard', foilTint: 'gold', cardAspect: '5.5:8.5' },
    createdOffset: 9,
  },
  {
    id: 'demo-card-kita-foil',
    name: '喜多郁代·碎玻璃卡',
    imageDataUrl: ANIME_ART.charKita.dataUrl,
    synth: { type: 'card', cardSubType: 'holocard', holoPattern: 'shattered', cardAspect: '5.5:8.5' },
    createdOffset: 10,
  },
  {
    id: 'demo-card-ds-polaroid',
    name: '鬼灭之刃·拍立得',
    imageDataUrl: ANIME_ART.demonslayerKv.dataUrl,
    synth: {
      type: 'card',
      cardSubType: 'photocard',
      cardPaperFinish: 'glossy',
      polaroidFrame: true,
      polaroidCaption: 'Kimetsu no Yaiba',
    },
    createdOffset: 11,
  },

  // 3. Wall Posters
  {
    id: 'demo-poster-bocchi-wide',
    name: '孤独摇滚·木框横画',
    imageDataUrl: ANIME_ART.bocchiBanner.dataUrl,
    synth: { type: 'poster', posterFrame: 'wood', posterAspect: '3:2' },
    createdOffset: 12,
  },
  {
    id: 'demo-poster-frieren-scroll',
    name: '芙莉莲·挂画轴',
    imageDataUrl: ANIME_ART.frierenKv.dataUrl,
    synth: { type: 'poster', posterFrame: 'scroll', posterAspect: '2:3' },
    createdOffset: 13,
  },
  {
    id: 'demo-poster-oshinoko',
    name: '我推的孩子·和纸海报',
    imageDataUrl: ANIME_ART.oshinokoKv.dataUrl,
    synth: { type: 'poster', posterFrame: 'washi', posterAspect: '3:4' },
    createdOffset: 14,
  },
  {
    id: 'demo-poster-spyxfamily',
    name: '间谍过家家·和纸海报',
    imageDataUrl: ANIME_ART.spyxfamilyKv.dataUrl,
    synth: { type: 'poster', posterFrame: 'washi', posterAspect: '3:4' },
    createdOffset: 15,
  },

  // 4. Showcase 3D Figures
  {
    id: 'demo-fig-frieren',
    name: '芙莉莲·1/7手办',
    imageDataUrl: ANIME_ART.frierenKv.dataUrl,
    synth: {
      type: 'figure',
      figureFinish: 'pvc',
      figureBackMode: 'ivory',
      figureBaseStyle: 'acrylic-star',
      figureBaseColor: '#DCEEFF',
      figureNameplate: 'FRIEREN',
      figurePackaging: 'bare',
    },
    createdOffset: 16,
  },
  {
    id: 'demo-fig-gojo',
    name: '五条悟·防尘箱手办',
    imageDataUrl: ANIME_ART.charGojo.dataUrl,
    synth: {
      type: 'figure',
      figureFinish: 'pvc',
      figureBackMode: 'warm-grey',
      figureBaseStyle: 'magic-circle',
      figureBaseColor: '#2B6CB0',
      figureMagicGlow: true,
      figureNameplate: 'SATORU GOJO',
      figurePackaging: 'dustbox',
    },
    createdOffset: 17,
  },
  {
    id: 'demo-fig-nezuko',
    name: '祢豆子·草地手办',
    imageDataUrl: ANIME_ART.charNezuko.dataUrl,
    synth: {
      type: 'figure',
      figureFinish: 'pearl',
      figureBackMode: 'ivory',
      figureBaseStyle: 'terrain-grass',
      figureBaseColor: '#6E9A5E',
      figureNameplate: 'NEZUKO',
      figurePackaging: 'bare',
    },
    createdOffset: 18,
  },
  {
    id: 'demo-fig-violet',
    name: '薇尔莉特·珠光手办',
    imageDataUrl: ANIME_ART.violetKv.dataUrl,
    synth: {
      type: 'figure',
      figureFinish: 'pearl',
      figureBackMode: 'ivory',
      figureBaseStyle: 'classic',
      figureBaseColor: '#282B3A',
      figureNameplate: 'VIOLET',
      figurePackaging: 'bare',
    },
    createdOffset: 19,
  },

  // 5. Acrylic Stands
  {
    id: 'demo-stand-fern',
    name: '菲伦·拱形立牌',
    imageDataUrl: ANIME_ART.charFern.dataUrl,
    synth: { type: 'stand', acrylicShape: 'arch' },
    createdOffset: 20,
  },
  {
    id: 'demo-stand-anya',
    name: '阿尼亚·亚克力立牌',
    imageDataUrl: ANIME_ART.charAnya.dataUrl,
    synth: { type: 'stand', acrylicShape: 'rounded' },
    createdOffset: 21,
  },
  {
    id: 'demo-stand-bocchi',
    name: '波奇酱·拱形立牌',
    imageDataUrl: ANIME_ART.charBocchi.dataUrl,
    synth: { type: 'stand', acrylicShape: 'arch' },
    createdOffset: 22,
  },
  {
    id: 'demo-stand-bocchi-kv',
    name: '结束乐队·桌面立牌',
    imageDataUrl: ANIME_ART.bocchiKv.dataUrl,
    synth: { type: 'stand', acrylicShape: 'rounded' },
    createdOffset: 23,
  },

  // 6. Layered 3D Quicksand Blocks
  {
    id: 'demo-qs-ai',
    name: '星野爱·樱花流麻',
    imageDataUrl: ANIME_ART.charAi.dataUrl,
    synth: {
      type: 'quicksand',
      quicksandPreset: 'sakura',
      quicksandRecipes: createPresetSandRecipes('sakura'),
      quicksandUsePhotoBg: true,
    },
    createdOffset: 24,
  },
  {
    id: 'demo-qs-bocchi',
    name: '波奇酱·极光流麻',
    imageDataUrl: ANIME_ART.charBocchi.dataUrl,
    synth: {
      type: 'quicksand',
      quicksandPreset: 'aurora',
      quicksandRecipes: createPresetSandRecipes('aurora'),
      quicksandUsePhotoBg: true,
    },
    createdOffset: 25,
  },
  {
    id: 'demo-qs-frieren-galaxy',
    name: '芙莉莲·星河流麻',
    imageDataUrl: ANIME_ART.frierenKv.dataUrl,
    synth: {
      type: 'quicksand',
      quicksandPreset: 'galaxy',
      quicksandRecipes: createPresetSandRecipes('galaxy'),
      quicksandUsePhotoBg: true,
    },
    createdOffset: 26,
  },
  {
    id: 'demo-qs-violet-sunset',
    name: '薇尔莉特·碎金流麻',
    imageDataUrl: ANIME_ART.charViolet.dataUrl,
    synth: {
      type: 'quicksand',
      quicksandPreset: 'sunsetGold',
      quicksandRecipes: createPresetSandRecipes('sunsetGold'),
      quicksandUsePhotoBg: true,
    },
    createdOffset: 27,
  },
  {
    id: 'demo-qs-frieren-snow',
    name: '芙莉莲·雪夜流麻',
    imageDataUrl: ANIME_ART.charFrieren.dataUrl,
    synth: {
      type: 'quicksand',
      quicksandPreset: 'snow',
      quicksandRecipes: createPresetSandRecipes('snow'),
      quicksandUsePhotoBg: true,
    },
    createdOffset: 28,
  },

  // 7. Anime Cushions on Bed
  {
    id: 'demo-cushion-frieren',
    name: '芙莉莲·方形抱枕',
    imageDataUrl: ANIME_ART.charFrieren.dataUrl,
    synth: { type: 'cushion', cushionShape: 'square', cropZoom: 1.04 },
    createdOffset: 29,
  },
  {
    id: 'demo-cushion-anya',
    name: '阿尼亚·方形抱枕',
    imageDataUrl: ANIME_ART.charAnya.dataUrl,
    synth: { type: 'cushion', cushionShape: 'square', cropZoom: 1.06 },
    createdOffset: 30,
  },
];

const DEMO_PLACED_ITEMS: PlacedGoodsItem[] = [
  // Left-Wall Pegboard Top Row: 5 Tin Badges
  { id: 'dp-badge-1', assetId: 'demo-badge-frieren', position: [-2.2, 1.9, -1.3], surface: 'wall-left', scale: 0.85, rotation: 0, flipX: false },
  { id: 'dp-badge-2', assetId: 'demo-badge-bocchi', position: [-2.2, 1.9, -1.06], surface: 'wall-left', scale: 0.85, rotation: 0, flipX: false },
  { id: 'dp-badge-3', assetId: 'demo-badge-ai', position: [-2.2, 1.9, -0.82], surface: 'wall-left', scale: 0.85, rotation: 0, flipX: false },
  { id: 'dp-badge-4', assetId: 'demo-badge-anya', position: [-2.2, 1.9, -0.58], surface: 'wall-left', scale: 0.85, rotation: 0, flipX: false },
  { id: 'dp-badge-5', assetId: 'demo-badge-gojo', position: [-2.2, 1.9, -0.34], surface: 'wall-left', scale: 0.85, rotation: 0, flipX: false },

  // Left-Wall Pegboard Bottom Row: 2 Keychains + 2 Holo/Foil Cards
  { id: 'dp-kc-1', assetId: 'demo-keychain-kita', position: [-2.2, 1.62, -1.24], surface: 'wall-left', scale: 0.92, rotation: 0, flipX: false },
  { id: 'dp-kc-2', assetId: 'demo-keychain-fern', position: [-2.2, 1.62, -0.96], surface: 'wall-left', scale: 0.92, rotation: 0, flipX: false },
  { id: 'dp-card-1', assetId: 'demo-card-ai-holo', position: [-2.2, 1.6, -0.62], surface: 'wall-left', scale: 0.95, rotation: 0, flipX: false },
  { id: 'dp-card-2', assetId: 'demo-card-violet-foil', position: [-2.2, 1.6, -0.36], surface: 'wall-left', scale: 0.95, rotation: 0, flipX: false },

  // Left-Wall Posters
  { id: 'dp-post-1', assetId: 'demo-poster-bocchi-wide', position: [-2.235, 2.38, -0.82], surface: 'wall-left', scale: 0.72, rotation: 0, flipX: false },
  { id: 'dp-post-2', assetId: 'demo-poster-frieren-scroll', position: [-2.235, 1.66, 0.34], surface: 'wall-left', scale: 0.98, rotation: 0, flipX: false },

  // Back/Bed Wall Posters
  { id: 'dp-post-3', assetId: 'demo-poster-oshinoko', position: [1.08, 1.16, -2.235], surface: 'wall-back', scale: 0.8, rotation: 0, flipX: false },
  { id: 'dp-post-4', assetId: 'demo-poster-spyxfamily', position: [1.64, 1.16, -2.235], surface: 'wall-back', scale: 0.8, rotation: 0, flipX: false },

  // Corner Illuminated Showcase — Left Tower
  { id: 'dp-fig-frieren', assetId: 'demo-fig-frieren', position: [-1.56, 2.076, -2.0], surface: 'horizontal', scale: 0.92, rotation: 0.2, flipX: false },
  { id: 'dp-st-fern', assetId: 'demo-stand-fern', position: [-1.25, 2.076, -2.0], surface: 'horizontal', scale: 0.88, rotation: -0.14, flipX: false },
  { id: 'dp-fig-gojo', assetId: 'demo-fig-gojo', position: [-1.41, 1.636, -2.0], surface: 'horizontal', scale: 0.96, rotation: 0.1, flipX: false },
  { id: 'dp-qs-ai', assetId: 'demo-qs-ai', position: [-1.56, 1.196, -2.0], surface: 'horizontal', scale: 1.08, rotation: 0.14, flipX: false },
  { id: 'dp-qs-bocchi', assetId: 'demo-qs-bocchi', position: [-1.26, 1.196, -2.0], surface: 'horizontal', scale: 1.08, rotation: -0.14, flipX: false },

  // Corner Illuminated Showcase — Right Section (clear of glowing lightboxes at X=-0.04)
  { id: 'dp-fig-nezuko', assetId: 'demo-fig-nezuko', position: [-0.78, 1.116, -2.0], surface: 'horizontal', scale: 0.95, rotation: 0.16, flipX: false },
  { id: 'dp-st-anya', assetId: 'demo-stand-anya', position: [-0.44, 1.116, -2.0], surface: 'horizontal', scale: 0.95, rotation: -0.12, flipX: false },
  { id: 'dp-fig-violet', assetId: 'demo-fig-violet', position: [-0.74, 2.036, -2.0], surface: 'horizontal', scale: 0.95, rotation: 0.18, flipX: false },
  { id: 'dp-qs-frieren-g', assetId: 'demo-qs-frieren-galaxy', position: [-0.38, 2.036, -2.0], surface: 'horizontal', scale: 1.06, rotation: -0.1, flipX: false },
  { id: 'dp-card-kita', assetId: 'demo-card-kita-foil', position: [0.02, 2.036, -2.0], surface: 'horizontal', scale: 1.0, rotation: -0.38, flipX: false },

  // Desk & Clear Acrylic Display Box
  { id: 'dp-st-bocchi-box', assetId: 'demo-stand-bocchi-kv', position: [-1.94, 0.923, -1.6], surface: 'horizontal', scale: 0.62, rotation: 1.25, flipX: false },
  { id: 'dp-qs-violet', assetId: 'demo-qs-violet-sunset', position: [-1.78, 0.742, 0.14], surface: 'horizontal', scale: 0.96, rotation: 1.15, flipX: false },

  // Bed Cushions & Floating Shelf 1
  { id: 'dp-cush-frieren', assetId: 'demo-cushion-frieren', position: [1.14, 0.51, -1.34], surface: 'horizontal', scale: 0.92, rotation: 0.22, flipX: false, tilt: 0.44 },
  { id: 'dp-cush-anya', assetId: 'demo-cushion-anya', position: [1.56, 0.51, -1.26], surface: 'horizontal', scale: 0.86, rotation: -0.22, flipX: false, tilt: 0.38 },
  { id: 'dp-st-bocchi', assetId: 'demo-stand-bocchi', position: [1.36, 1.56, -2.06], surface: 'horizontal', scale: 0.96, rotation: -0.1, flipX: false },
  { id: 'dp-card-ds', assetId: 'demo-card-ds-polaroid', position: [1.7, 1.56, -2.06], surface: 'horizontal', scale: 0.98, rotation: -0.16, flipX: false },

  // Front-Center Low Coffee Table
  { id: 'dp-qs-frieren-s', assetId: 'demo-qs-frieren-snow', position: [0.04, 0.382, 1.38], surface: 'horizontal', scale: 0.96, rotation: 0.38, flipX: false },
];

const samples = new Map<boolean,Promise<DecoratedRoomPayload>>();

export async function buildDefaultAnimeRoom(harbor=false): Promise<DecoratedRoomPayload> {
  const cached=samples.get(harbor);
  if(cached)return cached;
  const idFor=(id:string)=>harbor?'demo-harbor-'+id.slice(5):id;
  const result=(async () => {
    const imgCache = new Map<string, HTMLImageElement>();
    const getImg = async (url: string) => {
      const hit = imgCache.get(url);
      if (hit) return hit;
      const loaded = await loadImage(url);
      imgCache.set(url, loaded);
      return loaded;
    };

    const now = Date.now();
    const goodsBox: GoodsAsset[] = [];

    for (const spec of DEMO_ASSET_SPECS) {
      const n=spec.createdOffset-1;
      const art=spec.synth.type==='poster'?5+n%3:spec.synth.type==='cushion'?n-28:n%5;
      const img = await getImg(harbor?moonHarbor(art):spec.imageDataUrl);
      const opts = makeBaseSynthOptions(spec.synth);
      if(harbor){
        opts.figureNameplate='MOON BAY';
        opts.polaroidCaption='Moon Bay';
        opts.offsetY=0;
      }
      const synthRes = await synthesizeGoods(img, opts, img);
      const meta = GOODS_TYPE_META[spec.synth.type];

      goodsBox.push({
        id: idFor(spec.id),
        name: harbor?['奶糖','墨墨','橘子','布丁','乌龙','灯塔','潮汐','晚霞'][art]+' · '+spec.name.split('·').pop():spec.name,
        type: spec.synth.type,
        imageDataUrl: synthRes.dataUrl,
        cushionTextureDataUrl: synthRes.cushionTextureDataUrl,
        quicksandBgDataUrl: synthRes.quicksandBgDataUrl,
        quicksandFgDataUrl: synthRes.quicksandFgDataUrl,
        quicksandPreset:
          spec.synth.type === 'quicksand' ? opts.quicksandPreset : undefined,
        quicksandSequins:
          spec.synth.type === 'quicksand' ? opts.quicksandSequins : undefined,
        quicksandRecipes:
          spec.synth.type === 'quicksand'
            ? opts.quicksandRecipes.map((r) => ({ ...r }))
            : undefined,
        badgeFinish: spec.synth.type === 'badge' ? opts.badgeFinish : undefined,
        cardSubType: spec.synth.type === 'card' ? opts.cardSubType : undefined,
        cardPaperFinish:
          spec.synth.type === 'card' ? opts.cardPaperFinish : undefined,
        holoPattern: spec.synth.type === 'card' ? opts.holoPattern : undefined,
        foilTint: spec.synth.type === 'card' ? opts.foilTint : undefined,
        figureSourceMode: spec.synth.type === 'figure' ? '2d-sculpt' : undefined,
        figureCutoutDataUrl: synthRes.figureCutoutDataUrl,
        figureFinish: spec.synth.type === 'figure' ? opts.figureFinish : undefined,
        figureBackMode:
          spec.synth.type === 'figure' ? opts.figureBackMode : undefined,
        figureBaseStyle:
          spec.synth.type === 'figure' ? opts.figureBaseStyle : undefined,
        figureBaseColor:
          spec.synth.type === 'figure' ? opts.figureBaseColor : undefined,
        figureMagicGlow:
          spec.synth.type === 'figure' ? opts.figureMagicGlow : undefined,
        figureNameplate:
          spec.synth.type === 'figure' ? opts.figureNameplate : undefined,
        figurePackaging:
          spec.synth.type === 'figure' ? opts.figurePackaging : undefined,
        width: synthRes.width,
        height: synthRes.height,
        defaultWidthInRoom: meta.defaultWidthInRoom,
        defaultSkewY: 0,
        createdAt: now - spec.createdOffset * 1000,
      });
    }

    const roomState: RoomPersistedState = {
      placedItems: DEMO_PLACED_ITEMS.map((it) => ({
        ...it,assetId:idFor(it.assetId),
        scale:harbor&&it.id==='dp-fig-nezuko'?1.58:it.scale,
        position: harbor&&it.id==='dp-fig-nezuko'?[-.765,1.116,-2.00]:[...it.position] as [number, number, number],
      })),
      atmosphere: 'afternoon',
      roomStyle: 'wood',
      outdoorScene: harbor?'ocean':'city',
      monitorWallpaper: harbor?moonHarbor(5):ANIME_ART.oshinokoBanner.dataUrl,
      bedding: {
        ...DEFAULT_BEDDING,
        duvetColor: '#F6F1EA',
        sheetColor: '#C5D3C8',
        pillowColor: '#FAF7F2',
        presetPattern: 'plaid',
        printMode: 'single',
        printScale: 1,
      },
      lightboxImages: harbor?[moonHarbor(0),moonHarbor(1)]:[
        ANIME_ART.frierenKv.dataUrl,
        ANIME_ART.oshinokoKv.dataUrl,
      ],
    };

    return { goodsBox, roomState };
  })().catch((err) => {
    samples.delete(harbor);
    throw err;
  });

  samples.set(harbor,result);return result;
}
