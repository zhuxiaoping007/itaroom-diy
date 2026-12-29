import { TextureCache } from './textureCache';
import * as THREE from 'three';
import { BeddingPatternPreset, BeddingPrintMode } from '../types/room';

const beddingMapCache = new TextureCache<THREE.CanvasTexture>(10,t=>t.dispose());

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function drawPatternAndWeave(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  presetPattern: BeddingPatternPreset
) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);

  const [r, g, b] = hexToRgb(color);
  const darkTint = `rgba(${Math.max(0, r - 34)}, ${Math.max(0, g - 34)}, ${Math.max(
    0,
    b - 34
  )}, 0.22)`;

  if (presetPattern === 'plaid') {
    ctx.fillStyle = darkTint;
    const step = 96;
    for (let i = 0; i < size; i += step) {
      ctx.fillRect(i, 0, 26, size);
      ctx.fillRect(0, i, size, 26);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 48; i < size; i += step) {
      ctx.fillRect(i, 0, 10, size);
      ctx.fillRect(0, i, size, 10);
    }
  } else if (presetPattern === 'stripe') {
    ctx.fillStyle = darkTint;
    for (let x = 0; x < size; x += 48) {
      ctx.fillRect(x, 0, 16, size);
    }
  }
}

function applyClothWeaveOverlay(ctx: CanvasRenderingContext2D, size: number) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40, 32, 28, 0.04)';
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
}

/**
 * Generates a high-res 1024x1024 opaque PBR bedding CanvasTexture supporting:
 * - Custom base color + preset plaid/stripe pattern
 * - Custom anime artwork print in 'single' (full centered poster) or 'tile' (seamless pattern) mode
 * - Subtle woven cloth overlay so bumpMap & scene shadows blend naturally
 */
export function getCustomBeddingTexture(
  color: string,
  presetPattern: BeddingPatternPreset,
  imageUrl: string | undefined,
  printMode: BeddingPrintMode,
  printScale: number,
  onReady?: () => void
): THREE.CanvasTexture {
  const imgKey = imageUrl || 'none';
  const key = `bed-custom:${color}:${presetPattern}:${imgKey}:${printMode}:${printScale.toFixed(2)}`;
  const cached = beddingMapCache.get(key);
  if (cached) return cached;

  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  drawPatternAndWeave(ctx, size, color, presetPattern);
  applyClothWeaveOverlay(ctx, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  beddingMapCache.set(key, tex);

  if (imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawPatternAndWeave(ctx, size, color, presetPattern);

      if (printMode === 'single') {
        // Fit/cover user anime artwork cleanly centered on duvet/pillow
        const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        let drawW = size * printScale;
        let drawH = size * printScale;
        if (imgRatio > 1) {
          drawW = drawH * imgRatio;
        } else {
          drawH = drawW / imgRatio;
        }
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      } else {
        // Seamless brick-offset tiled pattern
        const tileSize = Math.max(96, Math.round(256 * printScale));
        const pad = Math.round(tileSize * 0.12);
        const artSide = tileSize - pad * 2;
        const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const aw = imgRatio >= 1 ? artSide : artSide * imgRatio;
        const ah = imgRatio >= 1 ? artSide / imgRatio : artSide;

        ctx.save();
        ctx.globalAlpha = 0.92;
        for (let row = 0; row * tileSize < size + tileSize; row++) {
          const offsetX = row % 2 === 0 ? 0 : tileSize * 0.5;
          for (let col = -1; col * tileSize < size + tileSize; col++) {
            const cx = col * tileSize + offsetX + tileSize / 2;
            const cy = row * tileSize + tileSize / 2;
            ctx.drawImage(img, cx - aw / 2, cy - ah / 2, aw, ah);
          }
        }
        ctx.restore();
      }

      applyClothWeaveOverlay(ctx, size);
      tex.needsUpdate = true;
      onReady?.();
    };
    img.src = imageUrl;
  }

  return tex;
}
