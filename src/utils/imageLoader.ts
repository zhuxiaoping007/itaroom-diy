const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!/^data:/i.test(src) && !/^blob:/i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

/**
 * Checks whether an image has meaningful transparent background pixels (>= 3% pixels with alpha < 210).
 */
export function detectImageTransparency(img: HTMLImageElement): boolean {
  const sampleSize = 160;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.clearRect(0, 0, sampleSize, sampleSize);
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

  let transparentCount = 0;
  const totalPixels = sampleSize * sampleSize;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 210) {
      transparentCount++;
    }
  }
  return transparentCount / totalPixels >= 0.03;
}

/**
 * Downscales large uploaded photos to keep GPU textures & XHS Storage (1MB/key limit) fast & safe.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  maxDim = 1024,
  preserveAlpha?: boolean
): Promise<string> {
  const img = await loadImage(dataUrl);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const hasAlpha = preserveAlpha ?? detectImageTransparency(img);
  if (scale === 1 && dataUrl.length < 480_000) {
    return dataUrl;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  if (hasAlpha) {
    return canvas.toDataURL('image/png');
  }
  return canvas.toDataURL('image/jpeg', 0.84);
}
