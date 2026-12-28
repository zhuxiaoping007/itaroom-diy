import * as THREE from 'three';

export interface ExtrudedFigureData {
  geometry: THREE.BufferGeometry;
  colorMap: THREE.CanvasTexture;
  dominantTintColor: string;
  widthRatio: number;
  backZ: number;
  centerY: number;
}

interface Point2D {
  x: number;
  y: number;
}

const EXTRUDE_DEPTH = 0.072;
const BEVEL_THICKNESS = 0.018;
const BEVEL_SIZE = 0.015;
const MAX_CACHE = 24;

const figureCache = new Map<string, ExtrudedFigureData>();

function setCachedFigure(key: string, data: ExtrudedFigureData) {
  if (figureCache.has(key)) {
    figureCache.delete(key);
  }
  figureCache.set(key, data);
  while (figureCache.size > MAX_CACHE) {
    const oldestKey = figureCache.keys().next().value;
    if (!oldestKey) break;
    const old = figureCache.get(oldestKey);
    figureCache.delete(oldestKey);
    if (old) {
      old.geometry.dispose();
      old.colorMap.dispose();
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Dilate opaque pixel colors outward into transparent regions and force alpha=255
 * so the flat front cap texture can run 100% opaque without dark edge fringes.
 */
function createBleedColorMap(
  img: HTMLImageElement,
  minX: number,
  minY: number,
  cropW: number,
  cropH: number,
  aspect: number
): { colorMap: THREE.CanvasTexture; dominantTintColor: string } {
  const texH = 512;
  const texW = clamp(Math.round(texH * aspect), 160, 768);
  const canvas = document.createElement('canvas');
  canvas.width = texW;
  canvas.height = texH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    return { colorMap: fallback, dominantTintColor: '#E8E2DC' };
  }

  ctx.clearRect(0, 0, texW, texH);
  ctx.drawImage(img, minX, minY, cropW, cropH, 0, 0, texW, texH);
  const imgData = ctx.getImageData(0, 0, texW, texH);
  const data = imgData.data;
  const total = texW * texH;

  // Compute soft pastel dominant tint from opaque character pixels
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const filled = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const a = data[i * 4 + 3];
    if (a >= 128) {
      filled[i] = 1;
      sumR += data[i * 4];
      sumG += data[i * 4 + 1];
      sumB += data[i * 4 + 2];
      count++;
    }
  }

  let dominantTintColor = '#EAE4DD';
  if (count > 0) {
    // Mix dominant color gently with warm ivory PVC base (45% character, 55% ivory)
    const avgR = sumR / count;
    const avgG = sumG / count;
    const avgB = sumB / count;
    dominantTintColor = rgbToHex(
      avgR * 0.45 + 244 * 0.55,
      avgG * 0.45 + 240 * 0.55,
      avgB * 0.45 + 234 * 0.55
    );
  }

  // Multi-pass 8-neighbor color bleed outward into transparent pixels
  const nextFilled = new Uint8Array(filled);
  const nextRgb = new Uint8ClampedArray(data);
  const offsets = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let y = 0; y < texH; y++) {
      for (let x = 0; x < texW; x++) {
        const idx = y * texW + x;
        if (filled[idx]) continue;
        let nr = 0;
        let ng = 0;
        let nb = 0;
        let nc = 0;
        for (let k = 0; k < 8; k++) {
          const nx = x + offsets[k][0];
          const ny = y + offsets[k][1];
          if (nx < 0 || nx >= texW || ny < 0 || ny >= texH) continue;
          const nIdx = ny * texW + nx;
          if (!filled[nIdx]) continue;
          nr += data[nIdx * 4];
          ng += data[nIdx * 4 + 1];
          nb += data[nIdx * 4 + 2];
          nc++;
        }
        if (nc > 0) {
          nextFilled[idx] = 1;
          nextRgb[idx * 4] = Math.round(nr / nc);
          nextRgb[idx * 4 + 1] = Math.round(ng / nc);
          nextRgb[idx * 4 + 2] = Math.round(nb / nc);
          changed = true;
        }
      }
    }
    filled.set(nextFilled);
    data.set(nextRgb);
    if (!changed) break;
  }

  // Fill any still-unreached pixels with soft tint and force 100% alpha
  const fallbackR = count > 0 ? Math.round(sumR / count) : 244;
  const fallbackG = count > 0 ? Math.round(sumG / count) : 240;
  const fallbackB = count > 0 ? Math.round(sumB / count) : 234;
  for (let i = 0; i < total; i++) {
    if (!filled[i]) {
      data[i * 4] = fallbackR;
      data[i * 4 + 1] = fallbackG;
      data[i * 4 + 2] = fallbackB;
    }
    data[i * 4 + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  colorMap.wrapS = THREE.ClampToEdgeWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.needsUpdate = true;

  return { colorMap, dominantTintColor };
}

/**
 * Morphological closing + exterior BFS hole fill + small floating debris removal.
 */
function cleanBinaryMask(mask: Uint8Array, w: number, h: number): void {
  const total = w * h;
  const dilated = new Uint8Array(total);
  const closed = new Uint8Array(total);

  // 1px 8-neighbor dilation inside safe 1px margin
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let hit = 0;
      for (let dy = -1; dy <= 1 && !hit; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (mask[(y + dy) * w + (x + dx)]) {
            hit = 1;
            break;
          }
        }
      }
      dilated[y * w + x] = hit;
    }
  }

  // 1px 8-neighbor erosion
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let all = 1;
      for (let dy = -1; dy <= 1 && all; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dilated[(y + dy) * w + (x + dx)]) {
            all = 0;
            break;
          }
        }
      }
      closed[y * w + x] = all;
    }
  }

  // Preserve original solid pixels so thin fingers/ribbons aren't accidentally clipped
  for (let i = 0; i < total; i++) {
    mask[i] = closed[i] || mask[i] ? 1 : 0;
  }

  // Exterior BFS from (0,0) to identify true background and seal enclosed holes
  const exterior = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  if (!mask[0]) {
    exterior[0] = 1;
    queue[tail++] = 0;
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) {
      const n = idx - 1;
      if (!mask[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = idx + 1;
      if (!mask[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (!mask[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = idx + w;
      if (!mask[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
  }
  for (let i = 0; i < total; i++) {
    if (!exterior[i]) mask[i] = 1;
  }

  // Keep connected components >= 3% of the primary component area
  const labels = new Int32Array(total);
  const areas: number[] = [0];
  let currentLabel = 0;
  let maxArea = 0;

  for (let i = 0; i < total; i++) {
    if (!mask[i] || labels[i] !== 0) continue;
    currentLabel++;
    let area = 0;
    head = 0;
    tail = 0;
    labels[i] = currentLabel;
    queue[tail++] = i;
    while (head < tail) {
      const idx = queue[head++];
      area++;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0 && mask[idx - 1] && !labels[idx - 1]) {
        labels[idx - 1] = currentLabel;
        queue[tail++] = idx - 1;
      }
      if (x < w - 1 && mask[idx + 1] && !labels[idx + 1]) {
        labels[idx + 1] = currentLabel;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && mask[idx - w] && !labels[idx - w]) {
        labels[idx - w] = currentLabel;
        queue[tail++] = idx - w;
      }
      if (y < h - 1 && mask[idx + w] && !labels[idx + w]) {
        labels[idx + w] = currentLabel;
        queue[tail++] = idx + w;
      }
    }
    areas[currentLabel] = area;
    if (area > maxArea) maxArea = area;
  }

  const minKeep = Math.max(12, maxArea * 0.03);
  for (let i = 0; i < total; i++) {
    const lbl = labels[i];
    if (lbl > 0 && areas[lbl] < minKeep) {
      mask[i] = 0;
    }
  }
}

/**
 * Trace closed Marching Squares loops on a padded binary grid.
 */
function traceMarchingSquaresLoops(mask: Uint8Array, w: number, h: number): Point2D[][] {
  const edgePts = new Map<string, Point2D>();
  const adj = new Map<string, string[]>();

  const addSeg = (k1: string, p1: Point2D, k2: string, p2: Point2D) => {
    if (!edgePts.has(k1)) edgePts.set(k1, p1);
    if (!edgePts.has(k2)) edgePts.set(k2, p2);
    let a1 = adj.get(k1);
    if (!a1) {
      a1 = [];
      adj.set(k1, a1);
    }
    a1.push(k2);
    let a2 = adj.get(k2);
    if (!a2) {
      a2 = [];
      adj.set(k2, a2);
    }
    a2.push(k1);
  };

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const tl = mask[y * w + x];
      const tr = mask[y * w + x + 1];
      const br = mask[(y + 1) * w + x + 1];
      const bl = mask[(y + 1) * w + x];
      const code = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (code === 0 || code === 15) continue;

      const kT = `${x * 2 + 1},${y * 2}`;
      const pT = { x: x + 0.5, y };
      const kR = `${(x + 1) * 2},${y * 2 + 1}`;
      const pR = { x: x + 1, y: y + 0.5 };
      const kB = `${x * 2 + 1},${(y + 1) * 2}`;
      const pB = { x: x + 0.5, y: y + 1 };
      const kL = `${x * 2},${y * 2 + 1}`;
      const pL = { x, y: y + 0.5 };

      switch (code) {
        case 1:
        case 14:
          addSeg(kL, pL, kB, pB);
          break;
        case 2:
        case 13:
          addSeg(kB, pB, kR, pR);
          break;
        case 3:
        case 12:
          addSeg(kL, pL, kR, pR);
          break;
        case 4:
        case 11:
          addSeg(kR, pR, kT, pT);
          break;
        case 5:
          addSeg(kL, pL, kB, pB);
          addSeg(kR, pR, kT, pT);
          break;
        case 6:
        case 9:
          addSeg(kB, pB, kT, pT);
          break;
        case 7:
        case 8:
          addSeg(kT, pT, kL, pL);
          break;
        case 10:
          addSeg(kT, pT, kL, pL);
          addSeg(kB, pB, kR, pR);
          break;
      }
    }
  }

  const visitedSeg = new Set<string>();
  const segKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const loops: Point2D[][] = [];

  for (const startKey of adj.keys()) {
    const startNeighbors = adj.get(startKey);
    if (!startNeighbors) continue;
    for (const firstNext of startNeighbors) {
      if (visitedSeg.has(segKey(startKey, firstNext))) continue;

      const loop: Point2D[] = [];
      let prev = startKey;
      let curr = firstNext;
      visitedSeg.add(segKey(prev, curr));
      const pStart = edgePts.get(startKey);
      if (pStart) loop.push(pStart);

      let safety = adj.size + 4;
      while (curr !== startKey && safety-- > 0) {
        const pCurr = edgePts.get(curr);
        if (pCurr) loop.push(pCurr);
        const nbrs = adj.get(curr) || [];
        let nextKey: string | null = null;
        for (const cand of nbrs) {
          if (!visitedSeg.has(segKey(curr, cand))) {
            nextKey = cand;
            break;
          }
        }
        if (!nextKey) break;
        visitedSeg.add(segKey(curr, nextKey));
        prev = curr;
        curr = nextKey;
      }

      if (loop.length >= 6) {
        loops.push(loop);
      }
    }
  }

  return loops;
}

function pointLineDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function dpOpen(pts: Point2D[], start: number, end: number, eps: number, out: Point2D[]): void {
  let maxDist = 0;
  let index = -1;
  for (let i = start + 1; i < end; i++) {
    const d = pointLineDist(pts[i], pts[start], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > eps && index !== -1) {
    dpOpen(pts, start, index, eps, out);
    out.push(pts[index]);
    dpOpen(pts, index, end, eps, out);
  }
}

function simplifyClosedLoop(pts: Point2D[], eps: number): Point2D[] {
  if (pts.length < 6) return pts;
  // Find two maximally separated vertices to split closed loop cleanly
  let idxA = 0;
  let idxB = Math.floor(pts.length / 2);
  let maxDistSq = -1;
  const p0 = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = (pts[i].x - p0.x) ** 2 + (pts[i].y - p0.y) ** 2;
    if (d > maxDistSq) {
      maxDistSq = d;
      idxB = i;
    }
  }
  let maxDistSq2 = -1;
  const pB = pts[idxB];
  for (let i = 0; i < pts.length; i++) {
    const d = (pts[i].x - pB.x) ** 2 + (pts[i].y - pB.y) ** 2;
    if (d > maxDistSq2) {
      maxDistSq2 = d;
      idxA = i;
    }
  }
  const chain1: Point2D[] = [];
  for (let i = idxA; ; i = (i + 1) % pts.length) {
    chain1.push(pts[i]);
    if (i === idxB) break;
  }
  const chain2: Point2D[] = [];
  for (let i = idxB; ; i = (i + 1) % pts.length) {
    chain2.push(pts[i]);
    if (i === idxA) break;
  }

  const res1: Point2D[] = [chain1[0]];
  dpOpen(chain1, 0, chain1.length - 1, eps, res1);
  const res2: Point2D[] = [chain2[0]];
  dpOpen(chain2, 0, chain2.length - 1, eps, res2);
  return [...res1, ...res2];
}

function chaikinSmoothClosed(pts: Point2D[], passes: number): Point2D[] {
  let curr = pts;
  for (let p = 0; p < passes; p++) {
    if (curr.length < 3) break;
    const next: Point2D[] = [];
    for (let i = 0; i < curr.length; i++) {
      const a = curr[i];
      const b = curr[(i + 1) % curr.length];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    curr = next;
  }
  return curr;
}

function dedupLoop(pts: Point2D[], minDist: number): Point2D[] {
  const out: Point2D[] = [];
  const minSq = minDist * minDist;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (out.length === 0) {
      out.push(p);
    } else {
      const prev = out[out.length - 1];
      if ((p.x - prev.x) ** 2 + (p.y - prev.y) ** 2 >= minSq) {
        out.push(p);
      }
    }
  }
  if (out.length > 2) {
    const first = out[0];
    const last = out[out.length - 1];
    if ((first.x - last.x) ** 2 + (first.y - last.y) ** 2 < minSq) {
      out.pop();
    }
  }
  return out;
}

function signedArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

/**
 * Split extruded geometry into:
 * - Group 0: Flat front cap only (planar distortion-free character UV)
 * - Group 1: Bevels, side walls, and solid matte back shell
 */
function buildTwoGroupExtrudedGeometry(
  shapes: THREE.Shape[],
  aspect: number,
  detailed: boolean
): THREE.BufferGeometry {
  const raw = new THREE.ExtrudeGeometry(shapes, {
    depth: EXTRUDE_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL_THICKNESS,
    bevelSize: BEVEL_SIZE,
    bevelSegments: detailed ? 4 : 2,
    curveSegments: detailed ? 10 : 6,
  });

  const nonIndexed = raw.index ? raw.toNonIndexed() : raw;
  if (nonIndexed !== raw) raw.dispose();
  nonIndexed.computeVertexNormals();

  const posAttr = nonIndexed.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = nonIndexed.getAttribute('normal') as THREE.BufferAttribute;
  const uvAttr = nonIndexed.getAttribute('uv') as THREE.BufferAttribute;
  const vertCount = posAttr.count;

  const g0Pos: number[] = [];
  const g0Norm: number[] = [];
  const g0Uv: number[] = [];
  const g1Pos: number[] = [];
  const g1Norm: number[] = [];
  const g1Uv: number[] = [];

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const frontCapZ = EXTRUDE_DEPTH + BEVEL_THICKNESS;

  for (let i = 0; i < vertCount; i += 3) {
    a.fromBufferAttribute(posAttr, i);
    b.fromBufferAttribute(posAttr, i + 1);
    c.fromBufferAttribute(posAttr, i + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    faceN.crossVectors(ab, ac).normalize();

    const minZ = Math.min(a.z, b.z, c.z);
    const isFrontFlatCap = faceN.z > 0.99 && minZ > frontCapZ - 1e-4;

    if (isFrontFlatCap) {
      for (let k = 0; k < 3; k++) {
        const idx = i + k;
        const px = posAttr.getX(idx);
        const py = posAttr.getY(idx);
        const pz = posAttr.getZ(idx);
        g0Pos.push(px, py, pz);
        g0Norm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));
        g0Uv.push(
          clamp(px / aspect + 0.5, 0.003, 0.997),
          clamp(py, 0.003, 0.997)
        );
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const idx = i + k;
        g1Pos.push(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx));
        g1Norm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));
        g1Uv.push(uvAttr ? uvAttr.getX(idx) : 0.5, uvAttr ? uvAttr.getY(idx) : 0.5);
      }
    }
  }

  nonIndexed.dispose();

  const g0Verts = g0Pos.length / 3;
  const g1Verts = g1Pos.length / 3;
  const totalPos = new Float32Array(g0Pos.length + g1Pos.length);
  totalPos.set(g0Pos, 0);
  totalPos.set(g1Pos, g0Pos.length);

  const totalNorm = new Float32Array(g0Norm.length + g1Norm.length);
  totalNorm.set(g0Norm, 0);
  totalNorm.set(g1Norm, g0Norm.length);

  const totalUv = new Float32Array(g0Uv.length + g1Uv.length);
  totalUv.set(g0Uv, 0);
  totalUv.set(g1Uv, g0Uv.length);

  const finalGeo = new THREE.BufferGeometry();
  finalGeo.setAttribute('position', new THREE.BufferAttribute(totalPos, 3));
  finalGeo.setAttribute('normal', new THREE.BufferAttribute(totalNorm, 3));
  finalGeo.setAttribute('uv', new THREE.BufferAttribute(totalUv, 2));
  finalGeo.clearGroups();
  if (g0Verts > 0) finalGeo.addGroup(0, g0Verts, 0);
  if (g1Verts > 0) finalGeo.addGroup(g0Verts, g1Verts, 1);

  // Center in Z, shift exact lowest bevel/foot vertex to y=0, and normalize unit height to 1.0
  finalGeo.computeBoundingBox();
  const bb = finalGeo.boundingBox!;
  const height = Math.max(0.1, bb.max.y - bb.min.y);
  finalGeo.translate(0, -bb.min.y, -EXTRUDE_DEPTH * 0.5);
  const invH = 1.0 / height;
  finalGeo.scale(invH, invH, invH);
  finalGeo.computeBoundingBox();
  finalGeo.computeBoundingSphere();

  return finalGeo;
}

/**
 * Build zero-distortion extruded PVC sculpt resources for a 2D character cutout.
 */
export async function buildExtrudedFigureResources(
  cutoutDataUrl: string,
  detailed = true
): Promise<ExtrudedFigureData> {
  const cacheKey = `${cutoutDataUrl}::${detailed ? 'hi' : 'lo'}`;
  const cached = figureCache.get(cacheKey);
  if (cached) {
    // Touch LRU order
    figureCache.delete(cacheKey);
    figureCache.set(cacheKey, cached);
    return cached;
  }

  const img = await loadImage(cutoutDataUrl);
  const srcW = Math.max(1, img.naturalWidth || img.width || 1);
  const srcH = Math.max(1, img.naturalHeight || img.height || 1);

  // Measure tight opaque bounding box on a lightweight scan canvas
  const scanScale = Math.min(1, 320 / Math.max(srcW, srcH));
  const scanW = Math.max(8, Math.round(srcW * scanScale));
  const scanH = Math.max(8, Math.round(srcH * scanScale));
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const scanCtx = scanCanvas.getContext('2d')!;
  scanCtx.drawImage(img, 0, 0, scanW, scanH);
  const scanData = scanCtx.getImageData(0, 0, scanW, scanH).data;

  let bMinX = scanW;
  let bMinY = scanH;
  let bMaxX = -1;
  let bMaxY = -1;
  for (let y = 0; y < scanH; y++) {
    for (let x = 0; x < scanW; x++) {
      if (scanData[(y * scanW + x) * 4 + 3] >= 128) {
        if (x < bMinX) bMinX = x;
        if (x > bMaxX) bMaxX = x;
        if (y < bMinY) bMinY = y;
        if (y > bMaxY) bMaxY = y;
      }
    }
  }

  if (bMaxX < bMinX || bMaxY < bMinY) {
    bMinX = 0;
    bMinY = 0;
    bMaxX = scanW - 1;
    bMaxY = scanH - 1;
  }

  const minX = Math.max(0, Math.floor((bMinX / scanW) * srcW) - 2);
  const minY = Math.max(0, Math.floor((bMinY / scanH) * srcH) - 2);
  const maxX = Math.min(srcW, Math.ceil(((bMaxX + 1) / scanW) * srcW) + 2);
  const maxY = Math.min(srcH, Math.ceil(((bMaxY + 1) / scanH) * srcH) + 2);
  const cropW = Math.max(4, maxX - minX);
  const cropH = Math.max(4, maxY - minY);
  const aspect = clamp(cropW / cropH, 0.25, 2.0);

  // Build binary mask grid with 2px transparent border
  const maskH = detailed ? 192 : 128;
  const maskW = clamp(Math.round(maskH * aspect), 36, 260);
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskW;
  maskCanvas.height = maskH;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.clearRect(0, 0, maskW, maskH);
  maskCtx.drawImage(img, minX, minY, cropW, cropH, 0, 0, maskW, maskH);
  const maskImg = maskCtx.getImageData(0, 0, maskW, maskH).data;

  const pad = 2;
  const gridW = maskW + pad * 2;
  const gridH = maskH + pad * 2;
  const grid = new Uint8Array(gridW * gridH);
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      if (maskImg[(y * maskW + x) * 4 + 3] >= 128) {
        grid[(y + pad) * gridW + (x + pad)] = 1;
      }
    }
  }

  cleanBinaryMask(grid, gridW, gridH);
  const rawLoops = traceMarchingSquaresLoops(grid, gridW, gridH);

  // Convert contours to normalized shape coordinates + simplify + smooth
  const shapes: THREE.Shape[] = [];
  for (const rawLoop of rawLoops) {
    const normalized: Point2D[] = rawLoop.map((pt) => ({
      x: clamp(((pt.x - pad) / maskW - 0.5) * aspect, -aspect * 0.5, aspect * 0.5),
      y: clamp(1.0 - (pt.y - pad) / maskH, 0, 1),
    }));

    const simplified = simplifyClosedLoop(normalized, 0.0042);
    const smoothed = chaikinSmoothClosed(simplified, detailed ? 3 : 2);
    const clean = dedupLoop(smoothed, 1e-4);
    if (clean.length < 4) continue;

    const area = signedArea(clean);
    if (Math.abs(area) < 0.004) continue;
    if (area < 0) clean.reverse();

    const shape = new THREE.Shape();
    shape.moveTo(clean[0].x, clean[0].y);
    for (let i = 1; i < clean.length; i++) {
      shape.lineTo(clean[i].x, clean[i].y);
    }
    shape.closePath();
    shapes.push(shape);
  }

  // Fallback rounded silhouette shape if contour extraction yielded none
  if (shapes.length === 0) {
    const hw = aspect * 0.45;
    const fallbackShape = new THREE.Shape();
    fallbackShape.moveTo(-hw, 0);
    fallbackShape.lineTo(hw, 0);
    fallbackShape.lineTo(hw, 1);
    fallbackShape.lineTo(-hw, 1);
    fallbackShape.closePath();
    shapes.push(fallbackShape);
  }

  const geometry = buildTwoGroupExtrudedGeometry(shapes, aspect, detailed);
  const { colorMap, dominantTintColor } = createBleedColorMap(
    img,
    minX,
    minY,
    cropW,
    cropH,
    aspect
  );

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox!;
  const data: ExtrudedFigureData = {
    geometry,
    colorMap,
    dominantTintColor,
    widthRatio: aspect,
    backZ: bb.min.z,
    centerY: (bb.min.y + bb.max.y) * 0.5,
  };

  setCachedFigure(cacheKey, data);
  return data;
}
