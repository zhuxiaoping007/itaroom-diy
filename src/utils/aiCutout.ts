export interface CutoutResult {
  dataUrl: string;
  method: 'ai' | 'fallback';
}

export interface WandSeedPoint {
  nx: number;
  ny: number;
  tolerance: number;
}

export interface ProtectionMaskData {
  width: number;
  height: number;
  mask: Uint8Array;
}

const cutoutCache = new Map<string, CutoutResult>();

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Edge-aware scenic foreground/background splitter fallback when WASM/ONNX AI model
 * is unavailable offline:
 * - Computes Sobel edge magnitude so crisp anime lineart acts as a stop barrier.
 * - For solid studio backdrops (4 corners match), floods all 4 borders.
 * - For scenic illustrations (sky/horizon/distant village), runs O(W*H) multi-seed
 *   gradient BFS from top border + upper 50% side borders while protecting bottom foreground.
 */
async function smartFloodFillCutout(sourceDataUrl: string): Promise<string> {
  const img = await loadImg(sourceDataUrl);
  const maxDim = 768;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * scale));
  const h = Math.max(16, Math.round(img.naturalHeight * scale));
  const total = w * h;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Check if already mostly transparent around corners
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let transparentCorners = 0;
  for (const idx of corners) {
    if (d[idx + 3] < 128) transparentCorners++;
  }
  if (transparentCorners >= 3) {
    return sourceDataUrl;
  }

  // Luminance buffer + Sobel edge magnitude map
  const lum = new Float32Array(total);
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    lum[p] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  }
  const edgeMag = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const p = row + x;
      const gx =
        -lum[p - w - 1] +
        lum[p - w + 1] -
        2 * lum[p - 1] +
        2 * lum[p + 1] -
        lum[p + w - 1] +
        lum[p + w + 1];
      const gy =
        -lum[p - w - 1] -
        2 * lum[p - w] -
        lum[p - w + 1] +
        lum[p + w - 1] +
        2 * lum[p + w] +
        lum[p + w + 1];
      edgeMag[p] = Math.sqrt(gx * gx + gy * gy) * 0.25;
    }
  }

  // Check if all 4 corners belong to a solid backdrop
  let maxCornerDist = 0;
  for (let a = 0; a < corners.length; a++) {
    for (let b = a + 1; b < corners.length; b++) {
      const ia = corners[a];
      const ib = corners[b];
      const dist = Math.hypot(d[ia] - d[ib], d[ia + 1] - d[ib + 1], d[ia + 2] - d[ib + 2]);
      if (dist > maxCornerDist) maxCornerDist = dist;
    }
  }
  const isSolidBackdrop = maxCornerDist < 46;

  // Collect border seed indices
  const seeds: number[] = [];
  for (let x = 0; x < w; x++) {
    seeds.push(x);
  }
  const sideMaxY = isSolidBackdrop ? h - 1 : Math.floor(h * 0.5);
  for (let y = 1; y < sideMaxY; y++) {
    seeds.push(y * w);
    seeds.push(y * w + (w - 1));
  }
  if (isSolidBackdrop) {
    for (let x = 0; x < w; x++) {
      seeds.push((h - 1) * w + x);
    }
  }

  const removed = new Uint8Array(total);
  const visitedWave = new Int32Array(total);
  const queue = new Int32Array(total);
  let waveId = 0;

  for (const seedP of seeds) {
    if (removed[seedP]) continue;
    const si = seedP * 4;
    if (d[si + 3] < 30) {
      removed[seedP] = 1;
      continue;
    }
    if (edgeMag[seedP] >= 44) continue;

    const sR = d[si];
    const sG = d[si + 1];
    const sB = d[si + 2];

    waveId += 1;
    let head = 0;
    let tail = 0;
    visitedWave[seedP] = waveId;
    removed[seedP] = 1;
    queue[tail++] = seedP;

    const maxSeedDist = isSolidBackdrop ? 62 : 82;
    const maxStepDist = isSolidBackdrop ? 28 : 22;

    while (head < tail) {
      const p = queue[head++];
      const pi = p * 4;
      const cR = d[pi];
      const cG = d[pi + 1];
      const cB = d[pi + 2];
      const px = p % w;
      const py = (p / w) | 0;

      const tryNeighbor = (np: number) => {
        if (removed[np] || visitedWave[np] === waveId) return;
        visitedWave[np] = waveId;
        const ni = np * 4;
        if (d[ni + 3] < 30) {
          removed[np] = 1;
          queue[tail++] = np;
          return;
        }
        if (edgeMag[np] >= 44) return;
        const stepDist = Math.hypot(d[ni] - cR, d[ni + 1] - cG, d[ni + 2] - cB);
        if (stepDist >= maxStepDist) return;
        const seedDist = Math.hypot(d[ni] - sR, d[ni + 1] - sG, d[ni + 2] - sB);
        if (seedDist >= maxSeedDist) return;

        removed[np] = 1;
        queue[tail++] = np;
      };

      if (px > 0) tryNeighbor(p - 1);
      if (px < w - 1) tryNeighbor(p + 1);
      if (py > 0) tryNeighbor(p - w);
      if (py < h - 1) tryNeighbor(p + w);
    }
  }

  // Apply transparency + 1px soft edge feathering
  for (let p = 0; p < total; p++) {
    if (removed[p]) {
      d[p * 4 + 3] = 0;
    } else {
      const px = p % w;
      const py = (p / w) | 0;
      const touchesRemoved =
        (px > 0 && removed[p - 1]) ||
        (px < w - 1 && removed[p + 1]) ||
        (py > 0 && removed[p - w]) ||
        (py < h - 1 && removed[p + w]);
      if (touchesRemoved) {
        d[p * 4 + 3] = Math.round(d[p * 4 + 3] * 0.72);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Flood-fills from image outer borders to identify true exterior background,
 * seals any enclosed interior holes (e.g. white shirts, eyes, silver hair),
 * and reinforces interior pixels to Alpha = 255 while keeping 1-2px anti-aliased edge feathering.
 */
export async function reinforceForegroundAlpha(
  cutoutDataUrl: string,
  sourceDataUrl?: string
): Promise<string> {
  const img = await loadImg(cutoutDataUrl);
  const w = Math.max(1, img.naturalWidth);
  const h = Math.max(1, img.naturalHeight);
  const total = w * h;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let srcData: Uint8ClampedArray | null = null;
  if (sourceDataUrl) {
    try {
      const srcImg = await loadImg(sourceDataUrl);
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = w;
      srcCanvas.height = h;
      const srcCtx = srcCanvas.getContext('2d')!;
      srcCtx.drawImage(srcImg, 0, 0, w, h);
      srcData = srcCtx.getImageData(0, 0, w, h).data;
    } catch {
      srcData = null;
    }
  }

  // Binary foreground mask before exterior BFS
  const isFg = new Uint8Array(total);
  for (let p = 0; p < total; p++) {
    if (d[p * 4 + 3] >= 48) {
      isFg[p] = 1;
    }
  }

  // BFS from all 4 borders across !isFg pixels to find true exterior background
  const outerBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPushBg = (p: number) => {
    if (!isFg[p] && !outerBg[p]) {
      outerBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPushBg(x);
    tryPushBg((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    tryPushBg(y * w);
    tryPushBg(y * w + (w - 1));
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p / w) | 0;
    if (px > 0) tryPushBg(p - 1);
    if (px < w - 1) tryPushBg(p + 1);
    if (py > 0) tryPushBg(p - w);
    if (py < h - 1) tryPushBg(p + w);
  }

  // Compute 1px and 2px outer contour ring touching outerBg
  const edge1 = new Uint8Array(total);
  for (let p = 0; p < total; p++) {
    if (outerBg[p]) continue;
    const px = p % w;
    const py = (p / w) | 0;
    if (
      (px > 0 && outerBg[p - 1]) ||
      (px < w - 1 && outerBg[p + 1]) ||
      (py > 0 && outerBg[p - w]) ||
      (py < h - 1 && outerBg[p + w])
    ) {
      edge1[p] = 1;
    }
  }

  const edge2 = new Uint8Array(total);
  for (let p = 0; p < total; p++) {
    if (outerBg[p] || edge1[p]) continue;
    const px = p % w;
    const py = (p / w) | 0;
    if (
      (px > 0 && edge1[p - 1]) ||
      (px < w - 1 && edge1[p + 1]) ||
      (py > 0 && edge1[p - w]) ||
      (py < h - 1 && edge1[p + w])
    ) {
      edge2[p] = 1;
    }
  }

  // Seal interior holes & reinforce interior alpha = 255
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    if (outerBg[p]) {
      d[i + 3] = 0;
    } else if (edge1[p] || edge2[p]) {
      const a = d[i + 3];
      d[i + 3] = a >= 160 ? 255 : Math.min(255, Math.max(72, Math.round(a * 1.15)));
    } else {
      if (d[i + 3] < 24 && srcData) {
        d[i] = srcData[i];
        d[i + 1] = srcData[i + 1];
        d[i + 2] = srcData[i + 2];
      }
      d[i + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Extracts a 1px-dilated binary protection mask from an AI character cutout so
 * magic-wand flood-fills never bleed into character clothes, hair, eyes, or held items.
 */
export async function extractProtectionMaskFromCutout(
  cutoutDataUrl: string,
  targetW: number,
  targetH: number
): Promise<ProtectionMaskData> {
  const img = await loadImg(cutoutDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const data = ctx.getImageData(0, 0, targetW, targetH).data;
  const total = targetW * targetH;
  const rawMask = new Uint8Array(total);
  for (let p = 0; p < total; p++) {
    if (data[p * 4 + 3] >= 64) {
      rawMask[p] = 1;
    }
  }

  // 1px dilation to safeguard character outlines
  const mask = new Uint8Array(total);
  for (let y = 0; y < targetH; y++) {
    const rowOff = y * targetW;
    for (let x = 0; x < targetW; x++) {
      const p = rowOff + x;
      if (
        rawMask[p] ||
        (x > 0 && rawMask[p - 1]) ||
        (x < targetW - 1 && rawMask[p + 1]) ||
        (y > 0 && rawMask[p - targetW]) ||
        (y < targetH - 1 && rawMask[p + targetW])
      ) {
        mask[p] = 1;
      }
    }
  }

  return { width: targetW, height: targetH, mask };
}

/**
 * Interactive contiguous Magic-Wand flood-fill from user-clicked seed points,
 * optionally shielded by an AI subject & key-props protection mask.
 */
export async function applyWandBackgroundRemoval(
  sourceDataUrl: string,
  seeds: WandSeedPoint[],
  protectForeground: boolean,
  aiCutoutUrl?: string | null
): Promise<string> {
  if (seeds.length === 0) return sourceDataUrl;

  const img = await loadImg(sourceDataUrl);
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * scale));
  const h = Math.max(16, Math.round(img.naturalHeight * scale));
  const total = w * h;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let protMask: ProtectionMaskData | null = null;
  if (protectForeground && aiCutoutUrl) {
    try {
      protMask = await extractProtectionMaskFromCutout(aiCutoutUrl, w, h);
    } catch {
      protMask = null;
    }
  }

  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  const visited = new Uint8Array(total);

  for (const seed of seeds) {
    const sx = Math.max(0, Math.min(w - 1, Math.round(seed.nx * (w - 1))));
    const sy = Math.max(0, Math.min(h - 1, Math.round(seed.ny * (h - 1))));
    const seedIdx = sy * w + sx;

    if (protMask && protMask.mask[seedIdx]) {
      continue;
    }

    // Average 3x3 neighborhood around click coordinate for noise-resilient seed color
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = sy + dy;
      if (ny < 0 || ny >= h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = sx + dx;
        if (nx < 0 || nx >= w) continue;
        const ni = (ny * w + nx) * 4;
        rSum += d[ni];
        gSum += d[ni + 1];
        bSum += d[ni + 2];
        count++;
      }
    }
    const sr = rSum / Math.max(1, count);
    const sg = gSum / Math.max(1, count);
    const sb = bSum / Math.max(1, count);

    const maxSeedDist = seed.tolerance * 2.55;
    const maxStepDist = Math.max(26, seed.tolerance * 0.95);

    visited.fill(0);
    let head = 0;
    let tail = 0;

    visited[seedIdx] = 1;
    removed[seedIdx] = 1;
    queue[tail++] = seedIdx;

    while (head < tail) {
      const p = queue[head++];
      const pi = p * 4;
      const cr = d[pi];
      const cg = d[pi + 1];
      const cb = d[pi + 2];
      const px = p % w;
      const py = (p / w) | 0;

      const tryNeighbor = (np: number) => {
        if (visited[np]) return;
        if (protMask && protMask.mask[np]) return;
        const ni = np * 4;
        if (d[ni + 3] < 24) {
          visited[np] = 1;
          removed[np] = 1;
          queue[tail++] = np;
          return;
        }
        const drSeed = d[ni] - sr;
        const dgSeed = d[ni + 1] - sg;
        const dbSeed = d[ni + 2] - sb;
        const seedDist = Math.sqrt(
          drSeed * drSeed + dgSeed * dgSeed + dbSeed * dbSeed
        );
        if (seedDist > maxSeedDist) return;

        const drStep = d[ni] - cr;
        const dgStep = d[ni + 1] - cg;
        const dbStep = d[ni + 2] - cb;
        const stepDist = Math.sqrt(
          drStep * drStep + dgStep * dgStep + dbStep * dbStep
        );
        if (stepDist > maxStepDist) return;

        visited[np] = 1;
        removed[np] = 1;
        queue[tail++] = np;
      };

      if (px > 0) tryNeighbor(p - 1);
      if (px < w - 1) tryNeighbor(p + 1);
      if (py > 0) tryNeighbor(p - w);
      if (py < h - 1) tryNeighbor(p + w);
    }
  }

  // Apply alpha: removed -> 0; remaining foreground -> solid 255 with 1px soft feather on boundary
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    if (removed[p]) {
      d[i + 3] = 0;
    } else {
      const px = p % w;
      const py = (p / w) | 0;
      const touchesRemoved =
        (px > 0 && removed[p - 1]) ||
        (px < w - 1 && removed[p + 1]) ||
        (py > 0 && removed[p - w]) ||
        (py < h - 1 && removed[p + w]);
      d[i + 3] = touchesRemoved ? 215 : 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Extracts anime character foreground with transparent background using pure-JS
 * edge-aware flood-fill & interior hole-filling (100% offline, zero WASM/fetch).
 */
export async function removeCharacterBackground(
  sourceDataUrl: string,
  onProgress?: (status: string) => void
): Promise<CutoutResult> {
  const key = `${sourceDataUrl.length}:${sourceDataUrl.slice(0, 64)}`;
  const cached = cutoutCache.get(key);
  if (cached) return cached;

  onProgress?.('正在进行离线智能轮廓识别...');
  const rawFallbackUrl = await smartFloodFillCutout(sourceDataUrl);
  onProgress?.('正在强化人物主体与边缘防透处理...');
  const reinforcedUrl = await reinforceForegroundAlpha(rawFallbackUrl, sourceDataUrl);
  const res: CutoutResult = { dataUrl: reinforcedUrl, method: 'fallback' };
  cutoutCache.set(key, res);
  return res;
}
