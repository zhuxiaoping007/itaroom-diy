import type { GoodsAsset, PlacedGoodsItem as Item, PlacementSurface } from '../types/room';
import { PHYSICAL_GOODS_HEIGHT_M } from '../constants/roomConfig';
import { identifyAnchor, shelfId } from '../three/layout';

export type Arrangement = 'row' | 'column' | 'grid';
export type Placement = Pick<Item, 'position' | 'surface'> &
  Partial<Pick<Item, 'anchor' | 'shelf' | 'rotation' | 'tilt'>>;

interface Area {
  surface: PlacementSurface;
  plane: number;
  left: number;
  right: number;
  low: number;
  high: number;
  clearance: number;
}

// Each patch leaves the cabinet dividers, lightboxes, monitor and plants clear.
// In-plane coordinates are X/Z (table), Z/Y (left wall) or X/Y (back wall).
const area = (
  surface: PlacementSurface,
  plane: number,
  left: number,
  right: number,
  low: number,
  high: number,
  clearance = Infinity,
): Area => ({ surface, plane, left, right, low, high, clearance });

const board = area('wall-left', -2.2, -1.54, -0.1, 1.46, 2.06);
const left = area('wall-left', -2.235, -0.045, 0.72, 1, 2.58);
const upper = area('wall-left', -2.235, -1.7, 0.01, 2.1, 2.58);
const back = area('wall-back', -2.235, 0.68, 2.07, 0.82, 1.505);
const belowWindow = area('wall-left', -2.235, 0.78, 2.19, 0.15, 0.98);
const besideCabinet = area('wall-back', -2.235, 0.32, 0.71, 0.92, 2.51);
const walls = [board, left, upper, back, besideCabinet, belowWindow];
const bed = area('horizontal', 0.51, 0.85, 1.87, -1.58, -0.19, 0.85);
const floor = area('horizontal', 0.005, 0.86, 2.16, 0.68, 2.16, 2.5);
const shelves = [
  ...[1.196, 1.636, 2.076, 0.756].map((y) => area('horizontal', y, -1.75, -1.07, -2.19, -1.87, 0.39)),
  area('horizontal', 2.036, -1, 0.22, -2.19, -1.87, 0.41),
  area('horizontal', 1.116, -1, -0.26, -2.19, -1.87, 0.84),
  area('horizontal', 0.756, -1, 0.22, -2.19, -1.87, 0.31),
  area('horizontal', 1.56, 1.06, 1.97, -2.2, -1.97, 0.41),
  area('horizontal', 2.04, 0.74, 1.22, -2.2, -1.97, 0.48),
  area('horizontal', 0.742, -2.08, -1.61, 0.04, 0.34, 0.65),
  area('horizontal', 0.382, -0.13, 0.25, 1.27, 1.51, 0.85),
];

function project(item: Item) {
  const [x, y, z] = item.position;
  if (item.surface === 'horizontal') return [x, z];
  return [item.surface === 'wall-left' ? z : x, y];
}

function at(a: Area, u: number, v: number, item: Item, asset: GoodsAsset): Item {
  const { surface, plane } = a;
  const inset =
    surface === 'horizontal'
      ? 0
      : asset.type === 'cushion'
        ? 0.08 * item.scale
        : asset.type === 'figure'
          ? 0.11 * item.scale
          : 0;
  const position: Item['position'] =
    surface === 'horizontal'
      ? [u, plane, v]
      : surface === 'wall-left'
        ? [plane + inset, v, u]
        : [u, v, plane + inset];
  return anchorItem({ ...item, position, surface, anchor: undefined, shelf: undefined });
}

export function anchorItem(item: Item): Item {
  const anchor = identifyAnchor(item);
  return { ...item, anchor, shelf: shelfId({ ...item, anchor }) };
}

export function footprint(
  item: Pick<Item, 'rotation' | 'scale' | 'tilt'>,
  asset: GoodsAsset,
  surface: PlacementSurface,
) {
  const { scale, rotation } = item;
  const h = PHYSICAL_GOODS_HEIGHT_M[asset.type] * scale;
  const width =
    asset.type === 'badge' || asset.type === 'cushion'
      ? h
      : asset.type === 'figure'
        ? (asset.id.startsWith('demo-harbor-') ? 0.19 : 0.225) * scale
        : Math.max(
            asset.type === 'stand' ? 0.13 * scale : 0,
            h * Math.max(0.35, Math.min(2.5, asset.width / Math.max(1, asset.height))),
          );
  const depth =
    asset.type === 'figure'
      ? asset.id.startsWith('demo-harbor-')
        ? 0.18
        : 0.21
      : asset.type === 'stand'
        ? 0.09
        : asset.type === 'cushion'
          ? 0.15 + 0.42 * Math.abs(Math.sin(item.tilt ?? 0.34))
          : 0.045;
  const second = surface === 'horizontal' ? depth * scale : h;
  const c = Math.abs(Math.cos(rotation)),
    s = Math.abs(Math.sin(rotation));
  return { w: width * c + second * s + 0.014, d: second * c + width * s + 0.014, h };
}

function stops(start: number, end: number) {
  if (end < start - 1e-6) return [];
  const n = Math.ceil((end - start) / 0.04);
  return Array.from({ length: n + 1 }, (_, i) => start + ((end - start) * i) / (n || 1)).sort(
    (a, b) => Math.abs(a - (start + end) / 2) - Math.abs(b - (start + end) / 2),
  );
}

export function findSpace(
  items: Item[],
  assets: Map<string, GoodsAsset>,
  occupied: Item[],
  mode: Arrangement,
  prefer?: Item,
  cycle = false,
): Item[] | null {
  if (!items.length || items.some((i) => !assets.has(i.assetId))) return null;
  const first = items[0];
  const type = assets.get(first.assetId)!.type;
  const tables = type === 'cushion' ? [bed] : [...shelves];
  if (prefer && !cycle) {
    const surface = shelfId(prefer);
    if (surface === 'floor') tables.unshift(floor);
    if (surface === 'bed' && type !== 'cushion') tables.unshift(bed);
  }
  const preferred =
    prefer?.surface ??
    (type === 'poster'
      ? 'wall-back'
      : ['keychain', 'badge', 'card'].includes(type)
        ? 'wall-left'
        : 'horizontal');
  const order: PlacementSurface[] = ['horizontal', 'wall-left', 'wall-back'];
  if (cycle) {
    const next = order.indexOf(preferred) + 1;
    order.push(...order.splice(0, next));
  }
  const areas = cycle
    ? [...tables, ...walls].filter((a) => a.surface !== preferred)
    : preferred === 'horizontal'
      ? [...tables]
      : [...walls];
  function priority(a: Area) {
    if (cycle) return order.indexOf(a.surface);
    if (a.surface !== preferred) return 2;
    if (!prefer) return 1;
    const [u, v] = project(prefer);
    return u >= a.left &&
      u <= a.right &&
      v >= a.low &&
      v <= a.high &&
      (a.surface !== 'horizontal' || Math.abs(prefer.position[1] - a.plane) < 0.025)
      ? 0
      : 1;
  }
  areas.sort((a, b) => priority(a) - priority(b));
  const cols =
    mode === 'row' ? items.length : mode === 'column' ? 1 : Math.ceil(Math.sqrt(items.length));
  const rows = Math.ceil(items.length / cols);
  for (const a of areas) {
    const sizes = items.map((item) => footprint(item, assets.get(item.assetId)!, a.surface));
    if (sizes.some((size) => size.h > a.clearance)) continue;
    const w = Math.max(...sizes.map((s) => s.w)),
      d = Math.max(...sizes.map((s) => s.d));
    const us = stops(a.left + w / 2, a.right - (cols - 0.5) * w);
    const vs = stops(a.low + d / 2, a.high - (rows - 0.5) * d);
    if (!us.length || !vs.length) continue;
    const sample = at(
      a,
      (a.left + a.right) / 2,
      (a.low + a.high) / 2,
      first,
      assets.get(first.assetId)!,
    );
    const obstacles = occupied
      .filter(
        (o) =>
          a.surface === o.surface &&
          identifyAnchor(o) === identifyAnchor(sample) &&
          (a.surface !== 'horizontal' || Math.abs(o.position[1] - a.plane) < 0.055) &&
          assets.has(o.assetId),
      )
      .map((o) => ({ pos: project(o), ...footprint(o, assets.get(o.assetId)!, a.surface) }));
    for (const v of vs)
      for (const u of us) {
        const right = u + (cols - 0.5) * w,
          high = v + (rows - 0.5) * d;
        if (
          obstacles.some(
            ({ pos: [x, y], w: ow, d: od }) =>
              x + ow / 2 > u - w / 2 &&
              x - ow / 2 < right &&
              y + od / 2 > v - d / 2 &&
              y - od / 2 < high,
          )
        )
          continue;
        return items.map((item, i) =>
          at(
            a,
            u + (i % cols) * w,
            v + (rows - 1 - Math.floor(i / cols)) * d,
            item,
            assets.get(item.assetId)!,
          ),
        );
      }
  }
  return null;
}
