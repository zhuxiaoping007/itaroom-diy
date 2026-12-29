import type { Decor, FurnitureId, FurniturePose, PlacedGoodsItem } from '../types/room';
export type { FurnitureId } from '../types/room';

type Vec = [number, number, number];
export const units: Record<FurnitureId, { x: number; z: number; w: number; d: number; h: number }> = {
  desk: { x: -1.9, z: -0.75, w: 0.66, d: 2.26, h: 0.74 },
  chair: { x: -1.12, z: -0.77, w: 0.59, d: 0.59, h: 1 },
  cabinet: { x: -0.76, z: -2.04, w: 2.08, d: 0.42, h: 2.52 },
  bed: { x: 1.36, z: -1.16, w: 1.13, d: 2.1, h: 0.55 },
  coffee: { x: 0.24, z: 1.24, w: 0.95, d: 0.73, h: 0.38 },
  rug: { x: -1.18, z: -0.78, w: 1.64, d: 1.64, h: 0.02 },
  plant: { x: 1.98, z: 0.24, w: 0.4, d: 0.4, h: 0.55 },
};
export const origin: FurniturePose = { x: 0, z: 0, angle: 0 };
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// Store relative offsets so loading an old room is an identity transform.
export function moveFurniture(decor: Decor, id: FurnitureId, patch: Partial<FurniturePose>): Decor {
  const base = units[id];
  const pose = { ...origin, ...decor.furniture?.[id], ...patch };
  const c = Math.abs(Math.cos(pose.angle)),
    s = Math.abs(Math.sin(pose.angle));
  const mx = 2.25 - (c * base.w + s * base.d) / 2,
    mz = 2.25 - (c * base.d + s * base.w) / 2;
  // The bedside lamp extends past the right edge of the mattress.
  const dx = id === 'bed' ? 0.275 * Math.cos(pose.angle) : 0;
  const dz = id === 'bed' ? -0.275 * Math.sin(pose.angle) : 0;
  pose.x = clamp(base.x + pose.x, -mx - Math.min(0, dx), mx - Math.max(0, dx)) - base.x;
  pose.z = clamp(base.z + pose.z, -mz - Math.min(0, dz), mz - Math.max(0, dz)) - base.z;
  return { ...decor, furniture: { ...decor.furniture, [id]: pose } };
}

export function identifyAnchor(item: PlacedGoodsItem): FurnitureId | undefined {
  if (item.anchor) return item.anchor;
  if (item.surface !== 'horizontal' || item.shelf) return;
  const [x, y, z] = item.position;
  if (y < 0.05) return;
  for (const id of ['cabinet', 'desk', 'bed', 'coffee', 'chair'] as const) {
    const unit = units[id];
    if (Math.abs(x - unit.x) > unit.w / 2 + 0.012 || Math.abs(z - unit.z) > unit.d / 2 + 0.012) continue;
    if (id === 'desk' && (y < 0.71 || y > 1.12)) continue;
    if (id === 'bed' && (y < 0.38 || y > 0.8)) continue;
    if (id === 'coffee' && y > 0.415) continue;
    if (id === 'chair' && (y < 0.39 || y > 0.55)) continue;
    return id;
  }
}
export function shelfId(item: PlacedGoodsItem) {
  if (item.shelf) return item.shelf;
  if (
    item.surface === 'wall-left' &&
    item.position[0] > -2.217 &&
    item.position[2] >= -1.58 &&
    item.position[2] <= -0.06 &&
    item.position[1] >= 1.23 &&
    item.position[1] <= 2.1
  )
    return 'pegboard';
  if (item.surface !== 'horizontal') return item.surface;
  const id = identifyAnchor(item);
  if (id === 'bed') return 'bed';
  if (id === 'cabinet')
    return (
      'cabinet:' + Math.round(item.position[1] * 100) + (item.position[0] < -1.04 ? ':left' : ':right')
    );
  if (id === 'rug') return 'rug';
  if (item.position[1] < 0.05) return 'floor';
  return (id ?? 'fixed') + ':' + Math.round(item.position[1] * 100);
}

export function transformPoint(
  point: Vec,
  id: FurnitureId | undefined,
  decor: Decor,
  inverse = false,
): Vec {
  const pose = id && decor.furniture?.[id];
  if (!pose || !id) return [...point];
  const base = units[id];
  const x = point[0] - base.x - (inverse ? pose.x : 0),
    z = point[2] - base.z - (inverse ? pose.z : 0);
  const c = Math.cos(pose.angle),
    s = Math.sin(inverse ? -pose.angle : pose.angle);
  return [
    base.x + x * c + z * s + (inverse ? 0 : pose.x),
    point[1],
    base.z + z * c - x * s + (inverse ? 0 : pose.z),
  ];
}

export function renderedItem(item: PlacedGoodsItem, decor: Decor): PlacedGoodsItem {
  const id = identifyAnchor(item);
  const pose = id && decor.furniture?.[id];
  if (!pose) return item;
  return {
    ...item,
    position: transformPoint(item.position, id, decor),
    rotation: item.rotation + pose.angle,
  };
}
