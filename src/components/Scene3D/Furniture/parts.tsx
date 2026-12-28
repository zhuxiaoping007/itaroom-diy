import { useEffect, useMemo } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RoomStyleTheme as Theme } from '../../../constants/roomStyles';
import { getWoodTextures } from '../../../three/proceduralTextures';

export type Point = [number, number, number];
export type { Theme };
export const horizontal = { surfaceType: 'horizontal' };
export const sides = [-1, 1];
export const tau = Math.PI * 2;

type Finish = 'paint' | 'metal' | 'glow' | 'wood' | 'shelf' | 'glass' | 'shade';
export function details(t: Theme) {
  const cute = t.id === 'cute',
    cozy = t.id === 'cozy',
    cyber = t.id === 'cyber',
    modern = t.id === 'modern',
    minimal = t.id === 'minimal';
  return {
    cute,
    cozy,
    cyber,
    modern,
    minimal,
    dark: modern || cyber,
    trim: cyber
      ? '#9674ff'
      : modern
        ? '#303743'
        : cozy
          ? '#d29b53'
          : cute
            ? '#dc96ad'
            : minimal
              ? '#b4b6b6'
              : '#ac794c',
    porcelain: cyber ? '#414966' : modern ? '#394046' : cute ? '#fff6e9' : '#f9f3e9',
    brass: cyber ? '#87b7ee' : modern ? '#8e9498' : minimal ? '#babdc0' : '#e1b674',
  };
}

export function rounded([w, h, d]: Point, r: number) {
  return new RoundedBoxGeometry(w, h, d, r > 0.02 ? 2 : 1, r);
}

// A batch has a single finish and placement role. Never combine separate movable objects.
export class Parts {
  constructor(private readonly detailed = false) {}
  private batches = new Map<Finish, T.BufferGeometry[]>();
  add(geo: T.BufferGeometry, p: Point, color: string, finish: Finish = 'paint', rotation?: Point) {
    if (rotation) geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    geo.translate(...p);
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const c = new T.Color(color),
      colors = new Float32Array(3 * g.attributes.position.count);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (!this.batches.has(finish)) this.batches.set(finish, []);
    this.batches.get(finish)!.push(g);
  }
  box(p: Point, s: Point, color: string, r = 0, finish: Finish = 'paint', rotation?: Point) {
    this.add(r ? rounded(s, r) : new T.BoxGeometry(...s), p, color, finish, rotation);
  }
  ball(p: Point, s: Point, color: string, finish: Finish = 'paint', rotation?: Point) {
    const seg = this.detailed ? (s[0] > 0.14 ? 56 : 24) : s[0] > 0.05 ? 16 : 8;
    this.add(
      new T.SphereGeometry(1, seg, Math.round(seg * 0.625)).scale(...s),
      p,
      color,
      finish,
      rotation,
    );
  }
  rod(a: Point, b: Point, r: number, color: string, finish: Finish = 'paint', top = r, segments = 12) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const axis = end.clone().sub(start);
    const g = new T.CylinderGeometry(top, r, axis.length(), segments);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    this.add(g, start.lerp(end, 0.5).toArray(), color, finish);
  }
  wire(path: Point[], r: number, color: string, finish: Finish = 'paint', loop = false) {
    const spline = new T.CatmullRomCurve3(
      path.map((p) => new T.Vector3(...p)),
      loop,
    );
    this.add(
      new T.TubeGeometry(
        spline,
        this.detailed ? path.length * 8 : Math.max(8, path.length > 30 ? path.length : path.length * 2),
        r,
        this.detailed ? 14 : 5,
        loop,
      ),
      [0, 0, 0],
      color,
      finish,
    );
  }
  ring(
    p: Point,
    r: number,
    thick: number,
    color: string,
    finish: Finish = 'paint',
    rotation: Point = [Math.PI / 2, 0, 0],
  ) {
    this.add(
      new T.TorusGeometry(r, thick, this.detailed ? 16 : 6, this.detailed ? 64 : 24),
      p,
      color,
      finish,
      rotation,
    );
  }
  finish() {
    // Each shelf needs its own bounds for placement clamping, even in one cabinet.
    return Array.from(this.batches).flatMap<{ finish: Finish; merged: T.BufferGeometry }>(
      ([finish, geos]) => {
        if (finish === 'shelf') return geos.map((merged) => ({ finish, merged }));
        const merged = mergeGeometries(geos);
        geos.forEach((g) => g.dispose());
        return { finish, merged };
      },
    );
  }
}

export type Model = (parts: Parts, t: Theme) => void;

export function Assembly({
  theme,
  model,
  night = false,
  detailed = false,
}: {
  theme: Theme;
  model: Model;
  night?: boolean;
  detailed?: boolean;
}) {
  const batches = useMemo(() => {
    const parts = new Parts(detailed);
    model(parts, theme);
    return parts.finish();
  }, [theme, model, detailed]);
  useEffect(() => () => batches.forEach((b) => b.merged.dispose()), [batches]);
  const wood = batches.some(({ finish }) => finish === 'wood' || finish === 'shelf')
    ? getWoodTextures(theme.woodPrimary, theme.woodGrain, false, 1)
    : null;
  return (
    <>
      {batches.map(({ finish, merged }, index) => {
        const glass = finish === 'glass',
          shade = finish === 'shade',
          glow = finish === 'glow',
          metal = finish === 'metal';
        const grain = finish === 'wood' || finish === 'shelf' ? wood : null;
        return (
          <mesh
            key={finish + index}
            geometry={merged}
            castShadow={!glass && !glow}
            receiveShadow={!glass && !glow}
            userData={finish === 'shelf' ? horizontal : {}}
            renderOrder={glass ? 4 : 0}
          >
            {glow ? (
              <meshBasicMaterial vertexColors color={new T.Color().setScalar(night ? 3 : 1.9)} />
            ) : (
              <meshStandardMaterial
                vertexColors
                map={grain?.map}
                bumpMap={grain?.bumpMap}
                bumpScale={0.003}
                metalness={metal ? 0.48 : 0.04}
                roughness={glass ? 0.43 : metal ? 0.32 : 0.69}
                emissive={shade ? '#ffb65c' : '#000000'}
                emissiveIntensity={shade ? (night ? 0.92 : 0.2) : 0}
                transparent={glass}
                opacity={glass ? 0.055 : 1}
                depthWrite={!glass}
              />
            )}
          </mesh>
        );
      })}
    </>
  );
}

export function useOwnedGeometry(make: () => T.BufferGeometry) {
  const g = useMemo(make, [make]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
