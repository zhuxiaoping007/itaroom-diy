import { ANIME_ART } from './animeAssets';

export interface MonitorWallpaperPreset {
  id: string;
  name: string;
  dataUrl: string;
}

export interface SampleWorkshopArt {
  id: string;
  name: string;
  hint: string;
  dataUrl: string;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  color = '#FFD6E8'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.6, size * 0.85, size * 0.7, 0, size);
  ctx.bezierCurveTo(-size * 0.85, size * 0.7, -size * 0.9, -size * 0.6, 0, -size);
  ctx.fill();
  ctx.restore();
}

function buildSakuraSkyWallpaper(): string {
  const [c, ctx] = createCanvas(960, 540);
  const sky = ctx.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#A6D8FF');
  sky.addColorStop(0.55, '#FFD9EA');
  sky.addColorStop(1, '#FFF3D9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 540);

  // Dreamy fluffy clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const clouds = [
    [160, 360, 120],
    [260, 340, 140],
    [390, 365, 110],
    [660, 290, 110],
    [770, 275, 130],
    [880, 310, 100],
  ];
  for (const [x, y, r] of clouds) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft pastel hills
  ctx.fillStyle = 'rgba(244, 182, 214, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.quadraticCurveTo(280, 410, 560, 470);
  ctx.quadraticCurveTo(790, 520, 960, 420);
  ctx.lineTo(960, 540);
  ctx.closePath();
  ctx.fill();

  // Floating sakura petals
  const petals = [
    [120, 110, 12, 0.4],
    [240, 180, 9, -0.3],
    [350, 85, 11, 0.9],
    [520, 150, 14, 0.2],
    [640, 110, 10, -0.8],
    [820, 175, 13, 0.6],
    [450, 260, 9, 1.1],
    [710, 210, 8, -0.4],
  ];
  for (const [x, y, s, r] of petals) {
    drawSakuraPetal(ctx, x, y, s, r, 'rgba(255, 224, 238, 0.92)');
  }

  // Sparkling stars
  drawFourPointStar(ctx, 180, 95, 14, '#FFFFFF', 0.9);
  drawFourPointStar(ctx, 590, 75, 16, '#FFFFFF', 0.85);
  drawFourPointStar(ctx, 790, 115, 11, '#FFF8D6', 0.9);

  // Cute anime desktop clock widget look
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.roundRect(350, 185, 260, 96, 24);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('15:20', 480, 240);
  ctx.font = '600 16px sans-serif';
  ctx.fillText('Cherry Blossom Day', 480, 265);

  return c.toDataURL('image/png');
}

function buildNightGalaxyWallpaper(): string {
  const [c, ctx] = createCanvas(960, 540);
  const bg = ctx.createLinearGradient(0, 0, 960, 540);
  bg.addColorStop(0, '#1B1942');
  bg.addColorStop(0.5, '#32296B');
  bg.addColorStop(1, '#5D3C89');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Nebula glow
  const glow = ctx.createRadialGradient(640, 220, 20, 640, 220, 320);
  glow.addColorStop(0, 'rgba(255, 146, 208, 0.42)');
  glow.addColorStop(0.5, 'rgba(130, 168, 255, 0.25)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 960, 540);

  // Crescent Moon
  ctx.save();
  ctx.fillStyle = '#FFF5C4';
  ctx.beginPath();
  ctx.arc(230, 175, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(255, 160, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stars
  const stars = [
    [110, 90, 10],
    [360, 120, 16],
    [480, 80, 9],
    [590, 165, 18],
    [740, 95, 12],
    [850, 160, 14],
    [175, 340, 11],
    [705, 330, 15],
  ];
  for (const [x, y, s] of stars) {
    drawFourPointStar(ctx, x, y, s, '#FFF9DB', 0.92);
  }
  for (let i = 0; i < 45; i++) {
    const sx = (i * 197 + 43) % 940;
    const sy = (i * 131 + 29) % 440;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // City silhouette
  ctx.fillStyle = '#151233';
  const buildings = [
    [0, 420, 90, 120],
    [85, 390, 80, 150],
    [160, 435, 100, 105],
    [255, 370, 90, 170],
    [340, 415, 120, 125],
    [455, 395, 85, 145],
    [535, 430, 110, 110],
    [640, 380, 95, 160],
    [730, 410, 110, 130],
    [835, 385, 125, 155],
  ];
  for (const [x, y, w, h] of buildings) {
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#FFE49E';
    for (let wy = y + 18; wy < 510; wy += 24) {
      for (let wx = x + 14; wx < x + w - 16; wx += 22) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 9, 11);
        }
      }
    }
    ctx.fillStyle = '#151233';
  }

  return c.toDataURL('image/png');
}

function buildPastelCatWallpaper(): string {
  const [c, ctx] = createCanvas(960, 540);
  const bg = ctx.createLinearGradient(0, 0, 960, 540);
  bg.addColorStop(0, '#FFE4F0');
  bg.addColorStop(1, '#E6DEFF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Polka dots
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  for (let y = 40; y < 540; y += 72) {
    for (let x = 40; x < 960; x += 72) {
      ctx.beginPath();
      ctx.arc(x + ((y / 72) % 2) * 36, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute round kawaii cat face in center
  ctx.save();
  ctx.translate(480, 275);
  // Ears
  ctx.fillStyle = '#FFFDFB';
  ctx.strokeStyle = '#6E5372';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-105, -40);
  ctx.lineTo(-125, -140);
  ctx.lineTo(-35, -95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(105, -40);
  ctx.lineTo(125, -140);
  ctx.lineTo(35, -95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner ears
  ctx.fillStyle = '#FFAEC9';
  ctx.beginPath();
  ctx.moveTo(-95, -55);
  ctx.lineTo(-108, -116);
  ctx.lineTo(-52, -88);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(95, -55);
  ctx.lineTo(108, -116);
  ctx.lineTo(52, -88);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#FFFDFB';
  ctx.beginPath();
  ctx.ellipse(0, 0, 130, 108, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#523C59';
  ctx.beginPath();
  ctx.arc(-48, -6, 13, 0, Math.PI * 2);
  ctx.arc(48, -6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-52, -10, 4.5, 0, Math.PI * 2);
  ctx.arc(44, -10, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Blush
  ctx.fillStyle = 'rgba(255, 133, 174, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-74, 18, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(74, 18, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth ":3"
  ctx.strokeStyle = '#6E5372';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-10, 16, 10, 0, Math.PI);
  ctx.arc(10, 16, 10, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  drawFourPointStar(ctx, 210, 140, 18, '#FFFFFF', 0.9);
  drawFourPointStar(ctx, 760, 155, 20, '#FFFFFF', 0.9);
  drawFourPointStar(ctx, 720, 390, 14, '#FFF8D6', 0.9);

  return c.toDataURL('image/png');
}

function buildMintCloudWallpaper(): string {
  const [c, ctx] = createCanvas(960, 540);
  const bg = ctx.createLinearGradient(0, 0, 0, 540);
  bg.addColorStop(0, '#B9F3E4');
  bg.addColorStop(0.55, '#DDF6FF');
  bg.addColorStop(1, '#FFF6E8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Rainbow arc
  const colors = ['#FF9BBF', '#FFD29B', '#FFF09B', '#A8F0C6', '#A7D8FF'];
  colors.forEach((col, idx) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 14;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(480, 440, 290 - idx * 14, Math.PI, 0);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#FFFFFF';
  for (const [cx, cy, r] of [
    [220, 420, 75],
    [300, 395, 85],
    [390, 420, 70],
    [580, 415, 75],
    [665, 390, 90],
    [755, 420, 72],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFourPointStar(ctx, 480, 110, 22, '#FFFFFF', 0.95);
  return c.toDataURL('image/png');
}

/**
 * Sample 1: Transparent-background cute chibi star-cat mascot (for testing transparent PNG acrylic stands & keychains)
 */
function buildTransparentMascotSample(): string {
  const [c, ctx] = createCanvas(640, 760);
  ctx.clearRect(0, 0, 640, 760);

  const cx = 320;
  // Drop cape / ribbon shadow base inside drawing
  ctx.save();
  ctx.translate(cx, 0);

  // Pastel fluffy tail
  ctx.fillStyle = '#FFE4F1';
  ctx.strokeStyle = '#5E4466';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(85, 550);
  ctx.bezierCurveTo(215, 535, 225, 410, 155, 410);
  ctx.bezierCurveTo(120, 410, 120, 490, 80, 515);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chibi body dress (strawberry-milk maid/idol outfit)
  const dressGrad = ctx.createLinearGradient(0, 380, 0, 650);
  dressGrad.addColorStop(0, '#FF9EC2');
  dressGrad.addColorStop(1, '#FF6FA5');
  ctx.fillStyle = dressGrad;
  ctx.beginPath();
  ctx.moveTo(-75, 405);
  ctx.quadraticCurveTo(-135, 595, -110, 635);
  ctx.quadraticCurveTo(0, 665, 110, 635);
  ctx.quadraticCurveTo(135, 595, 75, 405);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White lace apron
  ctx.fillStyle = '#FFFDFB';
  ctx.beginPath();
  ctx.moveTo(-48, 415);
  ctx.quadraticCurveTo(-78, 560, -64, 620);
  ctx.quadraticCurveTo(0, 642, 64, 620);
  ctx.quadraticCurveTo(78, 560, 48, 415);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute boots
  ctx.fillStyle = '#6A4C72';
  ctx.beginPath();
  ctx.roundRect(-68, 622, 48, 56, 20);
  ctx.roundRect(20, 622, 48, 56, 20);
  ctx.fill();
  ctx.stroke();

  // Arms holding glowing star wand
  ctx.fillStyle = '#FFEFE8';
  ctx.beginPath();
  ctx.ellipse(-95, 455, 24, 46, 0.45, 0, Math.PI * 2);
  ctx.ellipse(95, 455, 24, 46, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Star wand
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(105, 465);
  ctx.lineTo(155, 325);
  ctx.stroke();
  drawFourPointStar(ctx, 160, 310, 36, '#FFE57F', 1);

  // Chest bow
  ctx.fillStyle = '#FFD1E3';
  ctx.strokeStyle = '#5E4466';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 415);
  ctx.lineTo(-42, 392);
  ctx.lineTo(-34, 438);
  ctx.closePath();
  ctx.moveTo(0, 415);
  ctx.lineTo(42, 392);
  ctx.lineTo(34, 438);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 415, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pastel lavender hair back
  ctx.fillStyle = '#C9B6FF';
  ctx.strokeStyle = '#5E4466';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(-118, 285, 46, 95, 0.25, 0, Math.PI * 2);
  ctx.ellipse(118, 285, 46, 95, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cat ears headband
  ctx.fillStyle = '#FFFDFB';
  ctx.beginPath();
  ctx.moveTo(-98, 160);
  ctx.lineTo(-125, 72);
  ctx.lineTo(-36, 122);
  ctx.closePath();
  ctx.moveTo(98, 160);
  ctx.lineTo(125, 72);
  ctx.lineTo(36, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF9EC2';
  ctx.beginPath();
  ctx.moveTo(-90, 148);
  ctx.lineTo(-108, 92);
  ctx.lineTo(-50, 126);
  ctx.closePath();
  ctx.moveTo(90, 148);
  ctx.lineTo(108, 92);
  ctx.lineTo(50, 126);
  ctx.closePath();
  ctx.fill();

  // Face
  ctx.fillStyle = '#FFF1EA';
  ctx.beginPath();
  ctx.ellipse(0, 260, 122, 112, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair bangs
  ctx.fillStyle = '#D5C6FF';
  ctx.beginPath();
  ctx.moveTo(-122, 240);
  ctx.quadraticCurveTo(-125, 130, 0, 130);
  ctx.quadraticCurveTo(125, 130, 122, 240);
  ctx.quadraticCurveTo(78, 195, 45, 232);
  ctx.quadraticCurveTo(12, 190, 0, 235);
  ctx.quadraticCurveTo(-18, 190, -52, 232);
  ctx.quadraticCurveTo(-88, 195, -122, 240);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big anime eyes
  for (const dir of [-1, 1]) {
    const ex = dir * 48;
    const ey = 266;
    const eyeGrad = ctx.createLinearGradient(0, ey - 24, 0, ey + 24);
    eyeGrad.addColorStop(0, '#5A3A7E');
    eyeGrad.addColorStop(1, '#FF80B5');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 22, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 7, ey - 10, 8, 0, Math.PI * 2);
    ctx.arc(ex + 7, ey + 9, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blush & cat mouth
  ctx.fillStyle = 'rgba(255, 133, 174, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-74, 294, 20, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(74, 294, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6E4C6E';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-9, 300, 9, 0, Math.PI);
  ctx.arc(9, 300, 9, 0, Math.PI);
  ctx.stroke();

  // Floating sparkles around character
  drawFourPointStar(ctx, -165, 225, 22, '#FFD86F', 1);
  drawFourPointStar(ctx, 175, 190, 18, '#FF9EC2', 1);
  drawFourPointStar(ctx, -155, 515, 16, '#A9E4FF', 1);

  ctx.restore();
  return c.toDataURL('image/png');
}

/**
 * Sample 2: Dreamy anime sakura poster illustration
 */
function buildSakuraPosterSample(): string {
  const [c, ctx] = createCanvas(640, 900);
  const bg = ctx.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, '#7FB7FF');
  bg.addColorStop(0.45, '#FFB8D9');
  bg.addColorStop(0.82, '#FFE4BA');
  bg.addColorStop(1, '#FFF8E8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 900);

  // Sun disc
  const sunGlow = ctx.createRadialGradient(320, 480, 20, 320, 480, 220);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sunGlow.addColorStop(0.5, 'rgba(255, 212, 168, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 212, 168, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 220, 640, 500);

  // Distant mountain silhouette
  ctx.fillStyle = 'rgba(134, 128, 194, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 740);
  ctx.lineTo(180, 610);
  ctx.lineTo(350, 685);
  ctx.lineTo(520, 585);
  ctx.lineTo(640, 660);
  ctx.lineTo(640, 900);
  ctx.lineTo(0, 900);
  ctx.closePath();
  ctx.fill();

  // Torii / rooftop silhouette at bottom
  ctx.fillStyle = '#4B385C';
  ctx.fillRect(0, 760, 640, 140);
  ctx.fillRect(190, 645, 24, 120);
  ctx.fillRect(426, 645, 24, 120);
  ctx.fillRect(145, 628, 350, 22);
  ctx.fillRect(170, 668, 300, 14);

  // Sakura tree branch & blossoms
  ctx.strokeStyle = '#533B59';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 250);
  ctx.quadraticCurveTo(180, 220, 340, 140);
  ctx.stroke();

  const blossoms = [
    [60, 185, 58],
    [130, 145, 65],
    [215, 165, 55],
    [290, 125, 62],
    [365, 145, 45],
    [85, 250, 48],
    [195, 225, 44],
  ];
  for (const [bx, by, br] of blossoms) {
    ctx.fillStyle = 'rgba(255, 198, 224, 0.9)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 232, 244, 0.75)';
    ctx.beginPath();
    ctx.arc(bx - 10, by - 10, br * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 24; i++) {
    drawSakuraPetal(
      ctx,
      (i * 157 + 60) % 600,
      (i * 97 + 120) % 680,
      8 + (i % 6),
      i * 0.7,
      'rgba(255, 235, 245, 0.9)'
    );
  }

  drawFourPointStar(ctx, 490, 190, 22, '#FFFFFF', 0.92);
  drawFourPointStar(ctx, 540, 270, 14, '#FFF8D6', 0.9);
  return c.toDataURL('image/png');
}

/**
 * Sample 3: Heart & Star Ribbon Emblem (ideal for badges & cushions)
 */
function buildRibbonEmblemSample(): string {
  const [c, ctx] = createCanvas(640, 640);
  const bg = ctx.createRadialGradient(320, 300, 40, 320, 320, 360);
  bg.addColorStop(0, '#FFF5FB');
  bg.addColorStop(0.6, '#FFD7EB');
  bg.addColorStop(1, '#CDBEFF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 640);

  // Radial stripes
  ctx.save();
  ctx.translate(320, 320);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, -340);
    ctx.lineTo(26, -340);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Center heart jewel
  ctx.save();
  ctx.translate(320, 330);
  const heartGrad = ctx.createLinearGradient(0, -120, 0, 130);
  heartGrad.addColorStop(0, '#FF94C2');
  heartGrad.addColorStop(1, '#EC4899');
  ctx.fillStyle = heartGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.bezierCurveTo(-155, 25, -170, -110, -70, -115);
  ctx.bezierCurveTo(-20, -118, 0, -75, 0, -55);
  ctx.bezierCurveTo(0, -75, 20, -118, 70, -115);
  ctx.bezierCurveTo(170, -110, 155, 25, 0, 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gloss inside heart
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-54, -55, 28, 16, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Gold crown above heart
  ctx.fillStyle = '#FFE07D';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-62, -135);
  ctx.lineTo(-76, -195);
  ctx.lineTo(-26, -162);
  ctx.lineTo(0, -212);
  ctx.lineTo(26, -162);
  ctx.lineTo(76, -195);
  ctx.lineTo(62, -135);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawFourPointStar(ctx, 130, 150, 26, '#FFFFFF', 0.95);
  drawFourPointStar(ctx, 515, 165, 22, '#FFF9D2', 0.95);
  drawFourPointStar(ctx, 145, 495, 20, '#FFFFFF', 0.85);
  drawFourPointStar(ctx, 500, 485, 26, '#FFFFFF', 0.9);
  return c.toDataURL('image/png');
}

let cachedMonitorPresets: MonitorWallpaperPreset[] | null = null;
let cachedWorkshopSamples: SampleWorkshopArt[] | null = null;

export function getMonitorWallpaperPresets(): MonitorWallpaperPreset[] {
  if (!cachedMonitorPresets) {
    cachedMonitorPresets = [
      { id: 'frieren-banner', name: '葬送的芙莉莲', dataUrl: ANIME_ART.frierenBanner.dataUrl },
      { id: 'oshinoko-banner', name: '我推的孩子·星光', dataUrl: ANIME_ART.oshinokoBanner.dataUrl },
      { id: 'violet-banner', name: '紫罗兰永恒花园', dataUrl: ANIME_ART.violetBanner.dataUrl },
      { id: 'bocchi-banner', name: '孤独摇滚！', dataUrl: ANIME_ART.bocchiBanner.dataUrl },
      { id: 'yourname-banner', name: '你的名字。', dataUrl: ANIME_ART.yournameBanner.dataUrl },
      { id: 'sakura-sky', name: '樱花晴空桌面', dataUrl: buildSakuraSkyWallpaper() },
      { id: 'night-galaxy', name: '星夜都市物语', dataUrl: buildNightGalaxyWallpaper() },
      { id: 'pastel-cat', name: '软萌奶猫酱', dataUrl: buildPastelCatWallpaper() },
      { id: 'mint-cloud', name: '薄荷彩虹云朵', dataUrl: buildMintCloudWallpaper() },
    ];
  }
  return cachedMonitorPresets;
}

export function getDefaultMonitorWallpaper(): string {
  return ANIME_ART.oshinokoBanner.dataUrl;
}

export function getWorkshopSamples(): SampleWorkshopArt[] {
  if (!cachedWorkshopSamples) {
    cachedWorkshopSamples = [
      {
        id: 'char-frieren',
        name: '芙莉莲',
        hint: '葬送的芙莉莲',
        dataUrl: ANIME_ART.charFrieren.dataUrl,
      },
      {
        id: 'char-bocchi',
        name: '波奇酱',
        hint: '孤独摇滚！',
        dataUrl: ANIME_ART.charBocchi.dataUrl,
      },
      {
        id: 'char-ai',
        name: '星野爱',
        hint: '我推的孩子',
        dataUrl: ANIME_ART.charAi.dataUrl,
      },
      {
        id: 'char-anya',
        name: '阿尼亚',
        hint: '间谍过家家',
        dataUrl: ANIME_ART.charAnya.dataUrl,
      },
      {
        id: 'char-gojo',
        name: '五条悟',
        hint: '咒术回战',
        dataUrl: ANIME_ART.charGojo.dataUrl,
      },
      {
        id: 'char-violet',
        name: '薇尔莉特',
        hint: '紫罗兰永恒花园',
        dataUrl: ANIME_ART.charViolet.dataUrl,
      },
      {
        id: 'transparent-mascot',
        name: '透明底看板猫',
        hint: '透明PNG示例',
        dataUrl: buildTransparentMascotSample(),
      },
      {
        id: 'sakura-poster',
        name: '樱花黄昏插画',
        hint: '海报插画示例',
        dataUrl: buildSakuraPosterSample(),
      },
      {
        id: 'ribbon-emblem',
        name: '甜心王冠徽章',
        hint: '徽章抱枕示例',
        dataUrl: buildRibbonEmblemSample(),
      },
    ];
  }
  return cachedWorkshopSamples;
}
