import { Matrix3, Object3D, Raycaster, Vector2, Vector3, type Camera } from 'three';
import type { Decor, FurnitureId, GoodsAsset, PlacedGoodsItem, PlacementSurface } from '../types/room';
import { footprint } from '../hooks/placement';
import { clamp, shelfId, transformPoint } from './layout';

export type DropPoint = Pick<PlacedGoodsItem, 'position' | 'surface' | 'anchor' | 'shelf'>;
export function pickSurface(
  scene: Object3D,
  camera: Camera,
  ndc: Vector2,
  decor: Decor,
  asset: GoodsAsset,
  items: PlacedGoodsItem[],
  assets: Map<string, GoodsAsset>,
  moving?: PlacedGoodsItem,
): DropPoint | null {
  const { scale = 1, rotation = 0, tilt } = moving ?? {};
  const ray = new Raycaster();
  ray.setFromCamera(ndc, camera);
  const targets: Object3D[] = [];
  scene.traverseVisible((obj) => {
    if (obj.userData.surfaceType) targets.push(obj);
  });
  for (const hit of ray.intersectObjects(targets, false)) {
    if (!hit.face) continue;
    const mesh = hit.object;
    const normal = hit.face.normal
      .clone()
      .applyNormalMatrix(new Matrix3().getNormalMatrix(mesh.matrixWorld));
    const wall = mesh.userData.surfaceType === 'wall';
    if (wall ? Math.max(normal.x, normal.z) < 0.85 : normal.y < 0.6) continue;
    if (
      wall &&
      mesh.userData.wallSide &&
      (mesh.userData.wallSide === 'left' ? normal.x : normal.z) < 0.85
    )
      continue;
    const surface: PlacementSurface = wall
      ? normal.x > 0.85
        ? 'wall-left'
        : 'wall-back'
      : 'horizontal';
    let anchor: FurnitureId | undefined;
    for (let p: Object3D | null = mesh; p; p = p.parent) if (p.userData.unit) anchor = p.userData.unit;
    const size = footprint({ rotation, scale, tilt }, asset, surface);
    let uMin = -2.245 + size.w / 2,
      uMax = 2.245 - size.w / 2,
      vMin = size.d / 2,
      vMax = 2.65 - size.d / 2;
    const offset = wall
      ? asset.type === 'cushion'
        ? 0.095 * scale
        : asset.type === 'figure'
          ? 0.05 * scale
          : 0.015
      : 0.003;
    const world = hit.point.clone().addScaledVector(normal, offset);
    const pos = transformPoint(world.toArray(), anchor, decor, true);
    if (!wall && mesh.type === 'Mesh') {
      if (anchor === 'cabinet' && pos[1] < 0.7) continue;
      const geom = (mesh as import('three').Mesh).geometry;
      if (!geom.boundingBox) geom.computeBoundingBox();
      const box = geom.boundingBox;
      if (box) {
        // Evaluate the target in furniture-local coordinates, even after a rotation.
        const corners = [];
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const corner = mesh.localToWorld(new Vector3(x, y, z));
              corners.push(transformPoint(corner.toArray(), anchor, decor, true));
            }
        uMin = Math.min(...corners.map((p) => p[0])) + size.w / 2;
        uMax = Math.max(...corners.map((p) => p[0])) - size.w / 2;
        vMin = Math.min(...corners.map((p) => p[2])) + size.d / 2;
        vMax = Math.max(...corners.map((p) => p[2])) - size.d / 2;
      }
    }
    const u = surface === 'wall-left' ? 2 : 0,
      v = wall ? 1 : 2;
    if (wall && mesh.userData.pegboard) {
      uMin = -1.57 + size.w / 2;
      uMax = -0.07 - size.w / 2;
      vMin = 1.23 + size.d / 2;
      vMax = 2.09 - size.d / 2;
    }
    if (uMin > uMax || vMin > vMax) return null;
    const edge = (n: number, low: number, high: number) =>
      n < low + 0.024 ? low : n > high - 0.024 ? high : n;
    pos[u] = edge(pos[u], uMin, uMax);
    pos[v] = edge(pos[v], vMin, vMax);
    const point = { anchor, position: pos, surface };
    const shelf = shelfId({ ...point, id: '', assetId: asset.id, scale, rotation, flipX: false });
    const blocks = items.flatMap((it) => {
      const other = assets.get(it.assetId);
      if (!other || it.id === moving?.id || shelfId(it) !== shelf) return [];
      const dims = footprint(it, other, surface);
      return [
        { x: it.position[u], y: it.position[v], w: (dims.w + size.w) / 2, d: (dims.d + size.d) / 2 },
      ];
    });
    // Snap lines through neighbouring items, then try the closest free edge.
    const align = (n: number, lines: number[]) => {
      let best = n,
        delta = 0.022;
      for (const line of lines)
        if (Math.abs(line - n) < delta) {
          best = line;
          delta = Math.abs(line - n);
        }
      return best;
    };
    const x = clamp(
      align(
        pos[u],
        blocks.map((o) => o.x),
      ),
      uMin,
      uMax,
    );
    const y = clamp(
      align(
        pos[v],
        blocks.map((o) => o.y),
      ),
      vMin,
      vMax,
    );
    const options = [
      [x, y],
      [pos[u], pos[v]],
      ...blocks.flatMap((b) => [
        [b.x - b.w, y],
        [b.x + b.w, y],
        [x, b.y - b.d],
        [x, b.y + b.d],
      ]),
    ];
    const best = options
      .filter(
        ([a, b]) =>
          a >= uMin &&
          a <= uMax &&
          b >= vMin &&
          b <= vMax &&
          !blocks.some((o) => Math.abs(o.x - a) < o.w - 1e-6 && Math.abs(o.y - b) < o.d - 1e-6),
      )
      .sort(([a, b], [c, d]) => Math.hypot(a - x, b - y) - Math.hypot(c - x, d - y))[0];
    if (!best) return null;
    pos[u] = best[0];
    pos[v] = best[1];
    return { ...point, shelf };
  }
  return null;
}
