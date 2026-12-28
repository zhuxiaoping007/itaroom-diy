import { OutdoorSceneId, RoomStyleId } from '../types/room';

export type WallSurfaceKind = 'plaster' | 'concrete' | 'panel' | 'cyber';

export interface RoomStyleTheme {
  id: RoomStyleId;
  name: string;
  badgeColor: string;
  desc: string;
  wallMain: string;
  wallAccent: string;
  wallCutaway: string;
  wallKind: WallSurfaceKind;
  floorBase: string;
  floorGrain: string;
  floorRim: string;
  floorPlanks: boolean;
  woodPrimary: string;
  woodGrain: string;
  woodSecondary: string;
  metalAccent: string;
  wardrobeFabric: string;
  rackMetal: string;
  chairFabric: string;
  bedSheet: string;
  bedDuvet: string;
  pillowColor: string;
  rugBase: string;
  rugPattern: string;
  ledAccent: string;
  hasNeonStrip: boolean;
  wallpaperBgTop: string;
  wallpaperBgBottom: string;
}

export const ROOM_STYLES: Record<RoomStyleId, RoomStyleTheme> = {
  wood: {
    id: 'wood',
    name: '原木风',
    badgeColor: '#C5925E',
    desc: '写真级日系暖白墙面、蜂蜜橡木床架、米白绒毯与亚麻布艺衣柜（默认）',
    wallMain: '#EBE5D9',
    wallAccent: '#E2DACB',
    wallCutaway: '#DFD7C8',
    wallKind: 'plaster',
    floorBase: '#A3927B',
    floorGrain: '#897762',
    floorRim: '#7D6D58',
    floorPlanks: false,
    woodPrimary: '#B87E4B',
    woodGrain: '#8E5A31',
    woodSecondary: '#D4AE82',
    metalAccent: '#26282C',
    wardrobeFabric: '#D6CAB6',
    rackMetal: '#E9E6E0',
    chairFabric: '#B3A490',
    bedSheet: '#D9D4CB',
    bedDuvet: '#EFECE5',
    pillowColor: '#EDE9E0',
    rugBase: '#DFD7C8',
    rugPattern: '#BEB4A3',
    ledAccent: '#FFD599',
    hasNeonStrip: false,
    wallpaperBgTop: '#B9AFA0',
    wallpaperBgBottom: '#8F8475',
  },
  minimal: {
    id: 'minimal',
    name: '简约风',
    badgeColor: '#8D959E',
    desc: '微水泥哑光灰白墙、浅枫木桌椅与黑白灰极简织物',
    wallMain: '#F1F2F4',
    wallAccent: '#E1E4E8',
    wallCutaway: '#DFE2E6',
    wallKind: 'concrete',
    floorBase: '#C4BCB1',
    floorGrain: '#A8A095',
    floorRim: '#928B80',
    floorPlanks: true,
    woodPrimary: '#D8C6B0',
    woodGrain: '#B6A28B',
    woodSecondary: '#E3D5C3',
    metalAccent: '#23252A',
    wardrobeFabric: '#DCDFE4',
    rackMetal: '#F4F5F7',
    chairFabric: '#52565E',
    bedSheet: '#C6CACF',
    bedDuvet: '#FAFAFB',
    pillowColor: '#FFFFFF',
    rugBase: '#E5E7EA',
    rugPattern: '#B8BCC3',
    ledAccent: '#E2EEFF',
    hasNeonStrip: false,
    wallpaperBgTop: '#C9CFD6',
    wallpaperBgBottom: '#9EA7B0',
  },
  cute: {
    id: 'cute',
    name: '可爱风',
    badgeColor: '#F48FB1',
    desc: '奶油粉白软装、原木白家具与奶呼呼绒毛地毯',
    wallMain: '#FFF7F9',
    wallAccent: '#FADEE8',
    wallCutaway: '#F5E4EB',
    wallKind: 'plaster',
    floorBase: '#D9BFB0',
    floorGrain: '#BD9E8D',
    floorRim: '#B19180',
    floorPlanks: true,
    woodPrimary: '#E7C1AE',
    woodGrain: '#C99E89',
    woodSecondary: '#FFFDFB',
    metalAccent: '#D8A6B9',
    wardrobeFabric: '#F8DCE6',
    rackMetal: '#FFFDFC',
    chairFabric: '#F0B4CA',
    bedSheet: '#F8DCE6',
    bedDuvet: '#FFFDFD',
    pillowColor: '#FFEBF2',
    rugBase: '#FFF2F6',
    rugPattern: '#F0BED0',
    ledAccent: '#FFC4DC',
    hasNeonStrip: false,
    wallpaperBgTop: '#E9D7E0',
    wallpaperBgBottom: '#C7AFB9',
  },
  cozy: {
    id: 'cozy',
    name: '温馨风',
    badgeColor: '#B87D4B',
    desc: '暖米黄护墙、复古胡桃木家具与暖橘灯火质感',
    wallMain: '#F4E9D6',
    wallAccent: '#E4D1B3',
    wallCutaway: '#E7D8BE',
    wallKind: 'panel',
    floorBase: '#8E6242',
    floorGrain: '#6A462C',
    floorRim: '#5E3D26',
    floorPlanks: true,
    woodPrimary: '#9C663F',
    woodGrain: '#724627',
    woodSecondary: '#B37E52',
    metalAccent: '#48382F',
    wardrobeFabric: '#D9C3A8',
    rackMetal: '#EBDCCB',
    chairFabric: '#8D6E63',
    bedSheet: '#D5B594',
    bedDuvet: '#F6EFE3',
    pillowColor: '#FAF3E8',
    rugBase: '#EADAC4',
    rugPattern: '#B89574',
    ledAccent: '#FFC978',
    hasNeonStrip: false,
    wallpaperBgTop: '#D1BFA9',
    wallpaperBgBottom: '#A68E73',
  },
  modern: {
    id: 'modern',
    name: '现代风',
    badgeColor: '#4E6274',
    desc: '深灰胡桃木与哑光黑金属架构，干练利落光影',
    wallMain: '#E4E7EC',
    wallAccent: '#CBD1D9',
    wallCutaway: '#CED3DA',
    wallKind: 'panel',
    floorBase: '#6C6057',
    floorGrain: '#4F463F',
    floorRim: '#423A34',
    floorPlanks: true,
    woodPrimary: '#5D4C42',
    woodGrain: '#3E322B',
    woodSecondary: '#4B3E36',
    metalAccent: '#1D2025',
    wardrobeFabric: '#4A525D',
    rackMetal: '#2D323A',
    chairFabric: '#32363D',
    bedSheet: '#65727E',
    bedDuvet: '#ECEFF2',
    pillowColor: '#F5F7F9',
    rugBase: '#CFD1D6',
    rugPattern: '#7B828C',
    ledAccent: '#A5D8FF',
    hasNeonStrip: false,
    wallpaperBgTop: '#B5BDC6',
    wallpaperBgBottom: '#838E9A',
  },
  cyber: {
    id: 'cyber',
    name: '未来风',
    badgeColor: '#6366F1',
    desc: '深色装甲墙板、悬浮感桌面与青紫霓虹灯带',
    wallMain: '#23283B',
    wallAccent: '#2E2A4D',
    wallCutaway: '#1B1F2E',
    wallKind: 'cyber',
    floorBase: '#272C3C',
    floorGrain: '#191D29',
    floorRim: '#161923',
    floorPlanks: false,
    woodPrimary: '#2D3348',
    woodGrain: '#1D2132',
    woodSecondary: '#394059',
    metalAccent: '#121521',
    wardrobeFabric: '#2C344D',
    rackMetal: '#2D354D',
    chairFabric: '#2E344A',
    bedSheet: '#384569',
    bedDuvet: '#C6D1EC',
    pillowColor: '#DAE4FF',
    rugBase: '#282E42',
    rugPattern: '#46C7F5',
    ledAccent: '#3AE8FF',
    hasNeonStrip: true,
    wallpaperBgTop: '#242A40',
    wallpaperBgBottom: '#131726',
  },
};

export interface OutdoorSceneMeta {
  id: OutdoorSceneId;
  name: string;
  desc: string;
  sunTint: string;
}

export const OUTDOOR_SCENES: Record<OutdoorSceneId, OutdoorSceneMeta> = {
  forest: {
    id: 'forest',
    name: '森林',
    desc: '翠绿树冠层叠与穿透林叶的清透日光',
    sunTint: '#F4F8FF',
  },
  city: {
    id: 'city',
    name: '城市',
    desc: '日式都市邻楼窗景与夜间万家灯火',
    sunTint: '#F7FAFF',
  },
  ocean: {
    id: 'ocean',
    name: '大海',
    desc: '蔚蓝海岸线、粼粼波光与晴空云朵',
    sunTint: '#F4FAFF',
  },
  plains: {
    id: 'plains',
    name: '平原',
    desc: '开阔青翠草甸、远方风车与蓝天',
    sunTint: '#F8FBFF',
  },
  snow: {
    id: 'snow',
    name: '雪山',
    desc: '冷冽雪峰云海与通透清冷日光',
    sunTint: '#E6F3FF',
  },
  desert: {
    id: 'desert',
    name: '沙漠',
    desc: '金色连绵沙丘与暖橙光感',
    sunTint: '#FFE6C4',
  },
};

export const MORANDI_WALLPAPER_PRESETS: Array<{
  id: string;
  name: string;
  top: string;
  bottom: string;
}> = [
  { id: 'wood-taupe', name: '暖灰原木', top: '#B9AFA0', bottom: '#8F8475' },
  { id: 'mist-gray', name: '极简雾灰', top: '#C9CFD6', bottom: '#9EA7B0' },
  { id: 'sakura-cream', name: '樱粉奶油', top: '#E9D7E0', bottom: '#C7AFB9' },
  { id: 'sage-oat', name: '鼠尾草绿', top: '#BCC8BF', bottom: '#90A195' },
  { id: 'slate-blue', name: '现代石青', top: '#B4C1CC', bottom: '#8191A1' },
  { id: 'cyber-night', name: '深空赛博', top: '#242A40', bottom: '#131726' },
];
