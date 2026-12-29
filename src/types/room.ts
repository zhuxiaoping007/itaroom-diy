export type AtmosphereMode = 'afternoon' | 'sunset' | 'night';

export type RoomStyleId =
  | 'wood'
  | 'minimal'
  | 'cute'
  | 'cozy'
  | 'modern'
  | 'cyber';

export type OutdoorSceneId =
  | 'forest'
  | 'city'
  | 'ocean'
  | 'plains'
  | 'snow'
  | 'desert';

export type PlacementSurface = 'wall-left' | 'wall-back' | 'wall-right' | 'horizontal';

export type GoodsType =
  | 'badge'
  | 'stand'
  | 'poster'
  | 'keychain'
  | 'cushion'
  | 'quicksand'
  | 'card'
  | 'figure';

export type BadgeFinish = 'glossy' | 'holo' | 'glitter';
export type AcrylicShape = 'auto' | 'rounded' | 'arch';
export type PosterFrame = 'washi' | 'scroll' | 'wood';
export type PosterAspect = 'auto' | '2:3' | '3:2' | '1:1' | '3:4';
export type KeychainHardware = 'clasp' | 'chain';
export type CushionShape = 'square' | 'round';
export type ExportResolution = '2k' | '4k';
export type ExportPreset = 'xhs-3x4' | 'phone-9x16' | 'desktop-16x9';

export type QuicksandPreset = 'galaxy' | 'sakura' | 'sunsetGold' | 'aurora' | 'snow';
export type QuicksandSequinMix = 'star' | 'heart' | 'moon';
export type QuicksandShape =
  | 'sand'
  | 'hex'
  | 'star'
  | 'heart'
  | 'sakura'
  | 'crystal';
export type SandLayerDensity = 'accent' | 'standard' | 'base';
export interface SandLayer {
  id: string;
  color: string;
  shape: QuicksandShape;
  size: number; // 0.4 ~ 2.2
  density: SandLayerDensity;
}
export type CutoutMode = 'none' | 'ai' | 'wand';

export type CardSubType = 'photocard' | 'clearcard' | 'holocard' | 'foilcard';
export type CardAspect = '5.5:8.5' | '1:1';
export type CardPaperFinish = 'matte' | 'glossy';
export type ClearCardTemplate = 'camera' | 'music' | 'minimal';
export type HoloPattern = 'rainbow' | 'shattered' | 'starlight';
export type FoilTint = 'gold' | 'silver';

export type FigureSourceMode = '2d-sculpt' | 'glb-3d';
export type FigureFinish = 'pvc' | 'pearl' | 'crystal';
export type FigureBackMode = 'ivory' | 'warm-grey' | 'character-tint' | 'matte-tint' | 'mirror';
export type FigureBaseStyle = 'classic' | 'acrylic-star' | 'magic-circle' | 'terrain-grass';
export type FigurePackaging = 'bare' | 'dustbox' | 'windowbox';

export type BeddingPatternPreset = 'solid' | 'plaid' | 'stripe';
export type BeddingPrintMode = 'single' | 'tile';

export interface BeddingConfig {
  duvetColor: string;
  sheetColor: string;
  pillowColor: string;
  presetPattern: BeddingPatternPreset;
  duvetImageUrl?: string;
  pillowImageUrl?: string;
  printMode: BeddingPrintMode;
  printScale: number;
}

export interface GoodsAsset {
  id: string;
  name: string;
  type: GoodsType;
  imageDataUrl: string;
  cushionTextureDataUrl?: string;
  quicksandBgDataUrl?: string;
  quicksandFgDataUrl?: string;
  quicksandPreset?: QuicksandPreset;
  quicksandSequins?: QuicksandSequinMix;
  quicksandColors?: string[];
  quicksandShapes?: QuicksandShape[];
  quicksandGrainSize?: number;
  quicksandRecipes?: SandLayer[];
  badgeFinish?: BadgeFinish;
  cardSubType?: CardSubType;
  cardPaperFinish?: CardPaperFinish;
  holoPattern?: HoloPattern;
  foilTint?: FoilTint;
  figureSourceMode?: FigureSourceMode;
  figureGlbDataUrl?: string;
  figureGlbName?: string;
  figureCutoutDataUrl?: string;
  figureFinish?: FigureFinish;
  figureBackMode?: FigureBackMode;
  figureBaseStyle?: FigureBaseStyle;
  figureBaseColor?: string;
  figureMagicGlow?: boolean;
  figureNameplate?: string;
  figurePackaging?: FigurePackaging;
  width: number;
  height: number;
  defaultWidthInRoom: number;
  defaultSkewY?: number;
  createdAt: number;
}

export type CameraShot = 'home' | 'desk' | 'cabinet' | 'bed';
export type FurnitureId = 'desk' | 'chair' | 'cabinet' | 'bed' | 'coffee' | 'rug' | 'plant';
export interface FurniturePose {
  x: number;
  z: number;
  angle: number;
}
export interface Decor {
  furniture?: Partial<Record<FurnitureId, FurniturePose>>;
  variants?: Partial<Record<FurnitureId, RoomStyleId>>;
  wall?: string;
  floor?: string;
  curtain?: string;
  rug?: string;
  wallPattern?: 'plaster' | 'panel' | 'concrete' | 'cyber';
  curtainStyle?: 'drape' | 'blind' | 'none';
  floorPattern?: 'planks' | 'tile' | 'herringbone';
  rugPattern?: 'woven' | 'stripe' | 'flower';
}

export interface PlacedGoodsItem {
  /** Positions stay in the original layout frame, even as a unit moves. */
  anchor?: FurnitureId;
  shelf?: string;
  id: string;
  assetId: string;
  position: [number, number, number];
  surface: PlacementSurface;
  scale: number;
  rotation: number; // radians around surface normal
  flipX: boolean;
  tilt?: number; // pitch lean angle for horizontal cushions
}

export interface RoomPersistedState {
  decor?: Decor;
  placedItems: PlacedGoodsItem[];
  atmosphere: AtmosphereMode;
  roomStyle: RoomStyleId;
  outdoorScene: OutdoorSceneId;
  monitorWallpaper: string;
  bedding: BeddingConfig;
  lightboxImages: [string, string];
}

export interface GoodsSynthesisOptions {
  type: GoodsType;
  offsetX: number; // -1 to 1
  offsetY: number; // -1 to 1
  cropZoom: number; // 1 to 3
  hasTransparency: boolean;
  badgeFinish: BadgeFinish;
  acrylicShape: AcrylicShape;
  posterFrame: PosterFrame;
  posterAspect: PosterAspect;
  keychainHardware: KeychainHardware;
  cushionShape: CushionShape;
  quicksandPreset: QuicksandPreset;
  quicksandSequins: QuicksandSequinMix;
  quicksandRecipes: SandLayer[];
  quicksandUsePhotoBg?: boolean;
  quicksandColors?: string[];
  quicksandShapes?: QuicksandShape[];
  quicksandGrainSize?: number;
  cardSubType: CardSubType;
  cardAspect: CardAspect;
  cardPaperFinish: CardPaperFinish;
  polaroidFrame: boolean;
  polaroidCaption: string;
  clearCardTemplate: ClearCardTemplate;
  holoPattern: HoloPattern;
  foilTint: FoilTint;
  figureSourceMode: FigureSourceMode;
  figureGlbName: string;
  figureFinish: FigureFinish;
  figureBackMode: FigureBackMode;
  figureBaseStyle: FigureBaseStyle;
  figureBaseColor: string;
  figureMagicGlow: boolean;
  figureNameplate: string;
  figurePackaging: FigurePackaging;
}

export interface WallpaperExportOptions {
  preset?: ExportPreset;
  resolution: ExportResolution;
  bgColorTop: string;
  bgColorBottom: string;
  rightOffset: number; // 0 to 0.28 (fraction of screen width shifted right)
  useGoldenAngle: boolean;
}

export interface InteractiveWallpaperPayload {
  roomState: RoomPersistedState;
  assets: GoodsAsset[];
  exportOptions: WallpaperExportOptions;
}
