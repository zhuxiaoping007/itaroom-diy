import * as THREE from 'three';
import type { Decor } from '../types/room';
import { getWoodTextures } from './proceduralTextures';

export function floorFinish(color: string, grain: string, kind: Decor['floorPattern']) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d')!;
  const wood = getWoodTextures(color, grain, false).map.image as HTMLCanvasElement;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = '#21120944';
  ctx.fillRect(0, 0, 1024, 1024);
  const tile = kind === 'tile',
    parquet = kind === 'herringbone';
  function board(x: number, y: number, w: number, h: number, index: number, vertical = false) {
    ctx.save();
    ctx.translate(x, y);
    if (vertical) ctx.rotate(Math.PI / 2);
    if (tile) {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, color);
      grad.addColorStop(1, new THREE.Color(color).multiplyScalar(0.92).getStyle());
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w - 1, h - 1);
    } else
      ctx.drawImage(
        wood,
        Math.abs(index * 73) % 150,
        Math.abs(index * 37) % 395,
        350,
        96,
        0,
        0,
        w - 1,
        h - 1,
      );
    ctx.fillStyle =
      index % 3 === 0
        ? 'rgba(61,25,7,.03)'
        : 'rgba(255,250,236,' + (Math.abs(index * 17) % 12) / 100 + ')';
    ctx.fillRect(0, 0, w - 1, h - 1);
    ctx.fillStyle = '#fff5db40';
    ctx.fillRect(0, 0, w - 1, 1);
    ctx.restore();
  }
  if (parquet) {
    ctx.translate(512, 512);
    ctx.rotate(Math.PI / 4);
    for (let i = -42; i <= 42; i++)
      for (let j = -10; j <= 10; j++) {
        const x = i * 32,
          y = i * 32 + j * 256;
        board(x, y, 128, 32, i * 27 + j);
        board(x + 128, y + 128, 128, 32, i * 25 - j, true);
      }
    ctx.resetTransform();
  } else {
    const w = tile ? 128 : 306,
      h = tile ? 128 : 44;
    for (let i = 0; i * h < 1024; i++)
      for (let j = -1; j * w < 1024; j++)
        board(j * w + (tile ? 0 : (i * 119) % w), i * h, w, h, i * 37 + j);
  }
  for (let side = 0; side < 2; side++) {
    const g = ctx.createLinearGradient(0, 0, side ? 0 : 87, side ? 87 : 0);
    g.addColorStop(0, '#391b1570');
    g.addColorStop(0.26, '#3f211920');
    g.addColorStop(1, '#3f211900');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
