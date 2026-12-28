import { GoodsSynthesisOptions, PosterAspect, QuicksandShape } from '../types/room';
import {
  QUICKSAND_PRESETS,
  resolveQuicksandRecipes,
  SAND_DENSITY_WEIGHT,
} from '../constants/roomConfig';

export interface SynthesizedGoodsResult {
  dataUrl: string;
  width: number;
  height: number;
  cushionTextureDataUrl?: string;
  quicksandBgDataUrl?: string;
  quicksandFgDataUrl?: string;
  figureCutoutDataUrl?: string;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Draws user image fitted (cover or contain) into (dx, dy, dw, dh) with pan & zoom support.
 */
function drawCroppedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  options: Pick<GoodsSynthesisOptions, 'offsetX' | 'offsetY' | 'cropZoom'>,
  mode: 'cover' | 'contain' = 'cover'
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = dw / Math.max(1, dh);

  let baseW: number;
  let baseH: number;
  if (mode === 'cover') {
    if (imgRatio > boxRatio) {
      baseH = dh;
      baseW = dh * imgRatio;
    } else {
      baseW = dw;
      baseH = dw / imgRatio;
    }
  } else {
    if (imgRatio > boxRatio) {
      baseW = dw;
      baseH = dw / imgRatio;
    } else {
      baseH = dh;
      baseW = dh * imgRatio;
    }
  }

  const drawW = baseW * options.cropZoom;
  const drawH = baseH * options.cropZoom;
  const panLimitX = Math.max(dw * 0.45, (drawW - dw) * 0.5 + dw * 0.15);
  const panLimitY = Math.max(dh * 0.45, (drawH - dh) * 0.5 + dh * 0.15);

  const cx = dx + dw / 2 + options.offsetX * panLimitX;
  const cy = dy + dh / 2 + options.offsetY * panLimitY;

  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
}

/**
 * Draws a crisp 4-point star sparkle for glitter/holo textures.
 */
function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.15, y - size * 0.15, x + size, y);
  ctx.quadraticCurveTo(x + size * 0.15, y + size * 0.15, x, y + size);
  ctx.quadraticCurveTo(x - size * 0.15, y + size * 0.15, x - size, y);
  ctx.quadraticCurveTo(x - size * 0.15, y - size * 0.15, x, y - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Generates an expanded silhouette mask by stamping the source image radially across N angles.
 */
function createDilatedMask(
  sourceCanvas: HTMLCanvasElement,
  radius: number,
  fillStyle: string,
  steps = 28
): HTMLCanvasElement {
  const [mask, mCtx] = createCanvas(sourceCanvas.width, sourceCanvas.height);
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    mCtx.drawImage(
      sourceCanvas,
      Math.cos(angle) * radius,
      Math.sin(angle) * radius
    );
  }
  // Fill core holes at half radius too
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    mCtx.drawImage(
      sourceCanvas,
      Math.cos(angle) * (radius * 0.5),
      Math.sin(angle) * (radius * 0.5)
    );
  }
  mCtx.drawImage(sourceCanvas, 0, 0);

  mCtx.globalCompositeOperation = 'source-in';
  mCtx.fillStyle = fillStyle;
  mCtx.fillRect(0, 0, mask.width, mask.height);
  return mask;
}

/**
 * Adds sleek diagonal acrylic glass sheen stripes clipped inside existing alpha silhouette.
 */
function applyAcrylicSheen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';

  const sheen1 = ctx.createLinearGradient(0, 0, w, h);
  sheen1.addColorStop(0, 'rgba(255,255,255,0)');
  sheen1.addColorStop(0.28, 'rgba(255,255,255,0.28)');
  sheen1.addColorStop(0.36, 'rgba(255,255,255,0.06)');
  sheen1.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  sheen1.addColorStop(0.62, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen1;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

/**
 * 1. Can Badge (吧唧圆形徽章) - 640x640
 */
function synthesizeBadge(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const size = 640;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 278;
  const [canvas, ctx] = createCanvas(size, size);

  // Soft bottom drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(48, 30, 58, 0.34)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clip circular artwork
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#FFF9FC';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  drawCroppedImage(
    ctx,
    img,
    cx - radius,
    cy - radius,
    radius * 2,
    radius * 2,
    options,
    'cover'
  );

  // Finish overlays
  if (options.badgeFinish === 'holo') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const holo = ctx.createLinearGradient(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius
    );
    holo.addColorStop(0, 'rgba(255, 130, 190, 0.34)');
    holo.addColorStop(0.25, 'rgba(255, 224, 130, 0.28)');
    holo.addColorStop(0.5, 'rgba(130, 245, 225, 0.32)');
    holo.addColorStop(0.75, 'rgba(145, 175, 255, 0.34)');
    holo.addColorStop(1, 'rgba(255, 155, 235, 0.34)');
    ctx.fillStyle = holo;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Fine diffraction diagonal streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    for (let d = -radius * 2; d < radius * 2; d += 26) {
      ctx.beginPath();
      ctx.moveTo(cx + d - 120, cy - radius);
      ctx.lineTo(cx + d + 120, cy + radius);
      ctx.stroke();
    }
    ctx.restore();
  } else if (options.badgeFinish === 'glitter') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pearl = ctx.createRadialGradient(cx - 80, cy - 80, 20, cx, cy, radius);
    pearl.addColorStop(0, 'rgba(255, 248, 255, 0.28)');
    pearl.addColorStop(1, 'rgba(255, 195, 235, 0.14)');
    ctx.fillStyle = pearl;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();

    const palette = ['#FFFFFF', '#FFD6F0', '#D4F4FF', '#FFF5C0'];
    for (let i = 0; i < 68; i++) {
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const dist = Math.sqrt((i + 0.5) / 68) * (radius - 22);
      const sx = cx + Math.cos(angle) * dist;
      const sy = cy + Math.sin(angle) * dist;
      const col = palette[i % palette.length];
      if (i % 4 === 0) {
        drawSparkle(ctx, sx, sy, 9 + (i % 5), col, 0.85);
      } else {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // 3D curved tin dome edge shading
  const domeShade = ctx.createRadialGradient(cx - 50, cy - 55, radius * 0.55, cx, cy, radius);
  domeShade.addColorStop(0, 'rgba(255,255,255,0)');
  domeShade.addColorStop(0.84, 'rgba(35, 20, 48, 0.06)');
  domeShade.addColorStop(0.95, 'rgba(35, 20, 48, 0.25)');
  domeShade.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
  ctx.fillStyle = domeShade;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Curved top-left glossy reflection crescent
  const gloss = ctx.createLinearGradient(cx - 180, cy - 230, cx + 60, cy + 20);
  gloss.addColorStop(0, 'rgba(255,255,255,0.68)');
  gloss.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(cx - 55, cy - 115, 195, 118, -0.42, 0, Math.PI * 2);
  ctx.fill();

  // Bottom bounce highlight
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + 40, cy + 195, 145, 36, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Outer crisp metallic crimp bevel ring
  const rimGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  rimGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  rimGrad.addColorStop(0.45, 'rgba(214,220,235,0.85)');
  rimGrad.addColorStop(1, 'rgba(130,122,148,0.75)');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
  ctx.stroke();

  return { dataUrl: canvas.toDataURL('image/png'), width: size, height: size };
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bottomRadius: number
) {
  const rTop = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + rTop);
  ctx.arc(x + rTop, y + rTop, rTop, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h - bottomRadius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - bottomRadius, y + h);
  ctx.lineTo(x + bottomRadius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bottomRadius);
  ctx.closePath();
}

/**
 * 2. Acrylic Stand (亚克力立牌 + 椭圆底座) - 720x920
 */
function synthesizeStand(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const W = 720;
  const H = 920;
  const [canvas, ctx] = createCanvas(W, H);

  const standBottomY = 770;
  const bodyW = 540;
  const bodyH = 680;
  const bodyX = (W - bodyW) / 2;
  const bodyY = standBottomY - bodyH;

  // Build isolated standee layer first so we can apply drop shadows & acrylic sheen cleanly
  const [standeeLayer, sCtx] = createCanvas(W, H);

  if (options.hasTransparency && options.acrylicShape === 'auto') {
    // Render user transparent subject onto temporary canvas
    const [subjCanvas, subjCtx] = createCanvas(W, H);
    drawCroppedImage(
      subjCtx,
      img,
      bodyX + 28,
      bodyY + 24,
      bodyW - 56,
      bodyH - 28,
      options,
      'contain'
    );

    const outerAcrylic = createDilatedMask(subjCanvas, 26, 'rgba(218, 242, 255, 0.84)', 32);
    const whiteBacking = createDilatedMask(subjCanvas, 13, '#FFFFFF', 24);

    // Subtle acrylic edge rim shadow
    sCtx.save();
    sCtx.shadowColor = 'rgba(130, 175, 205, 0.65)';
    sCtx.shadowBlur = 4;
    sCtx.drawImage(outerAcrylic, 0, 0);
    sCtx.restore();

    // Small acrylic insertion tab at bottom center
    sCtx.fillStyle = 'rgba(218, 242, 255, 0.9)';
    sCtx.beginPath();
    sCtx.roundRect(W / 2 - 48, standBottomY - 26, 96, 48, 10);
    sCtx.fill();

    sCtx.drawImage(whiteBacking, 0, 0);
    sCtx.drawImage(subjCanvas, 0, 0);
    applyAcrylicSheen(sCtx, W, H);
  } else {
    // Rounded-rect or Arch acrylic standee
    const shapeX = bodyX + 44;
    const shapeY = bodyY + 34;
    const shapeW = bodyW - 88;
    const shapeH = bodyH - 34;

    const traceShape = (c: CanvasRenderingContext2D, inset: number) => {
      const sx = shapeX + inset;
      const sy = shapeY + inset;
      const sw = shapeW - inset * 2;
      const sh = shapeH - inset * 2;
      if (options.acrylicShape === 'arch') {
        drawArchPath(c, sx, sy, sw, sh, Math.max(16, 36 - inset));
      } else {
        c.beginPath();
        c.roundRect(sx, sy, sw, sh, Math.max(18, 44 - inset));
      }
    };

    // Outer clear acrylic border
    sCtx.fillStyle = 'rgba(220, 243, 255, 0.85)';
    traceShape(sCtx, 0);
    sCtx.fill();
    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    sCtx.lineWidth = 4;
    sCtx.stroke();

    // White backing
    sCtx.fillStyle = '#FFFFFF';
    traceShape(sCtx, 14);
    sCtx.fill();

    // Clipped artwork
    sCtx.save();
    traceShape(sCtx, 22);
    sCtx.clip();
    drawCroppedImage(
      sCtx,
      img,
      shapeX + 22,
      shapeY + 22,
      shapeW - 44,
      shapeH - 44,
      options,
      'cover'
    );
    sCtx.restore();

    applyAcrylicSheen(sCtx, W, H);
  }

  // Draw Elliptical 3D Acrylic Base at bottom
  const baseCx = W / 2;
  const baseCy = standBottomY + 28;
  const baseRx = 225;
  const baseRy = 64;
  const baseThickness = 22;

  // Ground shadow under base
  ctx.save();
  ctx.fillStyle = 'rgba(46, 32, 62, 0.24)';
  ctx.filter = 'blur(12px)';
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy + baseThickness + 8, baseRx + 14, baseRy + 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Base 3D side thickness
  const sideGrad = ctx.createLinearGradient(baseCx - baseRx, baseCy, baseCx + baseRx, baseCy + baseThickness);
  sideGrad.addColorStop(0, 'rgba(182, 224, 248, 0.88)');
  sideGrad.addColorStop(0.5, 'rgba(232, 247, 255, 0.92)');
  sideGrad.addColorStop(1, 'rgba(164, 212, 242, 0.88)');
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy + baseThickness, baseRx, baseRy, 0, 0, Math.PI);
  ctx.lineTo(baseCx - baseRx, baseCy);
  ctx.ellipse(baseCx, baseCy, baseRx, baseRy, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();

  // Base top plate
  const topGrad = ctx.createLinearGradient(baseCx - baseRx, baseCy - baseRy, baseCx + baseRx, baseCy + baseRy);
  topGrad.addColorStop(0, 'rgba(246, 252, 255, 0.92)');
  topGrad.addColorStop(0.5, 'rgba(220, 242, 255, 0.85)');
  topGrad.addColorStop(1, 'rgba(244, 251, 255, 0.94)');
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy, baseRx, baseRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Recessed standee slot on base
  ctx.fillStyle = 'rgba(130, 174, 206, 0.45)';
  ctx.beginPath();
  ctx.roundRect(baseCx - 92, baseCy - 7, 184, 15, 7);
  ctx.fill();

  // Composite standee body onto base with soft shadow
  ctx.save();
  ctx.shadowColor = 'rgba(55, 42, 72, 0.22)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.drawImage(standeeLayer, 0, 0);
  ctx.restore();

  return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
}

function getPosterAspectRatio(aspect: PosterAspect, img: HTMLImageElement): number {
  switch (aspect) {
    case '2:3':
      return 2 / 3;
    case '3:2':
      return 3 / 2;
    case '1:1':
      return 1;
    case '3:4':
      return 3 / 4;
    case 'auto':
    default: {
      const r = img.naturalWidth / Math.max(1, img.naturalHeight);
      return Math.min(1.85, Math.max(0.54, r));
    }
  }
}

/**
 * Draws a cute semi-transparent pastel washi tape strip with serrated torn ends.
 */
function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string,
  stripeColor: string
) {
  const tw = 112;
  const th = 34;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.shadowColor = 'rgba(60, 40, 70, 0.16)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;

  ctx.beginPath();
  ctx.moveTo(-tw / 2, -th / 2);
  ctx.lineTo(tw / 2, -th / 2);
  // Right serrated edge
  for (let i = 0; i <= 4; i++) {
    const yy = -th / 2 + (th / 4) * i;
    const xx = tw / 2 + (i % 2 === 0 ? 4 : -4);
    ctx.lineTo(xx, yy);
  }
  ctx.lineTo(-tw / 2, th / 2);
  for (let i = 4; i >= 0; i--) {
    const yy = -th / 2 + (th / 4) * i;
    const xx = -tw / 2 + (i % 2 === 0 ? -4 : 4);
    ctx.lineTo(xx, yy);
  }
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = 5;
  for (let sx = -tw; sx < tw; sx += 18) {
    ctx.beginPath();
    ctx.moveTo(sx, -th);
    ctx.lineTo(sx + 20, th);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * 3. Poster / Wall Scroll (海报 / 挂画)
 */
function synthesizePoster(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const ratio = getPosterAspectRatio(options.posterAspect, img);
  const maxArtSide = 680;
  const artW = ratio >= 1 ? maxArtSide : Math.round(maxArtSide * ratio);
  const artH = ratio >= 1 ? Math.round(maxArtSide / ratio) : maxArtSide;

  if (options.posterFrame === 'washi') {
    const pad = 54;
    const W = artW + pad * 2;
    const H = artH + pad * 2;
    const [canvas, ctx] = createCanvas(W, H);

    // Paper shadow
    ctx.save();
    ctx.shadowColor = 'rgba(42, 28, 52, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pad - 10, pad - 10, artW + 20, artH + 20);
    ctx.restore();

    // Matte white border
    ctx.fillStyle = '#FFFDFB';
    ctx.fillRect(pad - 10, pad - 10, artW + 20, artH + 20);

    // Artwork
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, artW, artH);
    ctx.clip();
    drawCroppedImage(ctx, img, pad, pad, artW, artH, options, 'cover');
    ctx.restore();

    // Four pastel washi tapes at corners
    drawWashiTape(ctx, pad + 14, pad + 6, -0.62, 'rgba(255, 174, 206, 0.85)', 'rgba(255, 255, 255, 0.45)');
    drawWashiTape(ctx, pad + artW - 14, pad + 6, 0.62, 'rgba(176, 224, 255, 0.85)', 'rgba(255, 255, 255, 0.45)');
    drawWashiTape(ctx, pad + 14, pad + artH - 6, 0.62, 'rgba(206, 188, 255, 0.85)', 'rgba(255, 255, 255, 0.45)');
    drawWashiTape(ctx, pad + artW - 14, pad + artH - 6, -0.62, 'rgba(255, 218, 166, 0.85)', 'rgba(255, 255, 255, 0.45)');

    return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
  }

  if (options.posterFrame === 'scroll') {
    const sidePad = 68;
    const topPad = 105;
    const bottomPad = 56;
    const W = artW + sidePad * 2;
    const H = artH + topPad + bottomPad;
    const [canvas, ctx] = createCanvas(W, H);

    // Hanging string & tack
    ctx.strokeStyle = '#D7C4B2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sidePad + 56, topPad - 10);
    ctx.lineTo(W / 2, 22);
    ctx.lineTo(W - sidePad - 56, topPad - 10);
    ctx.stroke();

    ctx.fillStyle = '#FFE4EC';
    ctx.strokeStyle = '#C99AA8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scroll fabric shadow
    ctx.save();
    ctx.shadowColor = 'rgba(42, 28, 52, 0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFDFB';
    ctx.fillRect(sidePad, topPad, artW, artH);
    ctx.restore();

    // Artwork
    ctx.save();
    ctx.beginPath();
    ctx.rect(sidePad, topPad, artW, artH);
    ctx.clip();
    drawCroppedImage(ctx, img, sidePad, topPad, artW, artH, options, 'cover');

    // Subtle hanging cloth vertical sheen
    const sheen = ctx.createLinearGradient(sidePad, 0, sidePad + artW, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(0.2, 'rgba(0,0,0,0)');
    sheen.addColorStop(0.8, 'rgba(0,0,0,0)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(sidePad, topPad, artW, artH);
    ctx.restore();

    // Top and bottom hanging rods
    const drawRod = (ry: number) => {
      const rodGrad = ctx.createLinearGradient(0, ry - 14, 0, ry + 14);
      rodGrad.addColorStop(0, '#FFF6ED');
      rodGrad.addColorStop(0.5, '#E4D0BC');
      rodGrad.addColorStop(1, '#B3987E');
      ctx.save();
      ctx.shadowColor = 'rgba(42, 28, 52, 0.25)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = rodGrad;
      ctx.beginPath();
      ctx.roundRect(sidePad - 26, ry - 12, artW + 52, 24, 10);
      ctx.fill();
      ctx.restore();

      // Gold end caps
      ctx.fillStyle = '#E8C58E';
      ctx.beginPath();
      ctx.roundRect(sidePad - 34, ry - 14, 16, 28, 6);
      ctx.roundRect(sidePad + artW + 18, ry - 14, 16, 28, 6);
      ctx.fill();
    };

    drawRod(topPad);
    drawRod(topPad + artH);

    return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
  }

  // 'wood': Minimalist oak wooden frame + cream matboard + glass sheen
  const frameThickness = 32;
  const matThickness = 26;
  const outerPad = 36;
  const W = artW + (frameThickness + matThickness + outerPad) * 2;
  const H = artH + (frameThickness + matThickness + outerPad) * 2;
  const [canvas, ctx] = createCanvas(W, H);

  const fx = outerPad;
  const fy = outerPad;
  const fw = W - outerPad * 2;
  const fh = H - outerPad * 2;

  // Frame shadow
  ctx.save();
  ctx.shadowColor = 'rgba(42, 28, 52, 0.34)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#D9B18A';
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 14);
  ctx.fill();
  ctx.restore();

  // Warm oak wood frame
  const woodGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
  woodGrad.addColorStop(0, '#E8C49E');
  woodGrad.addColorStop(0.5, '#D2A679');
  woodGrad.addColorStop(1, '#B98A5C');
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 14);
  ctx.fill();

  // Cream matboard
  const mx = fx + frameThickness;
  const my = fy + frameThickness;
  const mw = fw - frameThickness * 2;
  const mh = fh - frameThickness * 2;
  ctx.fillStyle = '#FFFBF5';
  ctx.fillRect(mx, my, mw, mh);

  // Subtle inner frame bevel shadow
  ctx.strokeStyle = 'rgba(92, 62, 34, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(mx + 2, my + 2, mw - 4, mh - 4);

  // Artwork
  const ax = mx + matThickness;
  const ay = my + matThickness;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ax, ay, artW, artH);
  ctx.clip();
  drawCroppedImage(ctx, img, ax, ay, artW, artH, options, 'cover');

  // Glass reflection across frame interior
  const glass = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  glass.addColorStop(0, 'rgba(255,255,255,0.22)');
  glass.addColorStop(0.32, 'rgba(255,255,255,0.04)');
  glass.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  glass.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.fillRect(mx, my, mw, mh);
  ctx.restore();

  return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
}

/**
 * 4. Acrylic Keychain (亚克力钥匙扣 + 金属扣环/珠链) - 600x780
 */
function synthesizeKeychain(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const W = 600;
  const H = 780;
  const [canvas, ctx] = createCanvas(W, H);
  const cx = W / 2;

  // Draw charm body onto intermediate canvas first
  const [charmCanvas, cCtx] = createCanvas(W, H);
  const charmX = 85;
  const charmY = 185;
  const charmW = W - 170;
  const charmH = H - 230;

  if (options.hasTransparency) {
    const [subjCanvas, subjCtx] = createCanvas(W, H);
    drawCroppedImage(
      subjCtx,
      img,
      charmX + 20,
      charmY + 25,
      charmW - 40,
      charmH - 35,
      options,
      'contain'
    );

    // Top eyelet tab connected to charm
    subjCtx.fillStyle = '#FFFFFF';
    subjCtx.beginPath();
    subjCtx.arc(cx, charmY + 22, 16, 0, Math.PI * 2);
    subjCtx.fill();

    const outerAcrylic = createDilatedMask(subjCanvas, 26, 'rgba(218, 243, 255, 0.86)', 32);
    const whiteBacking = createDilatedMask(subjCanvas, 12, '#FFFFFF', 24);

    cCtx.drawImage(outerAcrylic, 0, 0);
    // Bridge eyelet tab explicitly
    cCtx.fillStyle = 'rgba(218, 243, 255, 0.9)';
    cCtx.beginPath();
    cCtx.arc(cx, charmY - 6, 30, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.drawImage(whiteBacking, 0, 0);
    cCtx.drawImage(subjCanvas, 0, 0);
    applyAcrylicSheen(cCtx, W, H);

    // Punched hole inside top eyelet tab
    cCtx.save();
    cCtx.globalCompositeOperation = 'destination-out';
    cCtx.beginPath();
    cCtx.arc(cx, charmY - 8, 12, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  } else {
    // Squircle acrylic charm with top eyelet tab
    cCtx.fillStyle = 'rgba(218, 243, 255, 0.88)';
    cCtx.beginPath();
    cCtx.arc(cx, charmY - 6, 32, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.beginPath();
    cCtx.roundRect(charmX, charmY, charmW, charmH, 68);
    cCtx.fill();

    cCtx.fillStyle = '#FFFFFF';
    cCtx.beginPath();
    cCtx.roundRect(charmX + 14, charmY + 14, charmW - 28, charmH - 28, 56);
    cCtx.fill();

    cCtx.save();
    cCtx.beginPath();
    cCtx.roundRect(charmX + 22, charmY + 22, charmW - 44, charmH - 44, 48);
    cCtx.clip();
    drawCroppedImage(
      cCtx,
      img,
      charmX + 22,
      charmY + 22,
      charmW - 44,
      charmH - 44,
      options,
      'cover'
    );
    cCtx.restore();

    applyAcrylicSheen(cCtx, W, H);

    // Punched hole
    cCtx.save();
    cCtx.globalCompositeOperation = 'destination-out';
    cCtx.beginPath();
    cCtx.arc(cx, charmY - 8, 12, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  // Draw shadow + charm onto main canvas
  ctx.save();
  ctx.shadowColor = 'rgba(42, 28, 52, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 10;
  ctx.drawImage(charmCanvas, 0, 0);
  ctx.restore();

  // Draw Top Hardware (Lobster Clasp OR Ball Chain)
  ctx.save();
  ctx.shadowColor = 'rgba(42, 28, 52, 0.24)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;

  // Connecting jump ring through hole
  const ringGrad = ctx.createLinearGradient(cx - 24, charmY - 40, cx + 24, charmY + 10);
  ringGrad.addColorStop(0, '#FFFFFF');
  ringGrad.addColorStop(0.5, '#C8D1DF');
  ringGrad.addColorStop(1, '#8A95A8');
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, charmY - 26, 20, 0, Math.PI * 2);
  ctx.stroke();

  if (options.keychainHardware === 'clasp') {
    // Swivel joint
    ctx.fillStyle = '#C4CDD9';
    ctx.beginPath();
    ctx.roundRect(cx - 12, charmY - 68, 24, 28, 8);
    ctx.fill();

    // Lobster clasp body
    ctx.strokeStyle = '#B8C2D1';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx, charmY - 115, 28, Math.PI * 0.15, Math.PI * 1.85);
    ctx.stroke();

    // Clasp trigger lever
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(cx + 22, charmY - 110, 14, 24, 6);
    ctx.fill();

    // Top key ring
    ctx.strokeStyle = '#9EA9BA';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, charmY - 156, 20, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Cute silver ball chain loop
    const beadCount = 16;
    for (let i = 0; i < beadCount; i++) {
      const t = (i / beadCount) * Math.PI * 2;
      const bx = cx + Math.sin(t) * 34;
      const by = charmY - 96 + Math.cos(t) * 58;
      const beadGrad = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, 9);
      beadGrad.addColorStop(0, '#FFFFFF');
      beadGrad.addColorStop(0.55, '#CBD5E1');
      beadGrad.addColorStop(1, '#7C8798');
      ctx.fillStyle = beadGrad;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Connector barrel at top
    ctx.fillStyle = '#AEB8C7';
    ctx.beginPath();
    ctx.roundRect(cx - 12, charmY - 162, 24, 16, 6);
    ctx.fill();
  }
  ctx.restore();

  return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
}

function tracePillowContour(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: 'square' | 'round',
  inset = 0
) {
  const px = x + inset;
  const py = y + inset;
  const pw = w - inset * 2;
  const ph = h - inset * 2;

  if (shape === 'round') {
    ctx.beginPath();
    ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
    return;
  }

  // Plump convex bezier square pillow
  const bulge = Math.min(pw, ph) * 0.065;
  const corner = Math.min(pw, ph) * 0.14;
  ctx.beginPath();
  ctx.moveTo(px + corner, py + bulge);
  ctx.quadraticCurveTo(px + pw / 2, py - bulge, px + pw - corner, py + bulge);
  ctx.quadraticCurveTo(px + pw - bulge, py + bulge, px + pw - bulge, py + corner);
  ctx.quadraticCurveTo(px + pw + bulge, py + ph / 2, px + pw - bulge, py + ph - corner);
  ctx.quadraticCurveTo(px + pw - bulge, py + ph - bulge, px + pw - corner, py + ph - bulge);
  ctx.quadraticCurveTo(px + pw / 2, py + ph + bulge, px + corner, py + ph - bulge);
  ctx.quadraticCurveTo(px + bulge, py + ph - bulge, px + bulge, py + ph - corner);
  ctx.quadraticCurveTo(px - bulge, py + ph / 2, px + bulge, py + corner);
  ctx.quadraticCurveTo(px + bulge, py + bulge, px + corner, py + bulge);
  ctx.closePath();
}

/**
 * 5. Cushion / Plush Pillow (抱枕 / 靠垫) - 720x720
 */
function synthesizeCushion(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const size = 720;
  const [canvas, ctx] = createCanvas(size, size);
  const pad = 64;
  const pw = size - pad * 2;
  const ph = size - pad * 2;

  // Drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(42, 28, 52, 0.28)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#FFFDFB';
  tracePillowContour(ctx, pad, pad, pw, ph, options.cushionShape);
  ctx.fill();
  ctx.restore();

  // Clipped pillow body
  ctx.save();
  tracePillowContour(ctx, pad, pad, pw, ph, options.cushionShape);
  ctx.clip();

  ctx.fillStyle = '#FFF8FB';
  ctx.fillRect(pad - 30, pad - 30, pw + 60, ph + 60);
  drawCroppedImage(ctx, img, pad - 10, pad - 10, pw + 20, ph + 20, options, 'cover');

  // Subtle fabric linen weave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // 3D plush inner puff shading
  const puff = ctx.createRadialGradient(
    size * 0.44,
    size * 0.42,
    pw * 0.16,
    size / 2,
    size / 2,
    pw * 0.62
  );
  puff.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  puff.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  puff.addColorStop(0.84, 'rgba(58, 36, 70, 0.14)');
  puff.addColorStop(1, 'rgba(40, 24, 54, 0.34)');
  ctx.fillStyle = puff;
  ctx.fillRect(0, 0, size, size);

  // Corner crease folds for square pillow
  if (options.cushionShape === 'square') {
    const drawCrease = (x1: number, y1: number, x2: number, y2: number) => {
      const cg = ctx.createLinearGradient(x1, y1, x2, y2);
      cg.addColorStop(0, 'rgba(42, 24, 56, 0.2)');
      cg.addColorStop(1, 'rgba(42, 24, 56, 0)');
      ctx.strokeStyle = cg;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    drawCrease(pad + 40, pad + 40, pad + 110, pad + 115);
    drawCrease(size - pad - 40, pad + 40, size - pad - 110, pad + 115);
    drawCrease(pad + 40, size - pad - 40, pad + 110, size - pad - 115);
    drawCrease(size - pad - 40, size - pad - 40, size - pad - 110, size - pad - 115);
  }

  // Dashed inner seam stitching
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 8]);
  tracePillowContour(ctx, pad, pad, pw, ph, options.cushionShape, 20);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Soft piped edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 4;
  tracePillowContour(ctx, pad, pad, pw, ph, options.cushionShape, 2);
  ctx.stroke();

  // Dedicated 100% opaque 512x512 full-bleed fabric texture for 3D pillow UV mapping
  const texSize = 512;
  const [fullCanvas, fCtx] = createCanvas(texSize, texSize);
  fCtx.fillStyle = '#F8F4EE';
  fCtx.fillRect(0, 0, texSize, texSize);
  drawCroppedImage(fCtx, img, 0, 0, texSize, texSize, options, 'cover');

  // Subtle peach-skin / linen fabric weave micro-grain
  fCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  fCtx.lineWidth = 1;
  for (let i = 0; i < texSize; i += 6) {
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(texSize, i);
    fCtx.stroke();
  }
  fCtx.strokeStyle = 'rgba(60, 45, 55, 0.04)';
  for (let i = 0; i < texSize; i += 6) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, texSize);
    fCtx.stroke();
  }

  // Delicate dashed sewing stitch border inset 4% (20px)
  const inset = Math.round(texSize * 0.04);
  fCtx.save();
  fCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  fCtx.lineWidth = 2.5;
  fCtx.setLineDash([8, 6]);
  fCtx.strokeRect(inset, inset, texSize - inset * 2, texSize - inset * 2);
  fCtx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: size,
    height: size,
    cushionTextureDataUrl: fullCanvas.toDataURL('image/png'),
  };
}

function mixHexWithWhite(hex: string, whiteRatio: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return '#FFE4F0';
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mr = Math.round(r + (255 - r) * whiteRatio);
  const mg = Math.round(g + (255 - g) * whiteRatio);
  const mb = Math.round(b + (255 - b) * whiteRatio);
  return `rgb(${mr}, ${mg}, ${mb})`;
}

function drawQuicksandParticle2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  shape: QuicksandShape,
  color: string,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;

  switch (shape) {
    case 'sand': {
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hex': {
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'star': {
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 1.15 : r * 0.48;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.globalAlpha = 0.92;
      const s = r * 1.15;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.bezierCurveTo(-s * 1.1, s * 0.1, -s * 1.05, -s * 0.75, -s * 0.42, -s * 0.78);
      ctx.bezierCurveTo(-s * 0.12, -s * 0.78, 0, -s * 0.45, 0, -s * 0.35);
      ctx.bezierCurveTo(0, -s * 0.45, s * 0.12, -s * 0.78, s * 0.42, -s * 0.78);
      ctx.bezierCurveTo(s * 1.05, -s * 0.75, s * 1.1, s * 0.1, 0, s * 0.72);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'sakura': {
      ctx.globalAlpha = 0.92;
      const s = r * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.quadraticCurveTo(-s * 0.95, s * 0.15, -s * 0.58, -s * 0.78);
      ctx.lineTo(-s * 0.14, -s * 0.48);
      ctx.lineTo(0, -s * 0.76);
      ctx.lineTo(s * 0.14, -s * 0.48);
      ctx.lineTo(s * 0.58, -s * 0.78);
      ctx.quadraticCurveTo(s * 0.95, s * 0.15, 0, s * 0.85);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crystal': {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, -r * 1.15);
      ctx.lineTo(r * 0.78, -r * 0.42);
      ctx.lineTo(r * 0.52, r * 0.88);
      ctx.lineTo(-r * 0.42, r * 1.08);
      ctx.lineTo(-r * 0.86, r * 0.08);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/**
 * Smoothly inpaints background pixels strictly hidden behind foreground silhouettes
 * (fgAlpha > 32) so 3D parallax tilting reveals continuous sky/scenery without
 * double-ghost outlines, while leaving 100% of visible background pixels untouched.
 */
function inpaintBehindForeground(
  bgCtx: CanvasRenderingContext2D,
  fgCanvas: HTMLCanvasElement,
  w: number,
  h: number
) {
  const bgImgData = bgCtx.getImageData(0, 0, w, h);
  const bg = bgImgData.data;
  const fg = fgCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const total = w * h;

  const isHole = new Uint8Array(total);
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    if (bg[i + 3] > 20 && fg[i + 3] > 32) {
      isHole[p] = 1;
    }
  }

  const leftNearest = new Int32Array(w);
  const rightNearest = new Int32Array(w);

  // Horizontal scanline linear interpolation between nearest visible background pixels
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let lastValid = -1;
    for (let x = 0; x < w; x++) {
      const p = row + x;
      if (!isHole[p] && bg[p * 4 + 3] > 180) {
        lastValid = x;
      }
      leftNearest[x] = lastValid;
    }

    lastValid = -1;
    for (let x = w - 1; x >= 0; x--) {
      const p = row + x;
      if (!isHole[p] && bg[p * 4 + 3] > 180) {
        lastValid = x;
      }
      rightNearest[x] = lastValid;
    }

    for (let x = 0; x < w; x++) {
      const p = row + x;
      if (!isHole[p]) continue;
      const lx = leftNearest[x];
      const rx = rightNearest[x];
      const pi = p * 4;

      if (lx >= 0 && rx >= 0 && rx > lx) {
        const t = (x - lx) / (rx - lx);
        const li = (row + lx) * 4;
        const ri = (row + rx) * 4;
        bg[pi] = Math.round(bg[li] * (1 - t) + bg[ri] * t);
        bg[pi + 1] = Math.round(bg[li + 1] * (1 - t) + bg[ri + 1] * t);
        bg[pi + 2] = Math.round(bg[li + 2] * (1 - t) + bg[ri + 2] * t);
      } else if (lx >= 0) {
        const li = (row + lx) * 4;
        bg[pi] = bg[li];
        bg[pi + 1] = bg[li + 1];
        bg[pi + 2] = bg[li + 2];
      } else if (rx >= 0) {
        const ri = (row + rx) * 4;
        bg[pi] = bg[ri];
        bg[pi + 1] = bg[ri + 1];
        bg[pi + 2] = bg[ri + 2];
      } else if (y > 0) {
        const ui = ((y - 1) * w + x) * 4;
        if (bg[ui + 3] > 180) {
          bg[pi] = bg[ui];
          bg[pi + 1] = bg[ui + 1];
          bg[pi + 2] = bg[ui + 2];
        }
      }
    }
  }

  // Two gentle vertical/horizontal smoothing passes strictly inside masked holes
  const temp = new Uint8ClampedArray(bg);
  for (let pass = 0; pass < 2; pass++) {
    const src = pass === 0 ? bg : temp;
    const dst = pass === 0 ? temp : bg;
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const p = row + x;
        if (!isHole[p]) continue;
        const pi = p * 4;
        const n1 = (p - 1) * 4;
        const n2 = (p + 1) * 4;
        const n3 = (p - w) * 4;
        const n4 = (p + w) * 4;
        dst[pi] = (src[pi] + src[n1] + src[n2] + src[n3] + src[n4]) / 5;
        dst[pi + 1] = (src[pi + 1] + src[n1 + 1] + src[n2 + 1] + src[n3 + 1] + src[n4 + 1]) / 5;
        dst[pi + 2] = (src[pi + 2] + src[n1 + 2] + src[n2 + 2] + src[n3 + 2] + src[n4 + 2]) / 5;
      }
    }
  }

  bgCtx.putImageData(bgImgData, 0, 0);
}

/**
 * 6. Quicksand Acrylic Block (流麻亚克力) - 540x780
 * Splits uploaded illustration into:
 * - Backplate (quicksandBgDataUrl): original photo scenery with foreground inpainted (or pastel gradient), clipped to rounded corners
 * - Foreground (quicksandFgDataUrl): isolated characters & foreground props aligned 1:1 with background
 * - Composite thumbnail (dataUrl): preview showing rich layered sand between background & foreground
 */
function synthesizeQuicksand(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions,
  backgroundImg?: HTMLImageElement | null
): SynthesizedGoodsResult {
  const W = 540;
  const H = 780;
  const pad = 12;
  const frameW = W - pad * 2;
  const frameH = H - pad * 2;
  const cornerR = 38;
  const preset = QUICKSAND_PRESETS[options.quicksandPreset];
  const recipes = resolveQuicksandRecipes(options);

  const usePhotoBg = Boolean(
    options.quicksandUsePhotoBg !== false && backgroundImg && options.hasTransparency
  );

  // 1) Foreground character & foreground props layer
  const [fgCanvas, fgCtx] = createCanvas(W, H);
  fgCtx.save();
  fgCtx.beginPath();
  fgCtx.roundRect(pad, pad, frameW, frameH, cornerR);
  fgCtx.clip();
  if (usePhotoBg) {
    // 1:1 pixel-exact registration with original background photo
    drawCroppedImage(fgCtx, img, pad, pad, frameW, frameH, options, 'cover');
  } else if (options.hasTransparency) {
    drawCroppedImage(
      fgCtx,
      img,
      pad + 14,
      pad + 18,
      frameW - 28,
      frameH - 36,
      options,
      'contain'
    );
  } else {
    drawCroppedImage(fgCtx, img, pad, pad, frameW, frameH, options, 'cover');
  }
  fgCtx.restore();

  // 2) Backplate layer clipped to exact rounded corners (zero square rectangle corners!)
  const [bgCanvas, bgCtx] = createCanvas(W, H);
  bgCtx.save();
  bgCtx.beginPath();
  bgCtx.roundRect(pad, pad, frameW, frameH, cornerR);
  bgCtx.clip();

  if (usePhotoBg && backgroundImg) {
    drawCroppedImage(bgCtx, backgroundImg, pad, pad, frameW, frameH, options, 'cover');
    bgCtx.restore();
    inpaintBehindForeground(bgCtx, fgCanvas, W, H);
  } else {
    const primaryCol = recipes[0]?.color ?? preset.swatch;
    const secondaryCol = recipes[recipes.length - 1]?.color ?? primaryCol;
    const grad = bgCtx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, mixHexWithWhite(primaryCol, 0.72));
    grad.addColorStop(1, mixHexWithWhite(secondaryCol, 0.38));
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, W, H);

    for (let i = 0; i < 14; i++) {
      const bx = (i * 157 + 60) % W;
      const by = (i * 211 + 80) % H;
      const br = 35 + (i % 4) * 24;
      const rg = bgCtx.createRadialGradient(bx, by, 4, bx, by, br);
      rg.addColorStop(0, 'rgba(255,255,255,0.34)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      bgCtx.fillStyle = rg;
      bgCtx.fillRect(0, 0, W, H);
    }
    bgCtx.restore();
  }

  // 3) Composite thumbnail preview for GoodsBox & 2D preview stage
  const [canvas, ctx] = createCanvas(W, H);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, frameW, frameH, cornerR);
  ctx.clip();

  ctx.drawImage(bgCanvas, 0, 0);

  // Settled glittering sandbank partitioned strictly per independent SandLayer recipe
  const totalPreview = 620;
  const weights = recipes.map(
    (layer) =>
      SAND_DENSITY_WEIGHT[layer.density] / Math.pow(Math.max(0.55, layer.size), 0.3)
  );
  const weightSum = weights.reduce((acc, w) => acc + w, 0) || 1;
  const rawCounts = weights.map((w) =>
    Math.max(48, Math.round((w / weightSum) * totalPreview))
  );
  // Sort finest-first so fine powder settles as dense base and large sequins sparkle on top
  const sortedLayers = recipes
    .map((layer, idx) => ({ layer, count: rawCounts[idx], idx }))
    .sort((a, b) => a.layer.size - b.layer.size);

  let particleSeed = 0;
  for (const { layer, count, idx } of sortedLayers) {
    for (let k = 0; k < count; k++) {
      const s = particleSeed++;
      const sx = pad + 12 + ((s * 197 + (k % 11) * 29 + idx * 53) % (frameW - 24));
      const sy = H - pad - 10 - Math.pow(((k + idx * 5) % 23) / 23, 1.85) * 185;
      const baseR = layer.shape === 'sand' ? 4.3 : 6.0 + (k % 3) * 1.25;
      const r = baseR * layer.size;
      const rot = ((s * 47) % 360) * (Math.PI / 180);
      drawQuicksandParticle2D(ctx, sx, sy, r, layer.shape, layer.color, rot);
    }
  }

  ctx.drawImage(fgCanvas, 0, 0);

  // Diagonal crystal acrylic sheen
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.04)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Ultra-slim crisp clear acrylic crystal rim
  ctx.strokeStyle = 'rgba(235, 248, 255, 0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(pad + 3, pad + 3, frameW - 6, frameH - 6, cornerR - 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(pad + 1, pad + 1, frameW - 2, frameH - 2, cornerR);
  ctx.stroke();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: W,
    height: H,
    quicksandBgDataUrl: bgCanvas.toDataURL('image/png'),
    quicksandFgDataUrl: fgCanvas.toDataURL('image/png'),
  };
}

/**
 * 7. Paper / Card Goods (纸片类谷子: 小卡 / 透卡 / 镭射卡 / 闪光卡)
 */
function synthesizeCard(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const isSquare = options.cardAspect === '1:1';
  const W = isSquare ? 680 : 550;
  const H = isSquare ? 680 : 850;
  const [canvas, ctx] = createCanvas(W, H);
  const cornerR = 30;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, cornerR);
  ctx.clip();

  if (options.cardSubType === 'clearcard') {
    // Translucent PVC clear card base
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(226, 244, 255, 0.14)';
    ctx.fillRect(0, 0, W, H);

    // Draw foreground image cleanly without any luminance-based alpha hacks
    // so white outfits, silver hair, and highlights stay 100% opaque.
    drawCroppedImage(
      ctx,
      img,
      0,
      0,
      W,
      H,
      options,
      options.hasTransparency ? 'contain' : 'cover'
    );

    // Clear PVC overlay template
    if (options.clearCardTemplate === 'camera') {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 6;
      const m = 42;
      const bLen = 46;
      // 4 viewfinder corner brackets
      ctx.beginPath();
      ctx.moveTo(m, m + bLen); ctx.lineTo(m, m); ctx.lineTo(m + bLen, m);
      ctx.moveTo(W - m - bLen, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + bLen);
      ctx.moveTo(m, H - m - bLen); ctx.lineTo(m, H - m); ctx.lineTo(m + bLen, H - m);
      ctx.moveTo(W - m - bLen, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - bLen);
      ctx.stroke();

      ctx.fillStyle = '#FF6B8B';
      ctx.beginPath();
      ctx.arc(m + 22, m + 36, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('REC', m + 42, m + 44);
      ctx.font = 'bold 20px monospace';
      ctx.fillText('ISO 400 · 1/250s', m + 16, H - m - 22);
    } else if (options.clearCardTemplate === 'music') {
      const barY = H - 150;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(36, barY, W - 72, 114, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Progress bar & play triangle
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(64, barY + 34, W - 128, 6);
      ctx.beginPath();
      ctx.arc(64 + (W - 128) * 0.42, barY + 37, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W / 2 - 14, barY + 56);
      ctx.lineTo(W / 2 + 20, barY + 75);
      ctx.lineTo(W / 2 - 14, barY + 94);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(4, 4, W - 8, H - 8, cornerR - 2);
    ctx.stroke();
  } else if (options.cardSubType === 'photocard' && options.polaroidFrame) {
    // Polaroid Photocard with crisp white border & custom bottom handwritten caption
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, W, H);
    const padX = 38;
    const padTop = 38;
    const padBottom = 148;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, padTop, W - padX * 2, H - padTop - padBottom, 14);
    ctx.clip();
    drawCroppedImage(ctx, img, padX, padTop, W - padX * 2, H - padTop - padBottom, options, 'cover');
    ctx.restore();

    ctx.fillStyle = '#5B4C62';
    ctx.font = 'italic 600 32px "Segoe Script", "Comic Sans MS", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      options.polaroidCaption.trim() || 'My Oshi ♥',
      W / 2,
      H - 64
    );
  } else {
    // Full-bleed Photocard / Holo Card / Foil Flash Card
    ctx.fillStyle = '#FFFDFB';
    ctx.fillRect(0, 0, W, H);
    drawCroppedImage(ctx, img, 0, 0, W, H, options, 'cover');

    if (options.cardSubType === 'holocard') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const holo = ctx.createLinearGradient(0, 0, W, H);
      holo.addColorStop(0, 'rgba(255, 130, 195, 0.25)');
      holo.addColorStop(0.33, 'rgba(255, 224, 130, 0.2)');
      holo.addColorStop(0.66, 'rgba(130, 240, 230, 0.24)');
      holo.addColorStop(1, 'rgba(155, 175, 255, 0.26)');
      ctx.fillStyle = holo;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } else if (options.cardSubType === 'foilcard') {
      const foilCol = options.foilTint === 'silver' ? '#E4ECF7' : '#F6D37A';
      const foilDark = options.foilTint === 'silver' ? '#9AA8BD' : '#C6973D';
      const frameGrad = ctx.createLinearGradient(0, 0, W, H);
      frameGrad.addColorStop(0, foilCol);
      frameGrad.addColorStop(0.5, '#FFFFFF');
      frameGrad.addColorStop(1, foilDark);

      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(22, 22, W - 44, H - 44, cornerR - 8);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(36, 36, W - 72, H - 72, cornerR - 12);
      ctx.stroke();

      for (let i = 0; i < 42; i++) {
        const sx = 45 + ((i * 173) % (W - 90));
        const sy = 45 + ((i * 257) % (H - 90));
        drawSparkle(ctx, sx, sy, 7 + (i % 5), foilCol, 0.85);
      }
    }

    if (options.cardPaperFinish === 'glossy' || options.cardSubType !== 'photocard') {
      const gloss = ctx.createLinearGradient(0, 0, W, H);
      gloss.addColorStop(0, 'rgba(255,255,255,0.2)');
      gloss.addColorStop(0.4, 'rgba(255,255,255,0.02)');
      gloss.addColorStop(0.5, 'rgba(255,255,255,0.18)');
      gloss.addColorStop(0.6, 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, W, H);
    }
  }

  ctx.restore();
  return { dataUrl: canvas.toDataURL('image/png'), width: W, height: H };
}

/**
 * 8. 3D Collectible PVC Figure (3D 手办模型预览 + 人物抠图提取) - 560x740
 */
function synthesizeFigure(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions
): SynthesizedGoodsResult {
  const W = 560;
  const H = 740;

  const isGlb = options.figureSourceMode === 'glb-3d';

  // 1) Isolated clean character cutout with pan/zoom for 2D extruded sculpt (not needed in GLB mode)
  let cutoutCanvas: HTMLCanvasElement | null = null;
  if (!isGlb) {
    const [cc, cCtx] = createCanvas(512, 640);
    cutoutCanvas = cc;
    drawCroppedImage(
      cCtx,
      img,
      18,
      18,
      476,
      604,
      options,
      options.hasTransparency ? 'contain' : 'cover'
    );
  }

  // 2) Rich studio 2D preview showing sculpted silhouette, base, nameplate & dustbox/windowbox
  const [canvas, ctx] = createCanvas(W, H);
  const packaging = options.figurePackaging;
  const baseColor = options.figureBaseColor || '#282B3A';

  if (packaging === 'windowbox') {
    const bx = 54;
    const by = 40;
    const bw = W - 108;
    const bh = H - 70;
    const bg = ctx.createLinearGradient(0, by, 0, by + bh);
    bg.addColorStop(0, '#FFF5FA');
    bg.addColorStop(0.55, '#EFE7FF');
    bg.addColorStop(1, mixHexWithWhite(baseColor, 0.35));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.fill();
  }

  // Base preview at bottom
  const baseCx = W / 2;
  const baseCy = H - 108;
  const baseRx = 148;
  const baseRy = 38;

  ctx.save();
  ctx.fillStyle = 'rgba(35, 24, 48, 0.25)';
  ctx.filter = 'blur(10px)';
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy + 26, baseRx + 14, baseRy + 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (options.figureBaseStyle === 'magic-circle' && options.figureMagicGlow) {
    const mg = ctx.createRadialGradient(baseCx, baseCy, 8, baseCx, baseCy, baseRx + 28);
    mg.addColorStop(0, baseColor);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(baseCx, baseCy, baseRx + 26, baseRy + 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle =
    options.figureBaseStyle === 'terrain-grass'
      ? '#6FA663'
      : options.figureBaseStyle === 'magic-circle'
        ? '#1D1A2B'
        : baseColor;
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy + 14, baseRx, baseRy, 0, 0, Math.PI);
  ctx.lineTo(baseCx - baseRx, baseCy);
  ctx.ellipse(baseCx, baseCy, baseRx, baseRy, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle =
    options.figureBaseStyle === 'terrain-grass'
      ? '#88BF74'
      : options.figureBaseStyle === 'acrylic-star'
        ? 'rgba(225, 245, 255, 0.85)'
        : mixHexWithWhite(baseColor, 0.22);
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy, baseRx, baseRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle =
    options.figureBaseStyle === 'magic-circle' ? '#FFFFFF' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Character body (or 3D GLB wireframe crystal badge) standing on base
  if (isGlb) {
    ctx.save();
    const cx = W / 2;
    const cy = H * 0.42;
    const g = ctx.createLinearGradient(cx - 95, cy - 130, cx + 95, cy + 120);
    g.addColorStop(0, '#FFE4F1');
    g.addColorStop(0.5, '#D8E8FF');
    g.addColorStop(1, '#E7D8FF');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#9D7CEB';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 140);
    ctx.lineTo(cx + 108, cy - 46);
    ctx.lineTo(cx + 76, cy + 116);
    ctx.lineTo(cx - 76, cy + 116);
    ctx.lineTo(cx - 108, cy - 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#533B82';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GLB · 3D', cx, cy - 16);

    ctx.fillStyle = '#6A5B8E';
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.fillText(
      (options.figureGlbName || '请上传 .glb / .gltf 模型').slice(0, 22),
      cx,
      cy + 34
    );
    ctx.restore();
  } else if (cutoutCanvas) {
    ctx.save();
    ctx.shadowColor = 'rgba(30, 20, 44, 0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(cutoutCanvas, 74, 72, W - 148, H - 180);
    ctx.restore();
  }

  // Engraved metallic nameplate
  const npW = 148;
  const npH = 30;
  const npGrad = ctx.createLinearGradient(baseCx - npW / 2, baseCy + 8, baseCx + npW / 2, baseCy + 38);
  npGrad.addColorStop(0, '#F6EAC8');
  npGrad.addColorStop(1, '#C5A462');
  ctx.fillStyle = npGrad;
  ctx.beginPath();
  ctx.roundRect(baseCx - npW / 2, baseCy + 12, npW, npH, 6);
  ctx.fill();
  ctx.strokeStyle = '#5B4520';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2B2010';
  ctx.font = 'bold 14px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((options.figureNameplate.trim() || '1/7 FIGURE').slice(0, 14), baseCx, baseCy + 27);

  if (packaging === 'dustbox') {
    // Frameless acrylic display box matching desk display case (Image 3)
    ctx.fillStyle = 'rgba(235, 247, 255, 0.14)';
    ctx.fillRect(60, 48, W - 120, H - 96);

    // Frosted translucent acrylic top lid bar
    ctx.fillStyle = 'rgba(234, 247, 255, 0.42)';
    ctx.fillRect(60, 48, W - 120, 12);

    // Clean off-white bottom base bar
    ctx.fillStyle = '#F7F5F0';
    ctx.fillRect(60, H - 62, W - 120, 14);

    ctx.strokeStyle = 'rgba(215, 242, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 48, W - 120, H - 96);
  } else if (packaging === 'windowbox') {
    const bx = 54;
    const by = 40;
    const bw = W - 108;
    const bh = H - 70;
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.stroke();

    // Bottom printed collector banner
    ctx.fillStyle = '#FFFDFB';
    ctx.fillRect(bx + 6, by + bh - 84, bw - 12, 78);
    ctx.fillStyle = '#FF7DA8';
    ctx.beginPath();
    ctx.roundRect(bx + 22, by + bh - 68, 86, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('1/7 SCALE', bx + 65, by + bh - 55);

    ctx.fillStyle = '#2B2235';
    ctx.font = 'bold 18px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      (options.figureNameplate.trim() || 'COLLECTOR EDITION').slice(0, 14),
      bx + 120,
      by + bh - 54
    );
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: W,
    height: H,
    figureCutoutDataUrl: cutoutCanvas ? cutoutCanvas.toDataURL('image/png') : undefined,
  };
}

export async function synthesizeGoods(
  img: HTMLImageElement,
  options: GoodsSynthesisOptions,
  backgroundImg?: HTMLImageElement | null
): Promise<SynthesizedGoodsResult> {
  switch (options.type) {
    case 'badge':
      return synthesizeBadge(img, options);
    case 'stand':
      return synthesizeStand(img, options);
    case 'poster':
      return synthesizePoster(img, options);
    case 'keychain':
      return synthesizeKeychain(img, options);
    case 'cushion':
      return synthesizeCushion(img, options);
    case 'quicksand':
      return synthesizeQuicksand(img, options, backgroundImg);
    case 'card':
      return synthesizeCard(img, options);
    case 'figure':
      return synthesizeFigure(img, options);
  }
}
