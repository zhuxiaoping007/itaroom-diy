/**
 * WebGL2 能力检测与移动设备渲染像素预算工具（§5 & §7.6）
 */

export function checkWebGL2Support(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      stencil: true,
    });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function computeSafeDpr(
  cssWidth: number,
  cssHeight: number,
  qualityTier: 'smooth' | 'high'
): number {
  const rawDpr =
    typeof window !== 'undefined' && window.devicePixelRatio
      ? window.devicePixelRatio
      : 1;
  const maxTierDpr = qualityTier === 'high' ? 2 : 1.5;
  const area = Math.max(1, cssWidth * cssHeight);
  const pixelBudget = qualityTier === 'high' ? 3_200_000 : 1_800_000;
  const budgetDpr = Math.sqrt(pixelBudget / area);
  return Math.max(1, Math.min(rawDpr, maxTierDpr, budgetDpr));
}
