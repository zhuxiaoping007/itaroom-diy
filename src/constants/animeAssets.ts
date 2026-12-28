import frierenKv from '../assets/anime/frieren-kv.jpg?inline';
import frierenBanner from '../assets/anime/frieren-banner.jpg?inline';
import bocchiKv from '../assets/anime/bocchi-kv.jpg?inline';
import bocchiBanner from '../assets/anime/bocchi-banner.jpg?inline';
import oshinokoKv from '../assets/anime/oshinoko-kv.jpg?inline';
import oshinokoBanner from '../assets/anime/oshinoko-banner.jpg?inline';
import spyxfamilyKv from '../assets/anime/spyxfamily-kv.jpg?inline';
import violetKv from '../assets/anime/violet-kv.jpg?inline';
import violetBanner from '../assets/anime/violet-banner.jpg?inline';
import yournameBanner from '../assets/anime/yourname-banner.jpg?inline';
import demonslayerKv from '../assets/anime/demonslayer-kv.jpg?inline';

import charFrieren from '../assets/anime/char-frieren.jpg?inline';
import charFern from '../assets/anime/char-fern.jpg?inline';
import charBocchi from '../assets/anime/char-bocchi.jpg?inline';
import charKita from '../assets/anime/char-kita.jpg?inline';
import charAi from '../assets/anime/char-ai.jpg?inline';
import charAnya from '../assets/anime/char-anya.jpg?inline';
import charGojo from '../assets/anime/char-gojo.jpg?inline';
import charNezuko from '../assets/anime/char-nezuko.jpg?inline';
import charViolet from '../assets/anime/char-violet.jpg?inline';

export interface AnimeArtEntry {
  id: string;
  name: string;
  series: string;
  dataUrl: string;
}

export const ANIME_ART = {
  frierenKv: {
    id: 'frieren-kv',
    name: '葬送的芙莉莲',
    series: '葬送的芙莉莲',
    dataUrl: frierenKv,
  },
  frierenBanner: {
    id: 'frieren-banner',
    name: '勇者一行',
    series: '葬送的芙莉莲',
    dataUrl: frierenBanner,
  },
  bocchiKv: {
    id: 'bocchi-kv',
    name: '结束乐队',
    series: '孤独摇滚！',
    dataUrl: bocchiKv,
  },
  bocchiBanner: {
    id: 'bocchi-banner',
    name: '下北泽日常',
    series: '孤独摇滚！',
    dataUrl: bocchiBanner,
  },
  oshinokoKv: {
    id: 'oshinoko-kv',
    name: '我推的孩子',
    series: '我推的孩子',
    dataUrl: oshinokoKv,
  },
  oshinokoBanner: {
    id: 'oshinoko-banner',
    name: '星光舞台',
    series: '我推的孩子',
    dataUrl: oshinokoBanner,
  },
  spyxfamilyKv: {
    id: 'spyxfamily-kv',
    name: '福杰一家',
    series: '间谍过家家',
    dataUrl: spyxfamilyKv,
  },
  violetKv: {
    id: 'violet-kv',
    name: '薇尔莉特',
    series: '紫罗兰永恒花园',
    dataUrl: violetKv,
  },
  violetBanner: {
    id: 'violet-banner',
    name: '海边晴空',
    series: '紫罗兰永恒花园',
    dataUrl: violetBanner,
  },
  yournameBanner: {
    id: 'yourname-banner',
    name: '你的名字。',
    series: '你的名字。',
    dataUrl: yournameBanner,
  },
  demonslayerKv: {
    id: 'demonslayer-kv',
    name: '鬼灭之刃',
    series: '鬼灭之刃',
    dataUrl: demonslayerKv,
  },
  charFrieren: {
    id: 'char-frieren',
    name: '芙莉莲',
    series: '葬送的芙莉莲',
    dataUrl: charFrieren,
  },
  charFern: {
    id: 'char-fern',
    name: '菲伦',
    series: '葬送的芙莉莲',
    dataUrl: charFern,
  },
  charBocchi: {
    id: 'char-bocchi',
    name: '波奇酱',
    series: '孤独摇滚！',
    dataUrl: charBocchi,
  },
  charKita: {
    id: 'char-kita',
    name: '喜多郁代',
    series: '孤独摇滚！',
    dataUrl: charKita,
  },
  charAi: {
    id: 'char-ai',
    name: '星野爱',
    series: '我推的孩子',
    dataUrl: charAi,
  },
  charAnya: {
    id: 'char-anya',
    name: '阿尼亚',
    series: '间谍过家家',
    dataUrl: charAnya,
  },
  charGojo: {
    id: 'char-gojo',
    name: '五条悟',
    series: '咒术回战',
    dataUrl: charGojo,
  },
  charNezuko: {
    id: 'char-nezuko',
    name: '祢豆子',
    series: '鬼灭之刃',
    dataUrl: charNezuko,
  },
  charViolet: {
    id: 'char-violet',
    name: '薇尔莉特',
    series: '紫罗兰永恒花园',
    dataUrl: charViolet,
  },
} satisfies Record<string, AnimeArtEntry>;
