import { TextureCache } from './textureCache';
import * as THREE from 'three';
import { AtmosphereMode, OutdoorSceneId } from '../types/room';
import { WallSurfaceKind } from '../constants/roomStyles';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const textureCache = new TextureCache<THREE.Texture>(96,t=>t.dispose());
const pbrCache = new TextureCache<PbrTextureSet>(24,t=>{t.map.dispose();t.bumpMap.dispose();t.roughnessMap.dispose()});

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return `rgba(${cr},${cg},${cb},${a})`;
}

function finalizePbr(
  c: HTMLCanvasElement,
  b: HTMLCanvasElement,
  r: HTMLCanvasElement,
  repeat: number
): PbrTextureSet {
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);

  const roughnessMap = new THREE.CanvasTexture(r);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);

  return { map, bumpMap, roughnessMap };
}

/**
 * Photorealistic wood pores, organic grain & roughness variation.
 */
export function getWoodTextures(
  baseColor: string,
  grainColor: string,
  withPlanks = true,
  repeat = 1
): PbrTextureSet {
  const key = `wood3:${baseColor}:${grainColor}:${withPlanks}:${repeat}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  const [br, bg, bb] = hexToRgb(baseColor);
  const [gr, gg, gb] = hexToRgb(grainColor);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#969696';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9E9E9E';
  rCtx.fillRect(0, 0, size, size);

  const plankCount = withPlanks ? 8 : 1;
  const plankH = size / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const delta = ((p * 37) % 14) - 7;
    ctx.fillStyle = rgbStr(br + delta, bg + delta * 0.85, bb + delta * 0.7, 1);
    ctx.fillRect(0, py, size, plankH);

    // Fine organic wood fibers & pores
    for (let i = 0; i < (withPlanks ? 30 : 120); i++) {
      const y = py + ((i * 17 + p * 11) % plankH);
      const alpha = 0.07 + ((i * 13) % 10) * 0.015;
      ctx.strokeStyle = rgbStr(gr, gg, gb, alpha);
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 48) {
        const wave = Math.sin((x + p * 83 + i * 29) * 0.025) * 3.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();

      bCtx.strokeStyle = `rgba(98,98,98,${alpha * 1.5})`;
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();

      rCtx.strokeStyle = `rgba(195,195,195,${alpha * 1.2})`;
      rCtx.lineWidth = 1.2;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(size, y);
      rCtx.stroke();
    }

    if (withPlanks) {
      ctx.fillStyle = rgbStr(gr * 0.72, gg * 0.72, gb * 0.72, 0.55);
      ctx.fillRect(0, py, size, 2.5);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(0, py, size, 3);
      rCtx.fillStyle = '#E0E0E0';
      rCtx.fillRect(0, py, size, 3);

      const jointX = ((p * 173 + 90) % (size - 80)) + 40;
      ctx.fillRect(jointX, py, 2.5, plankH);
      bCtx.fillRect(jointX, py, 3, plankH);
    }
  }

  const pair = finalizePbr(c, b, r, repeat);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Matte latex plaster, micro-cement, panel, or cyber armor walls with subtle tactile micro-grain.
 */
export function getWallTextures(
  baseColor: string,
  kind: WallSurfaceKind,
  accentLineColor = '#3AE8FF'
): PbrTextureSet {
  const key = `wall3:${baseColor}:${kind}:${accentLineColor}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  const [cr, cg, cb] = hexToRgb(baseColor);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = kind === 'cyber' ? '#959595' : '#E2E2E2';
  rCtx.fillRect(0, 0, size, size);

  // Fine matte paint roller / plaster mottling
  const dots = kind === 'concrete' ? 2400 : 1400;
  for (let i = 0; i < dots; i++) {
    const x = (i * 197 + 23) % size;
    const y = (i * 313 + 71) % size;
    const rad = kind === 'concrete' ? 3 + (i % 5) : 1.6;
    const delta = (i % 2 === 0 ? 1 : -1) * (kind === 'concrete' ? 9 : 4);
    ctx.fillStyle = rgbStr(cr + delta, cg + delta, cb + delta, 0.22);
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)';
    bCtx.fillRect(x, y, 2, 2);
  }

  if (kind === 'panel') {
    ctx.strokeStyle = rgbStr(cr - 16, cg - 16, cb - 16, 0.3);
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#505050';
    bCtx.lineWidth = 3;
    for (let x = 64; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, size);
      bCtx.stroke();
    }
  } else if (kind === 'cyber') {
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.6)';
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 4;
    for (let i = 128; i < size; i += 128) {
      ctx.strokeRect(8, i - 120, size - 16, 112);
      bCtx.strokeRect(8, i - 120, size - 16, 112);
    }
    ctx.strokeStyle = accentLineColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(192, 256);
    ctx.lineTo(224, 224);
    ctx.lineTo(size, 224);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const pair = finalizePbr(c, b, r, 1);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Woven linen & soft organic cotton bedding textures (duvet, pillow, linen curtains).
 */
export function getBeddingTextures(
  baseColor: string,
  creaseColor = '#D2CCC0',
  repeat = 2
): PbrTextureSet {
  const key = `bedding:${baseColor}:${creaseColor}:${repeat}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#EBEBEB';
  rCtx.fillRect(0, 0, size, size);

  // Fine cross-hatch linen thread weave
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  bCtx.strokeStyle = 'rgba(195,195,195,0.22)';
  ctx.lineWidth = 1;
  bCtx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
  }

  // Soft natural cloth crease mottling
  const [, , ] = hexToRgb(creaseColor);
  for (let i = 0; i < 24; i++) {
    const cx = (i * 157 + 40) % size;
    const cy = (i * 211 + 30) % size;
    const rad = 55 + (i % 4) * 28;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, 'rgba(130, 120, 108, 0.08)');
    g.addColorStop(1, 'rgba(130, 120, 108, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const bg = bCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    bg.addColorStop(0, i % 2 === 0 ? 'rgba(65,65,65,0.16)' : 'rgba(205,205,205,0.16)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, size, size);
  }

  const pair = finalizePbr(c, b, r, repeat);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * High-pile fuzzy shaggy wool rug texture matching the fluffy cream rug in the reference photo.
 */
export function getShagRugTextures(
  baseColor: string,
  tuftColor: string,
  repeat = 2
): PbrTextureSet {
  const key = `shag:${baseColor}:${tuftColor}:${repeat}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#F5F5F5';
  rCtx.fillRect(0, 0, size, size);

  const [tr, tg, tb] = hexToRgb(tuftColor);
  // Thousands of tiny wool tufts for tactile fuzzy rug appearance
  for (let i = 0; i < 6500; i++) {
    const x = (i * 199 + 17) % size;
    const y = (i * 317 + 53) % size;
    const len = 3 + (i % 5);
    const ang = ((i * 73) % 360) * (Math.PI / 180);
    const isLight = i % 3 === 0;

    ctx.strokeStyle = isLight
      ? 'rgba(255, 253, 248, 0.45)'
      : rgbStr(tr, tg, tb, 0.35);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bCtx.strokeStyle = isLight ? '#DCDCDC' : '#3C3C3C';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  const pair = finalizePbr(c, b, r, repeat);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Woven rattan/wicker basket texture for storage rack baskets.
 */
export function getWickerTextures(baseColor = '#B08456'): PbrTextureSet {
  const key = `wicker:${baseColor}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#686868';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 16) {
    for (let x = 0; x < size; x += 24) {
      const offset = (y / 16) % 2 === 0 ? 0 : 12;
      ctx.fillStyle = 'rgba(255,235,205,0.22)';
      ctx.fillRect((x + offset) % size, y + 2, 18, 10);
      ctx.strokeStyle = 'rgba(70,45,25,0.4)';
      ctx.strokeRect((x + offset) % size, y + 2, 18, 10);

      bCtx.fillStyle = '#CFCFCF';
      bCtx.fillRect((x + offset) % size, y + 2, 18, 10);
    }
  }

  const pair = finalizePbr(c, b, r, 2);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Minimalist Japanese art prints & open sketchbook cover textures.
 */
export function getMiniArtworkTexture(variant: 0 | 1 | 2 | 3): THREE.CanvasTexture {
  const key = `mini-art:${variant}`;
  const existing = textureCache.get(key) as THREE.CanvasTexture | undefined;
  if (existing) return existing;

  const [c, ctx] = makeCanvas(256, 320);
  const palettes = [
    ['#F2ECE2', '#6C846E', '#B58963'],
    ['#EFECE6', '#464A4E', '#B89D7E'],
    ['#EAEFF2', '#5B7C99', '#A8B8C8'],
    ['#FAF7F2', '#7E8F7B', '#B87E4B'],
  ];
  const [bg, p1, p2] = palettes[variant];

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);

  if (variant === 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(24, 24, 208, 272);
    ctx.fillStyle = p1;
    ctx.beginPath();
    ctx.ellipse(128, 130, 32, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p2;
    ctx.fillRect(96, 198, 64, 56);
  } else if (variant === 1) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(24, 24, 208, 272);
    ctx.fillStyle = p1;
    ctx.beginPath();
    ctx.arc(128, 145, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p2;
    ctx.fillRect(62, 212, 132, 14);
  } else if (variant === 2) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(24, 24, 208, 272);
    ctx.fillStyle = p1;
    ctx.fillRect(46, 56, 164, 150);
    ctx.fillStyle = p2;
    ctx.fillRect(46, 220, 110, 12);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(14, 14, 228, 292);
    ctx.fillStyle = '#E6DFD3';
    ctx.fillRect(36, 40, 184, 108);
    ctx.fillStyle = '#D5CDC0';
    ctx.fillRect(36, 170, 184, 14);
    ctx.fillRect(36, 196, 140, 14);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates panoramic sky + distant terrain backdrops for the 6 outdoor window scenes across 3 atmospheres.
 */
export function getSceneryBackdropTexture(
  sceneId: OutdoorSceneId,
  atmosphere: AtmosphereMode
): THREE.CanvasTexture {
  const key = `scenery3:${sceneId}:${atmosphere}`;
  const existing = textureCache.get(key) as THREE.CanvasTexture | undefined;
  if (existing) return existing;

  const W = 1024;
  const H = 640;
  const [c, ctx] = makeCanvas(W, H);

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  if (atmosphere === 'afternoon') {
    if (sceneId === 'city') {
      // Soft slightly overexposed bright Japanese apartment window daylight like reference photo
      sky.addColorStop(0, '#6db7e9');
      sky.addColorStop(0.55, '#cce7f5');
      sky.addColorStop(1, '#FFFFFF');
    } else if (sceneId === 'snow') {
      sky.addColorStop(0, '#74BEFF');
      sky.addColorStop(1, '#EAF6FF');
    } else if (sceneId === 'desert') {
      sky.addColorStop(0, '#78BCE8');
      sky.addColorStop(1, '#FFE8C2');
    } else {
      sky.addColorStop(0, '#78C5F7');
      sky.addColorStop(0.65, '#CDEAFF');
      sky.addColorStop(1, '#FFF9EE');
    }
  } else if (atmosphere === 'sunset') {
    sky.addColorStop(0, '#5A5E8C');
    sky.addColorStop(0.45, '#E4816C');
    sky.addColorStop(0.85, '#FFC082');
    sky.addColorStop(1, '#FFEBB8');
  } else {
    sky.addColorStop(0, '#0C122B');
    sky.addColorStop(0.6, '#1B2552');
    sky.addColorStop(1, '#2D3A6E');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (atmosphere === 'night') {
    ctx.fillStyle = '#FFF7C8';
    ctx.beginPath();
    ctx.arc(760, 140, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141B40';
    ctx.beginPath();
    ctx.arc(773, 130, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 55; i++) {
      ctx.beginPath();
      ctx.arc((i * 193 + 41) % W, (i * 107 + 23) % (H * 0.56), 1 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle =
      atmosphere === 'sunset' ? 'rgba(255, 226, 198, 0.48)' : 'rgba(255, 255, 255, 0.72)';
    for (const [cx, cy, r] of [
      [210, 180, 52],
      [260, 170, 62],
      [320, 185, 48],
      [730, 145, 54],
      [790, 138, 66],
      [845, 155, 46],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sceneId === 'forest') {
    ctx.fillStyle = atmosphere === 'night' ? '#172E28' : '#53825D';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= W; x += 64) {
      ctx.lineTo(x, 385 + Math.sin(x * 0.015) * 32);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  } else if (sceneId === 'city') {
    // Soft washed-out neighboring urban apartments in daylight like reference photo, glowing at night
    const bCol = atmosphere === 'night' ? '#151D38' : atmosphere === 'sunset' ? '#8C819A' : '#CBD4DE';
    ctx.fillStyle = bCol;
    for (let i = 0; i < 16; i++) {
      const bx = i * 65;
      const bw = 54 + (i % 3) * 10;
      const bh = 181 + ((i * 73) % 154);
      const by = H - bh;
      ctx.fillRect(bx, by, bw, bh);
      if (atmosphere === 'night') {
        ctx.fillStyle = '#FFE49E';
        for (let wy = by + 18; wy < H - 40; wy += 24) {
          for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
            if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 6, 9);
          }
        }
        ctx.fillStyle = bCol;
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        for (let wy = by + 18; wy < H - 40; wy += 26) {
          ctx.fillRect(bx + 8, wy, bw - 16, 10);
        }
        ctx.fillStyle = bCol;
      }
    }
  } else if (sceneId === 'ocean') {
    const seaGrad = ctx.createLinearGradient(0, 390, 0, H);
    if (atmosphere === 'night') {
      seaGrad.addColorStop(0, '#1B345E');
      seaGrad.addColorStop(1, '#0F1C3A');
    } else if (atmosphere === 'sunset') {
      seaGrad.addColorStop(0, '#D97B6C');
      seaGrad.addColorStop(1, '#263B64');
    } else {
      seaGrad.addColorStop(0, '#5CB4E5');
      seaGrad.addColorStop(1, '#2576B0');
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 390, W, H - 390);
  } else if (sceneId === 'plains') {
    ctx.fillStyle = atmosphere === 'night' ? '#243C2F' : '#8AC170';
    ctx.beginPath();
    ctx.moveTo(0, 415);
    ctx.quadraticCurveTo(320, 365, 680, 410);
    ctx.quadraticCurveTo(880, 435, W, 395);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  } else if (sceneId === 'snow') {
    ctx.fillStyle = atmosphere === 'night' ? '#2F3D66' : '#8FAAD0';
    ctx.beginPath();
    ctx.moveTo(0, 450);
    ctx.lineTo(180, 290);
    ctx.lineTo(360, 410);
    ctx.lineTo(540, 240);
    ctx.lineTo(750, 395);
    ctx.lineTo(910, 280);
    ctx.lineTo(W, 380);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  } else if (sceneId === 'desert') {
    ctx.fillStyle = atmosphere === 'night' ? '#5E4B44' : '#E7A967';
    ctx.beginPath();
    ctx.moveTo(0, 410);
    ctx.quadraticCurveTo(280, 335, 560, 405);
    ctx.quadraticCurveTo(820, 460, W, 375);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function loadDataUrlTexture(
  dataUrl: string,
  onReady?: (tex: THREE.Texture) => void
): THREE.Texture {
  const cached = textureCache.get(dataUrl);
  if (cached) {
    return cached;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  img.onload = () => {
    tex.needsUpdate = true;
    onReady?.(tex);
  };
  img.src = dataUrl;
  textureCache.set(dataUrl, tex);
  return tex;
}

/**
 * Loads a data URL image onto an offscreen canvas with strict aspect-preserving
 * object-fit: cover cropping (with upper-center bias for vertical portraits so
 * character faces are never cut off) to prevent UV stretching on fixed-aspect
 * planes like the 1:1 showcase lightboxes and 16:9 monitor.
 */
export function loadCoverDataUrlTexture(
  dataUrl: string,
  targetAspect: number,
  onReady?: (tex: THREE.CanvasTexture) => void
): THREE.CanvasTexture {
  const safeAspect = Math.max(0.25, Math.min(4, targetAspect));
  const key = `cover:${safeAspect.toFixed(3)}:${dataUrl}`;
  const cached = textureCache.get(key) as THREE.CanvasTexture | undefined;
  if (cached) {
    return cached;
  }

  const w = safeAspect >= 1 ? Math.round(512 * Math.min(safeAspect, 2)) : Math.round(512 * safeAspect);
  const h = safeAspect >= 1 ? Math.round(w / safeAspect) : 512;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#1A1B20';
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(key, tex);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const sw = Math.max(1, img.naturalWidth);
    const sh = Math.max(1, img.naturalHeight);
    const imgAspect = sw / sh;

    let sx = 0;
    let sy = 0;
    let cropW = sw;
    let cropH = sh;

    if (imgAspect > safeAspect) {
      cropH = sh;
      cropW = sh * safeAspect;
      sx = (sw - cropW) * 0.5;
    } else if (imgAspect < safeAspect) {
      cropW = sw;
      cropH = sw / safeAspect;
      sy = (sh - cropH) * 0.25;
    }

    ctx.fillStyle = '#1A1B20';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, w, h);
    tex.needsUpdate = true;
    onReady?.(tex);
  };
  img.src = dataUrl;
  return tex;
}

/**
 * Generates wooden pegboard diffuse, bump & roughness textures with crisp dot-hole grid (Image 1).
 */
export function getPegboardTextures(woodColor = '#CFA578'): PbrTextureSet {
  const key = `pegboard:${woodColor}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 384;
  const [c, ctx] = makeCanvas(w, h);
  const [b, bCtx] = makeCanvas(w, h);
  const [r, rCtx] = makeCanvas(w, h);

  ctx.fillStyle = woodColor;
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#B8B8B8';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#AEAEAE';
  rCtx.fillRect(0, 0, w, h);

  // Subtle wood grain
  ctx.strokeStyle = 'rgba(120, 78, 42, 0.1)';
  ctx.lineWidth = 1.5;
  for (let y = 0; y < h; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Crisp grid of recessed peg holes
  const cols = 18;
  const rows = 13;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = 20 + col * ((w - 40) / (cols - 1));
      const cy = 20 + row * ((h - 40) / (rows - 1));
      ctx.fillStyle = '#4B3321';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 240, 220, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.2, 0.2, Math.PI * 1.1);
      ctx.stroke();

      bCtx.fillStyle = '#202020';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      bCtx.fill();

      rCtx.fillStyle = '#F0F0F0';
      rCtx.beginPath();
      rCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const pair = finalizePbr(c, b, r, 1);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Ornate vintage Persian / Nordic patterned rug texture under the desk (Image 1).
 */
export function getPersianRugTextures(
  baseColor = '#DDD5C7',
  accentColor = '#5E534A'
): PbrTextureSet {
  const key = `persian-rug:${baseColor}:${accentColor}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#EFEFEF';
  rCtx.fillRect(0, 0, size, size);

  // Ornamental double border
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 16;
  ctx.strokeRect(20, 20, size - 40, size - 40);
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 46, size - 92, size - 92);

  // Floral medallions & repeating motif
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const mx = 104 + col * 101;
      const my = 104 + row * 101;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mx, my - 34);
      ctx.lineTo(mx + 34, my);
      ctx.lineTo(mx, my + 34);
      ctx.lineTo(mx - 34, my);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Fine woven carpet pile noise
  for (let i = 0; i < 3800; i++) {
    const x = (i * 197 + 19) % size;
    const y = (i * 313 + 53) % size;
    bCtx.fillStyle = i % 2 === 0 ? '#ACACAC' : '#525252';
    bCtx.fillRect(x, y, 2, 2);
  }

  const pair = finalizePbr(c, b, r, 1);
  pbrCache.set(key, pair);
  return pair;
}

/**
 * Pastel anime desk mat texture.
 */
export function getDeskMatTexture(accent = '#FF9EC4'): THREE.CanvasTexture {
  const key = `deskmat:${accent}`;
  const existing = textureCache.get(key) as THREE.CanvasTexture | undefined;
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#362F4A');
  g.addColorStop(0.55, '#59426C');
  g.addColorStop(1, '#3D4C73');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.arc(135, 128, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(380, 110, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
