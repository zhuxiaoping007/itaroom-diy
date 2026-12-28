import { TextureCache } from './textureCache';
import * as THREE from 'three';
import { GoodsAsset } from '../types/room';

export interface SquarePillowGeometries {
  topGeo: THREE.BufferGeometry;
  bottomGeo: THREE.BufferGeometry;
  seamGeo: THREE.BufferGeometry;
}

export interface CushionTextureSet {
  frontMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  backColor: string;
}

const cushionTextureCache = new TextureCache<CushionTextureSet>(16,t=>t.frontMap.dispose());
let sharedFabricBump: THREE.CanvasTexture | null = null;

function getPeachSkinBumpTexture(): THREE.CanvasTexture {
  if (sharedFabricBump) return sharedFabricBump;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(205, 205, 205, 0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  for (let i = 0; i < 1200; i++) {
    const x = (i * 173 + 19) % size;
    const y = (i * 251 + 47) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(170,170,170,0.22)' : 'rgba(90,90,90,0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  sharedFabricBump = tex;
  return tex;
}

/**
 * Generates watertight 3D square pillow geometries:
 * - Rounded-corner square (squircle) silhouette preserving plump 4 corner ears
 * - Cosine thickness envelope meeting cleanly at y = 0 along all 4 edges
 * - Direct planar UV projection on the top dome (no side image stretching/repetition)
 * - Outward FrontSide normals for top & bottom shells + raised piping seam cord
 */
export function createSquarePillowGeometries(
  width = 0.42,
  depth = 0.42,
  maxThickness = 0.15
): SquarePillowGeometries {
  const seg = 32;
  const cols = seg + 1;
  const vertCount = cols * cols;

  const topPositions = new Float32Array(vertCount * 3);
  const bottomPositions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let iy = 0; iy <= seg; iy++) {
    const v = -1 + (2 * iy) / seg; // -1 (-Z top) to +1 (+Z bottom)
    for (let ix = 0; ix <= seg; ix++) {
      const u = -1 + (2 * ix) / seg; // -1 (-X left) to +1 (+X right)
      const idx = iy * cols + ix;

      // Subtle plump corner-ear flare so top-down contour stays a soft square, not a circle
      const earFlare = 1 - 0.075 * u * u * v * v;
      const x = u * (width / 2) * earFlare;
      const z = v * (depth / 2) * earFlare;

      // Cosine dome envelope strictly 0 at all 4 perimeter edges (|u|=1 or |v|=1)
      const env = Math.max(0, Math.cos(u * Math.PI * 0.5) * Math.cos(v * Math.PI * 0.5));
      const dome = (maxThickness / 2) * Math.pow(env, 0.46);
      // Soft diagonal corner-pinch crease inside the cushion
      const cornerCrease =
        Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.0025 * env;
      const h = dome + cornerCrease;

      topPositions[idx * 3] = x;
      topPositions[idx * 3 + 1] = h;
      topPositions[idx * 3 + 2] = z;

      bottomPositions[idx * 3] = x;
      bottomPositions[idx * 3 + 1] = -h;
      bottomPositions[idx * 3 + 2] = z;

      // Planar projection UV [0, 1] matching Three.js flipY=true CanvasTexture
      uvs[idx * 2] = u * 0.5 + 0.5;
      uvs[idx * 2 + 1] = 0.5 - v * 0.5;
    }
  }

  const topIndices: number[] = [];
  const bottomIndices: number[] = [];
  for (let iy = 0; iy < seg; iy++) {
    for (let ix = 0; ix < seg; ix++) {
      const a = iy * cols + ix;
      const b = iy * cols + (ix + 1);
      const c = (iy + 1) * cols + ix;
      const d = (iy + 1) * cols + (ix + 1);

      // CCW from +Y
      topIndices.push(a, c, b, b, c, d);
      // CCW from -Y
      bottomIndices.push(a, b, c, b, d, c);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.BufferAttribute(topPositions, 3));
  topGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  topGeo.setIndex(topIndices);
  topGeo.computeVertexNormals();

  const bottomGeo = new THREE.BufferGeometry();
  bottomGeo.setAttribute('position', new THREE.BufferAttribute(bottomPositions, 3));
  bottomGeo.setAttribute('uv', new THREE.BufferAttribute(uvs.slice(), 2));
  bottomGeo.setIndex(bottomIndices);
  bottomGeo.computeVertexNormals();

  // Closed perimeter piping seam cord along y = 0
  const seamPoints: THREE.Vector3[] = [];
  const edgeCoord = (u: number, v: number) => {
    const flare = 1 - 0.075 * u * u * v * v;
    return new THREE.Vector3(u * (width / 2) * flare, 0, v * (depth / 2) * flare);
  };
  const edgeSteps = 16;
  for (let i = 0; i < edgeSteps; i++) seamPoints.push(edgeCoord(-1 + (2 * i) / edgeSteps, -1));
  for (let i = 0; i < edgeSteps; i++) seamPoints.push(edgeCoord(1, -1 + (2 * i) / edgeSteps));
  for (let i = 0; i < edgeSteps; i++) seamPoints.push(edgeCoord(1 - (2 * i) / edgeSteps, 1));
  for (let i = 0; i < edgeSteps; i++) seamPoints.push(edgeCoord(-1, 1 - (2 * i) / edgeSteps));

  const seamCurve = new THREE.CatmullRomCurve3(seamPoints, true, 'catmullrom', 0.25);
  const seamGeo = new THREE.TubeGeometry(seamCurve, 96, 0.0042, 8, true);

  return { topGeo, bottomGeo, seamGeo };
}

/**
 * Generates a 100% opaque 512x512 square cloth CanvasTexture with zero alpha holes,
 * fine peach-skin weave grain, and a 4% inset dashed seam stitch line.
 */
export function getOpaqueCushionTextureSet(
  asset: GoodsAsset,
  onReady?: () => void
): CushionTextureSet {
  const src = asset.cushionTextureDataUrl || asset.imageDataUrl;
  const cacheKey = `${asset.id}:${src}`;
  const existing = cushionTextureCache.get(cacheKey);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Immediate opaque warm cream fill before async image onload
  ctx.fillStyle = '#F6F1E9';
  ctx.fillRect(0, 0, size, size);

  const frontMap = new THREE.CanvasTexture(canvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = 8;

  const set: CushionTextureSet = {
    frontMap,
    bumpMap: getPeachSkinBumpTexture(),
    backColor: '#F3EDE3',
  };
  cushionTextureCache.set(cacheKey, set);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.fillStyle = '#F6F1E9';
    ctx.fillRect(0, 0, size, size);

    if (asset.cushionTextureDataUrl) {
      ctx.drawImage(img, 0, 0, size, size);
    } else {
      // Legacy IndexedDB cushion fallback: crop inner 66% square to strip old transparent drop-shadow margin
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const sx = Math.round(iw * 0.17);
      const sy = Math.round(ih * 0.17);
      const sw = Math.round(iw * 0.66);
      const sh = Math.round(ih * 0.66);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

      // Subtle fabric weave & 4% inset stitch line
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < size; i += 6) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }
      const inset = Math.round(size * 0.04);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
      ctx.restore();
    }

    // Guarantee ZERO transparent pixels in final texture
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] < 255) {
        const a = d[i] / 255;
        d[i - 3] = Math.round(d[i - 3] * a + 246 * (1 - a));
        d[i - 2] = Math.round(d[i - 2] * a + 241 * (1 - a));
        d[i - 1] = Math.round(d[i - 1] * a + 233 * (1 - a));
        d[i] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // Sample gentle pastel tint for underside fabric
    const sample = ctx.getImageData(Math.round(size * 0.15), Math.round(size * 0.15), 1, 1).data;
    const br = Math.round(sample[0] * 0.25 + 244 * 0.75);
    const bg = Math.round(sample[1] * 0.25 + 239 * 0.75);
    const bb = Math.round(sample[2] * 0.25 + 230 * 0.75);
    set.backColor = `rgb(${br}, ${bg}, ${bb})`;

    frontMap.needsUpdate = true;
    onReady?.();
  };
  img.src = src;

  return set;
}
